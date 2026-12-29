/** Transparent, native-grid pixel artwork. Six-by-six motifs inset in an eight-pixel grid. */
const COLORS: Record<string, string> = {
  o: '#352c29',
  w: '#a77c4e',
  W: '#d5b37c',
  d: '#745235',
  s: '#777c77',
  S: '#bcc5bd',
  h: '#ece8d9',
  b: '#537b93',
  B: '#91c6ce',
  g: '#4b8246',
  G: '#8dbd64',
  r: '#b54d42',
  R: '#ed7950',
  y: '#edbd54',
  Y: '#fff0a2',
  p: '#9f72c7',
  P: '#d0a6ed',
  k: '#25282a',
  f: '#f8a0c2',
  F: '#f8d5e0',
};

export const STRUCTURE_PROP_PATTERNS = {
  tent: '..WW../.WWww./.WWWw./WWWdww/WWddww/oooooo',
  goblinTent: '..GG../.GGgg./.GGGg./GGGdgg/GGddgg/oooooo',
  tenguTent: '..rR../.rrRR./.rrrR./rrrdRR/rrddRR/oooooo',
  campfire: '...y../..yY../.RyYy./.RYYR./sRRRss/owwwwo',
  lantern: '..oo../.owwo./.oYYo./.oYyo./.owwo./..oo..',
  firewood: '.owwo./owwwWo/.owwo./owwwWo/.oooo./......',
  bedroll: '....../oSSSSo/oSssSo/oSssSo/oSSSSo/.oooo.',
  crate: 'oooooo/oWWwWo/owWWwo/owwWWo/oWwwWo/oooooo',
  barrel: '.oooo./oWWwwo/osssso/owwWwo/osssso/.oooo.',
  bucket: '.ssss./soooos/sBBBBs/.sBBs./.sBBs./.ssss.',
  tackle: '..oo../.oWWo./ogGGgo/oggggo/ogSSgo/oooooo',
  pelt: 'w....w/WWwwWW/.WWWw./.WWww./WwwwwW/w....w',
  table: 'oooooo/oWWWWo/oWWhWo/oWWWWo/oooooo/.o..o.',
  chair: '.oooo./.owwo./.oooo./.oWWo./.oWWo./.oooo.',
  register: '.kkkk./.kGGo./oSSSSo/oSssSo/oSSSSo/oooooo',
  counter: 'oooooo/WWWWWW/WWWWWW/dddddd/wwwwww/oooooo',
  toilet: '.ssss./.shhs./.ssss./shhhhs/shBBhs/.shhs.',
  sink: 'ssssss/sSBSss/sBBBBs/sBBBBs/sSSSSs/ssssss',
  stove: 'ssssss/skskSs/skskSs/sSsssS/skskSs/ssssss',
  fridge: '.ssss./.shhs./.shBs./.ssss./.shBs./.ssss.',
  trash: '.ssss./ssssss/.skks./.skks./.skks./.ssss.',
  signMc: 'rrrrrr/ry..yr/ryyyyr/ry.yyr/ry..yr/rrrrrr',
  menuBoard: 'oooooo/ohhhho/ohhwho/ohhhho/ohhwho/oooooo',
  signDiner: 'bbbbbb/bYhhYb/bhhhYb/bYhhYb/bYhhYb/bbbbbb',
  bookshelf: 'oooooo/orbgWo/oooooo/opWbro/oooooo/owwwwo',
  candle: '...Y../..yy../..hh../..hh../.ohho./.oooo.',
  scarecrow: '..ww../.wYYw./..WW../gGGGGg/..dd../..dd..',
  workbench: 'oooooo/oSSWWo/owwwwo/oooooo/.o..o./.o..o.',
  signCanes: 'rrrrrr/rhhhhr/rhrrrr/rhrrrr/rhhhhr/rrrrrr',
  lavender: '.P..P./pP.pP./.g..g./.g.gg./GgGggG/.dddd.',
  cheese: 'oooooo/oyYyYo/oyyyyo/oWWWWo/oyYyYo/oooooo',
  cherryTree: '..ff../.fFFf./fFFFFf/.fFFf./..dd../..dd..',
  bamboo: '..gG../.gGg../..gG../.gGg../..gG../.gGg..',
  torii: 'rrrrrr/RRRRRR/.r..r./rrrrrr/.r..r./.r..r.',
  offering: 'oooooo/oWWWWo/oddddo/owwwwo/owwwwo/oooooo',
  rope: '....../WWWWWW/dWdWdW/.h..h./.h..h./......',
  shoreStone: '....../.ssss./sSSSss/sSSsss/.ssss./......',
  koi: '....../..h.../RhhRy./.hRhR./..h.../......',
  ramen: '....../yYyYy./hRhhhh/rhhhhr/.rrrr./..rr..',
  toolbox: '..oo../.oSSo./orrrro/oRrRro/orSSro/oooooo',
  tire: '.kkkk./kssssk/ks..sk/ks..sk/kssssk/.kkkk.',
  digPit: 'dddddd/dooood/dooood/dooood/dddddd/......',
  fossil: '.hh.../.h..../..hhh./.h..h./.hh.../......',
  book: 'oooooo/orWwro/orWwro/opWwpo/oooooo/......',
  potion: '.o..o./.W..W./ogoopo/gGopPo/ggoppo/oooooo',
  crystal: '..P.../.PPp../PPppp./.Ppp../..p.../.oooo.',
  map: 'oooooo/oWhhWo/oWbGWo/oGbWWo/oWWWWo/oooooo',
  meat: 'oooooo/orrRro/oRhhro/orrRro/oSSSSo/oooooo',
  fireworks: '.r..y./.R..Y./.r..y./.W..W./owwwwo/oooooo',
  antlers: 'w....w/ww..ww/.w..w./..WW../..hh../..oo..',
  flag: '.orrrr/.ohrhr/.orrrr/.o..../.o..../ooo...',
  plaque: 'oooooo/oSSSSo/oSssSo/oSssSo/oooooo/..ss..',
  cone: '..R.../..R.../.RhR../.RRR../RRRRR./oooooo',
  hay: 'oooooo/oyYyYo/oYyYyo/oyYyYo/oYyYyo/oooooo',
  net: 'oooooo/oWhWho/ohWhWo/oWhWho/ohWhWo/oooooo',
  bench: '....../oooooo/oWWWWo/oooooo/.o..o./......',
  documents: 'oooooo/oWhhWo/oWhhWo/oWhsWo/oWWWWo/oooooo',
  chest: 'oooooo/oWWWWo/owwWwo/owyywo/owwwwo/oooooo',
  scoreboard: 'kkkkkk/kYkYkk/kYkYkk/kkkkkk/.s..s./.s..s.',
  window: 'oooooo/oBBBBo/oBBoBo/oBBBBo/oBBBBo/oooooo',
  lowFence: '....../.w..w./WWWWWW/wwwwww/.w..w./......',
  billboard: 'oooooo/ohhYho/ohbrho/ohhhho/oooooo/.s..s.',
  tapasTable: 'oooooo/oWWWWo/ohrhWo/oWyhWo/oooooo/.o..o.',
  tapasPlate: '....../.hhhh./hrryhh/hyyghh/.hhhh./......',
  hotSpring: '..h.../.h..h./..h.../BBBBBB/bBBbBB/BBBBBB',
  coolWater: '.ssss./sBBBBs/sBhBBs/sBBBBs/.ssss./......',
  brazier: '..Y.../.RyY../.RRRy./ssssss/.sSSs./..ss..',
  altar: '..pp../.pPPp./.pppp./SSSSSS/.ssss./ssssss',
  trainEntrance: 'rrrrrr/oooooo/hBooBh/hBooBh/hBooBh/ssssss',
  coasterEntrance: 'RrrrrR/RyyyyR/oooooo/kyyyyk/kyyyyk/ssssss',
  ticketBooth: 'rrrrrr/WWWWWW/oBBBBo/oBBBBo/WWWWWW/oooooo',
  railSign: 'bbbbbb/bhhYhb/bhhhYb/bhhYhb/..ss../..ss..',
  marketStall: 'rhrhrh/rhrhrh/oooooo/w.WW.w/w.ww.w/oooooo',
  headstone: '..ss../.sSSs./.sShs./.sSSs./ssssss/......',
  rubble: '....../.s..s./.SSss./ssSS.s/.s.ss./......',
  brokenBeam: 'W....w/.W..w./..Ww../..wW../.w..W./w.....',
  brokenPillar: '..SS../.sSs../..ss../..Ss../.ssss./.SSSS.',
  pew: '....../WWWWWW/wddddd/WWWWWW/.d..d./.o..o.',
  sun: 'WWWWWW/rYrrYr/rYYYYr/rYYYYr/rYrrYr/r.rr.r',
  eye: 'WWWWWW/pppppp/pYkkYp/pYkkYp/pppppp/p.pp.p',
  coil: 'WWWWWW/gYYYYg/gYggYg/gYYgYg/gggYYg/g.gg.g',
  moon: 'WWWWWW/bbYYbb/bYYbbb/bYYbbb/bbYYYb/b.bb.b',
  flame: 'WWWWWW/rrrYrr/rYrYYr/rYYYYr/rrYYrr/r.rr.r',
  star: 'WWWWWW/ppYYpp/YYYYYY/ppYYpp/pYppYp/p.pp.p',
  brokenPew: '....../.oo.oo/.WW.Ww/.w.oww/.o..o./......',
  ivy: '.g..../gGg.../.ggG../..gGg./...gg./...g..',
  crackedFloor: '....s./...s../..ss../.s..s./s....s/......',
  brokenGate: 'w...w./Ww.w../.wWw../..wW../.w..W./w....w',
  stainedGlass: '..oo../.obpo./obrBpo/obpRbo/obpBbo/oooooo',
  rune: '..P.../.P.P../P..pP./.P.P../..P.../......',
  poolLadder: '.S..S./.SSSS./.S..S./.SSSS./.S..S./.SSSS.',
} as const;

export type StructurePropVariant = keyof typeof STRUCTURE_PROP_PATTERNS;
export const STRUCTURE_PROP_VARIANTS = Object.keys(
  STRUCTURE_PROP_PATTERNS,
) as StructurePropVariant[];

export function isStructurePropVariant(variant: string): variant is StructurePropVariant {
  return Object.prototype.hasOwnProperty.call(STRUCTURE_PROP_PATTERNS, variant);
}

export function drawStructureProp(
  context: CanvasRenderingContext2D,
  variant: StructurePropVariant,
  size: number,
): void {
  const unit = Math.max(1, Math.floor(size / 8));
  const offset = Math.floor((size - unit * 6) / 2);
  context.imageSmoothingEnabled = false;
  STRUCTURE_PROP_PATTERNS[variant].split('/').forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      const color = COLORS[pixel];
      if (!color) return;
      context.fillStyle = color;
      context.fillRect(offset + x * unit, offset + y * unit, unit, unit);
    });
  });
}
