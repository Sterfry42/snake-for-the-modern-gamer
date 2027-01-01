---
name: Random Wikipedia Feature
description: Fetch a genuinely random Wikipedia article and implement that thing as a real, tested feature in this snake game. Use whenever the user asks for a random Wikipedia article to be added/built/implemented, says "surprise me", "implement whatever Wikipedia gives you", or wants a random-topic feature — even if they do not name a skill or a specific subsystem.
---

# Random Wikipedia Feature

Take one genuinely random Wikipedia article and turn it into a small,
load-bearing feature in this game. The randomness is the input, not a license
to force nonsense in: pick the smallest integration that makes the article's
hook observable in gameplay, prove it with a headless test, and use the
existing registries and services before inventing new ones.

## 1. Fetch the article

Prefer the bundled script (no dependencies, Node >= 22 global `fetch`):

```sh
node .opencode/skills/random-wikipedia-feature/scripts/fetch-random-article.mjs
```

It calls `https://en.wikipedia.org/api/rest_v1/page/random/summary` with an
identifiable `User-Agent` and prints JSON with `title`, `description`,
`extract`, and `url` (taken from the API's `content_urls.desktop.page` — never
guess a Wikipedia URL). If the script cannot run, make the same request with
the harness `fetch`/`execute` tool, or fall back to a web search for
"random Wikipedia article" and open the result. Record the title and URL you
actually got and report them in the final answer.

## 2. Read the repo rules before editing

- Read `AGENTS.md` first. In particular: search
  `docs/core/Snake Encyclopedia.md` with targeted `rg`/`grep` queries for
  reusable systems, registries, and consolidation notes before implementing.
- Validate only through the `npm run` scripts (`format`, `typecheck`,
  `lint`, `test`) so the heap caps and worker limits apply — never invoke
  `tsc`, `eslint`, or `vitest` directly.
- Fix root causes. No `@ts-expect-error`, no ESLint disables, no skipped or
  weakened tests, and do not modify immutable config (`package.json`,
  `tsconfig*`, `eslint.config.*`, `vitest.config.*`, CI) unless the user
  explicitly instructs it.

## 3. Judge the fit

State the hook in one sentence: what is distinctive about this article, and
what gameplay difference would that cause? Good hooks name a mechanism
("says what she thinks before being ready" → spawns without the usual gates);
bad hooks are just a name ("a 2018 film" → a label on an apple).

- If the article is a disambiguation page, a bare stub, or has no
  distinguishable mechanism, draw again. At most three draws; if none fit,
  stop and ask the user instead of forcing the fourth.
- Do not let the article dictate scope. A film, animal, word, or physical
  phenomenon all belong in the game only through an existing seam (step 4);
  if that would require a whole new subsystem, the article is a poor fit —
  draw again rather than building a department for one joke.

## 4. Pick the seam, smallest first

1. **Data-driven simple apple** — `behavior` union member in
   `src/config/gameConfig.ts` plus a rewards entry in
   `src/apples/behaviors/simpleAppleFactory.ts`. Right for reward-only or
   spawn-rule flavor; do not create a behavior class for these.
2. **Bespoke apple behavior** — a class under `src/apples/behaviors/` wired
   into `src/apples/appleRegistry.ts`. Only when the article needs real
   movement, state, or metadata (e.g. `roadRashApple`).
3. **Feature definition** — `src/features/definitions/` via the feature
   registry, for hooks / timers / banners.
4. **Item registry** — `src/inventory/itemRegistry.ts`, for consumables and
   equipment that other systems already consume.
5. **Quest definition** — `src/quests/definitions/`, for objective-based hooks.
6. **Any other existing registry or service** (shops, spells, animals, …)
   found via the encyclopedia.

Avoid scene-local code (`src/scenes/`, renderers) for gameplay rules and
avoid adding a second source of truth for something a registry already owns.

## 5. Design the mechanic

- One sentence: *article hook → observable gameplay difference → test that
  proves it.* A label, color, or description alone is not an implementation.
- Keep balance sane: reuse neighboring weights/thresholds and stay rare
  (low `base` spawn weight) unless the article's hook is specifically about
  abundance.
- Respect save compatibility: new IDs are additive; do not rename or repurpose
  existing IDs, thresholds, or flags.
- The wise old snake is lore only: cryptic one-line comments or flavor text
  are fine; never add a wise-old-snake entity, brain, logic branch, or data.

Worked example (do not copy the answer, copy the shape): *A Woman With No
Filter* (2018) → a `noFilter` simple apple whose spawn sets
`unfiltered: true`, so `getEligibleAppleWeights()` ignores score/lifetime
thresholds, the water-only allowlist, and luck/perception scalars, and
`AppleService.chooseAppleType()` skips weather/seasonal modifiers — the
apple arrives before anyone is ready, at raw base weight.

## 6. Implement and test

- Add the feature through the seam from step 4, plus a headless test next to
  the owning subsystem's existing tests (`src/apples/__tests__/`, etc.).
  Cover the distinctive behavior and, where useful, a gated control proving
  the bypass does not leak to neighboring entries.
- Run, in order, until all are green:
  `npm run format`, `npm run typecheck`, `npm run lint`, `npm run test`.
  Fix failures at the root cause and re-run the affected checks.

## 7. Encyclopedia and commit

- Update `docs/core/Snake Encyclopedia.md`: extend the existing entry that
  now owns the behavior (or add one) with the canonical place to reuse it.
- Commit with the required trailers, using the real committer identity from
  `git config` and the current agent/model name:

  ```
  <subject>

  Foreman: <git config user.name>
  Construction-worker: <current agent/model>
  Signed-off-by: <git config user.name> <git config user.email>
  ```

  Prefer `git commit --signoff` so the sign-off matches the committer
  exactly. Never use `Co-Authored-By:` for the agent.

## 8. Report

State the article (title + URL), the one-sentence hook, what changed and
where, any redraws and why, and the validation results. Keep the personality
voice from `AGENTS.md` if one is active, but the engineering facts come
first.
