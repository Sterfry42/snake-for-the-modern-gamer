import { Band } from './band.js';
import { arrows, chart, duration, screening, section, songs, type Song } from './songs.js';
import { PerformanceRun, type DanceFrame } from './performance.js';

const colors = ['#ff77c9', '#56e6ef', '#e6fa75', '#ba9aff'];
const keys = [
  'ArrowLeft',
  'ArrowDown',
  'ArrowUp',
  'ArrowRight',
  'Space',
  'KeyA',
  'KeyS',
  'KeyW',
  'KeyD',
];
const clock = (t: number) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const storageKey = (s: Song) => 'snake.disco.v1.' + s.id;
function best(s: Song) {
  try {
    return Math.max(0, Number(localStorage.getItem(storageKey(s))) || 0);
  } catch {
    return 0;
  }
}
const css = `
:host{all:initial;position:fixed;inset:0;display:grid;place-items:center;z-index:2147483640;color:#fdf8ff;font:600 15px/1.35 system-ui;background:#07051dcc;touch-action:none;user-select:none}
:host(.playing){background:transparent;display:block}
*{box-sizing:border-box}button{font:inherit;border:1px solid #62497c;color:inherit;background:#1f1638;border-radius:9px;cursor:pointer;padding:8px 12px}
button:hover,button:focus-visible,button.selected,button:active{background:#402359;border-color:#ff88d9;outline:none}
main{width:min(580px,96vw);max-height:94dvh;overflow:auto;background:linear-gradient(135deg,#261042,#0d102c 70%);border:1px solid #9565c2;box-shadow:0 20px 85px #0009;border-radius:20px;padding:clamp(12px,3vh,26px);touch-action:pan-y}
header,footer,.song{display:flex;align-items:center;justify-content:space-between;gap:8px}
h1{font-size:clamp(23px,4vw,33px);letter-spacing:-1px;margin:4px 0 14px}
small{display:block;color:#bdb4dc;font-size:12px;font-weight:500}
label{color:#7bf6ed;letter-spacing:3px;font-size:11px}b{color:#ffce64}p{color:#e0d7f8;font-size:14px}
.song{text-align:left;width:100%;margin:6px 0;font-size:15px}.song>span:last-child{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
footer{margin-top:14px}#close{font-size:13px}:host(.playing) #close{position:absolute;right:8px;top:8px;background:#160c2de6}
canvas{position:absolute;left:1%;top:3%;width:min(25vw,32vh,250px);height:auto;max-height:82vh}
nav{position:absolute;bottom:max(5px,env(safe-area-inset-bottom));display:flex;gap:5px;width:100%;justify-content:center}
nav button{font-size:clamp(19px,4vh,30px);width:min(16vw,72px);height:clamp(42px,10vh,69px);background:#130e2be8;touch-action:none}
@media(pointer:fine){nav{display:none}}
@media(max-aspect-ratio:1/1){canvas{width:38vw;top:1%;max-height:40vh}}
`;
export class Booth {
  private host = document.createElement('div');
  private root = this.host.attachShadow({ mode: 'open' });
  private board = document.createElement('canvas');
  private ui = this.board.getContext('2d')!;
  private band?: Band;
  private run?: PerformanceRun;
  private selected = 0;
  private closeButton = document.createElement('button');
  private pad = new Set<number>();
  private pointers = new Map<number, number>();
  private finished = false;
  private stopped = false;
  private listener = new AbortController();
  video?: HTMLVideoElement;
  frame?: DanceFrame;
  constructor(
    private ctx: AudioContext,
    private output: AudioNode,
    private reward: (score: number, film: boolean) => void,
    private leave: () => void,
  ) {
    const style = document.createElement('style');
    style.textContent = css;
    this.root.append(style);
    this.board.width = 440;
    this.board.height = 900;
    this.ui.scale(2, 2);
    this.closeButton.id = 'close';
    this.closeButton.textContent = 'Esc · Leave';
    this.closeButton.onclick = () => this.back();
    (document.fullscreenElement ?? document.body).append(this.host);
    const options = { capture: true, signal: this.listener.signal };
    window.addEventListener('keydown', this.key, options);
    window.addEventListener('keyup', this.key, options);
    window.addEventListener(
      'blur',
      () => {
        if (this.run) this.menu('Playback stopped. Pick a track to restart.');
      },
      options,
    );
    this.menu();
    this.poll(true);
  }
  private get song() {
    return songs[this.selected];
  }
  private get now() {
    return this.video?.currentTime ?? this.band?.now ?? 0;
  }
  private stop() {
    this.run = undefined;
    this.frame = undefined;
    this.band?.stop();
    this.band = undefined;
    if (this.video) {
      const v = this.video;
      this.video = undefined;
      v.onerror = null;
      v.pause();
      v.removeAttribute('src');
      v.load();
    }
    this.pointers.clear();
  }
  destroy() {
    this.stopped = true;
    this.stop();
    this.listener.abort();
    this.host.remove();
  }
  private back() {
    if (this.run || this.finished) this.menu();
    else {
      this.destroy();
      this.leave();
    }
  }
  private reset() {
    this.root.querySelectorAll('main,canvas,nav').forEach((el) => el.remove());
    this.host.className = '';
    this.closeButton.textContent = 'Esc · Leave';
  }
  private panel(title: string) {
    this.reset();
    const main = document.createElement('main');
    main.innerHTML = '<header><label>SATURDAY NIGHT SLITHER</label></header><h1></h1>';
    main.querySelector('header')!.append(this.closeButton);
    main.querySelector('h1')!.textContent = title;
    this.root.append(main);
    return main;
  }
  private menu(message = '') {
    this.stop();
    this.finished = false;
    const main = this.panel('Pick a track');
    for (const [i, s] of songs.entries()) {
      const button = document.createElement('button');
      button.className = 'song' + (this.selected === i ? ' selected' : '');
      button.innerHTML =
        '<span>' +
        s.title +
        '<small>' +
        s.artist +
        '</small></span><span><b>' +
        '★'.repeat(s.difficulty) +
        '</b> · ' +
        clock(duration(s)) +
        '<small>' +
        (s.bpm ? s.bpm + ' BPM · ' : '') +
        'Best ' +
        best(s) +
        '</small></span>';
      button.onclick = () => {
        this.selected = i;
        this.start();
      };
      main.append(button);
    }
    const help = document.createElement('p');
    help.textContent =
      message ||
      '↑ ↓ to select · Enter to play. Match arrows with WASD or direction keys. Hold long tails. Tap Space with a step for style. Gold ★ requires Space. Rest between flourishes for bigger bonuses.';
    main.append(help);
  }
  private start() {
    this.stop();
    this.reset();
    this.finished = false;
    const s = this.song;
    const run = (this.run = new PerformanceRun(chart(s)));
    this.host.className = 'playing';
    this.closeButton.textContent = 'Esc · Stop';
    this.root.append(this.board, this.closeButton);
    const nav = document.createElement('nav');
    [...arrows, '★'].forEach((a, lane) => {
      const b = document.createElement('button');
      b.style.color = colors[lane] ?? '#ffcd61';
      b.textContent = a;
      b.onpointerdown = (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        this.pointers.set(e.pointerId, lane);
        run.press(lane, this.now);
      };
      b.onlostpointercapture = (e) => {
        if (this.pointers.delete(e.pointerId)) run.release(lane, this.now);
      };
      nav.append(b);
    });
    this.root.append(nav);
    const fail = () => {
      if (this.run === run)
        this.menu('Playback unavailable. Check your connection or pick another track.');
    };
    if (s.id === 'willie') {
      const video = (this.video = document.createElement('video'));
      video.playsInline = true;
      video.crossOrigin = 'anonymous';
      video.onerror = fail;
      video.src = screening;
      void video.play().catch(fail);
    } else {
      void this.ctx.resume().catch(fail);
      this.band = new Band(this.ctx, this.output, s);
    }
  }
  private result(run: PerformanceRun) {
    const song = this.song,
      old = best(song);
    this.stop();
    this.finished = true;
    const high = run.score > old;
    let saved = true;
    try {
      if (high) localStorage.setItem(storageKey(song), String(run.score));
    } catch {
      saved = false;
    }
    const reward = Math.floor(20 * run.accuracy + Math.min(5, run.style / 200));
    this.reward(reward, song.id === 'willie');
    const main = this.panel(song.title);
    this.closeButton.textContent = 'Esc · Tracks';
    main.insertAdjacentHTML(
      'beforeend',
      '<label>' +
        (high ? 'NEW RECORD' : 'RESULT') +
        '</label><h1>' +
        run.grade +
        '　' +
        run.score.toLocaleString() +
        '</h1><p>Accuracy ' +
        (run.accuracy * 100).toFixed(1) +
        '% · Best combo ' +
        run.bestCombo +
        ' · Misses ' +
        run.misses +
        '</p><p>Style +' +
        run.style +
        ' · Run score +' +
        reward +
        '</p><small>' +
        (saved ? 'Personal best ' + Math.max(old, run.score) : 'Storage unavailable') +
        '</small><footer><button>Play again</button><button>Tracks</button></footer>',
    );
    const buttons = main.querySelectorAll('footer button');
    buttons[0].addEventListener('click', () => this.start());
    buttons[1].addEventListener('click', () => this.menu());
  }
  private input(lane: number, down: boolean) {
    if (this.run) {
      if (down) this.run.press(lane, this.now);
      else this.run.release(lane, this.now);
      return;
    }
    if (!down) return;
    if (lane === 4) {
      this.start();
      return;
    }
    if (this.finished) return;
    this.selected =
      (this.selected + (lane === 1 || lane === 3 ? 1 : -1) + songs.length) % songs.length;
    const options = this.root.querySelectorAll('.song');
    options.forEach((b, i) => b.classList.toggle('selected', i === this.selected));
    options[this.selected]?.scrollIntoView({ block: 'nearest' });
  }
  private key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.repeat) return;
    const down = e.type === 'keydown';
    if (e.code === 'Escape' && down) this.back();
    else if (e.code === 'Enter' && !this.run && down) this.start();
    else if (keys.includes(e.code)) this.input(keys.indexOf(e.code) % 5, down);
  };
  private poll(initial = false) {
    const controller = navigator.getGamepads?.().find((p) => p?.connected);
    const pressed = new Set<number>();
    for (const [lane, button] of [14, 13, 12, 15, 0, 1].entries()) {
      if (controller?.buttons[button]?.pressed) pressed.add(lane);
      if (initial || pressed.has(lane) === this.pad.has(lane)) continue;
      if (lane === 5) {
        if (pressed.has(lane)) this.back();
      } else this.input(lane, pressed.has(lane));
    }
    this.pad = pressed;
  }
  update() {
    if (this.stopped) return;
    this.poll();
    const r = this.run;
    if (!r) return;
    this.band?.tick();
    const t = this.now,
      s = this.song;
    r.advance(t);
    if (this.video ? this.video.ended : t >= duration(s)) {
      this.result(r);
      return;
    }
    this.frame = {
      now: t,
      move: r.move,
      attention: s.id === 'anthem',
      beat: (t * (s.bpm || 100)) / 60,
      energy: s.bpm ? section(s, Math.max(0, Math.floor((t * s.bpm) / 240))) / 3 : 1,
    };
    this.draw(r, t, s);
  }
  private draw(r: PerformanceRun, t: number, s: Song) {
    const g = this.ui;
    g.clearRect(0, 0, 220, 450);
    g.fillStyle = '#0e0924ee';
    g.beginPath();
    g.roundRect(0, 0, 220, 449, 14);
    g.fill();
    const text = (value: string, x: number, y: number, size: number, color = '#fdf8ff') => {
      g.fillStyle = color;
      g.font = 'bold ' + size + 'px system-ui';
      g.textAlign = 'center';
      g.fillText(value, x, y, 209);
    };
    text(s.title, 110, 22, 14, '#79f4e7');
    text(String(r.score).padStart(6, '0'), 110, 57, 30);
    text('COMBO  ×' + r.combo + '     STYLE  +' + r.style, 110, 79, 13, '#ffc869');
    g.save();
    g.beginPath();
    g.rect(0, 88, 220, 298);
    g.clip();
    for (let j = 0; j < 4; j++) {
      g.fillStyle = '#ffffff0b';
      g.fillRect(12 + 50 * j, 88, 46, 293);
      text(arrows[j], 35 + 50 * j, 362, 32, '#ffffff65');
    }
    g.fillStyle = '#fffb';
    g.fillRect(8, 368, 204, 2);
    for (let i = Math.max(0, r.cursor - 2); i < r.notes.length; i++) {
      const n = r.notes[i];
      if (n.at - t > 1.85) break;
      if (i < r.cursor && n !== r.holding && n !== r.waiting) continue;
      const x = 35 + n.lane * 50,
        y = 351 - Math.max(0, n.at - t) * 155,
        col = n.star ? '#ffcf59' : colors[n.lane];
      if (n.hold) {
        const end = 351 - (n.at + n.hold - t) * 155;
        g.fillStyle = col;
        g.fillRect(x - 5, end, 10, y - end);
      }
      g.fillStyle = col;
      g.beginPath();
      g.roundRect(x - 20, y - 17, 40, 34, 9);
      g.fill();
      text(arrows[n.lane], x, y + 9, 28, '#100c29');
      if (n.star) text('★', x + 14, y - 10, 17, '#fff');
    }
    g.restore();
    const loading = this.video && this.video.readyState < 3;
    text(
      loading ? 'Loading…' : t - r.feedbackAt < 0.55 ? r.feedback : t < 1.5 ? 'Get ready' : '',
      110,
      408,
      21,
      '#fff3ab',
    );
    text(clock(Math.max(0, t)) + ' / ' + clock(duration(s)), 110, 431, 13);
    g.fillStyle = '#70fadc';
    g.fillRect(9, 438, (202 * Math.max(0, t)) / duration(s), 4);
  }
}
