import json
import os
from datetime import datetime
from pathlib import Path
from typing import Any

from app.models.asset import Asset, AssetFolder

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
ASSETS_DIR = DATA_DIR / "assets"
FILES_DIR = ASSETS_DIR / "files"


def _get_project_dirs(project_id: str) -> tuple[Path, Path, Path]:
    project_assets_dir = ASSETS_DIR / project_id
    folders_file = project_assets_dir / "folders.json"
    assets_file = project_assets_dir / "assets.json"
    files_dir = FILES_DIR / project_id
    return project_assets_dir, folders_file, assets_file


def _ensure_dirs(project_id: str) -> None:
    project_assets_dir, folders_file, assets_file = _get_project_dirs(project_id)
    project_assets_dir.mkdir(parents=True, exist_ok=True)
    files_dir = FILES_DIR / project_id
    files_dir.mkdir(parents=True, exist_ok=True)

    if not folders_file.exists():
        _init_default_folders(project_id)
    if not assets_file.exists():
        with open(assets_file, "w", encoding="utf-8") as f:
            json.dump([], f, ensure_ascii=False, indent=2)


def _init_default_folders(project_id: str) -> None:
    _, folders_file, _ = _get_project_dirs(project_id)
    default_folders = [
        {"name": "图片", "parent_id": None},
        {"name": "视频", "parent_id": None},
        {"name": "音频", "parent_id": None},
    ]
    folders = []
    for folder_data in default_folders:
        folder = AssetFolder(**folder_data)
        folders.append(folder.model_dump())
    with open(folders_file, "w", encoding="utf-8") as f:
        json.dump(folders, f, ensure_ascii=False, indent=2)


def _load_folders(project_id: str) -> list[AssetFolder]:
    _ensure_dirs(project_id)
    _, folders_file, _ = _get_project_dirs(project_id)
    with open(folders_file, "r", encoding="utf-8") as f:
        data = json.load(f)
    return [AssetFolder(**item) for item in data]


def _save_folders(project_id: str, folders: list[AssetFolder]) -> None:
    _ensure_dirs(project_id)
    _, folders_file, _ = _get_project_dirs(project_id)
    with open(folders_file, "w", encoding="utf-8") as f:
        json.dump([f.model_dump() for f in folders], f, ensure_ascii=False, indent=2)


def _load_assets(project_id: str) -> list[Asset]:
    _ensure_dirs(project_id)
    _, _, assets_file = _get_project_dirs(project_id)
    with open(assets_file, "r", encoding="utf-8") as f:
        data = json.load(f)
    return [Asset(**item) for item in data]


def _save_assets(project_id: str, assets: list[Asset]) -> None:
    _ensure_dirs(project_id)
    _, _, assets_file = _get_project_dirs(project_id)
    with open(assets_file, "w", encoding="utf-8") as f:
        json.dump([a.model_dump() for a in assets], f, ensure_ascii=False, indent=2)


def list_folders(project_id: str) -> list[AssetFolder]:
    return _load_folders(project_id)


def get_folder(project_id: str, folder_id: str) -> AssetFolder | None:
    folders = _load_folders(project_id)
    for folder in folders:
        if folder.id == folder_id:
            return folder
    return None


def create_folder(project_id: str, name: str, parent_id: str | None = None) -> AssetFolder:
    folders = _load_folders(project_id)
    folder = AssetFolder(name=name, parent_id=parent_id)
    folders.append(folder)
    _save_folders(project_id, folders)
    return folder


def update_folder(project_id: str, folder_id: str, **kwargs: Any) -> AssetFolder | None:
    folders = _load_folders(project_id)
    for i, folder in enumerate(folders):
        if folder.id == folder_id:
            update_data = {k: v for k, v in kwargs.items() if v is not None}
            for key, value in update_data.items():
                setattr(folder, key, value)
            folders[i] = folder
            _save_folders(project_id, folders)
            return folder
    return None


def delete_folder(project_id: str, folder_id: str) -> bool:
    folders = _load_folders(project_id)
    assets = _load_assets(project_id)

    folder_ids_to_delete = _get_all_child_folder_ids(folders, folder_id)
    folder_ids_to_delete.add(folder_id)

    new_folders = [f for f in folders if f.id not in folder_ids_to_delete]
    new_assets = [a for a in assets if a.folder_id not in folder_ids_to_delete]

    if len(new_folders) == len(folders):
        return False

    _save_folders(project_id, new_folders)
    _save_assets(project_id, new_assets)
    return True


def _get_all_child_folder_ids(folders: list[AssetFolder], parent_id: str) -> set[str]:
    result: set[str] = set()
    children = [f for f in folders if f.parent_id == parent_id]
    for child in children:
        result.add(child.id)
        result.update(_get_all_child_folder_ids(folders, child.id))
    return result


def list_assets(
    project_id: str,
    folder_id: str | None = None,
    asset_type: str | None = None,
    search: str | None = None,
) -> list[Asset]:
    assets = _load_assets(project_id)
    if folder_id:
        assets = [a for a in assets if a.folder_id == folder_id]
    if asset_type:
        assets = [a for a in assets if a.type == asset_type]
    if search:
        search_lower = search.lower()
        assets = [
            a for a in assets
            if search_lower in a.name.lower()
        ]
    assets.sort(key=lambda a: a.created_at, reverse=True)
    return assets


def get_asset(project_id: str, asset_id: str) -> Asset | None:
    assets = _load_assets(project_id)
    for asset in assets:
        if asset.id == asset_id:
            return asset
    return None


def create_asset(project_id: str, **kwargs: Any) -> Asset:
    assets = _load_assets(project_id)
    asset = Asset(**kwargs)
    assets.append(asset)
    _save_assets(project_id, assets)
    return asset


def update_asset(project_id: str, asset_id: str, **kwargs: Any) -> Asset | None:
    assets = _load_assets(project_id)
    for i, asset in enumerate(assets):
        if asset.id == asset_id:
            update_data = {k: v for k, v in kwargs.items() if v is not None}
            for key, value in update_data.items():
                setattr(asset, key, value)
            asset.updated_at = datetime.now().timestamp()
            assets[i] = asset
            _save_assets(project_id, assets)
            return asset
    return None


def delete_asset(project_id: str, asset_id: str) -> bool:
    assets = _load_assets(project_id)
    asset = None
    for a in assets:
        if a.id == asset_id:
            asset = a
            break

    new_assets = [a for a in assets if a.id != asset_id]
    if len(new_assets) == len(assets):
        return False

    if asset and asset.file_path:
        try:
            file_path = Path(asset.file_path)
            if file_path.exists():
                file_path.unlink()
        except Exception:
            pass

    _save_assets(project_id, new_assets)
    return True
