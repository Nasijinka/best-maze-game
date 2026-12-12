// The six gardens of Emberwick. Each is harder for a stated reason: bigger
// hedges, then a locked gate, then sentries, then both at once in the dark.
export const LEVELS = [
  {
    name: 'First Hedge', cols: 13, rows: 9, gates: 0, sentries: 0,
    embers: 6, oil: 0, braid: 0.10, lantern: 3.6,
    intro: 'Follow the green beacon to the gate arch. Gather embers on the way.',
  },
  {
    name: 'Brass Gate Garden', cols: 15, rows: 11, gates: 1, sentries: 0,
    embers: 8, oil: 1, braid: 0.08, lantern: 3.4,
    intro: 'A brass gate bars the way out. Its key hides in a dead end.',
  },
  {
    name: 'Sentry Walk', cols: 17, rows: 11, gates: 1, sentries: 1,
    embers: 9, oil: 1, braid: 0.14, lantern: 3.4,
    intro: 'A rose sentry patrols a side path. Caught? Back to your last gate, +10s.',
  },
  {
    name: 'Twin Locks', cols: 19, rows: 13, gates: 2, sentries: 1,
    embers: 11, oil: 1, braid: 0.10, lantern: 3.2,
    intro: 'Two gates, two keys. Chalk your wrong turns with SPACE.',
  },
  {
    name: 'The Dark Conservatory', cols: 21, rows: 13, gates: 2, sentries: 2,
    embers: 13, oil: 2, braid: 0.16, lantern: 2.9,
    intro: 'Your lantern burns low here. Lantern oil widens its light.',
  },
  {
    name: 'Heart of the Garden', cols: 23, rows: 15, gates: 2, sentries: 3,
    embers: 16, oil: 2, braid: 0.18, lantern: 3.1,
    intro: 'The last garden. Relight every brazier and walk out free.',
  },
];

export const levelSeed = (runSeed, index) => (runSeed * 7919 + index * 104729 + 13) >>> 0;
