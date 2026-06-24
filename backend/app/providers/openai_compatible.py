from typing import Any, AsyncGenerator

import httpx

from app.models.provider import (
    ChatResult,
    ModelInfo,
    ModelType,
    TaskResult,
    TaskStatus,
    TaskStatusEnum,
)
from app.providers.base import BaseProvider


class OpenAICompatibleProvider(BaseProvider):
    provider_id = "openai_compatible"
    provider_name = "自定义 OpenAI 兼容"
    description = "支持所有 OpenAI API 兼容的平台，如 OpenAI、Azure OpenAI、DeepSeek、Qwen 等"
    icon = "⚙️"
    config_schema = {
        "groups": [
            {
                "title": "基础配置",
                "fields": [
                    {
                        "name": "api_key",
                        "label": "API Key",
                        "type": "text",
                        "placeholder": "sk-...",
                        "hint": "API 密钥",
                    },
                    {
                        "name": "base_url",
                        "label": "Base URL",
                        "type": "text",
                        "placeholder": "https://api.openai.com/v1",
                        "hint": "API 基础地址",
                    },
                    {
                        "name": "api_version",
                        "label": "API 版本",
                        "type": "text",
                        "placeholder": "可选，如 2024-02-15-preview",
                        "hint": "Azure OpenAI 等需要指定版本",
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
                        "placeholder": "gpt-3.5-turbo",
                        "hint": "默认使用的聊天模型",
                    },
                    {
                        "name": "default_image_model",
                        "label": "默认图像模型",
                        "type": "text",
                        "placeholder": "dall-e-3",
                        "hint": "默认使用的图像生成模型",
                    },
                ],
            },
        ],
    }

    def _get_headers(self, config: dict[str, Any]) -> dict[str, str]:
        headers = {
            "Content-Type": "application/json",
        }
        api_key = config.get("api_key", "")
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        return headers

    def _get_base_url(self, config: dict[str, Any]) -> str:
        base_url = config.get("base_url", "https://api.openai.com/v1")
        return base_url.rstrip("/")

    def _build_url(self, config: dict[str, Any], path: str) -> str:
        base_url = self._get_base_url(config)
        api_version = config.get("api_version", "")
        url = f"{base_url}{path}"
        if api_version and "?" not in url:
            url = f"{url}?api-version={api_version}"
        return url

    async def validate_config(self, config: dict[str, Any]) -> bool:
        api_key = config.get("api_key", "")
        base_url = config.get("base_url", "")
        if not api_key:
            return False
        if not base_url:
            return False
        return True

    async def test_connection(self, config: dict[str, Any]) -> bool:
        try:
            url = self._build_url(config, "/models")
            headers = self._get_headers(config)
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(url, headers=headers)
                return response.status_code == 200
        except Exception:
            return False

    async def list_models(self, config: dict[str, Any]) -> list[ModelInfo]:
        try:
            url = self._build_url(config, "/models")
            headers = self._get_headers(config)
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(url, headers=headers)
                if response.status_code != 200:
                    return []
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
                return models
        except Exception:
            return []

    def _infer_model_type(self, model_id: str) -> ModelType:
        model_lower = model_id.lower()
        if any(
            keyword in model_lower
            for keyword in ["dall-e", "image", "sd", "stable-diffusion", "flux"]
        ):
            return ModelType.image
        if any(
            keyword in model_lower
            for keyword in ["video", "sora", "kling", "vidu"]
        ):
            return ModelType.video
        if any(
            keyword in model_lower
            for keyword in ["embedding", "embed"]
        ):
            return ModelType.embedding
        return ModelType.chat

    async def chat_completion(
        self,
        config: dict[str, Any],
        messages: list[dict[str, str]],
        **kwargs: Any,
    ) -> ChatResult:
        url = self._build_url(config, "/chat/completions")
        headers = self._get_headers(config)
        model = kwargs.get("model") or config.get("default_chat_model", "gpt-3.5-turbo")
        body: dict[str, Any] = {
            "model": model,
            "messages": messages,
        }
        for key in ["temperature", "max_tokens", "top_p", "stream"]:
            if key in kwargs:
                body[key] = kwargs[key]
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, headers=headers, json=body)
            response.raise_for_status()
            data = response.json()
            choice = data["choices"][0]
            return ChatResult(
                content=choice["message"]["content"],
                model=data.get("model", model),
                usage=data.get("usage", {}),
                finish_reason=choice.get("finish_reason", ""),
            )

    async def vision_chat(
        self,
        config: dict[str, Any],
        messages: list[dict[str, Any]],
        **kwargs: Any,
    ) -> ChatResult:
        """视觉模型聊天补全，支持传入图片 URL 或 base64 数据。

        messages 格式遵循 OpenAI Vision API：
        [
          {"role": "system", "content": "系统提示词"},
          {"role": "user", "content": [
            {"type": "text", "text": "用户文本"},
            {"type": "image_url", "image_url": {"url": "http://... 或 data:image/png;base64,..."}}
          ]}
        ]
        """
        url = self._build_url(config, "/chat/completions")
        headers = self._get_headers(config)
        # 模型优先使用 kwargs 指定，其次使用配置中的默认聊天模型
        model = kwargs.get("model") or config.get("default_chat_model", "gpt-4o")
        body: dict[str, Any] = {
            "model": model,
            "messages": messages,
        }
        # 透传部分常用参数
        for key in ["temperature", "max_tokens", "top_p", "stream"]:
            if key in kwargs:
                body[key] = kwargs[key]
        # 视觉模型调用通常耗时较长，超时设置为 60 秒
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, headers=headers, json=body)
            response.raise_for_status()
            data = response.json()
            choice = data["choices"][0]
            return ChatResult(
                content=choice["message"]["content"],
                model=data.get("model", model),
                usage=data.get("usage", {}),
                finish_reason=choice.get("finish_reason", ""),
            )

    async def chat_completion_stream(
        self,
        config: dict[str, Any],
        messages: list[dict[str, str]],
        **kwargs: Any,
    ) -> AsyncGenerator[str, None]:
        """流式聊天补全，逐块返回内容文本。"""
        url = self._build_url(config, "/chat/completions")
        headers = self._get_headers(config)
        model = kwargs.get("model") or config.get("default_chat_model", "gpt-3.5-turbo")
        body: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "stream": True,
        }
        for key in ["temperature", "max_tokens", "top_p"]:
            if key in kwargs:
                body[key] = kwargs[key]

        timeout = httpx.Timeout(connect=10.0, read=120.0, write=10.0, pool=10.0)
        async with httpx.AsyncClient(timeout=timeout) as client:
            async with client.stream(
                "POST", url, headers=headers, json=body
            ) as response:
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line:
                        continue
                    if line.startswith("data: "):
                        payload = line[6:].strip()
                    elif line.startswith("data:"):
                        payload = line[5:].strip()
                    else:
                        continue
                    if payload == "[DONE]":
                        break
                    try:
                        import json

                        chunk = json.loads(payload)
                        choices = chunk.get("choices") or []
                        if not choices:
                            continue
                        delta = choices[0].get("delta", {})
                        content_piece = delta.get("content")
                        if content_piece:
                            yield content_piece
                    except Exception:
                        # 忽略无法解析的行
                        continue

    async def generate_image(
        self,
        config: dict[str, Any],
        params: dict[str, Any],
    ) -> TaskResult:
        url = self._build_url(config, "/images/generations")
        headers = self._get_headers(config)
        model = params.get("model") or config.get("default_image_model", "dall-e-3")
        body: dict[str, Any] = {
            "model": model,
            "prompt": params.get("prompt", ""),
        }
        for key in ["n", "size", "quality", "style", "response_format"]:
            if key in params:
                body[key] = params[key]
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(url, headers=headers, json=body)
            response.raise_for_status()
            data = response.json()
            image_url = ""
            if data.get("data") and len(data["data"]) > 0:
                image_url = data["data"][0].get("url", "")
            return TaskResult(
                task_id=f"img_{id(data)}",
                status=TaskStatusEnum.completed,
                message="生成成功",
                result_url=image_url,
            )

    async def generate_video(
        self,
        config: dict[str, Any],
        params: dict[str, Any],
    ) -> TaskResult:
        url = self._build_url(config, "/videos/generations")
        headers = self._get_headers(config)
        model = params.get("model") or config.get("default_video_model", "")
        body: dict[str, Any] = {
            "model": model,
            "prompt": params.get("prompt", ""),
        }
        for key in [
            "negative_prompt",
            "duration",
            "fps",
            "width",
            "height",
            "seed",
            "reference_image_url",
            "reference_image2_url",
            "motion_scale",
        ]:
            if key in params and params[key]:
                body[key] = params[key]
        async with httpx.AsyncClient(timeout=300.0) as client:
            response = await client.post(url, headers=headers, json=body)
            response.raise_for_status()
            data = response.json()
            video_url = ""
            if data.get("data") and len(data["data"]) > 0:
                video_url = data["data"][0].get("url", "")
            return TaskResult(
                task_id=f"vid_{id(data)}",
                status=TaskStatusEnum.completed,
                message="生成成功",
                result_url=video_url,
            )

    async def get_task_status(
        self,
        config: dict[str, Any],
        task_id: str,
    ) -> TaskStatus:
        return TaskStatus(
            task_id=task_id,
            status=TaskStatusEnum.completed,
            progress=100,
            message="已完成",
        )
