// maps.js — the three crossings of the drowned causeway, as terrain strings.
// Heroes enter from the west (left), the drowned gather in the east (right).
// Low tiles (~ shallows, b sunken boards) flood to deep water as the tide rises.

export const MAPS = [
  {
    name: 'I. The Broken Causeway',
    brief: 'Relight the crossing. Defeat every drowned thing on the stones.',
    grid: [
      'ww..~~...#ww',
      'w....~~....w',
      '...r..~~..~.',
      '..*...##....',
      '.....~~..r..',
      '..^..~~.....',
      '....r..~~.#.',
      '.b....~~....',
      'ww.b..~~..ww',
    ],
    heroes: [[1, 2], [0, 4], [1, 6], [2, 4], [0, 7]],
    foes: [
      ['husk', 9, 2], ['husk', 10, 5], ['spitter', 11, 3],
      ['husk', 8, 6], ['wraith', 10, 1], ['spitter', 9, 7],
    ],
  },
  {
    name: 'II. The Sunken Chapel',
    brief: 'The chapel bell still rings under water. Silence its congregation.',
    grid: [
      'w...#....#..',
      '..r.....r...',
      '....~~......',
      '.^..~~..##..',
      '..*..~~..*..',
      '....~~......',
      '..r....~~.r.',
      '....#..~~...',
      '.b....~~..bw',
    ],
    heroes: [[1, 1], [0, 4], [1, 7], [2, 4], [0, 8]],
    foes: [
      ['husk', 8, 1], ['brute', 9, 4], ['spitter', 11, 2],
      ['wraith', 7, 6], ['husk', 10, 7], ['spitter', 11, 6], ['husk', 9, 8],
    ],
  },
  {
    name: 'III. The Bell Tower Steps',
    brief: 'The Mother of the Bell waits at the top of the steps. End the tolling.',
    grid: [
      'ww..^....^^w',
      'w....r...^.w',
      '...~~....#..',
      '..*~~..r....',
      '....~~..##..',
      '.b..~~......',
      '....~~..r.^.',
      '..r...~~....',
      'ww.b..~~..ww',
    ],
    heroes: [[1, 2], [0, 4], [1, 6], [2, 4], [0, 7]],
    foes: [
      ['bell', 10, 4], ['brute', 9, 2], ['wraith', 8, 6],
      ['spitter', 11, 1], ['spitter', 11, 7], ['husk', 8, 3], ['husk', 8, 5],
    ],
  },
];
