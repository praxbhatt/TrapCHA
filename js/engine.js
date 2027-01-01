// The adaptive engine. Plain rules, no AI, no DOM, no clock.
// Signal in, decision (or null) out. Every decision keeps its signal and reason.

import { SIGNALS } from './config.js?v=a22e595e33';

const KNOWN_SIGNALS = new Set(Object.values(SIGNALS));

function checkRules(rules) {
  if (!Array.isArray(rules)) throw new TypeError('rules must be an array');
  const ids = new Set();
  for (const r of rules) {
    if (!r || typeof r.id !== 'string' || !r.id) throw new Error('rule needs an id');
    if (ids.has(r.id)) throw new Error(`duplicate rule id: ${r.id}`);
    ids.add(r.id);
    if (!KNOWN_SIGNALS.has(r.signal)) throw new Error(`rule ${r.id}: unknown signal`);
    if (!Number.isInteger(r.nth) || r.nth < 1) throw new Error(`rule ${r.id}: nth must be 1 or more`);
    if (typeof r.trick !== 'string' || !r.trick) throw new Error(`rule ${r.id}: needs a trick`);
    if (typeof r.reason !== 'string' || !r.reason) throw new Error(`rule ${r.id}: needs a reason`);
  }
}

export function createEngine(rules) {
  checkRules(rules);
  const seen = new Map(); // signal -> how many times
  const used = new Set(); // tricks already played this round
  const decisions = [];

  return {
    /**
     * Returns a frozen decision, or null when no rule applies.
     * canUse(trick) lets the round rule out a trick that makes no sense right now.
     */
    decide(signal, canUse = () => true) {
      if (!KNOWN_SIGNALS.has(signal)) throw new Error(`unknown signal: ${signal}`);
      const count = (seen.get(signal) ?? 0) + 1;
      seen.set(signal, count);

      const rule = rules.find((r) => r.signal === signal && count >= r.nth && !used.has(r.trick) && canUse(r.trick));
      if (!rule) return null;

      used.add(rule.trick);
      const decision = Object.freeze({
        trick: rule.trick,
        signal,
        count,
        rule: rule.id,
        reason: rule.reason,
      });
      decisions.push(decision);
      return decision;
    },
    get decisions() {
      return [...decisions];
    },
  };
}
