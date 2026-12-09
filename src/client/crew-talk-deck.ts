import { integer } from '../game/random.ts';
import type { Random } from '../game/random.ts';
import { crewTalkAbout } from '../game/story/crew-talk.ts';
import type { PilotId } from '../shared/model.ts';

interface Deck {
  remaining: string[];
  last?: string;
}

export class CrewTalkDeck {
  private readonly random: Random;
  private readonly decks = new Map<string, Deck>();

  constructor(random: Random = Math.random) {
    this.random = random;
  }

  draw(speaker: PilotId, subject: PilotId): string | undefined {
    if (speaker === subject) return;
    const key = `${speaker}:${subject}`;
    const deck: Deck = this.decks.get(key) ?? { remaining: [] };
    const fresh = deck.remaining.length === 0;
    if (fresh) deck.remaining.push(...crewTalkAbout(speaker, subject).filter(line => line !== deck.last));

    // On the first draw of a new cycle, hold the old closing line back.
    // It joins the rest of the deck afterward, so all ten still play once.
    const [line] = deck.remaining.splice(integer(this.random, 0, deck.remaining.length - 1), 1);
    if (fresh && deck.last) deck.remaining.push(deck.last);
    deck.last = line;
    this.decks.set(key, deck);
    return line;
  }
}
