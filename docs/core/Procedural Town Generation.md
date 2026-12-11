# Procedural Town Generation

A town is a cohesive settlement first, a collection of room projections second. New worlds use terrain generation version 3; explicit older versions preserve their layout. The modular catalogue supports square, cross, wide/tall rectangles, and rare eight-room rectangles. No L, T, or linear layouts are chosen for new worlds. Regional placement prefers the seeded size and falls back to compact where geography requires it.

The town plan reserves central geographical features before building placement. Required town hall, general store, tavern/inn shell, two private homes and hidden guild access take priority; existing specialized shops are independently weighted by town size, with absent shopkeeper roles removed. Public outdoor lots include stalls, gardens, graveyards and a civic holding area. A beggar uses the normal resident actor infrastructure. Building and layer identifiers are preserved for migrated templates.

The current implementation deliberately uses existing interior templates and tile semantics, including the shared decoration catalogue and chasm mask. It is not a full arrest, inn service, or faction redesign. Garage integration, complete housing allocation, richer district planning, garden harvesting, shop-aware quest/phone/map consumers, a courtyard footprint, browser Town Atlas controls and cross-version regression inspection remain follow-up work. Existing headless town atlas can render new room snapshots. Validate against actual play before merging.

Run the repository-required formatter, typecheck, lint and full Vitest suite, plus the modular town planning test. Verify both old and new world identities, all gate and layer interactions, NPC schedules, and cross-room geography.
