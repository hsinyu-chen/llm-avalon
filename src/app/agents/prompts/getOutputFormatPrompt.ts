import { PromptStyle } from './promptStyles';

export function getOutputFormatPrompt(langName: string, style: PromptStyle): string {
  return `## Output Rules
- Always respond in the exact JSON format specified in each prompt.
- No extra text before or after the JSON.
- ALL generated text fields (including ${style.textFields}) MUST be written in ${langName}.
${style.answerFieldRules}
- ⚠️ NEVER copy-paste your Game Note into Public Chat. Your Note contains SECRET INTEL that will get you killed if exposed. Translate your knowledge into "guesses" suitable for a normal player.${style.closingOutputRules}`;
}
