import type { ComputerRuntime } from '../computers/computerRuntime.js';
import type { YouTubeEmbedManager } from '../ui/youtube/youtubeEmbedManager.js';
import { vehicleMaxHearts } from '../vehicles/car.js';
import type { ControllerNavCommand } from '../input/controllerNavigation.js';
import { keyboardEventToNavCommand } from '../input/navigationCommands.js';
import { DAY_PHASE_ORDER, type ResolvedAtmosphereView } from '../world/atmosphereTypes.js';
import {
  DELIVERY_TIERS,
  phoneMarketOffers,
  quotePhoneCart,
  orderDescription,
  phoneWorldHour,
  type CartLine,
  type DeliveryTier,
  type MarketCategory,
  type PhoneState,
  type TextIntent,
  type PhoneVehicle,
  autoCareQuote,
} from './phoneModel.js';
import './phone.css';

type Screen =
  | 'home'
  | 'weather'
  | 'market'
  | 'browse'
  | 'cart'
  | 'checkout'
  | 'confirmed'
  | 'orders'
  | 'notifications'
  | 'settings'
  | 'messages'
  | 'contacts'
  | 'profile'
  | 'thread'
  | 'terminal'
  | 'youtube'
  | 'autocare';
interface PhoneOptions {
  flashlight?: (toggle: boolean) => boolean;
  read: () => {
    weather: ResolvedAtmosphereView;
    score: number;
    state: PhoneState;
    vehicles: PhoneVehicle[];
    remote: boolean;
    controls: string;
  };
  setCart: (cart: CartLine[]) => void;
  checkout: (tier: DeliveryTier) => { ok: boolean; message: string };
  sendText: (actorId: string, intent: TextIntent) => string;
  markRead: (actorId?: string) => void;
  setPreviews: (enabled: boolean) => void;
  openBank: () => void;
  bankNotice: () => string;
  openTerminal: () => ComputerRuntime | undefined;
  saveTerminal: (runtime: ComputerRuntime) => void;
  youtube: () => YouTubeEmbedManager | undefined;
  youtubeActive: (active: boolean) => void;
  deliverVehicle: (id: string, repair: boolean) => { ok: boolean; message: string };
}
const CATEGORY_ICONS: Record<MarketCategory, string> = {
  Weapons: '⚔',
  Equipment: '🛡',
  Food: '🍜',
  Medicine: '🧪',
  Supplies: '📦',
  Tools: '🛠',
  Items: '🎒',
};
const CATEGORIES = Object.keys(CATEGORY_ICONS) as MarketCategory[];
function clock(hour: number): string {
  const minute = Math.floor((hour % 24) * 60);
  return (
    String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
  );
}
function weatherVisual(view: ResolvedAtmosphereView): { icon: string; theme: string } {
  const icon = view.weatherIcon;
  if (icon === 'storm' || icon === 'dry-lightning') return { icon: '⛈', theme: 'storm' };
  if (icon === 'snow' || icon === 'whiteout' || icon === 'coldfront')
    return { icon: '❄', theme: 'snow' };
  if (icon === 'fog' || icon === 'steam') return { icon: '🌫', theme: 'fog' };
  if (icon === 'heatwave') return { icon: '☀', theme: 'heat' };
  if (icon === 'rain' || icon === 'neon-rain' || icon === 'oil-rain' || icon === 'sea-spray')
    return { icon: '🌧', theme: 'rain' };
  if (icon === 'fallout' || icon === 'spores') return { icon: '☣', theme: 'hazard' };
  if (
    icon === 'blood-moon' ||
    icon === 'eclipse' ||
    icon === 'meteor-shower' ||
    icon === 'aurora' ||
    icon === 'clear-night'
  )
    return { icon: '☾', theme: 'night' };
  if (icon === 'wind') return { icon: '💨', theme: 'fog' };
  if (icon === 'cloud') return { icon: '☁', theme: 'fog' };
  return { icon: '☀', theme: 'sun' };
}
interface Notice {
  id: string;
  title: string;
  text: string;
  read: boolean;
  actorId?: string;
  sort: number;
}
function notices(state: PhoneState): Notice[] {
  return [
    ...state.orders
      .filter((o) => o.delivered)
      .map((o) => ({
        id: 'order:' + o.id,
        title: 'SnakeMart',
        text: orderDescription(o) + ' delivered!',
        read: o.read,
        sort: o.id,
      })),
    ...state.messages
      .filter((m) => !m.outgoing)
      .map((m) => ({
        id: 'message:' + m.id,
        title: state.contacts.find((c) => c.actorId === m.actorId)?.name ?? 'Unknown',
        text: m.text,
        read: m.read,
        actorId: m.actorId,
        sort: m.id,
      })),
  ].sort((a, b) => b.sort - a.sort);
}
export class PhoneOverlay {
  private root = document.createElement('section');
  private preview = document.createElement('aside');
  private screen: Screen = 'home';
  private stack: Screen[] = [];
  private selected = 0;
  private open = false;
  private tier: DeliveryTier = 'morning';
  private category: MarketCategory | 'All' = 'All';
  private actorId = '';
  private status = '';
  private signature = '';
  private seen = new Set<string>();
  private previewUntil = 0;
  private nextRefresh = 0;
  private lastBankDay?: number;
  private pendingPreviews: Notice[] = [];
  private buttons: HTMLButtonElement[] = [];
  private terminal: ComputerRuntime | undefined;
  private terminalLog = '';
  private terminalHistory: string[] = [];
  private youtubeAttached = false;
  private selectedCar = '';
  private repairCar = true;
  private vehicleFeedback = '';

