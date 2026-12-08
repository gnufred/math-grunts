import { line } from './exchange.ts';
import type { Exchange } from './exchange.ts';

// Every ending lets the pilot with something to say about this cargo return
// to the evidence from the salvage beat, even when the hand-off joke varies.
export const exit: readonly Exchange[] = [
  job => [
    line('molt', `Cargo secured. The ${job.cargo} is on the cart.`),
    job.payoff,
    line('vesper', 'Can you write it down before I start thinking that’s a bad idea?'),
  ],
  job => [
    line('tali', `I’m putting “minor wear” on the listing for the ${job.cargo}.`),
    line('general', 'I count sixteen holes.'),
    line('tali', 'Those are the previous owner’s holes. Ours are practically new.'),
    job.payoff,
  ],
  job => [
    line('general', `Receipt for the ${job.cargo} issued.`),
    line('molt', 'Did the computer just call that a success? I owe the fridge an apology.'),
    job.payoff,
  ],
  job => [
    line('vesper', `Get the ${job.cargo} strapped down. Dispatch wants to know if we use a third-party carrier.`),
    line('tali', 'Oh yeah. Gravity does most of it.'),
    job.payoff,
  ],
  job => [
    line('molt', `Someone left a price sticker on the ${job.cargo}. Three credits.`),
    line('general', 'We are charging fourteen thousand. The rest is emotional labor.'),
    job.payoff,
  ],
  job => [
    line('tali', `You ready for the hand-off? I can put a little bow on the ${job.cargo}.`),
    job.payoff,
    line('vesper', 'Beautiful. And that’ll be the only thing you say to them.'),
  ],
  job => [
    line('vesper', `The ${job.cargo} stays on the tug until the transfer clears. I’ve seen what “processing” buys at a gas station.`),
    line('molt', 'I can leave the parking brake half on. There’s a fee if I put it all the way on.'),
    job.payoff,
  ],
  job => [
    line('tali', `I can make the ${job.cargo} look magnificent in three photographs. The fourth one’s for the court.`),
    line('general', 'I want the fourth one on the front page.'),
    job.payoff,
  ],
  job => [
    line('molt', `I sanded the serial number on the ${job.cargo} until I could read it. Same one as in the bad file.`),
    line('vesper', 'Keep the dust. They’ll ask for the original.'),
    job.payoff,
  ],
  job => [
    line('general', `The ${job.cargo} is ready for delivery. The bank requests a statement of value.`),
    line('tali', 'Put it in a real voice. They used to crop mine right before I said how much it cost.'),
    job.payoff,
  ],
  job => [
    line('vesper', `Photograph the ${job.cargo} from the back too. I’m tired of being liable for a side they never look at.`),
    line('tali', 'Hold on. I know a smile that reads from behind.'),
    job.payoff,
  ],
  job => [
    line('tali', `The hand-off for the ${job.cargo} comes with a survey. I’m choosing “would not refer a friend.”`),
    line('molt', 'Were you planning to before today?'),
    line('tali', 'I was planning to get a friend.'),
    job.payoff,
  ],
  job => [
    line('molt', `Don’t give the bank my ratchet strap with the ${job.cargo}. They think a strap is a subscription.`),
    line('vesper', 'Put your name on it. If they keep it after that, I can bill it as a hostage.'),
    job.payoff,
  ],
  job => [
    line('general', `They want the ${job.cargo} delivered to the condolence entrance.`),
    line('vesper', 'Which one is that?'),
    line('general', 'Next to returns.'),
    job.payoff,
  ],
  (job, route) => [
    line('tali', `I’m putting the route on the ${job.cargo} receipt. ${route === 'pressure' ? '“Express delivery.”' : '“Scenic conveyance.”'}`),
    line('vesper', 'Add a line for what we actually saw.'),
    job.payoff,
  ],
  job => [
    line('vesper', `General, send the picture of the ${job.cargo} and the busted paperwork in the same envelope.`),
    line('general', 'Then they have to mark the evidence received to release the payment.'),
    job.payoff,
  ],
  job => [
    line('molt', `I’m checking the bolts on the ${job.cargo} before it goes to the bank. I want it to last through at least one meeting.`),
    line('tali', 'I could sell an extended warranty for the second meeting.'),
    job.payoff,
  ],
  job => [
    line('general', `The bank has acknowledged custody of the ${job.cargo}. They addressed us as “the parties on location.”`),
    line('vesper', 'Put our names on the bill. They can learn to spell them.'),
    job.payoff,
  ],
  job => [
    line('tali', `I’m sending the ${job.cargo} report from my own address this time. Nobody gets to say a member of my team wrote it.`),
    line('molt', 'You got a subject line?'),
    line('tali', 'I got two. One with my name and one with their problem.'),
    job.payoff,
  ],
  job => [
    line('vesper', `Put the ${job.cargo} where they can see it from the car park. I’m done explaining how big our little favor was.`),
    line('general', 'I found a spot marked RESERVED FOR GRATITUDE. It has never been used.'),
    job.payoff,
  ],
  (job, route) => [
    line('molt', `${route === 'pressure' ? 'Heard the pressure drop on the way out.' : 'The bypass smells a bit better from this side.'} Can somebody make sure the ${job.cargo} has a tag?`),
    line('tali', 'I left room in the remarks field. I know. That’s new for me.'),
    job.payoff,
  ],
  job => [
    line('general', `The transfer slip for the ${job.cargo} asks whether any corrective action was taken.`),
    line('molt', 'I could take a corrective action right on that clipboard.'),
    job.payoff,
  ],
  job => [
    line('tali', `Client says the ${job.cargo} looks better than expected. I used to hear that right before people handed me a trophy.`),
    line('vesper', 'Your trophy is cash this time. You can hand some of it to the people who got you here.'),
    job.payoff,
  ],
  job => [
    line('vesper', `Drop the ${job.cargo}, collect the money, get the tug home before Molt has to hit it with the good wrench.`),
    line('molt', 'Home’s fine. Is the kettle still in it?'),
    line('general', 'Located. Retained. I made room.'),
    job.payoff,
  ],
];
