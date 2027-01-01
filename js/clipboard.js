// Writes the harmless demo text. Call it only from a player's tap.
// Never reads the clipboard. Any failure becomes a simulated copy.

import { DEMO_TEXT } from './config.js?v=a22e595e33';

export async function copyDemoText({ clipboard, waitMs }) {
  if (typeof clipboard?.writeText !== 'function') return 'simulated';
  let id;
  const tooSlow = new Promise((resolve) => {
    id = setTimeout(() => resolve('simulated'), waitMs);
  });
  try {
    return await Promise.race([clipboard.writeText(DEMO_TEXT).then(() => 'written'), tooSlow]);
  } catch {
    return 'simulated';
  } finally {
    clearTimeout(id);
  }
}
