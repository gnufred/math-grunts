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

export function crewLossReaction(lost: PilotId, survivors: readonly PilotId[], previous: StoryLine | undefined, random: Random): StoryLine {
  const eligible = CREW_LOSS_REACTIONS.filter(reaction => reaction.speaker !== lost && reaction !== previous);
  const liveVoices = eligible.filter(reaction => survivors.includes(reaction.speaker));
  // Solo and a total wipe still have fictional crew voices on the radio.
  return pick(random, liveVoices.length ? liveVoices : eligible);
}
