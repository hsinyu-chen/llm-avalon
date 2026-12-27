import { ANSWER_FIELD_NAMES, ANSWER_FIELDS } from './schemas';

export function getOutputFormatPrompt(langName: string): string {
  return `## Output Rules
- Always respond in the exact JSON format specified in each prompt.
- No extra text before or after the JSON.
- ALL generated text fields (including speech, notes, reflection, ${ANSWER_FIELD_NAMES.join(', ')}) MUST be written in ${langName}.
- Every answer starts with these fields. The other players NEVER see them:
${Object.entries(ANSWER_FIELDS).map(([name, meaning]) => `  - "${name}": ${meaning}`).join('\n')}
- ⚠️ NEVER copy-paste your Game Note into Public Chat. Your Note contains SECRET INTEL that will get you killed if exposed. Translate your knowledge into "guesses" suitable for a normal player.`;
}
