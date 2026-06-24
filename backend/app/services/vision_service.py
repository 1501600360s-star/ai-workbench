"""视觉模型服务，封装 OCR 识别图片提示词和反推图片内容生成提示词两种调用模式。"""

import json
import re
from typing import Any

from app.providers.manager import provider_manager
from app.store import provider_config_store


# OCR 识别模式的系统提示词
OCR_SYSTEM_PROMPT = (
    "你是一个 OCR 识别助手。请识别图片中的所有文字内容，特别是提示词相关的文本。"
    "如果是提示词卡片，请分别识别正面提示词、负面提示词和标签。"
    '以 JSON 格式返回：{"positive_prompt": "...", "negative_prompt": "...", "tags": ["标签1", "标签2"]}'
)

# 反推提示词模式的系统提示词
REVERSE_SYSTEM_PROMPT = (
    "你是一个专业的 AI 绘画提示词工程师。请仔细观察图片内容，"
    "生成一段详细的英文提示词来描述这张图片，"
    "包含主体、风格、构图、光影、色调等要素。只返回提示词文本，不要其他解释。"
)


def _extract_json(text: str) -> dict[str, Any]:
    """从模型返回的文本中提取 JSON 对象。

    容错处理：
    - 处理 ```json ... ``` 包裹的情况
    - 处理前后多余文本的情况
    - 处理纯 JSON 文本的情况
    """
    if not text:
        return {}

    # 尝试直接解析
    try:
        return json.loads(text)
    except (json.JSONDecodeError, TypeError):
        pass

    # 处理 ```json ... ``` 或 ``` ... ``` 包裹的情况
    fenced_match = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    if fenced_match:
        try:
            return json.loads(fenced_match.group(1))
        except (json.JSONDecodeError, TypeError):
            pass

    # 尝试提取第一个 { ... } 块（处理前后多余文本）
    brace_match = re.search(r"\{.*\}", text, re.DOTALL)
    if brace_match:
        try:
            return json.loads(brace_match.group(0))
        except (json.JSONDecodeError, TypeError):
            pass

    return {}


def _build_vision_messages(
    system_prompt: str,
    image_url: str,
    user_text: str,
) -> list[dict[str, Any]]:
    """构造符合 OpenAI Vision API 格式的 messages。"""
    return [
        {"role": "system", "content": system_prompt},
        {
            "role": "user",
            "content": [
                {"type": "text", "text": user_text},
                {"type": "image_url", "image_url": {"url": image_url}},
            ],
        },
    ]


async def _call_vision(
    system_prompt: str,
    image_url: str,
    user_text: str,
    model: str | None = None,
) -> str:
    """统一调用视觉模型，返回模型输出的文本内容。

    从 provider_config_store 读取 openai_compatible 配置，
    使用 OpenAICompatibleProvider 的 vision_chat 方法调用。
    """
    provider_config = provider_config_store.get_config("openai_compatible")
    if provider_config is None:
        raise RuntimeError("未找到 openai_compatible 提供方配置，请先在设置中配置 AI 服务。")

    provider = provider_manager.get("openai_compatible")
    if provider is None:
        raise RuntimeError("未找到 openai_compatible 提供方。")

    # 视觉能力依赖 vision_chat 方法
    if not hasattr(provider, "vision_chat"):
        raise RuntimeError("当前提供方不支持视觉调用（vision_chat 方法缺失）。")

    messages = _build_vision_messages(system_prompt, image_url, user_text)

    kwargs: dict[str, Any] = {}
    if model:
        kwargs["model"] = model

    try:
        result = await provider.vision_chat(
            provider_config.config,
            messages,
            **kwargs,
        )
    except Exception as e:
        raise RuntimeError(f"视觉模型调用失败: {str(e)}") from e

    content = result.content or ""
    return content


async def ocr_prompt(image_url: str, model: str | None = None) -> dict[str, Any]:
    """OCR 识别模式：识别图片中的提示词文字。

    Args:
        image_url: 图片 URL 或 data:image/...;base64,... 格式的图片数据。
        model: 可选，指定视觉模型 ID；未指定时使用配置中的默认聊天模型。

    Returns:
        解析后的字典，包含以下字段：
            - positive_prompt: 正面提示词
            - negative_prompt: 负面提示词
            - tags: 标签列表

        解析失败时返回空字典。
    """
    content = await _call_vision(
        OCR_SYSTEM_PROMPT,
        image_url,
        "请识别图片中的提示词文字，并按指定 JSON 格式返回。",
        model=model,
    )

    parsed = _extract_json(content)
    if not parsed:
        # 解析失败时返回包含原始文本的兜底结构，便于上层处理
        return {
            "positive_prompt": "",
            "negative_prompt": "",
            "tags": [],
            "raw": content,
        }

    # 规范化字段，确保返回结构稳定
    return {
        "positive_prompt": parsed.get("positive_prompt", ""),
        "negative_prompt": parsed.get("negative_prompt", ""),
        "tags": parsed.get("tags", []) if isinstance(parsed.get("tags"), list) else [],
    }


async def reverse_prompt(image_url: str, model: str | None = None) -> str:
    """反推提示词模式：观察图片内容生成英文提示词。

    Args:
        image_url: 图片 URL 或 data:image/...;base64,... 格式的图片数据。
        model: 可选，指定视觉模型 ID；未指定时使用配置中的默认聊天模型。

    Returns:
        描述图片的英文提示词字符串。
    """
    content = await _call_vision(
        REVERSE_SYSTEM_PROMPT,
        image_url,
        "请观察图片并生成详细的英文提示词。",
        model=model,
    )
    return content.strip()
