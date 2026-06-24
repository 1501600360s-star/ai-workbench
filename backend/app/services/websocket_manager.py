from typing import Optional
from fastapi import WebSocket
import asyncio
import json
from datetime import datetime


class WebSocketManager:
    """WebSocket 连接管理器"""

    def __init__(self):
        # 按 project_id 分组的连接
        self.active_connections: dict[str, list[WebSocket]] = {}
        # 心跳任务
        self.heartbeat_tasks: dict[str, asyncio.Task] = {}

    async def connect(self, websocket: WebSocket, project_id: str) -> bool:
        """添加 WebSocket 连接到项目组"""
        try:
            await websocket.accept()
            
            if project_id not in self.active_connections:
                self.active_connections[project_id] = []
            
            self.active_connections[project_id].append(websocket)
            
            # 启动心跳
            self.heartbeat_tasks[project_id] = asyncio.create_task(
                self._heartbeat(websocket, project_id)
            )
            
            # 发送连接成功消息
            await self._send_personal_message(
                websocket,
                {
                    "type": "connected",
                    "project_id": project_id,
                    "timestamp": datetime.now().isoformat(),
                }
            )
            
            return True
        except Exception as e:
            print(f"WebSocket connection error: {e}")
            return False

    def disconnect(self, websocket: WebSocket, project_id: str):
        """从项目组移除 WebSocket 连接"""
        if project_id in self.active_connections:
            if websocket in self.active_connections[project_id]:
                self.active_connections[project_id].remove(websocket)
            
            # 如果项目组没有连接了，清理
            if not self.active_connections[project_id]:
                del self.active_connections[project_id]
        
        # 停止心跳
        if project_id in self.heartbeat_tasks:
            task = self.heartbeat_tasks.pop(project_id)
            task.cancel()

    async def _heartbeat(self, websocket: WebSocket, project_id: str):
        """心跳检测"""
        try:
            while True:
                await asyncio.sleep(30)  # 30秒心跳间隔
                try:
                    await websocket.send_json({
                        "type": "ping",
                        "timestamp": datetime.now().isoformat(),
                    })
                except Exception:
                    break
        except asyncio.CancelledError:
            pass

    async def _send_personal_message(self, websocket: WebSocket, message: dict):
        """发送个人消息"""
        try:
            await websocket.send_json(message)
        except Exception as e:
            print(f"Error sending personal message: {e}")

    async def broadcast_to_project(self, project_id: str, message: dict):
        """广播消息到项目所有连接"""
        if project_id not in self.active_connections:
            return
        
        disconnected = []
        
        for connection in self.active_connections[project_id]:
            try:
                await connection.send_json(message)
            except Exception as e:
                print(f"Error broadcasting to connection: {e}")
                disconnected.append(connection)
        
        # 清理断开的连接
        for conn in disconnected:
            self.disconnect(conn, project_id)

    async def send_task_update(
        self,
        project_id: str,
        task_id: str,
        event_type: str,
        data: Optional[dict] = None,
    ):
        """发送任务状态更新"""
        message = {
            "type": "task_update",
            "event": event_type,  # started, progress, completed, failed
            "task_id": task_id,
            "project_id": project_id,
            "timestamp": datetime.now().isoformat(),
        }
        
        if data:
            message.update(data)
        
        await self.broadcast_to_project(project_id, message)

    async def send_notification(
        self,
        project_id: str,
        title: str,
        message: str,
        level: str = "info",
    ):
        """发送通知"""
        await self.broadcast_to_project(
            project_id,
            {
                "type": "notification",
                "title": title,
                "message": message,
                "level": level,  # info, success, warning, error
                "timestamp": datetime.now().isoformat(),
            }
        )

    def get_connection_count(self, project_id: str) -> int:
        """获取项目的连接数"""
        if project_id not in self.active_connections:
            return 0
        return len(self.active_connections[project_id])

    def get_total_connections(self) -> int:
        """获取总连接数"""
        return sum(len(conns) for conns in self.active_connections.values())


# 全局单例
ws_manager = WebSocketManager()
