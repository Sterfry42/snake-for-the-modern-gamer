/**
 * Quest Dialogue
 */
import type { Quest } from './quest.js';
import type { QuestDialogue } from '../i18n/types.js';
import { i18n } from '../i18n/i18nManager.js';
import { questRewardPreview } from './questPresentation.js';

const AUTHORED_QUEST_OFFERS: Readonly<Record<string, readonly string[]>> = {
  'eat-5-apples': [
    "I've been trying to settle an argument. Do snakes actually like apples, or are you all just following some ancient compulsion?",
    "Eat five for me. Try to look like you're enjoying yourself.",
  ],
  'hide-collector': [
    'My best coat has become a collection of holes with buttons. The tanner says five hides will do.',
    "Hunt a few animals and bring in the hides. I'll pay you for the trouble.",
  ],
  'hunt-rabbit': [
    'We have a dinner rush tonight and the kitchen is down to one suspicious carrot.',
    "Hunt enough animals to collect three pieces of raw meat. Rabbit is fine; I'm not picky.",
  ],
  'honey-collector': [
    "The potion maker says honey is an excellent ingredient. I say it's an excellent breakfast. Either way, we're out.",
    'Collect three honey from hunted animals. Mind the bees.',
  ],
  'egg-hunter': [
    'My neighbor keeps bragging about his omelettes. I intend to destroy him at the next village breakfast.',
    'Collect three bird eggs from hunted animals.',
  ],
  'bear-hunter': [
    'Something enormous has been leaving paw prints outside our homes. I would prefer its next set of prints to be somewhere else.',
    "Hunt a bear. And please don't bring it back alive.",
  ],
  fisherman: [
    'The fish are tearing holes in our nets. The ordinary fishermen want a week off and a raise.',
    "Hunt five fish. You'll be doing the whole village a favor.",
  ],
  'archaeology.museum-curator': [
    "The museum's centerpiece is a rock that someone swears belonged to a king. It's a rock. We can't keep charging admission for this.",
    "Work the excavation and recover two distinct artifacts. Finds you've already made count too. I'll reward you for your contribution to history.",
  ],
  'alchemy-apprentice': [
    "You made one potion without turning yourself into a stain. That's better than my last apprentice.",
    'Brew five more potions and use two of them. Knowing what a brew does matters more than knowing what color it is.',
  ],
  'alchemy-master': [
    'Every guild thinks its recipe book is the final word on alchemy. Nonsense. The wise old snake once put wasabi in a healing potion.',
    'Brew twelve potions and use six. Show me you can make useful things and actually put them to work.',
  ],
  'tame-the-fox': [
    'A fox has been following my tracks. I think it wants company, although it might just want my lunch.',
    'Use a rope to tame a fox. A little patience goes a long way.',
  ],
  'wolf-tamer': [
    'Everyone warns you about wolves. Nobody tells you how miserable a wolf can look when its pack is gone.',
    'Tame a wolf using a lead. If you have done it before, that counts.',
  ],
  'herd-master': [
    'My three deer wandered off while I was explaining animal husbandry to a customer. It was an exceptionally bad demonstration.',
    'Show me you can keep three tamed deer following you at the same time.',
  ],
  'animal-ambassador': [
    "People say a snake can't make friends with other animals. I think people need to get out more.",
    "Tame five different species. You don't need to drag them all here at once.",
  ],
  'find-my-baby': [
    'My baby is missing. I keep thinking I can hear crying somewhere beyond these rooms.',
    "Please find the child and bring them back to me. I don't care how many rooms it takes.",
  ],
  'freak-you': [
    'AAAAH! A snake! A talking snake! Oh, excellent. That rules out several centuries and raises several much worse possibilities.',
    'I was attempting to send a sandwich eleven seconds into the future. The sandwich disappeared, my laboratory disappeared, and now a future version of YOU is hunting me backwards through time.',
    'I would offer you money, but the coins in my pocket feature a president who might not even have been born yet. Please keep me alive.',
  ],
  'tax-collector-future-body': [
    "Good afternoon. I'm here regarding the tax liability on your future body. Yes, the one you haven't grown yet.",
    'Visit the three offices on my list, settle the assessments, and bring the paperwork back. No, shedding your skin does not count as a change of address.',
  ],
  'green-purchase': [
    'A dealer far below this forest sells something bright green and very, very illegal. Naturally, I need it for a perfectly legitimate project.',
    'Find the teleporter, buy the radioactive material at depth 100, and get back before the exposure timer runs out. I refuse to explain the last experiment.',
  ],
  'goblin-ledger-debt': [
    'Somebody stole my ledger-stamp. Without it, nobody can prove which of my debts belong to other people. This is a business emergency.',
    "Find the stamp and bring it back to me. I'll give you a reward that is legally distinct from a bribe.",
  ],
  'deep-lying-bouquet': [
    'Flowers are easy. Finding the right flowers for the person you want to spend your life with is harder.',
    'Follow the wedding plans and bring back the bouquet. Make this something worth remembering.',
  ],
  'starforged-heliopause': [
    'There is something beyond the ordinary sky. I have seen a light where no star should be, and I cannot stop thinking about it.',
    'Find the marked Heliopause artifact and touch it. I cannot promise what happens next.',
  ],
  'fishing-derby': [
    'The last derby ended in a shouting match about what counts as a fish. This year we have a clock and a very strict referee.',
    "Fish this bank for three minutes and beat the other contestants' catches. Keep the spare rod either way.",
  ],
};

