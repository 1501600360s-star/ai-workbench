from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any

from app.store import project_store

router = APIRouter(prefix="/projects", tags=["画布管理"])


class CanvasData(BaseModel):
    canvas: dict[str, Any]


def _is_valid_tldraw_snapshot(data: Any) -> bool:
    """判断数据是否为有效的 tldraw snapshot。

    有效 snapshot 的判断标准：
    1. 数据包含 schema 和 document 字段；或
    2. 数据包含 document 字段，且 document 包含 store 字段。
    """
    if not isinstance(data, dict):
        return False
    # 情况 1：顶层同时包含 schema 和 document
    if isinstance(data.get("schema"), dict) and isinstance(data.get("document"), dict):
        return True
    # 情况 2：顶层包含 document，且 document 中包含 store
    document = data.get("document")
    if isinstance(document, dict) and isinstance(document.get("store"), dict):
        return True
    return False


@router.get("/{project_id}/canvas")
async def get_canvas(project_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    canvas = project.data.get("canvas", {})

    # 验证画布数据是否为有效的 tldraw snapshot
    if not _is_valid_tldraw_snapshot(canvas):
        # 数据无效，清空项目中的无效画布数据并返回空对象
        if "canvas" in project.data:
            data = project.data.copy()
            data["canvas"] = {}
            project_store.update_project(project_id, data=data)
        return {
            "project_id": project_id,
            "canvas": {},
        }

    return {
        "project_id": project_id,
        "canvas": canvas,
    }


@router.put("/{project_id}/canvas")
async def update_canvas(project_id: str, canvas_data: CanvasData):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    data = project.data.copy()
    data["canvas"] = canvas_data.canvas
    updated = project_store.update_project(project_id, data=data)
    if updated is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    return {
        "project_id": project_id,
        "canvas": updated.data.get("canvas", {}),
    }
