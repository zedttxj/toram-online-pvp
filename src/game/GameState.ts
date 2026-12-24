import type { FighterClass, SubWeapon } from "../data/types";
import type { ComboSlot } from "../data/combos";

export interface MatchLoadout {
  fighterClass: FighterClass;
  subWeapon: SubWeapon;
  combos: [ComboSlot, ComboSlot];
  autoChain: boolean;
}

export interface MatchResult {
  winner: "player" | "ai";
  playerDamage: number;
  aiDamage: number;
  deflects: number;
  blocks: number;
  duration: number;
}

export const GameState = {
  loadout: null as MatchLoadout | null,
  result: null as MatchResult | null,

  createDefaultLoadout(): MatchLoadout {
    return {
      fighterClass: "Katana",
      subWeapon: "Knuckles",
      combos: [
        {
          name: "Combo 1",
          enabled: true,
          skills: [
            { skillId: "katana_slash", tag: null },
            { skillId: "katana_zante", tag: "Consecutive" },
            { skillId: "katana_triple", tag: "Smite" },
          ],
        },
        {
          name: "Combo 2",
          enabled: true,
          skills: [
            { skillId: "basic_strike", tag: null },
            { skillId: "arcane_strike", tag: "Blood" },
            { skillId: "katana_zante", tag: "Invincible" },
          ],
        },
      ],
      autoChain: true,
    };
  },
};
