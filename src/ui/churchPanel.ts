import type { SnakeGame } from '../game/snakeGame.js';
import type { ControllerNavCommand } from '../input/controllerNavigation.js';
import { copy, founding, symbols } from '../cult/church.js';
import { seconds, statement, type Sermon } from '../cult/sermon.js';
import './churchPanel.css';

type View = NonNullable<ReturnType<SnakeGame['getNearbyChurch']>>;
const marks = ['☀', '◉', '◎', '☾', '♨', '★'];
const themes = ['Mercy', 'Judgment', 'Mystery', 'Revelation'];

function add<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: K,
  text = '',
  cls = '',
) {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  parent.append(el);
  return el;
}

/** One modal owns focus and one deadline. Only the authority resolves choices. */
export class ChurchPanel {
  private readonly root = document.createElement('dialog');
  private timer?: ReturnType<typeof setInterval>;
  private cancel = () => this.choose('leave');
  constructor(private readonly submit: (action: string) => void) {
    const root = this.root;
    root.className = 'church-panel';
    root.setAttribute('aria-label', copy('pedestal'));
    root.oncancel = (e) => {
      e.preventDefault();
      this.cancel();
    };
    root.onkeydown = (e) => {
      e.stopPropagation();
      if (e.isComposing) return;
      if (e.target instanceof HTMLInputElement) {
        if (e.key === 'Enter') {
          e.preventDefault();
          root.querySelector('button')?.click();
        }
        return;
      }
      const key = e.key.toLowerCase();
      const index = '1234'.indexOf(key);
      if (index >= 0 && root.querySelector('.sermon-lines')) {
        if (!e.repeat)
          root.querySelectorAll<HTMLButtonElement>('.sermon-lines button')[index]?.click();
        e.preventDefault();
      } else if (key.startsWith('arrow') || key === 'e' || key === 'enter' || key === ' ') {
        e.preventDefault();
        if (!e.repeat)
          this.navigate(
            key === 'arrowup' || key === 'arrowleft'
              ? 'up'
              : key.startsWith('arrow')
                ? 'down'
                : 'confirm',
          );
      }
    };
    root.onkeyup = (e) => e.stopPropagation();
    (document.fullscreenElement ?? document.body).append(root);
  }
  navigate(command: ControllerNavCommand) {
    const buttons = Array.from(
      this.root.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
    );
    const i = buttons.findIndex((b) => b === document.activeElement);
    if (command === 'cancel') this.cancel();
    else if (command === 'confirm' || command === 'primary') buttons[Math.max(i, 0)]?.click();
    else if (['up', 'left', 'down', 'right'].includes(command))
      buttons[
        (i + buttons.length + (command === 'up' || command === 'left' ? -1 : 1)) % buttons.length
      ]?.focus();
  }
  destroy() {
    clearInterval(this.timer);
    this.root.close();
    this.root.remove();
  }
  private choose(action: string) {
    if (!this.root.open) return;
    this.destroy();
    this.submit(action);
  }
  private page(label: string, title: string) {
    const root = this.root;
    root.replaceChildren();
    add(root, 'small', label);
    add(root, 'h2', title);
    if (!root.open) root.showModal();
    root.scrollTop = 0;
    return root;
  }
  private button(
    parent: HTMLElement,
    label: string,
    hint: string,
    click: () => void,
    disabled = false,
  ) {
    const b = add(parent, 'button');
    b.disabled = disabled;
    add(b, 'strong', label);
    if (hint) add(b, 'span', hint);
    b.onclick = click;
    return b;
  }
  private focus() {
    this.root.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }
  pedestal(view: View) {
    this.cancel = () => this.choose('leave');
    const h = view.home;
    const root = this.page(
      h ? marks[symbols.indexOf(h.symbol)] + '  /  Headquarters' : '✦  /  Abandoned church',
      h?.name ?? copy('pedestal'),
    );
    if (h) {
      add(root, 'p', copy('status', { count: h.members.length, pop: h.popularity.toFixed(2) }));
      this.button(
        root,
        copy('preach'),
        !h.members.length
          ? copy('find', { room: h.destination })
          : view.canPreach
            ? 'Finish 10 sentences. Stay on theme to grow your following. One sermon per day.'
            : copy('tomorrow'),
        () => this.choose('preach'),
        !view.canPreach,
      );
    }
    if (view.canFound) this.button(root, copy('found'), copy('foundHint'), () => this.name(view));
    this.button(
      root,
      copy('pray'),
      view.canPray ? copy('prayer') : copy('tomorrow'),
      () => this.choose('pray'),
      !view.canPray,
    );
    if (view.canLoot) this.button(root, copy('loot'), copy('lootHint'), () => this.choose('loot'));
    this.button(root, copy('leave'), '', this.cancel);
    this.focus();
  }
  private name(view: View, previous = '') {
    this.cancel = () => this.pedestal(view);
    const root = this.page('01 / 02   ·   Founding', 'Name your cult');
    const label = add(root, 'label', copy('name'));
    const input = add(label, 'input');
    input.maxLength = 28;
    input.value = previous;
    input.autocomplete = 'off';
    input.placeholder = 'Slitherin';
    const feedback = add(root, 'p', '');
    feedback.setAttribute('role', 'status');
    const count = () => {
      feedback.textContent = input.value.length + ' / 28';
    };
    input.oninput = count;
    count();
    this.button(root, copy('symbol'), 'Enter ↵', () => {
      const value = founding('found:sun:' + input.value);
      if (!value) {
        feedback.textContent = copy('invalid');
        input.focus();
        return;
      }
      this.cancel = () => this.name(view, value.name);
      this.page('02 / 02   ·   ' + copy('symbol'), value.name);
      add(root, 'p', copy('confirm', { name: value.name }));
      const grid = add(root, 'div', '', 'banners');
      symbols.forEach((id, i) =>
        this.button(grid, marks[i] + ' ' + copy(id), '', () =>
          this.choose('found:' + id + ':' + value.name),
        ),
      );
      this.button(root, 'Back', '', this.cancel);
      this.focus();
    });
    this.button(root, 'Back', '', this.cancel);
    input.focus();
  }
  result(message: string) {
    const root = this.page('✦  /  10 of 10', 'Sermon complete');
    add(root, 'p', message);
    this.button(root, 'Return to church', '', this.cancel);
    this.focus();
  }
  sermon(s: Sermon, name: string) {
    const { opening, choices } = statement(s);
    const root = this.page(
      (name || copy('pedestal')) + '   /   Line ' + (s.turn + 1) + ' of 10',
      'Finish the sentence',
    );
    const clock = add(root, 'time');
    const stats = add(root, 'div', '', 'stats');
    add(stats, 'b', s.attendance + ' listening');
    add(stats, 'b', 'Vibe ' + (s.vibe > 0 ? '+' : '') + s.vibe);
    add(stats, 'b', 'Streak ' + s.chain);
    const pews = add(root, 'div', '', 'pews');
    pews.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < Math.min(14, s.attendance); i++) {
      const person = add(pews, 'i');
      person.style.setProperty('--robe', ['#a882d1', '#48ae99', '#db8a63', '#628ecd'][i % 4]);
      person.style.setProperty('--skin', ['#fcce9f', '#d09b77', '#996049'][i % 3]);
      person.dataset.mood = s.vibe < 0 ? 'sad' : s.vibe >= 25 ? 'happy' : 'calm';
    }
    const meter = add(root, 'div', '', 'vibe');
    add(meter, 'i').style.left = (s.vibe + 100) / 2 + '%';
    add(
      root,
      'p',
      copy(s.reaction) +
        '  ·  ' +
        (s.theme === undefined
          ? 'Choose a theme, then stay consistent.'
          : 'Theme — ' + themes[s.theme]),
      'reaction',
    );
    const preview = add(add(root, 'blockquote', opening), 'span');
    const lines = add(root, 'div', '', 'sermon-lines');
    choices.forEach((c, i) => {
      const hint =
        c.id === 3
          ? s.vibe >= 35 && s.chain >= 3
            ? 'Ready'
            : 'Needs 35 vibe & 3 streak'
          : themes[c.id];
      const b = this.button(lines, c.text, hint, () => this.choose('say:' + s.turn + ':' + c.id));
      b.dataset.key = String(i + 1);
      b.onfocus = b.onpointerenter = () => {
        preview.textContent = (c.id === 3 ? '  —  ' : ' ') + c.text;
      };
    });
    const end = this.button(root, copy('pause'), copy('forfeit'), this.cancel);
    end.className = 'quit';
    const deadline = Date.now() + seconds(s) * 1000;
    const update = () => {
      const left = Math.ceil((deadline - Date.now()) / 1000);
      clock.textContent = left + 's';
      clock.classList.toggle('urgent', left <= 3);
      if (left <= 0) this.choose('say:' + s.turn + ':4');
    };
    this.timer = setInterval(update, 100);
    update();
    root.focus();
  }
}
