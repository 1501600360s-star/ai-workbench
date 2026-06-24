import uuid
import time

from app.models.timeline import (
    TimelineData,
    TimelineTrack,
    TimelineClip,
    TimelineAsset,
)
from app.store import project_store


def _generate_id() -> str:
    return str(uuid.uuid4())


def get_timeline_data(project_id: str) -> TimelineData | None:
    project = project_store.get_project(project_id)
    if project is None:
        return None
    timeline_data = project.data.get("timeline")
    if timeline_data is None:
        return TimelineData(
            project_id=project_id,
            tracks=[
                TimelineTrack(id=_generate_id(), name="视频轨 1", type="video"),
                TimelineTrack(id=_generate_id(), name="音频轨 1", type="audio"),
            ],
            assets=[],
            total_duration=0,
        )
    return TimelineData(**timeline_data)


def save_timeline_data(project_id: str, data: TimelineData) -> bool:
    project = project_store.get_project(project_id)
    if project is None:
        return False
    project_data = dict(project.data)
    project_data["timeline"] = data.model_dump()
    updated = project_store.update_project(project_id, data=project_data)
    return updated is not None


def get_assets(project_id: str) -> list[TimelineAsset]:
    timeline = get_timeline_data(project_id)
    if timeline is None:
        return []
    return timeline.assets


def add_asset(project_id: str, asset: TimelineAsset) -> TimelineAsset | None:
    timeline = get_timeline_data(project_id)
    if timeline is None:
        return None
    asset.id = _generate_id()
    asset.created_at = time.time()
    timeline.assets.append(asset)
    if save_timeline_data(project_id, timeline):
        return asset
    return None


def delete_asset(project_id: str, asset_id: str) -> bool:
    timeline = get_timeline_data(project_id)
    if timeline is None:
        return False
    timeline.assets = [a for a in timeline.assets if a.id != asset_id]
    for track in timeline.tracks:
        track.clips = [c for c in track.clips if c.asset_id != asset_id]
    _update_total_duration(timeline)
    return save_timeline_data(project_id, timeline)


def add_track(project_id: str, track: TimelineTrack) -> TimelineTrack | None:
    timeline = get_timeline_data(project_id)
    if timeline is None:
        return None
    track.id = _generate_id()
    timeline.tracks.append(track)
    if save_timeline_data(project_id, timeline):
        return track
    return None


def add_clip(project_id: str, track_id: str, clip: TimelineClip) -> TimelineClip | None:
    timeline = get_timeline_data(project_id)
    if timeline is None:
        return None
    clip.id = _generate_id()
    clip.track_id = track_id
    for track in timeline.tracks:
        if track.id == track_id:
            track.clips.append(clip)
            _update_total_duration(timeline)
            if save_timeline_data(project_id, timeline):
                return clip
            break
    return None


def update_clip(project_id: str, clip_id: str, clip_data: dict) -> TimelineClip | None:
    timeline = get_timeline_data(project_id)
    if timeline is None:
        return None
    for track in timeline.tracks:
        for clip in track.clips:
            if clip.id == clip_id:
                for key, value in clip_data.items():
                    if hasattr(clip, key):
                        setattr(clip, key, value)
                _update_total_duration(timeline)
                if save_timeline_data(project_id, timeline):
                    return clip
                break
    return None


def delete_clip(project_id: str, clip_id: str) -> bool:
    timeline = get_timeline_data(project_id)
    if timeline is None:
        return False
    for track in timeline.tracks:
        track.clips = [c for c in track.clips if c.id != clip_id]
    _update_total_duration(timeline)
    return save_timeline_data(project_id, timeline)


def _update_total_duration(timeline: TimelineData):
    max_end = 0.0
    for track in timeline.tracks:
        for clip in track.clips:
            end = clip.start + clip.duration
            if end > max_end:
                max_end = end
    timeline.total_duration = max_end


def _get_next_version(timeline: TimelineData, node_id: str, cell_id: str = "") -> int:
    versions = []
    for asset in timeline.assets:
        if asset.source_node_id == node_id:
            if cell_id:
                if asset.source_cell_id == cell_id:
                    versions.append(asset.version)
            else:
                versions.append(asset.version)
    return max(versions) + 1 if versions else 1


