// A feature type is a recipe. expand() gets your fields as numbers and returns built-in features;
// Forge builds them, so a package never makes geometry itself.
forge.featureType.register('spacer', {
  expand(v) {
    const [x, y, z] = v.pos;
    return [
      { type: 'cylinder', name: 'tube', d: v.bore + 2 * v.wall, h: v.height, anchor: 'bottom', pos: [x, y, z] },
      // 1 mm longer at each end, so the cut goes clean through
      { type: 'cylinder', name: 'bore', op: 'cut', d: v.bore, h: v.height + 2, anchor: 'bottom', pos: [x, y, z - 1] },
    ];
  },
});

// A check reads the design it is given and returns one row for the scorecard.
const MIN_WALL = 1.2; // three lines of a 0.4 mm nozzle
forge.checks.register('spacer-wall', async ({ project }) => {
  const spacers = project.features.filter((f) => f.type === 'com.example.spacer/spacer' && !f.suppressed);
  const thin = spacers.filter((f) => Number(f.wall) < MIN_WALL).map((f) => f.name);
  return {
    pass: thin.length === 0,
    validity: 'estimate',
    detail: thin.length ? `${thin.join(', ')}: wall under ${MIN_WALL} mm` : `${spacers.length} checked`,
  };
});
