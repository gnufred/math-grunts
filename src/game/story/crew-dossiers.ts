import type { PilotId } from '../../shared/model.ts';

export const CREW_DOSSIERS = {
  vesper: {
    pronouns: 'she/her',
    story: 'Vesper used to tow wrecks until a salvage transfer injured one of her crew. She leaked the paperwork her employer tried to bury and lost the job. First & Final Bank offered her a repossessed cutter and a contract she could read from both ends. She still calls it salvage when she brings home a person the bank wrote off.',
  },
  tali: {
    pronouns: 'she/her',
    story: 'Tali turned a racing career into a navigation empire, then signed off on a shortcut her own mechanics had flagged. The demo crash cost her the company, her license, and the staff she still calls her people. Now she flies the interceptor that survived the auction and gives every bad idea the kind of launch it can no longer afford.',
  },
  molt: {
    pronouns: 'he/him',
    story: 'Molt kept rescue ships running until dispatch started calling late rescues recovery work. He kept the pager and still listens to the timestamps when the bay gets quiet. He fights to show up sober when people need him, rebuilds his tug from dock scrap, and complains the whole time he is doing you a favor.',
  },
  general: {
    pronouns: 'they/them',
    story: 'A human quartermaster and a military logistics AI fused during a failed evacuation to open a sealed deck. Both remember opening the last door. The roster is still missing, and each suspects the other remembers an order they deleted. The bank pays General to count salvage. They count people first.',
  },
} as const satisfies Record<PilotId, { pronouns: string; story: string }>;
