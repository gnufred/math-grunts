import { line } from './exchange.ts';
import type { Exchange } from './exchange.ts';

export const launch: readonly Exchange[] = [
  job => [
    line('vesper', `We're here for the ${job.cargo}. The listing says the wreck is unoccupied.`),
    line('molt', 'The listing also says the wreck has a sunroof. That is the fucking impact hole.'),
  ],
  job => [
    line('tali', `New client. Wants the ${job.cargo}. I got us a rush bonus by telling them we're insured.`),
    line('general', 'We are insured. The policy covers one mug that says WORLD’S OKAYEST PILOT.'),
    line('vesper', 'Everyone buckle the mug in.'),
  ],
  job => [
    line('general', `Job accepted. Recover the ${job.cargo} and remain discreet.`),
    line('molt', 'Which of you put a cowbell on the thruster?'),
    line('tali', 'Nobody. That means it’s getting worse.'),
  ],
  job => [
    line('molt', `If anybody asks, I never installed the bracket for the ${job.cargo}.`),
    line('vesper', 'Perfect. We finally agree on who’s writing the invoice.'),
  ],
  job => [
    line('tali', `Good news. The ${job.cargo} is paid work. Bad news. They paid half the deposit in branded mayonnaise.`),
    line('vesper', 'Keep it cold. My ex-wife gets half the operating capital in the settlement.'),
    line('molt', 'Will she take the cans with the dents?'),
  ],
  job => [
    line('vesper', `We retrieve the ${job.cargo}, we get paid, and I want exactly one of those things to be difficult.`),
    line('general', 'Client requested the economy package. Both things will be difficult.'),
  ],
  job => [
    line('general', `First & Final wants the ${job.cargo}. The request was filed three minutes before the distress call.`),
    line('molt', 'Give me the timestamp, not the paperwork. My old pager still has the call.'),
    line('vesper', 'Send both to my cockpit. The timestamp goes on the invoice.'),
  ],
  job => [
    line('tali', `I sold the bank a white-glove retrieval for the ${job.cargo}.`),
    line('molt', 'Then keep the glove they send you. I used the last clean one to fish a tooth out of your intake.'),
    line('tali', 'My people call that a signature finish.'),
  ],
  job => [
    line('molt', `Someone asked whether the tug can take the ${job.cargo}. Of course it can. I checked the grabber myself.`),
    line('tali', 'And the release?'),
    line('molt', 'Release is a whole separate service.'),
  ],
  job => [
    line('vesper', `Bank owns the ${job.cargo}. Nobody has proved they own the path to it. That's where we make our money.`),
    line('general', 'The navigation rights were deeded to a squirrel in a sealed envelope.'),
    line('tali', 'Is the squirrel represented?'),
  ],
  job => [
    line('general', `The ${job.cargo} has been insured against theft by the salvage contractor.`),
    line('tali', 'Let me see the rate they put on me.'),
    line('general', 'They list you as preexisting exposure.'),
  ],
  job => [
    line('tali', `I asked my former team to plot the first leg to the ${job.cargo}.`),
    line('general', 'The forwarding address is a small claims court.'),
    line('tali', 'They know the area, then. I’ll plot it.'),
  ],
  job => [
    line('molt', `Leave room in the bay for the ${job.cargo}. Who stacked the fuel drums on the emergency cot?`),
    line('tali', 'Technically that’s a stretcher with brand placement.'),
    line('vesper', 'Move the fucking drums.'),
  ],
  job => [
    line('vesper', `If the bank calls, we are on our way to the ${job.cargo}. If anybody down there calls, we have room.`),
    line('general', 'I can clear seats from the inventory.'),
    line('vesper', 'Keep the seats. Clear the inventory.'),
  ],
  job => [
    line('general', `Contract includes a box to confirm the ${job.cargo} is alive on delivery.`),
    line('molt', 'Everything’s alive if you wheel it down enough stairs.'),
    line('vesper', 'Leave the box blank until we see how it lands.'),
  ],
  job => [
    line('tali', `I had to name our biggest previous client for the ${job.cargo} bid.`),
    line('vesper', 'Which deadbeat did you use?'),
    line('tali', 'This bank. It was the only name the form would autocomplete.'),
  ],
  job => [
    line('molt', `The ${job.cargo} had better pay enough for new seals. The old ones have been put back in three directions.`),
    line('general', 'That technique is documented as triangulation in the expense report.'),
    line('molt', 'Jesus. I wrote that in pencil.'),
  ],
  job => [
    line('vesper', `The ${job.cargo} is a priority retrieval. Who asked what the priority was?`),
    line('general', 'I did. The bank returned a list with itself at both ends.'),
    line('vesper', 'Good. Slide the rest of us into the middle.'),
  ],
  job => [
    line('general', `I have created a file for the ${job.cargo}. Would somebody like to give it a nicer name than Number Eight?`),
    line('molt', 'You named the last one Bernard.'),
    line('general', 'Bernard came back. I remember Bernard coming back.'),
  ],
  job => [
    line('tali', `If anyone asks about the ${job.cargo}, our specialty is difficult access in an emerging salvage market.`),
    line('molt', 'We’re flying up a sewer.'),
    line('tali', 'Yeah. It’s still emerging.'),
  ],
  job => [
    line('molt', `I cleared the tool cage for the ${job.cargo}. Watch the red wrench. It rolls.`),
    line('vesper', 'Is that my ex-wife’s wrench?'),
    line('molt', 'Depends whether she knows I fixed the grabber with it.'),
  ],
  job => [
    line('vesper', `One fee to bring back the ${job.cargo}. A separate fee to tell them what happened to it.`),
    line('tali', 'Can I sell a third tier where I tell them it happened to somebody else?'),
    line('vesper', 'Only once.'),
  ],
  job => [
    line('general', `We have permission to enter the wreck once we identify the ${job.cargo} from inside the wreck.`),
    line('vesper', 'Read that back to the intake door.'),
    line('general', 'The door has declined to be involved.'),
  ],
  job => [
    line('tali', `This time we bring back the ${job.cargo} and take the crew picture before we split the money.`),
    line('vesper', 'I know that voice. Who are you trying to convince you still have a crew?'),
    line('tali', 'Can we take it before you ask me that again?'),
  ],
];
