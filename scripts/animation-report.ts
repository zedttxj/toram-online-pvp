/**
 * Measures the game's animations and draws pose sheets, without a browser.
 * It drives the real Animator and skeleton solver with the real skill data.
 *
 * Run `sh scripts/animation-report.sh`. It writes
 * docs/animation-research/measurements.md and docs/animation-research/poses/*.svg.
 *
 * What the numbers can say: whether the hips, feet and torso take part, whether a move
 * returns to the ready stance, and where a pose jumps. What they can't say: whether a
 * move looks good, or looks like Toram.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { BULK_SCALES, CLASS_LOOKS, HEIGHT_SCALES, type Appearance } from '../src/core/appearance';
import { hotbarChoices, makeLoadout } from '../src/core/loadout';
import { Match } from '../src/core/Match';
import type { ClassId, SubId } from '../src/core/types';
import { CLASS_IDS, CLASSES } from '../src/data/classes';
import { COMPATIBLE_SUBS } from '../src/data/compatibility';
import { CLASS_FX, skillFx } from '../src/data/fx';
import { SKILLS } from '../src/data/skills';
import { AUTO_SWING_FRAMES, SUBS } from '../src/data/subweapons';
import { Animator, type AnimState, readyPose } from '../src/render/animation';
import * as dual from '../src/render/dualSword';
import { type Joints, type Pose, solve } from '../src/render/skeleton';
import { subVisual } from '../src/render/subVisuals';

const OUT = 'docs/animation-research';
/** Mirrors the GRIP table and `apply` in src/render/rig.ts. Keep the two in step. */
const GRIP: Partial<Record<ClassId, number>> = { katana: 9, twohand: 11, halberd: 24, mage: 20 };
/** Rough drawn weapon length from the hand, for the stick figures only. */
const WEAPON: Record<ClassId, number> = { katana: 62, sword: 50, twohand: 100, halberd: 100, mage: 62, marksman: 22 };

interface Kit { cls: ClassId; sub: SubId }
const KITS: Kit[] = CLASS_IDS.flatMap((cls) =>
  (COMPATIBLE_SUBS[cls].length ? COMPATIBLE_SUBS[cls] : (['none'] as const)).map((sub) => ({ cls, sub })));

interface Frame { pose: Pose; joints: Joints; phase: 'startup' | 'active' | 'recovery' | 'after' }

const joints = (cls: ClassId, pose: Pose, look: Appearance): Joints => {
  const grip = cls === 'marksman' ? (pose.pull > 0.05 ? 4 + pose.pull * 15 : null) : (GRIP[cls] ?? null);
  const free = pose.shoulderB > 1.2 || pose.elbowB > 1.4 || pose.draw > 0.5;
  return solve(pose, look, free ? null : grip, cls === 'twohand');
};

const idle = (kit: Kit): AnimState => ({
  cls: kit.cls, dual: kit.sub === 'dualsword', moved: 0, grounded: true, vy: 0, attack: null,
  autoSwing: 0, blocking: false, dodging: false, reaction: null, dead: false,
});

/** Where the blend starts for a move: a fighter who has just been standing, weapon out. */
function warmUp(kit: Kit, look: Appearance): Animator {
  const animator = new Animator(kit.cls);
  // A block first, so sheathing weapons start drawn.
  for (let i = 0; i < 20; i++) animator.update({ ...idle(kit), blocking: true }, 1);
  for (let i = 0; i < 60; i++) animator.update(idle(kit), 1);
  return animator;
}

/** The hit frames combat would schedule, from the real private `Match.plan`. */
function hitFrames(kit: Kit, skill: string): number[] {
  const match = new Match(makeLoadout(kit.cls, kit.sub), makeLoadout('sword', 'knuckles'), 1);
  const plan = (match as unknown as { plan(f: unknown, d: unknown): { at: number }[] })
    .plan.call(match, match.fighters[0], SKILLS[skill]);
  return plan.map((hit) => hit.at);
}

