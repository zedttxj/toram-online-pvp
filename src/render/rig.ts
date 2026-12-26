import * as Phaser from 'phaser';
import type { Appearance } from '../core/appearance';
import type { ClassId, SubId } from '../core/types';
import { paint } from '../textures/paint';
import { PALETTES, type Palette } from '../textures/palettes';
import { readyPose } from './animation';
import * as dualSword from './dualSword';
import { type Joints, type Point, type Pose, solve } from './skeleton';
import { type Mount, subVisual } from './subVisuals';

/** Off-hand position behind the main hand, for two-handed weapons. */
const GRIP: Partial<Record<ClassId, number>> = { katana: 9, twohand: 11, halberd: 24, mage: 20 };
/** The head canvas and the pixel on it where the neck sits. */
const HEAD = { w: 80, h: 124, x: 40, y: 44, scale: 1.1 };

export interface Rig {
  parts: Phaser.GameObjects.Container;
  /** Image, its base color and its untinted texture key. */
  tinted: [Phaser.GameObjects.Image, number, string][];
  cape: Phaser.GameObjects.Image | null;
  weapon: Phaser.GameObjects.Image;
  /** The off-hand sword, when dual wielding. */
  offhand: Phaser.GameObjects.Image | null;
  /** `speed` is forward movement per frame, which hair and cloth trail behind. */
  apply(pose: Pose, frame?: number, speed?: number): Joints;
}

