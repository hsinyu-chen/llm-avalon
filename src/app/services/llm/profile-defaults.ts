import { ILLMStorage, LLMConfig } from '@hcs/llm-core';

const CONVERTED_KEY = 'avalon-llm-profiles-converted';

/** An unset field of an unconverted profile does not mean the library's default but thinking off, effort low and OpenAI's own address. */
function convertProfile(profile: LLMConfig): LLMConfig {
    const settings = structuredClone(profile.settings);
    const additional = settings.additionalSettings ??= {};
    if (profile.provider === 'gemini') {
        additional['thinkingLevel'] ||= 'minimal';
        // Left over from another provider: an unconverted Gemini profile has no sampling settings of its own.
        delete settings.temperature;
        delete additional['topP'];
        delete additional['topK'];
        if (settings.modelId === 'gemini-3-pro-preview') settings.modelId = 'gemini-3.1-pro-preview';
    } else {
        additional['enableThinking'] ??= false;
        additional['reasoningEffort'] ??= 'low';
        if (profile.provider === 'openai' && !settings.baseUrl?.trim()) settings.baseUrl = 'https://api.openai.com/v1';
    }
    return { ...profile, settings };
}

/** Never rejects, since a rejection would keep the app from starting; the key stays unset then, so the next start tries again. */
export async function convertSavedProfiles(storage: ILLMStorage): Promise<void> {
    try {
        if (localStorage.getItem(CONVERTED_KEY)) return;
        for (const profile of await storage.getAll()) await storage.save(convertProfile(profile));
        localStorage.setItem(CONVERTED_KEY, '1');
    } catch (e) {
        console.error('[LLM] Failed to convert the saved profiles', e);
    }
}
