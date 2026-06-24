import os
import json
import zipfile
import uuid
from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, HTTPException, UploadFile, File, Query
from fastapi.responses import StreamingResponse

from app.store import project_store

router = APIRouter(prefix="/api/projects/{project_id}", tags=["工作流导入导出"])

BASE_DIR = Path(__file__).resolve().parent.parent.parent
EXPORTS_DIR = BASE_DIR / "data" / "exports"
EXPORTS_DIR.mkdir(parents=True, exist_ok=True)


@router.get("/workflow/export")
async def export_workflow(project_id: str):
    """导出画布工作流为 JSON"""
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        # 获取画布数据
        canvas_data = project.get("data", {}).get("canvas", {})
        
        # 构建导出数据
        export_data = {
            "version": "1.0",
            "exportedAt": datetime.now().isoformat(),
            "project": {
                "id": project_id,
                "name": project.get("name", "未命名项目"),
            },
            "canvas": canvas_data,
        }
        
        # 生成文件名
        filename = f"workflow_{project.get('name', 'export')}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        filepath = EXPORTS_DIR / filename
        
        # 保存临时文件
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(export_data, f, ensure_ascii=False, indent=2)
        
        # 读取文件内容
        with open(filepath, 'rb') as f:
            content = f.read()
        
        # 删除临时文件
        filepath.unlink()
        
        return StreamingResponse(
            iter([content]),
            media_type="application/json",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{filename}"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出失败: {str(e)}")


@router.post("/workflow/import")
async def import_workflow(
    project_id: str,
    file: UploadFile = File(...),
):
    """导入画布工作流 JSON"""
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        content = await file.read()
        data = json.loads(content)
        
        # 验证格式
        if "canvas" not in data:
            raise HTTPException(status_code=400, detail="无效的工作流文件格式")
        
        canvas_data = data["canvas"]
        
        # 更新项目数据
        project["data"] = project.get("data", {})
        project["data"]["canvas"] = canvas_data
        project_store.save_project(project)
        
        return {
            "success": True,
            "message": "工作流导入成功",
            "projectId": project_id,
        }
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="无效的 JSON 文件")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导入失败: {str(e)}")


@router.get("/project/export-full")
async def export_full_project(project_id: str):
    """导出完整项目（含资源 ZIP）"""
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        # 生成 ZIP 文件
        zip_filename = f"project_{project.get('name', 'export')}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.zip"
        zip_filepath = EXPORTS_DIR / zip_filename
        
        with zipfile.ZipFile(zip_filepath, 'w', zipfile.ZIP_DEFLATED) as zipf:
            # 添加项目 JSON
            project_data = {
                "version": "1.0",
                "exportedAt": datetime.now().isoformat(),
                "type": "full-project",
                "project": project,
            }
            zipf.writestr(
                "project.json",
                json.dumps(project_data, ensure_ascii=False, indent=2)
            )
            
            # 添加画布数据（如果存在）
            canvas_data = project.get("data", {}).get("canvas", {})
            if canvas_data:
                zipf.writestr(
                    "canvas.json",
                    json.dumps(canvas_data, ensure_ascii=False, indent=2)
                )
        
        # 读取 ZIP 内容
        with open(zip_filepath, 'rb') as f:
            content = f.read()
        
        # 删除临时 ZIP 文件
        zip_filepath.unlink()
        
        return StreamingResponse(
            iter([content]),
            media_type="application/zip",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{zip_filename}"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出失败: {str(e)}")


@router.post("/project/import-full")
async def import_full_project(
    project_id: str,
    file: UploadFile = File(...),
    mode: str = Query("merge", description="导入模式: merge(合并) 或 replace(替换)"),
):
    """导入完整项目 ZIP"""
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        # 保存上传的 ZIP 文件
        temp_zip_path = EXPORTS_DIR / f"temp_{uuid.uuid4()}.zip"
        with open(temp_zip_path, 'wb') as f:
            f.write(await file.read())
        
        # 解压并读取
        with zipfile.ZipFile(temp_zip_path, 'r') as zipf:
            # 读取项目 JSON
            if "project.json" not in zipf.namelist():
                raise HTTPException(status_code=400, detail="无效的项目文件")
            
            project_json = json.loads(zipf.read("project.json"))
            imported_project = project_json.get("project", {})
            
            # 根据模式处理
            if mode == "replace":
                # 完全替换
                project = imported_project
                project["id"] = project_id
            else:
                # 合并 - 只更新画布数据
                canvas_data = imported_project.get("data", {}).get("canvas", {})
                project["data"] = project.get("data", {})
                project["data"]["canvas"] = canvas_data
                
                # 更新名称（如果导入的更好）
                if imported_project.get("name"):
                    project["name"] = imported_project["name"]
        
        # 保存项目
        project_store.save_project(project)
        
        # 删除临时文件
        temp_zip_path.unlink()
        
        return {
            "success": True,
            "message": f"项目导入成功（模式: {mode}）",
            "projectId": project_id,
        }
    except zipfile.BadZipFile:
        raise HTTPException(status_code=400, detail="无效的 ZIP 文件")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导入失败: {str(e)}")
