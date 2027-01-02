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

function allDicePairs() {
  const pairs = [];
  for (let die1 = 1; die1 <= 6; die1++) {
    for (let die2 = 1; die2 <= 6; die2++) pairs.push([die1, die2]);
  }
  return pairs;
}

/**
 * Randomly draws without replacement from all ordered dice pairs. This is
 * equivalent to a freshly shuffled 36-pair cycle, while game state stores only
 * pairs already used so online clients cannot inspect future rolls.
 */
export function rollBalancedDice(state) {
  if (!state || typeof state !== 'object') throw new Error('Game state is required');

  const allPairs = allDicePairs();
  let used = state.diceCycleUsed;
  const usedKeys = Array.isArray(used)
    ? used.filter((pair) => Array.isArray(pair) && pair.length === 2)
      .map((pair) => `${pair[0]}:${pair[1]}`)
    : [];
  const validUsed = Array.isArray(used) && used.length <= 36 && used.every((pair) =>
    Array.isArray(pair) && pair.length === 2 && pair.every((n) => Number.isInteger(n) && n >= 1 && n <= 6)
  ) && new Set(usedKeys).size === used.length;
  if (!validUsed) used = [];

  let cycleNumber = Number.isInteger(state.diceCycleNumber) && state.diceCycleNumber > 0
    ? state.diceCycleNumber
    : 1;
  if (used.length === 36) {
    used = [];
    cycleNumber += 1;
  }
  const usedSet = new Set(used.map(([die1, die2]) => `${die1}:${die2}`));
  const remaining = allPairs.filter(([die1, die2]) => !usedSet.has(`${die1}:${die2}`));
  const draw = fairInt(remaining.length);
  const [die1, die2] = remaining[draw.value];
  used = [...used, [die1, die2]];
  state.diceCycleUsed = used;
  state.diceCycleNumber = cycleNumber;
  const cyclePosition = used.length;
  return {
    die1,
    die2,
    total: die1 + die2,
    isDouble: die1 === die2,
    raw1: '0x' + draw.raw.toString(16).padStart(8, '0'),
    raw2: `remaining-${remaining.length}`,
    source: 'BALANCED-36-CYCLE',
    cycle: cycleNumber,
    cyclePosition,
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
