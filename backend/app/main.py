from datetime import datetime
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.projects import router as projects_router
from app.api.canvas import router as canvas_router
from app.api.prompts import router as prompts_router
from app.api.providers import router as providers_router
from app.api.tasks import router as tasks_router
from app.api.screenwriting import router as screenwriting_router
from app.api.brainstorm_cards import router as brainstorm_cards_router
from app.api.workflow_generator import router as workflow_generator_router
from app.api.timeline import router as timeline_router
from app.api.assets import router as assets_router
from app.api.websocket import router as websocket_router
from app.api.workflow_io import router as workflow_io_router
from app.api.image_upload import router as image_upload_router
from app.api.image_gen import router as image_gen_router

app = FastAPI(
    title="AI 智能工作台 API",
    description="AI 智能工作台后端服务",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_prefix = "/api"

app.include_router(projects_router, prefix=api_prefix)
app.include_router(canvas_router, prefix=api_prefix)
app.include_router(prompts_router, prefix=api_prefix)
app.include_router(providers_router, prefix=api_prefix)
app.include_router(tasks_router, prefix=api_prefix)
app.include_router(screenwriting_router, prefix=api_prefix)
app.include_router(brainstorm_cards_router, prefix=api_prefix)
app.include_router(workflow_generator_router, prefix=api_prefix)
app.include_router(timeline_router, prefix=api_prefix)
app.include_router(assets_router, prefix=api_prefix)
app.include_router(websocket_router)
app.include_router(workflow_io_router)
app.include_router(image_upload_router, prefix=api_prefix)
app.include_router(image_gen_router, prefix=api_prefix)

images_dir = Path("data/assets/images")
images_dir.mkdir(parents=True, exist_ok=True)
app.mount("/static/images", StaticFiles(directory=str(images_dir)), name="images")

videos_dir = Path("data/assets/videos")
videos_dir.mkdir(parents=True, exist_ok=True)
app.mount("/static/videos", StaticFiles(directory=str(videos_dir)), name="videos")

assets_files_dir = Path("data/assets/files")
assets_files_dir.mkdir(parents=True, exist_ok=True)
app.mount("/static/assets", StaticFiles(directory=str(assets_files_dir)), name="assets")

uploads_dir = Path("data/uploads")
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/static/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")


@app.get(f"{api_prefix}/health", tags=["系统"])
async def health_check():
    return JSONResponse(
        status_code=200,
        content={
            "status": "ok",
            "timestamp": datetime.now().isoformat(),
        },
    )


@app.get("/", tags=["系统"])
async def root():
    return JSONResponse(
        status_code=200,
        content={
            "message": "AI 智能工作台 API",
            "version": "0.1.0",
            "docs": "/docs",
        },
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )
