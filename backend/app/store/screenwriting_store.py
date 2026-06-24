from app.models.screenwriting import ScreenwritingState, ChatMessage
from app.store import project_store


def get_screenwriting_state(project_id: str) -> ScreenwritingState | None:
    project = project_store.get_project(project_id)
    if project is None:
        return None
    screenwriting_data = project.data.get("screenwriting")
    if screenwriting_data is None:
        return None
    return ScreenwritingState(**screenwriting_data)


def save_screenwriting_state(project_id: str, state: ScreenwritingState) -> bool:
    project = project_store.get_project(project_id)
    if project is None:
        return False
    data = dict(project.data)
    data["screenwriting"] = state.model_dump()
    updated = project_store.update_project(project_id, data=data)
    return updated is not None


def get_messages_by_step(project_id: str, step_id: int) -> list[ChatMessage]:
    state = get_screenwriting_state(project_id)
    if state is None:
        return []
    return [msg for msg in state.messages if msg.step_id == step_id]


def add_message(project_id: str, message: ChatMessage) -> bool:
    state = get_screenwriting_state(project_id)
    if state is None:
        return False
    state.messages.append(message)
    return save_screenwriting_state(project_id, state)
