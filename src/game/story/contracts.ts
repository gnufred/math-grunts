import { line } from './exchange.ts';
import type { Job } from './exchange.ts';

// Facts can be read by anyone who opens the file. The closing line belongs to
// one pilot, since their reaction is part of the joke and follows every draw.
export const JOBS: readonly Job[] = [
  {
    label: 'The ice machine', cargo: 'ice machine',
    fraud: 'It was listed as a cryogenic lifeboat.',
    payoff: line('vesper', 'Tell them the passengers came out in cubes.', 'Dis-leur que les passagers sont ressortis en glaçons.'),
    fr: { label: 'La machine à glaçons', cargo: 'la machine à glaçons', fraud: 'Elle était déclarée comme canot de sauvetage cryogénique.' },
  },
  {
    label: 'The apology tape', cargo: 'executive apology tape',
    fraud: 'They recorded the apology a week before the accident.',
    payoff: line('tali', 'Charge them for on-time delivery. Clearly it was important to them.', 'Facture le respect des délais. On voit bien que ça leur tient à cœur.'),
    fr: { label: 'La cassette d’excuses', cargo: 'la cassette d’excuses de la direction', fraud: 'Ils ont enregistré leurs excuses une semaine avant l’accident.' },
  },
  {
    label: 'The banquet freezer', cargo: 'banquet freezer',
    fraud: 'The company insured its shrimp as seven hundred individual executives.',
    payoff: line('tali', 'I just promoted the shrimp. They outrank all of us.', 'Je viens de promouvoir les crevettes. Elles sont au-dessus de nous dans l’organigramme.'),
    fr: { label: 'Le congélateur du banquet', cargo: 'le congélateur du banquet', fraud: 'La boîte a assuré ses crevettes une par une, comme sept cents cadres dirigeants.' },
  },
  {
    label: 'The emergency gong', cargo: 'emergency gong',
    fraud: 'The client classified it as a voice-operated escape pod.',
    payoff: line('molt', 'Give the gong a little tap so dispatch knows it survived.', 'Fous un petit coup sur le gong. Le central saura qu’il a survécu.'),
    fr: { label: 'Le gong d’urgence', cargo: 'le gong d’urgence', fraud: 'Le client l’a déclaré comme capsule de sauvetage à commande vocale.' },
  },
  {
    label: 'The panic button', cargo: 'big red panic button',
    fraud: 'The only wire from the button went to the executive bar.',
    payoff: line('molt', 'Tell dispatch to hit the button twice. I want a double.', 'Dis au central d’appuyer deux fois. Je veux un double.'),
    fr: { label: 'Le bouton de panique', cargo: 'le gros bouton rouge de panique', fraud: 'Le seul fil qui sortait du bouton allait au bar de la direction.' },
  },
  {
    label: 'The spare moon', cargo: 'miniature model moon',
    fraud: 'They borrowed against the real moon, then delivered this one to the bank.',
    payoff: line('vesper', 'Put it on the dash. For once I want to own a place we wrecked.', 'Pose-la sur le tableau de bord. Pour une fois, j’aimerais être proprio d’un endroit qu’on a démoli.'),
    fr: { label: 'La Lune de rechange', cargo: 'la maquette de la Lune', fraud: 'Ils ont hypothéqué la vraie Lune, puis livré celle-ci à la banque.' },
  },
  {
    label: 'The pension cake', cargo: 'retirement cake',
    fraud: 'They insured the cake as a complete retirement plan. Every pension account points to the same candle.',
    payoff: line('tali', 'Put the pension in the fridge. I can sell it by the slice.', 'Mets la retraite au frigo. Je peux la revendre à la part.'),
    fr: { label: 'Le gâteau de la retraite', cargo: 'le gâteau de départ à la retraite', fraud: 'Ils ont assuré le gâteau comme régime de retraite complet. Tous les comptes de retraite renvoient à la même bougie.' },
  },
  {
    label: 'The grief chair', cargo: 'grief chair',
    fraud: 'It was billed as therapy. Look at that. Coin slot and a stopwatch.',
    payoff: line('general', 'Session expired. The chair has billed the estate for closure.', 'Séance expirée. Le fauteuil a facturé à la succession la clôture du deuil.'),
    fr: { label: 'Le fauteuil du deuil', cargo: 'le fauteuil du deuil', fraud: 'Facturé comme thérapie. Regardez. Un monnayeur et un chronomètre.' },
  },
  {
    label: 'The golden hand dryer', cargo: 'golden hand dryer',
    fraud: 'They reported every pair of warm hands as a person safely evacuated.',
    payoff: line('vesper', 'Mark it down as a hand dryer and reopen the fucking head count.', 'Note « sèche-mains » et rouvre le putain de registre des évacués.'),
    fr: { label: 'Le sèche-mains en or', cargo: 'le sèche-mains en or', fraud: 'Ils ont compté chaque paire de mains chaudes comme une personne évacuée saine et sauve.' },
  },
  {
    label: 'The morale organ', cargo: 'executive pipe organ',
    fraud: 'It played the evacuation alarm in a major key. The bank treated the lack of panic as proof nobody was in danger.',
    payoff: line('molt', 'Unplug the bellows. I’ve had all the morale I can take.', 'Débranche la soufflerie. Le moral, j’en ai ma putain de dose.'),
    fr: { label: 'L’orgue du moral', cargo: 'l’orgue à tuyaux de la direction', fraud: 'Il jouait l’alarme d’évacuation en mode majeur. Pour la banque, si personne ne paniquait, personne n’était en danger.' },
  },
  {
    label: 'The complaint shredder', cargo: 'complaint shredder',
    fraud: 'It sold shredded safety complaints back to the mess hall as napkins.',
    payoff: line('molt', 'Keep the napkins. I want to wipe my ass with my original suspension notice.', 'Garde les serviettes. Je veux me torcher le cul avec ma lettre de mise à pied d’origine.'),
    fr: { label: 'Le broyeur à réclamations', cargo: 'le broyeur à réclamations', fraud: 'Il déchiquetait les plaintes sur la sécurité et les revendait à la cantine sous forme de serviettes.' },
  },
  {
    label: 'The bronze foot', cargo: 'ceremonial bronze foot',
    fraud: 'They cast it from the dent the director kicked into the emergency door, then billed it as a safety upgrade.',
    payoff: line('tali', 'Tell the gallery it’s about resilience. The director gets that word on every other plaque.', 'Dis à la galerie que c’est une œuvre sur la résilience. Le directeur fait graver ce mot sur une plaque sur deux.'),
    fr: { label: 'Le pied de bronze', cargo: 'le pied d’apparat en bronze', fraud: 'Ils ont moulé la bosse que le directeur a faite d’un coup de pied dans la porte de secours. Puis ils ont facturé une amélioration de la sécurité.' },
  },
  {
    label: 'The witness parrot', cargo: 'mechanical witness parrot',
    fraud: 'Every witness statement came from the same bird. It was paid per defendant.',
    payoff: line('general', 'Statement taken. The witness requests immunity and a cracker.', 'Déposition enregistrée. Le témoin demande l’immunité et un biscuit salé.'),
    fr: { label: 'Le perroquet témoin', cargo: 'le perroquet-témoin mécanique', fraud: 'Toutes les dépositions venaient du même oiseau. Il était payé pour chaque prévenu.' },
  },
  {
    label: 'The wishing fountain', cargo: 'wishing fountain',
    fraud: 'The rescue dispatcher made workers bid on evacuation priority by throwing coins into the pool.',
    payoff: line('vesper', 'Refund the coins. Make the withdrawal from the bank’s fucking account.', 'Rends les pièces. Prélève-les sur le putain de compte de la banque.'),
    fr: { label: 'La fontaine à vœux', cargo: 'la fontaine à vœux', fraud: 'Le central des secours faisait enchérir les ouvriers pour évacuer en priorité. Il fallait jeter des pièces dans le bassin.' },
  },
  {
    label: 'The model dam', cargo: 'tabletop flood barrier',
    fraud: 'They sold the working flood barrier and sent inspectors a photograph of the model.',
    payoff: line('molt', 'Keep it dry. I want the dam delivered at its current thickness.', 'Garde ça au sec. Je veux livrer la digue à son épaisseur actuelle.'),
    fr: { label: 'La digue miniature', cargo: 'la maquette de la digue anti-crue', fraud: 'Ils ont vendu la vraie digue et envoyé aux inspecteurs une photo de la maquette.' },
  },
  {
    label: 'The golden parachute', cargo: 'solid-gold parachute',
    fraud: 'It was booked as personal safety equipment. It weighs more than the safety officer.',
    payoff: line('tali', 'Tell them it opened on impact. I’ve sold worse landings as a success.', 'Dis-leur qu’il s’est ouvert à l’impact. J’ai vendu des atterrissages plus pourris comme des réussites.'),
    fr: { label: 'Le parachute doré', cargo: 'le parachute en or massif', fraud: 'Il était comptabilisé comme équipement de protection individuelle. Il pèse plus que le responsable de la sécurité.' },
  },
  {
    label: 'The break-room clock', cargo: 'break-room time clock',
    fraud: 'It punched workers out whenever the air quality alarm went off. The bad hours vanished from payroll.',
    payoff: line('molt', 'Wire it backwards. Let it clock the bastards in for the hours they stole.', 'Branche-la à l’envers. Qu’elle fasse pointer ces enfoirés pour toutes les heures qu’ils ont volées.'),
    fr: { label: 'La pointeuse de la salle de pause', cargo: 'la pointeuse de la salle de pause', fraud: 'À chaque alerte à l’air toxique, elle pointait les ouvriers en sortie. Comme ça, les heures pourries disparaissaient de la paie.' },
  },
  {
    label: 'The founder’s bust', cargo: 'marble bust of the founder',
    fraud: 'They counted the bust as the only director who stayed at his post.',
    payoff: line('general', 'Still no pulse. Payroll confirms eligibility for a second term.', 'Toujours pas de pouls. Le service de la paie confirme son éligibilité à un second mandat.'),
    fr: { label: 'Le buste du fondateur', cargo: 'le buste en marbre du fondateur', fraud: 'Ils ont compté le buste comme seul dirigeant à être resté à son poste.' },
  },
];
