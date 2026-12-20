// 所有娃娃的總名單：學校的動物、芝麻街的角色。

import { ANIMALS, SCHOOL_ANIMALS, buildAnimal } from './animals.js';
import { SESAME_CHARACTERS, SESAME_IDS, decorateRarity, RARITY_LABEL } from './sesame.js';

export const DOLLS = {};
for (const [id, a] of Object.entries(ANIMALS)) DOLLS[id] = { ...a, rarity: 'common' };
for (const [id, c] of Object.entries(SESAME_CHARACTERS)) DOLLS[id] = c;

export { SCHOOL_ANIMALS, SESAME_IDS, RARITY_LABEL };

export function buildDoll(id) {
  if (ANIMALS[id]) return buildAnimal(id);
  const c = SESAME_CHARACTERS[id];
  const g = c.build();
  decorateRarity(g, c.rarity);
  g.userData.dollId = id;
  g.userData.name = c.name;
  g.userData.r = c.r;
  return g;
}
