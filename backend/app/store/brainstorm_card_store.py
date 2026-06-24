import uuid
from datetime import datetime

from app.models.brainstorm_card import BrainstormCard
from app.store import project_store


def _get_cards_data(project_id: str) -> list[dict]:
    project = project_store.get_project(project_id)
    if project is None:
        return []
    data = project.data.get("cards")
    if data is None:
        return []
    return data


def _save_cards_data(project_id: str, cards: list[dict]) -> bool:
    project = project_store.get_project(project_id)
    if project is None:
        return False
    data = dict(project.data)
    data["cards"] = cards
    updated = project_store.update_project(project_id, data=data)
    return updated is not None


def list_cards(
    project_id: str,
    card_type: str | None = None,
    status: str | None = None,
) -> list[BrainstormCard]:
    cards_data = _get_cards_data(project_id)
    cards = [BrainstormCard(**c) for c in cards_data]
    if card_type:
        cards = [c for c in cards if c.type == card_type]
    if status:
        cards = [c for c in cards if c.status == status]
    cards.sort(key=lambda c: c.updated_at, reverse=True)
    return cards


def get_card(project_id: str, card_id: str) -> BrainstormCard | None:
    cards_data = _get_cards_data(project_id)
    for c in cards_data:
        if c["id"] == card_id:
            return BrainstormCard(**c)
    return None


def create_card(
    project_id: str,
    card_type: str,
    title: str,
    content: str,
    negative_content: str = "",
    tags: list[str] | None = None,
    source_step_id: int = 0,
    source_message_id: str = "",
) -> BrainstormCard | None:
    now = datetime.now().timestamp()
    card = BrainstormCard(
        id=str(uuid.uuid4()),
        type=card_type,
        title=title,
        content=content,
        negative_content=negative_content,
        tags=tags or [],
        status="draft",
        created_at=now,
        updated_at=now,
        source_step_id=source_step_id,
        source_message_id=source_message_id,
    )
    cards_data = _get_cards_data(project_id)
    cards_data.append(card.model_dump())
    if _save_cards_data(project_id, cards_data):
        return card
    return None


def update_card(
    project_id: str,
    card_id: str,
    **kwargs,
) -> BrainstormCard | None:
    cards_data = _get_cards_data(project_id)
    for i, c in enumerate(cards_data):
        if c["id"] == card_id:
            update_data = {k: v for k, v in kwargs.items() if v is not None}
            update_data["updated_at"] = datetime.now().timestamp()
            cards_data[i].update(update_data)
            if _save_cards_data(project_id, cards_data):
                return BrainstormCard(**cards_data[i])
            return None
    return None


def delete_card(project_id: str, card_id: str) -> bool:
    cards_data = _get_cards_data(project_id)
    new_cards = [c for c in cards_data if c["id"] != card_id]
    if len(new_cards) == len(cards_data):
        return False
    return _save_cards_data(project_id, new_cards)


def confirm_card(project_id: str, card_id: str) -> BrainstormCard | None:
    return update_card(project_id, card_id, status="confirmed")


def sync_card(
    project_id: str,
    card_id: str,
    canvas_id: str = "",
    canvas_node_id: str = "",
) -> BrainstormCard | None:
    return update_card(
        project_id,
        card_id,
        status="synced",
        linked_canvas_id=canvas_id,
        linked_canvas_node_id=canvas_node_id,
    )