const CUSTOM_DIALOGUES: Record<string, QuestDialogue> = {
  'buy-2-upgrades': {
    title: 'Furnisher',
    pages: [
      'A home is more than a box. Open the house decoration menu and install one upgrade. If you have already furnished your place, that counts too.',
    ],
  },
  'michaelmas-feast': {
    title: 'The Michaelmas Feast',
    pages: [
      'Michaelmas! The feast of St Michael, first day of autumn, when the harvest comes in and the dragon is remembered slain.',
      'Bring five apples to the harvest table and I will bless the season. Eat them — the wise old snake once ate 999 in one sitting, so five should be no trouble at all.',
    ],
  },
  'mapped-treasure': {
    title: 'The Gilded Remains',
    pages: [
      'Someone left a chest in the wilderness and I have the coordinates. I will mark the map. Keep what you find.',
      'Recover the marked chest and I will make sure you are dressed for your next expedition.',
    ],
  },
  'farm-first-harvest': {
    title: 'Growing Pains',
    pages: [
      'You have helped tend our fields; now try your own. Till some suitable land, plant your seeds, water them, and harvest three crops you grew.',
    ],
  },
  'farm-harvest-order': {
    title: 'Harvest Order',
    pages: [
      'We could use a fresh batch of seasonal produce. I will note the crop on your quest list. Bring four of it back to me. Any quality will do, even produce you already have.',
    ],
  },
  'magic-first-spell': {
    title: 'A Little Experimental Magic',
    pages: [
      'I have a spare introductory tome. Read it from your inventory and learn a spell.',
      'If you already know one, show me! I will give you a mana crystal for your trouble.',
    ],
  },
  'alchemy-basics': {
    title: 'First Steps in Alchemy',
    pages: [
      'Here is a Phase Potion recipe, ingredients, and a station if you need one. Read the recipe from your inventory.',
      'Place a station on open ground or use a wizard bench. Interact with it and brew the potion.',
    ],
  },
  'farm-helping-hand': {
    title: 'A Helping Hand',
    pages: [
      'I have more land than hands this season. See those empty tilled plots? I will give you seeds and a filled watering can.',
      'Plant three crops and water each one. No need to wait for the harvest. You can keep the tools.',
    ],
  },
  'explore-6-rooms': {
    title: 'The First Survey',
    pages: [
      'I buried my clutch-brother in the sixth chamber east of here. The walls closed over him by morning, as if the stone were ashamed to have witnessed it.',
      'Since then I have learned this place feeds on the uncounted. Rooms unvisited become rumor, and rumor becomes grave-dust. We survive by naming what would rather stay unnamed.',
      'Go and mark six rooms with your passing. Bring me proof that the dark can still be measured, even if the map is written in fear.',
    ],
  },
  'explore-10-rooms': {
    title: 'The Deeper Ledger',
    pages: [
      'The old mapkeepers swore the tenth room was where the buried city began speaking back. None of them returned with their eyes untroubled.',
      'These halls are older than our hunger. They were cut for something broad in the shoulder and patient in cruelty, and sometimes the stone still remembers those footsteps.',
      'Visit ten rooms. Let the maze know your name before it decides you are just another bone hidden under the mortar.',
    ],
  },
  'eat-5-apples': {
    title: 'Orchard of the Dead',
    pages: [
      'Do not trust the sweetness of the fruit. The orchard that fed these tunnels once stood above us, until the ground opened and took trees, handlers, and children alike.',
      'Now the apples return one by one through cracks in the earth, as if the pit below is trying to apologize with offerings it stole too late.',
      'Eat five of them. Learn whether mercy can still grow from a place that only remembers falling.',
    ],
  },
  'eat-12-apples': {
    title: 'Hunger Without Bottom',
    pages: [
      'My teacher said grief and appetite are kin. Feed either one, and it only learns a larger shape in which to wait for you.',
      'The tunnels know this. They fatten the desperate and count how long it takes before the mouth outruns the mind.',
      'Eat twelve apples and listen closely to yourself while you do it. We should know whether your hunger still belongs to you.',
    ],
  },
  'buy-2-upgrades-legacy': {
    title: 'Make a Hearth',
    pages: [
      'There was a time when snakes here kept proper houses. Lamps were lit. Bedrolls were shared. Names were spoken above whispers and not over graves.',
      'Then the long winter under stone came, and we sold our comfort piece by piece for one more week of breathing. We live inside the skeleton of that bargain.',
      'Buy two upgrades for the house. I would like to remember what defiance looks like when it takes the form of a chair, a lamp, a place that intends to last.',
    ],
  },
  'buy-4-upgrades': {
    title: 'Against the Ruin',
    pages: [
      'When my mate died, I took apart our room board by board and burned it for warmth. I told myself the ash would honor them better than an empty bed ever could.',
      'I have regretted that practical little cruelty every day since. Ruin is easy. Making shelter after ruin is the holier work.',
      'Buy four upgrades. If we cannot save the old home, then let us at least teach the new one how to endure.',
    ],
  },
  'loot-and-power': {
    title: 'Relics and Sparks',
    pages: [
      'Treasure in these depths is never innocent. Every bright thing was once cherished by someone who misjudged how near death already was.',
      'Powerups are worse. They are the last cough of old mechanisms buried under the rooms, the remnants of some age that tried to trap lightning in ritual shapes.',
      'Bring back one treasure and one powerup. I want to know whether the dead are leaving us gifts, or bait.',
    ],
  },
  'powerup-fiend': {
    title: 'Borrowed Fire',
    pages: [
      'I watched a pilgrim once who could make himself thin as smoke and cruel as a god for three heartbeats at a time. On the fourth heartbeat he forgot his own face.',
      'That is the danger of powers found under stone. They solve the immediate problem with such elegance that you begin to hunger for their judgment instead of your own.',
      'Collect two powerups. Let me see whether you can carry borrowed fire without mistaking it for a soul.',
    ],
  },
  'reach-length-10': {
    title: 'The Tenth Coil',
    pages: [
      "A serpent's length is memory made visible. Every meal, every mistake, every narrow escape gets written into the body whether we deserve the inscription or not.",
      'My broodmother used to say ten segments was the first true threshold. Below that you are surviving. Beyond it, the maze begins considering you a participant.',
      'Grow to length ten. I would know whether the tunnels have started writing your history in a hand they reserve for the dangerous.',
    ],
  },
  'reach-length-15': {
    title: 'The Long Mourning',
    pages: [
      'There were elders once so long they cast their own weather in the lantern light. When they moved, you could hear the younger snakes fall quiet from rooms away.',
      'Most of them are gone now. The maze took some. Despair took more. Length alone did not save them, but it did mean the world had to exert itself properly when it wished them dead.',
      'Grow to length fifteen. Become difficult to erase.',
    ],
  },
  'room-dasher': {
    title: 'Run Before the Door Forgets',
    pages: [
      'You have noticed it, I think. Some rooms do not stay the same shape once they have had time to think about you.',
      'The old masons built with clever malice. They taught thresholds to close, corners to sharpen, and distance itself to become less charitable after the first step.',
      'Cross a room in under one and a half seconds. Outrun the part of the architecture that still believes prey should be polite enough to hesitate.',
    ],
  },
  'room-sprint': {
    title: 'A Lesson in Flight',
    pages: [
      'My son died because he stopped to admire a mural. By the time he understood the mural was still wet, the room had already decided where to bite him.',
      'Speed is not bravado down here. It is reverence paid to traps older than your grandparents and twice as patient.',
      'Cross a room in under one point eight seconds. Treat every open space as if it has been waiting for your pause.',
    ],
  },
  'score-50': {
    title: 'Count What Remains',
    pages: [
      'I keep score because names fade. Numbers are uglier, but they cling to the world with a stubbornness grief can still use.',
      'Fifty was the last tally scratched into the refuge ledger before the ink ran with blood and lamp oil. No one ever finished that page.',
      'Reach a score of fifty. Let us see a count carried farther than the one the dead were permitted.',
    ],
  },
  'speed-snacker': {
    title: 'A Mouth Like Panic',
    pages: [
      'In famine years the hatchlings learned to swallow before chewing. Some survived because of it. Some forgot there was any difference between feeding and fleeing.',
      'The tunnels reward frenzy more often than wisdom, and that is why so many bones down here were found with full bellies and empty futures.',
      'Eat three apples in quick succession. I want to see whether you can touch panic without marrying it.',
    ],
  },
  'survive-20s-no-eat': {
    title: 'Fasting for the Named Dead',
    pages: [
      'We used to fast for the lost, once each season, to remember that need does not entitle us to every answer it suggests.',
      'The rite ended when scarcity became too constant to ritualize. There is no ceremony in hunger that never leaves. There is only endurance and the stories we tell to make it bearable.',
      'Survive twenty seconds without eating. Carry the old rite for one brief moment and prove your will can still sit beside an empty mouth.',
    ],
  },
  'treasure-hunter': {
    title: 'The Gilded Remains',
    pages: [
      'The treasure chests here were lowered down after the collapse by families who believed valuables might ransom the dead back from the dark.',
      'The rope always came up lighter than it went down. Sometimes empty. Sometimes wet. Never once carrying who they had asked for.',
      'Recover two treasures. We owe the buried at least the courtesy of admitting their offerings were never answered.',
    ],
  },
  'shrine-maidens-request': {
    title: 'Offerings at the Torii Gate',
    pages: [
      'The shrine sits at a place where the stone forgets how to be heavy. Lantern light clings to the eaves like a second kind of moss.',
      'The shrine maiden does not ask for gold. She asks for apples -- fruit that fell from trees that no longer remember their own soil.',
      'Bring ten. Each one is a small prayer wrapped in red skin. Let the mountain learn that something still remembers it exists.',
    ],
  },
  'tanukis-shenanigans': {
    title: 'The Bamboo Lie',
    pages: [
      'The tanuki is a creature who once told a lie so beautiful the other yokai made it mayor. It has never forgiven them for laughing.',
      'It hides in the bamboo grove not because it is afraid but because the bamboo has agreed, on very specific days, to pretend the tanuki does not exist.',
      'Find what it is guarding. Or what it is pretending to guard. The difference is mostly a matter of which story you prefer.',
    ],
  },
  'kappas-challenge': {
    title: 'Water on the Head',
    pages: [
      "The kappa's dish holds a lake no one can see. It is the size of a saucer and as deep as the first time someone realized water could spill and never come back.",
      'It does not want a fight. It wants a cucumber -- not for eating, but for the way a cucumber sounds when a kappa rolls it across stone in the dark.',
      'Prove yourself worthy. By fighting or by bringing the vegetable. The kappa respects resolve more than victory.',
    ],
  },
  fisherman: {
    title: 'Deep Waters',
    pages: [
      'The sunken ocean has its own currents, its own patience. The fish down there do not care about your length or your speed — only whether you are persistent enough to outwait the deep.',
      'Five fish. Not for glory. For the ones back home who have not tasted clean meat in too long. They count on you.',
      'Hunt five fish in the sunken ocean. Come back when your hands are clean and your belly remembers what food tastes like.',
    ],
  },
  'biome-explorer': {
    title: "Angler's Atlas",
    pages: [
      'Every biome has its own water, its own rules, its own appetite. A fisherman who stays in one place learns a trade. A fisherman who travels learns the world.',
      'I have seen nets haul minnows from the basin and drag shadows out of the depths. Five biomes is the minimum. The world is larger than five.',
      'Catch fish in five different biomes. Map them in your mind like a living atlas. Let each catch be a coordinate you can return to.',
    ],
  },
  'rare-collector': {
    title: 'Rare Collection',
    pages: [
      'Most fish are abundant by nature. Rarity is a statement about how much effort the world requires to produce them.',
      'Rare and legendary catches are not just heavier or shinier. They are rarer for reasons that have nothing to do with you and everything to do with the water they call home.',
      'Collect three different types of rare or legendary fish. Build a collection that tells a story the water remembers.',
    ],
  },
  'big-catcher': {
    title: 'The Big One',
    pages: [
      'There is a difference between many small catches and one that matters. The big ones do not come often, and when they do, they do not ask twice.',
      'Five kilograms is not a lot of weight for the deep, but it is enough to prove you are no longer fishing by yourself.',
      'Catch a single fish that tips the scales at five kilograms or more. Let the journal remember that day.',
    ],
  },
  'legendary-hunter': {
    title: 'Legend Chaser',
    pages: [
      'Legendary fish are not a category. They are an event. You do not catch them every season — sometimes you catch them once in a lifetime, and that is enough to talk about in the taverns.',
      'Two legendary catches. Not one, not by accident. Two, so the story cannot be dismissed as a fluke.',
      'Hunt them down. Let the deep learn that you are still hunting.',
    ],
  },
  'seven-dragon-temples': {
    title: 'Seven Shrines, Seven Silences',
    pages: [
      'The old mapmakers called them the Seven Dragon Temples. Not because dragons lived there, but because seven is the number of breaths a temple takes before it decides to forget a place exists.',
      'Each shrine is hidden inside a room that refuses to be mapped -- a chamber the corridors reroute around the way a throat reroutes around a swallowed bone.',
      'Find all seven. Let the mountain remember what it was built to hold.',
    ],
  },
  'ramen-recipe-hunt': {
    title: 'The Broth That Remembers',
    pages: [
      "The ramen master's broth has no business being this good in a place where water tastes like old decisions and the walls occasionally weep.",
      'Three rare ingredients -- not because three is a magic number, but because the broth refuses to work with fewer. This is not negotiation. It is a boundary.',
      'Collect them from different parts of the biome. Each ingredient remembers a different season. The broth needs all of them to dream properly.',
    ],
  },
};

