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
    /** Limbs are round: they move when the body turns but don't mirror. */
    solid = true,
  ) => {
    const img = scene.add.image(0, 0, key).setOrigin(ox, oy);
    // paint() rather than setTint(), because Canvas ignores tints.
    paint(img, key, tint);
    tinted.push([img, tint, key]);
    order.push(img);
    placers.push((j, p) => {
      const [at, rotation] = place(j, p);
      // Turning mirrors a part and narrows it a little; it never goes paper thin.
      const side = !solid ? 1 : (j.cos < 0 ? -1 : 1) * (scale ? 1 : Math.max(0.74, Math.abs(j.cos)));
      img.setPosition(at.x, at.y).setRotation(rotation).setScale((scale ?? j.width) * side, scale ?? j.height);
    });
    return img;
  };
  const shade = (color: number) => Phaser.Display.Color.ValueToColor(color).darken(28).color;
  const headPart = (key: string, tint = 0xffffff) =>
    part(key, tint, HEAD.x / HEAD.w, HEAD.y / HEAD.h, (j, p) => [j.neck, (p.lean * 0.4 + p.head) * j.cos], HEAD.scale);
  const limb = (key: string, tint: number, from: keyof Joints, to: keyof Joints) =>
    part(key, tint, 0.5, 0.14, (j) => {
      const [a, b] = [j[from] as Point, j[to] as Point];
      return [a, -Math.atan2(b.x - a.x, b.y - a.y)];
    }, undefined, false);
  const boot = (ankle: 'ankle' | 'ankleB', knee: 'knee' | 'kneeB', tint: number) =>
    // Boots tip with the shin only partly, so planted feet stay flat.
    part('boot', tint, 0.3, 0.4, (j) => [j[ankle], -Math.atan2(j[ankle].x - j[knee].x, j[ankle].y - j[knee].y) * 0.35]);

  const hasCape = cls === 'sword' || cls === 'twohand' || cls === 'halberd' || cls === 'katana';
  const cape = !hasCape ? null : part('cape', cls === 'halberd' ? palette.cloth : palette.trim, 0.8, 0,
    (j) => [j.neck, 0], cls === 'katana' ? 0.6 : 0.95);
  const hairBack = headPart(`hairback-${look.hairStyle}`, look.hairColor);
  // Far limbs are shaded so the two sides read apart.
  const farUpper = limb('upperArm', shade(palette.cloth), 'shoulderB', 'elbowB');
  const farLeg = [
    limb('thigh', 0x2b2a3c, 'hipB', 'kneeB'),
    limb('shin', 0x353449, 'kneeB', 'ankleB'),
    boot('ankleB', 'kneeB', 0x8f8f9c),
  ];
  const nearLeg = [
    limb('thigh', 0x3d3b55, 'hipF', 'knee'),
    limb('shin', 0x4a4866, 'knee', 'ankle'),
    boot('ankle', 'knee', 0xffffff),
  ];
  // Long enough to hold the blade, with its mouth just ahead of the hip.
  if (cls === 'katana') part('scabbard', 0xffffff, 0.88, 0.5, (j) => [j.hip, j.cos < 0 ? 0.25 : -0.25]);
  const torso = [
    part(`torso-${cls}`, palette.cloth, 0.5, 38 / 44, (j) => [j.hip, j.torso]),
    part(`torsotrim-${cls}`, palette.trim, 0.5, 38 / 44, (j) => [j.hip, j.torso]),
  ];
  // The skirt hangs from the hips and sways with the legs.
  const skirt = part(`skirt-${cls}`, cls === 'twohand' || cls === 'halberd' ? palette.trim : palette.cloth, 0.5, 0.05,
    (j, p) => [j.hip, -(p.thighF + p.thighB) * 0.25 * j.cos]);
  const face = [
    headPart('face', look.skin),
    headPart(`marking-${look.marking}`),
    headPart(`eye-${look.eyeShape}`),
    headPart(`iris-${look.eyeShape}`, look.eyeColor),
  ];
  const hairFront = headPart(`hair-${look.hairStyle}`, look.hairColor);
  // Headwear goes over hair so every style fits under every hat.
  headPart(`hat-${cls}`, palette.cloth);
  headPart(`hattrim-${cls}`, palette.trim);
  /** One sword in a given hand. Position and angle only: scenes set the scale. */
  const sword = (hand: 'hand' | 'handB', angle: 'blade' | 'bladeB') => {
    const img = scene.add.image(0, 0, `wpn-${cls}`).setOrigin(cls === 'marksman' ? 0.2 : 0.14, 0.5);
    tinted.push([img, 0xffffff, `wpn-${cls}`]);
    order.push(img);
    placers.push((j) => img.setPosition(j[hand].x, j[hand].y)
      .setRotation(j[angle]).setScale(angle === 'blade' ? j.reach : j.reachB, 1));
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
  const farArm = [
    limb('forearm', shade(palette.cloth), 'elbowB', 'handB'),
    part('hand', shade(look.skin), 0.5, 0.5, (j) => [j.handB, 0], undefined, false),
  ];
  const weapon = sword('hand', 'blade');
  const weaponHome = order.length - 1;
  // Grip and guard showing at the scabbard's mouth while sheathed.
  const hilt = cls === 'katana' ? part('hilt-katana', 0xffffff, 0, 0.5, (j) => [{ x: j.hip.x + 8 * j.cos, y: j.hip.y - 2 }, j.cos < 0 ? 0.25 : -0.25]) : null;
  const nearArm = [limb('upperArm', palette.cloth, 'shoulder', 'elbow')];
  if (cls === 'twohand' || cls === 'halberd') part('pauldron', palette.trim, 0.5, 0.45, (j, p) => [j.shoulder, p.lean]);
  nearArm.push(
    limb('forearm', palette.cloth, 'elbow', 'hand'),
    part('hand', look.skin, 0.5, 0.5, (j) => [j.hand, 0], undefined, false),
  );
  const nearPiece = carried ? piece(carried.texture, 0xffffff) : null;

  const parts = scene.add.container(0, 0, order);
  let rearranged = false;
  /**
   * Redraws the layers for a turned body: the far-side limbs come forward, the cape
   * and hair cover the back, the face goes, and the weapon passes behind.
   */
  const layer = (j: Joints) => {
    const mirrored = j.cos < 0;
    const away = j.sin < -0.55;
    face.forEach((img) => img.setVisible(!away));
    const behind = !!j.sin && j.bladeDepth < -4;
    if (!mirrored && !away && !behind) {
      if (rearranged) order.forEach((img, i) => parts.moveTo(img, i));
      rearranged = false;
      return;
    }
    const list = [...order];
    const move = (imgs: (Phaser.GameObjects.Image | null)[], before: () => number) => {
      const found = imgs.filter((img): img is Phaser.GameObjects.Image => !!img);
      found.forEach((img) => list.splice(list.indexOf(img), 1));
      list.splice(before(), 0, ...found);
    };
    if (mirrored) {
      move(nearLeg, () => list.indexOf(farLeg[0]));
      move(nearArm, () => list.indexOf(farUpper));
      move([farUpper, ...farArm], () => list.length);
    }
    if (away) {
      move([cape], () => list.indexOf(face[0]));
      move([hairBack], () => list.indexOf(hairFront) + 1);
    }
    if (behind) move([weapon], () => list.indexOf(torso[0]));
    list.forEach((img, i) => parts.moveTo(img, i));
    rearranged = true;
  };

  // A damped spring: loose things lag behind the body, overshoot and settle.
  const drag = { angle: 0, velocity: 0, frame: 0, lean: 0 };
  const apply = (pose: Pose, frame = 0, speed = 0): Joints => {
    const grip = cls === 'marksman' ? (pose.pull > 0.05 ? 4 + pose.pull * 15 : null) : (GRIP[cls] ?? null);
    // Punches need both arms free.
    const free = pose.shoulderB > 1.2 || pose.elbowB > 1.4 || pose.draw > 0.5;
    const joints = solve(pose, look, free ? null : grip);
    for (const place of placers) place(joints, pose);
    layer(joints);
    if (offhand) sheathe(pose.stow > 0.5, joints.neck);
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
    if (cape) cape.rotation = (0.12 + Math.max(0, pose.lean) + drag.angle * 1.5 + Math.sin(frame / 12) * 0.07) * joints.cos;
    return joints;
  };
  const mounted = (m: Mount, neck: Point, lean: number, cos = 1) => ({
    x: neck.x + (m.x * Math.cos(lean) - m.y * Math.sin(lean)) * cos,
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
      const from = mounted(mount, j.neck, pose.lean, j.cos);
      const along = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
      const turn = Math.atan2(Math.sin(along - from.rotation), Math.cos(along - from.rotation));
      img.setPosition(from.x + (hand.x - from.x) * t, from.y + (hand.y - from.y) * t)
        .setRotation(from.rotation + turn * t);
      // Behind the body at rest, in front of the hand once drawn.
      parts.moveTo(img, t > 0.5 ? order.indexOf(img) : behind);
    }
    if (t > 0.5) {
      const at = mounted(weaponRest, j.neck, pose.lean, j.cos);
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
