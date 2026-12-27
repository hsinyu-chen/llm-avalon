import { LLMConfig, LLMProviderConfig } from '@hcs/llm-core';

/**
 * Writes into a profile saved before the LLM library what its unset fields meant then, since the library reads them
 * differently: thinking was off (Gemini: minimal), its effort was low, and OpenAI had a default address.
 */
export function withOldDefaults(profile: LLMConfig): LLMConfig {
    const { settings } = profile;
    const defaults: LLMProviderConfig['additionalSettings'] = profile.provider === 'gemini'
        ? { thinkingLevel: 'minimal' }
        : { enableThinking: false, reasoningEffort: 'low' };
    const stored = Object.fromEntries(Object.entries(settings.additionalSettings ?? {}).filter(([, value]) => value !== undefined));
    return {
        ...profile,
        settings: {
            ...settings,
            ...(profile.provider === 'openai' && !settings.baseUrl?.trim() ? { baseUrl: 'https://api.openai.com/v1' } : {}),
            additionalSettings: { ...defaults, ...stored }
        }
    };
}