type CompletionPair = readonly [string, string];

const QUEST_COMPLETION_LINES: Readonly<Record<string, CompletionPair>> = {
  'eat-5-apples': [
    'Five apples! Excellent. I still have absolutely no idea whether snakes like them.',
    'I told my neighbor about the apple experiment. Now he wants a control group.',
  ],
  'archaeology.museum-curator': [
    'Those artifacts are a fine addition to the museum. Thank you for recovering them.',
    'The collection is looking much more like a museum these days, thanks to you.',
  ],
  'farm-helping-hand': [
    'Thanks for getting those crops planted and watered. That took a load off my shoulders.',
    'I remember your help in the fields. Come by anytime.',
  ],
  'magic-first-spell': [
    'A spell of your own! Keep practicing, and mind where you aim.',
    'Good to see my favorite student of experimental magic again.',
  ],
  'alchemy-basics': [
    'You brewed the Phase Potion. Nicely done!',
    'I remember your first brew. Not a single catastrophe worth mentioning.',
  ],
  'hide-collector': [
    'Thanks for collecting those hides. That coat might have a future after all.',
    'I still appreciate your help with the hides.',
  ],
};

/** A quest giver remembers completed work, never re-offers the objective or reward.
 * Always return two nonempty lines for the conversation acknowledgment rotation.
 */
