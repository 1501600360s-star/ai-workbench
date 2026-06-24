import base64
import json
from datetime import datetime
from pathlib import Path
from typing import Any

from app.models.provider import ProviderConfig

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
PROVIDERS_DIR = DATA_DIR / "providers"
CONFIG_FILE = PROVIDERS_DIR / "configs.json"


def _ensure_dirs() -> None:
    PROVIDERS_DIR.mkdir(parents=True, exist_ok=True)
    if not CONFIG_FILE.exists():
        with open(CONFIG_FILE, "w", encoding="utf-8") as f:
            json.dump({}, f, ensure_ascii=False, indent=2)


def _load_configs() -> dict[str, dict[str, Any]]:
    _ensure_dirs()
    if not CONFIG_FILE.exists():
        return {}
    with open(CONFIG_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def _save_configs(configs: dict[str, dict[str, Any]]) -> None:
    _ensure_dirs()
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(configs, f, ensure_ascii=False, indent=2)


def _encrypt_value(value: str) -> str:
    if not value:
        return value
    encoded = base64.b64encode(value.encode("utf-8"))
    return f"enc:{encoded.decode('utf-8')}"


def _decrypt_value(value: str) -> str:
    if not value or not value.startswith("enc:"):
        return value
    try:
        encoded = value[4:]
        decoded = base64.b64decode(encoded.encode("utf-8"))
        return decoded.decode("utf-8")
    except Exception:
        return value


def _is_sensitive_key(key: str) -> bool:
    sensitive_keywords = ["api_key", "secret", "token", "password", "key"]
    key_lower = key.lower()
    return any(kw in key_lower for kw in sensitive_keywords)


def _encrypt_config(config: dict[str, Any]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in config.items():
        if isinstance(value, dict):
            result[key] = _encrypt_config(value)
        elif isinstance(value, str) and _is_sensitive_key(key):
            result[key] = _encrypt_value(value)
        else:
            result[key] = value
    return result


def _decrypt_config(config: dict[str, Any]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in config.items():
        if isinstance(value, dict):
            result[key] = _decrypt_config(value)
        elif isinstance(value, str) and _is_sensitive_key(key):
            result[key] = _decrypt_value(value)
        else:
            result[key] = value
    return result


def get_config(provider_id: str) -> ProviderConfig | None:
    configs = _load_configs()
    if provider_id not in configs:
        return None
    data = configs[provider_id]
    decrypted_config = _decrypt_config(data.get("config", {}))
    return ProviderConfig(
        provider_id=provider_id,
        config=decrypted_config,
        updated_at=data.get("updated_at", 0),
    )


def save_config(provider_id: str, config: dict[str, Any]) -> ProviderConfig:
    configs = _load_configs()
    encrypted_config = _encrypt_config(config)
    now = datetime.now().timestamp()
    configs[provider_id] = {
        "config": encrypted_config,
        "updated_at": now,
    }
    _save_configs(configs)
    return ProviderConfig(
        provider_id=provider_id,
        config=config,
        updated_at=now,
    )


def delete_config(provider_id: str) -> bool:
    configs = _load_configs()
    if provider_id not in configs:
        return False
    del configs[provider_id]
    _save_configs(configs)
    return True


def list_configs() -> list[ProviderConfig]:
    configs = _load_configs()
    result: list[ProviderConfig] = []
    for provider_id, data in configs.items():
        decrypted_config = _decrypt_config(data.get("config", {}))
        result.append(
            ProviderConfig(
                provider_id=provider_id,
                config=decrypted_config,
                updated_at=data.get("updated_at", 0),
            )
        )
    return result
