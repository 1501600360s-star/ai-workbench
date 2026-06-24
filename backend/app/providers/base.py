from typing import Any

from app.models.provider import (
    ChatResult,
    ModelInfo,
    TaskResult,
    TaskStatus,
)


class BaseProvider:
    provider_id: str = ""
    provider_name: str = ""
    description: str = ""
    icon: str = ""
    config_schema: dict[str, Any] = {}

    async def validate_config(self, config: dict[str, Any]) -> bool:
        return True

    async def test_connection(self, config: dict[str, Any]) -> bool:
        raise NotImplementedError

    async def list_models(self, config: dict[str, Any]) -> list[ModelInfo]:
        raise NotImplementedError

    async def generate_image(self, config: dict[str, Any], params: dict[str, Any]) -> TaskResult:
        raise NotImplementedError

    async def generate_video(self, config: dict[str, Any], params: dict[str, Any]) -> TaskResult:
        raise NotImplementedError

    async def chat_completion(
        self,
        config: dict[str, Any],
        messages: list[dict[str, str]],
        **kwargs: Any,
    ) -> ChatResult:
        raise NotImplementedError

    async def get_task_status(self, config: dict[str, Any], task_id: str) -> TaskStatus:
        raise NotImplementedError
