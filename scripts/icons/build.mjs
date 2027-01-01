// Draws the code-built skill icons: node scripts/icons/build.mjs  (needs rsvg-convert)
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const SETS = ['knuckle', 'sword', 'soul', 'halberd', 'bow', 'bowgun', 'dagger', 'support'];
for (const set of SETS) {
  const { default: icons } = await import(`./${set}.mjs`);
  const out = new URL(`../../public/assets/icons/${set}/`, import.meta.url).pathname;
  mkdirSync(out, { recursive: true });
  for (const [id, svg] of Object.entries(icons)) execFileSync('rsvg-convert', ['-o', `${out}${id}.png`], { input: svg });
  console.log(set, Object.keys(icons).length);
}
