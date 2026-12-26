import { discovery, interrupts } from '../inventory/discoveries.js';
import { discoveryPortrait } from './discoveryPortrait.js';
import './discoveryDisplay.css';

export class DiscoveryDisplay {
  private cursor = 0;
  private active?: HTMLElement;
  private until = 0;
  private resume?: () => void;
  get blocking() {
    return Boolean(this.resume);
  }
  reset() {
    this.cursor = 0;
    this.close();
  }
  private close() {
    this.active?.remove();
    this.active = undefined;
    const done = this.resume;
    this.resume = undefined;
    done?.();
  }
  update(
    feed: readonly string[],
    now: number,
    ready: () => boolean,
    pause: (id: string) => () => void,
  ) {
    if (this.cursor > feed.length) this.reset();
    if (this.active && !this.blocking && now >= this.until) this.close();
    if (this.active || this.cursor >= feed.length || !ready()) return;
    const id = feed[this.cursor++]!;
    const item = discovery(id);
    if (!item) return;
    const major = interrupts(id);
    const root = major ? document.createElement('dialog') : document.createElement('aside');
    root.className = 'snake-discovery' + (item.gold ? ' gilt' : '');
    root.setAttribute('aria-label', item.name);
    root.setAttribute('aria-live', 'polite');
    const art = document.createElement('div');
    art.className = 'discovery-medallion';
    art.append(discoveryPortrait(id));
    const copy = document.createElement('div');
    const label = document.createElement('small'),
      name = document.createElement('strong'),
      detail = document.createElement('p');
    label.textContent = item.label;
    name.textContent = item.name;
    detail.textContent = item.description;
    copy.append(label, name, detail);
    root.append(art, copy);
    document.body.append(root);
    this.active = root;
    if (root instanceof HTMLDialogElement) {
      const button = document.createElement('button');
      button.textContent = 'Continue  ▸';
      button.onclick = () => this.close();
      root.append(button);
      root.oncancel = (e) => e.preventDefault();
      root.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!e.repeat) this.close();
          return;
        }
        if (e.repeat) e.preventDefault();
      };
      root.showModal();
      this.resume = pause(id);
      button.focus();
    } else this.until = now + (item.gold ? 4100 : 2900);
  }
}
