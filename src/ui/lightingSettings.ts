import { readLocalStorageValue, writeLocalStorageValue } from '../storage/localStorage.js';

const key = 'snake.dynamicLighting';

export function loadDynamicLighting(): boolean {
  return readLocalStorageValue(key) !== 'off';
}

export function saveDynamicLighting(enabled: boolean): void {
  writeLocalStorageValue(key, enabled ? 'on' : 'off');
}
