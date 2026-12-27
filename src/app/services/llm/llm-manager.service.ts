import { Injectable, inject, signal } from '@angular/core';
import { LLMConfig, LLMModelDefinition, LLMProvider, LLMProviderRegistry, profileRates } from '@hcs/llm-core';
import { LLM_STORAGE_TOKEN } from '@hcs/llm-angular-common';

@Injectable({
    providedIn: 'root'
})
export class LLMManagerService {
    private storage = inject(LLM_STORAGE_TOKEN);
    private registry = inject(LLMProviderRegistry);

    private _configs = signal<LLMConfig[]>([]);
    // List of all configs from storage
    readonly configs = this._configs.asReadonly();

    constructor() {
        this.storage.onChanged = configs => this._configs.set(configs);
        this.load().catch(e => console.error('[LLMManager] Failed to load the profiles', e));
    }

    private async load(): Promise<void> {
        this._configs.set(await this.storage.getAll());
    }

    getProviderForConfig(config: LLMConfig): LLMProvider | undefined {
        return this.registry.getProvider(config.provider);
    }

    async getConfigById(configId: string): Promise<LLMConfig | undefined> {
        return this.storage.getById(configId);
    }

    /** The list prices of a cloud provider's model, otherwise the prices typed into the profile: a local server lists its model under a name of its own. */
    async getPricing(config: LLMConfig): Promise<LLMModelDefinition['getRates']> {
        const { settings } = config;
        const provider = this.getProviderForConfig(config);
        const models = provider && !provider.getCapabilities(settings).isLocalProvider ? await provider.getAvailableModels(settings) : [];
        const modelId = settings.modelId?.trim() || provider?.getDefaultModelId();
        return models.find(m => m.id === modelId)?.getRates ?? (() => profileRates(settings));
    }
}
