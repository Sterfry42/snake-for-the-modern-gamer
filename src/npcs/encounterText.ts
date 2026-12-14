import { i18n } from '../i18n/i18nManager.js';

// English is the canonical authored text; dynamic names are interpolated only
// after translation, so identity checks never depend on translated strings.
const lines: Record<string, readonly [string, string]> = {
  'I heard that you helped {name} with a healing potion. Thank you.': [
    'Me han contado que ayudaste a {name} con una poción curativa. Gracias.',
    "J'ai entendu dire que tu avais aidé {name} avec une potion de soin. Merci.",
  ],
  'I heard you traveled with {name}. Small world!': [
    'Me han contado que viajaste con {name}. ¡Qué pequeño es el mundo!',
    "J'ai entendu dire que tu avais voyagé avec {name}. Le monde est petit !",
  ],
  'Hand over that potion!': ['¡Dame esa poción!', 'Donne-moi cette potion !'],
  'I need it for the road!': ['¡La necesito para el camino!', "J'en ai besoin pour la route !"],
  'First one to yield buys dinner.': [
    'Quien se rinda primero paga la cena.',
    'Le premier qui cède paie le dîner.',
  ],
  'Fine. Nothing below the belt.': [
    'Vale. Nada por debajo del cinturón.',
    "D'accord. Pas de coups bas.",
  ],
  'My feet have had quite enough of today.': [
    'Mis pies ya han tenido suficiente por hoy.',
    "Mes pieds en ont assez pour aujourd'hui.",
  ],
  'We can rest here a while.': [
    'Podemos descansar aquí un rato.',
    'On peut se reposer ici un moment.',
  ],
  'Next town, then a proper meal.': [
    'En el próximo pueblo, una comida de verdad.',
    'Au prochain village, un vrai repas.',
  ],
  'You said that two rooms ago.': [
    'Eso dijiste hace dos salas.',
    'Tu as dit ça il y a deux salles.',
  ],
  'Pleasure doing business.': ['Un placer hacer negocios.', 'Ravi de faire affaire.'],
  'That was my last potion.': ['Era mi última poción.', "C'était ma dernière potion."],
  'All right! You win. Dinner is on me.': [
    '¡Vale! Ganaste. Yo pago la cena.',
    "D'accord ! Tu as gagné. Je paie le dîner.",
  ],
  'Good bout. Now, about that dinner...': [
    'Buen combate. Y ahora, esa cena...',
    'Beau combat. Et ce dîner, alors...',
  ],
  'Enough. I need to get out of here.': [
    'Basta. Tengo que irme de aquí.',
    'Ça suffit. Il faut que je parte.',
  ],
  'Well, we had better get moving.': [
    'Bueno, será mejor que sigamos.',
    'Bon, il vaut mieux repartir.',
  ],
  'Lead the way!': ['¡Guía tú!', 'Montre le chemin !'],
  'This is as far as I go. Safe travels.': [
    'Hasta aquí llego. Buen viaje.',
    "Je m'arrête ici. Bonne route.",
  ],
  "I'll put the meat on. Keep an eye out.": [
    'Pondré la carne al fuego. Vigila.',
    "Je mets la viande à cuire. Ouvre l'œil.",
  ],
  'Smells almost like dinner.': ['Casi huele a cena.', 'Ça sent presque le dîner.'],
  'Your turn to keep watch.': ['Te toca vigilar.', 'À toi de monter la garde.'],
  'A little rest did me good.': [
    'Me ha sentado bien descansar.',
    "Un peu de repos m'a fait du bien.",
  ],
  "No time for dinner. Let's go!": [
    '¡No hay tiempo para cenar! ¡Vamos!',
    'Pas le temps de dîner. On file !',
  ],
  'I heard.': ['Ya me enteré.', "J'ai entendu."],
  'Did you hear? {story}': ['¿Te enteraste? {story}', 'Tu as entendu ? {story}'],
  '{name} said the snake helped them with a healing potion.': [
    '{name} contó que la serpiente le dio una poción curativa.',
    '{name} a dit que le serpent lui avait donné une potion de soin.',
  ],
  '{name} said they traveled with the snake.': [
    '{name} contó que viajó con la serpiente.',
    '{name} a dit avoir voyagé avec le serpent.',
  ],
  '{name} told me you helped them with a healing potion. Thank you.': [
    '{name} me contó que le diste una poción curativa. Gracias.',
    "{name} m'a dit que tu lui avais donné une potion de soin. Merci.",
  ],
  '{name} told me you traveled together. Small world!': [
    '{name} me contó que viajaron juntos. ¡Qué pequeño es el mundo!',
    "{name} m'a dit que vous aviez voyagé ensemble. Le monde est petit !",
  ],
  'You again. Still alive, thanks to that potion of yours.': [
    'Tú otra vez. Sigo con vida gracias a tu poción.',
    'Encore toi. Toujours en vie grâce à ta potion.',
  ],
  'There you are! I never forgot that potion you gave me.': [
    '¡Ahí estás! Nunca olvidé la poción que me diste.',
    "Te voilà ! Je n'ai jamais oublié la potion que tu m'as donnée.",
  ],
  'Well, look who it is! Remember when we traveled together?': [
    '¡Mira quién está aquí! ¿Recuerdas cuando viajamos juntos?',
    'Tiens, qui voilà ! Tu te souviens de notre voyage ensemble ?',
  ],
  "I told my spouse you were trouble. They've been insufferable about how wrong I was.": [
    'Le dije a mi pareja que eras un problema. No para de recordarme lo mucho que me equivoqué.',
    "J'ai dit à mon conjoint que tu étais à éviter. Depuis, on n'arrête pas de me rappeler mon erreur.",
  ],
  "I'll admit it. I had you pegged wrong. Been telling people that, too.": [
    'Lo admito. Me equivoqué contigo. También se lo he contado a otros.',
    "Je l'admets. Je me suis trompé à ton sujet. Je l'ai même dit aux autres.",
  ],
  "I defended you when people said you were dangerous. Made me look like an idiot, didn't you?": [
    'Te defendí cuando decían que eras peligroso. Me dejaste en ridículo, ¿eh?',
    "Je t'ai défendu quand on disait que tu étais dangereux. Tu m'as fait passer pour un idiot, hein ?",
  ],
  'Oh, absolutely not. I remember you.': [
    'Ah, de ninguna manera. Me acuerdo de ti.',
    'Ah, certainement pas. Je me souviens de toi.',
  ],
  'THERE you are! I thought something had happened to you.': [
    '¡AHÍ estás! Pensé que te había pasado algo.',
    "Te VOILÀ ! Je croyais qu'il t'était arrivé quelque chose.",
  ],
  "Well, look who's still alive. Good to see you.": [
    'Mira quién sigue con vida. Me alegra verte.',
    'Tiens, toujours en vie ! Ça fait plaisir de te voir.',
  ],
  "TWO DAYS, SNAKE! I'M A MAN OF MY WORD!": [
    '¡DOS DÍAS, SERPIENTE! ¡SOY DE PALABRA!',
    'DEUX JOURS, SERPENT ! JE TIENS PAROLE !',
  ],
  "I've been training. This time, I'm ready!": [
    'He estado entrenando. ¡Esta vez estoy listo!',
    'Je me suis entraîné. Cette fois, je suis prêt !',
  ],
  'I learned FIREBOLT. I have been practicing on vegetables.': [
    'Aprendí RAYO DE FUEGO. He practicado con verduras.',
    "J'ai appris le TRAIT DE FEU. Je me suis entraîné sur des légumes.",
  ],
  'Recognize me? I brought a little insurance this time.': [
    '¿Me reconoces? Esta vez traje un pequeño seguro.',
    "Tu me reconnais ? Cette fois, j'ai pris une petite assurance.",
  ],
  'I have a potion and a PLAN! Mostly a potion.': [
    '¡Tengo una poción y un PLAN! Sobre todo una poción.',
    "J'ai une potion et un PLAN ! Surtout une potion.",
  ],
  'You will bleed for this!': ['¡Pagarás con sangre!', 'Tu vas payer de ton sang !'],
  'YOU! Remember me? {name}, the greatest bandit to ever live?': [
    '¡TÚ! ¿Te acuerdas de mí? ¡{name}, el mejor bandido de todos los tiempos!',
    'TOI ! Tu te souviens de moi ? {name}, le plus grand bandit de tous les temps !',
  ],
  "Running away was very clever. Next time you won't be so lucky.": [
    'Huir fue muy astuto. La próxima vez no tendrás tanta suerte.',
    "T'enfuir était très malin. La prochaine fois, tu n'auras pas autant de chance.",
  ],
  "Two days. I'll be back.": ['Dos días. Volveré.', 'Deux jours. Je reviendrai.'],
  'You. You ate my brother, {name}. A bandit, sure, but MY brother.': [
    'Tú. Te comiste a mi hermano, {name}. Un bandido, sí, pero MI hermano.',
    'Toi. Tu as mangé mon frère, {name}. Un bandit, certes, mais MON frère.',
  ],
  "We didn't even have anything to bury. You will bleed for this.": [
    'Ni siquiera teníamos nada que enterrar. Pagarás con sangre.',
    "On n'avait même rien à enterrer. Tu vas payer de ton sang.",
  ],
  'You. Remember me? You ate me WHOLE.': [
    'Tú. ¿Me recuerdas? Me comiste ENTERO.',
    "Toi. Tu te souviens de moi ? Tu m'as avalé TOUT ENTIER.",
  ],
  'An angel granted me another life. And with this life, I intend to end yours.': [
    'Un ángel me concedió otra vida. Y con ella pienso acabar con la tuya.',
    "Un ange m'a offert une nouvelle vie. Et je compte bien m'en servir pour mettre fin à la tienne.",
  ],
  'Two days, snake. I will be back.': [
    'Dos días, serpiente. Volveré.',
    'Deux jours, serpent. Je reviendrai.',
  ],
  'THERE you are! Had a feeling I might run into you out here.': [
    '¡AHÍ estás! Tenía el presentimiento de encontrarte por aquí.',
    "Te VOILÀ ! J'avais le pressentiment de te croiser par ici.",
  ],
  'Good grief, look at you. Here. Take this. I picked up an extra potion.': [
    'Madre mía, mírate. Toma. Conseguí una poción de más.',
    "Mon Dieu, regarde-toi. Tiens. J'ai pris une potion en plus.",
  ],
  'Well, look who it is! Still remember that potion you gave me.': [
    '¡Mira quién está aquí! Aún recuerdo la poción que me diste.',
    'Tiens, qui voilà ! Je me souviens encore de ta potion.',
  ],
  'Thought I would come say thank you properly.': [
    'Pensé que debía venir a darte las gracias como es debido.',
    'Je voulais venir te remercier comme il se doit.',
  ],
  'Fancy meeting you again! Remember our little trip?': [
    '¡Qué casualidad! ¿Recuerdas nuestro pequeño viaje?',
    'Quelle surprise ! Tu te souviens de notre petit voyage ?',
  ],
  'Good to see you made it.': [
    'Me alegra ver que llegaste.',
    'Ça fait plaisir de te revoir en un seul morceau.',
  ],
  "Well, look who it is! Haven't seen you in a while.": [
    '¡Mira quién está aquí! Hace tiempo que no te veía.',
    'Tiens, qui voilà ! Ça faisait un moment.',
  ],
  "I was passing through. Thought I'd come say hello.": [
    'Estaba de paso. Pensé en venir a saludarte.',
    "J'étais de passage. Je voulais te dire bonjour.",
  ],
  'Face them': ['Enfrentarte', "L'affronter"],
  'Face the warning': ['Escuchar la advertencia', "Écouter l'avertissement"],
  Refuse: ['Rechazar', 'Refuser'],
  Dismiss: ['Despedir', 'Congédier'],
  'Take potion': ['Tomar poción', 'Prendre la potion'],
  'Catch up': ['Ponerse al día', 'Prendre des nouvelles'],
  'Say goodbye': ['Despedirse', 'Dire au revoir'],
  'Thank you. I owe you one.': ['Gracias. Te debo una.', "Merci. Je t'en dois une."],
  'Not enough score for this purchase.': [
    'No tienes suficientes puntos para esta compra.',
    'Pas assez de points pour cet achat.',
  ],
  'You do not have the requested item.': [
    'No tienes el objeto solicitado.',
    "Tu n'as pas l'objet demandé.",
  ],
};
export function encounterText(english: string, values: Record<string, string> = {}): string {
  const language = i18n.getCurrentLanguage();
  const quote = english.startsWith('"') && english.endsWith('"');
  const key = quote ? english.slice(1, -1) : english;
  const variants = lines[key];
  const translated =
    (language === 'es' ? variants?.[0] : language === 'fr' ? variants?.[1] : undefined) ?? key;
  const result = translated.replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match);
  return quote ? `"${result}"` : result;
}
