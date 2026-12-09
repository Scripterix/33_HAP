const REASONING_EFFORTS = new Set(['none', 'low', 'medium', 'high', 'xhigh', 'max']);
const MAX_GPT6_LUNA_OUTPUT_TOKENS = 128_000;

export class GenerationResponseError extends Error {
  constructor(message, metadata) {
    super(message);
    this.name = 'GenerationResponseError';
    this.metadata = metadata;
  }
}

function readRequestConfig() {
  const model = process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna';
  const maxOutputTokens = Number(process.env.MAX_OUTPUT_TOKENS || 7000);
  const reasoningEffort = process.env.REASONING_EFFORT?.trim() || 'low';

  if (!Number.isInteger(maxOutputTokens) || maxOutputTokens < 1) {
    throw new Error('MAX_OUTPUT_TOKENS musi być dodatnią liczbą całkowitą.');
  }
  if (model.startsWith('gpt-6-luna') && maxOutputTokens > MAX_GPT6_LUNA_OUTPUT_TOKENS) {
    throw new Error(`MAX_OUTPUT_TOKENS dla gpt-6-luna nie może przekraczać ${MAX_GPT6_LUNA_OUTPUT_TOKENS}.`);
  }
  if (!REASONING_EFFORTS.has(reasoningEffort)) {
    throw new Error(`Nieobsługiwany REASONING_EFFORT dla gpt-6-luna: ${reasoningEffort}.`);
  }
  return { model, maxOutputTokens, reasoningEffort };
}

export async function generate(instructions, input, { fetchImpl = globalThis.fetch, now = () => performance.now() } = {}) {
  const key = process.env.OPENAI_API_KEY;
  if (!key || key === 'sk-your-key-here') throw new Error('Ustaw OPENAI_API_KEY w .env');

  const { model, maxOutputTokens, reasoningEffort } = readRequestConfig();
  const startedAt = now();
  const response = await fetchImpl('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      instructions,
      input,
      max_output_tokens: maxOutputTokens,
      reasoning: { effort: reasoningEffort }
    })
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(`OpenAI ${response.status}: ${JSON.stringify(payload.error || payload)}`);

  const status = payload.status || 'unknown';
  const metadata = {
    model: payload.model || model,
    requestedModel: model,
    reasoningEffort: payload.reasoning?.effort || reasoningEffort,
    usage: payload.usage || null,
    status,
    durationMs: Math.max(0, Math.round(now() - startedAt)),
    incompleteReason: payload.incomplete_details?.reason || null
  };

  if (status === 'incomplete') {
    const reason = metadata.incompleteReason ? ` (${metadata.incompleteReason})` : '';
    throw new GenerationResponseError(`Generowanie niekompletne${reason}; treść częściowa nie została zapisana.`, metadata);
  }
  if (status !== 'completed') {
    throw new GenerationResponseError(`Generowanie zakończyło się statusem ${status}.`, metadata);
  }

  const text = (payload.output || []).flatMap(item => item.content || [])
    .filter(part => part.type === 'output_text').map(part => part.text).join('\n').trim();
  if (!text) throw new GenerationResponseError('Model zakończył odpowiedź bez tekstu.', metadata);
  return { text, ...metadata };
}
