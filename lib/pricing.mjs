// Official standard API prices (USD per 1M tokens).
// Ordered from most specific prefix to more general prefix.
const MODEL_PRICING = Object.freeze([
  // Gemini 4 family
  { prefix: 'gemini-4-carbon', input: 4, cache: 0.2, output: 20, contextWindow: 1_000_000 },
  { prefix: 'gemini-4-argon', input: 4, cache: 0.2, output: 20, contextWindow: 1_000_000 },
  { prefix: 'gemini-4-neon', input: 3, cache: 0.15, output: 15, contextWindow: 1_000_000 },
  { prefix: 'gemini-4-hydrogen', input: 1.5, cache: 0.075, output: 7.5, contextWindow: 1_000_000 },
  { prefix: 'gemini-4-helix', input: 0.3, cache: 0.015, output: 2.5, contextWindow: 1_000_000 },
  // Gemini 3.x / 2.5 family
  { prefix: 'gemini-3.8-flash-low', input: 0.3, cache: 0.03, output: 2.5, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.8-flash', input: 0.75, cache: 0.075, output: 3.75, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.7-flash-low', input: 0.3, cache: 0.03, output: 2.5, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.7-flash', input: 0.75, cache: 0.075, output: 3.75, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.6-flash-low', input: 0.3, cache: 0.03, output: 2.5, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.6-flash', input: 0.75, cache: 0.075, output: 3.75, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.5-flash-extra-low', input: 0.3, cache: 0.03, output: 2.5, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.5-flash-lite', input: 0.3, cache: 0.03, output: 2.5, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.5-flash', input: 1.5, cache: 0.15, output: 9, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.1-pro', input: 2, cache: 0.2, output: 12, contextWindow: 1_000_000 },
  { prefix: 'gemini-3.1-flash-lite', input: 0.25, cache: 0.025, output: 1.5, contextWindow: 1_000_000 },
  { prefix: 'gemini-3-flash', input: 0.5, cache: 0.05, output: 3, contextWindow: 1_000_000 },
  { prefix: 'gemini-2.5-pro', input: 1.25, cache: 0.125, output: 10, contextWindow: 1_000_000 },
  { prefix: 'gemini-2.5-flash-lite', input: 0.1, cache: 0.01, output: 0.4, contextWindow: 1_000_000 },
  { prefix: 'gemini-2.5-flash', input: 0.3, cache: 0.03, output: 2.5, contextWindow: 1_000_000 },
  // Claude family
  { prefix: 'claude-fable-5-2', input: 8, cache: 0.2, output: 40, contextWindow: 200_000 },
  { prefix: 'claude-fable-5-1', input: 10, cache: 0.25, output: 50, contextWindow: 200_000 },
  { prefix: 'claude-fable-5', input: 10, cache: 1, output: 50, contextWindow: 200_000 },
  { prefix: 'claude-opus-5-5', input: 4, cache: 0.2, output: 20, contextWindow: 200_000 },
  { prefix: 'claude-opus-5', input: 5, cache: 0.5, output: 25, contextWindow: 200_000 },
  { prefix: 'claude-opus-4', input: 5, cache: 0.5, output: 25, contextWindow: 200_000 },
  { prefix: 'claude-sonnet-4', input: 3, cache: 0.3, output: 15, contextWindow: 200_000 },
  { prefix: 'claude-haiku-4', input: 1, cache: 0.1, output: 5, contextWindow: 200_000 },
  { prefix: 'claude-3-7-sonnet', input: 3, cache: 0.3, output: 15, contextWindow: 200_000 },
  { prefix: 'claude-3-5-sonnet', input: 3, cache: 0.3, output: 15, contextWindow: 200_000 },
  // OpenAI / GPT family
  { prefix: 'gpt-5', input: 2.5, cache: 0.25, output: 10, contextWindow: 400_000 },
  { prefix: 'gpt-4.1', input: 2, cache: 0.5, output: 8, contextWindow: 1_000_000 },
  { prefix: 'gpt-4o-mini', input: 0.15, cache: 0.075, output: 0.6, contextWindow: 128_000 },
  { prefix: 'gpt-4o', input: 2.5, cache: 1.25, output: 10, contextWindow: 128_000 },
  { prefix: 'o3', input: 2, cache: 0.5, output: 8, contextWindow: 200_000 },
  { prefix: 'o4-mini', input: 1.1, cache: 0.275, output: 4.4, contextWindow: 200_000 }
]);

const FALLBACK_PRICE = Object.freeze({
  prefix: 'default',
  input: 2,
  cache: 0.15,
  output: 10,
  contextWindow: 1_000_000
});

export function normalizeModelKey(rawModel = '') {
  return String(rawModel || '')
    .trim()
    .toLowerCase()
    .replace(/^models\//, '')
    .replace(/_/g, '-');
}

export function getModelSpec(rawModel = '') {
  const key = normalizeModelKey(rawModel);
  if (!key) return FALLBACK_PRICE;
  for (const item of MODEL_PRICING) {
    if (key === item.prefix || key.startsWith(`${item.prefix}-`) || key.startsWith(`${item.prefix}:`) || key.includes(item.prefix)) {
      return item;
    }
  }
  if (key.includes('claude')) {
    return { prefix: 'claude-fallback', input: 3, cache: 0.3, output: 15, contextWindow: 200_000 };
  }
  if (key.includes('flash') || key.includes('lite')) {
    return { prefix: 'flash-fallback', input: 0.5, cache: 0.05, output: 3, contextWindow: 1_000_000 };
  }
  return FALLBACK_PRICE;
}

/**
 * In Antigravity transcript.jsonl, `input_tokens` is uncached input and
 * `cache_read_tokens` is cached input read.
 */
export function estimateStepCostUsd({ model = '', inputTokens = 0, cacheReadTokens = 0, outputTokens = 0 } = {}) {
  const spec = getModelSpec(model);
  const uncached = Math.max(0, Number(inputTokens) || 0);
  const cached = Math.max(0, Number(cacheReadTokens) || 0);
  const output = Math.max(0, Number(outputTokens) || 0);
  return (uncached * spec.input + cached * spec.cache + output * spec.output) / 1_000_000;
}

export function formatMoney(usdAmount, { currency = 'CNY', cnyRate = 7.25 } = {}) {
  const usd = Math.max(0, Number(usdAmount) || 0);
  const isCny = currency === 'CNY';
  const val = isCny ? usd * (Number(cnyRate) || 7.25) : usd;
  const symbol = isCny ? '¥' : '$';
  if (val === 0) return `${symbol}0.00`;
  if (val < 0.01) return `${symbol}${val.toFixed(4)}`;
  if (val < 100) return `${symbol}${val.toFixed(2)}`;
  return `${symbol}${val.toFixed(1)}`;
}
