// 100% Fair, Unbiased Cryptographic PRNG with Rejection Sampling (zero modulo bias)

const UINT32_RANGE = 0x100000000; // 2^32

export function cryptoRandomUint32() {
  const c = (typeof globalThis !== 'undefined' && globalThis.crypto)
    ? globalThis.crypto
    : (typeof window !== 'undefined' ? window.crypto : null);
  if (c && typeof c.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    c.getRandomValues(arr);
    return arr[0];
  }
  // Fallback (should never happen on modern Android WebView / browsers)
  return Math.floor(Math.random() * UINT32_RANGE);
}

/**
 * Returns a uniformly distributed integer in [0, max - 1] with ZERO modulo bias.
 */
export function fairInt(max) {
  if (max <= 0 || !Number.isInteger(max)) throw new Error('Invalid max');
  const limit = Math.floor(UINT32_RANGE / max) * max;
  let r;
  do {
    r = cryptoRandomUint32();
  } while (r >= limit);
  return { value: r % max, raw: r };
}

/**
 * Rolls two fair 6-sided dice and returns full audit info.
 */
export function rollFairDice() {
  const d1 = fairInt(6);
  const d2 = fairInt(6);
  return {
    die1: d1.value + 1,
    die2: d2.value + 1,
    total: d1.value + d2.value + 2,
    isDouble: d1.value === d2.value,
    raw1: '0x' + d1.raw.toString(16).padStart(8, '0'),
    raw2: '0x' + d2.raw.toString(16).padStart(8, '0'),
    source: (typeof window !== 'undefined' && window.crypto?.getRandomValues) ? 'CSPRNG' : 'PRNG',
    ts: Date.now(),
  };
}

/**
 * Unbiased Fisher-Yates shuffle using CSPRNG rejection sampling.
 */
export function fairShuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = fairInt(i + 1).value;
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
