from pydantic import BaseModel, Field


class WorkflowStep(BaseModel):
    id: int
    name: str
    description: str
    status: str = "pending"
    summary: str = ""
    output: dict = Field(default_factory=dict)


class ChatMessage(BaseModel):
    id: str
    role: str
    content: str
    timestamp: float
    step_id: int


class ScreenwritingState(BaseModel):
    current_step: int = 0
    steps: list[WorkflowStep] = Field(default_factory=list)
    messages: list[ChatMessage] = Field(default_factory=list)


class ChatRequest(BaseModel):
    message: str
    step_id: int | None = None


class StepUpdateRequest(BaseModel):
    status: str | None = None
    summary: str | None = None
    output: dict | None = None
