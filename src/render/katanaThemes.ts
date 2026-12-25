import type { FxSource } from '../core/types';

export interface KatanaTheme {
  edge: number;
  core: number;
}

const EMBER: KatanaTheme = { edge: 0xff8a2a, core: 0xfff0d0 };
/** Player two's ember, so mirror matches stay readable. */
const AZURE: KatanaTheme = { edge: 0x3fb8ff, core: 0xe4f8ff };

/** Per-skill overrides. Anything not listed uses the fighter's default. */
const BY_SKILL: Record<string, KatanaTheme> = {
  iai: { edge: 0xa855f7, core: 0xf3e4ff },
  zante: { edge: 0x5ce1e6, core: 0xffffff },
  triple_thrust: { edge: 0xff3f62, core: 0xffe3e8 },
};

export const katanaTheme = (id: 0 | 1, skill: string | null): KatanaTheme =>
  (skill ? BY_SKILL[skill] : undefined) ?? (id === 0 ? EMBER : AZURE);

export const isKatana = (src: FxSource): boolean => src.cls === 'katana';
