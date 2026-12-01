"use strict";
// Optional synchronous evidence stream; no history or validation logic.
const listeners = new Set();
function subscribe(listener) {
  if (typeof listener !== "function") throw new TypeError("Expected observation listener");
  const entry = { listener }; listeners.add(entry);
  return () => listeners.delete(entry);
}
function emit(type, data) {
  if (!listeners.size) return;
  try {
    const event = structuredClone({ type, atMs: Date.now(), data });
    for (const entry of [...listeners]) {
      if (!listeners.has(entry)) continue;
      try {
        const result = entry.listener(structuredClone(event));
        if (result && typeof result.then === "function") Promise.resolve(result).catch(() => {});
      } catch (_) { /* subscriber failures cannot escape */ }
    }
  } catch (_) { /* optional evidence must not interrupt gameplay */ }
}
module.exports = Object.freeze({ subscribe, emit, active: () => listeners.size > 0 });
