from app.providers.base import BaseProvider
from app.providers.openai_compatible import OpenAICompatibleProvider
from app.providers.modelscope_provider import ModelScopeProvider
from app.providers.volcano_provider import VolcanoProvider
from app.models.provider import ProviderInfo


class ProviderManager:
    def __init__(self) -> None:
        self._providers: dict[str, BaseProvider] = {}
        self._register_defaults()

    def _register_defaults(self) -> None:
        self.register(OpenAICompatibleProvider())
        self.register(ModelScopeProvider())
        self.register(VolcanoProvider())

    def register(self, provider: BaseProvider) -> None:
        self._providers[provider.provider_id] = provider

    def get(self, provider_id: str) -> BaseProvider | None:
        return self._providers.get(provider_id)

    def list_providers(self) -> list[ProviderInfo]:
        result: list[ProviderInfo] = []
        for provider in self._providers.values():
            result.append(
                ProviderInfo(
                    provider_id=provider.provider_id,
                    provider_name=provider.provider_name,
                    description=provider.description,
                    icon=provider.icon,
                    config_schema=provider.config_schema,
                )
            )
        return result


provider_manager = ProviderManager()
