"""生图模块 API

提供独立的图片生成端点（不依赖画布节点），并支持生图历史的持久化。
历史记录存储在 project.data["image_gen_history"] 中。
"""

import time
import uuid
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.models.provider import TaskStatusEnum
from app.providers.manager import provider_manager
from app.store import project_store
from app.store import provider_config_store

router = APIRouter(prefix="/projects", tags=["生图模块"])

# 生图模块统一使用 openai_compatible provider，engine 仅影响 UI 显示
DEFAULT_PROVIDER_ID = "openai_compatible"


class GenerateImageRequest(BaseModel):
    """生图请求参数"""

    prompt: str
    negative_prompt: str = ""
    width: int = 1024
    height: int = 1024
    model: str | None = None
    engine: str = "local"


class ImageGenItem(BaseModel):
    """生图历史项"""

    id: str
    url: str
    prompt: str
    negative_prompt: str = ""
    width: int = 0
    height: int = 0
    model: str = ""
    created_at: float = 0


class GenerateImageResponse(BaseModel):
    """生图响应"""

    id: str
    url: str
    prompt: str
    negative_prompt: str = ""
    width: int = 0
    height: int = 0
    model: str = ""
    created_at: float = 0
    task_id: str = ""


class SaveHistoryRequest(BaseModel):
    """保存生图历史请求"""

    history: list[ImageGenItem] = Field(default_factory=list)


def _format_size(width: int, height: int) -> str:
    """将宽高格式化为 OpenAI 图像 API 所需的 size 字符串。"""
    return f"{width}x{height}"


@router.post("/{project_id}/image-gen/generate", response_model=GenerateImageResponse)
async def generate_image(project_id: str, request: GenerateImageRequest):
    """调用 provider 生成图片

    流程：
    1. 校验项目存在
    2. 从 provider_config_store 读取 openai_compatible 配置
    3. 调用 provider.generate_image()
    4. 返回包含 url 和元信息的响应
    """
    # 校验项目存在
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    # 读取 provider 配置
    config_record = provider_config_store.get_config(DEFAULT_PROVIDER_ID)
    if config_record is None:
        raise HTTPException(
            status_code=400,
            detail="未配置 openai_compatible 提供商，请先在设置中完成配置",
        )

    provider = provider_manager.get(DEFAULT_PROVIDER_ID)
    if provider is None:
        raise HTTPException(status_code=500, detail="提供商未注册")

    # 构造生图参数
    model = request.model or config_record.config.get("default_image_model", "dall-e-3")
    params: dict[str, Any] = {
        "prompt": request.prompt,
        "model": model,
        "size": _format_size(request.width, request.height),
        "response_format": "url",
    }
    if request.negative_prompt:
        params["negative_prompt"] = request.negative_prompt

    try:
        task_result = await provider.generate_image(config_record.config, params)
    except Exception as e:
        # 透传 provider 调用过程中的错误信息
        raise HTTPException(status_code=502, detail=f"生图调用失败: {e}") from e

    if task_result.status != TaskStatusEnum.completed:
        raise HTTPException(
            status_code=502,
            detail=f"生图未完成: {task_result.message}",
        )

    if not task_result.result_url:
        raise HTTPException(status_code=502, detail="生图返回的 URL 为空")

    created_at = time.time()
    item_id = str(uuid.uuid4())
    return GenerateImageResponse(
        id=item_id,
        url=task_result.result_url,
        prompt=request.prompt,
        negative_prompt=request.negative_prompt,
        width=request.width,
        height=request.height,
        model=model,
        created_at=created_at,
        task_id=task_result.task_id,
    )


@router.get("/{project_id}/image-gen/history", response_model=list[ImageGenItem])
async def get_image_gen_history(project_id: str):
    """获取生图历史"""
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    history = project.data.get("image_gen_history", [])
    # 过滤无效项，确保字段完整
    valid: list[ImageGenItem] = []
    for item in history:
        try:
            valid.append(ImageGenItem(**item))
        except Exception:
            # 跳过结构不兼容的历史项
            continue
    return valid


@router.put("/{project_id}/image-gen/history")
async def save_image_gen_history(project_id: str, request: SaveHistoryRequest):
    """保存生图历史到 project.data["image_gen_history"]"""
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    # 序列化为可 JSON 持久化的字典列表
    history_data = [item.model_dump() for item in request.history]

    data = project.data.copy()
    data["image_gen_history"] = history_data
    updated = project_store.update_project(project_id, data=data)
    if updated is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    return {"success": True}
