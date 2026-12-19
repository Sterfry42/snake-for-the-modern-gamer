import {
  bankFlag,
  companies,
  fee,
  headline,
  quote,
  type Account,
  type Channel,
  type Company,
  type Market,
} from './bank.js';
import type { SnakeGame } from '../game/snakeGame.js';
import type { ControllerNavCommand } from '../input/controllerNavigation.js';
import './panel.css';

const number = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });
const signed = (v: number) => (v > 0 ? '+' : '') + number(v);
function add<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: K,
  text = '',
  style = '',
) {
  const el = document.createElement(tag);
  el.className = style;
  el.textContent = text;
  parent.append(el);
  return el;
}
function button(parent: HTMLElement, label: string, click: () => void) {
  const b = add(parent, 'button', label);
  b.onclick = click;
  return b;
}
function chart(parent: HTMLElement, m: Market, c: Company, days: number) {
  const count = Math.min(days * 4, m.tick);
  const values = Array.from({ length: count + 1 }, (_, i) => quote(m, c, m.tick - count + i));
  const low = Math.min(...values),
    high = Math.max(...values);
  const canvas = add(parent, 'canvas');
  canvas.width = 720;
  canvas.height = 152;
  canvas.setAttribute('aria-label', 'Price from ' + values[0] + ' to ' + values[count]);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.strokeStyle = '#93edbd';
  ctx.lineWidth = 4;
  ctx.beginPath();
  values.forEach((v, i) =>
    ctx.lineTo(
      6 + (708 * i) / Math.max(count, 1),
      144 - (136 * (v - low)) / Math.max(high - low, 1),
    ),
  );
  ctx.stroke();
  add(parent, 'small', 'Low ' + low + ' · High ' + high + ' · ' + count + ' phases of data');
}

