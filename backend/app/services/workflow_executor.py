from typing import Any, Optional
from enum import Enum


class WorkflowNodeStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    SKIPPED = "skipped"


class WorkflowExecutor:
    """简单的工作流执行引擎"""

    def __init__(self, nodes: list[dict], connections: list[dict]):
        self.nodes = {n["id"]: n for n in nodes}
        self.connections = connections
        self.results: dict[str, Any] = {}
        self.status: dict[str, WorkflowNodeStatus] = {}

    def topological_sort(self) -> list[str]:
        """拓扑排序获取执行顺序"""
        # 构建邻接表
        in_degree = {node_id: 0 for node_id in self.nodes}
        adjacency = {node_id: [] for node_id in self.nodes}

        for conn in self.connections:
            from_id = conn.get("fromNodeId")
            to_id = conn.get("toNodeId")
            if from_id in self.nodes and to_id in self.nodes:
                adjacency[from_id].append(to_id)
                in_degree[to_id] += 1

        # Kahn 算法
        queue = [node_id for node_id, degree in in_degree.items() if degree == 0]
        result = []

        while queue:
            node_id = queue.pop(0)
            result.append(node_id)

            for neighbor in adjacency[node_id]:
                in_degree[neighbor] -= 1
                if in_degree[neighbor] == 0:
                    queue.append(neighbor)

        # 检测循环
        if len(result) != len(self.nodes):
            # 存在循环，返回所有节点
            return list(self.nodes.keys())

        return result

    def get_node_inputs(self, node_id: str) -> dict[str, Any]:
        """获取节点的输入"""
        inputs = {}
        for conn in self.connections:
            if conn.get("toNodeId") == node_id:
                from_id = conn.get("fromNodeId")
                from_port = conn.get("fromPort")
                if from_id in self.results:
                    inputs[from_port] = self.results[from_id]
        return inputs

    async def execute_node(self, node_id: str) -> Any:
        """执行单个节点"""
        node = self.nodes.get(node_id)
        if not node:
            self.status[node_id] = WorkflowNodeStatus.FAILED
            return None

        node_type = node.get("type")
        inputs = self.get_node_inputs(node_id)

        self.status[node_id] = WorkflowNodeStatus.RUNNING

        try:
            # 根据节点类型执行
            if node_type == "loop-node":
                result = await self._execute_loop_node(node, inputs)
            elif node_type == "group-node":
                result = await self._execute_group_node(node, inputs)
            else:
                # 普通节点 - 模拟执行
                result = self._execute_simple_node(node, inputs)

            self.results[node_id] = result
            self.status[node_id] = WorkflowNodeStatus.SUCCESS
            return result

        except Exception as e:
            self.status[node_id] = WorkflowNodeStatus.FAILED
            self.results[node_id] = {"error": str(e)}
            return None

    async def _execute_simple_node(self, node: dict, inputs: dict) -> Any:
        """执行简单节点"""
        return {
            "type": node.get("type"),
            "inputs": inputs,
            "output": f"Result from {node.get('id', 'unknown')}"
        }

    async def _execute_loop_node(self, node: dict, inputs: dict) -> Any:
        """执行循环节点"""
        iterations = node.get("iterations", 5)
        accumulate = node.get("accumulateOutput", True)
        results = []

        for i in range(iterations):
            # 执行循环体（通过连线连接的节点）
            loop_output = {"iteration": i, "inputs": inputs}
            results.append(loop_output)

        if accumulate:
            return {"iterations": results}
        else:
            return results[-1] if results else None

    async def _execute_group_node(self, node: dict, inputs: dict) -> Any:
        """执行分组节点"""
        child_ids = node.get("childNodeIds", [])
        results = {}

        # 按拓扑顺序执行子节点
        executor = WorkflowExecutor(
            [self.nodes[cid] for cid in child_ids if cid in self.nodes],
            [c for c in self.connections 
             if c.get("fromNodeId") in child_ids and c.get("toNodeId") in child_ids]
        )

        order = executor.topological_sort()
        for child_id in order:
            result = await executor.execute_node(child_id)
            results[child_id] = result

        return {"children": results, "inputs": inputs}

    async def execute(self) -> dict[str, Any]:
        """执行整个工作流"""
        order = self.topological_sort()

        for node_id in order:
            await self.execute_node(node_id)

        return {
            "status": self.status,
            "results": self.results,
            "executionOrder": order,
        }


# 全局执行器实例
_executor: Optional[WorkflowExecutor] = None


def set_executor(nodes: list[dict], connections: list[dict]) -> WorkflowExecutor:
    """设置执行器"""
    global _executor
    _executor = WorkflowExecutor(nodes, connections)
    return _executor


def get_executor() -> Optional[WorkflowExecutor]:
    """获取执行器"""
    return _executor
