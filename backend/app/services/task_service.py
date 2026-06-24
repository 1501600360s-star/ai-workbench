import asyncio
import json
import os
import time
import uuid
from enum import Enum
from pathlib import Path
from typing import Any, Optional

from app.providers.manager import provider_manager
from app.store import provider_config_store

# 尝试导入 WebSocket 管理器
try:
    from app.services.websocket_manager import ws_manager
    WS_MANAGER_AVAILABLE = True
except ImportError:
    WS_MANAGER_AVAILABLE = False
    ws_manager = None


class TaskType(str, Enum):
    IMAGE_GENERATION = "image_generation"
    VIDEO_GENERATION = "video_generation"
    CHAT = "chat"


class TaskStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"


class Task:
    def __init__(
        self,
        task_id: str,
        task_type: TaskType,
        params: dict[str, Any],
        provider_id: str = "",
    ):
        self.task_id = task_id
        self.task_type = task_type
        self.status = TaskStatus.PENDING
        self.progress = 0
        self.message = ""
        self.result: dict[str, Any] = {}
        self.error = ""
        self.provider_id = provider_id
        self.params = params
        self.created_at = time.time()
        self.started_at: float = 0
        self.completed_at: float = 0

    def to_dict(self) -> dict[str, Any]:
        return {
            "task_id": self.task_id,
            "task_type": self.task_type.value,
            "status": self.status.value,
            "progress": self.progress,
            "message": self.message,
            "result": self.result,
            "error": self.error,
            "provider_id": self.provider_id,
            "params": self.params,
            "created_at": self.created_at,
            "started_at": self.started_at,
            "completed_at": self.completed_at,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Task":
        task = cls(
            task_id=data["task_id"],
            task_type=TaskType(data["task_type"]),
            params=data.get("params", {}),
            provider_id=data.get("provider_id", ""),
        )
        task.status = TaskStatus(data["status"])
        task.progress = data.get("progress", 0)
        task.message = data.get("message", "")
        task.result = data.get("result", {})
        task.error = data.get("error", "")
        task.created_at = data.get("created_at", 0)
        task.started_at = data.get("started_at", 0)
        task.completed_at = data.get("completed_at", 0)
        return task


class TaskService:
    def __init__(self):
        self._tasks: dict[str, Task] = {}
        self._queue: asyncio.Queue[Task] = asyncio.Queue()
        self._worker_task: asyncio.Task | None = None
        self._data_dir = Path("data/tasks")
        self._images_dir = Path("data/assets/images")
        self._videos_dir = Path("data/assets/videos")
        self._ensure_dirs()

    def _ensure_dirs(self):
        self._data_dir.mkdir(parents=True, exist_ok=True)
        self._images_dir.mkdir(parents=True, exist_ok=True)
        self._videos_dir.mkdir(parents=True, exist_ok=True)

    async def _send_ws_update(
        self,
        task: Task,
        event: str,
        extra_data: Optional[dict] = None
    ):
        """通过 WebSocket 发送任务状态更新"""
        if not WS_MANAGER_AVAILABLE or ws_manager is None:
            return
        
        project_id = task.params.get("project_id", "")
        if not project_id:
            return
        
        try:
            await ws_manager.send_task_update(
                project_id=project_id,
                task_id=task.task_id,
                event_type=event,
                data={
                    "status": task.status.value,
                    "progress": task.progress,
                    "message": task.message,
                    "result": task.result,
                    "error": task.error,
                    **(extra_data or {})
                }
            )
        except Exception as e:
            print(f"WebSocket update failed: {e}")

    def _get_task_file_path(self, task_id: str) -> Path:
        return self._data_dir / f"{task_id}.json"

    def _save_task(self, task: Task):
        file_path = self._get_task_file_path(task.task_id)
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(task.to_dict(), f, ensure_ascii=False, indent=2)

    def _load_task(self, task_id: str) -> Task | None:
        file_path = self._get_task_file_path(task_id)
        if not file_path.exists():
            return None
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return Task.from_dict(data)
        except Exception:
            return None

    def create_task(
        self,
        task_type: TaskType,
        params: dict[str, Any],
        provider_id: str = "",
    ) -> Task:
        task_id = str(uuid.uuid4())
        task = Task(
            task_id=task_id,
            task_type=task_type,
            params=params,
            provider_id=provider_id,
        )
        self._tasks[task_id] = task
        self._save_task(task)
        return task

    async def submit_task(
        self,
        task_type: TaskType,
        params: dict[str, Any],
        provider_id: str = "",
    ) -> str:
        task = self.create_task(task_type, params, provider_id)
        await self._queue.put(task)
        if self._worker_task is None or self._worker_task.done():
            self._worker_task = asyncio.create_task(self._worker())
        return task.task_id

    def get_task(self, task_id: str) -> Task | None:
        if task_id in self._tasks:
            return self._tasks[task_id]
        return self._load_task(task_id)

    def get_task_status(self, task_id: str) -> dict[str, Any] | None:
        task = self.get_task(task_id)
        if task is None:
            return None
        return {
            "task_id": task.task_id,
            "status": task.status.value,
            "progress": task.progress,
            "message": task.message,
            "result": task.result,
            "error": task.error,
            "created_at": task.created_at,
            "started_at": task.started_at,
            "completed_at": task.completed_at,
        }

    async def _worker(self):
        while True:
            try:
                task = await self._queue.get()
                if task is None:
                    break
                await self._execute_task(task)
                self._queue.task_done()
            except Exception as e:
                print(f"Task worker error: {e}")

    async def _execute_task(self, task: Task):
        task.status = TaskStatus.RUNNING
        task.started_at = time.time()
        task.message = "任务开始执行"
        task.progress = 5
        self._save_task(task)
        
        # 发送 WebSocket 状态更新
        await self._send_ws_update(task, "started")

        try:
            if task.task_type == TaskType.IMAGE_GENERATION:
                await self._execute_image_generation(task)
            elif task.task_type == TaskType.VIDEO_GENERATION:
                await self._execute_video_generation(task)
            else:
                raise ValueError(f"Unsupported task type: {task.task_type}")

            task.status = TaskStatus.SUCCESS
            task.completed_at = time.time()
            task.progress = 100
            if not task.message:
                task.message = "任务完成"
            
            # 发送 WebSocket 完成更新
            await self._send_ws_update(task, "completed")
        except Exception as e:
            task.status = TaskStatus.FAILED
            task.completed_at = time.time()
            task.error = str(e)
            task.message = f"任务失败: {str(e)}"
            print(f"Task {task.task_id} failed: {e}")
            
            # 发送 WebSocket 失败更新
            await self._send_ws_update(task, "failed")

        self._save_task(task)

    async def _execute_image_generation(self, task: Task):
        params = task.params
        provider_id = task.provider_id or params.get("provider_id", "")

        if not provider_id:
            raise ValueError("Provider ID is required")

        provider = provider_manager.get(provider_id)
        if provider is None:
            raise ValueError(f"Provider not found: {provider_id}")

        config_record = provider_config_store.get_config(provider_id)
        if config_record is None:
            raise ValueError(f"Provider config not found: {provider_id}")

        task.progress = 10
        task.message = "正在调用图像生成 API..."
        self._save_task(task)
        await self._send_ws_update(task, "progress")

        result = await provider.generate_image(config_record.config, params)

        task.progress = 80
        task.message = "正在保存图片..."
        self._save_task(task)
        await self._send_ws_update(task, "progress")

        image_urls: list[str] = []
        if result.result_url:
            if result.result_url.startswith("http"):
                import httpx

                async with httpx.AsyncClient(timeout=60.0) as client:
                    response = await client.get(result.result_url)
                    response.raise_for_status()
                    image_path = self._images_dir / f"{task.task_id}_0.png"
                    with open(image_path, "wb") as f:
                        f.write(response.content)
                    image_urls.append(f"/static/images/{task.task_id}_0.png")
            else:
                image_urls.append(result.result_url)

        if result.result_url and isinstance(result.result_url, list):
            for idx, url in enumerate(result.result_url):
                if url.startswith("http"):
                    import httpx

                    async with httpx.AsyncClient(timeout=60.0) as client:
                        response = await client.get(url)
                        response.raise_for_status()
                        image_path = self._images_dir / f"{task.task_id}_{idx}.png"
                        with open(image_path, "wb") as f:
                            f.write(response.content)
                        image_urls.append(f"/static/images/{task.task_id}_{idx}.png")
                else:
                    image_urls.append(url)

        if not image_urls and hasattr(result, "images") and result.images:
            for idx, img_data in enumerate(result.images):
                if isinstance(img_data, bytes):
                    image_path = self._images_dir / f"{task.task_id}_{idx}.png"
                    with open(image_path, "wb") as f:
                        f.write(img_data)
                    image_urls.append(f"/static/images/{task.task_id}_{idx}.png")
                elif img_data.startswith("data:image"):
                    import base64

                    header, encoded = img_data.split(",", 1)
                    img_bytes = base64.b64decode(encoded)
                    image_path = self._images_dir / f"{task.task_id}_{idx}.png"
                    with open(image_path, "wb") as f:
                        f.write(img_bytes)
                    image_urls.append(f"/static/images/{task.task_id}_{idx}.png")

        data = result.model_dump() if hasattr(result, "model_dump") else {}
        task.result = {
            "images": image_urls,
            "provider_result": data,
        }
        task.progress = 95
        self._save_task(task)

    async def _execute_video_generation(self, task: Task):
        params = task.params
        provider_id = task.provider_id or params.get("provider_id", "")

        if not provider_id:
            raise ValueError("Provider ID is required")

        provider = provider_manager.get(provider_id)
        if provider is None:
            raise ValueError(f"Provider not found: {provider_id}")

        config_record = provider_config_store.get_config(provider_id)
        if config_record is None:
            raise ValueError(f"Provider config not found: {provider_id}")

        task.progress = 10
        task.message = "正在调用视频生成 API..."
        self._save_task(task)
        await self._send_ws_update(task, "progress")

        result = await provider.generate_video(config_record.config, params)

        task.progress = 80
        task.message = "正在保存视频..."
        self._save_task(task)
        await self._send_ws_update(task, "progress")

        video_urls: list[str] = []
        if result.result_url:
            if isinstance(result.result_url, str):
                if result.result_url.startswith("http"):
                    import httpx

                    async with httpx.AsyncClient(timeout=300.0) as client:
                        response = await client.get(result.result_url)
                        response.raise_for_status()
                        video_path = self._videos_dir / f"{task.task_id}.mp4"
                        with open(video_path, "wb") as f:
                            f.write(response.content)
                        video_urls.append(f"/static/videos/{task.task_id}.mp4")
                else:
                    video_urls.append(result.result_url)
            elif isinstance(result.result_url, list):
                for idx, url in enumerate(result.result_url):
                    if url.startswith("http"):
                        import httpx

                        async with httpx.AsyncClient(timeout=300.0) as client:
                            response = await client.get(url)
                            response.raise_for_status()
                            video_path = self._videos_dir / f"{task.task_id}_{idx}.mp4"
                            with open(video_path, "wb") as f:
                                f.write(response.content)
                            video_urls.append(f"/static/videos/{task.task_id}_{idx}.mp4")
                    else:
                        video_urls.append(url)

        if not video_urls and hasattr(result, "videos") and result.videos:
            for idx, video_data in enumerate(result.videos):
                if isinstance(video_data, bytes):
                    video_path = self._videos_dir / f"{task.task_id}_{idx}.mp4"
                    with open(video_path, "wb") as f:
                        f.write(video_data)
                    video_urls.append(f"/static/videos/{task.task_id}_{idx}.mp4")
                elif video_data.startswith("data:video"):
                    import base64

                    header, encoded = video_data.split(",", 1)
                    video_bytes = base64.b64decode(encoded)
                    video_path = self._videos_dir / f"{task.task_id}_{idx}.mp4"
                    with open(video_path, "wb") as f:
                        f.write(video_bytes)
                    video_urls.append(f"/static/videos/{task.task_id}_{idx}.mp4")

        data = result.model_dump() if hasattr(result, "model_dump") else {}
        task.result = {
            "videos": video_urls,
            "provider_result": data,
        }
        task.progress = 95
        self._save_task(task)


task_service = TaskService()
