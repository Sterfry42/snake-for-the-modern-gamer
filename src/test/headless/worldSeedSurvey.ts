import { availableParallelism } from 'node:os';
import { parentPort, Worker, workerData } from 'node:worker_threads';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createRng } from '../../core/rng.js';
import { createWorldGenerationIdentity } from '../../world/generation/worldGenerationIdentity.js';
import { RoomGenerator } from '../../world/roomGenerator.js';
import type { RoomSnapshot } from '../../world/types.js';

type SurveyRoom = Pick<
  RoomSnapshot,
  'id' | 'layout' | 'biomeId' | 'backgroundColor' | 'wallColor' | 'wallOutlineColor' | 'vegetation'
>;

interface SurveyJob {
  prefix: string;
  seeds: number[];
  roomIds: readonly string[];
  replay: boolean;
}

interface SeedSurvey {
  index: number;
  rooms: SurveyRoom[];
  replay?: SurveyRoom[];
}

function generateSurvey(job: SurveyJob): SeedSurvey[] {
  return job.seeds.map((index) => {
    const seed = `${job.prefix}${index}`;
    const identity = createWorldGenerationIdentity(seed);
    const rng = createRng(seed);
    const initialState = rng.getState();
    const generateRooms = () => {
      const generator = new RoomGenerator(
        defaultGameConfig.grid,
        defaultGameConfig.world,
        rng,
        identity,
      );
      return job.roomIds.map((id) => {
        // Keep each coordinate's input identical to an independently seeded room.
        rng.setState(initialState);
        const { layout, biomeId, backgroundColor, wallColor, wallOutlineColor, vegetation } =
          generator.generate(id);
        return { id, layout, biomeId, backgroundColor, wallColor, wallOutlineColor, vegetation };
      });
    };
    const rooms = generateRooms();
    return { index, rooms, replay: job.replay ? generateRooms() : undefined };
  });
}

if (parentPort && workerData?.survey) {
  const job: SurveyJob = workerData.survey;
  parentPort.postMessage(generateSurvey(job));
}

/** Survey independent seeds in parallel while keeping the full room pipeline. */
export async function surveySeedRooms(
  prefix: string,
  count: number,
  roomIds: readonly string[],
  replay = false,
): Promise<SeedSurvey[]> {
  const batches: number[][] = Array.from(
    { length: Math.min(6, availableParallelism(), count) },
    () => [],
  );
  for (let index = 0; index < count; index += 1) batches[index % batches.length]!.push(index);
  const workers = batches.map((seeds) => {
    const survey: SurveyJob = { prefix, seeds, roomIds, replay };
    return new Worker(new URL('../../server/workerBootstrap.mjs', import.meta.url), {
      workerData: { entry: '../test/headless/worldSeedSurvey.ts', survey },
    });
  });
  try {
    const reports = await Promise.all(
      workers.map(
        (worker) =>
          new Promise<SeedSurvey[]>((resolve, reject) => {
            worker.once('message', resolve);
            worker.once('error', reject);
            worker.once('exit', (code) =>
              reject(new Error(`World seed survey exited before reporting (${code}).`)),
            );
          }),
      ),
    );
    return reports.flat().sort((a, b) => a.index - b.index);
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}
