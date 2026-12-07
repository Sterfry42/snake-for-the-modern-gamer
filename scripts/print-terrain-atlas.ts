import { defaultGameConfig } from '../src/config/gameConfig.js';
import { createRng } from '../src/core/rng.js';
import { RoomGenerator } from '../src/world/roomGenerator.js';
import { createWorldGenerationIdentity } from '../src/world/generation/worldGenerationIdentity.js';
import type { RoomSnapshot } from '../src/world/types.js';
import { auditTerrainAtlas, type TerrainRoomDiagnostics } from '../src/world/generation/terrainDiagnostics.js';

const args = process.argv.slice(2);
const positional = args.filter((arg) => !arg.startsWith('--'));
const seed = positional[0] ?? 'terrain-atlas';
const left = Number(positional[1] ?? -10);
const top = Number(positional[2] ?? -10);
const width = Number(positional[3] ?? 20);
const height = Number(positional[4] ?? 20);
const z = Number(positional[5] ?? 0);
if (![left, top, width, height, z].every(Number.isInteger) || width < 1 || height < 1 ||
    width > 40 || height > 40) {
  throw new Error('Usage: print-terrain-atlas <seed> [left top width height z] [--no-formations] [--no-random] [--ascii]');
}
const version = Number(args.find((arg) => arg.startsWith('--terrain-version='))?.split('=')[1] ?? 2);
if (![0, 1, 2].includes(version)) throw new Error('Terrain version must be 0, 1, or 2');
const identity = createWorldGenerationIdentity(seed, version);
const config = {
  ...defaultGameConfig.world,
  terrainFormationsEnabled: !args.includes('--no-formations'),
  obstacles: args.includes('--no-random') ? {
    ...defaultGameConfig.world.obstacles,
    count: { min: 0, max: 0 },
  } : defaultGameConfig.world.obstacles,
};
const grid = defaultGameConfig.grid;
const generator = new RoomGenerator(grid, config, createRng(seed), identity);
const rooms: RoomSnapshot[][] = [];
const traces = new Map<string, TerrainRoomDiagnostics>();
const started = performance.now();
const formations = new Map<string, NonNullable<RoomSnapshot['terrainFormation']>>();
let solid = 0;
let formedRooms = 0;
for (let y = 0; y < height; y += 1) {
  const row: RoomSnapshot[] = [];
  for (let x = 0; x < width; x += 1) {
    const { room, diagnostics } = generator.generateWithDiagnostics(`${left + x},${top + y},${z}`);
    traces.set(room.id, diagnostics);
    row.push(room);
    if (room.terrainFormation) {
      formations.set(room.terrainFormation.id, room.terrainFormation);
      formedRooms += 1;
    }
    solid += room.layout.reduce((count, line) => count + [...line].filter((tile) => tile === '#').length, 0);
  }
  rooms.push(row);
}
const elapsedMs = performance.now() - started;
const audit = auditTerrainAtlas(rooms, grid, traces);
const { damagedPlanCells, enclosedCells, seamIssues, routes, ...metrics } = audit;
console.error(JSON.stringify({
  seed, terrainVersion: version, left, top, width, height, z, elapsedMs,
  formedRooms, totalRooms: width * height,
  solidFraction: solid / (width * height * grid.cols * grid.rows),
  formations: [...formations.values()],
  audit: { ...metrics, seamIssues: seamIssues.slice(0, 100),
    routes: routes.map(({ path, ...route }) => ({ ...route, pathCells: path.length })) },
}, null, 2));

