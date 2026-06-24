from typing import Any

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.services.task_service import task_service, TaskType


router = APIRouter(prefix="/tasks", tags=["任务管理"])


class ImageGenerationRequest(BaseModel):
    provider_id: str
    model: str = ""
    prompt: str
    negative_prompt: str = ""
    width: int = 1024
    height: int = 1024
    steps: int = 30
    cfg_scale: float = 7.0
    sampler: str = ""
    seed: int = -1
    n: int = 1
    quality: str = "standard"
    style: str = "vivid"


class VideoGenerationRequest(BaseModel):
    provider_id: str
    model: str = ""
    prompt: str
    negative_prompt: str = ""
    duration: float = 5.0
    fps: int = 24
    width: int = 720
    height: int = 1280
    seed: int = -1
    reference_image_url: str = ""
    reference_image2_url: str = ""
    motion_scale: float = 1.0


class TaskSubmitResponse(BaseModel):
    task_id: str
    status: str


class TaskStatusResponse(BaseModel):
    task_id: str
    status: str
    progress: int
    message: str
    result: dict[str, Any] = Field(default_factory=dict)
    error: str = ""
    created_at: float = 0
    started_at: float = 0
    completed_at: float = 0


@router.post("/image", response_model=TaskSubmitResponse)
async def submit_image_task(request: ImageGenerationRequest):
    params = request.model_dump()
    task_id = await task_service.submit_task(
        task_type=TaskType.IMAGE_GENERATION,
        params=params,
        provider_id=request.provider_id,
    )
    return TaskSubmitResponse(task_id=task_id, status="pending")


@router.post("/video", response_model=TaskSubmitResponse)
async def submit_video_task(request: VideoGenerationRequest):
    params = request.model_dump()
    task_id = await task_service.submit_task(
        task_type=TaskType.VIDEO_GENERATION,
        params=params,
        provider_id=request.provider_id,
    )
    return TaskSubmitResponse(task_id=task_id, status="pending")


@router.get("/{task_id}", response_model=TaskStatusResponse)
async def get_task_status(task_id: str):
    status = task_service.get_task_status(task_id)
    if status is None:
        raise HTTPException(status_code=404, detail="任务不存在")
    return TaskStatusResponse(**status)