export class BankPanel {
  private root = document.createElement('dialog');
  private page = 'Account';
  private days = 7;
  private busy = false;
  constructor(
    private game: SnakeGame,
    private channel: Channel,
    private send: (input: string) => Promise<string>,
    private leave: () => void,
  ) {
    const r = this.root;
    r.className = 'snek-bank';
    r.setAttribute('aria-label', 'First National Snake');
    r.oncancel = (e) => {
      e.preventDefault();
      this.leave();
    };
    r.onkeydown = (e) => e.stopPropagation();
    r.onkeyup = (e) => e.stopPropagation();
    (document.fullscreenElement ?? document.body).append(r);
    this.render();
    r.showModal();
  }
  destroy() {
    this.root.close();
    this.root.remove();
  }
  navigate(command: ControllerNavCommand) {
    const buttons = Array.from(this.root.querySelectorAll('button:not(:disabled)')).filter(
      (b) => b instanceof HTMLButtonElement,
    );
    const i = buttons.findIndex((b) => b === document.activeElement);
    if (command === 'cancel') this.leave();
    else if (command === 'confirm' || command === 'primary') buttons[Math.max(0, i)]?.click();
    else if (['left', 'right', 'up', 'down'].includes(command))
      buttons[
        (i + buttons.length + (['up', 'left'].includes(command) ? -1 : 1)) % buttons.length
      ]?.focus();
  }
  private async submit(order: string) {
    if (this.busy) return;
    this.busy = true;
    let msg = 'Bank unavailable.';
    try {
      msg = await this.send(this.channel + ':' + order);
    } catch {
      msg = 'Connection interrupted. Check your statement before retrying.';
    } finally {
      this.busy = false;
      if (this.root.isConnected) this.render(msg);
    }
  }
  private go(page: string) {
    this.page = page;
    this.render();
  }
  private render(msg = '') {
    const r = this.root;
    r.replaceChildren();
    r.scrollTop = 0;
    const a = this.game.getFlag<Account>(bankFlag),
      cash = this.game.getScore(),
      m = this.game.getBankMarket();
    const atm = this.channel === 'atm';
    const head = add(r, 'header');
    add(head, 'strong', '◆  FIRST NATIONAL SNAKE' + (atm ? '  /  ATM' : ''));
    button(head, 'Close ×', this.leave);
    const nav = add(r, 'nav');
    for (const tab of atm
      ? ['Account', 'Statement']
      : ['Account', 'ABSE', 'Portfolio', 'Statement']) {
      const b = button(nav, tab, () => this.go(tab));
      b.classList.toggle('active', tab === this.page);
    }
    add(
      r,
      'small',
      'Day ' +
        Math.floor(m.tick / 4) +
        '   ·   Carried ' +
        number(cash) +
        '   ·   Savings ' +
        number(a?.savings ?? 0),
    );
    if (msg) add(r, 'p', msg, 'receipt');
    const holdings = companies.filter((c) => a?.positions[c.symbol]);
    const value = holdings.reduce((sum, c) => sum + quote(m, c) * a!.positions[c.symbol].shares, 0);
    const news = [
      ...m.events.filter((e) => e.tick <= m.tick),
      ...Array.from({ length: Math.min(8, Math.floor(m.tick / 4) + 1) }, (_, i) =>
        headline(m.seed, Math.floor(m.tick / 4) - i),
      ),
    ].sort((x, y) => y.tick - x.tick);
    if (this.page === 'Account') {
      if (!a) {
        add(r, 'h2', atm ? 'Account required' : 'Welcome to First National Snake');
        add(
          r,
          'p',
          atm
            ? 'Open an account at the counter or on SnakePhone.'
            : 'Gerald · Your financial well-being is our second-highest priority.',
        );
        if (!atm) {
          add(
            r,
            'p',
            'Earn 1% at dawn. Withdraw before spending. Your money and shares last for this run.',
          );
          button(r, 'Open account for ' + fee + ' score', () => void this.submit('open'));
        }
      } else {
        add(r, 'h2', number(cash + a.savings + value) + ' net worth');
        add(
          r,
          'p',
          'Invested ' +
            number(value) +
            ' · Interest earned ' +
            number(a.interest) +
            ' · Next dawn +' +
            number(Math.floor((a.savings + a.hundredths) / 100)),
        );
        for (const deposit of [true, false]) {
          const row = add(r, 'section'),
            label = deposit ? 'Deposit' : 'Withdraw',
            max = deposit ? cash : a.savings;
          const amount = add(row, 'input');
          amount.type = 'number';
          amount.min = '1';
          amount.max = String(max);
          amount.value = String(Math.min(max, 100));
          amount.setAttribute('aria-label', label + ' amount');
          for (const part of [0.25, 0.5, 1])
            button(row, part === 1 ? 'All' : part * 100 + '%', () => {
              amount.value = String(Math.floor(part * max));
            });
          button(
            row,
            label,
            () => void this.submit(label.toLowerCase() + ':' + amount.value),
          ).disabled = !max;
        }
        add(r, 'p', 'Savings earn 1% daily. Withdraw before shopping.');
        if (!atm)
          button(
            r,
            'Phone alerts · ' + (a.alerts ? 'On' : 'Off'),
            () => void this.submit('alerts'),
          );
      }
    } else if (this.page === 'Statement') {
      add(r, 'h2', 'Recent activity');
      if (!a) add(r, 'p', 'Open an account first.');
      for (const e of a?.entries ?? [])
        add(r, 'p', 'Day ' + e.day + ' · ' + e.label + '   ' + signed(e.amount), 'entry');
    } else if (this.page === 'ABSE' || this.page === 'Portfolio') {
      const portfolio = this.page === 'Portfolio';
      add(r, 'h2', portfolio ? 'Holdings · ' + number(value) : 'Apple-Backed Securities Exchange');
      if (portfolio && !holdings.length)
        add(r, 'p', 'No shares yet. Visit ABSE to browse companies.');
      if (!portfolio)
        add(r, 'p', 'Price   /   1 day   /   7 days     ·     Quotes update each phase');
      for (const c of portfolio ? holdings : companies) {
        const price = quote(m, c),
          p = a?.positions[c.symbol];
        const change = (days: number) =>
          m.tick < 4 * days
            ? '—'
            : signed((price / quote(m, c, m.tick - days * 4) - 1) * 100) + '%';
        const b = button(
          r,
          c.symbol +
            '   ' +
            (portfolio && p
              ? p.shares +
                ' shares · ' +
                number(price * p.shares) +
                ' · P/L ' +
                signed(price * p.shares - p.cost)
              : price + '   /   ' + change(1) + '   /   ' + change(7)),
          () => this.go(c.symbol),
        );
        b.className = 'listing';
      }
      if (!portfolio)
        for (const n of news.slice(0, 3)) add(r, 'p', n.symbol + ' · ' + n.headline, 'entry');
    } else {
      const c = companies.find((x) => x.symbol === this.page)!;
      const price = quote(m, c),
        p = a?.positions[c.symbol];
      add(r, 'h2', c.symbol + '   ' + price + ' · ' + c.name);
      add(
        r,
        'p',
        'Volatility ' +
          (c.risk < 6 ? 'Low' : c.risk < 13 ? 'Medium' : c.risk < 25 ? 'High' : 'Extreme'),
      );
      for (const d of [1, 7, 30])
        button(r, d + 'D', () => {
          this.days = d;
          this.render();
        }).classList.toggle('active', d === this.days);
      chart(r, m, c, this.days);
      if (p)
        add(
          r,
          'p',
          p.shares +
            ' shares · Avg ' +
            number(p.cost / p.shares) +
            ' · P/L ' +
            signed(p.shares * price - p.cost),
        );
      if (a) {
        const row = add(r, 'section'),
          qty = add(row, 'input');
        qty.type = 'number';
        qty.min = '1';
        qty.value = '1';
        qty.setAttribute('aria-label', 'Shares');
        const total = add(row, 'strong');
        const update = () => {
          total.textContent = 'Total ' + number(price * Number(qty.value));
        };
        qty.oninput = update;
        update();
        for (const n of [1, 10, 100])
          button(row, String(n), () => {
            qty.value = String(n);
            update();
          });
        const trade = (action: string, source: string) =>
          void this.submit([action, c.symbol, qty.value, source, price].join(':'));
        button(r, 'Buy · carried', () => trade('buy', 'cash'));
        button(r, 'Buy · savings', () => trade('buy', 'savings'));
        button(r, 'Sell to savings', () => trade('sell', 'savings')).disabled = !p;
      } else add(r, 'p', 'Open an account to trade.');
      for (const n of news.filter((n) => n.symbol === c.symbol).slice(0, 3))
        add(r, 'p', 'Day ' + Math.floor(n.tick / 4) + ' · ' + n.headline, 'entry');
    }
  }
}