export function getQuestCompletionLines(quest: Pick<Quest, 'id' | 'label'>): CompletionPair {
  const language = i18n.getCurrentLanguage();
  const label = i18n.getQuestString(quest.id)?.label ?? quest.label;
  if (language === 'es') {
    return [
      `Gracias por tu ayuda con «${label}». Me alegra que hayas terminado el trabajo.`,
      'Todavía recuerdo lo que hiciste por mí. Me alegra verte de nuevo.',
    ];
  }
  if (language === 'fr') {
    return [
      `Merci pour ton aide avec « ${label} ». Je suis ravi que le travail soit terminé.`,
      'Je me souviens encore de ce que tu as fait pour moi. Heureux de te revoir.',
    ];
  }
  return (
    QUEST_COMPLETION_LINES[quest.id] ?? [
      `Thanks for helping me with "${label}". I appreciate you seeing it through.`,
      'I still remember the work you did for me. Good to see you again.',
    ]
  );
}

export function getQuestDialogue(
  quest: Pick<Quest, 'id' | 'label' | 'description'>,
): QuestDialogue {
  const translation = i18n.getQuestDialogue(quest.id);
  const revised = [
    'farm-helping-hand',
    'magic-first-spell',
    'alchemy-basics',
    'buy-2-upgrades',
  ].includes(quest.id);
  const authored = AUTHORED_QUEST_OFFERS[quest.id];
  const englishOffer = authored ? { title: quest.label, pages: [...authored] } : undefined;
  const dialogue = (i18n.getCurrentLanguage() === 'en' ? englishOffer : undefined) ??
    (revised ? CUSTOM_DIALOGUES[quest.id] : translation) ??
    englishOffer ??
    CUSTOM_DIALOGUES[quest.id] ?? {
      title: i18n.getQuestString(quest.id)?.label ?? quest.label,
      pages: buildFallbackQuestPages(quest),
    };
  const reward = questRewardPreview(quest.id);
  return {
    ...dialogue,
    pages: [
      ...dialogue.pages,
      'Objective: ' +
        (i18n.getQuestString(quest.id)?.description ?? quest.description) +
        (reward ? '\nReward: ' + reward : ''),
    ],
  };
}

