"""图片上传 API

供前端提示词库粘贴/拖拽图片使用。
"""

import uuid
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile

router = APIRouter(tags=["图片上传"])

# 上传目录：backend/data/uploads/
BASE_DIR = Path(__file__).resolve().parent.parent.parent
UPLOADS_DIR = BASE_DIR / "data" / "uploads"

# 支持的图片格式
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"}

# 文件大小限制：10MB
MAX_FILE_SIZE = 10 * 1024 * 1024

# 静态访问路径前缀
STATIC_URL_PREFIX = "/static/uploads"


@router.post("/upload/image")
async def upload_image(file: UploadFile = File(...)):
    """上传图片文件

    接收 multipart/form-data 格式的图片文件（字段名 `file`），
    生成唯一文件名后保存到 data/uploads/ 目录，并返回访问 URL。
    """
    # 确保上传目录存在
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

    # 校验文件名
    if not file.filename:
        raise HTTPException(status_code=400, detail="文件名不能为空")

    # 校验文件扩展名
    original_name = file.filename
    extension = Path(original_name).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"不支持的图片格式：{extension}，仅支持 {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    # 读取文件内容并校验大小
    content = await file.read()
    file_size = len(content)
    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"文件大小超过限制：{file_size} 字节，最大允许 {MAX_FILE_SIZE} 字节（10MB）",
        )

    # 生成唯一文件名：uuid + 原始扩展名
    unique_filename = f"{uuid.uuid4()}{extension}"
    file_path = UPLOADS_DIR / unique_filename

    # 写入文件
    with open(file_path, "wb") as f:
        f.write(content)

    return {
        "url": f"{STATIC_URL_PREFIX}/{unique_filename}",
        "filename": unique_filename,
        "original_name": original_name,
        "size": file_size,
    }
