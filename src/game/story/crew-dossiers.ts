import type { PilotId } from '../../shared/model.ts';

export const CREW_DOSSIERS = {
  vesper: {
    pronouns: 'she/her',
    story: 'Vesper used to tow wrecks until a salvage transfer injured one of her crew. She leaked the paperwork her employer tried to bury and lost the job. First & Final Bank offered her a repossessed cutter and a contract she could read from both ends. She still calls it salvage when she brings home a person the bank wrote off.',
    fr: {
      pronouns: 'elle',
      story: 'Vesper remorquait des épaves jusqu’au jour où une opération de récupération a blessé quelqu’un de son équipe. Elle a fait fuiter la paperasse que son employeur voulait enterrer et y a laissé son boulot. La banque First & Final lui a proposé un cotre saisi et un contrat qu’elle pouvait lire dans tous les sens. Quand elle ramène quelqu’un que la banque a passé par pertes et profits, elle appelle toujours ça de la récupération.',
    },
  },
  tali: {
    pronouns: 'she/her',
    story: 'Tali turned a racing career into a navigation empire, then signed off on a shortcut her own mechanics had flagged. The demo crash cost her the company, her license, and the staff she still calls her people. Now she flies the interceptor that survived the auction and gives every bad idea the kind of launch it can no longer afford.',
    fr: {
      pronouns: 'elle',
      story: 'Tali a bâti un empire de la navigation sur sa carrière de pilote de course. Puis elle a validé un raccourci malgré les avertissements de ses mécanos. Le crash de la démo lui a coûté sa boîte, sa licence et l’équipe qu’elle appelle encore « les miens ». Elle pilote l’intercepteur qui a échappé aux enchères et offre à chaque idée pourrie un lancement en grande pompe que plus personne n’a les moyens de payer.',
    },
  },
  molt: {
    pronouns: 'he/him',
    story: 'Wrench kept rescue ships running until dispatch started calling late rescues recovery work. He kept the pager and still listens to the timestamps when the bay gets quiet. He fights to show up sober when people need him, rebuilds his tug from dock scrap, and complains the whole time he is doing you a favor.',
    fr: {
      pronouns: 'il',
      story: 'Wrench entretenait des vaisseaux de secours jusqu’à ce que le central se mette à appeler les sauvetages en retard des opérations de récupération. Il a gardé le bipeur. Quand le hangar se tait, il réécoute l’heure des appels. Il se bat pour arriver sobre quand on a besoin de lui, retape son remorqueur avec la ferraille des quais et rouspète tout le temps qu’il te rend service.',
    },
  },
  general: {
    pronouns: 'they/them',
    story: 'A human quartermaster and a military logistics AI fused during a failed evacuation to open a sealed deck. Both remember opening the last door. The roster is still missing, and each suspects the other remembers an order they deleted. The bank pays General to count salvage. They count people first.',
    fr: {
      pronouns: 'iel',
      story: 'Une intendante humaine et une IA de logistique militaire ont fusionné pendant une évacuation qui tournait mal pour ouvrir un pont condamné. Les deux se souviennent d’avoir ouvert la dernière porte. La liste des personnes présentes a disparu. Chaque esprit soupçonne l’autre de se souvenir d’un ordre effacé. La banque paie General pour compter les biens récupérés. Iel compte les gens d’abord.',
    },
  },
} as const satisfies Record<PilotId, { pronouns: string; story: string; fr: { pronouns: string; story: string } }>;
