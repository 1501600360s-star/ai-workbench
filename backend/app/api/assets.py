import os
import uuid
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import JSONResponse

from app.models.asset import (
    Asset,
    AssetFolder,
    AssetFolderCreate,
    AssetFolderUpdate,
    AssetUpdate,
)
from app.store import asset_store

router = APIRouter(tags=["资产库"])

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
FILES_DIR = DATA_DIR / "assets" / "files"

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".avi", ".mkv", ".flv"}
AUDIO_EXTENSIONS = {".mp3", ".wav", ".ogg", ".flac", ".aac", ".m4a"}


def _get_asset_type(filename: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext in IMAGE_EXTENSIONS:
        return "image"
    elif ext in VIDEO_EXTENSIONS:
        return "video"
    elif ext in AUDIO_EXTENSIONS:
        return "audio"
    else:
        return "other"


def _format_file_size(size_bytes: int) -> str:
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    elif size_bytes < 1024 * 1024 * 1024:
        return f"{size_bytes / (1024 * 1024):.1f} MB"
    else:
        return f"{size_bytes / (1024 * 1024 * 1024):.1f} GB"


@router.get("/projects/{project_id}/assets/folders", response_model=list[AssetFolder])
async def list_folders(project_id: str):
    return asset_store.list_folders(project_id)


@router.post("/projects/{project_id}/assets/folders", response_model=AssetFolder, status_code=201)
async def create_folder(project_id: str, folder_data: AssetFolderCreate):
    folder = asset_store.create_folder(
        project_id,
        name=folder_data.name,
        parent_id=folder_data.parent_id,
    )
    return folder


@router.put("/projects/{project_id}/assets/folders/{folder_id}", response_model=AssetFolder)
async def update_folder(project_id: str, folder_id: str, folder_data: AssetFolderUpdate):
    updated = asset_store.update_folder(
        project_id,
        folder_id,
        name=folder_data.name,
        parent_id=folder_data.parent_id,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="文件夹不存在")
    return updated


@router.delete("/projects/{project_id}/assets/folders/{folder_id}")
async def delete_folder(project_id: str, folder_id: str):
    deleted = asset_store.delete_folder(project_id, folder_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="文件夹不存在")
    return JSONResponse(status_code=200, content={"message": "文件夹已删除"})


@router.get("/projects/{project_id}/assets", response_model=list[Asset])
async def list_assets(
    project_id: str,
    folder_id: str | None = Query(None, description="文件夹ID"),
    type: str | None = Query(None, description="资产类型"),
    search: str | None = Query(None, description="搜索关键词"),
):
    return asset_store.list_assets(
        project_id,
        folder_id=folder_id,
        asset_type=type,
        search=search,
    )


@router.get("/assets/{asset_id}", response_model=Asset)
async def get_asset(asset_id: str, project_id: str = Query(..., description="项目ID")):
    asset = asset_store.get_asset(project_id, asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="资产不存在")
    return asset


@router.post("/projects/{project_id}/assets/upload", response_model=list[Asset], status_code=201)
async def upload_assets(
    project_id: str,
    files: list[UploadFile] = File(...),
    folder_id: str = Form("default"),
):
    project_files_dir = FILES_DIR / project_id
    project_files_dir.mkdir(parents=True, exist_ok=True)

    uploaded_assets = []

    for file in files:
        if not file.filename:
            continue

        file_extension = Path(file.filename).suffix
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        file_path = project_files_dir / unique_filename

        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)

        file_size = len(content)
        asset_type = _get_asset_type(file.filename)
        url = f"/static/assets/{project_id}/{unique_filename}"

        asset = asset_store.create_asset(
            project_id,
            name=file.filename,
            type=asset_type,
            folder_id=folder_id,
            file_path=str(file_path),
            url=url,
            thumbnail_url=url if asset_type == "image" else "",
            size=file_size,
            source="upload",
        )
        uploaded_assets.append(asset)

    return uploaded_assets


@router.put("/projects/{project_id}/assets/{asset_id}", response_model=Asset)
async def update_asset(project_id: str, asset_id: str, asset_data: AssetUpdate):
    updated = asset_store.update_asset(
        project_id,
        asset_id,
        name=asset_data.name,
        folder_id=asset_data.folder_id,
        metadata=asset_data.metadata,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="资产不存在")
    return updated


@router.delete("/projects/{project_id}/assets/{asset_id}")
async def delete_asset(project_id: str, asset_id: str):
    deleted = asset_store.delete_asset(project_id, asset_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="资产不存在")
    return JSONResponse(status_code=200, content={"message": "资产已删除"})
