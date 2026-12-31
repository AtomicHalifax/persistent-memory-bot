import "server-only";

export type FoundMessage = {
  id: string;
  /** The words it matched, and how rare each is in the chat. */
  words: { word: string; weight: number }[];
  /** It and the messages around it, in order. */
  window: string[];
};

const reach = 2;
const fade = 0.5;
const saturation = 1.2;

/**
 * Picks the best moments of a chat. A message scores for its own words and, fading with distance, for the words of its
 * neighbours: a question and its answer rarely share words. Each moment is a message with the ones beside it.
 */
export const rankMoments = (found: FoundMessage[], limit: number) => {
  const next = new Map<string, string>();
  const previous = new Map<string, string>();
  const weights = new Map<string, number>();
  const matched = new Map<string, Set<string>>();
  const recency = new Map<string, number>();
  for (const { id, words, window } of found) {
    matched.set(id, new Set(words.map(({ word }) => word)));
    for (const { word, weight } of words) weights.set(word, weight);
    window.forEach((message, index) => {
      if (!recency.has(message)) recency.set(message, recency.size);
      const after = window[index + 1];
      if (after === undefined) return;
      next.set(message, after);
      previous.set(after, message);
    });
  }

  const nearby = (id: string) => {
    const walk = (links: Map<string, string>) =>
      Array.from({ length: reach }).reduce<string[]>((path) => {
        const step = links.get(path.at(-1) ?? id);
        return step === undefined ? path : [...path, step];
      }, []);
    return [
      { id, share: 1 },
      ...[walk(previous), walk(next)].flatMap((path) =>
        path.map((step, index) => ({ id: step, share: fade ** (index + 1) })),
      ),
    ];
  };

  const score = (id: string) => {
    const around = nearby(id);
    return [...weights].reduce((total, [word, weight]) => {
      const amount = around.reduce(
        (sum, near) =>
          matched.get(near.id)?.has(word) === true ? sum + near.share : sum,
        0,
      );
      return (
        total + (weight * amount * (saturation + 1)) / (amount + saturation)
      );
    }, 0);
  };

  const ranked = [...recency.keys()]
    .map((id) => ({ id, score: score(id), order: recency.get(id) ?? 0 }))
    .sort((a, b) => b.score - a.score || a.order - b.order);
  const shown = new Set<string>();
  const moments: string[][] = [];
  for (const { id } of ranked) {
    if (moments.length === limit) break;
    if (shown.has(id)) continue;
    const moment = [previous.get(id), id, next.get(id)].flatMap((message) =>
      message === undefined || shown.has(message) ? [] : [message],
    );
    for (const message of moment) shown.add(message);
    moments.push(moment);
  }
  return moments;
};
