from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.models.timeline import (
    TimelineData,
    TimelineAsset,
    TimelineTrack,
    TimelineClip,
    SyncCanvasRequest,
)
from app.store import timeline_store, project_store

router = APIRouter(prefix="/projects/{project_id}/timeline", tags=["分镜时间轴"])


class UpdateAssetFromNodeRequest(BaseModel):
    node_id: str
    node_type: str
    node_title: str
    url: str
    thumbnail_url: str = ""
    duration: float = 3.0
    width: int = 512
    height: int = 512
    cell_id: str = ""
    metadata: dict = Field(default_factory=dict)


@router.get("", response_model=TimelineData)
async def get_timeline(project_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    data = timeline_store.get_timeline_data(project_id)
    if data is None:
        raise HTTPException(status_code=404, detail="时间轴数据不存在")
    return data


@router.put("", response_model=TimelineData)
async def save_timeline(project_id: str, data: TimelineData):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    success = timeline_store.save_timeline_data(project_id, data)
    if not success:
        raise HTTPException(status_code=500, detail="保存失败")
    updated = timeline_store.get_timeline_data(project_id)
    if updated is None:
        raise HTTPException(status_code=500, detail="保存失败")
    return updated


@router.get("/assets", response_model=list[TimelineAsset])
async def get_assets(project_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    return timeline_store.get_assets(project_id)


@router.post("/assets", response_model=TimelineAsset)
async def add_asset(project_id: str, asset: TimelineAsset):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    result = timeline_store.add_asset(project_id, asset)
    if result is None:
        raise HTTPException(status_code=500, detail="添加素材失败")
    return result


@router.delete("/assets/{asset_id}")
async def delete_asset(project_id: str, asset_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    success = timeline_store.delete_asset(project_id, asset_id)
    if not success:
        raise HTTPException(status_code=404, detail="素材不存在")
    return {"success": True}


@router.post("/sync-canvas", response_model=list[TimelineAsset])
async def sync_canvas(project_id: str, request: SyncCanvasRequest):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    new_assets = timeline_store.sync_canvas_assets(project_id, request.canvas_data)
    return new_assets


@router.post("/update-from-node", response_model=TimelineAsset)
async def update_from_node(project_id: str, request: UpdateAssetFromNodeRequest):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    result = timeline_store.update_asset_from_node(
        project_id=project_id,
        node_id=request.node_id,
        node_type=request.node_type,
        node_title=request.node_title,
        url=request.url,
        thumbnail_url=request.thumbnail_url,
        duration=request.duration,
        width=request.width,
        height=request.height,
        cell_id=request.cell_id,
        metadata=request.metadata,
    )
    if result is None:
        raise HTTPException(status_code=500, detail="更新素材失败")
    return result
