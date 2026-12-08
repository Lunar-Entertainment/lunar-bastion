// 4 Tactical Sectors: 2 Handcrafted Path Maps + 2 Dynamic Open-Grid Mazing Maps

export const MAPS = [
  {
    id: 'tranquillitatis',
    name: 'Mare Tranquillitatis',
    mode: 'path',
    modeLabel: 'Tactical Corridor',
    difficulty: 'Standard',
    startingCredits: 340,
    startingLives: 20,
    description:
      'Serpentine basalt canyon with 26 elevated turret pads overlooking tight hairpin chokepoints.',
    paths: [
      [
        { c: 0, r: 2 },
        { c: 5, r: 2 },
        { c: 5, r: 9 },
        { c: 10, r: 9 },
        { c: 10, r: 2 },
        { c: 15, r: 2 },
        { c: 15, r: 8 },
        { c: 19, r: 8 },
      ],
    ],
    pads: [
      { c: 2, r: 1 }, { c: 4, r: 1 }, { c: 6, r: 2 }, { c: 3, r: 3 },
      { c: 4, r: 4 }, { c: 6, r: 5 }, { c: 4, r: 7 }, { c: 6, r: 7 },
      { c: 4, r: 9 }, { c: 5, r: 10 }, { c: 8, r: 8 }, { c: 8, r: 10 },
      { c: 11, r: 9 }, { c: 9, r: 6 }, { c: 11, r: 6 }, { c: 9, r: 4 },
      { c: 11, r: 4 }, { c: 9, r: 2 }, { c: 12, r: 1 }, { c: 13, r: 3 },
      { c: 16, r: 2 }, { c: 14, r: 5 }, { c: 16, r: 5 }, { c: 14, r: 8 },
      { c: 16, r: 9 }, { c: 18, r: 7 },
    ],
    craters: [
      { c: 2, r: 8, radius: 36 },
      { c: 8, r: 4, radius: 24 },
      { c: 13, r: 10, radius: 30 },
      { c: 18, r: 3, radius: 34 },
    ],
  },

  {
    id: 'procellarum_grid',
    name: 'Procellarum Alloy Grid',
    mode: 'maze',
    modeLabel: 'Dynamic A* Mazing',
    difficulty: 'Tactical Maze',
    startingCredits: 430,
    startingLives: 20,
    description:
      'Open 20×12 lunar alloy deck. Construct custom turret walls to dynamically reroute invading columns.',
    spawns: [
      { c: 0, r: 5 },
      { c: 0, r: 6 },
    ],
    goal: { c: 19, r: 6 },
    obstacles: [
      { c: 5, r: 2 }, { c: 5, r: 3 },
      { c: 5, r: 8 }, { c: 5, r: 9 },
      { c: 10, r: 5 }, { c: 10, r: 6 },
      { c: 14, r: 2 }, { c: 14, r: 3 },
      { c: 14, r: 8 }, { c: 14, r: 9 },
    ],
    craters: [
      { c: 3, r: 1, radius: 22 },
      { c: 10, r: 10, radius: 26 },
      { c: 17, r: 2, radius: 24 },
    ],
  },

  {
    id: 'twin_craters',
    name: 'Twin Craters Bifurcation',
    mode: 'path',
    modeLabel: 'Dual-Lane Corridor',
    difficulty: 'Intermediate',
    startingCredits: 380,
    startingLives: 20,
    description:
      'Dual breach vectors converge at a central basalt pinch before splitting around twin impact craters.',
    paths: [
      [
        { c: 0, r: 2 },
        { c: 6, r: 2 },
        { c: 6, r: 5 },
        { c: 11, r: 5 },
        { c: 11, r: 2 },
        { c: 16, r: 2 },
        { c: 16, r: 6 },
        { c: 19, r: 6 },
      ],
      [
        { c: 0, r: 9 },
        { c: 6, r: 9 },
        { c: 6, r: 6 },
        { c: 11, r: 6 },
        { c: 11, r: 9 },
        { c: 16, r: 9 },
        { c: 16, r: 6 },
        { c: 19, r: 6 },
      ],
    ],
    pads: [
      { c: 2, r: 1 }, { c: 4, r: 3 }, { c: 7, r: 2 },
      { c: 2, r: 10 }, { c: 4, r: 8 }, { c: 7, r: 9 },
      { c: 4, r: 5 }, { c: 4, r: 6 },
      { c: 8, r: 4 }, { c: 10, r: 4 },
      { c: 8, r: 7 }, { c: 10, r: 7 },
      { c: 13, r: 1 }, { c: 12, r: 3 }, { c: 14, r: 3 },
      { c: 13, r: 5 }, { c: 13, r: 6 },
      { c: 12, r: 8 }, { c: 14, r: 8 }, { c: 13, r: 10 },
      { c: 17, r: 4 }, { c: 17, r: 8 }, { c: 18, r: 5 }, { c: 18, r: 7 },
    ],
    craters: [
      { c: 2, r: 5.5, radius: 34 },
      { c: 13.5, r: 3.5, radius: 22 },
      { c: 13.5, r: 7.5, radius: 22 },
    ],
  },

  {
    id: 'tycho_citadel',
    name: 'Tycho Dual-Vector Maze',
    mode: 'maze',
    modeLabel: 'Multi-Gate Mazing',
    difficulty: 'Veteran',
    startingCredits: 470,
    startingLives: 20,
    description:
      'Simultaneous North & West incursions across an open crater floor. Funnel both streams into one kill-zone.',
    spawns: [
      { c: 0, r: 6 },
      { c: 9, r: 0 },
    ],
    goal: { c: 18, r: 9 },
    obstacles: [
      { c: 4, r: 4 }, { c: 4, r: 8 },
      { c: 9, r: 4 }, { c: 9, r: 5 },
      { c: 13, r: 3 }, { c: 13, r: 7 }, { c: 13, r: 8 },
      { c: 16, r: 5 },
    ],
    craters: [
      { c: 2, r: 2, radius: 26 },
      { c: 16, r: 2, radius: 30 },
      { c: 6, r: 10, radius: 24 },
    ],
  },
];

export function getMapById(id) {
  return MAPS.find((m) => m.id === id) || MAPS[0];
}
