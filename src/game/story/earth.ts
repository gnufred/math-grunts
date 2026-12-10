import { line } from './exchange.ts';
import type { StoryLine } from '../../shared/model.ts';

export const EARTH_BRIEFING: readonly StoryLine[] = [
  line('molt', 'Why the hell are we on Earth? These apes barely have working space travel.',
    'Pourquoi on est sur Terre, bordel ? Ces singes savent à peine aller dans l’espace.'),
  line('tali', 'Elon Musk. Trillionaire “philanthropist.” He launched a million solar harvesters.',
    'Elon Musk. « Philanthrope » aux mille milliards. Il a lancé un million de capteurs solaires.'),
  line('general', 'The fleet ran amok. Earth now has a ring made of broken shit.',
    'La flotte a pété les plombs. La Terre a maintenant un anneau fait de merdes cassées.'),
  line('vesper', 'The bank pays for gold-tagged scrap. Fly close and scoop it. Leave the red junk alone.',
    'La banque paie pour la ferraille balisée en or. Frôlez-la pour la ramasser. Évitez les débris rouges.'),
];

export const EARTH_STATION = [
  line('molt', 'That’s the ISS. They got it working with a wrench and a very long extension cord.',
    'C’est l’ISS. Ils ont fait marcher ce truc avec une clé à molette et une sacrée rallonge.'),
];

export const EARTH_VICTORY: readonly StoryLine[] = [
  { ...line('tali', 'Who are you guys?', 'Vous êtes qui, vous ?'), voice: 'elon' },
  line('vesper', 'We are Star Gunks!', 'On est les Star Gunks !'),
];

export const ELON_CHALLENGE: StoryLine = {
  ...line('tali', 'My Grok board says this is fine. Solve for x if you’re so fucking smart.',
    'Mon conseil Grok dit que tout va bien. Trouvez x, bande de putains de génies.'),
  voice: 'elon',
};

export const EARTH_BOSS_ARRIVALS = {
  'gate-snake': [
    line('tali', 'Earth customs. I used to bribe a guy here. I don’t think this one has pockets.',
      'La douane terrestre. Avant, je graissais la patte à un type ici. Celui-là n’a même pas de poches.'),
    line('vesper', 'Follow the lit opening. I’m not paying a fucking toll to a snake.',
      'Suivez l’ouverture lumineuse. Je vais pas payer un putain de péage à un serpent.'),
    line('molt', 'They made a turnstile out of a snake. Fucking finally, customs has a spine.',
      'Ils ont fait un tourniquet avec un serpent. Putain, la douane a enfin une colonne vertébrale.'),
  ],
  'recall-relay': [
    line('general', 'The Recall Relay has classified us as defective stock. The return labels are missiles.',
      'Le Relais de rappel nous a classés comme marchandise défectueuse. Les étiquettes de retour sont des missiles.'),
    line('vesper', 'Find the gap in the fucking barrage. I’m not signing for any of this.',
      'Faufilez-vous entre ces putains de missiles. Je signe aucun bon de livraison.'),
    line('molt', 'Those are disposal rockets. The junk is supposed to go down, you absolute prick.',
      'C’est des fusées de désorbitation. Les déchets, ça s’envoie vers le bas, espèce de gros con.'),
  ],
  'number-nerd': [
    line('general', 'Number Nerd wants trivia. The bastard has a buzzer and a short fuse.',
      'Le Matheux veut vous faire réciter des trucs. Ce salaud a un buzzer et la mèche courte.'),
    line('tali', 'Pop quiz outside the ISS. I left my cheat sheet in a tax haven.',
      'Interro surprise devant l’ISS. J’ai laissé mon antisèche dans un paradis fiscal.'),
  ],
  'array-marshal': [
    line('molt', 'The Array Marshal has twelve solar panels and no fucking off switch.',
      'Le Contremaître solaire a douze panneaux et pas un putain d’interrupteur.'),
    line('tali', 'They signed that thing up for a free trial of daylight. Now it’s trying to collect.',
      'Ils lui ont offert un essai gratuit de lumière du jour. Maintenant, il vient encaisser.'),
    line('general', 'The Array Marshal has declared us a shadow. It will now attempt to invoice the eclipse.',
      'Le Contremaître solaire nous prend pour une ombre. Il va tenter de facturer l’éclipse.'),
  ],
  elon: [
    line('tali', 'That’s Elon Musk. The little Grok drones are here to tell him he’s winning.',
      'C’est Elon Musk. Ses petits drones Grok sont là pour lui dire qu’il est en train de gagner.'),
    line('vesper', 'The billionaire’s dog rocket is charging us a cleanup fee. Shoot the fucking invoice.',
      'Le chien à mille milliards nous facture le nettoyage. Descendez-moi cette putain de facture.'),
    line('general', 'Elon has deployed the Grok board of directors. They are all the same bot.',
      'Elon a déployé le conseil d’administration Grok. C’est le même robot à chaque siège.'),
  ],
} as const;
