import type { PilotId, StoryLine } from '../../shared/model.ts';
import { pick } from '../random.ts';
import type { Random } from '../random.ts';
import { line } from './exchange.ts';

const HIT_PRAISE: readonly StoryLine[] = [
  line('vesper', 'Hell of a shot. The bank can bill me for the grin.',
    'Putain, quel tir. La banque peut me facturer le sourire.'),
  line('vesper', 'That was clean as fuck. I want that in the flight report, word for word.',
    'Putain, c’était propre. Je veux ça mot pour mot dans le rapport de vol.'),
  line('tali', 'That dent is gorgeous. I’d put it on the cover of the claims report.',
    'Cette bosse est magnifique. Je la mettrais en couverture du rapport de sinistre.'),
  line('tali', 'Goddamn. I’d put your name on a private hospital wing if I could still afford a chair.',
    'Putain. Je donnerais ton nom à une aile de clinique si j’avais encore de quoi payer une chaise.'),

  line('molt', 'Shit, that worked. Remind me to let you read the instructions next time.',
    'Merde, ça a marché. Rappelle-moi de te laisser lire la notice la prochaine fois.'),

  line('general', 'Damage estimate revised upward. The technical term is fuck yes.',
    'Estimation des dégâts revue à la hausse. Le terme technique, c’est oh putain oui.'),
];

const KILL_PRAISE: readonly StoryLine[] = [
  line('tali', 'I haven’t seen that much debt disappear since my fourth bankruptcy. Fucking gorgeous.',
    'J’ai pas vu autant de dettes disparaître depuis ma quatrième faillite. Putain, c’est beau.'),
  line('molt', 'Look at that. All those little parts used to be a whole asshole.',
    'Mate ça. Tous ces petits morceaux, avant, c’était un connard entier.'),
  line('general', 'Targets are now an aerosol. Exceptional work.',
    'Les cibles sont passées à l’état d’aérosol. Excellent travail.'),
];

const REACTIONS = { hit: HIT_PRAISE, destroyed: [...HIT_PRAISE, ...KILL_PRAISE] };

export function bombReaction(pilot: PilotId, outcome: keyof typeof REACTIONS, random: Random): StoryLine {
  return pick(random, REACTIONS[outcome].filter(reaction => reaction.speaker !== pilot));
}
