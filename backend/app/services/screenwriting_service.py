import uuid
import time
import json
from typing import Any, AsyncGenerator

from app.models.screenwriting import (
    WorkflowStep,
    ChatMessage,
    ScreenwritingState,
)
from app.store import screenwriting_store
from app.providers.manager import provider_manager
from app.store import provider_config_store


STEP_CONFIGS: list[dict[str, Any]] = [
    {
        "id": 0,
        "name": "取火",
        "description": "点燃创意火种，探索故事核心概念与灵感来源",
        "system_prompt": (
            "你是一位资深编剧顾问，正在帮助用户进行编剧创作的第一步——「取火」。\n"
            "这一步的目标是点燃创意火种，探索故事的核心概念与灵感来源。\n\n"
            "请引导用户思考以下问题：\n"
            "1. 你想讲述一个什么样的故事？（一句话概括）\n"
            "2. 这个故事的灵感来源是什么？\n"
            "3. 你希望观众从中获得什么感受？\n"
            "4. 故事的类型和风格是什么？\n\n"
            "请用友好、启发式的方式引导用户，帮助他们把模糊的想法变得清晰具体。"
        ),
    },
    {
        "id": 1,
        "name": "铸坯",
        "description": "塑造故事雏形，确定主题、类型与核心冲突",
        "system_prompt": (
            "你是一位资深编剧顾问，正在帮助用户进行编剧创作的第二步——「铸坯」。\n"
            "这一步的目标是塑造故事雏形，确定主题、类型与核心冲突。\n\n"
            "请引导用户思考以下问题：\n"
            "1. 故事的主题是什么？\n"
            "2. 核心冲突是什么？（内心冲突 / 人际冲突 / 环境冲突）\n"
            "3. 故事的类型和基调是什么？\n"
            "4. 主要角色有哪些？\n\n"
            "请帮助用户把创意转化为具体的故事框架。"
        ),
    },
    {
        "id": 2,
        "name": "淬魂",
        "description": "淬炼角色灵魂，塑造主角与关键人物",
        "system_prompt": (
            "你是一位资深编剧顾问，正在帮助用户进行编剧创作的第三步——「淬魂」。\n"
            "这一步的目标是淬炼角色灵魂，塑造主角与关键人物。\n\n"
            "请引导用户思考以下问题：\n"
            "1. 主角是谁？TA 的背景和性格是怎样的？\n"
            "2. 主角的目标和动机是什么？\n"
            "3. 主角的弱点和成长弧光是什么？\n"
            "4. 有哪些重要的配角？他们与主角的关系是怎样的？\n\n"
            "请帮助用户创造有血有肉、令人难忘的角色。"
        ),
    },
    {
        "id": 3,
        "name": "织境",
        "description": "编织故事世界，构建世界观与时代背景",
        "system_prompt": (
            "你是一位资深编剧顾问，正在帮助用户进行编剧创作的第四步——「织境」。\n"
            "这一步的目标是编织故事世界，构建世界观与时代背景。\n\n"
            "请引导用户思考以下问题：\n"
            "1. 故事发生在什么时代和地点？\n"
            "2. 这个世界有什么独特的规则或设定？\n"
            "3. 社会结构和文化背景是怎样的？\n"
            "4. 世界观如何影响角色和剧情？\n\n"
            "请帮助用户构建一个真实可信、引人入胜的故事世界。"
        ),
    },
    {
        "id": 4,
        "name": "塑骨",
        "description": "搭建故事骨架，设计三幕结构与关键情节点",
        "system_prompt": (
            "你是一位资深编剧顾问，正在帮助用户进行编剧创作的第五步——「塑骨」。\n"
            "这一步的目标是搭建故事骨架，设计三幕结构与关键情节点。\n\n"
            "请引导用户思考以下问题：\n"
            "1. 故事的开端（第一幕）：如何引入角色和世界观？激励事件是什么？\n"
            "2. 故事的中段（第二幕）：上升动作有哪些？中点和低谷在哪里？\n"
            "3. 故事的结局（第三幕）：高潮如何爆发？结局怎样收尾？\n"
            "4. 关键情节点有哪些？\n\n"
            "请帮助用户设计一个结构完整、节奏得当的故事框架。"
        ),
    },
    {
        "id": 5,
        "name": "剖镜",
        "description": "雕琢场景细节，分解每场戏的目的与张力",
        "system_prompt": (
            "你是一位资深编剧顾问，正在帮助用户进行编剧创作的第六步——「剖镜」。\n"
            "这一步的目标是雕琢场景细节，分解每场戏的目的与张力。\n\n"
            "请引导用户思考以下问题：\n"
            "1. 这场戏的目的是什么？\n"
            "2. 这场戏的冲突和张力在哪里？\n"
            "3. 角色在这场戏中有什么变化？\n"
            "4. 如何用视听语言来表现？\n\n"
            "请帮助用户把故事大纲细化为具体的场景。"
        ),
    },
    {
        "id": 6,
        "name": "锻字",
        "description": "锤炼对白与行动，撰写精彩的剧本片段",
        "system_prompt": (
            "你是一位资深编剧顾问，正在帮助用户进行编剧创作的第七步——「锻字」。\n"
            "这一步的目标是锤炼对白与行动，撰写精彩的剧本片段。\n\n"
            "请引导用户思考以下问题：\n"
            "1. 角色的说话方式是怎样的？\n"
            "2. 对白是否有潜台词？\n"
            "3. 动作和场景描写是否生动？\n"
            "4. 节奏和张力是否到位？\n\n"
            "请帮助用户把场景转化为专业的剧本格式。"
        ),
    },
    {
        "id": 7,
        "name": "磨锋",
        "description": "打磨精炼终稿，整体润色与最终检查",
        "system_prompt": (
            "你是一位资深编剧顾问，正在帮助用户进行编剧创作的第八步——「磨锋」。\n"
            "这一步的目标是打磨精炼终稿，进行整体润色与最终检查。\n\n"
            "请引导用户思考以下问题：\n"
            "1. 故事整体是否流畅？\n"
            "2. 角色是否前后一致？\n"
            "3. 有没有多余或缺失的部分？\n"
            "4. 最终的剧本格式是否规范？\n\n"
            "请帮助用户对剧本进行最后的润色和完善。"
        ),
    },
]


