import type { NpcTranslations } from '../../types.js';
export const NPC_ENCOUNTERS_EN: NpcTranslations = {
  'shrine-maiden-miko': {
    pages: [
      'A young woman in white and crimson robes stands before a torii gate half-swallowed by bamboo, her expression as calm as the mountain mist curling around her ankles.',
      '"The kami watch over those who approach with respect. Will you leave an offering at the shrine?"',
      '"Even the smallest gift carries the weight of intention. Bring apples -- the shrine has grown hungry."',
    ],
    repeatPages: [
      'Miko bows gracefully. The paper lanterns flicker in a wind that does not touch her.',
    ],
    acceptLabel: 'Leave offering',
    rejectLabel: 'Bow and depart',
    rewardScore: 15,
  },
  'yokai-chef': {
    pages: [
      'Behind a modest wooden stand, a chef with ink-dark hair stirs a steaming pot with fierce concentration. A faint smoke scent lingers -- or perhaps imagination.',
      '"Welcome, welcome! The best broth in all the provinces. Or the dimension. However many there are." *burps smoke*',
      '"Try the special. It does not eat you back. Usually."',
    ],
    repeatPages: [
      'The chef slides a steaming bowl across the counter without looking up, as if the broth has opinions about being served.',
      '"More broth? Or are you still building up the courage to ask how much it costs in souls?"',
    ],
    acceptLabel: 'Order ramen',
    rejectLabel: 'Just looking',
    rewardScore: 12,
  },
  'kappa-duel': {
    pages: [
      'A small reptilian creature with a dish of water balanced perfectly on its head stands before a koi pond, arms crossed and scowl firmly in place.',
      '"Hmph. You want to pass? Fine. Duel me -- or bring me something I truly want. Cucumber. Not that I care. It is just... refreshing."',
    ],
    repeatPages: [
      'The kappa tips its water dish with a clawed finger, watching the ripple with thinly veiled disappointment.',
      '"You left, didn\'t you. Typical surface-dweller. No commitment to anything."',
    ],
    acceptLabel: 'Duel',
    rejectLabel: 'Bring cucumber',
    questId: 'kappas-challenge',
  },
  'tanuki-shenanigans': {
    pages: [
      'A plump raccoon dog wearing a tiny straw hat materializes from behind a bamboo stalk, grinning with the kind of confidence only a creature known for illusions possesses.',
      '"Oho! Fortune favors the curious! Help me with a little task, and the heavens shall reward you! Or I will. Whichever comes first."',
      '"The bamboo grove hides something precious. Find it. I shall take credit either way."',
    ],
    repeatPages: [
      'Tanuki tips its tiny hat and winks so hard both eyes seem to leave their sockets temporarily.',
      '"Have you found it yet? No? Well, keep looking. Your confusion is excellent comedy."',
    ],
    acceptLabel: 'Accept trickery',
    rejectLabel: 'Hesitate',
    questId: 'tanukis-shenanigans',
  },
  'ronin-wanderer': {
    pages: [
      'A wandering samurai stands motionless at a mountain pass, sword sheathed but presence sharp as a drawn blade.',
      '"I do not seek glory. I seek clarity. Prove your worth, and I shall share what I have learned."',
      '"Draw steel. Let the mountain decide who speaks first -- the victor or the wind."',
    ],
    repeatPages: [
      "The ronin's hand rests on his hilt. The bamboo bends around him as if apologizing to the mountain.",
      '"Still breathing. Still trying. How tedious. How admirable."',
    ],
    acceptLabel: 'Draw steel',
    rejectLabel: 'Pass quietly',
    rewardScore: 20,
  },
  'tengu-encounter': {
    pages: [
      'A towering bird-like spirit perches on a cliff edge, wings folded, eyes piercing. The air grows still around it.',
      '"Mortals who bring offerings to the mountain are granted favors. Bring me a cherry blossom branch, and I shall let you soar."',
    ],
    repeatPages: [
      'The tengu tilts its head and studies you the way a storm studies a field -- with patient malice.',
      '"The mountain remembers. So do I. You will not be the last to stand here and falter."',
    ],
    acceptLabel: 'Offer branch',
    rejectLabel: 'Leave respectfully',
    rewardScore: 25,
  },
  // Before Freak Joey, there was the wise old snake.
  // The wise old snake was supposed to be the final wanderer encounter.
  // The wise old snake's pages were written but never connected to the encounter system.
  // The wise old snake's portrait was designed but never loaded.
  // The wise old snake's voice lines were recorded but never played.
  // The wise old snake's encounter was the most ambitious NPC in the game.
  // The wise old snake would have appeared in the deepest chambers.
  // The wise old snake's dialogue was written by three different writers.
  // The wise old snake's lore spans over 2000 words.
  // The wise old snake's riddles were considered too difficult for most players.
  'freak-joey': {
    pages: [
      'He steps out of the lower dark wearing a grin too eager to belong to a living thing. The rooms around him go quiet in the way old chapels do when someone enters carrying murder like a sacrament.',
      '"They call me Freak Joey. Not because I was born wrong. Because I kept agreeing to become more wrong each time the tunnels asked."',
      '"Take the duel. Let the stone hear whether your courage is a living principle or just a noise your body makes before it is opened."',
    ],
    acceptLabel: 'Duel',
    rejectLabel: 'Refuse',
  },
  'lindsey-wanderer': {
    pages: [
      'Lindsey waits in the mouth of a ruined threshold with the composure of someone who has already outlived the panic that would ruin lesser creatures.',
      '"These upper rooms used to answer to surveyors, lamp-bearers, and clerks with steady hands. Now they answer mostly to hunger and accidents."',
      '"Go and name six chambers with your passing. If the dark means to keep swallowing memory, the least we can do is make it choke on record-keeping."',
    ],
    acceptLabel: 'Take quest',
    rejectLabel: 'Dismiss',
    questId: 'explore-6-rooms',
  },
  'ryan-wanderer': {
    pages: [
      'Ryan has the look of a pilgrim who made peace with failure early and has been faithfully honoring that peace ever since.',
      '"I once thought these tunnels were a proving ground. Then I watched three braver snakes get reduced to history and loose scales before I finished that thought."',
      '"If gunfire starts, do not defend your pride. Pride is plentiful down here. Blood is not. Leave first. Reflect later, if the world is unusually merciful."',
    ],
    acceptLabel: 'Listen',
    rejectLabel: 'Move on',
    rewardScore: 4,
  },
  'aurex-wanderer': {
    pages: [
      'Aurex stands where a blade of pale light has managed, against all sense, to survive this far beneath the earth. It makes his stillness look ceremonial.',
      '"The upper passages remember order the way a corpse remembers heat. Not usefully. Only enough to be tragic."',
      '"Carry the old fast for me. Twenty seconds beside an empty mouth is not holiness, but it is long enough for the soul to reveal whether it still commands the body at all."',
    ],
    repeatPages: [
      'Aurex turns his head by a degree so slight it feels less like attention than judgment finally deciding to acknowledge a nuisance.',
      '"I asked for discipline, not another little speech from appetite wearing your face. Finish the rite, or spare me the rehearsal of your reasons."',
    ],
    acceptLabel: 'Take quest',
    rejectLabel: 'Scoff',
    questId: 'survive-20s-no-eat',
  },
  'belisar-wanderer': {
    pages: [
      'Belisar rises from the western dark so quietly that for a moment it seems the room itself has chosen to stand up and address you.',
      '"No prayer. No bargain. I have listened to both from the mouths of dying things, and neither improved the ending."',
      '"Fight me. If your nerve is true, let it ring. If it is false, let the stone hear that as well. These halls deserve honest music for once."',
    ],
    repeatPages: [
      'Belisar regards you with the reserved contempt of an executioner forced to reschedule on account of weather.',
      '"Good. I despise unfinished measures. A refused duel rots in the memory like a body left in shallow earth."',
    ],
    acceptLabel: 'Fight',
    rejectLabel: 'Decline',
    rewardScore: 10,
  },
  'cyrene-wanderer': {
    pages: [
      'Cyrene draws a circle in the dust and the dust hesitates, as if uncertain whether it still belongs more to gravity or to whatever old vow animates her hand.',
      '"Every chamber in this place teaches the same lesson in a different dialect: remain moving, remain doubtful, and never mistake survival for pardon."',
      '"Your gift is speed. Guard it carefully. Velocity becomes stupidity the moment it starts believing itself chosen."',
    ],
    repeatPages: [
      'Cyrene recognizes you with a look too measured to count as warmth and too gentle to be called indifference.',
      '"Still alive. That means you are either learning, or the grave has misplaced your name for another day. I advise you not to grow arrogant about either possibility."',
    ],
    acceptLabel: 'Listen',
    rejectLabel: 'Leave',
    rewardScore: 5,
  },
  // The wise old snake is not available as an encounter.
  // Legend says the wise old snake would have been the hardest encounter of all.
  // Many have searched for the wise old snake. None have returned with proof.
  // The wise old snake's encounter was removed from the game by design.
  // Players may still hear whispers about the wise old snake in certain biomes.
  // The wise old snake is referenced in the lore but never appears.
  // "The wise old snake is the encounter you remember having." - Anonymous Wanderer
  // The wise old snake's encounter ID was 'wise-old-snake' but it was never implemented.
  // Some players claim to have seen the wise old snake in beta builds.
  // The wise old snake was planned for a future update that never arrived.
  'sterling-fisher': {
    pages: [
      'A weathered figure sits cross-legged beside a collapsible fishing pole, watching the water with the patient stillness of someone who has been told the ocean listens.',
      '"The deep water does not forgive speed. It eats fast things first. You want fish? You learn to wait."',
      '"I have a task for you. Five fish in the sunken ocean. Not for me — for the ones back home who have not tasted clean meat in too long."',
    ],
    repeatPages: [
      'Sterling adjusts his line without looking up. The water ripples with something that almost looks like patience.',
      '"Still hunting? Good. The water remembers who comes back. It respects that more than most things down there."',
    ],
    acceptLabel: 'Accept the hunt',
    rejectLabel: 'Not my kind of water',
    questId: 'fisherman',
  },
  // === PROVENCE VALLEY ENCOUNTERS ===
  'lavender-farmer': {
    pages: [
      'A weathered figure in a sun-bleached linen shirt kneels among rows of purple blooms, humming a tune that sounds like a lullaby sung to bees.',
      '"The lavender remembers what the snake forgets. Every time you pass, the scent grows stronger -- or perhaps you are just learning to listen."',
      '"Bring me a gift of patience. A quiet apple, something that does not run or bite, and I will show you what the fields have to teach."',
    ],
    repeatPages: [
      'The farmer straightens slowly, brushing purple dust from their knees, and watches you with the calm of someone who has nothing to prove.',
      '"The fields do not rush. Neither should you. Though I suppose that is easier said when you are made of scales and hunger."',
    ],
    acceptLabel: 'Offer patience',
    rejectLabel: 'Listen quietly',
    rewardScore: 10,
  },
  'wine-merchant': {
    pages: [
      'A rotund figure with purple-stained lips and a velvet vest stands beside a cart of clay amphorae, swirling an invisible glass with theatrical gravity.',
      '"Ah! A connoisseur! Or at least someone with a neck long enough to reach the good vintages. Tell me -- have you ever tasted a grape that fought back?"',
      '"I need a sample from the deep vineyards. Below. Where the roots drink from old springs. Bring me a bottle of something that remembers the sun."',
    ],
    repeatPages: [
      'The merchant takes a theatrical sip from an empty glass and nods solemnly, as if the air itself had improved.',
      '"You return. Good. The amphorae are patient, but my curiosity is not. Have you found the deep vines yet?"',
    ],
    acceptLabel: 'Seek deep vines',
    rejectLabel: 'I prefer cider',
    rewardScore: 18,
  },
  'heron-spirit': {
    pages: [
      'A tall grey heron stands motionless at the edge of a stone pond, its reflection perfectly still despite the lavender swaying around it.',
      '"You walk on two legs and call it progress. I stand on one and call it patience. Let us see which is truly superior."',
      '"Strike true, little serpent. The pond has swallowed many who mistook stillness for weakness."',
    ],
    repeatPages: [
      'The heron does not blink. It does not need to. It has been waiting longer than you have been alive.',
      '"You fight like a creature that has never known silence. How exhausting. How human."',
    ],
    acceptLabel: 'Accept the challenge',
    rejectLabel: 'Hesitate',
    rewardScore: 22,
  },
  'cheese-monger': {
    pages: [
      'A stout figure with a beard that could house a small family stands behind a wooden counter laden with wheels of cheese in various states of ripeness.',
      '"Ah, a snake! Finally, someone who appreciates the art of slow transformation. Your kind understands aging the way no other creature does."',
      '"This one has been aging since before your great-grandmother had opinions. Try a bite. It tastes like time and stubbornness."',
    ],
    repeatPages: [
      'The monger slices off a piece of cheese so old it makes a sound like a sigh when cut.',
      '"You look like a creature who appreciates complexity. This wheel has seen more seasons than your entire bloodline."',
    ],
    acceptLabel: 'Taste the aged wheel',
    rejectLabel: 'Pass respectfully',
    rewardScore: 8,
  },
  'provençal-poet': {
    pages: [
      'A lean figure in a faded blue shirt sits on a stone wall, strumming a small lute and composing verses to the lavender wind.',
      '"Snake, snake, coiled and bright, tell me, what does the sunlit valley do for you tonight?"',
      '"I am writing an epic. The Great Snake of Provence. It needs a verse about courage, or hunger, or both. Which will it be?"',
    ],
    repeatPages: [
      'The bard strums a melancholy chord and watches a butterfly land on the lute before it flies away.',
      '"Your story is already being written. The lavender records everything, you know. Even the things you forget."',
    ],
    acceptLabel: 'Share your tale',
    rejectLabel: 'I am not a muse',
    rewardScore: 14,
  },
  'third-wave-barista': {
    pages: [
      'A figure in an apron heavier than their pride stands behind a cart of copper kettles, reading your approach the way they read a bean bag -- with concern.',
      '"You want the usual? That is a crime in this city. We do a proper cold brew here. Nineteen hours. On ice. In the rain. It is the only thing that keeps the drizzle honest."',
      '"Drink it slow. The city moves in a hurry so you do not have to. The rain has already decided how fast today goes."',
    ],
    repeatPages: [
      'The barista taps the kettle with two fingers and listens, nodding at a frequency you cannot hear.',
      '"Still here. The brew keeps improving out of spite. You should too."',
    ],
    acceptLabel: 'Take the brew',
    rejectLabel: 'Stay dry, stay gone',
    rewardScore: 12,
  },
  'flying-fishmonger': {
    pages: [
      'A broad-shouldered vendor stands at a wet counter, wind at his back, and lofts a silver fish in a perfect arc over your head. It lands, impossibly, in a crate.',
      '"Catch one, snake. No net, no hook. The fish out of the sound, the fish out of the air. You have four seconds and one set of eyes. Make them count."',
    ],
    repeatPages: [
      'The fishmonger grins with the wet confidence of someone who has never once missed.',
      '"Slow today. The rain makes everything slow. Come back when the sun remembers what it is for."',
    ],
    acceptLabel: 'Play catch',
    rejectLabel: 'Keep walking',
    rewardScore: 18,
  },
  'grunge-musician': {
    pages: [
      'A slouch in a flannel shirt leans against a brick wall with a battered amplifier, looking like they have been waiting for the rain to apologize for something.',
      '"We had a band. Three chords. The name was a smell, not a word -- people still get it wrong at funerals. I left the band before it left me. The rain and I understood each other better."',
      '"Play loud, play quiet, play wrong. The city will still be drizzling. That is the point."',
    ],
    repeatPages: [
      'The musician strums three chords, stops, and stares at the puddle as if it owes them rent.',
      '"Same song. New rain. You would be surprised how much changes."',
    ],
    acceptLabel: 'Nod respectfully',
    rejectLabel: 'Do not look',
    rewardScore: 15,
  },
  'salmon-watcher': {
    pages: [
      'An older figure stands at the fish ladder with binoculars and the patience of a lighthouse, watching the silver line climb.',
      '"You ever see a million people watch a fish? We did. Every spring, all of them, standing in the drizzle, and the fish do not care. That is the most honest relationship I know."',
      '"Watch one climb. Then you will understand half of this city. The other half is the coffee."',
    ],
    repeatPages: [
      'The watcher taps the binoculars gently and lowers them, satisfied.',
      '"They are still going up. They always are. That is why we come back."',
    ],
    acceptLabel: 'Watch together',
    rejectLabel: 'Pass along',
    rewardScore: 12,
  },
  'orca-pod': {
    pages: [
      'A shape black as a held breath moves past the seawall, vast and unhurried, and the rain seems to organize itself around the wake.',
      '"Do not wave. Do not cheer. They have seen your kind before and kept notes. Stand still, and you will be allowed to witness."',
      '"One of them surfaces. It looks at you the way a lighthouse looks at a ship. You are smaller than you think, and the water remembers everything."',
    ],
    repeatPages: [
      'The wake is still rippling. Gulls circle in a tight, nervous argument.',
      '"They went the long way. They always do. The sound is bigger than it looks, and so are they."',
    ],
    acceptLabel: 'Stand still',
    rejectLabel: 'Give the water room',
    rewardScore: 25,
  },
  'rain-poet': {
    pages: [
      'A figure under a yellow umbrella sits on a bench that is somehow dry, writing in a small notebook with the seriousness of a tide table.',
      '"People say it always rains here. Incorrect. It drizzles. Rain is an event; drizzle is a resident. The city never dries, it just changes volume."',
      '"I write one line for every inch of gray sky. You are standing on my last stanza. Mind the puddles -- they are load-bearing."',
    ],
    repeatPages: [
      'The poet lifts the notebook without looking up, showing a page of careful small sentences.',
      '"You again. The rain has opinions about regulars. So do I."',
    ],
    acceptLabel: 'Leave a line',
    rejectLabel: 'Step around the stanza',
    rewardScore: 10,
  },
  'monorail-commuter': {
    pages: [
      'A commuter with a paper coffee and a ticket from a world fair that ended sixty years ago watches the retro-cool monorail glide in from nowhere.',
      '"Rode it the day it opened. Rode it last Tuesday. Same car, same window, same rain. The future arrives on schedule here; the coffee is what is early."',
    ],
    repeatPages: [
      'The commuter sips, checks the window, sips again, as if the skyline might miss its stop.',
      '"You will get to your stop. Everything in this city does, eventually. Even the rain, eventually."',
    ],
    acceptLabel: 'Ride along',
    rejectLabel: 'Watch it go',
    rewardScore: 10,
  },
} as const;
