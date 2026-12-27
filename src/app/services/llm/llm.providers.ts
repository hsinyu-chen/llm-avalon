import { EnvironmentProviders, inject, makeEnvironmentProviders } from '@angular/core';
import { BrowserIndexedDBStorage, LLMManager, LLMProviderRegistry } from '@hcs/llm-core';
import { GeminiProvider } from '@hcs/llm-provider-gemini';
import { LlamaCppProvider } from '@hcs/llm-provider-llama-cpp';
import { OpenAIProvider } from '@hcs/llm-provider-openai';
import { DEFAULT_LLM_TRANSLATIONS, LLM_STORAGE_TOKEN, LLM_TRANSLATIONS, LLMTranslations, ZH_LLM_TRANSLATIONS } from '@hcs/llm-angular-common';
import { GeminiConfigComponent } from '@hcs/llm-angular-ui-gemini';
import { LlamaConfigComponent } from '@hcs/llm-angular-ui-llama-cpp';
import { OpenAIConfigComponent } from '@hcs/llm-angular-ui-openai';
import { I18nService } from '../../i18n/i18n.service';

function createRegistry(): LLMProviderRegistry {
    const registry = new LLMProviderRegistry();
    const gemini = new GeminiProvider();
    const llama = new LlamaCppProvider();
    const openai = new OpenAIProvider();
    registry.register(gemini);
    registry.register(llama);
    registry.register(openai);
    registry.registerUIComponent(gemini.settingsComponentId, GeminiConfigComponent);
    registry.registerUIComponent(llama.settingsComponentId, LlamaConfigComponent);
    registry.registerUIComponent(openai.settingsComponentId, OpenAIConfigComponent);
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

/** The LLM library: its providers, the profiles in the browser's IndexedDB and the settings window. */
export function provideLLM(): EnvironmentProviders {
    return makeEnvironmentProviders([
        { provide: LLMProviderRegistry, useFactory: createRegistry },
        { provide: LLM_STORAGE_TOKEN, useFactory: () => new BrowserIndexedDBStorage('AvalonLLMDB') },
        { provide: LLMManager, useFactory: () => new LLMManager(inject(LLM_STORAGE_TOKEN), inject(LLMProviderRegistry)) },
        { provide: LLM_TRANSLATIONS, useFactory: createTranslations }
    ]);
}
