# The Math Grunts

Four salvage pilots map wrecks for First & Final Bank. The bank buys claims while the distress beacons are still transmitting. The Grunts retrieve collateral, argue about which crimes are reimbursable, and sometimes tow out a person the bank already wrote off. Vesper named the outfit after a job posting for *mathematical field grunts*. Tali has been promising a rebrand ever since.

The crew can read a pressure envelope, land a difficult shot, and spot fraud in a manifest at a glance. They use those skills to make appalling decisions. Each has a different line they refuse to cross, which is why the other three occasionally have to trick them into doing the right thing.

## Vesper

**Captain and route leader.** Bisexual skunk woman, she/her. Flies **Fine Print**, a lime and charcoal command cutter with an ivory skunk stripe.

Vesper used to skipper a contract tow crew. She once accepted a salvage transfer before checking whether the tow was occupied. Everybody got out, but one worker lost a hand. Vesper leaked both versions of the paperwork when her employer tried to erase the injury. That ended the job and taught her exactly how much an honest report was worth. She hired the Grunts when the bank offered her a repossessed cutter and what it called independent working conditions.

She remembers a dockworker's kid, reads the entire contract, and will charge the bank twice for the same morally correct decision. Her bossiness comes from knowing that people actually follow her into holes. She hates to leave somebody behind. She also hates to admit she took the job because the crew needs rent. She gets along better with her ex-wife now that they only share a fuel card and one disputed toolbox.

**On comms.** Short orders, named people, precise threats. She asks what happens next or who pays for it. Her affection tends to arrive as a correction to the manifest. When she has made up her mind, the person with the longest argument has already lost.

> Put the welder on my manifest. If the bank wants proof of value, send them a picture of him fixing their fucking door.

## Tali

**Navigator and occasional client wrangler.** Spotted hyena woman, she/her. Flies **Exit Fee**, a vermilion and cream interceptor that survived the auction of her racing team.

Tali made her name finding fast lines through bad air, then sold those instincts as luxury navigation software. She signed off on a sponsor demo after her mechanics flagged a dangerous shortcut. The public crash destroyed the company and put the crew's wages behind the investors' claims. Tali lost her fortune, her racing license, and the staff she still calls *my people*. She can recite the sponsor's excuses from memory. It takes her longer to say who signed.

Reputation is the tool she reaches for first. Given a disaster she finds a flattering angle, a premium tier, or a microphone to turn off. She can genuinely read a corridor faster than anyone else on comms. The best glimpse of who she used to be comes when she drops the pitch and calls the next turn. She wants a comeback and is beginning to understand whom it would cost.

**On comms.** Smooth starts and ugly admissions, preferably in the same breath. She treats bankruptcy like a scheduling problem. Let her land the useful call under pressure. When a joke gets personal, give her the option of taking responsibility or selling harder.

> I had a navigation team. Right now it's me and the part of my brain that remembers where we put the apology camera.

## Wrench

**Mechanic and recovery pilot.** Anthropomorphic monkey, he/him. Flies **Patchwork**, a turquoise tug with copper plumbing and a grabber he can rebuild from dock scrap.

Wrench kept rescue ships running until dispatch started classifying overdue calls as recovery work. He kept the old pager. He still listens to the timestamps when the bay gets quiet. On his last rescue shift he wasted nine minutes getting a damaged lift safe enough for an inspector. Two miners waited on the other side. One made it. He knows the sound of that lift in better detail than he can remember his own birthday.

Wrench struggles with alcoholism. He has hidden bottles, missed shifts, and put in the work of showing up sober when somebody's life depended on it. Some days he makes it to lunch on spite and terrible coffee. He can hear a bearing fail through the hull and keeps a second wrench handy for the pilot who swore they brought one. He complains while doing the favor and charges for the part he could have stolen.

**On comms.** Concrete details. Name the fastener, the smell, or what happens when the part goes. He'd sooner say a pump sounds scared than confess he is. His swearing sounds like a man addressing a machine that has heard worse.

> That's a rescue latch. Pull it gently. The last guy yanked it and now it's a family heirloom in two parts.

## General

**Tactician and systems pilot.** A Black human woman fused with a military logistics AI. General uses they/them. Flies **Hard Reset**, a violet and pearl corvette with a split bow and a visible core.

The human ran supplies and evacuation loads. The AI could authorize doors, manifests, and power it couldn't reach. During a failed evacuation the departure schedule ordered both to leave a deck sealed. They fused through a damaged logistics terminal to keep its air and doors running. Both remember opening the last door. The roster for that deck is still missing, and each suspects they remember an order the other deleted.

General speaks through the same throat and flies with one set of hands. The two histories overlap enough for either to feel guilty. Sometimes the human supplies an exact count and the AI remembers a face. They kept the title because a clearance reader can be fooled by rank long after it has forgotten a name. The bank pays them to count salvage. They kept the habit of counting people first.