/** Assembles the jointed character. Used in battle and for every portrait. */
export function buildRig(
  scene: Phaser.Scene, cls: ClassId, look: Appearance, palette: Palette = PALETTES[cls], sub: SubId = 'none',
): Rig {
  const visual = subVisual(cls, sub);
  const dual = visual?.kind === 'dual';
  const carried = visual?.kind === 'drawn' ? visual : null;
  const tinted: Rig['tinted'] = [];
  const order: Phaser.GameObjects.Image[] = [];
  const placers: ((j: Joints, p: Pose) => void)[] = [];
  /** Adds a part, back to front, with its joint pivot and how it follows the skeleton. */
  const part = (
    key: string, tint: number, ox: number, oy: number,
    place: (j: Joints, p: Pose) => [at: Point, rotation: number],
    /** Heads keep their size whatever the body proportions. */
    scale?: number,
  ) => {
    const img = scene.add.image(0, 0, key).setOrigin(ox, oy);
    // paint() rather than setTint(), because Canvas ignores tints.
    paint(img, key, tint);
    tinted.push([img, tint, key]);
    order.push(img);
    placers.push((j, p) => {
      const [at, rotation] = place(j, p);
      img.setPosition(at.x, at.y).setRotation(rotation).setScale(scale ?? j.width, scale ?? j.height);
    });
    return img;
  };
  const shade = (color: number) => Phaser.Display.Color.ValueToColor(color).darken(28).color;
  const headPart = (key: string, tint = 0xffffff) =>
    part(key, tint, HEAD.x / HEAD.w, HEAD.y / HEAD.h, (j, p) => [j.neck, p.lean * 0.4 + p.head], HEAD.scale);
  /** The far side is drawn a little slimmer, as it is further from the viewer. */
  const FAR = 0.9;
  const limb = (key: string, tint: number, from: keyof Joints, to: keyof Joints) => {
    const img = part(key, tint, 0.5, 0.14, (j) => {
      const [a, b] = [j[from] as Point, j[to] as Point];
      return [a, -Math.atan2(b.x - a.x, b.y - a.y)];
    });
    const far = from.endsWith('B');
    const arm = key === 'upperArm' || key === 'forearm' || key.startsWith('bracer');
    placers.push((j, p) => {
      // An arm turned toward the viewer is shorter and thicker.
      const near = arm ? 1 + 0.18 * Math.sin(far ? p.yawB : p.yaw) : 1;
      const length = arm ? (far ? j.armScaleB : j.armScale) : 1;
      img.setScale(j.width * near * (far ? FAR : 1), j.height * length);
    });
    return img;
  };
  const boot = (ankle: 'ankle' | 'ankleB', knee: 'knee' | 'kneeB', tint: number) =>
    // Boots tip with the shin only partly, so planted feet stay flat.
    part('boot', tint, 0.3, 0.4, (j) => [j[ankle], -Math.atan2(j[ankle].x - j[knee].x, j[ankle].y - j[knee].y) * 0.35]);

  /** Armored classes wear steel at the shins and wrists; the rest wear leather there. */
  const plated = cls === 'sword' || cls === 'twohand' || cls === 'halberd';
  const bracer = cls === 'mage' ? null : plated ? 'bracer-metal' : 'bracer-leather';
  const dim = shade(0xffffff);
  const hasCape = cls === 'sword' || cls === 'twohand' || cls === 'halberd' || cls === 'katana';
  const cape = !hasCape ? null : part('cape', cls === 'halberd' ? palette.cloth : palette.trim, 0.8, 0,
    (j) => [j.neck, 0], cls === 'katana' ? 0.6 : 0.95);
  const hairBack = headPart(`hairback-${look.hairStyle}`, look.hairColor);
  // Far limbs are shaded so the two sides read apart.
  limb('upperArm', shade(palette.cloth), 'shoulderB', 'elbowB');
  limb('thigh', 0x2b2a3c, 'hipB', 'kneeB');
  limb('shin', 0x353449, 'kneeB', 'ankleB');
  if (plated) limb('greave', dim, 'kneeB', 'ankleB');
  boot('ankleB', 'kneeB', 0x8f8f9c);
  limb('thigh', 0x3d3b55, 'hipF', 'knee');
  limb('shin', 0x4a4866, 'knee', 'ankle');
  if (plated) limb('greave', 0xffffff, 'knee', 'ankle');
  boot('ankle', 'knee', 0xffffff);
  // Long enough to hold the blade, with its mouth just ahead of the hip.
  if (cls === 'katana') part('scabbard', 0xffffff, 0.88, 0.5, (j) => [j.hip, -0.25]);
  const torso = [
    part(`torso-${cls}`, palette.cloth, 0.5, 38 / 44, (j, p) => [j.hip, p.lean]),
    part(`torsotrim-${cls}`, palette.trim, 0.5, 38 / 44, (j, p) => [j.hip, p.lean]),
  ];
  // A turning chest shows narrower.
  placers.push((j, p) => torso.forEach((img) => img.setScale(j.width * (1 - 0.18 * Math.min(1, Math.abs(p.twist))), j.height)));
  // The skirt hangs from the hips and sways with the legs.
  const skirt = part(`skirt-${cls}`, cls === 'twohand' || cls === 'halberd' ? palette.trim : palette.cloth, 0.5, 0.05,
    (j, p) => [j.hip, -(p.thighF + p.thighB) * 0.25]);
  headPart('face', look.skin);
  headPart(`marking-${look.marking}`);
  headPart(`eye-${look.eyeShape}`);
  headPart(`iris-${look.eyeShape}`, look.eyeColor);
  headPart(`hair-${look.hairStyle}`, look.hairColor);
  // Headwear goes over hair so every style fits under every hat.
  headPart(`hat-${cls}`, palette.cloth);
  headPart(`hattrim-${cls}`, palette.trim);
  /** One sword in a given hand. Position and angle only: scenes set the scale. */
  const sword = (hand: 'hand' | 'handB', angle: 'blade' | 'bladeB') => {
    const img = scene.add.image(0, 0, `wpn-${cls}`).setOrigin(cls === 'marksman' ? 0.2 : 0.14, 0.5);
    tinted.push([img, 0xffffff, `wpn-${cls}`]);
    order.push(img);
    placers.push((j, p) => img.setPosition(j[hand].x, j[hand].y).setRotation(p[angle]));
    return img;
  };
  const offhand = dual ? sword('handB', 'bladeB') : null;
  /** One piece of a drawn pair; it lies along the forearm once in the hand. */
  const piece = (texture: string, tint: number) => {
    const img = scene.add.image(0, 0, texture);
    paint(img, texture, tint);
    tinted.push([img, tint, texture]);
    order.push(img);
    return img;
  };
  const farPiece = carried ? piece(carried.texture, shade(0xffffff)) : null;
  limb('forearm', shade(palette.cloth), 'elbowB', 'handB');
  if (bracer) limb(bracer, dim, 'elbowB', 'handB');
  part('hand', shade(look.skin), 0.5, 0.5, (j) => [j.handB, 0]);
  const weapon = sword('hand', 'blade');
  const weaponHome = order.length - 1;
  // Grip and guard showing at the scabbard's mouth while sheathed.
  const hilt = cls === 'katana' ? part('hilt-katana', 0xffffff, 0, 0.5, (j) => [{ x: j.hip.x + 8, y: j.hip.y - 2 }, -0.25]) : null;
  limb('upperArm', palette.cloth, 'shoulder', 'elbow');
  if (cls === 'twohand' || cls === 'halberd') part('pauldron', palette.trim, 0.5, 0.45, (j, p) => [j.shoulder, p.lean]);
  limb('forearm', palette.cloth, 'elbow', 'hand');
  if (bracer) limb(bracer, 0xffffff, 'elbow', 'hand');
  part('hand', look.skin, 0.5, 0.5, (j) => [j.hand, 0]);
  const nearPiece = carried ? piece(carried.texture, 0xffffff) : null;

  const parts = scene.add.container(0, 0, order);
  // A damped spring: loose things lag behind the body, overshoot and settle.
  const drag = { angle: 0, velocity: 0, frame: 0, lean: 0 };
  const apply = (pose: Pose, frame = 0, speed = 0): Joints => {
    const grip = cls === 'marksman' ? (pose.pull > 0.05 ? 4 + pose.pull * 15 : null) : (GRIP[cls] ?? null);
    // Punches need both arms free.
    const free = pose.shoulderB > 1.2 || pose.elbowB > 1.4 || pose.draw > 0.5;
    const joints = solve(pose, look, free ? null : grip, cls === 'twohand');
    for (const place of placers) place(joints, pose);
    // Scenes scale the weapon evenly, so depth only narrows it along its own length.
    weapon.scaleX = weapon.scaleY * joints.bladeScale;
    if (offhand) sheathe(pose.stow > 0.5, joints.neck);
    // A Mage's staff can leave the hand and hang in the air.
    if (cls === 'mage' && pose.float > 0) {
      const at = { x: joints.neck.x + 34, y: joints.neck.y - 26 + Math.sin(frame / 9) * 4 };
      weapon.setPosition(weapon.x + (at.x - weapon.x) * pose.float, weapon.y + (at.y - weapon.y) * pose.float);
    }
    if (hilt) {
      hilt.setVisible(pose.stow > 0.5);
      weapon.setVisible(pose.stow <= 0.5);
    }
    if (carried) carry(pose, joints);
    const steps = Math.min(4, Math.max(0, Math.round(frame - drag.frame)));
    const target = Math.max(-0.35, Math.min(0.6, speed * 0.09 + (pose.lean - drag.lean) * 2.5));
    for (let i = 0; i < steps; i++) {
      drag.velocity = (drag.velocity + (target - drag.angle) * 0.07) * 0.84;
      drag.angle = Math.max(-0.5, Math.min(0.8, drag.angle + drag.velocity));
    }
    drag.frame = frame;
    drag.lean += (pose.lean - drag.lean) * Math.min(1, steps * 0.2);
    hairBack.rotation += drag.angle * 0.55;
    skirt.rotation += drag.angle * 0.35;
    // The cape streams back as the body leans into a run or lunge.
    if (cape) cape.rotation = 0.12 + Math.max(0, pose.lean) + drag.angle * 1.5 + Math.sin(frame / 12) * 0.07;
    return joints;
  };
  const mounted = (m: Mount, neck: Point, lean: number) => ({
    x: neck.x + m.x * Math.cos(lean) - m.y * Math.sin(lean),
    y: neck.y + m.x * Math.sin(lean) + m.y * Math.cos(lean),
    rotation: m.rotation + lean,
  });
  /** Slides the pair from the back to the hands, and clears the main weapon out of the way. */
  const carry = (pose: Pose, j: Joints) => {
    const { rest, weaponRest } = carried!;
    const t = Math.min(1, Math.max(0, pose.draw));
    const behind = order.indexOf(hairBack) + 1;
    const pieces: [Phaser.GameObjects.Image, Mount, Point, Point][] = [
      [farPiece!, rest[1], j.handB, j.elbowB],
      [nearPiece!, rest[0], j.hand, j.elbow],
    ];
    for (const [img, mount, hand, elbow] of pieces) {
      const from = mounted(mount, j.neck, pose.lean);
      const along = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
      const turn = Math.atan2(Math.sin(along - from.rotation), Math.cos(along - from.rotation));
      img.setPosition(from.x + (hand.x - from.x) * t, from.y + (hand.y - from.y) * t)
        .setRotation(from.rotation + turn * t);
      // Behind the body at rest, in front of the hand once drawn.
      parts.moveTo(img, t > 0.5 ? order.indexOf(img) : behind);
    }
    if (t > 0.5) {
      const at = mounted(weaponRest, j.neck, pose.lean);
      weapon.setPosition(at.x, at.y).setRotation(at.rotation);
      parts.moveTo(weapon, behind);
    } else {
      parts.moveTo(weapon, weaponHome);
    }
  };
  /** Moves both swords between the hands and a crossed carry on the back. */
  const sheathe = (stowed: boolean, neck: Point) => {
    const swords = [offhand!, weapon];
    if (stowed) {
      offhand!.setPosition(neck.x - 22, neck.y - 9).setRotation(0.95);
      weapon.setPosition(neck.x + 13, neck.y - 9).setRotation(2.2);
      // Over the cape and back hair, under the body.
      swords.forEach((s) => parts.moveTo(s, order.indexOf(hairBack) + 1));
    } else {
      // Put them back where the draw order had them.
      swords.forEach((s) => parts.moveTo(s, order.indexOf(s)));
    }
  };
  apply(dual ? { ...readyPose(cls), ...dualSword.READY } : readyPose(cls));
  return { parts, tinted, cape, weapon, offhand, apply };
}
