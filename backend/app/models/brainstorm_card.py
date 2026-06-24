from pydantic import BaseModel, Field


class BrainstormCard(BaseModel):
    id: str
    type: str
    title: str
    content: str
    negative_content: str = ""
    tags: list[str] = Field(default_factory=list)
    status: str = "draft"
    image_url: str = ""
    linked_canvas_node_id: str = ""
    linked_canvas_id: str = ""
    metadata: dict = Field(default_factory=dict)
    created_at: float
    updated_at: float
    source_step_id: int = 0
    source_message_id: str = ""


class CardCreateRequest(BaseModel):
    type: str
    title: str
    content: str
    negative_content: str = ""
    tags: list[str] = Field(default_factory=list)
    source_step_id: int = 0
    source_message_id: str = ""


class CardUpdateRequest(BaseModel):
    title: str | None = None
    content: str | None = None
    negative_content: str | None = None
    tags: list[str] | None = None
    image_url: str | None = None
    metadata: dict | None = None
