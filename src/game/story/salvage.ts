import { line } from './exchange.ts';
import type { Exchange } from './exchange.ts';

// Every version uncovers the same job fact. Route reactions describe the leg
// we just flew, while the bomb is still an optional pickup farther ahead.
export const salvage: readonly Exchange[] = [
  (job, route) => [
    line('molt', `I found paperwork for the ${job.cargo}. ${job.fraud}`),
    line('vesper', route === 'pressure' ? 'We nearly died skipping a toll booth. I’m really starting to respect these people.' : 'It puts our little tax problems in perspective. Get the bomb out of the bin.'),
  ],
  job => [
    line('general', `Cargo irregularity detected. ${job.fraud}`),
    line('tali', 'That’s the trick. If you type “irregularity” instead of “fraud,” it lets you submit the form.'),
  ],
  job => [
    line('tali', `I found out what’s special about the ${job.cargo}. ${job.fraud}`),
    line('molt', 'Know what’s special about that bomb? The safety is a little sticker with a thumbs-up.'),
  ],
  job => [
    line('molt', `Before you touch the bomb, read this. ${job.fraud}`),
    line('vesper', 'Those are the cargo notes. What does the bomb say?'),
    line('molt', 'Understanding Is Assumed.'),
  ],
  (job, route) => [
    line('vesper', `All that for the ${job.cargo}. ${job.fraud}`),
    line('general', route === 'pressure' ? 'The shortcut was included in the premium liability waiver.' : 'The bypass is billed in miles. Flying it safely was a costly mistake.'),
  ],
  job => [
    line('tali', `I worked it out. ${job.fraud}`),
    line('molt', 'You can do fraud in your head, but you need me to set the clock on the microwave.'),
    line('tali', 'The microwave never taught me to believe in myself.'),
  ],
  job => [
    line('vesper', 'The claim file has a sealed page. General, call it a duplicate and open it.'),
    line('general', job.fraud),
    line('vesper', 'Now make it an actual duplicate. Keep one off the bank’s server.'),
  ],
  (job, route) => [
    line('tali', route === 'pressure' ? 'There was a goose in the express lane. I fucking hate priority boarding.' : 'The food court had one printer and a grease fire’s worth of optimism.'),
    line('molt', job.fraud),
    line('tali', 'Next time remind me to read the cargo file before I pitch a premium experience.'),
  ],
  job => [
    line('molt', 'The claim slip was folded under this washer. Somebody wanted it to rattle.'),
    line('general', job.fraud),
    line('molt', 'Put it back under the washer when you’re done. I want the next bastard to hear it.'),
  ],
  job => [
    line('general', 'The approved version of the claim describes an administrative correction.'),
    line('tali', job.fraud),
    line('general', 'I have placed the unapproved version above it so dispatch has to scroll past.'),
  ],
  job => [
    line('tali', 'Whoever sold this used my old pitch deck. Come read the notes they left in it.'),
    line('vesper', job.fraud),
    line('tali', 'I hate that I know exactly which slide this would go on.'),
  ],
  job => [
    line('molt', job.fraud),
    line('tali', 'You said that in the same voice you use for “the good bolt’s gone.”'),
    line('molt', 'It’s the same voice. Time to look for what else they took out.'),
  ],
  job => [
    line('vesper', 'Tali, read me the version you’d give your crew before takeoff.'),
    line('tali', job.fraud),
    line('vesper', 'That’ll do. Read that version first next time.'),
  ],
  job => [
    line('general', 'File valid. Signature valid. I have mixed feelings about the category called valid.'),
    line('molt', job.fraud),
    line('general', 'I have one feeling about it now.'),
  ],
  (job, route) => [
    line('molt', route === 'pressure' ? 'That little hum since the shortcut? The relay is still catching up.' : 'The bypass had a nice steady hum. I could live with that for another mile.'),
    line('vesper', job.fraud),
    line('molt', 'Leave that page up. I need something more aggravating than the relay.'),
  ],
  job => [
    line('tali', 'The sponsor notes are in the margin. “Put a bigger picture here.”'),
    line('general', job.fraud),
    line('tali', 'I used to put a picture of myself over whatever sentence they meant.'),
  ],
  job => [
    line('general', 'The only original document is stapled to the back of the error report.'),
    line('vesper', job.fraud),
    line('general', 'I can preserve the error.'),
  ],
  job => [
    line('molt', 'There’s a bomb on the conveyor. The label says to show your work.'),
    line('general', job.fraud),
    line('molt', 'I meant on the bomb. You can’t just show me this shit every time I read a warning label.'),
  ],
  job => [
    line('vesper', 'They sent the signed copy to the wrong inbox. Read it before they learn how to recall a message.'),
    line('tali', job.fraud),
    line('vesper', 'Good. In a minute it’ll have been sent to four inboxes.'),
  ],
  job => [
    line('tali', 'There’s a zero in the field marked reputational cost. I wouldn’t have put a zero.'),
    line('molt', job.fraud),
    line('tali', 'Yeah. I would’ve put “pending.” I have grown just enough to know that.'),
  ],
  (job, route) => [
    line('general', route === 'pressure' ? 'The route log says Pressure Line. The bank entered it as no delay anticipated.' : 'The route log says Flood Bypass. The bank entered it as an elective detour.'),
    line('vesper', job.fraud),
    line('general', 'I have started a second log for what happened.'),
  ],
  job => [
    line('molt', 'Feel that bump? That’s the conveyor catching on a drawer full of paper.'),
    line('tali', job.fraud),
    line('molt', 'Keep the paper. We can shim a loose drawer with something cheaper.'),
  ],
  job => [
    line('vesper', 'Can we put a price on what they did?'),
    line('general', job.fraud),
    line('vesper', 'No, you’re right. Put a name on it first.'),
  ],
  job => [
    line('general', 'There is a field marked “reason for correction.” It permits one hundred and twenty characters.'),
    line('tali', job.fraud),
    line('general', 'It also takes attachments. I have made a folder.'),
  ],
];
