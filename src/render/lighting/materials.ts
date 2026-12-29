import type { Material } from '../../data/lighting';

/** Parts of the plate-wearing classes whose trim is metal rather than cloth. */
const PLATED = /^(torsotrim|hattrim)-(sword|twohand|halberd)$|^hat-paladin$/;

export function materialOf(key: string): Material {
  // Bending pieces of the refined model carry their material in the key.
  if (key.startsWith('mesh-')) return key.split('-')[1] as Material;
  if (key.startsWith('face-') || key === 'hand-refined') return 'skin';
  if (key === 'plate-chest' || key === 'pauldron-refined' || key === 'greave-refined' || key === 'bracer-metal-refined') return 'metal';
  if (key === 'boot-refined' || key === 'bracer-leather-refined') return 'leather';
  if (key === 'face' || key === 'hand') return 'skin';
  if (key.startsWith('hair')) return 'hair';
  if (/^(eye|iris|lash|brow|mouth|marking|complexion)-/.test(key) || key === 'acc-glasses' || key === 'acc-eyepatch') return 'flat';
  if (key === 'acc-earring' || key === '__WHITE') return 'metal'; // __WHITE: the iai steel
  if (key.startsWith('wpn-') || key === 'sub-dagger' || key === 'sub-knuckle') return 'weapon';
  if (key === 'pauldron' || key === 'greave' || key === 'bracer-metal' || PLATED.test(key)) return 'metal';
  if (key === 'boot' || key === 'scabbard' || key === 'hilt-katana' || key === 'bracer-leather' || key === 'hat-marksman') return 'leather';
  return 'cloth';
}

/**
 * Layers that belong to the surface under them (a joint of the same limb, or something
 * worn flat on it), so no seam or contact shadow is drawn between the two.
 */
export const joinsPrevious = (key: string): boolean =>
  /^(torsotrim-|hattrim-(katana|mage|traveler|shinobi)|complexion-|acc-(glasses|eyepatch|earring|hairpin)|eye-|iris-|lash-|brow-|mouth-|marking-|hair.*\+|shin$|greave$|bracer-|hand$)/.test(key) || /^mesh-.*-join$/.test(key);