def sync_canvas_assets(project_id: str, canvas_data: dict) -> list[TimelineAsset]:
    timeline = get_timeline_data(project_id)
    if timeline is None:
        return []

    existing_node_ids = {a.source_node_id for a in timeline.assets if a.source_node_id}
    new_assets: list[TimelineAsset] = []

    shapes = canvas_data.get("shapes", {})
    for shape_id, shape in shapes.items():
        props = shape.get("props", {})
        node_type = shape.get("type", "")

        if node_type == "image-node":
            images = props.get("images", [])
            if images:
                node_id = props.get("nodeId", shape_id)
                if node_id in existing_node_ids:
                    continue
                for i, img_url in enumerate(images):
                    version = _get_next_version(timeline, node_id)
                    base_name = props.get("title", "图片")
                    name = f"{base_name}_v{version}" if version > 1 else f"{base_name}_{i + 1}"
                    asset = TimelineAsset(
                        id=_generate_id(),
                        name=name,
                        type="image",
                        source_type="canvas",
                        source_node_id=node_id,
                        source_canvas_id="",
                        source_node_type="image-node",
                        source_cell_id="",
                        version=version,
                        url=img_url,
                        thumbnail_url=img_url,
                        duration=3.0,
                        width=props.get("width", 512),
                        height=props.get("height", 512),
                        metadata={"node_type": "image-node", "index": i},
                        created_at=time.time(),
                    )
                    new_assets.append(asset)
                    timeline.assets.append(asset)

        elif node_type == "video-node":
            videos = props.get("videos", [])
            if videos:
                node_id = props.get("nodeId", shape_id)
                if node_id in existing_node_ids:
                    continue
                for i, video_url in enumerate(videos):
                    version = _get_next_version(timeline, node_id)
                    base_name = props.get("title", "视频")
                    name = f"{base_name}_v{version}" if version > 1 else f"{base_name}_{i + 1}"
                    asset = TimelineAsset(
                        id=_generate_id(),
                        name=name,
                        type="video",
                        source_type="canvas",
                        source_node_id=node_id,
                        source_canvas_id="",
                        source_node_type="video-node",
                        source_cell_id="",
                        version=version,
                        url=video_url,
                        thumbnail_url="",
                        duration=props.get("duration", 5.0),
                        width=props.get("width", 512),
                        height=props.get("height", 512),
                        metadata={"node_type": "video-node", "index": i},
                        created_at=time.time(),
                    )
                    new_assets.append(asset)
                    timeline.assets.append(asset)

        elif node_type == "storyboard-node":
            cells = props.get("cells", [])
            if cells:
                node_id = props.get("nodeId", shape_id)
                if node_id in existing_node_ids:
                    continue
                for cell in cells:
                    image_url = cell.get("imageUrl", "")
                    if image_url:
                        cell_id = cell.get("id", "")
                        version = _get_next_version(timeline, node_id, cell_id)
                        base_name = cell.get("description", f"分镜_{cell.get('index', 0)}")
                        name = f"{base_name}_v{version}" if version > 1 else base_name
                        asset = TimelineAsset(
                            id=_generate_id(),
                            name=name,
                            type="image",
                            source_type="canvas",
                            source_node_id=node_id,
                            source_canvas_id="",
                            source_node_type="storyboard-node",
                            source_cell_id=cell_id,
                            version=version,
                            url=image_url,
                            thumbnail_url=image_url,
                            duration=cell.get("duration", 3.0),
                            width=props.get("width", 512),
                            height=props.get("height", 512),
                            metadata={
                                "node_type": "storyboard-node",
                                "cell_id": cell_id,
                                "cell_index": cell.get("index", 0),
                            },
                            created_at=time.time(),
                        )
                        new_assets.append(asset)
                        timeline.assets.append(asset)

    timeline.assets.sort(key=lambda a: a.created_at, reverse=True)
    save_timeline_data(project_id, timeline)
    return new_assets


def update_asset_from_node(
    project_id: str,
    node_id: str,
    node_type: str,
    node_title: str,
    url: str,
    thumbnail_url: str = "",
    duration: float = 3.0,
    width: int = 512,
    height: int = 512,
    cell_id: str = "",
    metadata: dict | None = None,
) -> TimelineAsset | None:
    timeline = get_timeline_data(project_id)
    if timeline is None:
        return None

    version = _get_next_version(timeline, node_id, cell_id)
    base_name = node_title
    name = f"{base_name}_v{version}" if version > 1 else base_name

    asset_type = "image"
    if node_type == "video-node":
        asset_type = "video"

    asset = TimelineAsset(
        id=_generate_id(),
        name=name,
        type=asset_type,
        source_type="canvas",
        source_node_id=node_id,
        source_canvas_id="",
        source_node_type=node_type,
        source_cell_id=cell_id,
        version=version,
        url=url,
        thumbnail_url=thumbnail_url or url,
        duration=duration,
        width=width,
        height=height,
        metadata=metadata or {},
        created_at=time.time(),
    )

    timeline.assets.append(asset)
    timeline.assets.sort(key=lambda a: a.created_at, reverse=True)

    if save_timeline_data(project_id, timeline):
        return asset
    return None
