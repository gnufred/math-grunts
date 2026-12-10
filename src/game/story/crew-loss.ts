import type { PilotId, StoryLine } from '../../shared/model.ts';
import { pick } from '../random.ts';
import type { Random } from '../random.ts';
import { line } from './exchange.ts';

export const CREW_LOSS_REACTIONS = [
  line('vesper', 'Fuck. Mark the wreck. The bank can wait.',
    'Putain. Marquez l’épave. La banque attendra.'),
  line('vesper', 'Put that name on the rescue list. Any asshole who crosses it out answers to me.',
    'Inscrivez ce nom sur la liste de sauvetage. Le connard qui le raye aura affaire à moi.'),
  line('vesper', 'Goddammit. I said we’d all come home.',
    'Bordel. J’avais dit qu’on rentrerait tous.'),
  line('tali', 'Shit. Who do I pay to un-fuck this?',
    'Merde. Je paie qui pour réparer ce merdier ?'),
  line('tali', 'Kill the fucking feed. Their family doesn’t need a highlight reel.',
    'Coupez ce putain de direct. La famille n’a pas besoin d’un best of.'),
  line('molt', 'Son of a bitch. I just fixed that cockpit latch.',
    'Fait chier. Je venais de réparer le verrou du cockpit.'),
  line('molt', 'Come on, you piece of shit. Let me hear them.',
    'Allez, saloperie de radio. Fais-moi entendre leur voix.'),
  line('molt', 'Fucking hell. My good wrench was still in there.',
    'Bordel de merde. Ma meilleure clé est restée à bord.'),
  line('general', 'Crew count revised. Fuck this arithmetic.',
    'Effectif mis à jour. J’emmerde ce calcul.'),
  line('general', 'Distress beacon logged. The bank can go fuck itself.',
    'Balise de détresse enregistrée. La banque peut aller se faire foutre.'),
] satisfies readonly StoryLine[];

export const EJECTION_REACTIONS = [
  line('vesper', 'Suit on the scope. Give them some fucking room.',
    'Combinaison au radar. Faites-lui de la place, putain.'),
  line('tali', 'Suit confirmed. Tell the insurer the pilot outlived the fucking policy.',
    'Combinaison confirmée. Dites à l’assureur que le pilote a survécu à son putain de contrat.'),
  line('molt', 'Beacon’s loud. That harness finally did one damn thing right.',
    'La balise gueule. Ce putain de harnais a enfin servi à quelque chose.'),
  line('general', 'Hull gone. Suit beacon confirmed. Crew count unchanged.',
    'Coque perdue. Balise de combinaison confirmée. Effectif inchangé.'),
] satisfies readonly StoryLine[];

export function crewLossReaction(lost: PilotId, outcome: 'ejected' | 'lost', survivors: readonly PilotId[],
  previous: StoryLine | undefined, random: Random): StoryLine {
  const pool = outcome === 'ejected' ? EJECTION_REACTIONS : CREW_LOSS_REACTIONS;
  const eligible = pool.filter(reaction => reaction.speaker !== lost);
  const liveVoices = eligible.filter(reaction => survivors.includes(reaction.speaker));
  // A total wipe can still leave a fictional crew voice on the debrief.
  const available = liveVoices.length ? liveVoices : eligible;
  const fresh = available.filter(reaction => reaction !== previous);
  return pick(random, fresh.length ? fresh : available);
}
