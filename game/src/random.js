// A tiny seeded generator so screenshot scenes and crowd patterns repeat.
export function makeRandom(seed = 20261208) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function seededRange(random, low, high) {
  return low + random() * (high - low);
}

export function seededPick(random, items) {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}
