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

const BACKFIRE: readonly StoryLine[] = [
  line('vesper', 'Goddammit. I said hit the enemy. We’re the ones with the unpaid wages.',
    'Bordel. J’ai dit de viser l’ennemi. C’est nous qui avons des salaires impayés.'),
  line('vesper', 'Put the fucking pencil down before you finish the job.',
    'Pose ce putain de crayon avant de nous achever.'),
  line('tali', 'What the fuck was that? My insurance already thinks I’m dead.',
    'C’était quoi ce bordel ? Mon assurance me croit déjà morte.'),
  line('tali', 'I lost a fortune to bad arithmetic. At least the asshole who did it waited until I landed.',
    'J’ai perdu une fortune à cause d’un mauvais calcul. Le connard a au moins attendu que j’atterrisse.'),
  line('molt', 'You just blew a hole in the part I fixed sober. Do you know how fucking rare that is?',
    'T’as troué la pièce que j’avais réparée à jeun. Tu sais à quel point c’est putain de rare ?'),
  line('molt', 'That burning smell is my work. I hope the answer was worth it, asshole.',
    'Ce qui sent le brûlé, c’est mon boulot. J’espère qu’elle valait le coup, ta réponse, connard.'),
  line('general', 'Friendly shields recalculated. Your contribution can go fuck itself.',
    'Boucliers alliés recalculés. Ta contribution peut aller se faire foutre.'),
  line('general', 'You successfully subtracted us. The incident report calls that a colossal fuckup.',
    'Tu nous as correctement soustraits. Le rapport d’incident appelle ça un putain de foirage.'),
];

const REACTIONS = { backfire: BACKFIRE, hit: HIT_PRAISE, destroyed: [...HIT_PRAISE, ...KILL_PRAISE] };

export function bombReaction(pilot: PilotId, outcome: keyof typeof REACTIONS, random: Random): StoryLine {
  return pick(random, REACTIONS[outcome].filter(reaction => reaction.speaker !== pilot));
}
