from typing import Any

import httpx

from app.models.provider import (
    ChatResult,
    ModelInfo,
    ModelType,
    TaskResult,
    TaskStatusEnum,
)
from app.providers.openai_compatible import OpenAICompatibleProvider


class VolcanoProvider(OpenAICompatibleProvider):
    provider_id = "volcano"
    provider_name = "火山引擎·方舟"
    description = "字节跳动火山引擎方舟大模型平台，支持多种大模型推理"
    icon = "🌋"
    config_schema = {
        "groups": [
            {
                "title": "基础配置",
                "fields": [
                    {
                        "name": "api_key",
                        "label": "API Key",
                        "type": "text",
                        "placeholder": "xxx...",
                        "hint": "火山方舟 API 密钥",
                    },
                    {
                        "name": "base_url",
                        "label": "Base URL",
                        "type": "text",
                        "placeholder": "https://ark.cn-beijing.volces.com/api/v3",
                        "hint": "API 基础地址，默认 https://ark.cn-beijing.volces.com/api/v3",
                        "defaultValue": "https://ark.cn-beijing.volces.com/api/v3",
                    },
                    {
                        "name": "endpoint_id",
                        "label": "推理接入点 ID",
                        "type": "text",
                        "placeholder": "ep-...",
                        "hint": "可选，部分模型需要指定推理接入点",
                    },
                ],
            },
            {
                "title": "模型配置",
                "defaultCollapsed": True,
                "fields": [
                    {
                        "name": "default_chat_model",
                        "label": "默认聊天模型",
                        "type": "text",
                        "placeholder": "doubao-pro-32k",
                        "hint": "默认使用的聊天模型或接入点 ID",
                    },
                    {
                        "name": "default_image_model",
                        "label": "默认图像模型",
                        "type": "text",
                        "placeholder": "doubao-seedream",
                        "hint": "默认使用的图像生成模型",
                    },
                ],
            },
        ],
    }

    def _get_base_url(self, config: dict[str, Any]) -> str:
        base_url = config.get("base_url", "https://ark.cn-beijing.volces.com/api/v3")
        return base_url.rstrip("/")

    def _get_headers(self, config: dict[str, Any]) -> dict[str, str]:
        headers = super()._get_headers(config)
        endpoint_id = config.get("endpoint_id", "")
        if endpoint_id:
            headers["X-Resource-Id"] = endpoint_id
        return headers

    def _resolve_model(self, config: dict[str, Any], model: str | None) -> str:
        if model:
            return model
        default_model = config.get("default_chat_model", "")
        if default_model:
            return default_model
        endpoint_id = config.get("endpoint_id", "")
        if endpoint_id:
            return endpoint_id
        return "doubao-pro-32k"

    async def list_models(self, config: dict[str, Any]) -> list[ModelInfo]:
        try:
            url = self._build_url(config, "/models")
            headers = self._get_headers(config)
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(url, headers=headers)
                if response.status_code != 200:
                    return self._get_default_models()
                data = response.json()
                models: list[ModelInfo] = []
                for item in data.get("data", []):
                    model_id = item.get("id", "")
                    model_type = self._infer_model_type(model_id)
                    models.append(
                        ModelInfo(
                            id=model_id,
                            name=model_id,
                            type=model_type,
                            description=item.get("description", ""),
                        )
                    )
                if not models:
                    return self._get_default_models()
                return models
        except Exception:
            return self._get_default_models()

    def _get_default_models(self) -> list[ModelInfo]:
        return [
            ModelInfo(
                id="doubao-pro-32k",
                name="doubao-pro-32k",
                type=ModelType.chat,
                description="豆包专业版，32K 上下文",
            ),
            ModelInfo(
                id="doubao-lite-32k",
                name="doubao-lite-32k",
                type=ModelType.chat,
                description="豆包轻量版，32K 上下文",
            ),
            ModelInfo(
                id="doubao-pro-128k",
                name="doubao-pro-128k",
                type=ModelType.chat,
                description="豆包专业版，128K 上下文",
            ),
            ModelInfo(
                id="doubao-seedream",
                name="doubao-seedream",
                type=ModelType.image,
                description="豆包 Seedream 文生图模型",
            ),
            ModelInfo(
                id="doubao-seedance",
                name="doubao-seedance",
                type=ModelType.video,
                description="豆包 Seedance 视频生成模型",
            ),
        ]

    async def chat_completion(
        self,
        config: dict[str, Any],
        messages: list[dict[str, str]],
        **kwargs: Any,
    ) -> ChatResult:
        model = self._resolve_model(config, kwargs.get("model"))
        kwargs_copy = dict(kwargs)
        kwargs_copy["model"] = model
        return await super().chat_completion(config, messages, **kwargs_copy)

    async def generate_image(
        self,
        config: dict[str, Any],
        params: dict[str, Any],
    ) -> TaskResult:
        model = params.get("model") or config.get("default_image_model", "")
        if not model:
            endpoint_id = config.get("endpoint_id", "")
            if endpoint_id:
                model = endpoint_id
            else:
                model = "doubao-seedream"
        params_copy = dict(params)
        params_copy["model"] = model
        return await super().generate_image(config, params_copy)

    async def generate_video(
        self,
        config: dict[str, Any],
        params: dict[str, Any],
    ) -> TaskResult:
        model = params.get("model") or config.get("default_video_model", "")
        if not model:
            endpoint_id = config.get("endpoint_id", "")
            if endpoint_id:
                model = endpoint_id
            else:
                model = "doubao-seedance"
        params_copy = dict(params)
        params_copy["model"] = model
        return await super().generate_video(config, params_copy)
