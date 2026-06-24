from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class ModelType(str, Enum):
    chat = "chat"
    image = "image"
    video = "video"
    embedding = "embedding"


class TaskStatusEnum(str, Enum):
    pending = "pending"
    running = "running"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


class ModelInfo(BaseModel):
    id: str
    name: str
    type: ModelType
    description: str = ""
    context_window: int = 0
    max_output_tokens: int = 0


class TaskResult(BaseModel):
    task_id: str
    status: TaskStatusEnum
    message: str = ""
    result_url: str = ""
    created_at: float = 0


class TaskStatus(BaseModel):
    task_id: str
    status: TaskStatusEnum
    progress: int = 0
    message: str = ""
    result_url: str = ""
    error: str = ""


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatResult(BaseModel):
    content: str
    model: str
    usage: dict[str, Any] = Field(default_factory=dict)
    finish_reason: str = ""


class ProviderConfig(BaseModel):
    provider_id: str
    config: dict[str, Any] = Field(default_factory=dict)
    updated_at: float = 0


class ProviderInfo(BaseModel):
    provider_id: str
    provider_name: str
    description: str = ""
    icon: str = ""
    config_schema: dict[str, Any] = Field(default_factory=dict)
