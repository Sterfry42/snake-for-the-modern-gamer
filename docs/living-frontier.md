# Living Frontier — playtest notes

- Settlements seed traveling guards or civilian parties. Nearby eligible wilderness rooms can host a bandit outpost with a sentry and a traveling party.
- Parties share room destinations, gather before departing, and rest at temporary campfires in wilderness rooms at dusk/night. Campfires are actor-owned props, not permanent terrain.
- Human and goblin patrol encounters may exchange warnings or fight; ordinary civilians are not drafted into faction combat.
- Ambient settlement raids use biome danger and game time rather than the player's wanted level. When a frontier bandit party is already present, the raid reuses its actors; standalone encounters remain a fallback.
- Killed humanoids retain a persistent corpse with loot. Eating suppresses/removes remains. Nearby allies may bury a body after a delay; the player can also loot, eat, or bury remains.
- Yellow threat rings denote contact danger; red denotes active pursuit. Bandits use a shared NPC silhouette with masked faces and varying shrouds.

## Suggested playtest

1. Visit multiple towns, villages, and goblin camps, then explore nearby wilderness. Watch parties travel through rooms, rest at night, and depart at dawn.
2. Encounter opposing patrols and watch for warnings or skirmishes. Verify civilians do not join merely because of faction.
3. Find an outlaw camp and approach a bandit while it is awake; check the shroud and threat indicator.
4. Kill a humanoid without eating it. Interact with the body, loot it, revisit the room, and test burial and save/reload. Verify an eaten NPC leaves no corpse.
5. Observe a settlement raid at low wanted level and compare dangerous animals that chase against those that only cause contact damage.

Timing, encounter frequency, party routing, and multiplayer behavior require runtime validation.

## Depth pass

- Human and goblin military groups travel in wedges, civilian parties in columns, and bandits in a loose stagger. Followers use reserved walkable slots around the local leader, catch up when separated, and return to the normal room-exit path when the leader leaves. This is local formation steering, not rigid synchronized animation.
- Camps reserve distinct resting tiles, retain a shared fire position and rotate armed sentry duty by world day.
- Resident, hostile and corpse rendering now share a stable actor appearance descriptor and sprite recipes, with threat rings as overlays rather than identity changes. Corpse poses retain shrouds, hats and goblin ears; loot is indicated with a small pouch. Graves retain the name and palette accent.
- Test crowded exits, obstacles, leader death, daybreak, and save/reload; compare a resident immediately before and after hostility in both camera modes.
