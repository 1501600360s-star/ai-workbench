from pydantic import BaseModel, Field


class TimelineAsset(BaseModel):
    id: str
    name: str
    type: str
    source_type: str
    source_node_id: str = ""
    source_canvas_id: str = ""
    source_node_type: str = ""
    source_cell_id: str = ""
    version: int = 1
    url: str
    thumbnail_url: str = ""
    duration: float = 0
    width: int = 0
    height: int = 0
    metadata: dict = Field(default_factory=dict)
    created_at: float


class TimelineClip(BaseModel):
    id: str
    asset_id: str
    start: float
    duration: float
    trim_start: float = 0
    trim_end: float = 0
    track_id: str
    properties: dict = Field(default_factory=dict)


class TimelineTrack(BaseModel):
    id: str
    name: str
    type: str
    clips: list[TimelineClip] = Field(default_factory=list)


class TimelineData(BaseModel):
    project_id: str
    tracks: list[TimelineTrack] = Field(default_factory=list)
    assets: list[TimelineAsset] = Field(default_factory=list)
    total_duration: float = 0


class SyncCanvasRequest(BaseModel):
    canvas_data: dict
