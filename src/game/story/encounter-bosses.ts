import type { BossId } from '../../shared/boss-encounters.ts';
import type { StoryLine } from '../../shared/model.ts';
import { EARTH_BOSS_ARRIVALS } from './earth.ts';
import { pick } from '../random.ts';
import type { Random } from '../random.ts';

export const BOSS_ARRIVALS: Record<BossId, readonly StoryLine[]> = {
  ...EARTH_BOSS_ARRIVALS,
  warden: [
    { speaker: 'vesper', text: 'It says my ship is deductible. Open the fucking vault.',
      textFr: 'Il dit que mon vaisseau est déductible. Ouvrez-moi ce putain de coffre.' },
    { speaker: 'molt', text: 'That bastard has a grease nipple where its face should be.',
      textFr: 'Ce salaud a un graisseur à la place du visage.' },
    { speaker: 'tali', text: 'I used to rent one for parties. It ate the host.',
      textFr: 'J’en louais un pour mes soirées. Il a bouffé l’hôte.' },
  ],
  compound: [
    { speaker: 'general', text: 'The interest compounds hourly. The screaming is continuous.',
      textFr: 'Les intérêts se capitalisent toutes les heures. Les hurlements, eux, sont continus.' },
    { speaker: 'molt', text: 'Three rings on one bearing. No wonder the prick screams.',
      textFr: 'Trois anneaux sur un seul roulement. Pas étonnant qu’il gueule, ce con.' },
    { speaker: 'tali', text: 'I recognize the fee. The shrieking math ball is new.',
      textFr: 'Je reconnais les frais. La boule de calcul qui hurle, c’est nouveau.' },
  ],
  moon: [
    { speaker: 'vesper', text: 'Two owners, one gun. Tell them neither gets the deposit.',
      textFr: 'Deux propriétaires, un canon. Dites-leur qu’aucun des deux ne reverra la caution.' },
    { speaker: 'tali', text: 'If they start reading the settlement, shoot me first.',
      textFr: 'S’ils commencent à lire l’accord de divorce, descendez-moi d’abord.' },
    { speaker: 'general', text: 'Both signatures authorize seizure. I have decided to be literal.',
      textFr: 'Les deux signatures autorisent la saisie. J’ai décidé de prendre ça au pied de la lettre.' },
  ],
  'repo-tug': [
    { speaker: 'tali', text: 'That tug took my couch. Let’s see it repossess a blaster pulse.',
      textFr: 'Ce remorqueur m’a saisi mon canapé. Qu’il essaie de saisir un tir de blaster.' },
    { speaker: 'molt', text: 'That’s a tow truck with three fucking guns. Pick a lane and keep firing.',
      textFr: 'C’est une dépanneuse avec trois putains de canons. Choisissez une ligne et continuez de tirer.' },
    { speaker: 'vesper', text: 'Our berth is paid through Friday. Shoot the bastard anyway.',
      textFr: 'Notre place est payée jusqu’à vendredi. Descendez quand même ce salaud.' },
  ],
  spider: [
    { speaker: 'tali', text: 'The spider sweeps the wall. Pass the feet, not the ass.',
      textFr: 'L’araignée balaie la paroi. Passez entre les pattes, pas sous son cul.' },
    { speaker: 'general', text: 'Eight legs. No right of way. It knows neither fact.',
      textFr: 'Huit pattes. Aucune priorité. Elle ignore ces deux faits.' },
    { speaker: 'vesper', text: 'Those claws will slow you down. The paperwork happens after the finish.',
      textFr: 'Ces griffes vont vous ralentir. La paperasse attendra l’arrivée.' },
  ],
};

export const BOSS_VENTS: readonly StoryLine[] = [
  { speaker: 'molt', text: 'That crack’s the good kind. The one in their ship.',
    textFr: 'Ça, c’est le bon genre de craquement. Celui dans leur vaisseau.' },
  { speaker: 'vesper', text: 'Their armor cracked. Keep firing before that bastard finds the trigger.',
    textFr: 'Leur blindage a cédé. Continuez de tirer avant que ce salaud trouve la gâchette.' },
  { speaker: 'tali', text: 'There goes the premium coverage. I used to sell that shit.',
    textFr: 'Et voilà la couverture haut de gamme qui fout le camp. Je vendais cette merde, autrefois.' },
  { speaker: 'general', text: 'Armor failure confirmed. Their complaint will be considered after the funeral.',
    textFr: 'Défaillance du blindage confirmée. Leur plainte sera examinée après les funérailles.' },
];

export function bossArrival(boss: BossId, random: Random): StoryLine {
  return pick(random, BOSS_ARRIVALS[boss]);
}

export function bossVent(phase: number, random: Random): StoryLine {
  // Use different speakers if one hit breaks both layers.
  return pick(random, phase === 2 ? BOSS_VENTS.slice(0, 2) : BOSS_VENTS.slice(2));
}
