import type { RelationshipSpecies } from './relationshipTypes.js';

// A cut controls the body and wardrobe, independently of ears, wings, hair and props.
type Look = readonly [
  species: RelationshipSpecies,
  cut: number,
  fringe: number,
  palette: string,
  detail: string,
  aside: string,
];
export const heartscale = {
  forge: [
    'human',
    0,
    0,
    'd78559 873d36 8c2924 ffbd52 682332',
    'smith',
    'The shirt caught fire once. The next eight times were a choice.',
  ],
  tusk: [
    'goblin',
    1,
    1,
    '9db857 456438 232440 ffcc45 183a43',
    'spikes',
    'These ears pick up everything. Especially compliments.',
  ],
  valor: [
    'angel',
    2,
    2,
    'f6bd9c ba7064 c9d7f6 59defd 51418b',
    'chain',
    'One feather means I like you. Three is legally binding.',
  ],
  wildfire: [
    'human',
    3,
    3,
    'ffbd91 b55250 cb352a ffaf32 76163e',
    'witch',
    'Careful with the brim. It’s where I keep my good spells.',
  ],
  velvet: [
    'goblin',
    4,
    4,
    'abd773 487754 b51e60 63f8c0 431f53',
    'bun',
    'I can hear your heart from here. It’s doing a little gallop.',
  ],
  anthem: [
    'angel',
    5,
    5,
    'b56846 733544 ffce79 6ccfff 313379',
    'gems',
    'That glow is entirely involuntary.',
  ],
  fjord: [
    'human',
    1,
    6,
    'eab589 a05b49 ffda8b 88ecff 283869',
    'horns',
    'The horns are detachable. The shoulders are a doorframe problem.',
  ],
  corsair: [
    'human',
    2,
    7,
    'a9593e 632a32 291a33 f43c60 194057',
    'pirate',
    'We could split the treasure. I’ll take the map, you take my hand.',
  ],
  thorn: [
    'human',
    1,
    8,
    'ecc29d b36758 652739 76efb4 213f32',
    'hood',
    'The hood was for mystery. You’ve seen right through it.',
  ],
  orchard: [
    'human',
    0,
    5,
    '985337 54253a 411f28 ffe181 81533b',
    'straw',
    'I’ve got a whole orchard and I still picked you.',
  ],
  count: [
    'human',
    2,
    6,
    'f1c4bb 9f566b 241631 e31f60 511934',
    'cape',
    'Dinner at midnight? The garlic bread is negotiable.',
  ],
  cider: [
    'human',
    3,
    5,
    'c57251 853644 502034 65ffdf 3c594b',
    'rose',
    'Your usual? Or are we finally sharing dessert?',
  ],
  huntress: [
    'human',
    4,
    6,
    '864832 512137 dcefff 61efdf 235353',
    'horns',
    'I wrestled a bear for this seat. Please sit down.',
  ],
  silk: [
    'human',
    5,
    7,
    'df9167 8c4641 1e243e 43ffcf 205161',
    'coins',
    'For you, the first compliment is on the house.',
  ],
  nightshade: [
    'human',
    4,
    8,
    'f3b599 b05265 393361 ff5283 411750',
    'hood',
    'I always leave a way out. Tonight I might stay.',
  ],
  comet: [
    'human',
    3,
    6,
    'efd1c4 af7884 8599f1 82faff 253d83',
    'moon',
    'I looked up our stars. One of them winked.',
  ],
  ironjaw: [
    'goblin',
    0,
    7,
    '73ba84 2e615f 273050 ff8549 423266',
    'circlet',
    'I bench pressed the throne. They made me king by accident.',
  ],
  sly: [
    'goblin',
    2,
    8,
    'b7c958 58713c 922b54 ffb934 5e303f',
    'pirate',
    'I stole this line from a bard. Forgot it when you smiled.',
  ],
  mint: [
    'goblin',
    1,
    0,
    '74be9a 296259 d5f2ca ffde64 245450',
    'glasses',
    'I balanced the books. There’s room for two dinners.',
  ],
  nettle: [
    'goblin',
    3,
    8,
    '94c953 416340 412041 ff6779 632649',
    'crown',
    'You may address me by my first name. Quietly.',
  ],
  tonic: [
    'goblin',
    5,
    6,
    '83c791 365957 9e392d 7bff98 254060',
    'glasses',
    'That’s a blush. I checked twice for side effects.',
  ],
  rhythm: [
    'goblin',
    4,
    7,
    'c7c453 737036 542233 ff735e 771d42',
    'coins',
    'I lead on the first verse. After that, surprise me.',
  ],
  eclipse: [
    'angel',
    1,
    7,
    '8c5042 532538 edcebd ff6389 3e2241',
    'fallen',
    'They took my harp. I kept the good songs.',
  ],
  dawn: [
    'angel',
    4,
    8,
    'f5b598 ad5a5b b54c3b 83eaff 55397a',
    'crown',
    'The sword stays outside. The victory dance stays between us.',
  ],
  mercy: [
    'goblin-angel',
    2,
    6,
    '8ec76d 44734f ffdf98 7dffeb 204562',
    'circlet',
    'I put in a good word for you. Several, actually.',
  ],
  mischief: [
    'goblin-angel',
    4,
    5,
    '96cb73 436b49 fa739e ffe663 6f265e',
    'rose',
    'My halo’s crooked because I was listening through the ceiling.',
  ],
  exile: [
    'goblin-angel',
    1,
    8,
    '75b794 375758 493159 e45589 372649',
    'fallen',
    'They said I’d fall for somebody. They were very specific.',
  ],
  digger: [
    'moleman',
    0,
    0,
    'ba7751 733c34 492137 ffac39 553534',
    'lamp',
    'I dug a tunnel to the restaurant. The tie was a safety requirement.',
  ],
  gala: [
    'moleman',
    5,
    7,
    'db9778 88453f 972a54 92ebee 642553',
    'rose',
    'The tie is vintage. The dirt on it is quite fresh.',
  ],
  mogul: [
    'moleman',
    2,
    5,
    '9b6447 573341 423047 ffe394 32364f',
    'top',
    'I own three mountains. I still get butterflies on the elevator.',
  ],
} as const satisfies Record<string, Look>;

