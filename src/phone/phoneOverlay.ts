import { getItem } from '../inventory/itemRegistry.js';
import type { ControllerNavCommand } from '../input/controllerNavigation.js';
import type { ResolvedAtmosphereView } from '../world/atmosphereTypes.js';
import {
  DELIVERY_TIERS,
  phoneMarketOffers,
  phoneMarketPrice,
  type DeliveryTier,
  type PhoneState,
} from './phoneModel.js';
import './phone.css';

type Screen = 'home' | 'weather' | 'market' | 'notifications' | 'settings';

interface PhoneOptions {
  read: () => {
    weather: ResolvedAtmosphereView;
    score: number;
    state: PhoneState;
    remote: boolean;
    controls: string;
  };
  purchase: (itemId: string, tier: DeliveryTier) => string;
  markRead: () => void;
}

export class PhoneOverlay {
  private root = document.createElement('section');
  private preview = document.createElement('aside');
  private screen: Screen = 'home';
  private selected = 0;
  private open = false;
  private tier: DeliveryTier = 'morning';
  private status = '';
  private signature = '';
  private seen = new Set<number>();
  private previewUntil = 0;
  private nextRefresh = 0;
  private pendingPreviews: string[] = [];
  private previewsEnabled = true;
  private buttons: HTMLButtonElement[] = [];

  constructor(private readonly options: PhoneOptions) {
    this.root.className = 'snakephone';
    this.root.setAttribute('aria-label', 'SnakePhone');
    this.root.setAttribute('aria-hidden', 'true');
    this.preview.className = 'snakephone-preview';
    this.preview.setAttribute('aria-live', 'polite');
    for (const order of options.read().state.orders) {
      if (order.delivered) this.seen.add(order.id);
    }
    document.body.append(this.root, this.preview);
  }

  isOpen(): boolean {
    return this.open;
  }

  show(): void {
    this.open = true;
    this.root.classList.add('open');
    this.root.setAttribute('aria-hidden', 'false');
    this.preview.classList.remove('open');
    this.pendingPreviews = [];
    this.previewUntil = 0;
    this.screen = 'home';
    this.selected = 0;
    this.render();
  }

  close(): void {
    this.open = false;
    this.root.classList.remove('open');
    this.root.setAttribute('aria-hidden', 'true');
  }

  destroy(): void {
    this.root.remove();
    this.preview.remove();
  }

  update(now: number): void {
    if (now < this.nextRefresh) return;
    this.nextRefresh = now + 150;
    const data = this.options.read();
    for (const order of data.state.orders) {
      if (!order.delivered || this.seen.has(order.id)) continue;
      this.seen.add(order.id);
      if (!order.read && !this.open && this.previewsEnabled) {
        this.pendingPreviews.push(
          'Marketplace · ' + (getItem(order.itemId)?.name ?? order.itemId) + ' delivered!',
        );
      }
    }
    if (now >= this.previewUntil) {
      this.preview.classList.remove('open');
      const next = !this.open && this.previewsEnabled ? this.pendingPreviews.shift() : undefined;
      if (next) {
        this.preview.textContent = next;
        this.preview.classList.add('open');
        this.previewUntil = now + 5000;
      }
    }
    if (!this.open) return;
    if (this.dataSignature(data) !== this.signature) this.render();
  }

  private dataSignature(data: ReturnType<PhoneOptions['read']>): string {
    return JSON.stringify([
      data.weather.playerSummary,
      data.weather.state.remainingWeatherPhaseTicks,
      data.score,
      data.state,
      data.controls,
      data.remote,
    ]);
  }

  navigate(command: ControllerNavCommand): boolean {
    if (!this.open) return false;
    if (command === 'menu') {
      this.close();
      return true;
    }
    if (command === 'cancel') {
      if (this.screen === 'home') this.close();
      else this.go('home');
      return true;
    }
    if (command === 'confirm') {
      this.buttons[this.selected]?.click();
      return true;
    }
    let offset = 0;
    if (command === 'left') offset = -1;
    if (command === 'right') offset = 1;
    if (command === 'up') offset = this.screen === 'home' && this.selected > 2 ? -2 : -1;
    if (command === 'down') offset = this.screen === 'home' && this.selected > 0 ? 2 : 1;
    if (offset) {
      this.selected = Math.max(0, Math.min(this.buttons.length - 1, this.selected + offset));
      this.highlight();
    }
    return true;
  }

  private go(screen: Screen): void {
    this.screen = screen;
    this.selected = 0;
    this.status = '';
    this.render();
  }