function playSkill(kit: Kit, skill: string, animator: Animator, look: Appearance, tail = 0): Frame[] {
  const def = SKILLS[skill];
  const at = hitFrames(kit, skill);
  const total = def.startup + def.active + def.recovery;
  const out: Frame[] = [];
  for (let frame = 0; frame < total + tail; frame++) {
    const attack = frame < total
      ? { ...def, at, frame, style: skillFx(skill).style ?? CLASS_FX[kit.cls].auto }
      : null;
    const visual = subVisual(kit.cls, kit.sub);
    const drawsSub = !!attack && visual?.kind === 'drawn' && visual.drawFor.includes(skill);
    const { pose } = animator.update({ ...idle(kit), attack, drawsSub }, 1);
    const phase = frame < def.startup ? 'startup' : frame < def.startup + def.active ? 'active' : frame < total ? 'recovery' : 'after';
    out.push({ pose: { ...pose }, joints: joints(kit.cls, pose, look), phase });
  }
  return out;
}

function playAuto(kit: Kit, animator: Animator, look: Appearance): Frame[] {
  const windup = CLASSES[kit.cls].autoWindup;
  const length = (SUBS[kit.sub].autoSwingFrames ?? AUTO_SWING_FRAMES) + (windup ?? 0);
  const out: Frame[] = [];
  for (let left = length; left > 0; left--) {
    const { pose, cutting } = animator.update({ ...idle(kit), autoSwing: left, autoLength: length, autoWindup: windup }, 1);
    const t = length - left;
    const phase = cutting ? 'active' : t < length / 2 ? 'startup' : 'recovery';
    out.push({ pose: { ...pose }, joints: joints(kit.cls, pose, look), phase });
  }
  return out;
}

const range = (values: number[]) => Math.max(...values) - Math.min(...values);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

interface Metrics {
  frames: number;
  /** Pixels the hips travel forward or back, and up or down. */
  hipX: number;
  hipY: number;
  /** Pixels the feet move relative to each other. */
  feet: number;
  /** Degrees of torso tilt covered. */
  lean: number;
  /** Largest one-frame hand movement, and the phase it happens in. */
  jump: number;
  jumpPhase: string;
}

function measure(frames: Frame[]): Metrics {
  let jump = 0;
  let jumpPhase = '';
  for (let i = 1; i < frames.length; i++) {
    const d = dist(frames[i].joints.hand, frames[i - 1].joints.hand);
    if (d > jump) [jump, jumpPhase] = [d, frames[i].phase];
  }
  return {
    frames: frames.length,
    hipX: range(frames.map((f) => f.joints.hip.x)),
    hipY: range(frames.map((f) => f.joints.hip.y)),
    feet: range(frames.map((f) => f.joints.ankle.x - f.joints.ankleB.x)),
    lean: (range(frames.map((f) => f.pose.lean)) * 180) / Math.PI,
    jump,
    jumpPhase,
  };
}

/** A whole-body spin, somersault or hop is movement even when the limbs hold still. */
const wholeBody = (frames: Frame[]): boolean =>
  frames.some((f) => Math.abs(f.pose.turn) > 0.05 || Math.abs(f.pose.flip) > 0.05 || f.pose.lift > 4);

const n = (v: number) => v.toFixed(0);

// ---------------------------------------------------------------- pose sheets

