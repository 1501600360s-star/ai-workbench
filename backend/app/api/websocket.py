from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from app.services.websocket_manager import ws_manager
from app.store import project_store
import asyncio
import json

router = APIRouter(tags=["WebSocket"])


@router.websocket("/ws/{project_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    project_id: str,
):
    """
    WebSocket 连接端点
    
    连接后可以接收以下消息类型:
    - task_update: 任务状态更新
    - notification: 通知消息
    - ping: 心跳检测
    
    发送消息:
    - pong: 心跳响应
    - subscribe: 订阅消息
    - unsubscribe: 取消订阅
    """
    # 验证项目是否存在
    project = project_store.get_project(project_id)
    if project is None:
        await websocket.close(code=4004, reason="Project not found")
        return
    
    # 建立连接
    connected = await ws_manager.connect(websocket, project_id)
    if not connected:
        await websocket.close(code=4001, reason="Connection failed")
        return
    
    try:
        # 保持连接，处理消息
        while True:
            try:
                data = await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=60.0  # 60秒超时
                )
                
                # 处理客户端消息
                try:
                    message = json.loads(data)
                    await handle_client_message(websocket, project_id, message)
                except json.JSONDecodeError:
                    await websocket.send_json({
                        "type": "error",
                        "message": "Invalid JSON",
                    })
                    
            except asyncio.TimeoutError:
                # 超时，发送 ping
                try:
                    await websocket.send_json({
                        "type": "ping",
                    })
                except Exception:
                    break
                    
    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"WebSocket error: {e}")
    finally:
        ws_manager.disconnect(websocket, project_id)


async def handle_client_message(websocket: WebSocket, project_id: str, message: dict):
    """处理客户端发送的消息"""
    msg_type = message.get("type")
    
    if msg_type == "pong":
        # 心跳响应，无需处理
        pass
    
    elif msg_type == "ping":
        await websocket.send_json({
            "type": "pong",
        })
    
    elif msg_type == "subscribe":
        # 订阅特定事件（预留）
        await websocket.send_json({
            "type": "subscribed",
            "channels": message.get("channels", []),
        })
    
    elif msg_type == "unsubscribe":
        # 取消订阅（预留）
        await websocket.send_json({
            "type": "unsubscribed",
            "channels": message.get("channels", []),
        })
    
    else:
        await websocket.send_json({
            "type": "error",
            "message": f"Unknown message type: {msg_type}",
        })
