// Configures the first playable level, its traversable layout, and objectives.

window.LEVEL_ONE_CONFIG = {
  id: "broken-wind-tower",
  levelNumber: 1,
  name: "THE BROKEN WIND TOWER",
  objective:
    "Cross the broken ledges, stabilize the pressure lock, then reach the tower beacon.",
  puzzleId: "pressureLock",
  bounds: {
    left: 70,
    right: 1530,
    top: 80,
    bottom: 870,
  },
  spawn: { x: 500, y: 790 },
  anemometer: {
    x: 1330,
    y: 635,
    scale: 0.86,
  },
  tower: {
    centerRatio: 0.83125,
    halfWidthRatio: 0.0675,
    topRatio: 0.49,
    baseRatio: 0.965,
  },
  platforms: [
    { id: "western-ledge", label: "Starting ledge", x: 410, y: 790, width: 250, height: 30 },
    { id: "broken-span", label: "Broken span", x: 700, y: 745, width: 190, height: 28 },
    { id: "pressure-deck", label: "Pressure lock deck", x: 930, y: 790, width: 230, height: 30 },
    { id: "tower-approach", label: "Tower approach", x: 1235, y: 826, width: 300, height: 32 },
  ],
  hazards: [
    { id: "west-lava-gap", label: "West lava channel", x: 660, y: 810, width: 70, height: 95 },
    { id: "central-lava-gap", label: "Central lava channel", x: 890, y: 805, width: 40, height: 100 },
    { id: "tower-lava-gap", label: "Tower lava channel", x: 1160, y: 845, width: 75, height: 60 },
    { id: "lower-lava-bed", label: "Lower lava bed", x: 70, y: 870, width: 1460, height: 30 },
  ],
  checkpoints: [
    {
      id: "western-lookout",
      name: "Western Lookout",
      x: 464,
      y: 735,
      width: 48,
      height: 55,
      spawn: { x: 500, y: 790 },
    },
    {
      id: "broken-span",
      name: "Broken Span",
      x: 758,
      y: 690,
      width: 48,
      height: 55,
      spawn: { x: 780, y: 745 },
    },
    {
      id: "tower-approach",
      name: "Tower Approach",
      x: 1285,
      y: 771,
      width: 48,
      height: 55,
      spawn: { x: 1310, y: 826 },
    },
  ],
  goal: {
    label: "Tower beacon",
    x: 1450,
    y: 750,
    width: 60,
    height: 76,
    requiresPuzzle: true,
  },
};
