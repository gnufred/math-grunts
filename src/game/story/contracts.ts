import { line } from './exchange.ts';
import type { Job } from './exchange.ts';

// Facts can be read by anyone who opens the file. The closing line belongs to
// one pilot, since their reaction is part of the joke and follows every draw.
export const JOBS: readonly Job[] = [
  {
    label: 'The ice machine', cargo: 'ice machine',
    fraud: 'It was listed as a cryogenic lifeboat.',
    payoff: line('vesper', 'Tell them the passengers came out in cubes.'),
  },
  {
    label: 'The apology tape', cargo: 'executive apology tape',
    fraud: 'They recorded the apology a week before the accident.',
    payoff: line('tali', 'Charge them for on-time delivery. Clearly it was important to them.'),
  },
  {
    label: 'The banquet freezer', cargo: 'banquet freezer',
    fraud: 'The company insured its shrimp as seven hundred individual executives.',
    payoff: line('tali', 'I just promoted the shrimp. They outrank all of us.'),
  },
  {
    label: 'The emergency gong', cargo: 'emergency gong',
    fraud: 'The client classified it as a voice-operated escape pod.',
    payoff: line('molt', 'Give the gong a little tap so dispatch knows it survived.'),
  },
  {
    label: 'The panic button', cargo: 'big red panic button',
    fraud: 'The only wire from the button went to the executive bar.',
    payoff: line('molt', 'Tell dispatch to hit the button twice. I want a double.'),
  },
  {
    label: 'The spare moon', cargo: 'miniature model moon',
    fraud: 'They borrowed against the real moon, then delivered this one to the bank.',
    payoff: line('vesper', 'Put it on the dash. For once I want to own a place we wrecked.'),
  },
  {
    label: 'The pension cake', cargo: 'retirement cake',
    fraud: 'They insured the cake as a complete retirement plan. Every pension account points to the same candle.',
    payoff: line('tali', 'Put the pension in the fridge. I can sell it by the slice.'),
  },
  {
    label: 'The grief chair', cargo: 'grief chair',
    fraud: 'It was billed as therapy. Look at that. Coin slot and a stopwatch.',
    payoff: line('general', 'Session expired. The chair has billed the estate for closure.'),
  },
  {
    label: 'The golden hand dryer', cargo: 'golden hand dryer',
    fraud: 'They reported every pair of warm hands as a person safely evacuated.',
    payoff: line('vesper', 'Mark it down as a hand dryer and reopen the fucking head count.'),
  },
  {
    label: 'The morale organ', cargo: 'executive pipe organ',
    fraud: 'It played the evacuation alarm in a major key. The bank treated the lack of panic as proof nobody was in danger.',
    payoff: line('molt', 'Unplug the bellows. I’ve had all the morale I can take.'),
  },
  {
    label: 'The complaint shredder', cargo: 'complaint shredder',
    fraud: 'It sold shredded safety complaints back to the mess hall as napkins.',
    payoff: line('molt', 'Keep the napkins. I want to wipe my ass with my original suspension notice.'),
  },
  {
    label: 'The bronze foot', cargo: 'ceremonial bronze foot',
    fraud: 'They cast it from the dent the director kicked into the emergency door, then billed it as a safety upgrade.',
    payoff: line('tali', 'Tell the gallery it’s about resilience. The director gets that word on every other plaque.'),
  },
  {
    label: 'The witness parrot', cargo: 'mechanical witness parrot',
    fraud: 'Every witness statement came from the same bird. It was paid per defendant.',
    payoff: line('general', 'Statement taken. The witness requests immunity and a cracker.'),
  },
  {
    label: 'The wishing fountain', cargo: 'wishing fountain',
    fraud: 'The rescue dispatcher made workers bid on evacuation priority by throwing coins into the pool.',
    payoff: line('vesper', 'Refund the coins. Make the withdrawal from the bank’s fucking account.'),
  },
  {
    label: 'The model dam', cargo: 'tabletop flood barrier',
    fraud: 'They sold the working flood barrier and sent inspectors a photograph of the model.',
    payoff: line('molt', 'Keep it dry. I want the dam delivered at its current thickness.'),
  },
  {
    label: 'The golden parachute', cargo: 'solid-gold parachute',
    fraud: 'It was booked as personal safety equipment. It weighs more than the safety officer.',
    payoff: line('tali', 'Tell them it opened on impact. I’ve sold worse landings as a success.'),
  },
  {
    label: 'The break-room clock', cargo: 'break-room time clock',
    fraud: 'It punched workers out whenever the air quality alarm went off. The bad hours vanished from payroll.',
    payoff: line('molt', 'Wire it backwards. Let it clock the bastards in for the hours they stole.'),
  },
  {
    label: 'The founder’s bust', cargo: 'marble bust of the founder',
    fraud: 'They counted the bust as the only director who stayed at his post.',
    payoff: line('general', 'Still no pulse. Payroll confirms eligibility for a second term.'),
  },
];
