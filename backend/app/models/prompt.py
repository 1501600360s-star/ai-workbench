import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class PromptFolder(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    parent_id: str | None = None
    created_at: float = Field(default_factory=lambda: datetime.now().timestamp())


class PromptFolderCreate(BaseModel):
    name: str
    parent_id: str | None = None


class PromptFolderUpdate(BaseModel):
    name: str | None = None
    parent_id: str | None = None


class PromptItem(BaseModel):
    model_config = {"protected_namespaces": ()}

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    category_id: str
    positive_prompt: str
    negative_prompt: str = ""
    tags: list[str] = Field(default_factory=list)
    model_preset: dict = Field(default_factory=dict)
    description: str = ""
    image_url: str = ""
    is_favorite: bool = False
    usage_count: int = 0
    created_at: float = Field(default_factory=lambda: datetime.now().timestamp())
    updated_at: float = Field(default_factory=lambda: datetime.now().timestamp())


class PromptItemCreate(BaseModel):
    model_config = {"protected_namespaces": ()}

    title: str
    category_id: str
    positive_prompt: str
    negative_prompt: str = ""
    tags: list[str] = Field(default_factory=list)
    model_preset: dict = Field(default_factory=dict)
    description: str = ""
    image_url: str = ""
    is_favorite: bool = False


class PromptItemUpdate(BaseModel):
    model_config = {"protected_namespaces": ()}

    title: str | None = None
    category_id: str | None = None
    positive_prompt: str | None = None
    negative_prompt: str | None = None
    tags: list[str] | None = None
    model_preset: dict | None = None
    description: str | None = None
    image_url: str | None = None
    is_favorite: bool | None = None
