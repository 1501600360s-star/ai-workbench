from fastapi import APIRouter, HTTPException, Query

from app.models.brainstorm_card import (
    BrainstormCard,
    CardCreateRequest,
    CardUpdateRequest,
)
from app.store import project_store
from app.store import brainstorm_card_store

router = APIRouter(prefix="/projects/{project_id}/cards", tags=["创意卡片"])


@router.get("", response_model=list[BrainstormCard])
async def list_cards(
    project_id: str,
    type: str | None = Query(None),
    status: str | None = Query(None),
):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    return brainstorm_card_store.list_cards(project_id, card_type=type, status=status)


@router.get("/{card_id}", response_model=BrainstormCard)
async def get_card(project_id: str, card_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    card = brainstorm_card_store.get_card(project_id, card_id)
    if card is None:
        raise HTTPException(status_code=404, detail="卡片不存在")
    return card


@router.post("", response_model=BrainstormCard)
async def create_card(project_id: str, request: CardCreateRequest):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    card = brainstorm_card_store.create_card(
        project_id,
        card_type=request.type,
        title=request.title,
        content=request.content,
        negative_content=request.negative_content,
        tags=request.tags,
        source_step_id=request.source_step_id,
        source_message_id=request.source_message_id,
    )
    if card is None:
        raise HTTPException(status_code=500, detail="创建卡片失败")
    return card


@router.put("/{card_id}", response_model=BrainstormCard)
async def update_card(project_id: str, card_id: str, request: CardUpdateRequest):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    card = brainstorm_card_store.update_card(
        project_id,
        card_id,
        title=request.title,
        content=request.content,
        negative_content=request.negative_content,
        tags=request.tags,
        image_url=request.image_url,
        metadata=request.metadata,
    )
    if card is None:
        raise HTTPException(status_code=404, detail="卡片不存在")
    return card


@router.delete("/{card_id}")
async def delete_card(project_id: str, card_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    success = brainstorm_card_store.delete_card(project_id, card_id)
    if not success:
        raise HTTPException(status_code=404, detail="卡片不存在")
    return {"success": True}


@router.post("/{card_id}/confirm", response_model=BrainstormCard)
async def confirm_card(project_id: str, card_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    card = brainstorm_card_store.confirm_card(project_id, card_id)
    if card is None:
        raise HTTPException(status_code=404, detail="卡片不存在")
    return card


@router.post("/{card_id}/sync", response_model=BrainstormCard)
async def sync_card(
    project_id: str,
    card_id: str,
    canvas_id: str = Query(""),
    canvas_node_id: str = Query(""),
):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    card = brainstorm_card_store.sync_card(
        project_id,
        card_id,
        canvas_id=canvas_id,
        canvas_node_id=canvas_node_id,
    )
    if card is None:
        raise HTTPException(status_code=404, detail="卡片不存在")
    return card
