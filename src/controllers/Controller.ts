export interface ControllerInput {
  move: number;
  jump: boolean;
  combo1: boolean;
  combo2: boolean;
  subWeapon: boolean;
  skill: boolean;
  special: boolean;
  block: boolean;
  dodge: boolean;
  toggleCombo: boolean;
}

export interface FighterController {
  readInput(): ControllerInput;
  destroy?(): void;
}

export function emptyInput(): ControllerInput {
  return {
    move: 0,
    jump: false,
    combo1: false,
    combo2: false,
    subWeapon: false,
    skill: false,
    special: false,
    block: false,
    dodge: false,
    toggleCombo: false,
  };
}
