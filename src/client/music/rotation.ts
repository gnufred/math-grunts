import { SOUNDTRACKS } from './catalog.ts';
import type { Soundtrack } from './catalog.ts';

const LAST_SOUNDTRACK = 'math-grunts:last-soundtrack';

export function savedSoundtrack(): Soundtrack | undefined {
  try {
    const id = sessionStorage.getItem(LAST_SOUNDTRACK);
    return SOUNDTRACKS.find(soundtrack => soundtrack.id === id);
  } catch { return undefined; }
}

export function drawSoundtrack(previousId = savedSoundtrack()?.id, random = Math.random): Soundtrack {
  const choices = SOUNDTRACKS.filter(soundtrack => soundtrack.id !== previousId);
  const next = choices[Math.floor(random() * choices.length)];
  try { sessionStorage.setItem(LAST_SOUNDTRACK, next.id); }
  catch { /* The active page still keeps track of its own draw. */ }
  return next;
}