  private highlight(): void {
    this.buttons.forEach((button, index) =>
      button.classList.toggle('selected', index === this.selected),
    );
    this.buttons[this.selected]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  private render(): void {
    const data = this.options.read();
    this.signature = this.dataSignature(data);
    this.root.replaceChildren();
    this.buttons = [];
    const display = document.createElement('div');
    display.className = 'snakephone-display';
    const addText = (parent: HTMLElement, tag: string, text: string, className = '') => {
      const element = document.createElement(tag);
      element.className = className;
      element.textContent = text;
      parent.append(element);
      return element;
    };
    const button = (parent: HTMLElement, label: string, action: () => void, className = '') => {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = className;
      element.textContent = label;
      element.addEventListener('click', () => {
        this.selected = this.buttons.indexOf(element);
        action();
      });
      parent.append(element);
      this.buttons.push(element);
      return element;
    };
    addText(
      display,
      'div',
      data.weather.playerSummary.timeLabel + '   ▮▮▮  ▰',
      'snakephone-status',
    );
    const content = document.createElement('div');
    content.className = 'snakephone-content';
    display.append(content);
    if (this.screen === 'home') {
      const count = data.state.orders.filter((order) => order.delivered && !order.read).length;
      button(
        content,
        '♢  Notifications' + (count ? '  ·  ' + count : ''),
        () => this.go('notifications'),
        'snakephone-notifications',
      );
      addText(content, 'h2', 'SnakeOS');
      const grid = document.createElement('div');
      grid.className = 'snakephone-apps';
      content.append(grid);
      button(grid, '☀\nWeather', () => this.go('weather'), 'weather');
      button(grid, '▣\nMarketplace', () => this.go('market'), 'market');
      button(grid, '⚙\nSettings', () => this.go('settings'), 'settings');
    } else {
      addText(
        content,
        'h2',
        { weather: 'Weather', market: 'Marketplace', notifications: 'Notifications', settings: 'Settings' }[this.screen],
      );
      if (this.screen === 'weather') {
        addText(content, 'div', data.weather.playerSummary.localLabel, 'snakephone-weather');
        addText(content, 'p', data.weather.playerSummary.skyLabel);
        addText(content, 'p', data.weather.playerSummary.seasonLabel);
        addText(content, 'p', data.weather.playerSummary.shelterLabel);
        addText(
          content,
          'p',
          'Next weather update in ' + data.weather.state.remainingWeatherPhaseTicks + ' world phases.',
        );
        if (data.weather.playerSummary.oneLine) {
          addText(content, 'p', data.weather.playerSummary.oneLine);
        }
      } else if (this.screen === 'market') {
        addText(content, 'p', data.score + ' score available');
        if (data.remote) addText(content, 'p', 'Remote ordering is not available yet.');
        else {
          for (const tier of DELIVERY_TIERS) {
            button(
              content,
              (this.tier === tier.id ? '● ' : '○ ') + tier.label + ' (+' +
                Math.round((tier.multiplier - 1) * 100) + '%)',
              () => {
                this.tier = tier.id;
                this.render();
              },
            );
          }
          for (const offer of phoneMarketOffers()) {
            const price = phoneMarketPrice(offer.itemId, this.tier);
            button(content, offer.label + ' · ' + price + ' score', () => {
              this.status = this.options.purchase(offer.itemId, this.tier);
              this.render();
            });
          }
          const pending = data.state.orders.filter((order) => !order.delivered);
          addText(content, 'p', pending.length + ' pending orders');
          if (this.status) addText(content, 'p', this.status, 'snakephone-feedback');
        }
      } else if (this.screen === 'notifications') {
        const delivered = data.state.orders.filter((order) => order.delivered).slice().reverse();
        if (!delivered.length) addText(content, 'p', 'No notifications yet.');
        for (const order of delivered) {
          addText(
            content,
            'p',
            (order.read ? '' : '● ') + 'Marketplace · ' +
              (getItem(order.itemId)?.name ?? order.itemId) + ' delivered.',
          );
        }
        if (delivered.some((order) => !order.read) && !data.remote) {
          button(content, 'Mark all read', () => {
            this.options.markRead();
            this.render();
          });
        }
      } else {
        button(content, 'Notification previews: ' + (this.previewsEnabled ? 'On' : 'Off'), () => {
          this.previewsEnabled = !this.previewsEnabled;
          if (!this.previewsEnabled) this.pendingPreviews = [];
          this.render();
        });
      }
      button(content, '‹ Home', () => this.go('home'));
    }
    addText(display, 'div', data.controls, 'snakephone-controls');
    button(display, '━', () => this.close(), 'snakephone-close');
    this.root.append(display);
    this.selected = Math.min(this.selected, this.buttons.length - 1);
    this.highlight();
  }
}
