/**
 * Equipment templates. Nothing in the menus equips these yet. A loadout holds its own
 * copies (`Loadout.equipment`), so each copy's numbers can differ from the template:
 *
 *   const armor = structuredClone(EQUIPMENT.lightArmor);
 *   armor.defense.evasionRecharge = 0.2;
 *   loadout.equipment = [armor];
 */
import type { Equipment } from '../core/types';

export const EQUIPMENT: Record<string, Equipment> = {
  lightArmor: { id: 'lightArmor', name: 'Light Armor', motionSpeedMultiplier: 1, defense: { evasionCharges: 1, evasionRecharge: 0.1 } },
  heavyArmor: {
    id: 'heavyArmor', name: 'Heavy Armor', motionSpeedMultiplier: 1,
    defense: { evasionRecharge: -0.1, guardRecharge: 0.1, guardCost: -0.1 },
  },
};