export type HeartscaleName = keyof typeof heartscale;
export type Expression = 'neutral' | 'happy' | 'flustered' | 'angry' | 'sad';
export function renderHeartscale(name: HeartscaleName, mood: Expression, blink = false): string {
  const [species, i, fringe, palette, detail] = heartscale[name];
  const [skin, shade, hair, gem, bg] = palette.split(' ').map((x) => '#' + x);
  const p = name,
    ink = '#241326',
    gold = '#ffcf73',
    cream = '#fff3d9',
    gob = species.includes('goblin'),
    wing = species.includes('angel'),
    mole = species === 'moleman',
    man = i < 3,
    love = mood === 'happy',
    shy = mood === 'flustered',
    mad = mood === 'angry',
    sad = mood === 'sad';
  let s =
    '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="600" viewBox="0 0 500 600" role="img" aria-label="' +
    name +
    ' ' +
    mood +
    '"><defs>';
  for (const [id, a, b] of [
    ['night', bg, '#100f26'],
    ['locks', hair, i === 5 ? '#a34b38' : i === 2 ? '#6768ab' : ink],
    ['eye', ink, gem],
    ['silk', i === 5 ? cream : i === 3 ? '#d92548' : '#50325e', i === 5 ? '#bc81a1' : ink],
    ['brass', cream, '#d4822f'],
  ])
    s +=
      '<linearGradient id="' +
      p +
      id +
      '" x2="0" y2="1"><stop stop-color="' +
      a +
      '"/><stop offset="1" stop-color="' +
      b +
      '"/></linearGradient>';
  s += '</defs>';
  s += '<g stroke-linecap="round" stroke-linejoin="round">';
  const append = (markup: string): void => {
    s += markup;
  };
  const grad = (x: string) => 'url(#' + p + x + ')',
    P = (d: string, f = 'none', w = 3, l = ink) =>
      append('<path d="' + d + '" fill="' + f + '" stroke="' + l + '" stroke-width="' + w + '"/>'),
    E = (x: number, y: number, a: number, b: number, f: string, w = 0, l = ink) =>
      append(
        '<ellipse cx="' +
          x +
          '" cy="' +
          y +
          '" rx="' +
          a +
          '" ry="' +
          b +
          '" fill="' +
          f +
          '" stroke="' +
          l +
          '" stroke-width="' +
          w +
          '"/>',
      ),
    G = (t = '', cls = '', opacity = 1) =>
      append('<g transform="' + t + '" class="' + cls + '" opacity="' + opacity + '">'),
    end = () => append('</g>'),
    pair = (fn: (side: number) => void) => {
      for (const n of [1, -1]) {
        G(n === 1 ? '' : 'translate(500 0) scale(-1 1)');
        fn(n);
        end();
      }
    },
    star = (x: number, y: number, r: number, color = cream) => {
      G('translate(' + x + ' ' + y + ') scale(' + r / 20 + ')');
      P('M0 -28Q2 -2 18 0Q2 2 0 28Q-2 2 -18 0Q-2 -2 0 -28Z', color, 0);
      end();
    },
    jewel = (x: number, y: number, r: number) => {
      G('translate(' + x + ' ' + y + ') scale(' + r / 20 + ')');
      P('M0 -23L15 -3L0 23L-15 -3Z', gem, 4, gold);
      P('M0 -18L0 16L-10 -3Z', cream, 0);
      end();
    };
  P('M0 0H500V600H0Z', grad('night'), 0);
  G('', '', 0.23);
  E(250, 257, 222, 222, gem);
  end();
  for (const r of [216, 229]) E(250, 257, r, r, 'none', 1.5, gold);
  for (let k = 0; k < 40; k++) star((k * 137) % 500, (k * 71) % 577, 2 + (k % 6), gold);
  if (wing)
    pair(() => {
      for (let j = 0; j < 6; j++) {
        G('rotate(' + -j * 11 + ' 171 365)');
        P(
          'M178 413Q-12 333 5 67Q74 200 203 233L200 401',
          detail === 'fallen' ? grad('night') : j % 2 ? cream : '#ecdffb',
          2,
          '#967198',
        );
        P('M34 161Q79 277 162 301', 'none', 3, '#e4b3bc');
        end();
      }
    });
  if (i >= 2) {
    G('', 'swing');
    P(
      'M159 115C88 210 171 280 41 346Q81 352 110 325Q54 450 4 436Q82 517 219 411L382 504Q485 433 473 350Q367 394 344 144Z',
      grad('locks'),
      5,
    );
    pair(() => P('M162 164Q138 344 56 404Q115 400 168 306', 'none', 4, hair));
    end();
  }
  G('', 'breath');
  if (man) {
    G('translate(250 0) scale(' + [1.03, 1, 0.93][i] + ' 1) translate(-250 0)');
    P(
      'M207 192L199 248L129 272Q39 251 40 365Q10 413 21 476L-15 600H108L126 460L143 423L170 553H333L358 421L381 470L403 600H513L478 471Q488 411 461 370Q466 258 370 269L300 241L291 190Z',
      skin,
      5,
    );
    P('M204 211L297 212L300 248L249 281L198 248Z', shade, 0);
    pair(() => {
      P('M127 273Q52 265 48 353Q76 297 134 287L206 256L188 286L237 309L215 277L212 241Z', shade, 0);
      P(
        'M41 362Q53 391 86 386L115 369Q76 430 46 445Q96 440 118 406L101 463L62 575L108 600L126 455L148 417L122 315Q95 363 41 362',
        shade,
        0,
      );
      P('M41 363Q69 399 110 366M24 472Q58 482 91 450M130 379L116 450', 'none', 3, ink);
      P('M44 423Q46 391 69 388M61 323Q67 289 105 286', 'none', 7, '#ffe0a6');
      P('M116 322Q154 282 242 316L249 379Q225 405 150 394L114 353Z', shade, 0);
      P('M121 320Q175 285 239 315Q248 347 240 369Q187 400 135 369L123 348', skin, 0);
      P('M126 313Q181 286 234 310M130 363Q170 404 239 378L246 368', 'none', 3, ink);
      P('M137 326Q152 309 184 312', 'none', 5, '#ffdfae');
      E(151, 362, 9, 5, shade);
      E(151, 361, 4, 2, ink);
      P('M141 385L179 407L165 409L197 440L161 428L194 471L164 463L192 526L166 544Z', shade, 0);
      for (let j = 0; j < 3; j++) {
        G('translate(' + j * 3 + ' ' + j * 42 + ')');
        P('M240 392Q198 386 192 415L199 433Q221 437 242 422L243 395', shade, 0);
        P('M239 396Q200 391 196 413L204 424L239 416Z', skin, 0);
        P('M242 397L242 418Q226 430 208 428', 'none', 2, shade);
        end();
      }
      P('M122 275L173 265L207 247M147 292L212 298L233 309', 'none', 3, shade);
      P('M5 514L111 539L107 578L-3 555Z', ink);
      P('M6 522L106 546M2 545L100 567', 'none', 5, gold);
    });
    P('M250 326L250 366M245 514Q250 522 255 513', 'none', 3, shade);
    P('M116 521Q263 562 369 510L390 602H102Z', grad('silk'), 5);
    P('M129 535Q230 577 375 524L377 560Q259 607 121 566Z', '#512639', 4);
    P('M219 544L282 544L290 582L216 584Z', ink, 6, gold);
    jewel(253, 564, 15);
    if (i === 0) {
      P('M81 287L124 268L190 535L153 528Z', '#562638', 5);
      P('M100 287L167 514', 'none', 2, gold);
      P('M91 317L134 305L145 343L103 356Z', ink, 6, gold);
      for (let j = 0; j < 14; j++)
        P('M' + (220 + ((j * 19) % 61)) + ' ' + (311 + ((j * 11) % 42)) + 'l4 7', 'none', 2, shade);
    }
    if (i === 1) {
      P('M334 275Q454 209 486 339L455 370L369 336Z', grad('silk'), 5, gold);
      P('M386 258L414 210L429 269L475 251L460 300Z', cream);
      jewel(408, 304, 23);
      P('M375 337L147 527L166 538L397 344Z', '#713931', 4);
      jewel(311, 403, 17);
    }
    if (i === 2) {
      P('M113 272Q251 420 388 265M152 267Q250 368 347 259', 'none', 5, gold);
      jewel(250, 345, 24);
    }
    end();
  } else {
    G('rotate(' + [0, 0, 0, -4, 5, -2][i] + ' 250 355)');
    P(
      'M216 204L208 255L155 275Q94 256 82 328L43 487Q26 545 79 553L159 512L160 472L97 491L143 380L184 462L170 531L117 607H409L331 517L312 452L359 370L388 479L329 511L345 544Q476 531 448 468L416 323Q412 257 350 274L292 250L285 197Z',
      skin,
      5,
    );
    P(
      'M210 225L286 207L291 247L254 273L210 253ZM148 310L117 432L145 391L181 460L175 504L210 475L298 456L322 497L318 441L381 345L346 330Z',
      shade,
      0,
    );
    pair(() => {
      P('M154 280L222 297L235 307M140 346L112 435', 'none', 3, shade);
      P('M94 331Q100 291 124 289', 'none', 6, '#ffe2ae');
      P('M79 361L135 380L111 450L47 499Z', grad('silk'), 4);
      P('M78 366L131 383M67 388L121 404', 'none', 4, gold);
      P('M165 308Q92 400 176 427L245 409L249 363Q233 311 192 309', skin, 0);
      P('M158 315Q90 393 175 426L221 417Q154 401 158 315Z', shade, 0);
      P('M216 321Q240 330 244 367', 'none', 3, shade);
      P('M161 337Q175 319 192 324', 'none', 5, '#ffe7b9');
    });
    if (i !== 4) {
      P('M145 389L248 419L354 385L312 468L344 535L250 572L157 535L185 467Z', grad('silk'), 4);
      for (let j = 0; j < 4; j++)
        P('M229 ' + (443 + j * 18) + 'l42 18m0 -18l-42 18', 'none', 3, gold);
    } else P('M244 493Q255 502 259 488', 'none', 3, shade);
    pair(() => {
      if (i === 3) P('M79 331Q121 307 178 375L127 411L91 393Z', grad('silk'), 4, gold);
      if (i === 4) P('M210 252L141 341L161 349L223 258Z', ink);
      if (i === 5) P('M188 268L135 358L178 372L203 276Z', cream, 3, gold);
      P(
        [
          '',
          '',
          '',
          'M135 342Q181 395 250 376L250 424Q129 451 135 342Z',
          'M169 315Q214 320 247 392L249 421Q129 450 131 369Z',
          'M150 302Q207 321 249 426Q129 444 126 365Z',
        ][i],
        grad('silk'),
        4,
      );
      P(
        [
          '',
          '',
          '',
          'M135 342Q182 395 250 376',
          'M169 315Q214 320 247 392',
          'M150 302Q207 321 249 426',
        ][i],
        'none',
        5,
        gold,
      );
      P('M144 380Q169 419 221 411', 'none', 3, gold);
      if (i !== 4) P('M168 415Q216 468 182 528', 'none', 4, gold);
    });
    P('M155 518Q248 572 340 513L409 629H96Z', grad('silk'), 4);
    P('M154 523Q249 578 346 516M159 539Q286 622 349 523', 'none', 4, gold);
    jewel(250, 411, 21);
    jewel(254, 553, 17);
    P('M208 241Q250 255 290 241L295 261Q250 284 205 259Z', ink, 3, gold);
    jewel(251, 268, 15);
    end();
  }
  if (mole) P('M215 257H285L264 299L295 453L250 497L211 453L237 299Z', '#de1538', 5);
  if (detail === 'cape') pair(() => P('M202 270L48 203L84 380L7 598H118Z', '#7a153c', 5, gold));
  G('rotate(' + (shy ? 9 : mad ? -4 : sad ? 6 : [-5, 5, -6, 6, -8, 4][i]) + ' 250 162)');
  E(250, 132, 111, 107, grad('locks'), 4);
  pair(() => {
    if (gob) {
      P('M182 151Q99 151 43 103Q82 197 170 191Z', skin, 4);
      P('M151 174L82 137Q96 168 151 179', shade, 0);
      E(107, 177, 9, 17, 'none', 5, gold);
    } else E(166, 167, 16, 25, skin, 4);
    G('translate(' + (gob ? 136 : 163) + ' 188)', 'drop');
    E(0, 0, 6, 7, gold, 2);
    if (i !== 0) jewel(0, 18, 9);
    end();
  });
  P(
    man
      ? 'M165 115L175 193L212 232L242 246L265 245L316 209L334 120Q244 4 165 115Z'
      : 'M167 119Q159 210 250 244Q333 211 333 111Q235 9 167 119Z',
    skin,
    4,
  );
  P(
    'M167 118L180 182L195 118L216 136L235 109L255 131L276 103L311 125L326 179L333 107L240 60Z',
    shade,
    0,
  );
  if (i === 0 && !mole)
    P(
      'M170 153L194 191L220 207L251 199L282 204L315 177L331 147L319 208L282 247L263 245L242 256L200 234L179 204Z',
      grad('locks'),
      3,
    );
  pair((n) => {
    G('translate(208 158)');
    G('', '', shy ? 0.78 : love ? 0.52 : 0.14);
    E(0, 24, 26, 9, '#f64966');
    end();
    if (shy || love) P('M-14 27l4 -7m5 7l4 -7m5 7l4 -7', 'none', 1.5, '#b0244e');
    G('scale(1 ' + (man ? 0.72 : 1) + ')');
    G('', 'lid');
    if (blink || (love && n === 1) || shy) P('M-28 4Q-3 -23 22 3Q-6 -10 -27 9L-36 -3Z', ink, 2);
    else {
      P('M-28 -10Q-6 -24 23 -2Q15 18 -8 16Q-22 14 -28 -10', cream, 2);
      E(0, 0, 14, 16, grad('eye'), 2);
      E(0, -3, 7, 10, ink);
      E(-6, -7, 4.5, 5, 'white');
      E(6, 6, 2, 3, 'white');
      P('M-37 -18L-28 -14Q-4 -26 24 -2Q-4 -16 -26 -6L-36 -9L-30 -10Z', ink, 2);
      if (sad) E(-17, 16, 5, 7, '#87e1ff', 2, 'white');
    }
    end();
    end();
    P(
      mad ? 'M-27 -28L21 -16' : shy || sad ? 'M-25 -20Q0 -20 20 -34' : 'M-25 -25Q-6 -37 18 -23',
      'none',
      man ? 7 : 4,
      ink,
    );
    end();
  });
  if (!mole) P('M250 166L243 185L252 188', 'none', 2.5, shade);
  G('translate(250 207)');
  if (mad || love) {
    P(mad ? 'M-20 4Q0 -14 20 5L16 8H-16Z' : 'M-24 -4Q0 2 23 -7Q8 27 -19 9Z', '#912343', 3);
    P('M-15 0L15 -1', 'none', 4, cream);
  } else if (shy) E(0, 1, 7, 5, '#943040', 2);
  else {
    if (!man) P('M-16 0Q0 -6 19 -5Q0 12 -16 0', '#b22f52', 0);
    P(sad ? 'M-15 3Q0 -7 15 3' : 'M-18 0Q-4 6 20 -6', 'none', 2.6, i === 0 ? cream : ink);
  }
  if (gob) P('M-20 2L-22 -10L-12 3ZM14 0L21 -12L20 1Z', cream, 1.5);
  end();
  const bangs = [
    'M167 169L129 101L158 109L133 62L195 66L220 18L249 46L323 26L304 56L373 64L334 161L312 102L268 122L281 87L190 113Z',
    'M163 168L122 76L174 96L146 25L216 57L253 8L281 61L350 27L329 76L393 62L334 167L305 95L246 124L262 85L179 118Z',
    'M147 240Q74 49 236 35Q387 -4 349 257L309 104L245 73L274 135L197 92Z',
    'M148 248Q73 63 226 61Q374 21 354 231L296 97Q267 150 172 137L222 100L167 130Z',
    'M124 209Q68 12 268 42Q412 29 342 232L290 87Q260 140 162 155L218 102L156 130Z',
    'M150 217Q57 43 251 46Q432 0 351 247L302 128L264 78Q239 128 175 124Z',
  ];
  bangs.push(
    'M139 259Q72 36 219 52L276 17L361 37L335 70L393 101L342 250L306 89L261 141L228 94L190 124Z',
    'M150 181Q75 60 194 52Q242 -15 306 49Q410 29 331 151L278 89L190 124L222 91Z',
    'M149 232L124 105Q190 -27 322 49L381 116L342 219L299 83Q243 167 159 162L241 93L182 108Z',
  );
  P(bangs[fringe], grad('locks'), 4);
  P('M166 95Q198 59 238 63L215 75L228 75L184 90L198 77Z', hair, 0);
  P('M310 74Q333 88 336 114', 'none', 4, gold);
  if (detail === 'witch') {
    P('M97 108L143 29L267 36L214 54L344 82Z', '#70203c');
    P('M36 129Q180 44 454 74Q211 79 36 129', ink, 5, gold);
    jewel(169, 82, 16);
  }
  if (detail === 'bun') {
    E(146, 77, 39, 43, grad('locks'), 4);
    E(147, 79, 31, 37, 'none', 3, gold);
    jewel(140, 102, 14);
  }
  if (wing) {
    E(245, 32, 108, 17, 'none', 10, gold);
    E(245, 32, 108, 17, 'none', 4, cream);
    star(173, 17, 13);
  }
  if (detail === 'gems') for (let j = 0; j < 5; j++) jewel(158 + j * 15, 111 - j * 9, 8);
  if (mole) {
    E(250, 188, 43, 20, '#472433', 3);
    E(234, 181, 11, 4, cream);
  }
  if (detail === 'glasses' || mole) {
    pair(() => E(208, 156, 34, 30, 'none', 4, gold));
    P('M242 154H258', 'none', 4, gold);
  }
  if (detail === 'pirate') {
    P('M146 74Q241 28 353 80L351 109Q249 69 147 105Z', '#c02242');
    P('M147 110L224 150M183 140L232 145Q222 190 189 171Z', ink, 5);
    jewel(313, 84, 15);
  }
  if (detail === 'horns') pair(() => P('M168 110Q74 99 94 13Q110 63 178 63Z', grad('brass'), 4));
  if (detail === 'rose') {
    for (let j = 0; j < 7; j++)
      E(145 + 20 * Math.cos(j), 114 + 19 * Math.sin(j), 15, 15, '#f43962', 2);
    jewel(145, 114, 12);
  }
  if (detail === 'coins')
    pair(() => {
      for (let j = 0; j < 5; j++) E(147 + j * 21, 86 + j * 7, 10, 12, grad('brass'), 2);
    });
  if (detail === 'crown' || detail === 'circlet') {
    P('M154 101L147 48L204 80L248 18L299 74L354 44L343 100Q250 72 154 101Z', grad('brass'));
    jewel(248, 71, 22);
  }
  if (detail === 'moon') {
    E(249, 78, 31, 34, gold);
    E(260, 68, 25, 28, grad('locks'));
    star(277, 74, 14);
  }
  if (detail === 'hood')
    P('M127 262Q28 54 249 5Q466 76 363 263L322 130L250 76L173 132Z', grad('night'), 5, gem);
  if (detail === 'straw' || detail === 'top') {
    P('M164 90L174 15L318 15L339 92Z', detail === 'top' ? ink : gold);
    E(250, 91, detail === 'top' ? 141 : 201, 18, detail === 'top' ? ink : gold, 4);
    P('M167 62H330', 'none', 14, '#bb2441');
  }
  if (detail === 'lamp') {
    P('M134 101Q250 38 364 101Q353 11 249 12Q147 8 134 101Z', grad('brass'));
    E(248, 67, 35, 35, cream, 8);
    star(248, 64, 23, gold);
  }
  end();
  end();
  for (let j = 0; j < 6; j++) {
    G('translate(' + (j % 2 ? 435 : 63) + ' ' + (70 + j * 71) + ')');
    if (love || shy) P('M0 13C-41 -12 -9 -24 0 -10C13 -29 36 -10 0 13', '#ff5685', 2, cream);
    else star(0, 0, (j % 3) * 6 + 6);
    end();
  }
  return s + '</g></svg>';
}