function figure(cls: ClassId, frame: Frame, x: number, y: number, isDual: boolean): string {
  const { joints: j, pose } = frame;
  const line = (points: { x: number; y: number }[], color: string, width = 3) =>
    `<polyline points="${points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const blade = (hand: { x: number; y: number }, angle: number, length: number) =>
    line([hand, { x: hand.x + Math.cos(angle) * length, y: hand.y + Math.sin(angle) * length }], '#c2571a', 2);
  const body = [
    line([j.shoulderB, j.elbowB, j.handB], '#9aa0ab'),
    line([j.hipB, j.kneeB, j.ankleB], '#9aa0ab'),
    line([j.hip, j.neck], '#22262e', 4),
    `<circle cx="${(j.neck.x + Math.sin(pose.lean + pose.head) * 10).toFixed(1)}" cy="${(j.neck.y - Math.cos(pose.lean + pose.head) * 10).toFixed(1)}" r="9" fill="none" stroke="#22262e" stroke-width="3"/>`,
    line([j.hipF, j.knee, j.ankle], '#22262e'),
    line([j.shoulder, j.elbow, j.hand], '#22262e'),
    pose.stow > 0.5 ? '' : blade(j.hand, pose.blade, WEAPON[cls] * j.bladeScale),
    isDual && pose.stow <= 0.5 ? blade(j.handB, pose.bladeB, WEAPON[cls]) : '',
  ].join('');
  const degrees = (pose.flip * 180) / Math.PI;
  const turned = Math.abs(pose.turn % 1) > 0.05 ? ` turn ${(pose.turn % 1).toFixed(2)}` : '';
  return `<g transform="translate(${x},${y - pose.lift})"><g transform="rotate(${degrees.toFixed(1)},${pose.dx.toFixed(1)},-55)">${body}</g></g>`
    + (turned ? `<text x="${x - 30}" y="${y + 26}" font-size="10" fill="#8a5a00">${turned.trim()}</text>` : '');
}

const MOMENTS = ['ready', 'end of windup', 'mid active', 'end of active', 'mid recovery'];

function moments(frames: Frame[], ready: Frame): Frame[] {
  const of = (phase: Frame['phase']) => frames.filter((f) => f.phase === phase);
  const [startup, active, recovery] = [of('startup'), of('active'), of('recovery')];
  return [
    ready,
    startup[startup.length - 1] ?? ready,
    active[Math.floor(active.length / 2)] ?? ready,
    active[active.length - 1] ?? ready,
    recovery[Math.floor(recovery.length / 2)] ?? ready,
  ];
}

function sheet(cls: ClassId, rows: { name: string; frames: Frame[]; ready: Frame; dual: boolean }[]): string {
  const [left, cellW, cellH, top] = [170, 240, 190, 30];
  const width = left + cellW * MOMENTS.length;
  const height = top + cellH * rows.length;
  const head = MOMENTS.map((m, i) => `<text x="${left + cellW * i + cellW / 2}" y="20" text-anchor="middle" font-size="13">${m}</text>`).join('');
  const body = rows.map((row, r) => {
    const floor = top + cellH * r + cellH - 40;
    return `<line x1="0" y1="${floor}" x2="${width}" y2="${floor}" stroke="#d8d8d8"/>`
      + `<text x="8" y="${floor - 60}" font-size="13">${row.name}</text>`
      + moments(row.frames, row.ready).map((f, i) => figure(cls, f, left + cellW * i + cellW / 2 - 20, floor, row.dual)).join('');
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="sans-serif"><rect width="100%" height="100%" fill="#ffffff"/>${head}${body}</svg>\n`;
}

// ---------------------------------------------------------------- run

const commit = execFileSync('git', ['log', '-1', '--format=%h %cs', '--', 'src']).toString().trim();
mkdirSync(`${OUT}/poses`, { recursive: true });

const lines: string[] = [];
const row = (cells: (string | number)[]) => lines.push(`| ${cells.join(' | ')} |`);
const table = (head: string[]) => {
  lines.push('');
  row(head);
  row(head.map(() => '---'));
};

const skillRows: { kit: string; skill: string; name: string; m: Metrics; armsOnly: boolean; end: number }[] = [];
const sheets = new Map<ClassId, { name: string; frames: Frame[]; ready: Frame; dual: boolean }[]>();
const seen = new Set<string>();

for (const kit of KITS) {
  const look = CLASS_LOOKS[kit.cls];
  const isDual = kit.sub === 'dualsword';
  const stance = isDual ? { ...readyPose(kit.cls), ...dual.READY } : readyPose(kit.cls);
  const ready: Frame = { pose: stance, joints: joints(kit.cls, stance, look), phase: 'after' };
  const rows = sheets.get(kit.cls) ?? [];
  sheets.set(kit.cls, rows);
  const autoKey = `${kit.cls}:auto:${isDual}`;
  if (!seen.has(autoKey)) {
    seen.add(autoKey);
    const frames = playAuto(kit, warmUp(kit, look), look);
    rows.push({ name: isDual ? 'auto attack (dual)' : 'auto attack', frames, ready, dual: isDual });
  }
  for (const skill of hotbarChoices(makeLoadout(kit.cls, kit.sub))) {
    const def = SKILLS[skill];
    const key = `${kit.cls}:${skill}:${isDual}`;
    if (!def || seen.has(key)) continue;
    seen.add(key);
    // Long enough for the pose to settle once the skill is over.
    const all = playSkill(kit, skill, warmUp(kit, look), look, 45);
    const frames = all.filter((f) => f.phase !== 'after');
    if (!frames.length) continue;
    const m = measure(frames);
    const armsOnly = !wholeBody(frames) && m.hipX < 4 && m.hipY < 3 && m.feet < 4 && m.lean < 6;
    const rest = all[all.length - 1];
    const end = dist(rest.joints.hand, frames[frames.length - 1].joints.hand);
    skillRows.push({ kit: isDual ? `${kit.cls} (dual)` : kit.cls, skill, name: def.name, m, armsOnly, end });
    rows.push({ name: def.name, frames, ready, dual: isDual });
  }
}

