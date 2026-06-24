from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse

from app.models.project import Project, ProjectCreate, ProjectUpdate
from app.store import project_store

router = APIRouter(prefix="/projects", tags=["项目管理"])


@router.get("", response_model=list[Project])
async def list_projects():
    projects = project_store.list_projects()
    return projects


@router.get("/{project_id}", response_model=Project)
async def get_project(project_id: str):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    return project


@router.post("", response_model=Project, status_code=201)
async def create_project(project_data: ProjectCreate):
    project = project_store.create_project(
        name=project_data.name,
        description=project_data.description,
    )
    return project


@router.put("/{project_id}", response_model=Project)
async def update_project(project_id: str, project_data: ProjectUpdate):
    updated = project_store.update_project(
        project_id,
        name=project_data.name,
        description=project_data.description,
        data=project_data.data,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="项目不存在")
    return updated


@router.delete("/{project_id}")
async def delete_project(project_id: str):
    deleted = project_store.delete_project(project_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="项目不存在")
    return JSONResponse(status_code=200, content={"message": "项目已删除"})
