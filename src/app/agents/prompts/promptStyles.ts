import { LLMConfig } from '@hcs/llm-core';
import { Role, ROLE_META } from '../../models/role';

/** The texts and the answer fields that differ between models that write out their reasoning and models that explain their decision. */
export interface PromptStyle {
    id: 'reasoning' | 'explanation';
    /** Name and meaning of the fields before the action in every answer. */
    answerFields: Record<string, string>;
    /** The answer field that the game stores as `reasoning`. */
    reasoningField: string;
    playInstruction: string;
    /** The generated text fields, as the output rules list them. */
    textFields: string;
    answerFieldRules: string;
    closingOutputRules: string;
    speakFieldRules: (role: Role) => string[];
    /** Names the place that teamMemberIds has to match. */
    proposedPlayers: string;
    assassinationComparison: (candidates: string[]) => string[];
    keyDeductions: string;
}

const REASONING_STYLE: PromptStyle = {
    id: 'reasoning',
    answerFields: {
        self_check: 'Your persona re-check.',
        reasoning: 'Internal chain-of-thought analysis for the current action.',
        situation_assessment: `Subjective analysis of other players' behaviors and alignments. (⚠️ STRICTLY PROHIBITED to record game rules, faction counts, or scores here).`,
        action_strategy: 'Your planned approach for the next few turns based on your assessment.'
    },
    reasoningField: 'reasoning',
    playInstruction: 'Reason, discuss, and decide like a real human.',
    textFields: 'speech, reasoning, situation_assessment, action_strategy, notes, self_check, reflection',
    answerFieldRules: `- ⚠️ INTERNAL THOUGHTS:
  - "reasoning": Your immediate chain-of-thought for the current action.
  - "situation_assessment": A summary of suspicious behaviors and player alignments from your perspective. (⚠️ Strictly prohibited to record game rules, faction counts, or scores here. Only record your subjective analysis of 'other players')
  - "action_strategy": Your planned approach for the next few turns based on your assessment.`,
    closingOutputRules: `
- ⚠️ THINKING EFFICIENCY: When reasoning internally in <think></think>, do NOT restate, summarize, or recite the game rules, role descriptions, faction strategies, or behavioral constraints. You already know them. Jump straight into analyzing the CURRENT game state — focus on player behaviors, voting patterns, mission outcomes, and your decision. Restating rules wastes time and adds no value.`,
    speakFieldRules: role => [
        `[INTERNAL THOUGHT PROCESS - STRICTLY PRIVATE]`,
        `The 'self_check','reasoning','situation_assessment' and 'action_strategy' fields are your PRIVATE, HONEST internal thoughts. NO ONE ELSE will see them.`,
        `⚠️ CRITICAL: DO NOT roleplay or fake your alignment in these fields! You MUST think from your TRUE perspective as a ${ROLE_META[role].team} player (Role: ${role}).`,
        `Use 'reasoning' to honestly evaluate the game state and your actual strategy before generating your 'speech'.`,
        `If anyone is targeting YOU, prepare your defense.`
    ],
    proposedPlayers: 'the players you decided to pick in your reasoning!',
    assassinationComparison: candidates => [
        `Analyze EACH candidate below and explain the likelihood of them being Merlin:`,
        ...candidates.map(candidate => `- **${candidate}**: evaluate their game-long behavior and recent discussion.`)
    ],
    keyDeductions: 'What deductions can you make?'
};

const EXPLANATION_FIELDS = {
    self_check: 'Persona note: the character you play, with your name, your side and the face you show the table.',
    explanation: 'Short explanation of this answer: what you decided to do, say or write down, and which events of the game (votes, missions, statements), if any, support it.',
    situation_assessment: 'Assessment of the other players: what each did or said that stands out, and which side they are probably on. (⚠️ STRICTLY PROHIBITED to record game rules, faction counts, or scores here)',
    action_strategy: 'Your plan for the next few turns: what you want to achieve and how, including your defence against suspicion.'
};

/** Asks for game content only: Claude refuses a request for its reasoning, and GPT-6.2 answers it with a note that it does not share any. */
const EXPLANATION_STYLE: PromptStyle = {
    id: 'explanation',
    answerFields: EXPLANATION_FIELDS,
    reasoningField: 'explanation',
    playInstruction: 'Discuss and decide like a real human.',
    textFields: `speech, notes, reflection, ${Object.keys(EXPLANATION_FIELDS).join(', ')}`,
    answerFieldRules: `- Every answer starts with these fields. The other players NEVER see them:
${Object.entries(EXPLANATION_FIELDS).map(([name, meaning]) => `  - "${name}": ${meaning}`).join('\n')}`,
    closingOutputRules: '',
    speakFieldRules: role => [
        `[FIELDS THE OTHER PLAYERS NEVER SEE]`,
        `The other players will NEVER see ${Object.keys(EXPLANATION_FIELDS).map(name => `'${name}'`).join(', ')}.`,
        `⚠️ CRITICAL: DO NOT fake your alignment in these fields: write them from your TRUE perspective as a ${ROLE_META[role].team} player (Role: ${role}).`,
        `When you speak, the 'explanation' also says what your 'speech' is meant to achieve and how it serves your actual strategy.`
    ],
    proposedPlayers: `the players you name in your 'explanation'!`,
    assassinationComparison: () => [
        `Compare the game-long behavior and recent discussion of EVERY candidate before you choose.`
    ],
    keyDeductions: 'What the events of the game prove or suggest about the players, each point with its evidence.'
};

export const PROMPT_STYLES: Record<PromptStyle['id'], PromptStyle> = {
    reasoning: REASONING_STYLE,
    explanation: EXPLANATION_STYLE
};

const EXPLAINING_PROVIDERS = ['claude', 'openai-responses'];
/** Names the same models behind a proxy such as OpenRouter, whose ids can begin with the vendor ("openai/gpt-6.2-sol"). */
const EXPLAINING_MODELS = /claude|(^|\/)gpt-[56]/i;

export function promptStyleFor(config: LLMConfig): PromptStyle {
    const explains = EXPLAINING_PROVIDERS.includes(config.provider) || EXPLAINING_MODELS.test(config.settings.modelId ?? '');
    return PROMPT_STYLES[explains ? 'explanation' : 'reasoning'];
}
