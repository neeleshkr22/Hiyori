import lexicon from "./lexicon.cjs";

// Single-word sentiment weights, with adjustments for everyday journal language.
const weights = new Map(
  Object.entries({
    ...lexicon,
    like: 0,
    pretty: 0,
    kind: 0,
    feeling: 0,
    fine: 1,
    okay: 0,
    fun: 2,
    rough: -2,
    productive: 2,
    unproductive: -2,
    accomplished: 2,
    fulfilled: 3,
    stressful: -2,
    overwhelmed: -2,
    drained: -2,
    burntout: -3,
    exhausted: -2,
    peaceful: 2,
    refreshed: 2,
    incredible: 4,
    terrible: -4,
    awful: -4,
    achha: 3,
    accha: 3,
    acha: 3,
    badhiya: 3,
    badiya: 3,
    mast: 3,
    khush: 3,
    maza: 2,
    sukoon: 2,
    bekar: -3,
    bakwas: -3,
    bura: -2,
    udaas: -2,
    dukhi: -2,
    kharab: -3,
    "😭": -3,
    "😔": -2,
    "🥰": 3,
    "😩": -2,
  }),
);
const negations = new Set([
  "no",
  "never",
  "not",
  "hardly",
  "without",
  "cannot",
  "nahi",
  "nhi",
]);
const intensifiers = new Set([
  "so",
  "very",
  "really",
  "extremely",
  "super",
  "bahut",
  "bohot",
]);
const contrast = new Set(["but", "however", "yet", "lekin"]);

/** Estimate a score from the current draft. Nothing is sent to a scoring service. */
export function suggestRating(notes: string): number | null {
  const words = notes
    .normalize("NFKC")
    .toLowerCase()
    .replaceAll("’", "'")
    .replace(/([a-z])\1{2,}/g, "$1$1")
    .replace(/\b(not only|hard work|nothing special)\b/g, "ordinary")
    .replace(
      /\b(didn't get anything done|got nothing done|wasted (the |my )?whole day)\b/g,
      "unproductive",
    )
    .match(
      /[\p{L}\p{N}][\p{L}\p{M}\p{N}']*|\p{Extended_Pictographic}|[.!?,;:\n]/gu,
    );
  if (
    !words?.some((word) => /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(word))
  )
    return null;

  let sum = 0,
    count = 0,
    negateUntil = -1,
    boostUntil = -1;
  const seen = new Set<string>();
  for (const [i, word] of words.entries()) {
    if (contrast.has(word) || /^[.!?,;:\n]$/.test(word)) {
      // Give the second part of "rough morning, but a great evening" more weight.
      if (contrast.has(word)) sum *= 0.5;
      negateUntil = boostUntil = -1;
      continue;
    }
    if (negations.has(word) || word.endsWith("n't")) {
      negateUntil = i + 3;
      continue;
    }
    if (intensifiers.has(word)) {
      boostUntil = i + 2;
      continue;
    }
    const weight = weights.get(word);
    if (!weight) continue;
    const negated = i <= negateUntil;
    const key = negated ? "!" + word : word;
    if (!seen.has(key)) {
      seen.add(key);
      sum += weight * (negated ? -0.7 : 1) * (i <= boostUntil ? 1.35 : 1);
      count++;
    }
    negateUntil = boostUntil = -1;
  }
  // Repeated words don't pile up, and longer entries get diminishing returns.
  return Math.max(1, Math.min(10, Math.round(5 + sum / Math.sqrt(count || 1))));
}
