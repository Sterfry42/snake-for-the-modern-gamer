import type { Actor } from '../../actorTypes.js';
import type { VillageArchetype } from '../../../world/village.js';
import type { ActorVoiceEntry } from '../voiceTypes.js';

/** Ordinary living-world dialogue is reusable across barks, openings and Talk. */
export const LIVING_WORLD_VOICE: readonly ActorVoiceEntry[] = [
  {"id":"living-village-normal-1","bucket":"talk","topic":"talk.local.village","text":"Someone has to keep the lanterns lit.","priority":58,"villageArchetypes":["normal"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-normal-2","bucket":"talk","topic":"talk.local.village","text":"A good bench and a little company. That is enough for me.","priority":58,"villageArchetypes":["normal"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-normal-3","bucket":"talk","topic":"talk.local.village","text":"The market smells better than my cooking.","priority":58,"villageArchetypes":["normal"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-normal-4","bucket":"talk","topic":"talk.local.village","text":"People come for supplies and stay for the gossip.","priority":58,"villageArchetypes":["normal"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-normal-5","bucket":"talk","topic":"talk.local.village","text":"There is a place to rest here, if you need one.","priority":58,"villageArchetypes":["normal"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-crossroads-1","bucket":"talk","topic":"talk.local.village","text":"Every path brings a different story.","priority":58,"villageArchetypes":["crossroads"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-crossroads-2","bucket":"talk","topic":"talk.local.village","text":"Half the people I meet are on their way somewhere else.","priority":58,"villageArchetypes":["crossroads"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-crossroads-3","bucket":"talk","topic":"talk.local.village","text":"The best directions usually come with three contradictory opinions.","priority":58,"villageArchetypes":["crossroads"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-crossroads-4","bucket":"talk","topic":"talk.local.village","text":"If you are lost, at least you picked a popular place to get lost.","priority":58,"villageArchetypes":["crossroads"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-crossroads-5","bucket":"talk","topic":"talk.local.village","text":"Travelers leave a little dust and take a little news.","priority":58,"villageArchetypes":["crossroads"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-farming-1","bucket":"talk","topic":"talk.local.village","text":"The soil does not care what your plans were.","priority":58,"villageArchetypes":["farming"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-farming-2","bucket":"talk","topic":"talk.local.village","text":"I like a day when the only thing growing faster than the crops is my appetite.","priority":58,"villageArchetypes":["farming"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-farming-3","bucket":"talk","topic":"talk.local.village","text":"Plant in hope. Harvest in a hurry.","priority":58,"villageArchetypes":["farming"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-farming-4","bucket":"talk","topic":"talk.local.village","text":"The fields could use another pair of hands. Do snakes have an equivalent?","priority":58,"villageArchetypes":["farming"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-farming-5","bucket":"talk","topic":"talk.local.village","text":"A seed is a very small promise.","priority":58,"villageArchetypes":["farming"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-fishing-1","bucket":"talk","topic":"talk.local.village","text":"The fish have been very selective about who they meet.","priority":58,"villageArchetypes":["fishing"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-fishing-2","bucket":"talk","topic":"talk.local.village","text":"A quiet morning by the water beats a loud afternoon anywhere else.","priority":58,"villageArchetypes":["fishing"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-fishing-3","bucket":"talk","topic":"talk.local.village","text":"Never brag about a fish until it is out of the water.","priority":58,"villageArchetypes":["fishing"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-fishing-4","bucket":"talk","topic":"talk.local.village","text":"I came for the fish. I stayed for the peace and quiet.","priority":58,"villageArchetypes":["fishing"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-fishing-5","bucket":"talk","topic":"talk.local.village","text":"Mind the bank. The water does not negotiate.","priority":58,"villageArchetypes":["fishing"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-forest-1","bucket":"talk","topic":"talk.local.village","text":"Listen for the wind before you listen for the stories.","priority":58,"villageArchetypes":["forest"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-forest-2","bucket":"talk","topic":"talk.local.village","text":"The trees have been here longer than our houses.","priority":58,"villageArchetypes":["forest"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-forest-3","bucket":"talk","topic":"talk.local.village","text":"I know the way home by the gaps in the canopy.","priority":58,"villageArchetypes":["forest"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-forest-4","bucket":"talk","topic":"talk.local.village","text":"Do not take the first quiet path for granted.","priority":58,"villageArchetypes":["forest"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-village-forest-5","bucket":"talk","topic":"talk.local.village","text":"Some say the wise old snake always climbed. Out here I understand why.","priority":58,"villageArchetypes":["forest"],"tags":["village","ambient","opening"],"source":"fallback"},
  {"id":"living-generic-1","bucket":"talk","topic":"talk.generic","text":"A little preparation is cheaper than a big apology.","priority":22,"personalityTags":["practical"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-2","bucket":"talk","topic":"talk.generic","text":"I count the supplies before I count my blessings.","priority":22,"personalityTags":["practical","lawful"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-3","bucket":"talk","topic":"talk.generic","text":"I hope something nice happens to you today.","priority":22,"personalityTags":["kind","softhearted"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-4","bucket":"talk","topic":"talk.generic","text":"It costs nothing to make room for somebody.","priority":22,"personalityTags":["kind","sentimental"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-5","bucket":"talk","topic":"talk.generic","text":"Every inconvenience is a business idea in disguise.","priority":22,"personalityTags":["greedy"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-6","bucket":"talk","topic":"talk.generic","text":"I prefer my surprises with a receipt.","priority":22,"personalityTags":["greedy","goblin"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-7","bucket":"talk","topic":"talk.generic","text":"There are many reasons to be brave. I am still compiling them.","priority":22,"personalityTags":["cowardly","paranoid"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-8","bucket":"talk","topic":"talk.generic","text":"A suspicious noise is usually just an ordinary noise with ambition.","priority":22,"personalityTags":["cowardly","paranoid"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-9","bucket":"talk","topic":"talk.generic","text":"Even the smallest road has a horizon.","priority":22,"personalityTags":["poetic","melancholy"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-10","bucket":"talk","topic":"talk.generic","text":"I collect moments that do not fit in pockets.","priority":22,"personalityTags":["poetic","romantic"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-11","bucket":"talk","topic":"talk.generic","text":"I had an optimistic thought once. It passed.","priority":22,"personalityTags":["deadpan","cynical","sharp"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-12","bucket":"talk","topic":"talk.generic","text":"Small acts of courage count, too.","priority":22,"personalityTags":["brave","idealistic"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-13","bucket":"talk","topic":"talk.generic","text":"I am not prying. I am keeping informed.","priority":22,"personalityTags":["nosy"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-14","bucket":"talk","topic":"talk.generic","text":"A familiar face can make a very strange place feel like home.","priority":22,"personalityTags":["lonely","sentimental"],"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-15","bucket":"talk","topic":"talk.generic","text":"Did you have anything interesting planned today?","priority":15,"tags":["generic","ambient","opening"],"source":"fallback"},
  {"id":"living-generic-16","bucket":"talk","topic":"talk.generic","text":"I wonder how many apples a person could eat before becoming a legend.","priority":15,"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-generic-17","bucket":"talk","topic":"talk.generic","text":"Good to see someone out and about.","priority":15,"tags":["generic","ambient","opening"],"source":"fallback"},
  {"id":"living-generic-18","bucket":"talk","topic":"talk.generic","text":"There is always more world beyond the next room.","priority":15,"tags":["generic","ambient"],"source":"fallback"},
  {"id":"living-intro-1","bucket":"talk","topic":"talk.introduction","text":"I'm {{name}}. Tell me absolutely nothing interesting, if you dare.","priority":140,"personalityTags":["nosy"],"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-intro-2","bucket":"talk","topic":"talk.introduction","text":"Name's {{name}}. Introductions are free. Today.","priority":140,"personalityTags":["greedy"],"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-intro-3","bucket":"talk","topic":"talk.introduction","text":"I'm {{name}}. If the world needs a hand, mine is available.","priority":140,"personalityTags":["brave","idealistic"],"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-intro-4","bucket":"talk","topic":"talk.introduction","text":"They call me {{name}}. Names are little lanterns, I suppose.","priority":140,"personalityTags":["poetic","melancholy"],"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-intro-5","bucket":"talk","topic":"talk.introduction","text":"{{name}}. A pleasure, provided neither of us signs anything yet.","priority":140,"personalityTags":["goblin"],"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-intro-6","bucket":"talk","topic":"talk.introduction","text":"{{name}}. Well, this is a conversation I did not have on my list.","priority":140,"personalityTags":["deadpan","cynical"],"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-intro-7","bucket":"talk","topic":"talk.introduction","text":"I'm {{name}}. Please tell me you are the friendly kind of snake.","priority":140,"personalityTags":["cowardly","paranoid"],"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-intro-8","bucket":"talk","topic":"talk.introduction","text":"{{name}}, at your service. I am glad our paths crossed.","priority":140,"personalityTags":["romantic","kind"],"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-intro-9","bucket":"talk","topic":"talk.introduction","text":"Hello there. You can call me {{name}}.","priority":125,"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-intro-10","bucket":"talk","topic":"talk.introduction","text":"I don't think we have met. I'm {{name}}.","priority":125,"tags":["introduction"],"oncePerActor":true,"source":"fallback"},
  {"id":"living-opening-1","bucket":"talk","topic":"talk.generic","text":"Take your time. I am not charging by the minute.","priority":30,"roles":["shopkeeper","bartender"],"tags":["opening","shop"],"source":"fallback"},
  {"id":"living-opening-2","bucket":"talk","topic":"talk.generic","text":"Hello! Anything I can help you find?","priority":30,"roles":["shopkeeper","bartender"],"tags":["opening","shop"],"source":"fallback"},
  {"id":"living-opening-3","bucket":"talk","topic":"talk.generic","text":"Come on over. Let's see what you need.","priority":30,"roles":["shopkeeper","bartender"],"tags":["opening","shop"],"source":"fallback"},
  {"id":"living-opening-4","bucket":"talk","topic":"talk.generic","text":"Keep your eyes open and your fangs to yourself.","priority":30,"roles":["guard","gateGuard"],"tags":["opening","guard"],"source":"fallback"},
  {"id":"living-opening-5","bucket":"talk","topic":"talk.generic","text":"Anything unusual to report? Apart from the talking snake, I mean.","priority":30,"roles":["guard","gateGuard"],"tags":["opening","guard"],"source":"fallback"},
  {"id":"living-opening-6","bucket":"talk","topic":"talk.generic","text":"A peaceful shift would be a pleasant surprise.","priority":30,"roles":["guard","gateGuard"],"tags":["opening","guard"],"source":"fallback"},
];

export function livingWorldAmbientLines(actor: Actor, villageArchetype?: VillageArchetype): string[] {
  return LIVING_WORLD_VOICE.filter((entry) =>
    entry.tags.includes('ambient') &&
    (!entry.villageArchetypes || (villageArchetype !== undefined &&
      entry.villageArchetypes.includes(villageArchetype))) &&
    (!entry.personalityTags || entry.personalityTags.some((tag) => actor.personality.includes(tag))) &&
    (!entry.roles || entry.roles.includes(actor.role)),
  ).map((entry) => entry.text);
}
