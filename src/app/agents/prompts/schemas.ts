
/**
 * Agent Response Schemas and Prompt Helpers
 *
 * This file centralizes the LLM response structures (JSON schemas) and
 * provides helper functions to generate the corresponding prompt instructions.
 * This ensures that the structured output requirements and the human-readable
 * instructions given to the LLM are always in sync.
 */

export type AgentActionName =
    | 'speak'
    | 'vote'
    | 'proposeTeam'
    | 'executeMission'
    | 'assassinate'
    | 'useExcalibur'
    | 'useLadyOfTheLake'
    | 'updateNote'
    | 'shareGameReflection';

/** The fields before the action in every answer. Claude refuses a request that asks it to write out its reasoning, so they ask for game content only. */
export const ANSWER_FIELDS = {
    self_check: 'Persona note: the character you play, with your name, your side and the face you show the table.',
    explanation: 'Short explanation of this answer: what you decided to do, say or write down, and which events of the game (votes, missions, statements), if any, support it.',
    situation_assessment: 'Assessment of the other players: what each did or said that stands out, and which side they are probably on. (⚠️ STRICTLY PROHIBITED to record game rules, faction counts, or scores here)',
    action_strategy: 'Your plan for the next few turns: what you want to achieve and how, including your defence against suspicion.'
};

export const ANSWER_FIELD_NAMES = Object.keys(ANSWER_FIELDS);

const BASE_PROPERTIES = (langName: string) => Object.fromEntries(Object.entries(ANSWER_FIELDS).map(([name, meaning]) => [
    name,
    { type: 'string', description: `${meaning} (in 2~5 sentences). MUST BE IN: ${langName}` }
]));

/**
 * Registry of action-specific schema parts.
 */
const ACTION_SCHEMAS: Record<AgentActionName, (langName: string) => any> = {
    speak: (langName) => ({
        type: 'object',
        properties: {
            ...BASE_PROPERTIES(langName),
            action: {
                type: 'object',
                properties: {
                    speech: {
                        type: 'string',
                        description: `Your public message to other players. MUST BE IN: ${langName}`
                    },
                    pass_hidden_signal: {
                        type: 'object',
                        properties: {
                            target: {
                                type: 'string',
                                description: 'The player ID (or name) you want to pass a secret signal to. Set to "none" if NO signal is sent.'
                            },
                            signal: {
                                type: 'string',
                                enum: ['wink', 'frown', 'none'],
                                description: 'The type of signal to send: "wink", "frown", or "none". Set to "none" if NO signal is sent.'
                            }
                        },
                        required: ['target', 'signal'],
                        description: 'Pass a secret signal to another player. Set target and signal to "none" if you do not want to send a signal.'
                    },
                    readyToVote: {
                        type: 'boolean',
                        description: 'Phase-dependent flag: In OPENING / MISSION_DEBRIEF — always set to false (not used). In DISCUSSION — set to true to conclude discussion and proceed to voting. In ASSASSINATION_DISCUSSION — set to true to yield your speaking turn (end your turn), NOT to trigger a vote.'
                    }
                },
                required: ['speech', 'readyToVote', 'pass_hidden_signal']
            }
        },
        required: [...ANSWER_FIELD_NAMES, 'action']
    }),

    vote: (langName) => ({
        type: 'object',
        properties: {
            ...BASE_PROPERTIES(langName),
            action: {
                type: 'object',
                properties: {
                    voteChoice: {
                        type: 'boolean',
                        description: 'Your vote on the officially proposed team. true: Approve, false: Reject.'
                    }
                },
                required: ['voteChoice']
            }
        },
        required: [...ANSWER_FIELD_NAMES, 'action']
    }),

    proposeTeam: (langName) => ({
        type: 'object',
        properties: {
            ...BASE_PROPERTIES(langName),
            action: {
                type: 'object',
                properties: {
                    teamMemberIds: {
                        type: 'array',
                        items: { type: 'string' },
                        description: 'List of player IDs to include in your proposed team.'
                    }
                },
                required: ['teamMemberIds']
            }
        },
        required: [...ANSWER_FIELD_NAMES, 'action']
    }),

    executeMission: (langName) => ({
        type: 'object',
        properties: {
            ...BASE_PROPERTIES(langName),
            action: {
                type: 'object',
                properties: {
                    playedMissionResult: {
                        type: 'boolean',
                        description: 'Your contribution to the mission. true: Success, false: Fail (Evil only).'
                    }
                },
                required: ['playedMissionResult']
            }
        },
        required: [...ANSWER_FIELD_NAMES, 'action']
    }),

    assassinate: (langName) => ({
        type: 'object',
        properties: {
            ...BASE_PROPERTIES(langName),
            action: {
                type: 'object',
                properties: {
                    targetId: {
                        type: 'string',
                        description: 'The player ID of the suspected Merlin targeted for assassination.'
                    }
                },
                required: ['targetId']
            }
        },
        required: [...ANSWER_FIELD_NAMES, 'action']
    }),

    useExcalibur: (langName) => ({
        type: 'object',
        description: 'Excalibur usage decision',
        properties: {
            ...BASE_PROPERTIES(langName),
            targetId: {
                type: 'string',
                nullable: true,
                description: 'The player ID whose mission card to flip, or null to skip using Excalibur.'
            }
        },
        required: [...ANSWER_FIELD_NAMES, 'targetId']
    }),

    useLadyOfTheLake: (langName) => ({
        type: 'object',
        description: 'Lady of the Lake inspection target',
        properties: {
            ...BASE_PROPERTIES(langName),
            targetId: {
                type: 'string',
                description: 'The player ID of the player you want to inspect for alignment.'
            }
        },
        required: [...ANSWER_FIELD_NAMES, 'targetId']
    }),

    updateNote: (langName) => ({
        type: 'object',
        description: 'Updated game note',
        properties: {
            ...BASE_PROPERTIES(langName),
            newNote: {
                type: 'string',
                description: `Your complete updated game note. This will REPLACE your old note. MUST BE IN: ${langName}`
            }
        },
        required: [...ANSWER_FIELD_NAMES, 'newNote']
    }),

    shareGameReflection: (langName) => ({
        type: 'object',
        description: 'Post-game reflection',
        properties: {
            ...BASE_PROPERTIES(langName),
            reflection: {
                type: 'string',
                description: `Your public reflection on the game. MUST BE IN: ${langName}`
            }
        },
        required: [...ANSWER_FIELD_NAMES, 'reflection']
    })
};

