import {
  additions,
  directions,
  eligible,
  furnishings,
  installment,
  near,
  purchasePrice,
  status,
} from '../realty/property.js';
import { getItem } from '../inventory/itemRegistry.js';
import {
  bankFlag,
  available,
  reserved,
  bonusFor,
  orderLifetime,
  type News,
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
  ctx.strokeStyle = values[0] <= values[count] ? '#93edbd' : '#ff9988';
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
    private channel: Channel | 'property',
    private send: (input: string) => Promise<string>,
    private leave: () => void,
  ) {
    const r = this.root;
    r.className = 'snek-bank';
    if (channel === 'property') {
      const v = game.getPropertyView();
      this.page = v.inside && !v.collection ? 'Home' : 'Mortgage';
      r.classList.add('acorn');
    }
    r.setAttribute('aria-label', channel === 'property' ? 'Rummage & Co.' : 'First National Snake');
    r.oncancel = (e) => {
      e.preventDefault();
      this.back();
    };
    r.onkeydown = (e) => e.stopPropagation();
    r.onkeyup = (e) => e.stopPropagation();
    (document.fullscreenElement ?? document.body).append(r);
    this.render();
    r.showModal();
  }
  private back() {
    if (this.review) {
      this.review = undefined;
      this.render();
    } else if (companies.some((c) => c.symbol === this.page)) this.go('ABSE');
    else this.leave();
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
    if (command === 'cancel') this.back();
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
      msg = await this.send(order.startsWith('property:') ? order : this.channel + ':' + order);
    } catch {
      msg = 'Connection interrupted. Check your statement before retrying.';
    } finally {
      this.busy = false;
      if (this.root.isConnected) this.render(msg);
    }
  }
  private go(page: string) {
    this.review = undefined;
    this.page = page;
    this.mode = 'Buy';
    this.render();
  }
  private filter = 'All';
  private mode = 'Buy';
  private term = 3;
  private review?: { command: string; summary: string };
  private confirm(command: string, summary: string) {
    this.review = { command, summary };
    this.render();
  }
  private render(msg = '') {
    const r = this.root;
    r.replaceChildren();
    r.scrollTop = 0;
    const a = this.game.getFlag<Account>(bankFlag),
      cash = this.game.getScore(),
      m = this.game.getBankMarket();
    const atm = this.channel === 'atm',
      day = Math.floor(m.tick / 4);
    const head = add(r, 'header');
    const title = add(head, 'div');
    add(
      title,
      'strong',
      this.channel === 'property' ? '◆  RUMMAGE & CO.' : '◆  FIRST NATIONAL SNAKE',
    );
    add(
      title,
      'small',
      (this.channel === 'property'
        ? 'Acorn Lane'
        : atm
          ? 'ATM'
          : this.channel === 'phone'
            ? 'SnakePhone'
            : 'Gerald’s counter') +
        '  /  Day ' +
        day +
        ' · ' +
        ['Dawn', 'Day', 'Dusk', 'Night'][m.tick % 4],
    );
    button(head, 'Close ×', this.leave);
    if (this.review) {
      const { command, summary } = this.review;
      add(r, 'h2', 'Review transaction');
      add(r, 'p', summary, 'card');
      button(r, 'Confirm', () => {
        this.review = undefined;
        void this.submit(command);
      }).className = 'primary';
      button(r, 'Go back', () => {
        this.review = undefined;
        this.render();
      });
      return;
    }
    const nav = add(r, 'nav');
    const stock = companies.find((c) => c.symbol === this.page);
    const v = this.game.getPropertyView();
    for (const tab of this.channel === 'property'
      ? v.shop
        ? [
            this.game.getDeed() ? 'Mortgage' : 'Listing',
            'Showroom',
            ...(this.game.getDeed() ? ['Rooms'] : []),
          ]
        : v.inside
          ? ['Home', 'Mortgage']
          : []
      : atm
        ? ['Account', 'Statement']
        : ['Account', 'ABSE', 'Portfolio', 'Statement', 'Mortgage']) {
      const b = button(nav, tab, () => this.go(tab));
      b.classList.toggle(
        'active',
        (tab === 'Listing' && this.page === 'Mortgage') || tab === (stock ? 'ABSE' : this.page),
      );
    }
    if (msg) add(r, 'p', msg, 'receipt').setAttribute('role', 'status');
    if (this.channel === 'property' || this.page === 'Mortgage') return this.property(a, cash);
    const holdings = companies.filter((c) => a?.positions[c.symbol]);
    const value = holdings.reduce((sum, c) => sum + quote(m, c) * a!.positions[c.symbol].shares, 0);
    const basis = holdings.reduce((sum, c) => sum + a!.positions[c.symbol].cost, 0);
    const news = [
      ...m.events.filter((e) => e.tick <= m.tick),
      ...Array.from({ length: Math.min(day + 1, 8) }, (_, i) => headline(m.seed, day - i)),
    ].sort((a, b) => b.tick - a.tick);
    const committed = a ? reserved(a) + (a.certificate?.principal ?? 0) : 0;
    const hero = add(r, 'div', '', 'hero');
    const metric = (name: string, v: number) => {
      const cell = add(hero, 'div');
      add(cell, 'small', name);
      add(cell, 'strong', number(v));
    };
    if (this.page === 'Account') {
      const deed = this.game.getDeed();
      const propertyValue = deed
        ? purchasePrice +
          additions.reduce(
            (sum, item) => sum + (deed.additions.includes(item.id) ? item.price : 0),
            0,
          )
        : 0;
      metric(
        'Net worth',
        cash + (a?.savings ?? 0) + value + committed + propertyValue - (deed?.loan.balance ?? 0),
      );
      if (deed) {
        metric('Home at cost', propertyValue);
        metric('Mortgage', -deed.loan.balance);
      }
      metric('Carried', cash);
      metric('Savings', a?.savings ?? 0);
      metric('Stocks', value);
      metric('Reserved', committed);
      if (!a) {
        add(r, 'h2', atm ? 'Account required' : 'Make your apples work.');
        add(
          r,
          'p',
          atm
            ? 'Visit the teller or open an account on SnakePhone.'
            : 'Gerald · “Your financial well-being is our second-highest priority.”',
        );
        if (!atm) {
          add(
            r,
            'p',
            'Earn 1% at dawn. Withdraw before shopping. Accounts and shares last for this run.',
          );
          button(
            r,
            'Open account for ' + fee + ' score',
            () => void this.submit('open'),
          ).className = 'primary';
          button(r, 'Browse the exchange', () => this.go('ABSE'));
        }
        return;
      }
      add(
        r,
        'p',
        '1% daily · Next dawn +' +
          number(Math.floor((a.savings + a.hundredths) / 100)) +
          ' · Lifetime interest +' +
          number(a.interest),
        'caption',
      );
      for (const deposit of [true, false]) {
        const row = add(r, 'section'),
          label = deposit ? 'Deposit' : 'Withdraw',
          max = deposit ? cash : a.savings;
        const amount = input(row, label, Math.min(max, 100));
        amount.max = String(max);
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
      if (!atm) {
        this.certificate(a, day);
        if (a.orders?.length)
          button(r, 'Open orders · ' + a.orders.length, () => this.go('Portfolio'));
        button(r, 'Dawn alerts · ' + (a.alerts ? 'On' : 'Off'), () => void this.submit('alerts'));
      }
      return;
    }
    if (this.page === 'Portfolio') {
      metric('Holdings', value);
      metric('Unrealized', value - basis);
      metric('Realized', a?.realized ?? 0);
      metric('Buy reserves', a ? reserved(a) : 0);
      if (a) this.orders(a, m);
      add(r, 'h2', 'Your positions');
      if (!holdings.length) button(r, 'Browse ABSE to buy shares', () => this.go('ABSE'));
      for (const c of holdings) {
        const p = a!.positions[c.symbol],
          v = quote(m, c) * p.shares;
        const b = button(r, '', () => this.go(c.symbol));
        b.className = 'position';
        add(b, 'strong', c.symbol + ' × ' + number(p.shares));
        add(b, 'span', number(v) + ' score');
        add(b, 'span', signed(v - p.cost) + ' P/L', tone(v - p.cost));
        const bar = add(b, 'i');
        bar.style.width = (100 * v) / value + '%';
      }
      return;
    }
    metric('Carried', cash);
    metric('Savings', a?.savings ?? 0);
    if (this.page === 'Statement') {
      add(r, 'h2', 'Recent activity');
      if (!a) add(r, 'p', 'Open an account first.');
      for (const e of a?.entries ?? []) {
        const row = add(r, 'div', '', 'entry');
        add(row, 'small', 'Day ' + e.day);
        add(row, 'span', e.label);
        add(row, 'strong', e.amount ? signed(e.amount) : '—', tone(e.amount));
      }
    } else if (stock) {
      this.detail(stock, a, cash, m, news);
    } else {
      add(r, 'h2', 'Apple-Backed Securities Exchange');
      const tabs = add(r, 'section');
      for (const name of ['All', 'Watching', 'Movers', 'News']) {
        button(tabs, name, () => {
          this.filter = name;
          this.render();
        }).classList.toggle('active', this.filter === name);
      }
      if (this.filter === 'News') {
        this.feed(news);
        return;
      }
      const delta = (c: Company) => 100 * (quote(m, c) / quote(m, c, Math.max(0, m.tick - 4)) - 1);
      const list = companies.filter(
        (c) => this.filter !== 'Watching' || a?.watch?.includes(c.symbol),
      );
      if (this.filter === 'Movers') list.sort((a, b) => Math.abs(delta(b)) - Math.abs(delta(a)));
      if (!list.length) add(r, 'p', 'Select a company under All, then choose Watch to follow it.');
      const legend = add(r, 'div', '', 'listing legend');
      for (const label of ['Ticker', '7 days', 'Price', m.tick < 4 ? 'Since start' : '1 day'])
        add(legend, 'span', label);
      for (const c of list) {
        const b = button(r, '', () => this.go(c.symbol));
        b.className = 'listing';
        add(b, 'strong', c.symbol + (a?.watch?.includes(c.symbol) ? ' ★' : ''));
        spark(b, m, c);
        add(b, 'span', number(quote(m, c)));
        add(b, 'span', signed(delta(c)) + '%', tone(delta(c)));
      }
      this.feed(news.slice(0, 2));
    }
  }
  private direction = 0;
  private rotation = 0;
  private property(a: Account | undefined, cash: number) {
    const r = this.root,
      g = this.game,
      v = g.getPropertyView(),
      d = g.getDeed();
    const submit = (id: string) => void this.submit('property:' + id);
    const review = (id: string, summary: string) => this.confirm('property:' + id, summary);
    const roomName = (key: string) => additions.find((x) => x.id === key)?.name ?? 'Living room';
    const terms =
      'Three interest-free days. Then 5% daily, compounded and rounded up. Every three days we collect any shortfall from savings. An unpaid minimum adds a 10% fee and raises daily interest to 8%. Two misses bring armed collectors. Three authorize home visits. You keep the keys.';
    const contract = (price: number) =>
      number(price) +
      ' score · 0 down · ' +
      number(Math.ceil(price / 10)) +
      ' due day ' +
      (v.day + 6) +
      '. ' +
      terms;
    const title = v.shop
      ? '🦝  Reginald Rummage'
      : v.sign
        ? 'For sale · 14 Acorn Lane'
        : v.inside
          ? roomName(v.inside)
          : '14 Acorn Lane';
    add(r, 'h2', title);
    if (v.shop)
      add(
        r,
        'p',
        d?.loan.balance
          ? '“We tried sending letters. Then we found out Vincent can drive.”'
          : d
            ? '“Congratulations! Have you considered a second floor?”'
            : '“You can move in today. I’ve already circled where you sign.”',
        'receipt',
      );
    if (v.sign && this.channel === 'property') {
      add(
        r,
        'p',
        'Locked · ' +
          number(purchasePrice) +
          ' score with zero down. Visit Rummage & Co. in ' +
          v.office?.roomId +
          ' to sign.',
      );
      return;
    }
    if (!d && this.page !== 'Showroom') {
      if (!v.shop) {
        add(r, 'p', 'Find a Rummage & Co. office in town to buy your first home.');
        return;
      }
      const listing = add(r, 'div', '', 'card');
      add(listing, 'strong', '14 Acorn Lane · ' + v.listing?.roomId);
      add(listing, 'small', 'One room • bed and storage included • expandable');
      add(listing, 'p', contract(purchasePrice));
      add(listing, 'small', 'One deed per run. No bank account? We open one free at signing.');
      button(listing, 'Review deed · 0 down', () =>
        review(
          'sign',
          'Buy 14 Acorn Lane in ' + v.listing?.roomId + ' for ' + contract(purchasePrice),
        ),
      ).className = 'primary';
      return;
    }
    if (this.page === 'Showroom') {
      add(
        r,
        'p',
        'Carried score · ' + number(cash) + '   /   Interact inside your own home to unpack.',
      );
      for (const f of furnishings) {
        const line = add(r, 'section', '', 'entry');
        add(line, 'span', f.icon + '  ' + f.name);
        button(line, 'Buy · ' + number(f.price), () =>
          review('buy:' + f.id, 'Buy ' + f.name + ' for ' + number(f.price) + ' carried score?'),
        ).disabled = f.price > cash;
      }
      return;
    }
    if (!d) return;
    const l = d.loan;
    if (this.page === 'Rooms') {
      add(
        r,
        'p',
        'Finish each loan before financing another room. Upstairs requires two ground-floor additions.',
      );
      for (const x of additions) {
        const built = d.additions.includes(x.id);
        const row = add(r, 'section', '', 'entry');
        add(row, 'span', x.name + ' · off ' + roomName(x.parent));
        button(row, built ? 'Built' : number(x.price) + ' · finance', () =>
          review('expand:' + x.id, 'Build ' + x.name + ' for ' + contract(x.price)),
        ).disabled = !eligible(d, x.id);
      }
      return;
    }
    if (this.page === 'Home' && v.inside) {
      add(r, 'small', d.townName + ' · Use the south exit to return.');
      if (v.inside === 'kitchen') add(r, 'small', 'Cooking is available throughout your kitchen.');
      if (d.loan.arrears)
        add(r, 'p', number(d.loan.arrears) + ' overdue · See Mortgage to settle.', 'receipt');
      for (const x of additions.filter((x) => x.parent === v.inside && d.additions.includes(x.id)))
        button(r, '↗ ' + x.name, () => submit('enter:' + x.id));
      if (near(d, v.roomId, v.head, 'bed'))
        button(r, 'Sleep until dawn', () =>
          review('rest', 'Advance to tomorrow. Interest and scheduled collections still apply.'),
        );
      const inv = g.getInventory();
      if (['chest', 'fridge'].some((k) => near(d, v.roomId, v.head, k))) {
        const box = add(r, 'div', '', 'card');
        add(box, 'strong', 'Household supplies');
        for (const [id, count] of Object.entries(d.storage))
          if (count)
            button(box, 'Take ' + getItem(id)?.name + ' ×' + count, () => submit('take:' + id));
        for (const [id, count] of inv.getAllItems()) {
          const item = getItem(id);
          if (
            item?.kind === 'consumable' &&
            !inv.farmOrigin(id) &&
            !furnishings.some((f) => f.id === id)
          )
            button(box, 'Store ' + item.name + ' ×' + count, () => submit('store:' + id));
        }
      }
      const space = add(r, 'div', '', 'card');
      add(space, 'strong', 'Arrange furniture');
      add(space, 'small', 'Stand beside a piece to pack it. Choose an adjacent tile to unpack.');
      d.furniture.forEach((f, i) => {
        if (f.room === v.roomId && Math.abs(v.head.x - f.x) + Math.abs(v.head.y - f.y) <= 1)
          button(space, 'Pack ' + f.kind, () => submit('pickup:' + i));
      });
      const arrows = ['↑ North', '→ East', '↓ South', '← West'];
      const dest = add(space, 'section');
      arrows.forEach((label, i) =>
        button(dest, label, () => {
          this.direction = i;
          this.render();
        }).classList.toggle('active', i === this.direction),
      );
      const dir = directions[this.direction];
      add(
        space,
        'small',
        'Tile ' +
          (v.head.x + dir.x) +
          ', ' +
          (v.head.y + dir.y) +
          ' · ' +
          (g.getCurrentRoom().layout[v.head.y + dir.y]?.[v.head.x + dir.x] === 'W'
            ? 'Wood floor'
            : 'Blocked'),
      );
      button(space, 'Rotate ↻ ' + this.rotation * 90 + '°', () => {
        this.rotation = (this.rotation + 1) % 4;
        this.render();
      });
      const items = add(space, 'div');
      for (const f of furnishings) {
        const count = v.pack[f.id] ?? inv.getItemCount(f.id);
        if (count)
          button(items, f.icon + ' Place ' + f.name + ' ×' + count, () =>
            submit('place:' + f.id + ':' + this.direction + ':' + this.rotation),
          );
      }
      if (!items.childElementCount)
        add(items, 'p', 'Visit the showroom in ' + d.office + ' for furniture.');
      return;
    }
    add(r, 'small', d.townName + ' · Home ' + d.street + ' · Realty ' + d.office);
    const hero = add(r, 'div', '', 'hero');
    const metric = (label: string, value: string) => {
      const box = add(hero, 'div');
      add(box, 'small', label);
      add(box, 'strong', value);
    };
    metric(status(l), number(l.balance) + ' left');
    if (l.balance) {
      metric('By day ' + l.due + ' incl. overdue', number(installment(l)));
      metric('Overdue now', number(l.arrears));
      metric(
        'Daily rate',
        v.day <= l.start + 3 ? '0% through day ' + (l.start + 3) : l.misses ? '8%' : '5%',
      );
      if (l.misses >= 2)
        add(r, 'p', 'Pay ' + number(l.arrears) + ' now to call off the collectors.', 'receipt');
      add(
        r,
        'p',
        'Paid ' +
          number(l.paid) +
          ' · Interest +' +
          number(l.interest) +
          ' · Fees +' +
          number(l.penalties),
      );
      const form = add(r, 'div', '', 'card');
      add(form, 'strong', 'Pay any amount up to ' + number(l.balance));
      const amount = add(form, 'input');
      amount.type = 'number';
      amount.min = '1';
      amount.step = '1';
      amount.max = String(l.balance);
      amount.value = String(l.arrears || installment(l) || Math.min(l.minimum, l.balance));
      amount.setAttribute('aria-label', 'Mortgage payment');
      const preset = (label: string, n: number) => {
        if (n)
          button(form, label, () => {
            amount.value = String(n);
            update();
          });
      };
      preset('Arrears', l.arrears);
      preset('Minimum', installment(l));
      preset('Double', Math.min(l.minimum * 2, l.balance));
      preset('Pay off', l.balance);
      const options = add(form, 'section');
      const source = (key: string, name: string, funds: number) =>
        button(options, name + ' · ' + number(funds), () =>
          review(
            'pay:' + key + ':' + Number(amount.value),
            'Pay ' +
              number(Number(amount.value)) +
              ' from ' +
              name.toLowerCase() +
              '? Remaining balance ' +
              number(l.balance - Number(amount.value)) +
              '.',
          ),
        );
      const wallet = source('cash', 'Carried', cash),
        bank = source('savings', 'Savings', a?.savings ?? 0);
      const preview = add(form, 'small');
      function update() {
        const n = Number(amount.value),
          valid = Number.isSafeInteger(n) && n > 0 && n <= l.balance;
        wallet.disabled = !valid || n > cash;
        bank.disabled = !valid || n > (a?.savings ?? 0);
        preview.textContent = valid
          ? 'After payment · ' +
            number(l.balance - n) +
            ' left, ' +
            number(Math.max(0, installment(l) - n)) +
            ' still due this cycle.'
          : 'Enter a whole amount within the balance.';
      }
      amount.oninput = update;
      update();
      add(r, 'small', terms);
    } else add(r, 'p', 'The keys are yours. Visit the realtor to finance another room.');
    add(r, 'h3', 'Mail from Rummage & Co.');
    for (const line of d.notices) add(r, 'p', line, 'entry');
  }
  private certificate(a: Account, day: number) {
    const box = add(this.root, 'div', '', 'card');
    const cd = a.certificate;
    add(box, 'h3', 'Term certificate');
    if (cd) {
      add(
        box,
        'p',
        number(cd.principal) +
          ' locked · +' +
          number(cd.bonus) +
          ' interest in ' +
          (cd.due - day) +
          ' dawns',
      );
      add(
        box,
        'small',
        'Day ' +
          cd.due +
          ' · ' +
          number(cd.principal + cd.bonus) +
          ' returns to savings automatically.',
      );
      button(box, 'Redeem early', () =>
        this.confirm(
          'redeem:' + cd.id,
          'Return ' +
            number(cd.principal) +
            ' to savings now and forfeit ' +
            number(cd.bonus) +
            ' interest?',
        ),
      );
    } else if (this.channel === 'branch') {
      add(
        box,
        'small',
        'Lock at least 100 from savings. Early redemption returns only your principal.',
      );
      const row = add(box, 'section');
      const principal = input(row, 'Principal', Math.max(100, Math.min(a.savings, 1000)));
      const terms = [3, 7].map((days) =>
        button(row, days + ' days · ' + (days === 3 ? 5 : 14) + '%', () => {
          this.term = days;
          update();
        }),
      );
      const payout = add(box, 'strong');
      const buy = button(box, 'Review certificate', () =>
        this.confirm(
          'cert:' + this.term + ':' + principal.value,
          'Lock ' +
            number(+principal.value) +
            ' from savings. ' +
            payout.textContent +
            ' Early redemption forfeits the bonus.',
        ),
      );
      const update = () => {
        terms.forEach((b, i) => b.classList.toggle('active', this.term === [3, 7][i]));
        const amount = +principal.value,
          bonus = bonusFor(amount, this.term);
        buy.disabled = !Number.isSafeInteger(amount) || amount < 100 || amount > a.savings;
        payout.textContent = buy.disabled
          ? 'Enter 100 or more within your savings balance.'
          : 'Day ' + (day + this.term) + ' pays ' + number(amount + bonus) + ' (+' + bonus + ').';
      };
      principal.oninput = update;
      update();
    } else
      add(
        box,
        'p',
        'Visit a branch to lock savings for 3 days at 5% or 7 days at 14% total. Manage it here afterward.',
      );
  }
  private orders(a: Account, m: Market, symbol?: string) {
    for (const o of a.orders ?? []) {
      if (symbol && o.symbol !== symbol) continue;
      const row = add(this.root, 'div', '', 'card');
      add(
        row,
        'strong',
        (o.side === 'bid' ? 'Buy ' : 'Sell ') +
          o.quantity +
          ' ' +
          o.symbol +
          (o.side === 'bid' ? ' at or below ' : ' at or above ') +
          o.target,
      );
      add(
        row,
        'small',
        o.placed +
          orderLifetime -
          m.tick +
          ' phases left · ' +
          (o.side === 'bid'
            ? number(o.target * o.quantity) + ' score'
            : o.quantity + (o.quantity === 1 ? ' share' : ' shares')) +
          ' reserved',
      );
      button(row, 'Cancel order', () => void this.submit('cancel:' + o.id));
    }
  }
  private feed(news: News[]) {
    for (const e of news) {
      const b = button(this.root, '', () => this.go(e.symbol));
      b.className = 'entry';
      add(b, 'small', 'Day ' + Math.floor(e.tick / 4));
      add(b, 'span', e.headline);
      add(b, 'strong', e.symbol + (e.impact > 0 ? ' ▲' : ' ▼'), tone(e.impact));
    }
  }
  private detail(c: Company, a: Account | undefined, cash: number, m: Market, news: News[]) {
    const r = this.root,
      price = quote(m, c),
      p = a?.positions[c.symbol];
    const row = add(r, 'section');
    add(row, 'h2', c.symbol + ' · ' + number(price));
    if (a)
      button(
        row,
        a.watch?.includes(c.symbol) ? '★ Watching' : '☆ Watch',
        () => void this.submit('watch:' + c.symbol),
      );
    add(
      r,
      'p',
      c.name +
        ' · ' +
        (c.risk < 6 ? 'Low' : c.risk < 13 ? 'Medium' : c.risk < 25 ? 'High' : 'Extreme') +
        ' volatility',
    );
    for (const d of [1, 7, 30])
      button(r, d + 'D', () => {
        this.days = d;
        this.render();
      }).classList.toggle('active', d === this.days);
    const start = quote(m, c, m.tick - this.days * 4);
    add(r, 'strong', signed(100 * (price / start - 1)) + '%', tone(price - start));
    chart(r, m, c, this.days);
    if (!a) {
      button(r, 'Open an account to trade', () => this.go('Account'));
      return;
    }
    if (p)
      add(
        r,
        'p',
        p.shares +
          ' held · Avg ' +
          number(p.cost / p.shares) +
          ' · P/L ' +
          signed(p.shares * price - p.cost),
        tone(p.shares * price - p.cost),
      );
    this.orders(a, m, c.symbol);
    const box = add(r, 'div', '', 'card');
    const tabs = add(box, 'section');
    for (const mode of ['Buy', 'Sell', 'Limit buy', 'Limit sell'])
      button(tabs, mode, () => {
        this.mode = mode;
        this.render();
      }).classList.toggle('active', mode === this.mode);
    const buy = this.mode.toLowerCase().includes('buy'),
      limit = this.mode.startsWith('Limit');
    const free = available(a, c.symbol);
    const form = add(box, 'section');
    const qty = input(form, 'Shares', 1);
    const target = limit
      ? input(form, 'Limit price', Math.max(1, price + (buy ? -1 : 1)))
      : undefined;
    const units = () => (target ? +target.value : price);
    const maximum = () =>
      buy ? Math.floor((limit ? a.savings : Math.max(cash, a.savings)) / units()) : free;
    for (const n of [1, 10, 'Max'])
      button(form, String(n), () => {
        qty.value = String(n === 'Max' ? maximum() : n);
        update();
      });
    const preview = add(box, 'p');
    const buttons = (buy && !limit ? ['cash', 'savings'] : ['savings']).map((source) => {
      const b = button(
        box,
        limit
          ? 'Review limit order'
          : buy
            ? 'Buy · ' + (source === 'cash' ? 'carried' : 'savings')
            : 'Sell to savings',
        () => {
          const n = +qty.value,
            v = units();
          const cmd = limit
            ? [buy ? 'bid' : 'ask', c.symbol, n, v]
            : [buy ? 'buy' : 'sell', c.symbol, n, source, price];
          const description = limit
            ? 'Reserve ' +
              (buy ? number(n * v) + ' savings' : 'the shares') +
              ' for up to 12 phases. Fills at the first qualifying price.'
            : buy
              ? 'Pay ' + number(n * v) + ' from ' + source + '.'
              : 'Receive ' + number(n * v) + ' in savings.';
          this.confirm(
            cmd.join(':'),
            (buy ? 'Buy ' : 'Sell ') +
              n +
              ' ' +
              c.symbol +
              (limit ? (buy ? ' at or below ' : ' at or above ') : ' at ') +
              v +
              '? ' +
              description,
          );
        },
      );
      return { b, source };
    });
    const update = () => {
      const n = +qty.value,
        v = units(),
        total = n * v;
      const invalid =
        !Number.isSafeInteger(n) ||
        !Number.isSafeInteger(v) ||
        !Number.isSafeInteger(total) ||
        n < 1 ||
        v < 1;
      const issue = invalid
        ? 'Use positive whole numbers.'
        : limit && a.orders?.some((o) => o.symbol === c.symbol)
          ? 'Cancel the current order before placing another.'
          : limit && (buy ? v >= price : v <= price)
            ? 'Set a price ' + (buy ? 'below' : 'above') + ' ' + price + '.'
            : n > maximum()
              ? buy
                ? 'Insufficient funds.'
                : 'Only ' + free + ' shares available.'
              : '';
      preview.textContent =
        issue ||
        (limit ? 'At limit · ' : '') +
          number(total) +
          ' score · ' +
          (buy
            ? 'Max ' + number(maximum()) + ' shares'
            : 'Estimated P/L ' + signed(total - n * (p ? p.cost / p.shares : 0)));
      for (const { b, source } of buttons)
        b.disabled = !!issue || (buy && total > (source === 'cash' ? cash : a.savings));
    };
    qty.oninput = update;
    if (target) target.oninput = update;
    update();
    if (limit)
      add(
        box,
        'small',
        'Three days · Checked every phase. Reserved score earns no interest. Cancel to release funds or shares.',
      );
    this.feed(news.filter((e) => e.symbol === c.symbol).slice(0, 3));
  }
}
function tone(n: number) {
  return n > 0 ? 'up' : n < 0 ? 'down' : '';
}
function input(parent: HTMLElement, name: string, value: number) {
  const label = add(parent, 'label', name);
  const el = add(label, 'input');
  el.type = 'number';
  el.inputMode = 'numeric';
  el.min = '1';
  el.value = String(value);
  el.setAttribute('aria-label', name);
  return el;
}
function spark(parent: HTMLElement, m: Market, c: Company) {
  const points = Array.from({ length: Math.min(28, m.tick) + 1 }, (_, i) =>
    quote(m, c, m.tick - i),
  ).reverse();
  const lo = Math.min(...points),
    range = Math.max(1, Math.max(...points) - lo);
  const canvas = add(parent, 'canvas');
  canvas.width = 180;
  canvas.height = 48;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.strokeStyle = points[0] <= points[points.length - 1] ? '#8deaba' : '#ff9988';
  ctx.lineWidth = 3;
  ctx.beginPath();
  points.forEach((v, i) =>
    ctx.lineTo(2 + (176 * i) / Math.max(1, points.length - 1), 44 - (40 * (v - lo)) / range),
  );
  ctx.stroke();
}
