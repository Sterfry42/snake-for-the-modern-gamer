const key = 'snake.dynamicLighting';

export function loadDynamicLighting(): boolean {
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}

export function saveDynamicLighting(enabled: boolean): void {
  try {
    localStorage.setItem(key, enabled ? 'on' : 'off');
  } catch {
    // The scene still honors this preference when browser storage is blocked.
  }
}