for (const [cls, rows] of sheets) writeFileSync(`${OUT}/poses/${cls}.svg`, sheet(cls, rows));

lines.push('# Animation measurements');
lines.push('');
lines.push('Generated by `sh scripts/animation-report.sh`. Don\'t edit by hand.');
lines.push(`Last change to \`src/\` when it ran: ${commit}.`);
lines.push('');
lines.push('The script feeds the real `Animator` and skeleton solver one 60 Hz frame at a time,');
lines.push('using each skill\'s startup, active and recovery frames from `src/data/skills.ts`.');
lines.push('It measures joint positions, not pictures: it can\'t judge whether a move looks good');
lines.push('or looks like Toram. Combo tags and motion-speed changes are not applied.');
lines.push('Distances are in game pixels on the class default body.');
lines.push('');
lines.push('## Skills');
lines.push('');
lines.push('- **Hip x / y**: how far the hips travel. **Feet**: how much the stance changes. **Lean**: torso degrees covered.');
lines.push('- **Jump**: the largest movement of the weapon hand in one frame, and when. A fast cut is meant to be large.');
lines.push('- **Settle**: how far the hand still has to move after the last frame of the skill.');
table(['Kit', 'Skill', 'Frames', 'Hip x', 'Hip y', 'Feet', 'Lean°', 'Jump', 'Settle']);
for (const r of skillRows) {
  row([r.kit, r.name, r.m.frames, n(r.m.hipX), n(r.m.hipY), n(r.m.feet), n(r.m.lean), `${n(r.m.jump)} (${r.m.jumpPhase})`, n(r.end)]);
}

lines.push('');
lines.push('## Skills that move only the arms');
lines.push('');
const arms = skillRows.filter((r) => r.armsOnly);
lines.push('A skill is listed when the hips move under 4 px across and 3 px down, the feet under 4 px,');
lines.push('the torso under 6°, and there is no spin, somersault or hop.');
lines.push('');
lines.push(arms.length ? arms.map((r) => `- ${r.kit}: ${r.name}`).join('\n') : 'None.');

// Combo transitions: play B straight after A and look at the hand at the seam.
lines.push('');
lines.push('## Combo seams');
lines.push('');
lines.push('For each kit, every damaging skill is followed at once by every other. The seam is the');
lines.push('hand movement on the first frame of the second skill. The last column compares it with');
lines.push('the largest one-frame movement inside either skill.');
table(['Kit', 'Pairs', 'Median seam', 'Worst seam', 'Worst pair', 'Pairs where the seam is the biggest jump']);
for (const kit of KITS) {
  if (kit.cls !== 'sword' && kit.sub !== COMPATIBLE_SUBS[kit.cls][0] && kit.sub !== 'none') continue;
  const look = CLASS_LOOKS[kit.cls];
  const pool = hotbarChoices(makeLoadout(kit.cls, kit.sub)).filter((s) => (SKILLS[s]?.damage ?? 0) > 0);
  const seams: { d: number; pair: string; over: boolean }[] = [];
  for (const a of pool) {
    for (const b of pool) {
      if (a === b) continue;
      const animator = warmUp(kit, look);
      const first = playSkill(kit, a, animator, look);
      const second = playSkill(kit, b, animator, look);
      const d = dist(first[first.length - 1].joints.hand, second[0].joints.hand);
      seams.push({ d, pair: `${SKILLS[a].name} → ${SKILLS[b].name}`, over: d > Math.max(measure(first).jump, measure(second).jump) });
    }
  }
  if (!seams.length) continue;
  seams.sort((x, y) => x.d - y.d);
  const worst = seams[seams.length - 1];
  row([`${kit.cls} + ${kit.sub}`, seams.length, n(seams[Math.floor(seams.length / 2)].d), n(worst.d), worst.pair, seams.filter((s) => s.over).length]);
}

