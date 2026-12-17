import { hashString } from '../world/generation/worldHash.js';
import { copy } from './church.js';

export interface Sermon {
  turn: number;
  vibe: number;
  total: number;
  chain: number;
  theme?: number;
  attendance: number;
  seed: number;
  reaction: string;
}
export function beginSermon(site: string, day: number, popularity: number): Sermon {
  const seed = hashString(site + ':' + day);
  return {
    seed,
    attendance: Math.max(1, Math.round(popularity * (0.75 + (seed % 51) / 100))),
    turn: 0,
    vibe: 0,
    total: 0,
    chain: 0,
    reaction: 'listen',
  };
}
export function seconds(s: Sermon) {
  return Math.max(5, 10 - Math.abs(s.chain));
}
export function faces(v: number) {
  return v >= 65
    ? '🔥 🙌 🔥'
    : v >= 25
      ? '😊 👏 😊'
      : v <= -55
        ? '😠 🍅 😠'
        : v < 0
          ? '😕 🤨 😕'
          : '😐 👀 😐';
}
export function statement(s: Sermon) {
  const index = (s.turn + s.seed) % 10;
  const choices = [0, 1, 2, 3].map((id) => ({
    id,
    text: copy(id === 3 ? 'creator' : 'line' + index + '_' + id),
  }));
  const offset = (s.seed + s.turn * 3) % 4;
  return {
    opening: copy('open' + index),
    choices: choices.slice(offset).concat(choices.slice(0, offset)),
  };
}
// Mercy and judgment contradict one another. Mystery can bridge either theme.
export function speak(s: Sermon, id: number): Sermon {
  const decree = id === 3;
  const reaction =
    id === 4
      ? 'silence'
      : decree
        ? s.vibe >= 35 && s.chain >= 3
          ? 'revelation'
          : 'heckle'
        : s.theme === undefined || s.theme === id
          ? 'agree'
          : s.theme + id === 1
            ? 'contradict'
            : 'drift';
  const gain = { silence: -10, heckle: -28, revelation: 24, agree: 7, contradict: -16, drift: -5 }[
    reaction
  ];
  const sign = Math.sign(gain);
  const chain = s.chain * sign < 0 ? 0 : s.chain + sign;
  const vibe = Math.max(
    -100,
    Math.min(100, s.vibe + gain + (gain > 0 ? Math.min(8, Math.max(0, chain - 1) * 2) : 0)),
  );
  return {
    ...s,
    turn: s.turn + 1,
    theme: id < 3 ? id : s.theme,
    chain,
    vibe,
    total: s.total + vibe,
    reaction,
  };
}
export function growth(s: Sermon) {
  const score = (s.vibe + s.total / 10) / 2;
  return score >= 75 ? 1.4 : score >= 35 ? 1.2 : score >= 10 ? 1.05 : score <= -30 ? 0.85 : 1;
}