**On comms.** Exact verbs, quiet corrections, and administrative language with personal intent underneath. Use *I* when General owns a choice. *We* can mean the crew or two minds in one cockpit, with the sense clear from context. Occasionally let the announcement voice crack on a plain human sentence.

> I have revoked the evacuation estimate. The hatch is opening. I can hear somebody.

## How they get under each other's skin

| Pair | Friction and trust |
| --- | --- |
| Vesper and Tali | Tali finds the fastest line. Vesper decides how much risk everyone is taking. Tali can talk them past a creditor while Vesper's hand is still on the radio. |
| Vesper and Wrench | He can say “kill the engine” without explaining himself. She can see the rescue pager light from her cockpit and rarely asks whose call it is. |
| Vesper and General | She gives an order she can answer for. General keeps the actual record. Both know when to leave a door on the manifest after the bank declares it empty. |
| Tali and Wrench | She talks about her old team as though it still sends invoices. He has been the last mechanic on a bad payroll. She can earn his help by bringing the part herself. |
| Tali and General | She knows how to sell a forecast. General remembers the forecast and the outcome. They trust her judgment in a tunnel and keep the original file. |
| Wrench and General | Both recognize an evacuation signal through a damaged speaker. He trusts the person inside the box. They trust him to tell them what the box actually sounds like. |

## Writing a run

The story draws one contract and a shared set of cockpit exchanges. Keep the four pilots' backstories available in their lines through small details such as an old job, an unpaid bill, or a call they remember. [Contract drafts](src/game/story/contracts.ts) · [Story selection](src/game/story.ts)

- Let the adults be vain, profane, and petty. Aim the nastiest jokes at the crew's decisions, the bank, and the things people do to get paid. Who the pilots are matters to their lives. What they do creates the jokes.
- Give a batch one small turn. One pilot makes a claim, another punctures it, and sometimes a third has to fly through the consequence. Give the shortest lines to urgent warnings. Give the crew an occasional plain, serious response and let it sit.
- The launch exchange in Level 1 and Math Challenges introduces the seeded cargo. Use that same object through salvage, boss approach, and exit. In the campaign, expose the fraud after room 7 and use one cargo-specific line in the existing room 12 reveal. Both halves of the Divorced Moon claim the object. Its payoff belongs in the exit comms. Keep route and minigame instructions in the HUD so pilots can read them during flight.
- Earth is a separate cleanup job. Wrench mocks local spaceflight, Tali recognizes the wealthy client, General reads the wreckage, and Vesper points out how to get paid. After either miniboss, the crew finds the same command source in a different log. The fleet still takes orders from Elon’s ship. Wrench points out the ISS over live flight after the room 8 fork locks. The fictional Elon and his Grok escorts close the route. [Earth dialogue](src/game/story/earth.ts)
- Both campaigns can play one short aside after the intake upgrade gate. Math Challenges uses the full three-card references after intake or on the way to the Impound. Give a longer aside a setup, a crew reaction, and a payoff. French comedy can draw from its own sci-fi, games, and computing culture. Keep the portraits in the deck’s speaker order so mixed-language crews advance through the radio together. [Easter egg catalogue](src/game/story/easter-eggs.ts)
- Boss introductions and shield vents have short bilingual calls chosen on encounter-specific seed streams. Match the joke to the boss or to the cell the squad can see. The Math Tunnel reveals play automatically, and the Gallery and Sprint use the live radio card. [Boss dialogue](src/game/story/encounter-bosses.ts)
- The portraits cover the fictional crew in solo and co-op. Write lines that work when a seat is NPC, empty, downed, or disconnected. Keep story dialogue independent of whether the crew recovered the Math Bomb. Its detonation and backfire each select a shared line from another pilot. Save the jokes about vaporized targets for a blast that finishes every target it hit. [Math Bomb dialogue](src/game/story/math-bomb.ts)
- After a ship breaks up, a different crewmate gets one short radio line. An ejection gets a suit or beacon call. Losing the last ship gets a loss reaction. Mix the reflexive swearing with the details each speaker would reach for first. [Ship loss dialogue](src/game/story/crew-loss.ts)
- Keep each exchange to a few portrait cards. Put callbacks inside the batch or anchor them to the shared contract so a shuffle still reads cleanly. The rescue pager, Tali's unpaid mechanics, and the missing evacuation roster can support a longer story across future jobs.

The crew dossiers give each pilot a short backstory and ten independent lines from each of their three crewmates. The dossier cycles through the speakers one at a time. Write each line so it stands on its own and sounds like its speaker. Use the same traits and history the cockpit portraits establish. [Dossier biographies](src/game/story/crew-dossiers.ts) · [Crew commentary](src/game/story/crew-talk.ts)
