from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from app.models.screenwriting import (
    ScreenwritingState,
    ChatMessage,
    ChatRequest,
    StepUpdateRequest,
)
from app.services import screenwriting_service
from app.store import project_store

router = APIRouter(prefix="/projects/{project_id}/screenwriting", tags=["编剧工作流"])


@router.get("", response_model=ScreenwritingState)
async def get_screenwriting_state(project_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    state = screenwriting_service.get_or_create_state(project_id)
    return state


@router.put("/step/{step_id}", response_model=ScreenwritingState)
async def update_step(project_id: str, step_id: int, step_data: StepUpdateRequest):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    state = screenwriting_service.update_step_status(
        project_id,
        step_id,
        status=step_data.status,
        summary=step_data.summary,
        output=step_data.output,
    )
    if state is None:
        raise HTTPException(status_code=404, detail="状态不存在")
    return state


@router.get("/messages", response_model=list[ChatMessage])
async def get_messages(project_id: str, step_id: int = Query(...)):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    state = screenwriting_service.get_or_create_state(project_id)
    return [msg for msg in state.messages if msg.step_id == step_id]


@router.post("/chat", response_model=ChatMessage)
async def send_chat_message(project_id: str, chat_request: ChatRequest):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    state = screenwriting_service.get_or_create_state(project_id)
    step_id = chat_request.step_id if chat_request.step_id is not None else state.current_step
    ai_message = await screenwriting_service.chat_with_llm(
        project_id,
        step_id,
        chat_request.message,
    )
    return ai_message


@router.post("/chat/stream")
async def send_chat_message_stream(project_id: str, chat_request: ChatRequest):
    """流式聊天端点，使用 SSE 推送增量内容。"""
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    state = screenwriting_service.get_or_create_state(project_id)
    step_id = chat_request.step_id if chat_request.step_id is not None else state.current_step

    async def event_generator():
        async for payload in screenwriting_service.chat_with_llm_stream(
            project_id, step_id, chat_request.message
        ):
            yield f"data: {payload}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/next-step", response_model=ScreenwritingState)
async def go_to_next_step(project_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    state = screenwriting_service.next_step(project_id)
    if state is None:
        raise HTTPException(status_code=404, detail="状态不存在")
    return state


@router.post("/prev-step", response_model=ScreenwritingState)
async def go_to_prev_step(project_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    state = screenwriting_service.prev_step(project_id)
    if state is None:
        raise HTTPException(status_code=404, detail="状态不存在")
    return state


@router.post("/go-to-step", response_model=ScreenwritingState)
async def go_to_specific_step(project_id: str, step_id: int = Query(...)):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    state = screenwriting_service.go_to_step(project_id, step_id)
    if state is None:
        raise HTTPException(status_code=404, detail="状态不存在")
    return state
