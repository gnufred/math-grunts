import type { StoryLine } from '../../shared/model.ts';
import { pick } from '../random.ts';
import type { Random } from '../random.ts';
import { line } from './exchange.ts';

export type EarthMiniboss = 'number-nerd' | 'array-marshal';

const EARTH_APPROACH_REMARKS = [
  line('molt', 'Why the hell are we on Earth? These apes barely have working space travel.',
    'Pourquoi on est sur Terre, bordel ? Ces singes savent à peine aller dans l’espace.'),
  line('molt', 'Why Earth, of all places? They throw half the damn rocket away to get upstairs.',
    'Pourquoi la Terre, de tous les endroits ? Pour monter d’un étage, ils jettent la moitié de leur putain de fusée.'),
  line('molt', 'Earth? The engines are primitive and the extended warranty is already in orbit.',
    'La Terre ? Leurs moteurs datent de la préhistoire et l’extension de garantie est déjà en orbite.'),
];

export function earthBriefing(random: Random): readonly StoryLine[] {
  return [pick(random, EARTH_APPROACH_REMARKS), ...EARTH_BRIEFING];
}

const EARTH_BRIEFING: readonly StoryLine[] = [
  line('tali', 'Elon Musk. Trillionaire “philanthropist.” He launched a million solar harvesters.',
    'Elon Musk. « Philanthrope » aux mille milliards. Il a lancé un million de capteurs solaires.'),
  line('general', 'The fleet ran amok. Earth now has a ring made of broken shit.',
    'La flotte a pété les plombs. La Terre a maintenant un anneau fait de merdes cassées.'),
  line('vesper', 'The bank pays for gold-tagged scrap. Fly close and scoop it. Leave the red junk alone.',
    'La banque paie pour la ferraille balisée en or. Frôlez-la pour la ramasser. Évitez les débris rouges.'),
];

export const ISS_FLYBY = line('molt', 'That’s the ISS. They got it working with a wrench and a very long extension cord.',
  'C’est l’ISS. Ils ont fait marcher ce truc avec une clé à molette et une sacrée rallonge.');

const EARTH_EVIDENCE: Record<EarthMiniboss, readonly StoryLine[]> = {
  'number-nerd': [
    line('tali', 'The quiz had an answer key. The command log was filed under “extra credit.”',
      'Y avait un corrigé. Ils avaient rangé le journal des commandes sous « points bonus ».'),
    line('molt', 'That buzzer had two sockets. One for wrong answers, one for the fleet’s command log.',
      'Son buzzer avait deux prises. Une pour les mauvaises réponses, l’autre pour le journal des commandes de la flotte.'),
  ],
  'array-marshal': [
    line('molt', 'I pulled the log off the panel controller. They left the damn service port open.',
      'J’ai tiré le journal du contrôleur des panneaux. Ils avaient laissé ce foutu port de maintenance ouvert.'),
    line('tali', 'The panels came with a service log. I know where they hide the name of the paying customer.',
      'Les panneaux avaient un carnet d’entretien. Je sais où ils planquent le nom du client qui paie.'),
  ],
};

const FLEET_COMMAND = line('general', 'The harvesters are still taking orders. Every command comes from Elon’s ship.',
  'Les capteurs reçoivent toujours des ordres. Ils viennent tous du vaisseau d’Elon.');

const EARTH_COLLECTION_ORDERS = [
  line('vesper', 'Keep the log. I want him to see what a fucking service call costs.',
    'Garde le journal. Je veux qu’il voie combien ça coûte, une putain d’intervention.'),
  line('vesper', 'Put his ship on the invoice. We’re collecting in person.',
    'Mets son vaisseau sur la facture. On va encaisser en personne.'),
];

export function earthMidpoint(miniboss: EarthMiniboss, random: Random): readonly StoryLine[] {
  return [pick(random, EARTH_EVIDENCE[miniboss]), FLEET_COMMAND, pick(random, EARTH_COLLECTION_ORDERS)];
}

export const EARTH_VICTORY: readonly StoryLine[] = [
  { ...line('tali', 'Who are you guys?', 'Vous êtes qui, vous ?'), voice: 'elon' },
  line('vesper', 'We are Star Gunks!', 'On est les Star Gunks !'),
];

export const ELON_CHALLENGE: StoryLine = {
  ...line('tali', 'My Grok board says this is fine. Check the fucking numbers yourself.',
    'Mon conseil Grok dit que tout va bien. Vérifiez les putains de chiffres vous-mêmes.'),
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
    line('general', 'Number Nerd brought a multiple-choice test. The bastard’s got a buzzer and a short fuse.',
      'Le Matheux a sorti son QCM. Ce salaud a un buzzer et la mèche courte.'),
    line('tali', 'Pop quiz. I left my cheat sheet in a tax haven.',
      'Interro surprise. Mon antisèche est restée dans un paradis fiscal.'),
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
    line('vesper', 'The trillionaire’s dog rocket is charging us a cleanup fee. Shoot the fucking invoice.',
      'La fusée-chien du type aux mille milliards nous facture le nettoyage. Descendez-moi cette putain de facture.'),
    line('general', 'Elon has deployed the Grok board of directors. They are all the same bot.',
      'Elon a déployé le conseil d’administration Grok. C’est le même robot à chaque siège.'),
  ],
} as const;
