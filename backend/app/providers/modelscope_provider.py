from typing import Any

from app.providers.openai_compatible import OpenAICompatibleProvider


class ModelScopeProvider(OpenAICompatibleProvider):
    provider_id = "modelscope"
    provider_name = "ModelScope 魔搭"
    description = "阿里云魔搭社区，支持文生图、聊天补全等多种 AI 能力"
    icon = "🤖"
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
                        "hint": "ModelScope API 密钥",
                    },
                    {
                        "name": "base_url",
                        "label": "Base URL",
                        "type": "text",
                        "placeholder": "https://api.modelscope.cn/api/v1",
                        "hint": "API 基础地址，默认 https://api.modelscope.cn/api/v1",
                        "defaultValue": "https://api.modelscope.cn/api/v1",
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
                        "placeholder": "qwen-plus",
                        "hint": "默认使用的聊天模型",
                    },
                    {
                        "name": "default_image_model",
                        "label": "默认图像模型",
                        "type": "text",
                        "placeholder": "flux-schnell",
                        "hint": "默认使用的图像生成模型",
                    },
                ],
            },
        ],
    }

    def _get_base_url(self, config: dict[str, Any]) -> str:
        base_url = config.get("base_url", "https://api.modelscope.cn/api/v1")
        return base_url.rstrip("/")
