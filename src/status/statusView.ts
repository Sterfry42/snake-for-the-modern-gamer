import {
  hydration,
  tier,
  restBonus,
  restRooms,
  type Reader,
  CANTEEN,
  BOTTLE,
} from './conditions.js';
import type { LanguageId } from '../i18n/types.js';

export const words = (lang: LanguageId, en: string, es: string, fr: string) =>
  lang === 'es' ? es : lang === 'fr' ? fr : en;
export const statusLabel = (lang: LanguageId) => words(lang, 'Status', 'Estado', 'État');
export const sip = (lang: LanguageId) =>
  words(
    lang,
    'You take a sip from your trusty Vault 34 canteen.',
    'Bebes de tu fiel cantimplora del Refugio 34.',
    'Tu bois une gorgée de ta fidèle gourde de l’abri 34.',
  );
export interface Condition {
  id: string;
  title: string;
  detail: string;
  source: string;
  duration: string;
  priority: number;
  ticks?: number;
  total?: number;
}
type Effect = { id: string; remainingTicks: number };
export function activeConditions(r: Reader, lang: LanguageId): Condition[] {
  const t = (a: string, b: string, c: string) => words(lang, a, b, c);
  const n = (key: string) => Number(r.getFlag(key) ?? 0);
  const list: Condition[] = [];
  const ticks = (value: number) => value + ' ' + t('ticks', 'pasos', 'pas');
  const timed = (
    id: string,
    title: string,
    detail: string,
    source: string,
    left: number,
    total: number,
    priority: number,
  ) => {
    if (left > 0)
      list.push({ id, title, detail, source, duration: ticks(left), priority, ticks: left, total });
  };
  const level = tier(hydration(r));
  const drink = r.getFlag<string>('status.drinkSource');
  const water = t(
    'Drink water or visit a fountain.',
    'Bebe agua o busca una fuente.',
    'Bois de l’eau ou cherche une fontaine.',
  );
  const sources: Record<string, string> = {
    [CANTEEN]: t('Vault 34', 'Refugio 34', 'Abri 34'),
    [BOTTLE]: t('Water bottle', 'Agua', 'Eau'),
    well: t('Town well', 'Pozo', 'Puits'),
    'produce-melon': t('Melon', 'Melón', 'Melon'),
    fountain: t('Fountain', 'Fuente', 'Fontaine'),
    sink: t('Sink', 'Fregadero', 'Évier'),
    inn: t('Inn', 'Posada', 'Auberge'),
    apple: t('Apple', 'Manzana', 'Pomme'),
    'orange-juice': t('Orange juice', 'Zumo', 'Jus d’orange'),
    beer: t('Beer', 'Cerveza', 'Bière'),
    wine: t('Wine', 'Vino', 'Vin'),
    ramen: 'Ramen',
  };
  const source = drink ? sources[drink] : undefined;
  const hydrationLabel = t('Hydration', 'Hidratación', 'Hydratation');
  const dry = level === 'parched';
  if (level !== 'normal')
    list.push({
      id: level,
      priority: dry ? 90 : 0,
      title:
        level === 'hydrated'
          ? t('Hydrated', 'Hidratado', 'Hydraté')
          : dry
            ? t('Parched', 'Deshidratado', 'Déshydraté')
            : t('Thirsty', 'Sediento', 'Assoiffé'),
      source: level === 'hydrated' ? (source ?? hydrationLabel) : hydrationLabel,
      duration: level === 'hydrated' ? '≥ 80%' : dry ? '< 10%' : '10–29%',
      detail:
        level === 'hydrated'
          ? t(
              '22 steps per maneuver. Heat builds 15% slower.',
              '22 pasos por maniobra. Calor −15%.',
              '22 pas par manœuvre. Chaleur −15 %.',
            )
          : (dry
              ? t(
                  '26 steps per maneuver. Heat builds 15% faster.',
                  '26 pasos por maniobra. Calor +15%.',
                  '26 pas par manœuvre. Chaleur +15 %.',
                )
              : t('No penalty yet.', 'Sin penalización.', 'Aucune pénalité.')) +
            ' ' +
            water,
    });
  const alcohol = n('status.disorientedDriftInterval') === 4;
  timed(
    'drunk',
    t('Disoriented', 'Desorientado', 'Désorienté'),
    t(
      'Periodic sideways drift. Wait for it to wear off.',
      'Desvío lateral periódico. Espera a que pase.',
      'Déviation latérale périodique. Attends la fin.',
    ),
    alcohol ? sources.wine : sources.beer,
    n('status.disorientedTicks'),
    alcohol ? 140 : 100,
    80,
  );
  const potions = r.getFlag<{ activeEffects?: Effect[] }>('alchemy.state')?.activeEffects ?? [];
  const spells = r.getFlag<Effect[]>('spells.activeStatus') ?? [];
  const potion = t('Potion', 'Poción', 'Potion'),
    spell = t('Spell', 'Hechizo', 'Sort');
  for (const { id, remainingTicks: left } of potions) {
    switch (id) {
      case 'phase':
        timed(
          id,
          t('Phasing', 'Fase', 'Phase'),
          t(
            'Leave solid tiles before this ends.',
            'Sal de los muros antes del final.',
            'Quitte les murs avant la fin.',
          ),
          potion,
          left,
          60,
          110,
        );
        break;
      case 'shield':
        timed(
          id,
          t('Shield', 'Escudo', 'Bouclier'),
          t(
            'Temporary protection from collisions.',
            'Protección contra choques.',
            'Protection contre les chocs.',
          ),
          potion,
          left,
          70,
          85,
        );
        break;
      case 'speed':
        timed(
          id,
          t('Speed', 'Velocidad', 'Vitesse'),
          t('Step interval ×0.70', 'Intervalo ×0,70', 'Intervalle ×0,70'),
          potion,
          left,
          90,
          50,
        );
        break;
      case 'magnet':
        timed(
          id,
          t('Magnet', 'Imán', 'Aimant'),
          t('Pickup radius +8', 'Radio de recogida +8', 'Rayon de collecte +8'),
          potion,
          left,
          75,
          40,
        );
        break;
    }
  }
  for (const { id, remainingTicks: left } of spells) {
    switch (id) {
      case 'haste':
        timed(
          id,
          t('Haste', 'Prisa', 'Hâte'),
          t('Step interval ×0.80', 'Intervalo ×0,80', 'Intervalle ×0,80'),
          spell,
          left,
          60,
          55,
        );
        break;
      case 'mana-sip-cooldown':
        timed(
          id,
          t('Mana Sip', 'Sorbo de maná', 'Gorgée de mana'),
          t(
            'Wait before casting again.',
            'Espera para volver a lanzar.',
            'Attends avant de relancer.',
          ),
          spell,
          left,
          60,
          0,
        );
        break;
      case 'shimmer-cloak':
      case 'mirror-image':
        timed(
          id,
          id === 'mirror-image'
            ? t('Mirror Image', 'Reflejo', 'Reflet')
            : t('Shimmer Cloak', 'Capa brillante', 'Voile scintillant'),
          t('Temporary illusion ward.', 'Protección ilusoria.', 'Protection illusoire.'),
          spell,
          left,
          id === 'mirror-image' ? 3 : 12,
          75,
        );
        break;
    }
  }
  const juice = n('status.orangeJuiceSpeedBoostTicks');
  timed(
    'juice',
    sources['orange-juice'],
    t(
      'Step interval ×0.75. Double apple Score.',
      'Intervalo ×0,75. Puntos de manzana ×2.',
      'Intervalle ×0,75. Points de pomme ×2.',
    ),
    t('Drink', 'Bebida', 'Boisson'),
    juice,
    60,
    60,
  );
  const ward = n('fortitude.invulnerabilityTicks');
  if (ward > 0 && !potions.some((e) => e.id === 'shield' && e.remainingTicks >= ward))
    timed(
      'ward',
      t('Protected', 'Protegido', 'Protégé'),
      t('Temporary collision protection.', 'Protección temporal.', 'Protection temporaire.'),
      juice > 10 && ward === juice - 10
        ? sources['orange-juice']
        : t('Protection', 'Protección', 'Protection'),
      ward,
      Math.max(50, ward),
      ward > 3 || juice > 10 ? 83 : 0,
    );
  if (restRooms(r) > 0)
    list.push({
      id: 'rest',
      title: t('Well Rested', 'Descansado', 'Reposé'),
      detail:
        '+' +
        restBonus(r) +
        '% ' +
        t(
          'XP on Score gains. Discover new rooms to advance the timer.',
          'XP al ganar puntos. Explora nuevas salas.',
          'XP sur les points gagnés. Explore de nouvelles salles.',
        ),
      source: restBonus(r) === 10 ? sources.inn : t('Home', 'Casa', 'Maison'),
      duration: restRooms(r) + ' ' + t('new rooms', 'salas nuevas', 'nouvelles salles'),
      priority: 0,
    });
  const meal = n('status.mealMs');
  if (meal > 0)
    list.push({
      id: 'fed',
      title: t('Well Fed', 'Saciado', 'Rassasié'),
      detail: t(
        '20% slower raccoon hunger. Every fourth heart healed grants one extra if hurt.',
        'Hambre de mapache −20%. Cada cuatro corazones curados ganas otro si estás herido.',
        'Faim du raton −20 %. Un cœur en plus tous les quatre soins si blessé.',
      ),
      source: t('Meal', 'Comida', 'Repas'),
      duration: Math.ceil(meal / 1000) + ' s',
      priority: 0,
    });
  const hazard = r.getFlag('player.temperatureHazard');
  if (hazard === 'hot' || hazard === 'cold')
    list.push({
      id: hazard,
      title: hazard === 'hot' ? t('Heat', 'Calor', 'Chaleur') : t('Cold', 'Frío', 'Froid'),
      source: t('Climate', 'Clima', 'Climat'),
      detail: t(
        'Find shelter or eat ramen for relief.',
        'Busca refugio o come ramen.',
        'Trouve un abri ou mange des ramen.',
      ),
      duration: t('Exposure', 'Exposición', 'Exposition'),
      priority: 0,
    });
  return list.sort((a, b) => b.priority - a.priority);
}
