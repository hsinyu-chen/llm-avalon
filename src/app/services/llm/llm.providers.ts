import { EnvironmentProviders, inject, makeEnvironmentProviders, provideAppInitializer } from '@angular/core';
import { BrowserIndexedDBStorage, LLMManager, LLMProviderRegistry } from '@hcs/llm-core';
import { ClaudeProvider } from '@hcs/llm-provider-claude';
import { GeminiProvider } from '@hcs/llm-provider-gemini';
import { LlamaCppProvider } from '@hcs/llm-provider-llama-cpp';
import { OpenAIProvider, OpenAIResponsesProvider } from '@hcs/llm-provider-openai';
import { DEFAULT_LLM_TRANSLATIONS, LLM_STORAGE_TOKEN, LLM_TRANSLATIONS, LLMTranslations, ZH_LLM_TRANSLATIONS } from '@hcs/llm-angular-common';
import { ClaudeConfigComponent } from '@hcs/llm-angular-ui-claude';
import { GeminiConfigComponent } from '@hcs/llm-angular-ui-gemini';
import { LlamaConfigComponent } from '@hcs/llm-angular-ui-llama-cpp';
import { OpenAIConfigComponent, OpenAIResponsesConfigComponent } from '@hcs/llm-angular-ui-openai';
import { I18nService } from '../../i18n/i18n.service';
import { convertSavedProfiles } from './profile-defaults';

function createRegistry(): LLMProviderRegistry {
    const registry = new LLMProviderRegistry();
    const providers = [
        [new GeminiProvider(), GeminiConfigComponent],
        [new LlamaCppProvider(), LlamaConfigComponent],
        [new OpenAIProvider(), OpenAIConfigComponent],
        [new OpenAIResponsesProvider(), OpenAIResponsesConfigComponent],
        [new ClaudeProvider(), ClaudeConfigComponent]
    ] as const;
    for (const [provider, form] of providers) {
        registry.register(provider);
        registry.registerUIComponent(provider.settingsComponentId, form);
    }
    return registry;
}

/** The texts of the settings window in the language of the app; the getter follows a change of it. */
function createTranslations(): LLMTranslations {
    const i18n = inject(I18nService);
    return {
        get settings() {
            return (i18n.currentLang() === 'zh-TW' ? ZH_LLM_TRANSLATIONS : DEFAULT_LLM_TRANSLATIONS).settings;
        }
    };
}

export function provideLLM(): EnvironmentProviders {
    return makeEnvironmentProviders([
        { provide: LLMProviderRegistry, useFactory: createRegistry },
        { provide: LLM_STORAGE_TOKEN, useFactory: () => new BrowserIndexedDBStorage('AvalonLLMDB') },
        { provide: LLMManager, useFactory: () => new LLMManager(inject(LLM_STORAGE_TOKEN), inject(LLMProviderRegistry)) },
        { provide: LLM_TRANSLATIONS, useFactory: createTranslations },
        provideAppInitializer(() => convertSavedProfiles(inject(LLM_STORAGE_TOKEN)))
    ]);
}
