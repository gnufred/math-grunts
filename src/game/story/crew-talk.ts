import type { PilotId } from '../../shared/model.ts';
import type { Language } from '../../shared/language.ts';

type Quote = readonly [english: string, french: string];
const quoteIndex = { en: 0, fr: 1 } as const satisfies Record<Language, 0 | 1>;
type TenLines = readonly [Quote, Quote, Quote, Quote, Quote, Quote, Quote, Quote, Quote, Quote];
type CrewTalk = { readonly [Speaker in PilotId]: Readonly<Record<Exclude<PilotId, Speaker>, TenLines>> };

// Each list belongs to the speaker first, then the pilot they are talking about.
const QUOTES = {
  vesper: {
    tali: [
      [
        'Tali, call it a maneuver after we survive. Until then it is a fucking corner.',
        'Tali, tu pourras appeler ça une manœuvre quand on aura survécu. Pour l’instant, c’est un putain de virage.',
      ],
      [
        'She put a waiting list on an escape hatch. It opened when I took my boot off it.',
        'Elle a instauré une liste d’attente à une trappe de secours. J’ai retiré ma botte et elle s’est ouverte.',
      ],
      [
        'Her old sponsor wants the jacket back. I told them to pay the pit crew and I’ll find a box.',
        'Son ancien sponsor veut récupérer la veste. Je leur ai dit de payer les mécanos et je leur trouverai un carton.',
      ],
      [
        'I asked for a short route. She gave me three tiers, a waiver, and a short route.',
        'J’ai demandé un raccourci. J’ai eu trois formules, une décharge et un raccourci.',
      ],
      [
        'The auctioneer got her trophy. She took the bolts out of the plinth. See why I hired her?',
        'Le commissaire-priseur a eu sa coupe. Elle a dévissé les boulons du socle. Tu vois pourquoi je l’ai engagée ?',
      ],
      [
        'Tali says she has a comeback plan. Step one is apparently making the debt collector pronounce her name right.',
        'Tali dit qu’elle prépare son grand retour. Apparemment, la première étape, c’est que l’huissier prononce son nom correctement.',
      ],
      [
        'She called a missed turn an exclusive detour. The invoice says she missed a fucking turn.',
        'Elle a vendu un virage raté comme détour exclusif. Sur la facture, elle a raté un putain de virage.',
      ],
      [
        'If she tells you to go left, go left. If she tells you left is a lifestyle, mute her.',
        'Si elle te dit d’aller à gauche, va à gauche. Si elle te dit que la gauche, c’est un art de vivre, coupe-lui le micro.',
      ],
      [
        'She apologized to the camera before she apologized to the mechanics. These days she knows which one can fix a ship.',
        'Elle s’est excusée devant la caméra avant de s’excuser auprès des mécanos. Aujourd’hui, elle sait qui des deux peut réparer un vaisseau.',
      ],
      [
        'I gave her a fuel card and one rule. She asked if the rule came with points.',
        'Je lui ai filé une carte de carburant et une règle. Elle a demandé si la règle rapportait des points.',
      ],
    ],
    molt: [
      [
        'Wrench says it’ll hold. Ask him what he means by it. Last time he meant the handle.',
        'Wrench dit que ça tiendra. Demande-lui ce qu’il appelle « ça ». La dernière fois, c’était la poignée.',
      ],
      [
        'I signed for a replacement pump. He returned our pump and billed me for its funeral.',
        'J’ai signé pour une pompe neuve. Il m’a rendu notre pompe et m’a facturé son enterrement.',
      ],
      [
        'He calls the second wrench his spare. The first is for showing you how badly you fucked up.',
        'Il appelle la deuxième clé sa clé de secours. La première sert à te montrer à quel point t’as merdé.',
      ],
      [
        'I let him keep the pager. The bank can buy the wreck. It can keep its hands off the damn pager.',
        'Je l’ai laissé garder le bipeur. La banque peut acheter l’épave. Qu’elle foute la paix à ce bipeur.',
      ],
      [
        'He could have fixed it in ten minutes. He spent eleven so he could hand me the broken part when he said so.',
        'Il pouvait réparer ça en dix minutes. Il en a pris onze pour me coller la pièce pétée dans la main en disant « je te l’avais dit ».',
      ],
      [
        'He says he’s going to lunch. Put his coffee down and leave the winch alone. That’s as close as we’re getting.',
        'Il dit qu’il part déjeuner. Pose son café et touche pas au treuil. On fera pas mieux aujourd’hui.',
      ],
      [
        'I told him to use a certified fastener. He showed me a bolt that had outlasted two certifying agencies.',
        'Je lui ai demandé un boulon homologué. Il m’en a montré un qui avait enterré deux organismes d’homologation.',
      ],
      [
        'He put a blanket over a rescued welder and called it thermal containment. Get whatever name he’ll sign on the form.',
        'Il a couvert un soudeur qu’on venait de sortir et appelé ça « confinement thermique ». Mettez le nom qu’il voudra bien signer sur la fiche.',
      ],
      [
        'Do not borrow his tape measure. He knows when it’s out and he knows what you measured wrong.',
        'Emprunte pas son mètre. Il sait quand tu l’as sorti et il sait où t’as pris ta mesure de travers.',
      ],
      [
        'He says every pump sounds like shit. When he says one sounds fine, cut the engine.',
        'D’après lui, toutes les pompes font un bruit de merde. Le jour où il te dit qu’elle tourne bien, coupe le moteur.',
      ],
    ],
    general: [
      [
        'General, I asked how many people. You can audit the meaning of people after we open the door.',
        'General, j’ai demandé combien de personnes. Tu vérifieras la définition de « personne » après qu’on aura ouvert la porte.',
      ],
      [
        'They put my overtime under preventable damage. I left it there. It got paid.',
        'Iel a passé mes heures sup en dégâts évitables. J’ai laissé comme ça. Elles ont été payées.',
      ],
      [
        'I said blow the hatch. They opened it with a clearance badge and billed me for the wasted threat.',
        'J’ai dit de faire sauter la trappe. Iel l’a ouverte avec son badge et m’a facturé la menace inutile.',
      ],
      [
        'They itemized my swearing on the distress call. I disputed one word. It was clearly asshole.',
        'Iel a détaillé mes jurons sur l’appel de détresse. J’ai contesté un mot. J’avais bien dit « trou du cul ».',
      ],
      [
        'They saved the version where I said please. That’s fine. Delete the damn duplicate.',
        'Iel a gardé la version où je dis « s’il te plaît ». Très bien. Supprime ce putain de doublon.',
      ],
      [
        'General keeps the manifest honest right up to the point where a locked door needs a colonel.',
        'General tient un manifeste impeccable jusqu’au moment où il faut un colonel pour ouvrir une porte.',
      ],
      [
        'They asked for evidence that I could fly through that hole. I gave them the fucking hole.',
        'Iel voulait la preuve que je pouvais passer par ce trou. Je lui ai montré le putain de trou.',
      ],
      [
        'They counted a stowaway the bank called miscellaneous weight. I counted an extra meal. We can argue about the form later.',
        'Iel a compté un passager clandestin là où la banque voyait du poids divers. J’ai compté une ration de plus. On discutera du formulaire après.',
      ],
      [
        'I asked if the log could be sealed. They asked if I meant the log or the lie. I paid for the log.',
        'J’ai demandé si on pouvait mettre le registre sous scellés. Iel m’a demandé si je parlais du registre ou du mensonge. J’ai payé pour le registre.',
      ],
      [
        'When General says the hatch is opening, move. The word please has already gone to committee.',
        'Quand General dit que la trappe s’ouvre, bouge. Le « s’il te plaît » est déjà parti en commission.',
      ],
    ],
  },
  tali: {
    vesper: [
      [
        'Vesper could sell a hostage negotiator a second hostage. She’d get both of them out and charge for the delay.',
        'Vesper pourrait vendre un deuxième otage à un négociateur. Elle les sortirait tous les deux et facturerait le retard.',
      ],
      [
        'She read the terms on a coffee machine. By lunch we owned the coffee machine and its apology.',
        'Elle a lu les petites lignes de la machine à café. À midi on avait la machine et ses excuses.',
      ],
      [
        'The captain has an accessible payment plan for forgiveness. It starts with doing the fucking work.',
        'La capitaine propose un plan de paiement abordable pour se faire pardonner. La première échéance consiste à faire le putain de boulot.',
      ],
      [
        'She made me return a stolen pen. Then she invoiced the bank for a successful recovery.',
        'Elle m’a fait rendre un stylo volé. Puis elle a facturé à la banque une récupération réussie.',
      ],
      [
        'That ivory streak? A branding agency would bill six figures for that. She got it by being born pissed off.',
        'Sa mèche ivoire ? Une agence lui aurait facturé ça à six chiffres. Elle l’a eue en naissant déjà furax.',
      ],
      [
        'I asked if she trusts me. She said she trusts me with keys that only open one door. A very strong quarter for Tali.',
        'Je lui ai demandé si elle me faisait confiance. Elle me confie les clés qui n’ouvrent qu’une porte. Excellent trimestre pour Tali.',
      ],
      [
        'I saw her smile at a fuel receipt once. The fuel receipt had made a very expensive mistake.',
        'Je l’ai vue sourire à un ticket de carburant. Le ticket avait fait une erreur très coûteuse.',
      ],
      [
        'Vesper and her ex share one fuel card. I know three divorced racing teams that could learn from that shit.',
        'Vesper et son ex partagent une carte de carburant. Je connais trois écuries divorcées qui pourraient en prendre de la graine, bordel.',
      ],
      [
        'She called my pitch a long way to say sorry. I cut it to two words and she finally let me finish.',
        'Elle a dit que mon discours mettait longtemps à dire « pardon ». J’ai réduit à « je m’excuse ». Elle m’a enfin laissée finir.',
      ],
      [
        'She wants three things from a client. A signature, a witness, and the chance to use both against them.',
        'Elle veut trois choses d’un client. Une signature, un témoin et l’occasion de se servir des deux contre lui.',
      ],
    ],
    molt: [
      [
        'Wrench calls it scrap. I call it a heritage component. We’re both quietly hoping it stays attached.',
        'Wrench appelle ça de la ferraille. Moi, une pièce de collection. En douce, on prie tous les deux pour qu’elle reste fixée.',
      ],
      [
        'He fixed my chair with a ratchet strap. I pitched it as a bucket seat and sold the last two.',
        'Il a réparé ma chaise avec une sangle. J’ai vendu ça comme un siège baquet. Les deux derniers sont partis.',
      ],
      [
        'I offered him branded coveralls. He asked how much I’d pay to get that shit back off his chest.',
        'Je lui ai proposé une combinaison à notre logo. Il m’a demandé combien je payerais pour lui décoller cette merde du torse.',
      ],
      [
        'He listened to my engine, then to my sales pitch. Only one got a replacement bearing.',
        'Il a écouté mon moteur, puis mon argumentaire. Y en a qu’un des deux qui a eu droit à un roulement neuf.',
      ],
      [
        'My old team had a carbon-fiber toolbox. Wrench’s has somebody else’s name scratched out and everything we need.',
        'Mon ancienne équipe avait une caisse à outils en fibre de carbone. Dans celle de Wrench, y a le nom d’un autre qu’il a gratté et tout ce qu’il nous faut.',
      ],
      [
        'He gave me a quote with parts, labor, and a surcharge called Tali. I tried to expense it as talent.',
        'Il m’a fait un devis avec pièces, main-d’œuvre et supplément Tali. J’ai essayé de le passer en cachet d’artiste.',
      ],
      [
        'I told him our launch was a little rough. He handed me the scorch mark. It was still warm.',
        'Je lui ai dit qu’on avait décollé un peu fort. Il m’a collé la pièce cramée dans la main. Encore chaude.',
      ],
      [
        'I tried to rebrand his coffee. It ate the paper cup before the printer finished the fucking logo.',
        'J’ai essayé de refaire l’image de son café. Il a bouffé le gobelet avant que l’imprimante termine ce putain de logo.',
      ],
      [
        'I asked to borrow his rescue pager for a photo. That was the shortest meeting I’ve ever been thrown out of.',
        'J’ai demandé son bipeur de secours pour une photo. C’est la réunion dont on m’a virée le plus vite.',
      ],
      [
        'Wrench’s tug has one job, which is eight more than the company I took public had.',
        'Le remorqueur de Wrench a une seule fonction. C’est huit de plus que la boîte que j’ai introduite en bourse.',
      ],
    ],
    general: [
      [
        'General’s honest-to-God idea of foreplay is confirming receipt. To be fair, I’ve dated people who couldn’t do that.',
        'Pour General, les préliminaires, c’est accuser réception. Cela dit, j’ai fréquenté des gens qui en étaient incapables.',
      ],
      [
        'I offered them a consulting fee. They sent an invoice for the years I spent ignoring the advice.',
        'Je lui ai proposé des honoraires de conseil. Iel a facturé les années où j’ai jeté ses conseils à la poubelle.',
      ],
      [
        'They found the original version of my apology. The one where I said it was my fault. Very fucking acquisitive.',
        'Iel a retrouvé la version originale de mes excuses. Celle où je dis que c’était ma faute. Sacré talent pour les acquisitions, putain.',
      ],
      [
        'I asked what their two minds thought of my business plan. I got one answer and two copies of the receipt.',
        'J’ai demandé ce que ses deux esprits pensaient de mon plan d’affaires. J’ai eu une réponse et deux exemplaires du reçu.',
      ],
      [
        'General could make a wet floor sign sound like classified evidence. I’d still invest in the damn mop.',
        'General ferait passer un panneau « sol glissant » pour une preuve classée secret-défense. Moi, j’investirais quand même dans la putain de serpillière.',
      ],
      [
        'Their eye lit up at my pitch. Turns out they’d started recording. That’s the last time I open with “off the record.”',
        'Son œil s’est allumé pendant mon discours. En fait, iel enregistrait. Dernière fois que je commence par « entre nous ».',
      ],
      [
        'I put “former chief executive” in my file. They put the date the locks were changed. Both are technically true.',
        'J’ai écrit « ancienne PDG » dans mon dossier. Iel a mis la date où ils ont changé les serrures. Les deux mentions sont techniquement exactes.',
      ],
      [
        'I offered to ghostwrite their memoir. They asked whose ghost and what authority I’d contacted.',
        'J’ai proposé d’écrire ses mémoires en « autrice fantôme ». Iel a demandé de quel fantôme je parlais et quelle autorité j’avais consultée.',
      ],
      [
        'I asked if a clearance badge could get me back into my old garage. They said yes, through the door marked Debtor.',
        'J’ai demandé si son badge pouvait me faire rentrer dans mon ancien garage. Oui, par la porte marquée « Débiteur ».',
      ],
      [
        'General once called a publicity stunt recoverable debris. Mean as hell, considering they helped me pick it up.',
        'General a déjà qualifié un de mes coups de pub de débris récupérables. Vache, vu qu’iel m’a aidée à les ramasser.',
      ],
    ],
  },
  molt: {
    vesper: [
      [
        'She can hear a loose clause the way I can hear a loose bearing. Only one of us can hit it with a wrench.',
        'Elle entend une clause qui a du jeu comme j’entends un roulement qui branle. Y en a qu’un de nous deux qui peut taper dessus avec une clé.',
      ],
      [
        'She said the compressor was safe to operate. Sure. The switch was perfectly fucking safe.',
        'Elle disait que le compresseur était sans danger. Bien sûr. L’interrupteur était parfaitement sûr, putain.',
      ],
      [
        'I got her a new toolbox. She made me put a label on it so the other one would stay disputed.',
        'Je lui ai trouvé une caisse à outils neuve. Elle a exigé une étiquette pour que l’ancienne reste en litige.',
      ],
      [
        'The captain gave me fifteen minutes to pull a dead pump. I took sixteen. She listed the extra minute as consultation.',
        'La capitaine m’a donné quinze minutes pour sortir une pompe morte. J’en ai pris seize. Elle a passé la dernière en consultation.',
      ],
      [
        'She won’t leave a worker behind. She will leave their supervisor on a hold tone until his headset rots.',
        'Elle laissera jamais un ouvrier derrière. Son chef, elle le laissera en attente jusqu’à ce que son casque pourrisse.',
      ],
      [
        'Vesper has a face for when the seal won’t seat. I see it every time she has to read my timesheet.',
        'Vesper fait une drôle de tête quand le joint veut pas rentrer. Elle me fait la même chaque fois qu’elle lit ma feuille d’heures.',
      ],
      [
        'A check valve fell out of her jacket. She’d kept it as evidence. I’d been looking for the damn thing for a week.',
        'Un clapet est tombé de sa veste. Elle le gardait comme pièce à conviction. Je cherchais ce putain de truc depuis une semaine.',
      ],
      [
        'Her cutter’s named Fine Print. Good name. Dented a bulkhead and we had to get close to see where.',
        'Son cotre s’appelle Fine Print. Bien trouvé. On a cabossé une cloison et il fallait se coller dessus pour voir où, comme pour les petites lignes.',
      ],
      [
        'She asked why it smells burnt. Because the burnt bit is still in there. I don’t know what else to tell her.',
        'Elle m’a demandé pourquoi ça sentait le cramé. Parce que le bout cramé est encore dedans. Qu’est-ce que tu veux que je lui dise ?',
      ],
      [
        'I welded her locker shut once. She had an emergency copy of the locker key. Wouldn’t stop showing me the fucking key.',
        'J’ai soudé son casier une fois. Elle avait un double de secours de la clé. Elle a pas arrêté de me montrer cette putain de clé.',
      ],
    ],
    tali: [
      [
        'I found four sponsor stickers covering one crack. I peeled off the sponsors. Crack’s still committed to the team.',
        'Quatre autocollants de sponsors pour couvrir une fissure. J’ai décollé les sponsors. La fissure, elle, est toujours fidèle à l’équipe.',
      ],
      [
        'Tali calls that a tight line. I call it two coat layers I’ve got to paint back on.',
        'Tali appelle ça une trajectoire serrée. J’appelle ça deux couches de peinture à refaire.',
      ],
      [
        'The interceptor needs a gasket. She bought a photogenic clamp. Guess which shit is still leaking.',
        'L’intercepteur a besoin d’un joint. Elle a acheté un collier qui rend bien en photo. Devine par où ça pisse encore.',
      ],
      [
        'She put a preservation tag on the wrecked drive. I wrote HOT on the tag so someone would finally read it.',
        'Elle a mis une étiquette « à conserver » sur le moteur explosé. J’ai ajouté « BRÛLANT » pour que quelqu’un lise enfin le truc.',
      ],
      [
        'She can tell you the exact minute she lost her fortune. Ask her the last time she checked her fucking oil.',
        'Elle peut te dire à la minute près quand elle a perdu sa fortune. Demande-lui quand elle a vérifié son putain de niveau d’huile.',
      ],
      [
        'I saw the demo tape. There’s a moment you can hear the drive begging her to lift. At least now she hears it too.',
        'J’ai vu la vidéo de la démo. Y a un moment où t’entends le moteur la supplier de lever le pied. Au moins, maintenant elle l’entend aussi.',
      ],
      [
        'She once paid me in exposure. I left the hangar door open and gave her some back.',
        'Elle m’a déjà payé en visibilité. J’ai laissé la porte du hangar grande ouverte. Visibilité impeccable. Courant d’air offert.',
      ],
      [
        'Her old mechanics wrote everything down. Found a torque spec in her jacket pocket. The acceptance speech was on the other side.',
        'Ses anciens mécanos notaient tout. J’ai trouvé une fiche de couple de serrage dans sa poche. Au dos, y avait son discours de remerciements.',
      ],
      [
        'Exit Fee runs hot because there’s a whole radiator missing. She says it’s weight reduction. That’s shit you say at the weigh-in.',
        'Exit Fee chauffe parce qu’il lui manque un radiateur entier. D’après elle, c’est pour gagner du poids. C’est des conneries que tu sors à la pesée.',
      ],
      [
        'Tali got me to polish a salvage latch before a buyer came. I left the rust behind it to negotiate.',
        'Tali m’a fait polir un verrou de récup’ avant la visite d’un acheteur. J’ai laissé la rouille derrière pour négocier.',
      ],
    ],
    general: [
      [
        'They diagnosed the rattle as internal. No shit. I bolted the damn cover on over it.',
        'Iel a diagnostiqué un bruit interne. Sans déconner. J’ai boulonné le putain de capot par-dessus.',
      ],
      [
        'The purple light came on, so I asked if they’d overheated. They asked why I’d been holding a wet rag for ten minutes.',
        'Le voyant violet s’est allumé, alors j’ai demandé si iel surchauffait. Iel m’a demandé pourquoi je tenais un chiffon mouillé depuis dix minutes.',
      ],
      [
        'I gave General a spare fuse. They signed it out. It’s a fucking fuse, but it’s the only one I ever got back.',
        'J’ai filé un fusible de secours à General. Iel a signé un bon de sortie. C’est un putain de fusible, mais c’est le seul qu’on m’ait rendu.',
      ],
      [
        'I heard somebody breathing through an old rescue speaker. They went quiet and tightened the screws so we could hear.',
        'J’ai entendu quelqu’un respirer dans un vieux haut-parleur de secours. Iel a arrêté de parler et a resserré les vis pour qu’on entende mieux.',
      ],
      [
        'Their checklist has one box for pressure and one for confidence. It’s funny how often they’re both full of shit.',
        'Sur sa liste, y a une case pour la pression et une pour le niveau de confiance. Marrant comme les deux peuvent être pleines de merde.',
      ],
      [
        'General says a fault can be intermittent. I say it’ll happen in front of the inspector. We’ll see who’s right.',
        'General dit que la panne peut être intermittente. Moi je dis qu’elle tombera devant l’inspecteur. On verra qui a raison.',
      ],
      [
        'They know every spec in the service book. I know which page the last mechanic used to plug a leak.',
        'Iel connaît tout le manuel d’entretien. Moi je sais quelle page le dernier mécano a arrachée pour boucher une fuite.',
      ],
      [
        'They waited for my permission before patching the pump controller. Good. I could barely afford an intelligent pump as it was.',
        'Iel a demandé la permission avant de mettre à jour le contrôleur de la pompe. Tant mieux. J’avais à peine les moyens d’avoir une pompe intelligente.',
      ],
      [
        'I took one look at the wiring on Hard Reset and went outside for an argument with a tree.',
        'J’ai jeté un œil au câblage de Hard Reset. Je suis sorti m’engueuler avec un arbre.',
      ],
      [
        'They marked my emergency screwdriver as dual use. Correct. It turns screws and tells people to back up.',
        'Iel a classé mon tournevis de secours « à double usage ». Exact. Il tourne les vis et dit aux gens de reculer.',
      ],
    ],
  },
  general: {
    vesper: [
      [
        'Vesper reread the entire salvage contract during decompression. One clause survived. The door did not.',
        'Vesper a relu l’intégralité du contrat pendant la décompression. Une clause a survécu. La porte a cédé.',
      ],
      [
        'She asked me to omit a rescue from the manifest. Then she submitted it under Mandatory Extra Passenger and dared me to edit it.',
        'Elle m’a demandé d’omettre un sauvetage du manifeste. Puis elle l’a déclaré comme passager supplémentaire obligatoire. Elle m’a dit d’essayer de modifier la ligne pour voir.',
      ],
      [
        'Captain’s order recorded. Captain’s second order gives the first one an alibi.',
        'Ordre de la capitaine enregistré. Son deuxième ordre sert d’alibi au premier.',
      ],
      [
        'Vesper said she had three minutes. The clock said one. The contractor paid her for three, which may explain her confidence.',
        'Vesper disait qu’il lui restait trois minutes. Le chrono disait une. Le client lui en a payé trois, ce qui peut expliquer son assurance.',
      ],
      [
        'The captain classified a handshake as an unauthorized withdrawal. The man was wearing her watch.',
        'La capitaine a classé une poignée de main en retrait non autorisé. L’homme portait sa montre.',
      ],
      [
        'She said follow my lead. Our prior debrief assigns one wall, two fines, and a successful recovery to that instruction.',
        'Elle a dit « suivez-moi ». Le compte rendu impute à cet ordre un mur, deux amendes et une récupération réussie.',
      ],
      [
        'I recovered both copies of the incident report. Vesper had corrected the spelling of her own name in the forgery.',
        'J’ai récupéré les deux exemplaires du rapport d’incident. Vesper avait corrigé l’orthographe de son nom dans le faux.',
      ],
      [
        'Vesper requested I redact her threat. She specified the bits that could be interpreted as a discount.',
        'Vesper m’a demandé de caviarder sa menace. Elle a précisé les passages qui pouvaient être pris pour une remise.',
      ],
      [
        'The captain described the maneuver as reversible. Fine Print now contains a small, highly permanent piece of the docking clamp.',
        'La capitaine a qualifié la manœuvre de réversible. Fine Print contient désormais un petit morceau très permanent de la pince d’amarrage.',
      ],
      [
        'She said nobody would open the fucking hatch. Three seconds later she was halfway through it. I retained both statements.',
        'Elle a dit que personne n’ouvrirait cette putain de trappe. Trois secondes après, elle était à moitié passée. J’ai conservé les deux déclarations.',
      ],
    ],
    tali: [
      [
        'Tali claims the shortcut was consensual. The port wall was unable to provide a statement.',
        'Tali affirme que le raccourci était consenti. La paroi bâbord n’a pas pu faire de déclaration.',
      ],
      [
        'Projected savings under Tali’s route were 18 percent. Realized savings consisted of the passenger seat.',
        'Le trajet de Tali promettait dix-huit pour cent d’économies. Au final, elles se résument au siège passager.',
      ],
      [
        'I examined the apology recording. Multiple takes. Actual word sorry on take nineteen.',
        'J’ai examiné l’enregistrement des excuses. Prises multiples. Le mot « pardon » apparaît à la dix-neuvième.',
      ],
      [
        'Her old company categorized the brakes as a luxury add-on. The bank wanted me to value them after impact.',
        'Son ancienne société proposait les freins en option de luxe. La banque voulait que je les estime après l’impact.',
      ],
      [
        'Tali asked me to delete the sponsor presentation. I retained the mechanic’s warning and the precise moment she clicked past it.',
        'Tali a demandé la suppression de la présentation au sponsor. J’ai gardé l’avertissement du mécanicien et l’instant précis où elle a cliqué sur « Suivant ».',
      ],
      [
        'Her instinct is right in a narrow tunnel. It deteriorates in the presence of a microphone.',
        'Son instinct est fiable dans un tunnel étroit. Il se dégrade à proximité d’un micro.',
      ],
      [
        'Tali declared the overshoot intentional. The actual statement began with oh fuck and contained no target coordinates.',
        'Tali a déclaré que le dépassement de la cible était volontaire. La déclaration originale commençait par « oh putain » et ne comportait aucune coordonnée.',
      ],
      [
        'She told me the new logo meant accountability. I asked who she paid to draw it. We discovered another creditor.',
        'Elle m’a dit que son nouveau logo incarnait le sens des responsabilités. J’ai demandé qui elle avait payé pour le dessiner. Nous avons découvert un autre créancier.',
      ],
      [
        'I cannot restore her racing license. She keeps supplying testimonials from people who were pointed the other way.',
        'Je ne peux pas rétablir sa licence de course. Elle continue à fournir des attestations de gens qui regardaient ailleurs.',
      ],
      [
        'Tali’s debt spreadsheet includes a tab called After the Comeback. I admire the restraint of the empty cells.',
        'Le tableau de ses dettes a un onglet « Après le grand retour ». J’apprécie la retenue des cellules vides.',
      ],
    ],
    molt: [
      [
        'Wrench certified the repair with the phrase good enough for this bullshit. I asked him to specify a pressure.',
        'Wrench a validé la réparation d’un « ça ira pour cette merde ». Je lui ai demandé une pression de service.',
      ],
      [
        'His inventory sheet states one of everything. His toolbox contains three broken versions of the thing we need and a working one he denies owning.',
        'Son inventaire indique un exemplaire de chaque pièce. Dans sa caisse, il y a trois versions cassées de celle qu’il nous faut et une qui marche, qu’il nie posséder.',
      ],
      [
        'I recorded the pager so we could replace the speaker. Wrench asked me to preserve the part where someone says they are still there. I did.',
        'J’ai enregistré le bipeur pour qu’on puisse changer le haut-parleur. Wrench m’a demandé de garder le passage où une voix dit qu’elle est toujours là. Je l’ai gardé.',
      ],
      [
        'Wrench claims he never reads instructions. The service manual opens by itself to the page he has sworn at most.',
        'Wrench prétend ne jamais lire les consignes. Le manuel s’ouvre tout seul à la page devant laquelle il a le plus juré.',
      ],
      [
        'His method of escalation is hitting the valve with a longer implement. For the record, I requested the longer implement.',
        'Pour passer au niveau supérieur, il frappe la vanne avec un outil plus long. Pour le procès-verbal, c’est moi qui ai demandé l’outil plus long.',
      ],
      [
        'Attempted inventory of Patchwork abandoned. Three components left the designated area with no corresponding engine failure.',
        'Inventaire de Patchwork abandonné. Trois composants ont quitté leur emplacement sans panne moteur correspondante.',
      ],
      [
        'We tested the emergency latch seven times. He called the first six a fucking waste. On the seventh, he found what he’d been listening for.',
        'Nous avons testé sept fois le verrou de secours. Il a traité les six premières de « putain de perte de temps ». À la septième, il a entendu ce qu’il cherchait.',
      ],
      [
        'He requested that I classify the coffee as fuel. The solvent test was inconclusive and the cup is missing.',
        'Il m’a demandé de classer le café comme carburant. Le test de solvants est non concluant et le gobelet a disparu.',
      ],
      [
        'Wrench describes a repair as temporary until he hears somebody else say it. Then he wants a name and a meter reading.',
        'Wrench qualifie une réparation de provisoire jusqu’à ce que quelqu’un d’autre le dise. Là, il veut un nom et un relevé de compteur.',
      ],
      [
        'I suggested replacing the wrench with a calibrated equivalent. He asked whether the equivalent could remove a stripped bolt or just talk shit about it.',
        'J’ai proposé un équivalent étalonné pour sa clé. Il a demandé si l’équivalent pouvait sortir un boulon foiré ou juste ouvrir sa gueule.',
      ],
    ],
  },
} as const satisfies CrewTalk;

export function crewTalkAbout(speaker: PilotId, subject: PilotId, language: Language = 'en'): readonly string[] {
  const subjects: Partial<Record<PilotId, TenLines>> = QUOTES[speaker];
  return subjects[subject]?.map(quote => quote[quoteIndex[language]]) ?? [];
}
