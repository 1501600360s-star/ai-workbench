from typing import Any

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.models.prompt import (
    PromptFolder,
    PromptFolderCreate,
    PromptFolderUpdate,
    PromptItem,
    PromptItemCreate,
    PromptItemUpdate,
)
from app.models.provider import TaskStatusEnum
from app.providers.manager import provider_manager
from app.services import vision_service
from app.store import prompt_store
from app.store import project_store
from app.store import provider_config_store

router = APIRouter(prefix="/prompts", tags=["提示词库"])

# 生图模块统一使用 openai_compatible provider
DEFAULT_PROVIDER_ID = "openai_compatible"


# ===== OCR 识别与反推提示词相关请求/响应模型 =====


class OCRRequest(BaseModel):
    """OCR 识别请求体。"""

    image_url: str
    model: str | None = None


class OCRResponse(BaseModel):
    """OCR 识别响应体，字段与 vision_service.ocr_prompt 返回结构对应。"""

    positive_prompt: str = ""
    negative_prompt: str = ""
    tags: list[str] = []
    raw: str = ""


class ReverseRequest(BaseModel):
    """反推提示词请求体。"""

    image_url: str
    model: str | None = None


class ReverseResponse(BaseModel):
    """反推提示词响应体。"""

    prompt: str


@router.get("/folders", response_model=list[PromptFolder])
async def list_folders():
    return prompt_store.list_folders()


@router.post("/folders", response_model=PromptFolder, status_code=201)
async def create_folder(folder_data: PromptFolderCreate):
    folder = prompt_store.create_folder(
        name=folder_data.name,
        parent_id=folder_data.parent_id,
    )
    return folder


@router.put("/folders/{folder_id}", response_model=PromptFolder)
async def update_folder(folder_id: str, folder_data: PromptFolderUpdate):
    updated = prompt_store.update_folder(
        folder_id,
        name=folder_data.name,
        parent_id=folder_data.parent_id,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="文件夹不存在")
    return updated


@router.delete("/folders/{folder_id}")
async def delete_folder(folder_id: str):
    deleted = prompt_store.delete_folder(folder_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="文件夹不存在")
    return JSONResponse(status_code=200, content={"message": "文件夹已删除"})


@router.get("", response_model=list[PromptItem])
async def list_prompts(
    folder_id: str | None = Query(None, description="文件夹ID"),
    search: str | None = Query(None, description="搜索关键词"),
):
    return prompt_store.list_prompts(folder_id=folder_id, search=search)


@router.get("/{prompt_id}", response_model=PromptItem)
async def get_prompt(prompt_id: str):
    prompt = prompt_store.get_prompt(prompt_id)
    if prompt is None:
        raise HTTPException(status_code=404, detail="提示词不存在")
    return prompt


@router.post("", response_model=PromptItem, status_code=201)
async def create_prompt(prompt_data: PromptItemCreate):
    prompt = prompt_store.create_prompt(
        title=prompt_data.title,
        category_id=prompt_data.category_id,
        positive_prompt=prompt_data.positive_prompt,
        negative_prompt=prompt_data.negative_prompt,
        tags=prompt_data.tags,
        model_preset=prompt_data.model_preset,
        description=prompt_data.description,
        is_favorite=prompt_data.is_favorite,
    )
    return prompt


@router.put("/{prompt_id}", response_model=PromptItem)
async def update_prompt(prompt_id: str, prompt_data: PromptItemUpdate):
    updated = prompt_store.update_prompt(
        prompt_id,
        title=prompt_data.title,
        category_id=prompt_data.category_id,
        positive_prompt=prompt_data.positive_prompt,
        negative_prompt=prompt_data.negative_prompt,
        tags=prompt_data.tags,
        model_preset=prompt_data.model_preset,
        description=prompt_data.description,
        is_favorite=prompt_data.is_favorite,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="提示词不存在")
    return updated


@router.delete("/{prompt_id}")
async def delete_prompt(prompt_id: str):
    deleted = prompt_store.delete_prompt(prompt_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="提示词不存在")
    return JSONResponse(status_code=200, content={"message": "提示词已删除"})


# ===== OCR 识别与反推提示词相关接口 =====


@router.post("/ocr", response_model=OCRResponse)
async def ocr_prompt(request: OCRRequest):
    """OCR 识别模式：识别图片中的提示词文字，返回正面/负面提示词与标签。"""
    try:
        result = await vision_service.ocr_prompt(request.image_url, request.model)
        return OCRResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/reverse", response_model=ReverseResponse)
async def reverse_prompt(request: ReverseRequest):
    """反推提示词模式：观察图片内容生成英文提示词。"""
    try:
        result = await vision_service.reverse_prompt(request.image_url, request.model)
        return ReverseResponse(prompt=result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===== 从提示词生成图片 =====


class GenerateFromPromptResponse(BaseModel):
    """从提示词生成图片的响应体。"""

    url: str
    task_id: str = ""


@router.post("/{prompt_id}/generate", response_model=GenerateFromPromptResponse)
async def generate_from_prompt(
    prompt_id: str,
    project_id: str = Query(..., description="项目ID，用于读取 provider 配置"),
):
    """从提示词生成图片

    流程：
    1. 从 prompt_store 获取提示词
    2. 提取 positive_prompt、negative_prompt、model_preset
    3. 校验项目存在并读取 provider 配置
    4. 调用 provider.generate_image()
    5. 返回生成结果 { url, task_id }
    """
    # 1. 从 prompt_store 获取提示词
    prompt = prompt_store.get_prompt(prompt_id)
    if prompt is None:
        raise HTTPException(status_code=404, detail="提示词不存在")

    # 2. 提取 positive_prompt、negative_prompt、model_preset
    if not prompt.positive_prompt:
        raise HTTPException(status_code=400, detail="提示词没有正面提示词，无法生成图片")

    model_preset = prompt.model_preset or {}
    model = model_preset.get("model")
    width = model_preset.get("width", 1024)
    height = model_preset.get("height", 1024)

    # 3. 校验项目存在并读取 provider 配置
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    config_record = provider_config_store.get_config(DEFAULT_PROVIDER_ID)
    if config_record is None:
        raise HTTPException(
            status_code=400,
            detail="未配置 openai_compatible 提供商，请先在设置中完成配置",
        )

    provider = provider_manager.get(DEFAULT_PROVIDER_ID)
    if provider is None:
        raise HTTPException(status_code=500, detail="提供商未注册")

    # 4. 构造生图参数并调用 provider.generate_image()
    actual_model = model or config_record.config.get("default_image_model", "dall-e-3")
    params: dict[str, Any] = {
        "prompt": prompt.positive_prompt,
        "model": actual_model,
        "size": f"{width}x{height}",
        "response_format": "url",
    }
    if prompt.negative_prompt:
        params["negative_prompt"] = prompt.negative_prompt

    try:
        task_result = await provider.generate_image(config_record.config, params)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"生图调用失败: {e}") from e

    if task_result.status != TaskStatusEnum.completed:
        raise HTTPException(
            status_code=502,
            detail=f"生图未完成: {task_result.message}",
        )

    if not task_result.result_url:
        raise HTTPException(status_code=502, detail="生图返回的 URL 为空")

    # 5. 返回生成结果
    return GenerateFromPromptResponse(
        url=task_result.result_url,
        task_id=task_result.task_id,
    )
