import type { ActorVoiceEntry } from '../voiceTypes.js';

const lines = [
  [
    'survived',
    'I remember the last red moon. We used to barricade the doors and wait for morning.',
    'Recuerdo la última luna roja. Atrancábamos las puertas y esperábamos al amanecer.',
    'Je me souviens de la dernière lune rouge. On barricadait les portes en attendant le matin.',
  ],
  [
    'survived',
    "You never get used to it. You just get better at checking who's still here at dawn.",
    'Nunca te acostumbras. Solo aprendes a comprobar quién sigue aquí al amanecer.',
    "On ne s'y habitue jamais. On apprend juste à vérifier qui est encore là à l'aube.",
  ],
  [
    'hurt',
    "I woke up hurting. I don't even know who struck me. I hope they're all right.",
    'Desperté con dolor. Ni siquiera sé quién me golpeó. Espero que esté bien.',
    "Je me suis réveillé avec des douleurs. J'ignore qui m'a frappé. J'espère que cette personne va bien.",
  ],
  [
    'harmed',
    'I remember my hands moving before I could stop them. How do you apologize for that?',
    'Recuerdo que mis manos se movían antes de poder detenerlas. ¿Cómo se pide perdón por eso?',
    "Je me souviens de mes mains qui bougeaient sans que je puisse les arrêter. Comment s'excuser pour ça ?",
  ],
  [
    'killed',
    "Someone won't see another sunrise because of me. I know what the moon did. That doesn't make it easier.",
    'Alguien no volverá a ver el amanecer por mi culpa. Sé lo que hizo la luna. Eso no lo hace más fácil.',
    "Quelqu'un ne verra plus le soleil se lever à cause de moi. Je sais ce que la lune a fait. Ça ne change rien.",
  ],
  [
    'lore',
    "My grandmother kept a red-moon latch on every door. Said she'd seen three in her life.",
    'Mi abuela tenía un cerrojo para la luna roja en cada puerta. Decía haber visto tres en su vida.',
    'Ma grand-mère mettait un verrou de lune rouge à chaque porte. Elle disait en avoir vu trois dans sa vie.',
  ],
  [
    'lore',
    "When the moon goes red, put the knives away and keep away from the neighbors. That's just common sense.",
    'Cuando la luna se vuelve roja, guarda los cuchillos y evita a los vecinos. Es puro sentido común.',
    "Quand la lune rougit, range les couteaux et évite les voisins. C'est du bon sens.",
  ],
  [
    'lore',
    "There's no shame in hiding from a Blood Moon. The shame is pretending it can't happen again.",
    'No hay vergüenza en esconderse de una luna de sangre. Lo vergonzoso es fingir que no volverá a ocurrir.',
    "Il n'y a pas de honte à se cacher d'une lune de sang. La honte, c'est de croire qu'elle ne reviendra pas.",
  ],
  [
    'survived',
    'Well. The sun came up. Now we count the living and make breakfast.',
    'Bueno. Salió el sol. Ahora contamos a los vivos y hacemos el desayuno.',
    'Bon. Le soleil est levé. Maintenant, on compte les vivants et on prépare le petit-déjeuner.',
  ],
] as const;
export const MOON_VOICE: readonly ActorVoiceEntry[] = lines.map<ActorVoiceEntry>(
  ([fact, text], index) => ({
    id: `moon-voice-${index}`,
    bucket: 'talk',
    topic: 'talk.generic',
    text,
    priority: fact === 'lore' ? 42 : fact === 'killed' ? 115 : 98,
    species: ['human', 'goblin', 'moleman', 'angel', 'goblinAngel'],
    ...(fact === 'lore'
      ? {}
      : { memoryTags: ['blood-moon', `blood-moon-${fact}`], memorySources: ['personal' as const] }),
    tags: ['blood-moon', fact === 'lore' ? 'folklore' : 'aftermath'],
    source: fact === 'lore' ? 'lore' : 'memory',
  }),
);
export function translatedMoonVoice(id: string, language: string): string | undefined {
  const match = /^moon-voice-(\d+)$/.exec(id);
  if (!match) return undefined;
  const line = lines[Number(match[1])];
  return language === 'es' ? line?.[2] : language === 'fr' ? line?.[3] : undefined;
}