if (args.includes('--ascii')) {
  for (const row of rooms) {
    for (let y = 0; y < grid.rows; y += 1) {
      console.log(row.map((room) => room.layout[y]).join('|'));
    }
    console.log('-'.repeat(width * (grid.cols + 1) - 1));
  }
} else {
  // Geometry-only atlas: same collision color across all rooms, with subtle
  // room seams. Each horizontal run is one SVG rect, not one node per tile.
  const w = width * grid.cols;
  const h = height * grid.rows;
  const lines = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}" shape-rendering="crispEdges">`,
    `<rect width="${w}" height="${h}" fill="#42644f"/>`,
  ];
  const color = (tile: string) => tile === '#' ? '#19372a' : tile === '~' ? '#438fa9' :
    tile === 'E' ? '#9b967e' : tile === 'x' ? '#ad8556' : tile === '.' ? '' : '#758b71';
  rooms.forEach((row, ry) => row.forEach((room, rx) => {
    room.layout.forEach((line, y) => {
      let start = 0;
      while (start < line.length) {
        const fill = color(line[start]!);
        let end = start + 1;
        while (end < line.length && color(line[end]!) === fill) end += 1;
        if (fill) lines.push(`<rect x="${rx * grid.cols + start}" y="${ry * grid.rows + y}" width="${end - start}" height="1" fill="${fill}"/>`);
        start = end;
      }
    });
  }));
  for (let x = 1; x < width; x += 1) lines.push(`<path d="M${x * grid.cols} 0V${h}" stroke="#d4e0cb" stroke-opacity=".35" stroke-width=".4"/>`);
  for (let y = 1; y < height; y += 1) lines.push(`<path d="M0 ${y * grid.rows}H${w}" stroke="#d4e0cb" stroke-opacity=".35" stroke-width=".4"/>`);
  if (args.includes('--formation-bounds')) {
    for (const formation of formations.values()) {
      const b = formation.bounds;
      if (formation.roomIds) {
        const members = new Set(formation.roomIds);
        for (const id of members) {
          const [rx = 0, ry = 0, rz = 0] = id.split(',').map(Number);
          const x = (rx - left) * grid.cols;
          const y = (ry - top) * grid.rows;
          const edges = [
            [-1, 0, `M${x} ${y}v${grid.rows}`],
            [1, 0, `M${x + grid.cols} ${y}v${grid.rows}`],
            [0, -1, `M${x} ${y}h${grid.cols}`],
            [0, 1, `M${x} ${y + grid.rows}h${grid.cols}`],
          ] as const;
          for (const [dx, dy, path] of edges) {
            if (!members.has(`${rx + dx},${ry + dy},${rz}`)) lines.push(`<path d="${path}" stroke="#e9ca82" stroke-width=".8" fill="none" stroke-dasharray="2 2"/>`);
          }
        }
        continue;
      }
      lines.push(`<rect x="${(b.left - left) * grid.cols}" y="${(b.top - top) * grid.rows}" width="${b.width * grid.cols}" height="${b.height * grid.rows}" stroke="#e9ca82" stroke-width=".8" fill="none" stroke-dasharray="2 2"/>`);
    }
  }
  if (args.includes('--protected') || args.includes('--classic') || args.includes('--rockiness')) {
    rooms.forEach((row, ry) => row.forEach((room, rx) => {
      const trace = traces.get(room.id);
      if (!trace) return;
      if (args.includes('--rockiness') && trace.geography) {
        lines.push(`<rect x="${rx * grid.cols}" y="${ry * grid.rows}" width="${grid.cols}" height="${grid.rows}" fill="#e0b66b" opacity="${trace.geography.rockiness / 220}"/>`);
      }
      const cells = args.includes('--protected') ? trace.protectedOpen : [];
      const classic = args.includes('--classic') ? trace.classicObstacleCells : [];
      for (const [keys, color] of [[cells, '#8bd8b2'], [classic, '#e4c675']] as const) {
        for (const key of keys) {
          const [x = 0, y = 0] = key.split(',').map(Number);
          lines.push(`<rect x="${rx * grid.cols + x}" y="${ry * grid.rows + y}" width="1" height="1" fill="${color}" opacity=".65"/>`);
        }
      }
    }));
  }
  if (args.includes('--audit')) {
    for (const cell of [...damagedPlanCells, ...enclosedCells]) {
      lines.push(`<rect x="${cell.x}" y="${cell.y}" width="1" height="1" fill="#e4776d" opacity=".8"/>`);
    }
    for (const issue of seamIssues.filter((entry) => !entry.special || entry.sameFormation)) {
      lines.push(`<circle cx="${issue.x}" cy="${issue.y}" r="1.4" fill="#ff726c"/>`);
    }
  }
  if (args.includes('--routes')) {
    for (const route of routes) {
      if (!route.path.length) continue;
      lines.push(`<polyline points="${route.path.map((p) => `${p.x + .5},${p.y + .5}`).join(' ')}" stroke="#f3d78f" stroke-width="1" fill="none"/>`);
    }
  }
  lines.push('</svg>');
  console.log(lines.join('\n'));
}
