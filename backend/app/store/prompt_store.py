import json
import os
from datetime import datetime
from pathlib import Path
from typing import Any

from app.models.prompt import PromptFolder, PromptItem

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
PROMPTS_DIR = DATA_DIR / "prompts"
FOLDERS_FILE = PROMPTS_DIR / "folders.json"
PROMPTS_FILE = PROMPTS_DIR / "prompts.json"


DEFAULT_FOLDERS = [
    {"name": "人物角色", "parent_id": None},
    {"name": "场景环境", "parent_id": None},
    {"name": "风格画风", "parent_id": None},
    {"name": "视频动作", "parent_id": None},
    {"name": "我的收藏", "parent_id": None},
]


def _ensure_dirs() -> None:
    PROMPTS_DIR.mkdir(parents=True, exist_ok=True)
    if not FOLDERS_FILE.exists():
        _init_default_folders()
    if not PROMPTS_FILE.exists():
        with open(PROMPTS_FILE, "w", encoding="utf-8") as f:
            json.dump([], f, ensure_ascii=False, indent=2)


def _init_default_folders() -> None:
    folders = []
    for folder_data in DEFAULT_FOLDERS:
        folder = PromptFolder(**folder_data)
        folders.append(folder.model_dump())
    with open(FOLDERS_FILE, "w", encoding="utf-8") as f:
        json.dump(folders, f, ensure_ascii=False, indent=2)


def _load_folders() -> list[PromptFolder]:
    _ensure_dirs()
    with open(FOLDERS_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    return [PromptFolder(**item) for item in data]


def _save_folders(folders: list[PromptFolder]) -> None:
    _ensure_dirs()
    with open(FOLDERS_FILE, "w", encoding="utf-8") as f:
        json.dump([f.model_dump() for f in folders], f, ensure_ascii=False, indent=2)


def _load_prompts() -> list[PromptItem]:
    _ensure_dirs()
    with open(PROMPTS_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    return [PromptItem(**item) for item in data]


def _save_prompts(prompts: list[PromptItem]) -> None:
    _ensure_dirs()
    with open(PROMPTS_FILE, "w", encoding="utf-8") as f:
        json.dump([p.model_dump() for p in prompts], f, ensure_ascii=False, indent=2)


def list_folders() -> list[PromptFolder]:
    return _load_folders()


def get_folder(folder_id: str) -> PromptFolder | None:
    folders = _load_folders()
    for folder in folders:
        if folder.id == folder_id:
            return folder
    return None


def create_folder(name: str, parent_id: str | None = None) -> PromptFolder:
    folders = _load_folders()
    folder = PromptFolder(name=name, parent_id=parent_id)
    folders.append(folder)
    _save_folders(folders)
    return folder


def update_folder(folder_id: str, **kwargs: Any) -> PromptFolder | None:
    folders = _load_folders()
    for i, folder in enumerate(folders):
        if folder.id == folder_id:
            update_data = {k: v for k, v in kwargs.items() if v is not None}
            for key, value in update_data.items():
                setattr(folder, key, value)
            folders[i] = folder
            _save_folders(folders)
            return folder
    return None


def delete_folder(folder_id: str) -> bool:
    folders = _load_folders()
    prompts = _load_prompts()

    folder_ids_to_delete = _get_all_child_folder_ids(folders, folder_id)
    folder_ids_to_delete.add(folder_id)

    new_folders = [f for f in folders if f.id not in folder_ids_to_delete]
    new_prompts = [p for p in prompts if p.category_id not in folder_ids_to_delete]

    if len(new_folders) == len(folders):
        return False

    _save_folders(new_folders)
    _save_prompts(new_prompts)
    return True


def _get_all_child_folder_ids(folders: list[PromptFolder], parent_id: str) -> set[str]:
    result: set[str] = set()
    children = [f for f in folders if f.parent_id == parent_id]
    for child in children:
        result.add(child.id)
        result.update(_get_all_child_folder_ids(folders, child.id))
    return result


def list_prompts(folder_id: str | None = None, search: str | None = None) -> list[PromptItem]:
    prompts = _load_prompts()
    if folder_id:
        prompts = [p for p in prompts if p.category_id == folder_id]
    if search:
        search_lower = search.lower()
        prompts = [
            p for p in prompts
            if search_lower in p.title.lower()
            or search_lower in p.positive_prompt.lower()
            or any(search_lower in tag.lower() for tag in p.tags)
        ]
    prompts.sort(key=lambda p: p.updated_at, reverse=True)
    return prompts


def get_prompt(prompt_id: str) -> PromptItem | None:
    prompts = _load_prompts()
    for prompt in prompts:
        if prompt.id == prompt_id:
            return prompt
    return None


def create_prompt(
    title: str,
    category_id: str,
    positive_prompt: str,
    negative_prompt: str = "",
    tags: list[str] | None = None,
    model_preset: dict | None = None,
    description: str = "",
    is_favorite: bool = False,
) -> PromptItem:
    prompts = _load_prompts()
    prompt = PromptItem(
        title=title,
        category_id=category_id,
        positive_prompt=positive_prompt,
        negative_prompt=negative_prompt,
        tags=tags or [],
        model_preset=model_preset or {},
        description=description,
        is_favorite=is_favorite,
    )
    prompts.append(prompt)
    _save_prompts(prompts)
    return prompt


def update_prompt(prompt_id: str, **kwargs: Any) -> PromptItem | None:
    prompts = _load_prompts()
    for i, prompt in enumerate(prompts):
        if prompt.id == prompt_id:
            update_data = {k: v for k, v in kwargs.items() if v is not None}
            for key, value in update_data.items():
                setattr(prompt, key, value)
            prompt.updated_at = datetime.now().timestamp()
            prompts[i] = prompt
            _save_prompts(prompts)
            return prompt
    return None


def delete_prompt(prompt_id: str) -> bool:
    prompts = _load_prompts()
    new_prompts = [p for p in prompts if p.id != prompt_id]
    if len(new_prompts) == len(prompts):
        return False
    _save_prompts(new_prompts)
    return True