  constructor(private readonly options: PhoneOptions) {
    this.root.className = 'snakephone';
    this.root.setAttribute('aria-label', 'SnakePhone');
    this.root.setAttribute('aria-hidden', 'true');
    // Keyboard lane: arrows/Tab, Enter/Space, Escape route through the
    // same navigate() the gamepad uses. Text inputs keep their own
    // handlers (the snakeScene keydown early-outs while text is active).
    this.root.addEventListener('keydown', (event) => {
      if (!this.open || this.isTextInputActive()) return;
      const command = keyboardEventToNavCommand(event);
      if (!command) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) this.navigate(command);
    });
    this.preview.className = 'snakephone-preview';
    this.preview.setAttribute('aria-live', 'polite');
    for (const notice of notices(options.read().state)) this.seen.add(notice.id);
    document.body.append(this.root, this.preview);
  }
  isOpen(): boolean {
    return this.open;
  }
  isTextInputActive(): boolean {
    const active = document.activeElement;
    return (
      this.open &&
      this.root.contains(active) &&
      (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)
    );
  }
  private releaseYouTube(): void {
    if (!this.youtubeAttached) return;
    this.youtubeAttached = false;
    this.options.youtubeActive(false);
  }
  show(): void {
    this.open = true;
    this.root.classList.add('open');
    this.root.setAttribute('aria-hidden', 'false');
    this.preview.classList.remove('open');
    this.pendingPreviews = [];
    this.home();
  }
  close(): void {
    if (!this.open) return;
    this.releaseYouTube();
    if (this.root.contains(document.activeElement) && document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    this.terminal = undefined;
    this.open = false;
    this.root.classList.remove('open');
    this.root.setAttribute('aria-hidden', 'true');
  }
  destroy(): void {
    this.close();
    this.root.remove();
    this.preview.remove();
  }
  update(now: number): void {
    if (now < this.nextRefresh) return;
    this.nextRefresh = now + 150;
    const data = this.options.read();
    if (
      this.open &&
      this.screen === 'thread' &&
      !data.remote &&
      data.state.messages.some((m) => m.actorId === this.actorId && !m.read)
    ) {
      this.options.markRead(this.actorId);
    }
    for (const notice of notices(this.options.read().state).reverse()) {
      if (this.seen.has(notice.id)) continue;
      this.seen.add(notice.id);
      if (!notice.read && !this.open && data.state.previewsEnabled)
        this.pendingPreviews.push(notice);
    }
    const day = data.weather.state.worldDay;
    if (this.lastBankDay !== day) {
      this.lastBankDay = day;
      const digest = this.options.bankNotice();
      if (digest && !this.open && data.state.previewsEnabled)
        this.pendingPreviews.push({
          id: 'bank:' + day,
          title: 'First National Snake',
          text: digest,
          read: false,
          sort: day,
        });
    }
    if (!data.state.previewsEnabled) {
      this.pendingPreviews = [];
      this.preview.classList.remove('open');
    }
    if (now >= this.previewUntil) {
      this.preview.classList.remove('open');
      const next = !this.open ? this.pendingPreviews.shift() : undefined;
      if (next) {
        this.preview.replaceChildren();
        this.text(
          this.preview,
          'small',
          next.id.startsWith('bank:')
            ? 'BANK · NOW'
            : next.actorId
              ? 'MESSAGES · NOW'
              : 'SNAKEMART · NOW',
        );
        this.text(this.preview, 'strong', next.title);
        this.text(this.preview, 'span', next.text);
        this.preview.classList.add('open');
        this.previewUntil = now + 5000;
      }
    }
    if (
      this.open &&
      this.screen !== 'terminal' &&
      this.screen !== 'youtube' &&
      this.dataSignature(this.options.read()) !== this.signature
    )
      this.render();
  }
  private dataSignature(data: ReturnType<PhoneOptions['read']>): string {
    return JSON.stringify([
      data.weather.playerSummary,
      data.weather.weatherIcon,
      data.weather.effects,
      data.weather.state.remainingWeatherPhaseTicks,
      data.weather.state.worldDay,
      Math.floor(phoneWorldHour(data.weather.state) * 4),
      data.score,
      data.state,
      data.vehicles,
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
      this.back();
      return true;
    }
    if (command === 'confirm') {
      this.buttons[this.selected]?.click();
      return true;
    }
    const direction =
      command === 'left'
        ? [-1, 0]
        : command === 'right'
          ? [1, 0]
          : command === 'up' || command === 'scrollUp'
            ? [0, -1]
            : command === 'down' || command === 'scrollDown'
              ? [0, 1]
              : undefined;
    if (!direction) return true;
    const current = this.buttons[this.selected];
    if (!current) return true;
    const rect = current.getBoundingClientRect();
    const x = rect.left + rect.width / 2,
      y = rect.top + rect.height / 2;
    let best = this.selected,
      distance = Infinity;
    this.buttons.forEach((button, index) => {
      if (button.disabled || index === this.selected) return;
      const r = button.getBoundingClientRect();
      const dx = r.left + r.width / 2 - x,
        dy = r.top + r.height / 2 - y;
      const forward = dx * direction[0] + dy * direction[1];
      if (forward <= 3) return;
      const sideways = Math.abs(dx * direction[1] - dy * direction[0]);
      const score = forward + sideways * 3;
      if (score < distance) {
        distance = score;
        best = index;
      }
    });
    this.selected = best;
    this.highlight(true);
    return true;
  }
  private home(): void {
    this.releaseYouTube();
    this.terminal = undefined;
    this.stack = [];
    this.screen = 'home';
    this.status = '';
    this.selected = 0;
    this.render();
  }
  private go(screen: Screen): void {
    this.stack.push(this.screen);
    this.screen = screen;
    this.status = '';
    this.selected = 0;
    this.render();
  }
  private back(): void {
    this.releaseYouTube();
    if (this.screen === 'terminal') this.terminal = undefined;
    if (this.screen === 'home') {
      this.close();
      return;
    }
    this.screen = this.stack.pop() ?? 'home';
    this.selected = 0;
    this.status = '';
    this.render();
  }
  private thread(id: string): void {
    this.actorId = id;
    this.options.markRead(id);
    this.go('thread');
  }
  private highlight(scroll = false): void {
    this.buttons.forEach((button, index) =>
      button.classList.toggle('selected', index === this.selected),
    );
    if (scroll)
      this.buttons[this.selected]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  private text(parent: HTMLElement, tag: string, value: string, className = ''): HTMLElement {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = value;
    parent.append(element);
    return element;
  }
  private box(parent: HTMLElement, className: string): HTMLElement {
    return this.text(parent, 'div', '', className);
  }
  private button(
    parent: HTMLElement,
    label: string,
    action: () => void,
    className = '',
    disabled = false,
  ): HTMLButtonElement {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = label;
    element.disabled = disabled;
    element.addEventListener('click', () => {
      this.selected = this.buttons.indexOf(element);
      action();
      this.highlight();
    });
    parent.append(element);
    this.buttons.push(element);
    return element;
  }
  private changeCart(itemId: string, delta: number): void {
    const cart = this.options.read().state.cart;
    const quantity = Math.max(
      0,
      Math.min(99, (cart.find((line) => line.itemId === itemId)?.quantity ?? 0) + delta),
    );
    const next = cart.filter((line) => line.itemId !== itemId);
    if (quantity) {
      const index = cart.findIndex((line) => line.itemId === itemId);
      next.splice(index < 0 ? next.length : index, 0, { itemId, quantity });
    }
    this.options.setCart(next);
    this.render();
  }
  private renderMarket(content: HTMLElement, data: ReturnType<PhoneOptions['read']>): void {
    const { state, score, remote } = data;
    const count = state.cart.reduce((sum, line) => sum + line.quantity, 0);
    const standard = quotePhoneCart(state.cart, 'morning');
    const header = this.box(content, 'phone-shop-header');
    const title = this.box(header, 'phone-shop-brand');
    this.text(title, 'strong', 'snake');
    this.text(title, 'strong', 'mart', 'phone-gold');
    this.button(header, '🛒 ' + count, () => this.go('cart'), 'phone-cart-button');
    this.text(
      content,
      'p',
      'Civilization, delivered.  •  ' + score.toLocaleString() + ' score',
      'phone-muted',
    );
    if (remote) {
      this.text(content, 'p', 'Remote checkout is not available yet.');
      return;
    }
    if (this.screen === 'market') {
      this.text(content, 'h3', 'Shop by department');
      const grid = this.box(content, 'phone-departments');
      for (const category of CATEGORIES) {
        this.button(grid, CATEGORY_ICONS[category] + '\n' + category, () => {
          this.category = category;
          this.go('browse');
        });
      }
      this.button(
        content,
        'Shop all products',
        () => {
          this.category = 'All';
          this.go('browse');
        },
        'phone-primary',
      );
      this.button(content, 'Your orders', () => this.go('orders'));
    } else if (this.screen === 'browse') {
      this.text(content, 'h3', this.category === 'All' ? 'All products' : this.category);
      const grid = this.box(content, 'phone-product-grid');
      for (const offer of phoneMarketOffers().filter(
        (p) => this.category === 'All' || p.category === this.category,
      )) {
        const card = this.box(grid, 'phone-product');
        this.text(card, 'div', CATEGORY_ICONS[offer.category], 'phone-product-icon');
        this.text(card, 'strong', offer.label);
        this.text(card, 'small', offer.price + ' score');
        const inCart = state.cart.find((line) => line.itemId === offer.itemId)?.quantity ?? 0;
        const add = this.button(
          card,
          inCart ? '+ Add (' + inCart + ')' : '+ Add to cart',
          () => this.changeCart(offer.itemId, 1),
          'phone-gold-button',
        );
        add.title = offer.note;
      }
      this.button(
        content,
        'View cart (' + count + ') · ' + (standard?.subtotal ?? 0) + ' score',
        () => this.go('cart'),
        'phone-primary phone-sticky',
      );
    } else if (this.screen === 'cart') {
      this.text(content, 'h3', 'Your cart');
      if (!count) this.text(content, 'p', 'Your cart is empty.');
      for (const line of state.cart) {
        const offer = phoneMarketOffers().find((p) => p.itemId === line.itemId);
        if (!offer) continue;
        const row = this.box(content, 'phone-cart-row');
        this.text(row, 'strong', CATEGORY_ICONS[offer.category] + ' ' + offer.label);
        const qty = this.box(row, 'phone-qty');
        this.button(qty, '−', () => this.changeCart(line.itemId, -1));
        this.text(qty, 'span', String(line.quantity));
        this.button(qty, '+', () => this.changeCart(line.itemId, 1));
        this.text(qty, 'strong', offer.price * line.quantity + ' score');
      }
      this.text(content, 'h3', 'Subtotal: ' + (standard?.subtotal ?? 0) + ' score');
      this.button(
        content,
        'Proceed to checkout',
        () => this.go('checkout'),
        'phone-primary',
        !count,
      );
      this.button(content, 'Continue shopping', () => this.back());
    } else if (this.screen === 'checkout') {
      this.text(content, 'h3', 'Checkout');
      this.text(content, 'p', 'Deliver to: your inventory', 'phone-panel');
      for (const tier of DELIVERY_TIERS) {
        const quote = quotePhoneCart(state.cart, tier.id);
        const fee = quote?.shipping ?? 0;
        this.button(
          content,
          (tier.id === this.tier ? '● ' : '○ ') + tier.label + ' · ' + (fee ? '+' + fee : 'FREE'),
          () => {
            this.tier = tier.id;
            this.render();
          },
          'phone-panel',
        );
      }
      const quote = quotePhoneCart(state.cart, this.tier);
      if (quote) {
        const receipt = this.box(content, 'phone-receipt');
        for (const [label, amount] of [
          ['Items', quote.subtotal],
          ['Delivery', quote.shipping],
          ['Score tax (5%)', quote.tax],
          ['Order total', quote.total],
        ] as const) {
          const row = this.box(receipt, 'phone-receipt-row');
          this.text(row, 'span', label);
          this.text(
            row,
            'strong',
            amount === 0 && label === 'Delivery' ? 'FREE' : amount.toLocaleString(),
          );
        }
        this.button(
          content,
          'Place order · ' + quote.total + ' score',
          () => {
            const result = this.options.checkout(this.tier);
            if (result.ok) {
              this.stack = ['home', 'market'];
              this.screen = 'confirmed';
              this.selected = 0;
            }
            this.status = result.message;
            this.render();
          },
          'phone-primary',
          quote.total > score,
        );
        if (quote.total > score) this.text(content, 'p', 'Not enough score.', 'phone-error');
      }
      if (this.status) this.text(content, 'p', this.status, 'phone-error');
    } else if (this.screen === 'confirmed') {
      this.text(content, 'div', '✓', 'phone-confirm-icon');
      this.text(content, 'h3', 'Thanks for shopping!');
      this.text(content, 'p', this.status || 'Your order has been placed.');
      this.button(
        content,
        'Continue shopping',
        () => {
          this.stack = ['home'];
          this.screen = 'market';
          this.status = '';
          this.render();
        },
        'phone-primary',
      );
    } else {
      this.text(content, 'h3', 'Your orders');
      if (!state.orders.length) this.text(content, 'p', 'No orders yet.');
      for (const order of [...state.orders].reverse()) {
        this.text(
          content,
          'p',
          orderDescription(order) +
            ' · ' +
            (order.delivered
              ? 'Delivered'
              : 'Due day ' + Math.floor(order.dueHour / 24) + ' at ' + clock(order.dueHour)),
          'phone-panel',
        );
      }
    }
  }
  private renderWeather(content: HTMLElement, view: ResolvedAtmosphereView): void {
    const visual = weatherVisual(view);
    const hero = this.box(content, 'phone-weather-hero');
    this.text(hero, 'small', 'CURRENT LOCATION');
    this.text(
      hero,
      'h3',
      view.biomeId.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    );
    this.text(hero, 'div', visual.icon, 'phone-weather-icon');
    this.text(hero, 'h2', view.playerSummary.localLabel);
    this.text(hero, 'p', view.playerSummary.skyLabel);
    this.text(hero, 'small', view.playerSummary.seasonLabel + ' · ' + view.playerSummary.timeLabel);
    if (view.playerSummary.oneLine)
      this.text(content, 'p', view.playerSummary.oneLine, 'phone-panel');
    const forecast = this.box(content, 'phone-panel');
    this.text(forecast, 'small', 'UPCOMING CONDITIONS');
    const strip = this.box(forecast, 'phone-forecast');
    const phase = DAY_PHASE_ORDER.indexOf(view.state.dayPhase);
    for (let i = 0; i < 4; i++) {
      const col = this.box(strip, 'phone-forecast-cell');
      this.text(col, 'small', i === 0 ? 'Now' : DAY_PHASE_ORDER[(phase + i) % 4]);
      this.text(col, 'span', i < view.state.remainingWeatherPhaseTicks ? visual.icon : '?');
    }
    this.text(forecast, 'small', 'Forecast beyond the next weather change is unknown.');
    const grid = this.box(content, 'phone-detail-grid');
    for (const [label, value] of [
      ['SHELTER', view.playerSummary.shelterLabel],
      ['LIGHT', view.playerSummary.lightLabel],
      [
        'CONDITIONS',
        view.effects.length ? view.effects.slice(0, 3).join(', ').replace(/-/g, ' ') : 'Normal',
      ],
      ['NEXT UPDATE', view.state.remainingWeatherPhaseTicks + ' phases'],
    ]) {
      const card = this.box(grid, 'phone-panel');
      this.text(card, 'small', label);
      this.text(card, 'strong', value);
    }
  }
  private renderSocial(content: HTMLElement, data: ReturnType<PhoneOptions['read']>): void {
    const { state } = data;
    if (data.remote) {
      this.text(content, 'p', 'Social apps are not available on remote servers yet.');
      return;
    }
    const contact = state.contacts.find((c) => c.actorId === this.actorId);
    if (this.screen === 'thread' && contact) {
      this.text(content, 'div', contact.name.slice(0, 1), 'phone-avatar phone-large-avatar');
      this.text(content, 'h3', contact.name, 'phone-centered');
      const chat = this.box(content, 'phone-chat');
      const messages = state.messages.filter((m) => m.actorId === contact.actorId);
      if (!messages.length) this.text(chat, 'p', 'Start a conversation below.', 'phone-muted');
      for (const message of messages) {
        const bubble = this.box(
          chat,
          'phone-bubble ' + (message.outgoing ? 'outgoing' : 'incoming'),
        );
        this.text(bubble, 'span', message.text);
        if (message.gift)
          this.text(bubble, 'strong', '+' + message.gift + ' score received', 'phone-gift');
      }
      const actions = this.box(content, 'phone-text-actions');
      for (const intent of ['Talk', 'Ask Personally', 'Flirt'] as const) {
        this.button(
          actions,
          intent,
          () => {
            this.status = this.options.sendText(contact.actorId, intent);
            this.render();
          },
          'phone-text-action',
        );
      }
      if (this.status) this.text(content, 'p', this.status, 'phone-muted');
      chat.scrollTop = chat.scrollHeight;
    } else if (this.screen === 'profile' && contact) {
      this.text(content, 'div', contact.name.slice(0, 1), 'phone-avatar phone-large-avatar');
      this.text(content, 'h2', contact.name, 'phone-centered');
      this.text(
        content,
        'p',
        contact.role.replace(/([A-Z])/g, ' $1'),
        'phone-centered phone-muted',
      );
      this.button(content, '💬 Send message', () => this.thread(contact.actorId), 'phone-primary');
      this.text(content, 'p', 'Number exchanged', 'phone-panel');
    } else {
      this.text(content, 'h2', this.screen === 'contacts' ? 'Contacts' : 'Messages');
      this.button(
        content,
        this.screen === 'contacts' ? 'View messages' : 'New message / Contacts',
        () => this.go(this.screen === 'contacts' ? 'messages' : 'contacts'),
      );
      const contacts = [...state.contacts].sort((a, b) => {
        if (this.screen === 'contacts') return a.name.localeCompare(b.name);
        const last = (id: string) => {
          const thread = state.messages.filter((m) => m.actorId === id);
          return thread[thread.length - 1]?.id ?? 0;
        };
        return last(b.actorId) - last(a.actorId);
      });
      if (!contacts.length)
        this.text(content, 'p', 'Exchange numbers with an NPC to stay in touch.', 'phone-muted');
      for (const entry of contacts) {
        const thread = state.messages.filter((m) => m.actorId === entry.actorId);
        if (this.screen === 'messages' && !thread.length) continue;
        const unread = thread.filter((m) => !m.read).length;
        const row = this.button(
          content,
          '',
          () => {
            this.actorId = entry.actorId;
            if (this.screen === 'contacts') this.go('profile');
            else this.thread(entry.actorId);
          },
          'phone-contact',
        );
        this.text(row, 'span', entry.name.slice(0, 1), 'phone-avatar');
        const details = this.box(row, 'phone-contact-detail');
        this.text(details, 'strong', (unread ? '● ' : '') + entry.name);
        this.text(
          details,
          'small',
          this.screen === 'contacts'
            ? entry.role.replace(/([A-Z])/g, ' $1')
            : (thread[thread.length - 1]?.text ?? ''),
        );
      }
    }
  }
  private renderTerminal(content: HTMLElement): void {
    this.text(content, 'h2', 'Terminal');
    this.text(content, 'small', 'SnekOS Mobile · Local shell');
    this.terminal ??= this.options.openTerminal();
    const runtime = this.terminal;
    if (!runtime) {
      this.text(content, 'p', 'Terminal unavailable on this connection.');
      return;
    }
    const output = this.text(
      content,
      'pre',
      this.terminalLog || 'SnekOS Mobile 0.1\nType help to get started.',
      'phone-terminal-log',
    );
    const prompt = this.text(content, 'small', runtime.prompt(), 'phone-terminal-prompt');
    const form = document.createElement('form');
    form.className = 'phone-terminal-form';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 4096;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Shell command');
    input.placeholder = 'Enter command';
    form.append(input);
    content.append(form);
    const colors = { green: '#a7f3b6', amber: '#ffc66b', white: '#e7eae8' };
    const refresh = () => {
      prompt.textContent = runtime.prompt();
      content.style.color = colors[runtime.getTheme()];
      output.scrollTop = output.scrollHeight;
    };
    const append = (line: string) => {
      this.terminalLog = ((output.textContent ?? '') + '\n' + line).slice(-65536);
      output.textContent = this.terminalLog;
      refresh();
    };
    let historyIndex = this.terminalHistory.length;
    input.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        input.blur();
        return;
      }
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        historyIndex = Math.max(
          0,
          Math.min(this.terminalHistory.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)),
        );
        input.value = this.terminalHistory[historyIndex] ?? '';
      }
    });
    const run = () => {
      if (input.disabled || !input.value.trim()) return;
      const command = input.value;
      input.value = '';
      this.terminalHistory = [...this.terminalHistory, command].slice(-100);
      historyIndex = this.terminalHistory.length;
      append(runtime.prompt() + command);
      const result = runtime.execute(command);
      if (result.clear) {
        this.terminalLog = '';
        output.textContent = '';
      }
      if (result.output) append(result.output);
      this.options.saveTerminal(runtime);
      refresh();
      if (result.edit) {
        const edit = result.edit;
        const editor = this.box(content, 'phone-terminal-editor');
        this.text(editor, 'small', 'Editing ' + edit.path);
        const area = document.createElement('textarea');
        area.value = edit.content;
        area.maxLength = 16384;
        area.spellcheck = false;
        area.addEventListener('keydown', (event) => event.stopPropagation());
        editor.append(area);
        const finish = () => {
          editor.remove();
          this.buttons = this.buttons.filter((button) => button.isConnected);
          this.selected = 0;
          this.highlight();
          input.disabled = false;
          input.focus();
        };
        this.button(editor, 'Save file', () => {
          try {
            runtime.saveEdit(edit.path, area.value);
            this.options.saveTerminal(runtime);
            append('Saved ' + edit.path);
            finish();
          } catch (error) {
            append(error instanceof Error ? error.message : 'Save failed');
          }
        });
        this.button(editor, 'Cancel edit', finish);
        input.disabled = true;
        area.focus();
      }
    };
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      run();
    });
    this.button(content, 'Type command', () => input.focus());
    this.button(content, 'Run', run);
    refresh();
  }

  private renderYouTube(content: HTMLElement): void {
    this.text(content, 'h2', '▶ YouTube', 'phone-youtube-brand');
    this.text(content, 'p', 'Watch videos or keep the player running while you explore.');
    const manager = this.options.youtube();
    if (!manager) {
      this.text(content, 'p', 'YouTube unavailable.');
      return;
    }
    const input = document.createElement('input');
    input.type = 'url';
    input.placeholder = 'Paste a YouTube URL';
    input.value = manager.getLastUrl() ?? '';
    input.setAttribute('aria-label', 'YouTube URL');
    input.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Escape') input.blur();
    });
    content.append(input);
    const status = this.text(content, 'p', '', 'phone-muted');
    const slot = this.box(content, 'phone-youtube-slot');
    this.options.youtubeActive(true);
    this.youtubeAttached = true;
    manager.showInPanel(slot);
    const load = () => {
      try {
        manager.loadUrl(input.value);
        status.textContent = 'Ready to play.';
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : 'Could not load video.';
      }
    };
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        load();
      }
    });
    this.button(content, 'Enter video link', () => input.focus());
    this.button(content, 'Load video', load, 'phone-youtube-load');
    if (input.value && !manager.hasEmbed()) load();
    this.text(
      content,
      'small',
      'Video, Shorts, live and playlist links supported. Playback controls are provided by YouTube.',
    );
  }

  private renderAutoCare(content: HTMLElement, data: ReturnType<PhoneOptions['read']>): void {
    this.text(content, 'h2', 'AutoCare', 'phone-autocare-brand');
    this.text(content, 'p', 'Your ride. Wherever you are.');
    if (!data.vehicles.length) {
      this.text(content, 'p', 'No registered vehicles.');
      return;
    }
    const selected = data.vehicles.find((car) => car.id === this.selectedCar) ?? data.vehicles[0];
    this.selectedCar = selected.id;
    for (const [index, car] of data.vehicles.entries()) {
      this.button(
        content,
        (car.id === selected.id ? '● ' : '○ ') +
          'Personal vehicle ' +
          (index + 1) +
          ' · ' +
          (car.wrecked
            ? 'Wrecked'
            : car.busy
              ? 'In use'
              : car.health + '/' + vehicleMaxHearts(car.kind) + ' hearts'),
        () => {
          this.selectedCar = car.id;
          this.vehicleFeedback = '';
          this.render();
        },
      );
    }
    const panel = this.box(content, 'phone-autocare-card');
    this.text(panel, 'div', '🚗', 'phone-car-icon');
    this.text(
      panel,
      'strong',
      selected.wrecked
        ? 'Recovery required'
        : 'Condition: ' + selected.health + '/' + vehicleMaxHearts(selected.kind),
    );
    const bar = this.box(panel, 'phone-car-health');
    this.box(bar, 'phone-car-health-fill').style.width =
      (selected.health / vehicleMaxHearts(selected.kind)) * 100 + '%';
    const repair = selected.wrecked || this.repairCar;
    this.button(
      content,
      (repair ? '✓ ' : '○ ') + 'Repair vehicle',
      () => {
        this.repairCar = !this.repairCar;
        this.render();
      },
      '',
      selected.wrecked,
    );
    const price = autoCareQuote(selected.health, vehicleMaxHearts(selected.kind), repair);
    this.text(content, 'p', 'Instant delivery · ' + price + ' score');
    this.text(content, 'small', 'Available balance: ' + data.score + ' score');
    this.button(
      content,
      'Request vehicle',
      () => {
        this.vehicleFeedback = this.options.deliverVehicle(selected.id, repair).message;
        this.render();
      },
      'phone-primary',
      selected.busy || data.remote || data.score < price,
    );
    if (this.vehicleFeedback) this.text(content, 'p', this.vehicleFeedback, 'phone-panel');
  }

  private render(): void {
    const data = this.options.read();
    const oldContent = this.root.querySelector('.snakephone-content');
    const oldScroll = oldContent?.scrollTop ?? 0;
    const sameScreen = this.root.dataset.screen === this.screen;
    this.root.dataset.screen = this.screen;
    this.signature = this.dataSignature(data);
    this.releaseYouTube();
    this.root.replaceChildren();
    this.buttons = [];
    const market = ['market', 'browse', 'cart', 'checkout', 'confirmed', 'orders'].includes(
      this.screen,
    );
    const social = ['messages', 'contacts', 'profile', 'thread', 'notifications'].includes(
      this.screen,
    );
    const display = this.box(
      this.root,
      'snakephone-display ' +
        (market
          ? 'phone-market'
          : social
            ? 'phone-social'
            : this.screen === 'weather'
              ? 'phone-wx wx-' + weatherVisual(data.weather).theme
              : this.screen === 'terminal'
                ? 'phone-terminal'
                : this.screen === 'youtube'
                  ? 'phone-youtube'
                  : this.screen === 'autocare'
                    ? 'phone-autocare'
                    : ''),
    );
    this.text(
      display,
      'div',
      clock(phoneWorldHour(data.weather.state)) + '   ▮▮▮  ▰',
      'snakephone-status',
    );
    const content = this.box(display, 'snakephone-content');
    if (this.screen !== 'home') this.button(content, '‹ Back', () => this.back(), 'phone-back');
    if (this.screen === 'home') {
      const unread = notices(data.state).filter((n) => !n.read).length;
      this.button(
        content,
        '♢ Notifications' + (unread ? ' · ' + unread : ''),
        () => this.go('notifications'),
        'snakephone-notifications',
      );
      this.text(content, 'h2', 'SnakeOS');
      this.text(
        content,
        'p',
        data.weather.playerSummary.seasonLabel + ' · Day ' + data.weather.state.worldDay,
      );
      const grid = this.box(content, 'snakephone-apps');
      this.button(grid, '💬\nMessages', () => this.go('messages'), 'messages');
      this.button(grid, '👤\nContacts', () => this.go('contacts'), 'contacts');
      this.button(grid, '☀\nWeather', () => this.go('weather'), 'weather');
      this.button(grid, '🛒\nMarketplace', () => this.go('market'), 'market');
      this.button(grid, '🏦\nBank', this.options.openBank, 'bank');
      this.button(grid, '⌨\nTerminal', () => this.go('terminal'), 'terminal');
      this.button(grid, '▶\nYouTube', () => this.go('youtube'), 'youtube');
      if (this.options.flashlight)
        this.button(
          grid,
          '🔦\nLight ' + (this.options.flashlight(false) ? 'on' : 'off'),
          () => {
            this.options.flashlight?.(true);
            this.render();
          },
          'flashlight',
        );
      if (data.vehicles.length)
        this.button(grid, '🚗\nAutoCare', () => this.go('autocare'), 'autocare');
      this.button(grid, '⚙\nSettings', () => this.go('settings'), 'settings');
    } else if (market) this.renderMarket(content, data);
    else if (this.screen === 'weather') this.renderWeather(content, data.weather);
    else if (this.screen === 'terminal') this.renderTerminal(content);
    else if (this.screen === 'youtube') this.renderYouTube(content);
    else if (this.screen === 'autocare') this.renderAutoCare(content, data);
    else if (this.screen === 'notifications') {
      this.text(content, 'h2', 'Notifications');
      const entries = notices(data.state);
      if (!entries.length) this.text(content, 'p', 'No notifications yet.');
      if (entries.some((n) => !n.read) && !data.remote)
        this.button(content, 'Mark all read', () => {
          this.options.markRead();
          this.render();
        });
      for (const notice of entries.slice(0, 100)) {
        this.button(
          content,
          (notice.read ? '' : '● ') + notice.title + '\n' + notice.text,
          () => {
            if (notice.actorId) this.thread(notice.actorId);
            else {
              this.options.markRead();
              this.go('orders');
            }
          },
          'phone-notice',
        );
      }
    } else if (this.screen === 'settings') {
      this.text(content, 'h2', 'Settings');
      this.button(
        content,
        'Notification previews: ' + (data.state.previewsEnabled ? 'On' : 'Off'),
        () => {
          this.options.setPreviews(!data.state.previewsEnabled);
          this.render();
        },
        '',
        data.remote,
      );
    } else this.renderSocial(content, data);
    this.text(display, 'div', data.controls, 'snakephone-controls');
    this.button(display, '━', () => this.home(), 'snakephone-close');
    this.selected = Math.min(this.selected, this.buttons.length - 1);
    if (this.buttons[this.selected]?.disabled)
      this.selected = this.buttons.findIndex((b) => !b.disabled);
    if (sameScreen) content.scrollTop = oldScroll;
    this.highlight();
  }
}