function buildFallbackQuestPages(quest: Pick<Quest, 'id' | 'label' | 'description'>): string[] {
  const description = i18n.getQuestString(quest.id)?.description ?? quest.description;
  const voice = questVoiceFor(quest.id);
  return [voice.opening(description), voice.stakes, voice.ask];
}

function questVoiceFor(id: string): {
  opening(description: string): string;
  stakes: string;
  ask: string;
} {
  if (/hunt|bear|rabbit|wolf|hide|herd/i.test(id)) {
    return {
      opening: (description) =>
        `"Tracks crossed the road this morning, and none of them looked polite. ${description}. Do not make that face; brave faces get bitten first."`,
      stakes:
        '"If the beasts keep learning our paths, the village becomes a pantry with lanterns. I refuse to be shelved."',
      ask: '"Go handle it. Come back with proof, and if the proof is ugly, good. Ugly proof lies less."',
    };
  }
  if (/apple|honey|food|snack|ramen/i.test(id)) {
    return {
      opening: (description) =>
        `"I need food moved before hunger starts making speeches. ${description}. Simple? No. Nothing edible stays simple down here."`,
      stakes:
        '"People get poetic about starvation after they have eaten. The rest of us count portions and pretend counting is hope."',
      ask: '"Bring what I asked for. I will thank you properly, which means quickly, before pride ruins the useful part."',
    };
  }
  if (/room|explore|treasure|loot|power|length|score/i.test(id)) {
    return {
      opening: (description) =>
        `"The maze has been acting smug. ${description}. I want you to bruise its confidence."`,
      stakes:
        '"Every room you survive becomes a witness. Every witness makes the dark less comfortable with its own story."',
      ask: '"Go on, then. Make progress loud enough that even the walls have to admit it happened."',
    };
  }
  if (/goblin|ledger|tax|debt|purchase/i.test(id)) {
    return {
      opening: (description) =>
        `"A ledger has developed an appetite, and unfortunately it has learned your shape. ${description}."`,
      stakes:
        '"Debt is just a ghost that discovered arithmetic. Ignore it too long and it starts wearing official shoes."',
      ask: '"Settle the matter before someone stamps your name so hard it becomes a sentence."',
    };
  }
  return {
    opening: (description) =>
      `"Listen. I would not ask if the task were only a task. ${description}. Around here, errands grow teeth when ignored."`,
    stakes:
      '"I have outlived too many companions to mistake small work for harmless work. Every request leans against some older sorrow."',
    ask: '"Take the burden if you mean to. Refuse if you must. But do not insult either choice by pretending it weighs nothing."',
  };
}
