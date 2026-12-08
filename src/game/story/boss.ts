import { line } from './exchange.ts';
import type { Exchange } from './exchange.ts';

export const boss: readonly Exchange[] = [
  job => [
    line('general', `Both halves of that moon claim the ${job.cargo}. They retained joint custody of the reactor.`),
    line('vesper', 'Looks like they retained joint custody of the fucking guns too.'),
  ],
  job => [
    line('tali', `Oh god. Those two split up over the ${job.cargo}. I attended the settlement.`),
    line('molt', 'Was the settlement armed?'),
    line('tali', 'Only after the second recess.'),
  ],
  job => [
    line('general', `The moon on the left says we can have the ${job.cargo} if the moon on the right sees him give it away.`),
    line('vesper', 'Tell him we’ll make an entrance.'),
  ],
  job => [
    line('molt', `You see where the ${job.cargo} is? Between their shields. Right where you’d keep a thing you plan to fight over.`),
    line('tali', 'My ex and I just shoved the couch down an elevator shaft. Less admin.'),
  ],
  job => [
    line('vesper', `Take a good look at the ${job.cargo}. That is what five minutes of job security looks like.`),
    line('general', 'Both halves are charging their weapons. Job security is now four minutes and fifty-nine seconds.'),
  ],
  job => [
    line('general', `Request for the ${job.cargo} denied by Moon A. Request approved by Moon B, provided we shoot Moon A.`),
    line('vesper', 'Finally. A client with a clear brief.'),
  ],
  job => [
    line('vesper', `Found the ${job.cargo}. There are two signatures on the lock and two gun ports pointed our way.`),
    line('molt', 'Want me to cut the lock?'),
    line('vesper', 'Wait until the witnesses stop shooting.'),
  ],
  job => [
    line('tali', `They’re fighting over the ${job.cargo} publicly. If we take it, they can both say they surrendered it in private.`),
    line('general', 'They have both requested to be seen refusing.'),
    line('tali', 'Oh good. That’s the part I’m actually famous for.'),
  ],
  job => [
    line('molt', `The ${job.cargo} is under a gantry. Both halves put their own lock on the same bloody steel chain.`),
    line('tali', 'That chain might be the only thing they agree on.'),
    line('molt', 'That chain’s been outside for a decade. It disagrees.'),
  ],
  job => [
    line('general', `Both halves have refused to release the ${job.cargo}. Each quotes a different page of the agreement.`),
    line('vesper', 'I’ve read page six. What’s on page seven?'),
    line('general', 'Your ex-wife’s signature as a witness.'),
  ],
  job => [
    line('tali', `That thing once paid for a lap with me. Now both halves want to win the ${job.cargo} on television.`),
    line('molt', 'Did you let it win?'),
    line('tali', 'Every camera angle except the one with the finish line.'),
  ],
  job => [
    line('molt', `You see the bolts flexing around the ${job.cargo}? The moon can’t roll its eyes so it does that.`),
    line('general', 'Both halves are now flexing.'),
    line('molt', 'Yeah. It heard me.'),
  ],
  job => [
    line('vesper', `Both halves think they’re keeping the ${job.cargo}. Nobody promised them our vote.`),
    line('tali', 'I promised one of them a formal statement of support.'),
    line('vesper', 'Have them read it from a safe distance.'),
  ],
  job => [
    line('general', `The court divided the ${job.cargo} equally on a diagram. In practice both halves continue to hold the whole thing.`),
    line('molt', 'Same problem as you get with a kid and a pair of pliers.'),
    line('general', 'In this case the pliers also have a gun.'),
  ],
  job => [
    line('tali', `They’ve got the ${job.cargo} right under their guns. That’s a press position if I’ve ever seen one.`),
    line('vesper', 'Where’s the good angle?'),
    line('tali', 'Straight through the part of the picture they didn’t bother to insure.'),
  ],
  job => [
    line('molt', `Both sides have a tow socket facing the ${job.cargo}. If either one pulls, they’re coming apart again.`),
    line('general', 'That is also the finding of the marriage counselor.'),
  ],
  job => [
    line('vesper', `We’re taking the ${job.cargo} away from both parties. No one gets to use our ship as a marriage counselor.`),
    line('molt', 'I could bolt a little couch to the tug.'),
    line('vesper', 'Take the little couch off the tug.'),
  ],
  job => [
    line('general', `The ${job.cargo} is listed twice. Same serial number, two sets of initials. I can feel this from both sides.`),
    line('molt', 'You want me to read one of them for you?'),
    line('general', 'No. I wanted somebody to ask.'),
  ],
  job => [
    line('tali', `They each told a reporter they were giving the ${job.cargo} back voluntarily. I recognize that voice.`),
    line('vesper', 'What’s their next move?'),
    line('tali', 'Shoot whichever of us knows they’re lying.'),
  ],
  job => [
    line('molt', `Who suspended the ${job.cargo} between two live shields? That harness was for a fucking baby swing.`),
    line('general', 'Both halves request credit for the installation.'),
    line('molt', 'Both halves can get underneath it and hold it.'),
  ],
  job => [
    line('vesper', `Nobody fire a warning shot at the ${job.cargo}. The bank charges us for the warning and the shot.`),
    line('general', 'The moon has elected to waive its warning.'),
    line('vesper', 'Then we’ll be equally fucking efficient.'),
  ],
  job => [
    line('general', `Both halves want the ${job.cargo} for sentimental reasons. I found the full list of reasons.`),
    line('tali', 'Let me guess. One hates the other’s dog.'),
    line('general', 'The dog got the house. These are revenge reasons.'),
  ],
  job => [
    line('tali', `The ${job.cargo} is collateral. The moon hired a photographer to make it look like a wedding present.`),
    line('molt', 'I can make it look like a wedding present that fell off a truck.'),
    line('tali', 'I’d rather you did. I’ve seen the photographer’s rates.'),
  ],
  job => [
    line('molt', `The ${job.cargo} is between the halves. I can pull it once they quit pinching the cable.`),
    line('vesper', 'Nobody rush the tug. We’ll get the fucking moon to let go.'),
  ],
];
