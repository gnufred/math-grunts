import { wireText } from '../../shared/i18n/wire-text.ts';
import type { WireTextKey } from '../../shared/i18n/wire-text.ts';
import type { QuestionView } from '../../shared/model.ts';
import type { EquippedWeapon } from '../../shared/weapons.ts';
import type { Question } from '../math.ts';
import { integer, pick } from '../random.ts';
import type { Random } from '../random.ts';

type Topic = Extract<WireTextKey, `orbit.fact.${string}`> extends `orbit.fact.${infer Name}` ? Name : never;
type Choices = readonly [correct: number, firstDistractor: number, secondDistractor: number];

const TRIVIA = {
  golden: [1.618, 2.718, 3.142],
  hitchhiker: [42, 23, 108],
  binary: [2, 8, 16],
  prime: [2, 0, 1],
  hexagon: [6, 5, 8],
  rightAngle: [90, 45, 180],
  turn: [360, 180, 90],
  cubeFaces: [6, 8, 12],
  romanTen: [10, 5, 50],
  pi: [3.142, 3.412, 3.241],
  dozen: [12, 10, 13],
  century: [100, 10, 1000],
} as const satisfies Record<Topic, Choices>;

const TOPICS = Object.keys(TRIVIA) as Topic[];
const TOPIC_BY_PROMPT = new Map<string, Topic>(TOPICS.map(topic => [wireText(`orbit.quiz.${topic}`), topic]));
const TRIVIA_SECONDS = 17;

export class NumberNerdDeck {
  private readonly random: Random;
  private remaining: Topic[] = [];
  private previous?: Topic;

  constructor(random: Random) {
    this.random = random;
  }

  question(id: number, targetId: number, weapon: EquippedWeapon, openedAt: number): Question {
    if (!this.remaining.length) this.remaining = [...TOPICS];
    // The pilot sees the whole deck before it repeats, with a different opener on a reshuffle.
    const topic = pick(this.random, this.remaining.filter(candidate => candidate !== this.previous));
    this.remaining.splice(this.remaining.indexOf(topic), 1);
    this.previous = topic;

    const [answer, ...distractors] = TRIVIA[topic];
    const choices: number[] = [...distractors];
    if (this.random() < 0.5) choices.reverse();
    choices.splice(integer(this.random, 0, choices.length), 0, answer);
    const expression = wireText(`orbit.quiz.${topic}`);
    return {
      prompt: {
        id, targetId, weapon, openedAt, deadline: openedAt + TRIVIA_SECONDS,
        expressions: [expression], hint: '', lesson: null, quiz: { choices },
      },
      solutions: [{ expression, answer, steps: [], annotation: { note: wireText(`orbit.fact.${topic}`) } }],
    };
  }
}

// Autopilots and the playtest CLI can look up an authored fact from the prompt.
export function quizAnswer({ quiz, expressions }: Pick<QuestionView, 'quiz' | 'expressions'>): string | undefined {
  const topic = TOPIC_BY_PROMPT.get(expressions[0]);
  if (!quiz || !topic) return;
  const index = quiz.choices.indexOf(TRIVIA[topic][0]);
  if (index >= 0) return String(index + 1);
}
