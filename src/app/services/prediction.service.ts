import { Injectable, inject, resource } from '@angular/core';
import { LLMConfig, LLMPricingRates } from '@hcs/llm-core';
import { LLMManagerService } from './llm/llm-manager.service';

@Injectable({
    providedIn: 'root'
})
export class PredictionService {
    private llmManager = inject(LLMManagerService);

    // Estimation Constants (Approx. per 7 agents total game cost divided by 7)
    readonly EST_INPUT_TOKENS = 250_000;
    readonly EST_CACHED_TOKENS = 100_000;
    readonly EST_OUTPUT_TOKENS = 30_000;

    private costs = resource({
        params: () => this.llmManager.configs(),
        loader: async ({ params: configs }) => new Map(await Promise.all(configs.map(config => this.estimateCost(config))))
    });

    private async estimateCost(config: LLMConfig): Promise<[string, number]> {
        const getRates = await this.llmManager.getPricing(config);
        return [config.id, this.getAgentCostEstimate(getRates())];
    }

    /**
     * Calculates the estimated cost for a single agent based on pricing rates.
     */
    private getAgentCostEstimate(rates: LLMPricingRates): number {
        const inputCost = (this.EST_INPUT_TOKENS / 1_000_000) * rates.input;
        const cachedCost = (this.EST_CACHED_TOKENS / 1_000_000) * (rates.cached || 0);
        const outputCost = (this.EST_OUTPUT_TOKENS / 1_000_000) * rates.output;

        return inputCost + cachedCost + outputCost;
    }

    /** The estimated cost of one agent that plays with the profile; undefined while the prices are being read. */
    getCostEstimate(configId: string): number | undefined {
        return this.costs.hasValue() ? this.costs.value().get(configId) : undefined;
    }
}