/**
 * Get the full JSON schema for a specific action.
 */
export function getAgentResponseSchema(actionName: AgentActionName, langName: string): any {
    return ACTION_SCHEMAS[actionName](langName);
}

/**
 * Generate a prompt string that describes the expected JSON structure.
 * This can be appended to the prompt to guide the LLM.
 */
export function getResponseFormatPrompt(actionName: AgentActionName, langName: string): string {
    const schema = ACTION_SCHEMAS[actionName](langName);
    const properties = schema.properties;

    const fieldDescriptions: string[] = [];
    const example: any = {};

    const processProperties = (props: any, targetExample: any, indent: string = '') => {
        for (const [key, prop] of Object.entries(props)) {
            const p = prop as any;
            if (p.type === 'object' && p.properties) {
                fieldDescriptions.push(`${indent}- **${key}** (object): ${p.description || ''}`);
                targetExample[key] = {};
                processProperties(p.properties, targetExample[key], indent + '  ');
            } else {
                fieldDescriptions.push(`${indent}- **${key}** (${p.type}${p.nullable ? ' | null' : ''}): ${p.description || ''}`);
                targetExample[key] = getExampleValue(key, p.type, p.description || '', p.enum);
            }
        }
    };

    processProperties(properties, example);

    return [
        `### Output Format`,
        `You MUST respond in strict JSON format. No extra text before or after the JSON.`,
        `All generated text fields MUST be in ${langName}.`,
        ``,
        `#### Field Descriptions:`,
        ...fieldDescriptions,
        ``,
        `#### Example Response Structure:`,
        ``,
        JSON.stringify(example, null, 2),
        ``
    ].join('\n');
}

function getExampleValue(key: string, type: string, description: string, enumOptions?: string[]): any {
    if (enumOptions && enumOptions.length > 0) {
        return enumOptions.join(' / ');
    }
    if (type === 'boolean') return "true / false";
    if (type === 'array') return ["id1", "id2", "..."];
    if (key === 'target') return "player_id / none";
    if (key === 'signal') return "wink / frown / none";
    if (key === 'targetId') return "player_id";
    if (key === 'newNote') return "Summarize and merge new info into old note...";
    if (description.includes('Player ID')) return "player_id";
    return "...";
}