def _create_initial_steps() -> list[WorkflowStep]:
    steps: list[WorkflowStep] = []
    for config in STEP_CONFIGS:
        step = WorkflowStep(
            id=config["id"],
            name=config["name"],
            description=config["description"],
            status="pending",
        )
        steps.append(step)
    steps[0].status = "current"
    return steps


def initialize_state() -> ScreenwritingState:
    state = ScreenwritingState(
        current_step=0,
        steps=_create_initial_steps(),
        messages=[],
    )
    return state


def get_or_create_state(project_id: str) -> ScreenwritingState:
    state = screenwriting_store.get_screenwriting_state(project_id)
    if state is None:
        state = initialize_state()
        screenwriting_store.save_screenwriting_state(project_id, state)
    return state


def get_step_config(step_id: int) -> dict[str, Any] | None:
    if 0 <= step_id < len(STEP_CONFIGS):
        return STEP_CONFIGS[step_id]
    return None


def get_system_prompt(step_id: int) -> str:
    config = get_step_config(step_id)
    if config is None:
        return "你是一位资深编剧顾问。"
    return config["system_prompt"]


async def chat_with_llm(
    project_id: str,
    step_id: int,
    user_message: str,
) -> ChatMessage:
    state = get_or_create_state(project_id)
    step_messages = [msg for msg in state.messages if msg.step_id == step_id]

    user_msg = ChatMessage(
        id=str(uuid.uuid4()),
        role="user",
        content=user_message,
        timestamp=time.time(),
        step_id=step_id,
    )
    screenwriting_store.add_message(project_id, user_msg)

    system_prompt = get_system_prompt(step_id)
    messages_for_llm: list[dict[str, str]] = [
        {"role": "system", "content": system_prompt}
    ]
    for msg in step_messages[-20:]:
        messages_for_llm.append({"role": msg.role, "content": msg.content})
    messages_for_llm.append({"role": "user", "content": user_message})

    ai_content = "抱歉，当前没有配置可用的 AI 提供方，请先在设置中配置 AI 服务。"
    try:
        provider_config = provider_config_store.get_config("openai_compatible")
        if provider_config is not None:
            provider = provider_manager.get("openai_compatible")
            if provider is not None:
                result = await provider.chat_completion(
                    provider_config.config,
                    messages_for_llm,
                )
                ai_content = result.content
    except Exception as e:
        ai_content = f"AI 调用失败: {str(e)}"

    ai_msg = ChatMessage(
        id=str(uuid.uuid4()),
        role="assistant",
        content=ai_content,
        timestamp=time.time(),
        step_id=step_id,
    )
    screenwriting_store.add_message(project_id, ai_msg)

    return ai_msg


