import { Injectable, inject, signal } from '@angular/core';
import { LLMConfig, LLMProvider, LLMProviderRegistry } from '@hcs/llm-core';
import { LLM_STORAGE_TOKEN } from '@hcs/llm-angular-common';
import { withOldDefaults } from './profile-defaults';

/** Set once the profiles saved before the LLM library have been converted. */
const CONVERTED_KEY = 'avalon-llm-profiles-converted';

/**
 * LLMManagerService - The LLM profiles as a signal, and the provider of each.
 */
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
        const configs = await this.storage.getAll();
        this._configs.set(configs);
        if (localStorage.getItem(CONVERTED_KEY)) return;
        for (const config of configs) await this.storage.save(withOldDefaults(config));
        localStorage.setItem(CONVERTED_KEY, '1');
    }

    getProviderForConfig(config: LLMConfig): LLMProvider | undefined {
        return this.registry.getProvider(config.provider);
    }

    async getConfigById(configId: string): Promise<LLMConfig | undefined> {
        return this.storage.getById(configId);
    }
}
