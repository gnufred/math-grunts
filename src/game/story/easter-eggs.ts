import type { PilotId, StoryLine } from '../../shared/model.ts';
import { pick } from '../random.ts';
import type { Random } from '../random.ts';
import { line } from './exchange.ts';

type Cards = readonly [string, string, string];

interface EasterEggDeck {
  readonly speakers: readonly [PilotId, PilotId, PilotId];
  readonly en: Readonly<Record<string, Cards>>;
  readonly fr: Readonly<Record<string, Cards>>;
}

// Keys identify the references for writers. Each reply follows the speaker order above its deck.
// French draws from its own material. The room still shares the cast and the advance sequence.
export const EASTER_EGGS: readonly EasterEggDeck[] = [
  {
    speakers: ['molt', 'general', 'vesper'],
    en: {
      'apollo-13-scrubber': [
        'Round port. Square scrubber. Same goddamn connector family, according to the box.',
        'The emergency manual lists a plastic bag and tape under Flight Hardware.',
        'Charge them for the bag. It’s doing more work than the account manager.',
      ],
      'outer-wilds-autopilot': [
        'Nav drew a lovely straight line through the sun. I could warm my hands on the display.',
        'Collision avoidance was deferred until the next launch.',
        'Put a curve in it and bill them for the scenic route.',
      ],
      'red-dwarf-toaster': [
        'The toaster asked if I wanted a crumpet while the galley was depressurizing.',
        'It classifies a casualty as an unserved customer.',
        'Put it on night watch. Something here should answer the rescue pager.',
      ],
      'ftl-venting-boarders': [
        'The simulator says vent every room between us and the boarders. The cook’s in the middle.',
        'According to the scenario, the cook is a consumable.',
        'Close the fucking hatches. Who’s making breakfast when the scenario ends?',
      ],
      'firefly-compression-coil': [
        'I can fix the drive with the galley’s compression coil. It’ll cost us the kettle.',
        'The kettle’s serial number is on our airworthiness certificate.',
        'Boil the water first. I want bad news with coffee.',
      ],
      'farscape-living-ship': [
        'Some prick sold the salvage office a ship with a pulse. Guess who gets to change its oil.',
        'The pilot says it needs a vet.',
        'Put the vet on the manifest. Pay the ship the tow fee.',
      ],
      'silent-running-garden-drones': [
        'The three deck drones have put the herb pots on a separate power circuit.',
        'They disconnected the admiral’s memorial fountain to do it.',
        'Keep the basil. The admiral can dry out.',
      ],
      'event-horizon-distress-beacon': [
        'That salvage film has a dead crew and a drive you can hear through your fillings.',
        'The commissioning report describes it as a shorter trip.',
        'Whoever wrote that report can ride up front.',
      ],
      'the-expanse-coffee-bulb': [
        'I fixed the crash couch. Tali wants the spare straps for her coffee bulb.',
        'She lists caffeine as a flight-critical fluid.',
        'Strap her to the coffee. We’ve got places to be.',
      ],
      'stargate-iris-remote': [
        'Some genius gave the round gate an iris and sold the crews the remote separately.',
        'Our bank card opens it. It charges on both sides.',
        'Throw the card through first. They can rescue their own collateral.',
      ],
    },
    fr: {
      'mars-express-sauvegarde': [
        'J’ai vu Mars Express. J’aimerais bien qu’on me restaure d’une sauvegarde après une nuit de merde.',
        'Je peux te rendre la nuit ou le trou de mémoire. Les deux sont dans le même fichier.',
        'Rends-lui son tour de garde. Ça a dû sauter aussi.',
      ],
      'peritel-couleur': [
        'J’ai trouvé une Péritel derrière l’écran. Pour avoir les couleurs, faut pencher le vaisseau.',
        'Le manuel appelle ça le réglage de l’assiette.',
        'Remets-nous à plat. Je préfère crever en noir et blanc.',
      ],
      'ariane-convertisseur': [
        'Le vieux convertisseur affiche moins trente-deux mille quand je pousse la manette.',
        'Les gens d’Ariane ont un mot pour ça. Le rapport en prend un peu plus.',
        'Bloque-moi la manette avant le chapitre avec les photos.',
      ],
      'minitel-3615-depannage': [
        'Pour dépanner ce foutu terminal, la notice me dit de faire le 36 15.',
        'Nous sommes à vingt francs la minute depuis que tu as dit allô.',
        'Raccroche et passe-moi le tournevis. À ce prix-là, j’apprends sur le tas.',
      ],
      'la-planete-sauvage-bocal': [
        'Dans La Planète sauvage, les géants font des expériences sur les petits et appellent ça de l’éducation.',
        'J’ai relu le contrat de formation de la banque. On doit rendre le bocal.',
        'Garde le bocal. On va leur facturer la consigne.',
      ],
    },
  },
  {
    speakers: ['general', 'molt', 'tali'],
    en: {
      'cache-invalidation-count': [
        'I found two defects in the salvage count. It kept the old total, renamed the crates, and skipped crate zero.',
        'That’s three. I’ve got all day if you want to go round again.',
        'Put the third one on the warranty. The bank never looks there.',
      ],
      'rubber-duck-debugging': [
        'I explained the nav bug to a rubber duck. On the second pass I realized it had the better chair.',
        'That’s my diagnostic duck. It’s on break till your apology clears.',
        'Can I book it for the investor call? It can look at a chart without asking to be CEO.',
      ],
      'vim-flight-log': [
        'The log is open in a modal editor. I have reached the phase where every key makes more log.',
        'I can get you out for twenty credits. Forty if you want to keep your last sentence.',
        'Save my version. I’ve billed this as a workshop.',
      ],
      'time-zone-invoice': [
        'Your tow crossed midnight twice. The bank wants both local dates.',
        'I’ve got one alarm clock and it shorts out at the equator.',
        'Bill two late fees. Both mornings were fucking awful.',
      ],
      'binary-amp-riddle': [
        'Riddle. One plus one is written as ten. What base are we in?',
        'Base two. If the charger says ten amps like that, I’m putting it in the bin.',
        'Hold the bin. I already put ten times the power on the box.',
      ],
      'null-coffee': [
        'My coffee lookup returned null. Your machine printed zero cups served.',
        'Zero means it’s empty. Null means I took the pot out to wash it.',
        'We can sell the same cup twice if I put Mystery on one receipt.',
      ],
      'deadlock-at-the-winch': [
        'The tug owns the ladder and wants the winch. The lift owns the winch and wants the ladder.',
        'Neither’s taking either until somebody gives me back my fucking spanner.',
        'Fine. The spanner gets the deciding vote.',
      ],
      'git-detached-head': [
        'The maintenance report ends with “detached HEAD.”',
        'That’s a Git problem until I find an empty helmet.',
        'Send it to software. Their incident forms have fewer boxes for fluids.',
      ],
      'floating-point-wages': [
        'The computer added ten tenths of a credit and came up a hair short of one.',
        'Ask it where it put the rest. There’s a washer in my pay packet doing the same thing.',
        'Round up when they pay us. Keep the full decimal when I pay him.',
      ],
      'race-condition-dock': [
        'Two processes booked the last dock at the same instant. Both have a receipt.',
        'The dock has one clamp. Let the receipts fight over who gets the unsecured end.',
        'Call it shared ownership. Charge the ship in back for the view.',
      ],
    },
    fr: {
      'excel-conteneur-date': [
        'J’ai ouvert le manifeste dans Excel. Le conteneur 1-3 est devenu le premier mars.',
        'Déjà que j’en chie pour souder une fissure, je vais pas souder une date.',
        'Vends-le en février. Je veux qu’on soit payés avant qu’il existe.',
      ],
      'openoffice-pare-feu': [
        'La procédure française demande un pare-feu. Quelqu’un a installé OpenOffice.',
        'Avec le poids des mises à jour, je peux peut-être coincer la porte coupe-feu.',
        'Parfait. On vend le tableur au mètre carré.',
      ],
      'guichet-zero': [
        'Devinette. Qu’est-ce qui a trois guichets, numérotés de zéro à deux, et t’envoie quand même au trois ?',
        'Un bâtiment dessiné par un développeur et livré par ton assureur.',
        'Le trois, c’est les réclamations. Fallait prendre rendez-vous.',
      ],
      'methode-rache': [
        'La livraison suit la méthode R.A.C.H.E. Sur le planning, tout va bien.',
        'C’est du scotch par-dessus du scotch qui a pris feu.',
        'Présente-le en deux couches. On en a facturé trois.',
      ],
      'hotline-f5': [
        'Le support a facturé deux touches pour F5.',
        'Ces cons ont tapé F puis cinq ?',
        'Chut. À ce tarif-là, on peut leur vendre Échap au poids.',
      ],
    },
  },
  {
    speakers: ['tali', 'vesper', 'molt'],
    en: {
      'alien-cat-carrier': [
        'I watched Alien again. The cat gets a carrier and a seat on the way out. What’s its agent’s number?',
        'It was on the manifest. That’s how you get a seat.',
        'Couldn’t get it to sign the rescue form. Best passenger we ever had.',
      ],
      'galaxy-quest-chompers': [
        'I paused Galaxy Quest to look for a maintenance hatch in the corridor that bites.',
        'They built it from a TV script. That’s the sort of thing that happens when nobody reads the work order.',
        'There’ll be a hatch. Some bastard had to go in and grease the teeth.',
      ],
      'andor-prison-floor': [
        'The prison floor in Andor was the only equipment management ever bothered to service.',
        'Could’ve paid the people standing on it.',
        'Have you seen our sockets? The bank hasn’t even committed to the electric floor.',
      ],
      'severance-break-room': [
        'I like Severance. An entire other person takes your meetings and you keep the parking spot.',
        'Give the other person your raise. They’re the one doing your shit.',
        'Give them your chair first. I’ve seen how you sit when you’re lying.',
      ],
      'battlestar-survivor-count': [
        'Battlestar kept the number of people left on a whiteboard. Even when the number was ugly.',
        'Put a name next to every change. I want someone to answer for it.',
        'Bolt the bloody board down first. Ours loses people in hard turns.',
      ],
      'babylon-5-customs': [
        'Babylon 5 has customs and a bar on the same station. I see a sales funnel.',
        'Customs is for waiting. The bar is for forgetting why you’re waiting.',
        'Put the fuel gauge in the bar. I want to forget that too.',
      ],
      'futurama-bureaucrat-limbo': [
        'Futurama ranks its bureaucrats. How do you think I’d place?',
        'File one claim correctly before you ask about the podium.',
        'If there’s a limbo bar, we’ve been practicing under the sink.',
      ],
      'the-martian-condiment-budget': [
        'I put a ticket for The Martian under agricultural training. The bank wants to know what we learned.',
        'He ran out of ketchup. Get more ketchup.',
        'I can grow the potatoes or fix this pump. They’ve given me the same bucket for both.',
      ],
      'contact-spare-machine': [
        'The one with the spare machine in Hokkaido got me thinking. We should have secret backup funding.',
        'Try secret backup wages. Tell the crew where they are.',
        'We couldn’t afford a spare chair. I’d like the budget for two bolts and a fairly firm cushion.',
      ],
      'arrival-circular-writing': [
        'In Arrival the aliens put everything in circles. Think of the invoices. Nowhere to put a due date.',
        'Put it in the middle. People live on the money you owe them.',
        'My supplier already uses the circle. We go round it every time I ask where the pump is.',
      ],
    },
    fr: {
      'le-visiteur-du-futur-indemnite': [
        'J’ai revu Le Visiteur du futur. Le type revient empêcher des conneries et personne lui rembourse le trajet.',
        'Fais-lui signer le bon avant qu’il y ait un trajet.',
        'Qu’il passe aussi lundi dernier. J’ai oublié le filtre.',
      ],
      'ovnis-bureau': [
        'J’ai regardé OVNI(s). Tu mets une chemise marron et un bureau devant la soucoupe, et ça devient un dossier d’État.',
        'Laisse la soucoupe au témoin. Garde la chemise.',
        'Moi je veux le téléphone à cadran. Quand tu raccroches, il a la décence de fermer sa gueule.',
      ],
      'les-maitres-du-temps-micro': [
        'Dans Les Maîtres du temps, le gosse parle à un micro qui a un nom. C’était du lien client avant l’heure.',
        'Le micro lui dit où aller pour survivre. Essaie ça sur tes clients.',
        'Mon micro aussi a un nom. Sale Merde, quand il grésille.',
      ],
      'code-lyoko-scanner': [
        'J’ai rematé Code Lyoko. Leur scanner envoie des gamins dans un ordi. Le nôtre mange les agrafes.',
        'Appelle-moi quand le nôtre rendra les originaux.',
        'Il les rend en confettis. J’ai appelé ça le mode festif.',
      ],
      'h2g2-serviette-vf': [
        'J’ai revu H2G2 en VF. La serviette a plus servi que toute ma formation en gestion de crise.',
        'La serviette peut absorber quelque chose.',
        'La formation aussi. J’ai imprimé le classeur sur du papier buvard.',
      ],
    },
  },
  {
    speakers: ['vesper', 'tali', 'general'],
    en: {
      'elite-docking-waltz': [
        'There’s a waltz coming through approach control. Who bought the docking upgrade?',
        'Six seconds of classical music hides three metres of bad alignment.',
        'I will credit the orchestra with docking and bill the conductor for the scrape.',
      ],
      'descent-six-degrees': [
        'Which way is up in this mine, Tali?',
        'The controls have six degrees of freedom. Pick one to apologize for.',
        'The insurer has identified pilot error in all six.',
      ],
      'mass-effect-mako': [
        'Tell me the surface you’re aiming for before you point the ship at it.',
        'In the sim I took an armored truck up a cliff by driving mostly on the headlights.',
        'I have amended your license to include masonry.',
      ],
      'homeworld-salvage-corvettes': [
        'We came for loose salvage. I saw you looking at that cruiser.',
        'What if it came loose when a few small tugs got emotionally attached?',
        'Our manifest has room under Tug Accessories. Their manifest has very little to say about it.',
      ],
      'eve-spreadsheet-hangar': [
        'You put the fuel money into an orbital corporation?',
        'We own the rights to a cubic kilometre of hangar space and a spreadsheet that moves.',
        'The spreadsheet has hit its target. The hangar has not been built.',
      ],
      'kerbal-staging': [
        'Who put the engine and the parachute on the same stage?',
        'I did. The little green test pilot made it look like a party trick.',
        'The parachute has filed a flight plan. The cabin is waiting for its turn.',
      ],
      'wing-commander-cat-suit': [
        'There are tufts of fur in the intake. Somebody’s going to turn that into a war with cats.',
        'I used to buy their simulator tapes. The angry cat never had to pitch the sponsor.',
        'The fur is synthetic. The sponsor already bought the enemy uniform.',
      ],
      'no-mans-sky-discovery-upload': [
        'Why does the chart say Tali’s Commission in every system?',
        'I scanned one flat rock and uploaded it as an ecosystem. It was good for my numbers.',
        'I have classified the commission as a native parasite.',
      ],
      'flight-simulator-meigs': [
        'Nav sent us to a strip off Chicago. There are great big Xs in the runway.',
        'My old flight sim started here. Airports used to outlive their manuals.',
        'Ground clearance denied in 2003. The copy on disk has appealed.',
      ],
      'freelancer-trade-lane': [
        'Somebody cut the trade lane. We’re two rings from the exit.',
        'I sold their fast pass while we were still coasting. Interruption pays commission too.',
        'The regulator calls it congestion. The pirate calls it the first installment.',
      ],
    },
    fr: {
      'flashback-holocube': [
        'J’ai trouvé un holocube qui dit ton nom. Il est à toi ?',
        'Si c’est moi qui me parle avec une coupe de 1992, mets le son.',
        'Il conseille Titan. J’ai déjà trois notes de frais en attente pour ce trajet.',
      ],
      'another-world-bassin': [
        'Pourquoi cette simulation commence au fond d’un bassin ?',
        'C’était un accident de labo. La physique a fait le générique à la place du type.',
        'La physique a été payée. Le maître-nageur attend depuis 1991.',
      ],
      'captain-blood-pictogrammes': [
        'La douane me répond avec trois pictogrammes. Salut, danger et un truc avec une patte.',
        'J’ai joué à Captain Blood. Renvoie poliment le pictogramme de la thune.',
        'Bonjour confirmé. Au taux en vigueur, il nous reste à payer Au revoir.',
      ],
      'adibou-gateau': [
        'Qui a mis un potager sur mon écran de navigation ?',
        'Le programme vient d’un CD d’Adibou. Attends que j’aie fini mon gâteau.',
        'J’ai classé le monstre qui le mange parmi les frais de repas.',
      ],
      'xcom-quatre-vingt-quinze': [
        'Ton simulateur affiche 95 %. Tu le prends, ce tir ?',
        'À XCOM, c’est la probabilité d’insulter l’écran avant la fin du tour.',
        'Les cinq autres pour cent sont consacrés au chargement de la sauvegarde.',
      ],
    },
  },
  {
    speakers: ['general', 'vesper', 'molt'],
    en: {
      '2001-lip-reading': [
        'The ship can read lips through the soundproof glass. We hold meetings in there.',
        'Tonight we meet behind a dirty windscreen.',
        'Finally. A maintenance strategy built around my strengths.',
      ],
      'wargames-idle-terminal': [
        'I ran the war game. The terminal achieved the best result when I left it idle.',
        'Book the room for the whole weekend.',
        'I’ll put the kettle in standby. It has a better chance of getting a medal than I do.',
      ],
      'blade-runner-tortoise': [
        'Your insurer wants me to ask what you’d do with a tortoise on its back in extreme heat.',
        'Turn it over. Ask me the next question while I look for shade.',
        'Log a rescue. It’s the first customer we’ve had with its own heat shield.',
      ],
      'star-trek-transporter-double': [
        'The transporter service printed two boarding passes for the same person.',
        'Get both of them on board. We’ll sort the billing after.',
        'Ask which one remembers where I left the wrench. That’s the one who gets the aisle.',
      ],
      'ghost-in-the-shell-natural-oil': [
        'The little maintenance crawler submitted a requisition for natural oil. It underlined “natural.”',
        'Sign it. Next diagnostic I’ll ask how it takes its coffee.',
        'Give it the good can. It’s the only bastard down here that puts a funnel back.',
      ],
      'tron-light-cycle-wall': [
        'That courier made a right-angle turn. The software generated a wall behind it.',
        'Who signed off on a van that makes its own barricades?',
        'Somebody who charges us for road maintenance.',
      ],
      'robocop-liability': [
        'The police robot warranty defines the customer as the building owner.',
        'Then who’s the person in the armor?',
        'According to the job sheet, he’s the bit you have to send away for.',
      ],
      'moon-lunar-hire': [
        'The lunar hire has six months left. Every time I check their record, they have six months left.',
        'Open the personnel drawer. Count the spare uniforms.',
        'Bastards left a fresh welcome pack in every pocket.',
      ],
      'check-digit-riddle': [
        'Riddle. I ride on the end of a crate number. I can tell you one mark changed, and I can’t tell you where.',
        'A check digit. I want one on every crate.',
        'We’ve been using my thumbprint. It changes whenever I fix the vice.',
      ],
      'self-test-certificate': [
        'The replacement controller passed its self-test. A passing result requires the sensor to be unplugged.',
        'Plug it in. I want to know what it thinks with evidence.',
        'It printed a second certificate for the cable. Now the cable can sign off on the fire.',
      ],
    },
    fr: {
      'linky-deux-occupants': [
        'Le compteur Linky détecte deux occupants pour le cockpit de Hard Reset.',
        'Tu comptes pour un siège. La chaise est à toi.',
        'Dis-leur que l’IA tourne sur la multiprise. Ils peuvent refacturer la rallonge.',
      ],
      'le-gendarme-et-les-extraterrestres-huile': [
        'Rapport d’expertise. L’inconnu boit de l’huile et sonne creux quand on le tape.',
        'Fais-lui un badge de la gendarmerie. Je veux voir sa tête au péage.',
        'Donne-lui mon bidon. S’il survit au fond, je l’embauche.',
      ],
      'captcha-navette': [
        'Le guichet me demande de cocher tous les carrés avec une navette. J’ai reconnu la nôtre.',
        'Coche aussi celui avec le pare-chocs. Tu vois la bosse ?',
        'Appelle ça du relief. C’est la seule pièce qu’ils ont pas déjà passée en épave.',
      ],
      'encarta-cd-rom': [
        'J’ai trouvé Encarta sur CD-ROM. Le chapitre sur les accidents s’arrête avant la livraison de notre vaisseau.',
        'Rajoute notre dossier. Il reste de la place.',
        'Le CD est gravé. Si tu veux, je peux écrire la suite au feutre dessus.',
      ],
      'zero-numero-de-serie': [
        'Le formulaire interdit la lettre O dans le numéro de série. Le fabricant a frappé un zéro avec un O.',
        'On a des photos. Envoie-les.',
        'Le site les veut plus légères. Je peux limer le zéro.',
      ],
    },
  },
  {
    speakers: ['tali', 'molt', 'general'],
    en: {
      'doom-pressure-gauge': [
        'I got a tiny marine running on the pressure gauge. Want to see him shoot the numbers off?',
        'That’s the one gauge I read before choosing between a wrench and a stretcher.',
        'The leak has already beaten your high score.',
      ],
      'portal-long-fall-boots': [
        'I got some spring boots off a test lab. They call them mandatory footwear.',
        'I saw their test chamber. The bloody floor is on the wall.',
        'The boots passed inspection. The warranty ends wherever the feet arrive.',
      ],
      'half-life-microwave': [
        'I played that Black Mesa game. Everybody talks about the microwave like it was the experiment.',
        'I’ve killed a microwave and started a corporate disaster on two separate shifts.',
        'Your file records both under Unscheduled Heating.',
      ],
      'prey-third-mug': [
        'We started with two mugs. I turned around and there were three. I think the third has resale value.',
        'Put it down. If it’s our mug it’ll have a crack where I threw it at the pump.',
        'The third mug is labeled Property of Third Mug.',
      ],
      'dead-space-locker-loot': [
        'In that mining ship game you can kick a locker and it gives you money.',
        'Tried it on payday. Hurt my boot, hurt the locker, got a warning.',
        'I have reclassified the warning as a common drop.',
      ],
      'hardspace-suit-lease': [
        'I spent the evening paying off an imaginary salvage loan. It felt good to see the number go down.',
        'That game charges you for the air in the suit. I turned it off and checked my actual paycheck.',
        'I see why you went back to the imaginary loan.',
      ],
      'subnautica-pda': [
        'My survival PDA keeps telling me I’m the most qualified person. I want that in a pitch.',
        'The puddle under your seat has new life in it. Start there.',
        'Its emergency contact has already been updated to Tali.',
      ],
      'factorio-belt-loop': [
        'The factory sim wants me to build a single tidy belt.',
        'You put a loop under a loop, and you’re delivering bolts to the place that makes bolts.',
        'Production has stabilized. The bolts have become the transport sector.',
      ],
      'oxygen-not-included-washroom': [
        'I started the colony sim with oxygen and a visionary floor plan.',
        'How many shits did the floor plan take before you built a toilet?',
        'I have read the evacuation notes. Four.',
      ],
      'system-shock-audio-logs': [
        'The space station had a mainframe and a hundred voice logs. I went in with one idea for a podcast.',
        'Make the intro short. I’ve only ever heard the first ten seconds of a distress call.',
        'I found a sponsor. They want the distress call to open with their promo code.',
      ],
    },
    fr: {
      'omikron-bowie': [
        'Dans Omikron y a un concert de Bowie. On pourrait proposer un artiste plus abordable.',
        'On a déjà du son en live. Le ventilateur tape juste avant de prendre feu.',
        'Deux places vendues. Ce sont les deux personnes qui ont appelé les pompiers.',
      ],
      'micro-kids-vhs': [
        'J’ai appris une combine de pilotage sur une VHS de Micro Kid’s.',
        'Mets sur pause. Je veux le numéro de la soluce avant la pub.',
        'La cassette était déjà en retard. Le rembobinage figurait dans les intérêts.',
      ],
      'tintin-damier-lune': [
        'J’ai vendu le damier rouge et blanc comme un hommage à Tintin.',
        'J’ai peint ça pour que tu voies les tôles qui manquent.',
        'Le client demande si les trous sont d’origine. Je leur ai donné un numéro de page.',
      ],
      'telecarte-forfait-secours': [
        'J’ai retrouvé une télécarte. On pourrait lancer un forfait de secours avec ça.',
        'Le téléphone attend encore une ligne. Pour l’instant je cale la prise avec ta carte.',
        'Le forfait inclut donc la stabilité de la connexion.',
      ],
      'les-sentinelles-de-l-air-piscine': [
        'Dans Les Sentinelles de l’air, y a un vaisseau sous la piscine. J’ai vendu le même dispositif à un bailleur.',
        'Si le toit s’ouvre, c’est à cause du joint que t’as refusé de payer.',
        'Le bailleur réclame une terrasse avec vue sur son dégât des eaux.',
      ],
    },
  },
];

