import { Injectable, inject, signal } from '@angular/core';
import { LLMConfig, LLMModelDefinition, LLMPricingRates, LLMProviderRegistry } from '@hcs/llm-core';

@Injectable({
    providedIn: 'root'
})
export class PredictionService {
    private registry = inject(LLMProviderRegistry);
    /** The library can answer with a promise, so a model's price is there one step after the first question about it. */
    private geminiModels = signal<ReadonlyMap<string, LLMModelDefinition | undefined>>(new Map());
    private requestedModels = new Set<string>();

    // Estimation Constants (Approx. per 7 agents total game cost divided by 7)
    readonly EST_INPUT_TOKENS = 250_000;
    readonly EST_CACHED_TOKENS = 100_000;
    readonly EST_OUTPUT_TOKENS = 30_000;

    /**
     * Calculates the estimated cost for a single agent based on pricing rates.
     */
    getAgentCostEstimate(rates: LLMPricingRates): number {
        const inputCost = (this.EST_INPUT_TOKENS / 1_000_000) * rates.input;
        const cachedCost = (this.EST_CACHED_TOKENS / 1_000_000) * (rates.cached || 0);
        const outputCost = (this.EST_OUTPUT_TOKENS / 1_000_000) * rates.output;

        return inputCost + cachedCost + outputCost;
    }

    /**
     * Resolves pricing rates for a given LLM configuration.
     */
    getPricingRates(config: LLMConfig): LLMPricingRates | null {
        if (config.provider === 'gemini') {
            const modelId = config.settings.modelId;
            if (!modelId) return null;
            this.requestGeminiModel(modelId, config);
            return this.geminiModels().get(modelId)?.getRates(0) ?? null;
        } else {
            // Use custom pricing if provided for OpenAI / local providers
            if (config.settings.inputPrice !== undefined || config.settings.cacheInputPrice !== undefined || config.settings.outputPrice !== undefined) {
                return {
                    input: config.settings.inputPrice || 0,
                    cached: config.settings.cacheInputPrice || 0,
                    output: config.settings.outputPrice || 0
                };
            }
        }
        return null;
    }

    private requestGeminiModel(modelId: string, config: LLMConfig): void {
        if (this.requestedModels.has(modelId)) return;
        this.requestedModels.add(modelId);
        Promise.resolve(this.registry.getProvider('gemini')?.getAvailableModels(config.settings) ?? [])
            .then(models => this.geminiModels.update(known => new Map(known).set(modelId, models.find(m => m.id === modelId))))
            .catch(e => {
                console.error('[Prediction] Failed to read the Gemini prices', e);
                this.requestedModels.delete(modelId);
            });
    }

    /**
     * Calculates the estimated cost for a single agent directly from its configuration.
     */
    getCostFromConfig(config: LLMConfig): number | null {
        const rates = this.getPricingRates(config);
        if (!rates) return null;
        return this.getAgentCostEstimate(rates);
    }
}
