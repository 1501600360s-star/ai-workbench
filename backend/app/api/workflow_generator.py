import uuid
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any, Literal

from app.store import project_store
from app.store import brainstorm_card_store

router = APIRouter(prefix="/projects", tags=["工作流生成"])

IMAGE_NODE_TYPES = {"character", "scene", "style", "shot", "video-prompt"}
TEXT_NODE_TYPES = {"plot", "prop"}

NODES_PER_COLUMN = 3
HORIZONTAL_SPACING = 300
VERTICAL_SPACING = 250
START_X = 100
START_Y = 100


class GenerateWorkflowRequest(BaseModel):
    mode: Literal["text-only", "text-and-image", "full"]
    include_card_ids: list[str] = []


class GeneratedNode(BaseModel):
    id: str
    type: str
    title: str
    x: float
    y: float
    props: dict[str, Any]


class GeneratedConnection(BaseModel):
    id: str
    fromNodeId: str
    fromPort: str
    toNodeId: str
    toPort: str
    type: str


class GenerateWorkflowResponse(BaseModel):
    canvas_data: dict[str, Any]
    nodes: list[GeneratedNode]
    connections: list[GeneratedConnection]


def create_text_node_shape(card, node_id, x, y):
    return {
        "id": node_id,
        "type": "text-node",
        "x": x,
        "y": y,
        "props": {
            "w": 280,
            "h": 280,
            "nodeId": node_id,
            "nodeType": "text-node",
            "title": card.title,
            "status": "idle",
            "config": {
                "positivePrompt": card.content,
                "negativePrompt": card.negative_content,
                "tags": card.tags,
            },
            "inputPorts": [
                {"id": "input-1", "label": "文本输入", "type": "input", "dataType": "text"},
            ],
            "outputPorts": [
                {"id": "output-1", "label": "文本输出", "type": "output", "dataType": "text"},
            ],
        },
    }


def create_image_node_shape(card, node_id, x, y):
    return {
        "id": node_id,
        "type": "image-node",
        "x": x,
        "y": y,
        "props": {
            "w": 300,
            "h": 380,
            "nodeId": node_id,
            "nodeType": "image-node",
            "title": card.title,
            "status": "idle",
            "config": {
                "providerId": "openai_compatible",
                "model": "dall-e-3",
                "positivePrompt": card.content,
                "negativePrompt": card.negative_content,
                "width": 1024,
                "height": 1024,
                "steps": 30,
                "cfgScale": 7,
                "sampler": "",
                "seed": -1,
                "images": [],
                "currentTaskId": "",
            },
            "inputPorts": [
                {"id": "input-1", "label": "提示词输入", "type": "input", "dataType": "text"},
                {"id": "input-2", "label": "参考图输入", "type": "input", "dataType": "image"},
            ],
            "outputPorts": [
                {"id": "output-1", "label": "图片输出", "type": "output", "dataType": "image"},
            ],
        },
    }


def determine_node_type(card_type: str, mode: str) -> str:
    if mode == "text-only":
        return "text-node"
    elif mode == "text-and-image" or mode == "full":
        if card_type in IMAGE_NODE_TYPES:
            return "image-node"
        return "text-node"
    return "text-node"


def get_output_port(node_type: str) -> str:
    return "output-1"


def get_input_port(node_type: str) -> str:
    return "input-1"


def calculate_positions(nodes_count: int):
    positions = []
    for i in range(nodes_count):
        col = i // NODES_PER_COLUMN
        row = i % NODES_PER_COLUMN
        x = START_X + col * HORIZONTAL_SPACING
        y = START_Y + row * VERTICAL_SPACING
        positions.append((x, y))
    return positions


@router.post("/{project_id}/generate-workflow", response_model=GenerateWorkflowResponse)
async def generate_workflow(project_id: str, request: GenerateWorkflowRequest):
    project = project_store.get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    all_cards = brainstorm_card_store.list_cards(project_id)

    if request.include_card_ids and len(request.include_card_ids) > 0:
        cards = [c for c in all_cards if c.id in request.include_card_ids]
    else:
        cards = all_cards

    cards.sort(key=lambda c: c.created_at)

    positions = calculate_positions(len(cards))

    shapes = {}
    generated_nodes = []
    node_order = []

    for idx, card in enumerate(cards):
        node_id = str(uuid.uuid4())
        x, y = positions[idx]
        node_type = determine_node_type(card.type, request.mode)

        if node_type == "image-node":
            shape = create_image_node_shape(card, node_id, x, y)
        else:
            shape = create_text_node_shape(card, node_id, x, y)

        shapes[node_id] = shape
        node_order.append(node_id)
        generated_nodes.append(
            GeneratedNode(
                id=node_id,
                type=node_type,
                title=card.title,
                x=x,
                y=y,
                props=shape["props"],
            )
        )

    connections = []
    if request.mode == "full":
        for i in range(len(node_order) - 1):
            from_id = node_order[i]
            to_id = node_order[i + 1]
            from_type = generated_nodes[i].type
            to_type = generated_nodes[i + 1].type

            connection = GeneratedConnection(
                id=str(uuid.uuid4()),
                fromNodeId=from_id,
                fromPort=get_output_port(from_type),
                toNodeId=to_id,
                toPort=get_input_port(to_type),
                type="text",
            )
            connections.append(connection)

    document = {
        "schema": {
            "schemaVersion": 1,
            "storeVersion": 1,
            "recordVersions": {
                "shape": 1,
                "binding": 1,
                "instance": 1,
                "page": 1,
            },
        },
        "records": [
            {
                "id": "page:page",
                "typeName": "page",
                "name": "Page 1",
                "index": "a1",
            },
            {
                "id": "instance:instance",
                "typeName": "instance",
                "currentPageId": "page:page",
                "viewport": {
                    "x": 0,
                    "y": 0,
                    "z": 1,
                },
                "followingPageId": None,
            },
        ],
    }

    for shape_id, shape_data in shapes.items():
        record = {
            "id": f"shape:{shape_id}",
            "typeName": "shape",
            "x": shape_data["x"],
            "y": shape_data["y"],
            "rotation": 0,
            "type": shape_data["type"],
            "props": shape_data["props"],
            "parentId": "page:page",
            "index": "a1",
            "isLocked": False,
            "opacity": 1,
            "meta": {},
        }
        document["records"].append(record)

    canvas_data = {
        "document": document,
        "connections": [conn.model_dump() for conn in connections],
    }

    return GenerateWorkflowResponse(
        canvas_data=canvas_data,
        nodes=generated_nodes,
        connections=connections,
    )
