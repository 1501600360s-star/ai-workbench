from typing import Any

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.models.provider import ModelInfo, ProviderConfig, ProviderInfo
from app.providers.manager import provider_manager
from app.store import provider_config_store

router = APIRouter(prefix="/providers", tags=["提供商管理"])


class ConfigSaveRequest(BaseModel):
    config: dict[str, Any]


class TestConnectionRequest(BaseModel):
    config: dict[str, Any]


@router.get("", response_model=list[ProviderInfo])
async def list_providers():
    return provider_manager.list_providers()


@router.get("/{provider_id}/config", response_model=ProviderConfig)
async def get_provider_config(provider_id: str):
    provider = provider_manager.get(provider_id)
    if provider is None:
        raise HTTPException(status_code=404, detail="提供商不存在")
    config = provider_config_store.get_config(provider_id)
    if config is None:
        return ProviderConfig(provider_id=provider_id, config={}, updated_at=0)
    return config


@router.put("/{provider_id}/config", response_model=ProviderConfig)
async def save_provider_config(provider_id: str, request: ConfigSaveRequest):
    provider = provider_manager.get(provider_id)
    if provider is None:
        raise HTTPException(status_code=404, detail="提供商不存在")
    is_valid = await provider.validate_config(request.config)
    if not is_valid:
        raise HTTPException(status_code=400, detail="配置验证失败")
    saved = provider_config_store.save_config(provider_id, request.config)
    return saved


@router.post("/{provider_id}/test")
async def test_provider_connection(provider_id: str, request: TestConnectionRequest):
    provider = provider_manager.get(provider_id)
    if provider is None:
        raise HTTPException(status_code=404, detail="提供商不存在")
    success = await provider.test_connection(request.config)
    if success:
        return JSONResponse(
            status_code=200,
            content={"success": True, "message": "连接测试成功"},
        )
    return JSONResponse(
        status_code=200,
        content={"success": False, "message": "连接测试失败，请检查配置"},
    )


@router.get("/{provider_id}/models", response_model=list[ModelInfo])
async def list_provider_models(provider_id: str):
    provider = provider_manager.get(provider_id)
    if provider is None:
        raise HTTPException(status_code=404, detail="提供商不存在")
    config_record = provider_config_store.get_config(provider_id)
    if config_record is None:
        raise HTTPException(status_code=400, detail="请先配置提供商")
    models = await provider.list_models(config_record.config)
    return models
