import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class AssetFolder(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    parent_id: str | None = None
    created_at: float = Field(default_factory=lambda: datetime.now().timestamp())


class AssetFolderCreate(BaseModel):
    name: str
    parent_id: str | None = None


class AssetFolderUpdate(BaseModel):
    name: str | None = None
    parent_id: str | None = None


class Asset(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str
    folder_id: str = "default"
    file_path: str = ""
    url: str = ""
    thumbnail_url: str = ""
    size: int = 0
    width: int = 0
    height: int = 0
    duration: float = 0
    metadata: dict = Field(default_factory=dict)
    source: str = "upload"
    source_node_id: str = ""
    created_at: float = Field(default_factory=lambda: datetime.now().timestamp())
    updated_at: float = Field(default_factory=lambda: datetime.now().timestamp())


class AssetCreate(BaseModel):
    name: str
    type: str
    folder_id: str = "default"
    file_path: str = ""
    url: str = ""
    thumbnail_url: str = ""
    size: int = 0
    width: int = 0
    height: int = 0
    duration: float = 0
    metadata: dict = Field(default_factory=dict)
    source: str = "upload"
    source_node_id: str = ""


class AssetUpdate(BaseModel):
    name: str | None = None
    folder_id: str | None = None
    metadata: dict | None = None


class AssetUploadResponse(BaseModel):
    assets: list[Asset]
