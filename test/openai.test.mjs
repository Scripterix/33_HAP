import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GenerationResponseError, generate } from '../src/openai.mjs';

const configKeys = ['OPENAI_API_KEY', 'OPENAI_MODEL', 'MAX_OUTPUT_TOKENS', 'REASONING_EFFORT'];

test('.env.example uses the Luna defaults and only a placeholder key', async () => {
  const example = await readFile(new URL('../.env.example', import.meta.url), 'utf8');
  assert.match(example, /^OPENAI_API_KEY=sk-your-key-here$/m);
  assert.match(example, /^OPENAI_MODEL=gpt-6-luna$/m);
  assert.match(example, /^MAX_OUTPUT_TOKENS=7000$/m);
  assert.match(example, /^REASONING_EFFORT=low$/m);
});

async function withEnv(values, callback) {
  const previous = Object.fromEntries(configKeys.map(key => [key, process.env[key]]));
  for (const key of configKeys) {
    if (values[key] === undefined) delete process.env[key];
    else process.env[key] = values[key];
  }
  try { return await callback(); }
  finally {
    for (const key of configKeys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

const completedPayload = overrides => ({
  model: 'gpt-6-luna-2026-10-01',
  status: 'completed',
  reasoning: { effort: 'low' },
  output: [{ type: 'message', content: [{ type: 'output_text', text: 'Interpretacja gotowa.' }] }],
  usage: {
    input_tokens: 1000,
    input_tokens_details: { cached_tokens: 100, cache_write_tokens: 50 },
    output_tokens: 500,
    output_tokens_details: { reasoning_tokens: 200 },
    total_tokens: 1500
  },
  ...overrides
});

test('wysyła model Luna, limit i reasoning effort oraz zwraca metryki odpowiedzi', async () => {
  await withEnv({ OPENAI_API_KEY: 'test-key' }, async () => {
    let requestBody;
    let clock = 100;
    const result = await generate('instructions', 'input', {
      now: () => (clock += 12),
      fetchImpl: async (url, options) => {
        assert.equal(url, 'https://api.openai.com/v1/responses');
        assert.equal(options.method, 'POST');
        requestBody = JSON.parse(options.body);
        return new Response(JSON.stringify(completedPayload()), { status: 200 });
      }
    });

    assert.deepEqual(requestBody, {
      model: 'gpt-6-luna',
      instructions: 'instructions',
      input: 'input',
      max_output_tokens: 7000,
      reasoning: { effort: 'low' }
    });
    assert.equal(result.text, 'Interpretacja gotowa.');
    assert.equal(result.requestedModel, 'gpt-6-luna');
    assert.equal(result.model, 'gpt-6-luna-2026-10-01');
    assert.equal(result.reasoningEffort, 'low');
    assert.equal(result.status, 'completed');
    assert.equal(result.durationMs, 12);
    assert.equal(result.usage.output_tokens_details.reasoning_tokens, 200);
  });
});

test('odrzuca effort poza zakresem Luna bez wywołania API', async () => {
  await withEnv({ OPENAI_API_KEY: 'test-key', REASONING_EFFORT: 'minimal' }, async () => {
    let called = false;
    await assert.rejects(() => generate('instructions', 'input', {
      fetchImpl: async () => { called = true; }
    }), /Nieobsługiwany REASONING_EFFORT/);
    assert.equal(called, false);
  });
});

test('odrzuca nieprawidłowy limit tokenów przed wywołaniem API', async () => {
  await withEnv({ OPENAI_API_KEY: 'test-key', MAX_OUTPUT_TOKENS: '128001' }, async () => {
    let called = false;
    await assert.rejects(() => generate('instructions', 'input', {
      fetchImpl: async () => { called = true; }
    }), /nie może przekraczać 128000/);
    assert.equal(called, false);
  });
});

test('nie traktuje niekompletnej odpowiedzi jako gotowej treści', async () => {
  await withEnv({ OPENAI_API_KEY: 'test-key' }, async () => {
    let clock = 0;
    await assert.rejects(() => generate('instructions', 'input', {
      now: () => (clock += 8),
      fetchImpl: async () => new Response(JSON.stringify(completedPayload({
        status: 'incomplete',
        incomplete_details: { reason: 'max_output_tokens' },
        output: [{ type: 'message', content: [{ type: 'output_text', text: 'Częściowy tekst' }] }]
      })), { status: 200 })
    }), error => {
      assert.ok(error instanceof GenerationResponseError);
      assert.match(error.message, /niekompletne.*max_output_tokens/i);
      assert.equal(error.metadata.status, 'incomplete');
      assert.equal(error.metadata.durationMs, 8);
      assert.equal(error.metadata.usage.output_tokens_details.reasoning_tokens, 200);
      return true;
    });
  });
});

test('odrzuca odpowiedź z błędnym statusem zamiast ją zapisać', async () => {
  await withEnv({ OPENAI_API_KEY: 'test-key' }, async () => {
    await assert.rejects(() => generate('instructions', 'input', {
      fetchImpl: async () => new Response(JSON.stringify(completedPayload({ status: 'failed' })), { status: 200 })
    }), error => error instanceof GenerationResponseError && /statusem failed/.test(error.message));
  });
});