// Some skills hand over early: cut the first one short at its last hit.
lines.push('');
lines.push('## Early hand-overs');
lines.push('');
lines.push('Follow-ups and move-cancels start the next skill once the last hit has landed, not at the end.');
lines.push('The first skill is cut there, so these are the seams most likely to show.');
table(['Kit', 'From → to', 'How', 'Seam', 'Biggest jump inside either']);
const early = new Set<string>();
for (const kit of KITS) {
  const pool = hotbarChoices(makeLoadout(kit.cls, kit.sub));
  for (const a of pool) {
    const def = SKILLS[a];
    if (!def) continue;
    const next: [string, string][] = [];
    if (def.followUp) next.push([def.followUp.skill, 'follow-up']);
    if (a === 'shadowless') next.push(['divine_slash', 'follow-up']);
    if (def.moveCancel) next.push(...pool.filter((b) => b !== a && (SKILLS[b]?.damage ?? 0) > 0).map((b): [string, string] => [b, 'move-cancel']));
    for (const [b, how] of next) {
      if (early.has(`${a}:${b}`)) continue;
      early.add(`${a}:${b}`);
      const look = CLASS_LOOKS[kit.cls];
      const animator = warmUp(kit, look);
      const hits = hitFrames(kit, a);
      // The game hands over on the tick the last hit resolves.
      const first = playSkill(kit, a, animator, look).slice(0, def.startup + hits[hits.length - 1] + 1);
      const second = playSkill(kit, b, animator, look);
      const d = dist(first[first.length - 1].joints.hand, second[0].joints.hand);
      row([kit.cls, `${def.name} → ${SKILLS[b].name}`, how, n(d), n(Math.max(measure(first).jump, measure(second).jump))]);
    }
  }
}

// Do weapons look different from each other?
lines.push('');
lines.push('## How different the basic attacks are');
lines.push('');
lines.push('Mean distance in pixels between the weapon hands of two classes over their auto attack,');
lines.push('after stretching both to the same length. 0 would mean the same motion.');
const autos = CLASS_IDS.map((cls) => {
  const kit = KITS.find((k) => k.cls === cls)!;
  const frames = playAuto(kit, warmUp(kit, CLASS_LOOKS[cls]), CLASS_LOOKS[cls]);
  return Array.from({ length: 24 }, (_, i) => {
    const j = frames[Math.round((i / 23) * (frames.length - 1))].joints;
    return { x: j.hand.x - j.hip.x, y: j.hand.y - j.hip.y };
  });
});
table(['', ...CLASS_IDS]);
autos.forEach((a, i) => row([CLASS_IDS[i], ...autos.map((b) => n(a.reduce((s, p, k) => s + dist(p, b[k]), 0) / a.length))]));

// Appearance: every height and build through every skill.
let poses = 0;
let broken = 0;
let sunk = 0;
let worstSink = 0;
for (const kit of KITS) {
  for (let height = 0; height < HEIGHT_SCALES.length; height++) {
    for (let bulk = 0; bulk < BULK_SCALES.length; bulk++) {
      const look = { ...CLASS_LOOKS[kit.cls], height, bulk };
      for (const skill of hotbarChoices(makeLoadout(kit.cls, kit.sub))) {
        if (!SKILLS[skill]) continue;
        for (const f of playSkill(kit, skill, warmUp(kit, look), look)) {
          poses++;
          const points = Object.values(f.joints).filter((v): v is { x: number; y: number } => typeof v === 'object');
          if (points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) broken++;
          const low = Math.max(f.joints.ankle.y, f.joints.ankleB.y) - f.pose.lift;
          if (low > 0) sunk++;
          worstSink = Math.max(worstSink, low);
        }
      }
    }
  }
}
lines.push('');
lines.push('## Appearance');
lines.push('');
lines.push(`Every class and sub-weapon kit, every skill, ${HEIGHT_SCALES.length} heights × ${BULK_SCALES.length} builds: ${poses.toLocaleString('en-US')} solved poses.`);
lines.push('Hairstyle, colors, eyes and markings don\'t reach the skeleton, so they are not varied.');
lines.push('');
lines.push(`- Poses with a non-finite joint: ${broken}`);
lines.push(`- Poses with an ankle below the ground line: ${sunk} (lowest: ${worstSink.toFixed(1)} px)`);
lines.push('- This does not test clipping of clothes, hair or weapons. Those need eyes on the screen.');
lines.push('');
lines.push('## Pose sheets');
lines.push('');
lines.push('Stick figures, five moments per move. Grey limbs are the far side; orange is the weapon.');
lines.push('');
for (const cls of CLASS_IDS) lines.push(`- [${CLASSES[cls].name}](poses/${cls}.svg)`);
writeFileSync(`${OUT}/measurements.md`, `${lines.join('\n')}\n`);
console.log(`${skillRows.length} skills measured, ${poses} appearance poses, ${arms.length} arms-only.`);
