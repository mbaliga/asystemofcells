// Invented boards from Alloy Forge's own benchmark, with no case yet.
import { ALLOY } from './lib.mjs';
const { syntheticBoards } = await import(`${ALLOY}/forge/tools/benchmark/boards.mjs`);
export const bare = (i = 1, name = 'Sensor case') => {
  const P = syntheticBoards()[i - 1].build();
  P.name = name;
  return P;
};
