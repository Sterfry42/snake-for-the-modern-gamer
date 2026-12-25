import type { SnakeGame } from '../game/snakeGame.js';
import type { ControllerNavCommand } from '../input/controllerNavigation.js';
import { focusForDirection, focusIndexForDirection } from '../input/navigationCommands.js';
import {
  building,
  blocked,
  catalog,
  emblems,
  invitation,
  isPlan,
  plans,
  training,
  type Order,
  type Plan,
  type Settlement,
} from '../world/settlement.js';
import type { RuinSite } from '../world/ruins.js';
import './settlementPanel.css';

function el<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
export class SettlementPanel {
  private root = document.createElement('dialog');
  private move?: (dx: number, dy: number) => void;
  private rotate?: () => void;
  private pending = false;
  constructor(
    private game: SnakeGame,
    private send: (order: Order) => Promise<{ ok: boolean; reason?: string; message?: string }>,
    private close: () => void,
    private actorId?: string,
  ) {
    const root = this.root;
    root.className = 'town-bench';
    root.setAttribute('aria-label', 'Town workbench');
    root.oncancel = (e) => {
      e.preventDefault();
      this.close();
    };
    root.onkeydown = (e) => {
      e.stopPropagation();
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key.toLowerCase();
      if (k === 'r' && this.rotate) this.rotate();
      else if (
        this.move &&
        ['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)
      ) {
        e.preventDefault();
        this.move(
          Number(['d', 'arrowright'].includes(k)) - Number(['a', 'arrowleft'].includes(k)),
          Number(['s', 'arrowdown'].includes(k)) - Number(['w', 'arrowup'].includes(k)),
        );
      }
    };
    root.onkeyup = (e) => e.stopPropagation();
    (document.fullscreenElement ?? document.body).append(root);
    this.home();
    root.showModal();
  }
  destroy() {
    this.root.close();
    this.root.remove();
  }
  navigate(c: ControllerNavCommand) {
    if (c === 'cancel') return this.close();
    // Placement mode owns the d-pad: move the ghost with the stick buttons,
    // rotate with primary, and confirm builds/restores the highlighted site.
    if (this.move) {
      if (c === 'up') this.move(0, -1);
      else if (c === 'down') this.move(0, 1);
      else if (c === 'left') this.move(-1, 0);
      else if (c === 'right') this.move(1, 0);
      else if (c === 'primary') this.rotate?.();
      else if (c === 'confirm') {
        const confirm = Array.from(this.root.querySelectorAll('button')).find((b) =>
          /build|restore/i.test(b.textContent ?? ''),
        );
        if (!this.pending) confirm?.click();
      }
      return;
    }
    const bs = Array.from(this.root.querySelectorAll('button:not(:disabled)')).filter(
      (b) => b instanceof HTMLButtonElement,
    );
    if (bs.length === 0) return;
    const i = bs.findIndex((b) => b === document.activeElement);
    if (c === 'confirm' || c === 'primary') {
      if (i >= 0) bs[i]?.click();
      else bs[0]?.focus();
    } else {
      const direction = focusForDirection(c);
      if (direction) bs[focusIndexForDirection(i, bs.length, direction)]?.focus();
    }
  }
  private button(parent: HTMLElement, label: string, fn: () => void) {
    const b = el(parent, 'button', label);
    b.onclick = () => {
      if (!this.pending) fn();
    };
    return b;
  }
  private page(title: string, back = false) {
    this.root.replaceChildren();
    this.move = undefined;
    this.rotate = undefined;
    const header = el(this.root, 'header');
    el(header, 'small', 'TOWN   /   ' + this.game.getCurrentRoom().id);
    this.button(header, back ? '← Back' : 'Close ×', back ? () => this.home() : this.close);
    el(this.root, 'h2', title);
    this.root.scrollTop = 0;
    if (this.root.open) this.root.focus();
  }
  private async submit(o: Order) {
    if (this.pending) return;
    this.pending = true;
    try {
      const result = await this.send(o);
      if (!this.root.open) return;
      if (result.ok && o.op === 'invite') {
        this.close();
        return;
      }
      if (result.ok) this.home(result.message);
      else this.error(result.reason ?? 'Unable to complete request.');
    } catch {
      this.error('No response. Reopen the workbench to check your town.');
    } finally {
      this.pending = false;
    }
  }
  private error(text: string) {
    this.root.querySelector('output')?.remove();
    el(this.root, 'output', text).scrollIntoView({ block: 'nearest' });
  }
  private confirm(label: string, action: Order) {
    this.page(label, true);
    this.button(this.root, 'Confirm', () => void this.submit(action));
    this.button(this.root, 'Cancel', () => this.home());
  }
  private home(status?: string) {
    const g = this.game,
      room = g.getCurrentRoom(),
      root = this.root,
      towns = g.getSettlements();
    if (this.actorId) {
      const a = g.getActorSystem().getActor(this.actorId);
      this.page('Invite ' + (a?.displayName ?? 'resident'));
      if (!a) return;
      for (const t of towns) {
        el(root, 'h3', t.emblem + ' ' + t.name);
        const list = invitation(t, a);
        if (!list.length)
          el(root, 'p', 'No suitable opening. Build a matching shop or vacant home.');
        for (const l of list) {
          const place = plans[l.plan][0] + ' · ' + l.building.roomId + ' / ' + l.building.id;
          this.button(root, place + (l.tenant ? ' · Replace ' + l.tenant.name : ' · Vacant'), () =>
            this.confirm(
              l.tenant
                ? 'Replace ' +
                    l.tenant.name +
                    ' with ' +
                    a.displayName +
                    '? The former keeper stays in town.'
                : 'Move ' + a.displayName + ' to ' + t.name + '?',
              { op: 'invite', actor: a.id, town: t.id, lot: l.building.id, replace: l.tenant?.id },
            ),
          );
        }
      }
      return;
    }
    const t = towns.find((s) => s.id === room.ruinedTown?.id);
    if (!t) {
      this.page('Restore this town');
      if (room.town) {
        el(root, 'p', 'This workbench belongs to another founder.');
        return;
      }
      const input = el(root, 'input');
      input.placeholder = 'Town name';
      input.maxLength = 28;
      input.value = room.ruinedTown?.name?.slice(0, 28) ?? '';
      const badge = el(root, 'select');
      badge.setAttribute('aria-label', 'Emblem');
      for (const mark of emblems) el(badge, 'option', mark);
      const color = el(root, 'select');
      color.setAttribute('aria-label', 'Banner color');
      for (const [name, hex] of Object.entries({
        Gold: '#ffce70',
        Mint: '#9be1c2',
        Iris: '#bfaaff',
        Coral: '#ff918e',
      }))
        el(color, 'option', name).value = hex;
      this.button(root, 'Found town', () => {
        if (!input.value.trim()) return this.error('Choose a town name.');
        void this.submit({
          op: 'found',
          name: input.value.trim(),
          emblem: badge.value,
          color: color.value,
        });
      });
      return;
    }
    this.page(t.emblem + '  ' + t.name);
    root.style.setProperty('--accent', t.color);
    el(
      root,
      'p',
      t.lots.filter((l) => l.tenant).length +
        ' residents   /   ' +
        t.treasury +
        ' treasury   /   ' +
        g.getScore() +
        ' wallet',
    );
    if (status) el(root, 'strong', status);
    if (t.request) {
      const q = t.request;
      this.button(
        root,
        q.name + ' requests a ' + plans[q.plan][0] + ' · contributes ' + q.grant,
        () => this.place(t, q.plan),
      );
    }
    el(root, 'h3', 'District construction');
    const grid = el(root, 'section');
    for (const k of catalog)
      this.button(grid, plans[k][0] + ' · ' + plans[k][1], () => this.place(t, k));
    for (const site of room.ruins ?? []) {
      if (
        site.condition === 'cleared' ||
        !['townBuilding', 'townOutdoorFeature'].includes(site.kind)
      )
        continue;
      const k = site.originalKind;
      const p = el(root, 'div');
      el(p, 'small', (k ?? 'Ruins') + ' · ' + site.bounds.left + ', ' + site.bounds.top);
      if (isPlan(k))
        this.button(p, 'Restore · ' + Math.floor(plans[k][1] / 2), () => this.place(t, k, site));
      this.button(p, 'Clear', () =>
        this.confirm('Clear these ruins?', { op: 'clear', id: site.id }),
      );
    }
    el(root, 'h3', 'Residents & vacancies');
    for (const l of t.lots) {
      const a = l.tenant,
        p = el(root, 'div');
      el(
        p,
        'span',
        plans[l.plan][0] +
          ' · ' +
          l.building.roomId +
          '  /  ' +
          (a
            ? a.name +
              (l.plan === 'residentialHome' ? '' : ' · Training ' + training(a, t.day) + '/5')
            : 'Help wanted · day ' + l.opens),
      );
      if (a && l.building.roomId === room.id)
        this.button(p, 'Vacate', () =>
          this.confirm(
            'Move ' + a.name + ' out of the ' + plans[l.plan][0] + '? They will stay in town.',
            { op: 'vacate', id: l.building.id, actor: a.id },
          ),
        );
      if (!a && l.building.roomId === room.id)
        this.button(p, 'Remove', () =>
          this.confirm('Demolish the vacant ' + plans[l.plan][0] + '?', {
            op: 'remove',
            id: l.building.id,
          }),
        );
    }
    el(root, 'h3', 'Treasury · ' + t.tax + '% tax');
    for (const amount of [0, 10, 20, 30])
      this.button(root, amount + '%', () => void this.submit({ op: 'tax', amount }));
    this.button(root, 'Deposit 50', () => void this.submit({ op: 'deposit', amount: 50 }));
    if (t.treasury)
      this.button(
        root,
        'Withdraw ' + t.treasury,
        () => void this.submit({ op: 'withdraw', amount: t.treasury }),
      );
    for (const item of t.news) el(root, 'p', item);
  }
  private place(t: Settlement, k: Plan, site?: RuinSite) {
    const room = this.game.getCurrentRoom(),
      rows = room.layout.length,
      cols = room.layout[0]!.length;
    let x = 2,
      y = 2,
      r = 0;
    this.page(
      plans[k][0] +
        ' · ' +
        Math.max(
          0,
          Math.floor(plans[k][1] * (site ? 0.5 : 1)) -
            (t.request?.plan === k ? t.request.grant : 0),
        ),
      true,
    );
    el(
      this.root,
      'p',
      site
        ? 'Restoring on the original footprint. Rotate the gold door to face a clear path.'
        : 'Tap a lot or use arrows. R rotates the gold door. Blue marks the workbench.',
    );
    const canvas = el(this.root, 'canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Building placement. Arrow keys move, R rotates.');
    canvas.focus();
    canvas.width = cols * 16;
    canvas.height = rows * 16;
    const ctx = canvas.getContext('2d')!;
    const info = el(this.root, 'p');
    const proposal = () =>
      building(
        t,
        room,
        k,
        site?.bounds ?? { left: x, top: y, width: r % 2 ? 4 : 5, height: r % 2 ? 5 : 4 },
        r,
      );
    if (!site) {
      // Start on a usable plot if the district still has room.
      const start = Array.from({ length: cols * rows }, (_, i) => i).find((i) => {
        x = i % cols;
        y = Math.floor(i / cols);
        return !blocked(room, proposal());
      });
      if (start === undefined) {
        x = 2;
        y = 2;
      }
    }
    const draw = () => {
      const b = proposal();
      const bad = blocked(room, b, site);
      for (const [j, row] of room.layout.entries())
        for (let i = 0; i < cols; i++) {
          ctx.fillStyle =
            row[i] === '.'
              ? '#355449'
              : row[i] === '#'
                ? '#877664'
                : row[i] === '~'
                  ? '#24618c'
                  : '#8c956e';
          ctx.fillRect(i * 16, j * 16, 15, 15);
        }
      for (const s of room.ruins ?? [])
        if (s.condition !== 'cleared') {
          ctx.fillStyle = '#ba835577';
          ctx.fillRect(
            s.bounds.left * 16,
            s.bounds.top * 16,
            s.bounds.width * 16,
            s.bounds.height * 16,
          );
        }
      for (const lot of t.lots) {
        if (lot.building.roomId !== room.id) continue;
        const { left, top, width, height } = lot.building.bounds;
        ctx.fillStyle = lot.tenant ? '#6e898c' : '#5e676c';
        ctx.fillRect(left * 16, top * 16, width * 16, height * 16);
        ctx.fillStyle = t.color;
        ctx.fillRect(lot.building.door.x * 16, lot.building.door.y * 16, 16, 16);
      }
      const bench = room.ruinedTown?.bench;
      ctx.fillStyle = '#75caff';
      if (bench) ctx.fillRect(bench.x * 16, bench.y * 16, 16, 16);
      const q = b.bounds;
      ctx.fillStyle = bad ? '#ff635aaa' : '#99ffd0aa';
      ctx.fillRect(q.left * 16, q.top * 16, q.width * 16, q.height * 16);
      ctx.fillStyle = '#ffcd59';
      ctx.fillRect(b.door.x * 16, b.door.y * 16, 16, 16);
      info.textContent =
        q.left +
        ', ' +
        q.top +
        ' · ' +
        (bad ? 'Blocked' : 'Ready') +
        ' · ' +
        ['South', 'West', 'North', 'East'][r];
      confirm.disabled = bad;
    };
    this.move = (dx, dy) => {
      x = Math.max(0, Math.min(cols - 1, x + dx));
      y = Math.max(0, Math.min(rows - 1, y + dy));
      draw();
    };
    canvas.onclick = (e) => {
      const rect = canvas.getBoundingClientRect();
      this.move?.(
        Math.floor(((e.clientX - rect.left) * cols) / rect.width) - x,
        Math.floor(((e.clientY - rect.top) * rows) / rect.height) - y,
      );
    };
    if (!site)
      for (const [i, label] of ['←', '↑', '↓', '→'].entries())
        this.button(this.root, label, () => this.move?.([-1, 0, 0, 1][i]!, [0, -1, 1, 0][i]!));
    this.rotate = () => {
      r = (r + 1) % 4;
      draw();
    };
    this.button(this.root, 'Rotate', this.rotate);
    const confirm = this.button(
      this.root,
      site ? 'Restore' : 'Build',
      () => void this.submit({ op: 'build', plan: k, x, y, r, site: site?.id }),
    );
    draw();
  }
}
