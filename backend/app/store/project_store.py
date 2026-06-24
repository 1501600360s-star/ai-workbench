import json
import os
from datetime import datetime
from pathlib import Path
from typing import Any

from app.models.project import Project

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
PROJECTS_DIR = DATA_DIR / "projects"
INDEX_FILE = PROJECTS_DIR / "_index.json"


def _ensure_dirs() -> None:
    PROJECTS_DIR.mkdir(parents=True, exist_ok=True)
    if not INDEX_FILE.exists():
        with open(INDEX_FILE, "w", encoding="utf-8") as f:
            json.dump([], f, ensure_ascii=False, indent=2)


def _load_index() -> list[dict[str, Any]]:
    _ensure_dirs()
    if not INDEX_FILE.exists():
        return []
    with open(INDEX_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def _save_index(projects: list[dict[str, Any]]) -> None:
    _ensure_dirs()
    with open(INDEX_FILE, "w", encoding="utf-8") as f:
        json.dump(projects, f, ensure_ascii=False, indent=2)


def _project_file_path(project_id: str) -> Path:
    return PROJECTS_DIR / f"{project_id}.json"


def list_projects() -> list[Project]:
    index = _load_index()
    projects: list[Project] = []
    for item in index:
        project_path = _project_file_path(item["id"])
        if project_path.exists():
            with open(project_path, "r", encoding="utf-8") as f:
                projects.append(Project(**json.load(f)))
    projects.sort(key=lambda p: p.updated_at, reverse=True)
    return projects


def get_project(project_id: str) -> Project | None:
    project_path = _project_file_path(project_id)
    if not project_path.exists():
        return None
    with open(project_path, "r", encoding="utf-8") as f:
        return Project(**json.load(f))


def create_project(name: str, description: str = "") -> Project:
    project = Project(name=name, description=description)
    _save_project(project)
    _add_to_index(project)
    return project


def update_project(project_id: str, **kwargs: Any) -> Project | None:
    project = get_project(project_id)
    if project is None:
        return None
    update_data = {k: v for k, v in kwargs.items() if v is not None}
    for key, value in update_data.items():
        setattr(project, key, value)
    project.updated_at = datetime.now().timestamp()
    _save_project(project)
    _update_index(project)
    return project


def delete_project(project_id: str) -> bool:
    project_path = _project_file_path(project_id)
    if not project_path.exists():
        return False
    os.remove(project_path)
    _remove_from_index(project_id)
    return True


def _save_project(project: Project) -> None:
    _ensure_dirs()
    project_path = _project_file_path(project.id)
    with open(project_path, "w", encoding="utf-8") as f:
        json.dump(project.model_dump(), f, ensure_ascii=False, indent=2)


def _add_to_index(project: Project) -> None:
    index = _load_index()
    index.append(
        {
            "id": project.id,
            "name": project.name,
            "description": project.description,
            "created_at": project.created_at,
            "updated_at": project.updated_at,
        }
    )
    _save_index(index)


def _update_index(project: Project) -> None:
    index = _load_index()
    for i, item in enumerate(index):
        if item["id"] == project.id:
            index[i] = {
                "id": project.id,
                "name": project.name,
                "description": project.description,
                "created_at": project.created_at,
                "updated_at": project.updated_at,
            }
            break
    _save_index(index)


def _remove_from_index(project_id: str) -> None:
    index = _load_index()
    index = [item for item in index if item["id"] != project_id]
    _save_index(index)