// These one-card riffs fit between the first upgrade gate and the patrol.
const FLIGHT_ASIDES = [
  line('vesper', 'The simulator bills for crashes. At least it finally feels real.',
    'Le simulateur facture les crashs. Enfin un truc réaliste.'),
  line('vesper', 'They sold the gate and the remote separately. Of course they did.',
    'Ils ont vendu la porte et la télécommande à part. Évidemment.'),
  line('vesper', 'If the autopilot aims at the sun again, invoice it for heating.',
    'Si le pilote auto vise encore le Soleil, facture-lui le chauffage.'),
  line('tali', 'My navigation software bills by the turn. Curves were a fucking gold mine.',
    'Mon logiciel facturait au virage. Les courbes, c’était une putain de mine d’or.'),
  line('tali', 'Round up when they pay us. Keep the decimals when I pay them.',
    'Arrondis quand ils nous paient. Garde les virgules quand c’est moi qui raque.'),
  line('tali', 'Excel changed the cargo into a date. Can I charge rent by the month?',
    'Excel a changé la cargaison en date. Je peux facturer au mois ?'),
  line('molt', 'Round port. Square plug. Same goddamn connector family, says the box.',
    'Prise ronde. Fiche carrée. Même putain de gamme, d’après la boîte.'),
  line('molt', 'Null coffee means I took the pot out. Zero coffee means you owe me.',
    'Café introuvable, j’ai pris la cafetière. Zéro café, tu m’en dois un.'),
  line('molt', 'The debug duck has a lanyard. It’s management now.',
    'Le canard en plastique a un badge. Il est passé cadre.'),
  line('general', 'The flight log opens in Vim. We live here now.',
    'Le journal s’ouvre dans Vim. Nous habitons ici désormais.'),
  line('general', 'Two processes booked one dock. Both have receipts. Neither has a berth.',
    'Deux réservations, un quai. Deux reçus. Toujours pas de place.'),
  line('general', 'The flight computer passed its own audit. It was also the auditor.',
    'L’ordinateur de bord a réussi son audit. Il s’est audité lui-même.'),
];

export function flightAside(random: Random): StoryLine | undefined {
  return random() < 0.6 ? pick(random, FLIGHT_ASIDES) : undefined;
}

export function getEasterEgg(random: Random): StoryLine[] {
  const { speakers, en, fr } = pick(random, EASTER_EGGS);
  const english = pick(random, Object.values(en));
  const french = pick(random, Object.values(fr));
  return speakers.map((speaker, index) => line(speaker, english[index], french[index]));
}