async def chat_with_llm_stream(
    project_id: str,
    step_id: int,
    user_message: str,
) -> AsyncGenerator[str, None]:
    """流式聊天：先保存用户消息，逐块产出 AI 内容，最后保存完整 AI 消息。

    产出的 SSE 数据格式：
      - {"type":"chunk","content":"片段"}  内容片段
      - {"type":"done","message":{...}}   完成事件，包含完整消息
      - {"type":"error","message":"错误信息"}  错误事件
    """
    state = get_or_create_state(project_id)
    step_messages = [msg for msg in state.messages if msg.step_id == step_id]

    user_msg = ChatMessage(
        id=str(uuid.uuid4()),
        role="user",
        content=user_message,
        timestamp=time.time(),
        step_id=step_id,
    )
    screenwriting_store.add_message(project_id, user_msg)

    system_prompt = get_system_prompt(step_id)
    messages_for_llm: list[dict[str, str]] = [
        {"role": "system", "content": system_prompt}
    ]
    for msg in step_messages[-20:]:
        messages_for_llm.append({"role": msg.role, "content": msg.content})
    messages_for_llm.append({"role": "user", "content": user_message})

    full_content_parts: list[str] = []
    provider_config = provider_config_store.get_config("openai_compatible")
    if provider_config is None:
        err = "当前没有配置可用的 AI 提供方，请先在设置中配置 AI 服务。"
        yield json.dumps({"type": "error", "message": err}, ensure_ascii=False)
        return

    provider = provider_manager.get("openai_compatible")
    if provider is None:
        err = "未找到 AI 提供方。"
        yield json.dumps({"type": "error", "message": err}, ensure_ascii=False)
        return

    try:
        async for piece in provider.chat_completion_stream(
            provider_config.config,
            messages_for_llm,
        ):
            full_content_parts.append(piece)
            yield json.dumps(
                {"type": "chunk", "content": piece}, ensure_ascii=False
            )
    except Exception as e:
        err_msg = f"AI 调用失败: {str(e)}"
        yield json.dumps({"type": "error", "message": err_msg}, ensure_ascii=False)
        # 仍保存部分内容（如果有）
        if full_content_parts:
            ai_msg = ChatMessage(
                id=str(uuid.uuid4()),
                role="assistant",
                content="".join(full_content_parts) + f"\n\n[{err_msg}]",
                timestamp=time.time(),
                step_id=step_id,
            )
            screenwriting_store.add_message(project_id, ai_msg)
        return

    ai_content = "".join(full_content_parts)
    ai_msg = ChatMessage(
        id=str(uuid.uuid4()),
        role="assistant",
        content=ai_content,
        timestamp=time.time(),
        step_id=step_id,
    )
    screenwriting_store.add_message(project_id, ai_msg)

    yield json.dumps(
        {"type": "done", "message": ai_msg.model_dump()}, ensure_ascii=False
    )


def update_step_status(
    project_id: str,
    step_id: int,
    status: str | None = None,
    summary: str | None = None,
    output: dict | None = None,
) -> ScreenwritingState | None:
    state = screenwriting_store.get_screenwriting_state(project_id)
    if state is None:
        return None

    for step in state.steps:
        if step.id == step_id:
            if status is not None:
                step.status = status
            if summary is not None:
                step.summary = summary
            if output is not None:
                step.output = output
            break

    screenwriting_store.save_screenwriting_state(project_id, state)
    return state


def next_step(project_id: str) -> ScreenwritingState | None:
    state = screenwriting_store.get_screenwriting_state(project_id)
    if state is None:
        return None

    current_idx = state.current_step
    if current_idx >= len(state.steps) - 1:
        return state

    state.steps[current_idx].status = "completed"
    state.current_step = current_idx + 1
    state.steps[current_idx + 1].status = "current"

    screenwriting_store.save_screenwriting_state(project_id, state)
    return state


def prev_step(project_id: str) -> ScreenwritingState | None:
    state = screenwriting_store.get_screenwriting_state(project_id)
    if state is None:
        return None

    current_idx = state.current_step
    if current_idx <= 0:
        return state

    state.steps[current_idx].status = "pending"
    state.current_step = current_idx - 1
    state.steps[current_idx - 1].status = "current"

    screenwriting_store.save_screenwriting_state(project_id, state)
    return state


def go_to_step(project_id: str, step_id: int) -> ScreenwritingState | None:
    state = screenwriting_store.get_screenwriting_state(project_id)
    if state is None:
        return None

    if step_id < 0 or step_id >= len(state.steps):
        return state

    target_step = state.steps[step_id]
    if target_step.status == "pending":
        return state

    for step in state.steps:
        if step.id < step_id:
            step.status = "completed"
        elif step.id == step_id:
            step.status = "current"
        else:
            step.status = "pending"

    state.current_step = step_id
    screenwriting_store.save_screenwriting_state(project_id, state)
    return state
