import * as Phaser from 'phaser';
import type { Appearance } from '../core/appearance';
import type { ClassId, SubId } from '../core/types';
import { type HairLayer, hairOf } from '../data/hair';
import { faceKey } from '../textures/faceArt';
import { hairKey, ORIGINAL_HAIR } from '../textures/hairArt';
import { isWebGL, paint } from '../textures/paint';
import { PALETTES, type Palette } from '../textures/palettes';
import { readyPose } from './animation';
import { capeSheet, limbSpine, patch, ribbon, type Sheet, skirtSheet, torsoSpine } from './body/geometry';
import { type BodyMaterial, skin } from './body/mesh';
import { ARM, dress, type Dye, LEG, NECK, SET_ART, type Sleeve, TORSO } from './body/outfits';
import * as dualSword from './dualSword';
import { type Joints, type Point, type Pose, solve, SAYA_ANGLE, sayaMouth, sayaPoint } from './skeleton';
import { type Mount, subVisual } from './subVisuals';

/** Off-hand position behind the main hand, for two-handed weapons. */
const GRIP: Partial<Record<ClassId, number>> = { katana: 9, twohand: 11, halberd: 24, mage: 20, bowgun: 11 };
/** The head canvas and the pixel on it where the neck sits. */
const HEAD = { w: 80, h: 124, x: 40, y: 44, scale: 1.1 };

/** A textured sprite, or a piece of skin or cloth bent with the skeleton. */
export type BodyPart = Phaser.GameObjects.Image | Phaser.GameObjects.Mesh2D;

/** `?model=classic` shows the previous model, for comparison. Canvas always uses it: it can't draw meshes. */
export const refinedModel = (scene: Phaser.Scene): boolean =>
  isWebGL(scene) && new URLSearchParams(window.location.search).get('model') !== 'classic';

export interface Rig {
  parts: Phaser.GameObjects.Container;
  /** Part, its base color and its untinted texture key. */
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
  const order: BodyPart[] = [];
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
    part(key, tint, HEAD.x / HEAD.w, HEAD.y / HEAD.h, (j, p) => {
      const tilt = p.lean * 0.4 + p.chest * 0.6 + p.head;
      const rise = refinedModel(scene) ? 2.5 : 0;
      return [{ x: j.neck.x + Math.sin(tilt) * rise, y: j.neck.y - Math.cos(tilt) * rise }, tilt];
    }, refinedModel(scene) ? HEAD.scale * 0.93 : HEAD.scale);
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

  const refined = refinedModel(scene);
  const worn = dress(cls, look, palette);
  // There is always a top, legwear and boots.
  const chest = worn.chest!;
  const legs = worn.legs!;
  const feet = worn.boots!;
  const gloves = worn.gloves?.art ?? { bracer: null, glove: null };
  const top = chest.art;
  const dye = (d: Dye, from: Palette) => (typeof d === 'number' ? d : from[d]);
  /** The flat art of the classic model, which only class sets have. */
  const flat = SET_ART[chest.set].classic;
  /** A bending piece: its outline and fill join the draw order, and are re-shaped every frame. */
  const flesh = (material: BodyMaterial, color: number, shape: (j: Joints, p: Pose) => Sheet, join = false) => {
    const piece = skin(scene, material, color, join);
    // FighterView tints and restores these like any image; a Mesh2D has the same tint calls.
    const [ink, fill] = [piece.ink, piece.fill] as unknown as Phaser.GameObjects.Image[];
    tinted.push([ink, 0x14121c, piece.ink.texture.key], [fill, color, piece.fill.texture.key]);
    order.push(piece.ink, piece.fill);
    placers.push((j, p) => piece.set(shape(j, p)));
    return fill;
  };
  const faded = (color: number, far: boolean) => (far ? shade(color) : color);
  const leg = (far: boolean) => {
    const spine = (j: Joints) => (far ? limbSpine(j.hipB, j.kneeB, j.ankleB) : limbSpine(j.hipF, j.knee, j.ankle));
    const wear = (s: Sleeve, from: Palette) => flesh(s.material, faded(dye(s.dye, from), far), (j) => ribbon(spine(j), LEG, s.from, s.to, {
      side: 1, width: j.width * (far ? 0.92 : 1), pad: s.pad, flare: s.flare, capStart: s.from === 0, capEnd: s.to === 2,
    }));
    const { pants } = legs.art;
    const { boots } = feet.art;
    // Skin shows between short legwear and low boots.
    if (pants.to < boots.from) {
      flesh('skin', faded(look.skin, far), (j) => ribbon(spine(j), LEG, pants.to - 0.15, boots.from + 0.1, {
        side: 1, width: j.width * (far ? 0.92 : 1),
      }));
    }
    wear(pants, legs.palette);
    wear(boots, feet.palette);
    if (legs.art.greaves) limb('greave-refined', far ? shade(0xffffff) : 0xffffff, far ? 'kneeB' : 'knee', far ? 'ankleB' : 'ankle');
    part('boot-refined', far ? shade(0xffffff) : 0xffffff, 0.34, 0.38, (j) => {
      const [a, k] = far ? [j.ankleB, j.kneeB] : [j.ankle, j.knee];
      return [a, -Math.atan2(a.x - k.x, a.y - k.y) * 0.35];
    });
  };
  const armOf = (j: Joints, far: boolean) => (far ? limbSpine(j.shoulderB, j.elbowB, j.handB) : limbSpine(j.shoulder, j.elbow, j.hand));
  /** An arm turned toward the viewer is thicker. */
  const armWidth = (j: Joints, p: Pose, far: boolean) => j.width * (1 + 0.18 * Math.sin(far ? p.yawB : p.yaw)) * (far ? 0.9 : 1);
  /** A stretch of an arm: skin, with whatever sleeve covers that part of it. */
  const reachOf = (far: boolean, from: number, to: number) => {
    const span = (material: BodyMaterial, color: number, a: number, b: number, o: { pad?: number; flare?: number; capEnd?: boolean }) =>
      flesh(material, color, (j, p) => ribbon(armOf(j, far), ARM, a, b, { side: 1, width: armWidth(j, p, far), capStart: true, ...o }));
    span('skin', faded(look.skin, far), from, to, { capEnd: to === 2 });
    const s = top.sleeve;
    if (!s) return;
    const [a, b] = [Math.max(from, s.from), Math.min(to, s.to)];
    // Flare is a share of the whole sleeve, so a split sleeve doesn't flare twice.
    if (b > a) span(s.material, faded(dye(s.dye, chest.palette), far), a, b, { pad: s.pad, flare: b === s.to ? s.flare : 0 });
  };
  /** The forearm, hand and anything strapped to them. */
  const lowerArm = (far: boolean) => {
    if (gloves.bracer) limb(`bracer-${gloves.bracer}-refined`, far ? shade(0xffffff) : 0xffffff, far ? 'elbowB' : 'elbow', far ? 'handB' : 'hand');
    part('hand-refined', faded(gloves.glove ?? look.skin, far), 0.38, 0.5, (j) => {
      const [h, e] = far ? [j.handB, j.elbowB] : [j.hand, j.elbow];
      return [h, Math.atan2(h.y - e.y, h.x - e.x)];
    }, 1);
  };
  /** The far upper arm sits behind the body; its forearm crosses in front to reach the weapon. */
  const farForearm = () => {
    reachOf(true, 1, 2);
    lowerArm(true);
  };
  const nearArm = () => {
    reachOf(false, 0, 2);
    lowerArm(false);
  };
  const trunk = (j: Joints, p: Pose) => torsoSpine(j.hip, j.neck, p.lean * 0.4 - p.chest * 0.35);
  /** A turning chest shows narrower. */
  const girth = (j: Joints, p: Pose) => j.width * top.bulk * (1 - 0.18 * Math.min(1, Math.abs(p.twist)));
  const body = () => {
    flesh('skin', look.skin, (j, p) => ribbon(limbSpine(
      trunk(j, p)(0.86), j.neck, { x: j.neck.x + Math.sin(p.lean * 0.4 + p.chest * 0.6 + p.head) * 7, y: j.neck.y - Math.cos(p.lean * 0.4 + p.chest * 0.6 + p.head) * 7 },
    ), NECK, 0, 2, { side: -1, width: j.width, steps: 6 }));
    flesh('cloth', chest.palette.cloth, (j, p) => ribbon(trunk(j, p), TORSO, 0, 1, { side: -1, width: girth(j, p), capStart: true, steps: 11 }));
    for (const [lower, upper] of top.trim) {
      flesh('cloth', chest.palette.trim, (j, p) => patch(trunk(j, p), TORSO, -1, girth(j, p), lower, upper), true);
    }
    flesh('leather', dye(top.belt, chest.palette), (j, p) => ribbon(trunk(j, p), TORSO, 0.08, 0.24, { side: -1, width: girth(j, p), pad: 0.5, steps: 4 }));
    if (top.plate !== null) {
      part('plate-chest', dye(top.plate, chest.palette), 0.42, 0.5, (j, p) => {
        const at = trunk(j, p)(0.68);
        return [{ x: at.x + Math.cos(p.lean) * 2, y: at.y + Math.sin(p.lean) * 2 }, Math.atan2(at.dx, -at.dy)];
      });
      placers.push((j, p) => order.forEach((o) => {
        if (o.type === 'Image' && (o as Phaser.GameObjects.Image).texture.key === 'plate-chest') (o as Phaser.GameObjects.Image).setScale(girth(j, p), j.height);
      }));
    }
  };
  const drape = { trail: 0, swing: 0, wave: 0 };
  const skirtPiece = () => {
    const skirt = top.skirt;
    if (!skirt) return;
    flesh('cloth', dye(skirt.dye, chest.palette), (j, p) => {
      const at = trunk(j, p)(0.14);
      const half = girth(j, p);
      return skirtSheet({
        waist: [{ x: at.x + at.dy * 7.2 * half, y: at.y - at.dx * 7.2 * half }, { x: at.x - at.dy * 6.8 * half, y: at.y + at.dx * 6.8 * half }],
        legs: [[j.hipF, j.knee, j.ankle], [j.hipB, j.kneeB, j.ankleB]],
        length: skirt.length * j.height,
        flare: skirt.flare * j.width,
        hem: skirt.hem,
        trail: drape.trail * skirt.length * 0.35,
      });
    });
  };

  /** Armored classes wear steel at the shins and wrists; the rest wear leather there. */
  const plated = flat === 'sword' || flat === 'twohand' || flat === 'halberd';
  const bracer = flat === 'mage' ? null : plated ? 'bracer-metal' : 'bracer-leather';
  const dim = shade(0xffffff);
  const back = worn.back;
  const backFlat = back && SET_ART[back.set].classic;
  const capeArt = refined ? back?.art.cape ?? null : null;
  const hang = (j: Joints, p: Pose) =>
    capeSheet(j.neck, 0.45 + Math.max(0, p.lean) * 1.4, drape.swing, drape.wave, (capeArt?.length ?? 0) * j.height, j.width);
  const cape = capeArt
    ? flesh('cloth', dye(capeArt.dye, back!.palette), hang)
    : refined || !back?.art.cape ? null : part('cape', dye(back.art.cape.dye, back.palette), 0.8, 0,
      (j) => [j.neck, 0], backFlat === 'katana' ? 0.6 : 0.95);
  // A darker band along the hem.
  if (capeArt) {
    flesh('cloth', shade(dye(capeArt.dye, back!.palette)), (j, p) => {
      const { left, right } = hang(j, p);
      return { left: left.slice(-2), right: right.slice(-2) };
    }, true);
  }
  const scarfed = look.accessory === 'scarf';
  const scarf = look.trimDye ?? 0xc4364f;
  if (scarfed && refined) {
    // The tail hangs behind everything but streams further than a cape.
    flesh('cloth', shade(scarf), (j, p) => capeSheet(
      j.neck, 1.0 + Math.max(0, p.lean), drape.swing * 1.6, drape.wave * 1.4, 34 * j.height, j.width * 0.34,
    ));
  }
  const hair = hairOf(look.hairStyle, look.hairParts);
  const covered = !!worn.head?.art.covers;
  /** One hair piece, with its second color over it. */
  const tress = (layer: HairLayer) => {
    const id = hair[layer];
    if (id === 'none') return null;
    const original = ORIGINAL_HAIR.includes(id) && (layer === 'front' || layer === 'back');
    const key = hairKey(layer, id) + (covered && !original ? '~hat' : '');
    const inner = look.highlight === 'inner' && (layer === 'back' || layer === 'tail');
    const img = headPart(key, inner ? look.highlightColor : look.hairColor);
    const extra = look.highlight === 'tips' || look.highlight === 'streak'
      ? headPart(`${key}+${look.highlight}`, layer === 'back' || layer === 'tail' ? shade(look.highlightColor) : look.highlightColor)
      : null;
    return extra ? [img, extra] : [img];
  };
  /** Swings behind the body with the drag spring. */
  const behind = [...(tress('tail') ?? []), ...(tress('back') ?? [])];
  /** Marks where loose things on the back are stacked. */
  const hairEnd = order.length;
  if (refined) {
    reachOf(true, 0, 1);
    leg(true);
    leg(false);
  } else {
    // Far limbs are shaded so the two sides read apart.
    limb('upperArm', shade(chest.palette.cloth), 'shoulderB', 'elbowB');
    limb('thigh', 0x2b2a3c, 'hipB', 'kneeB');
    limb('shin', 0x353449, 'kneeB', 'ankleB');
    if (plated) limb('greave', dim, 'kneeB', 'ankleB');
    boot('ankleB', 'kneeB', 0x8f8f9c);
    limb('thigh', 0x3d3b55, 'hipF', 'knee');
    limb('shin', 0x4a4866, 'knee', 'ankle');
    if (plated) limb('greave', 0xffffff, 'knee', 'ankle');
    boot('ankle', 'knee', 0xffffff);
  }
  // Long enough to hold the blade, with its mouth just ahead of the hip.
  if (cls === 'katana') part('scabbard', 0xffffff, 0.88, 0.5, (j) => [j.hip, -0.25]);
  let skirt: Phaser.GameObjects.Image | null = null;
  if (refined) {
    body();
    skirtPiece();
  } else {
    const torso = [
      part(`torso-${flat}`, chest.palette.cloth, 0.5, 38 / 44, (j, p) => [j.hip, p.lean + p.chest * 0.6 * p.weighted]),
      part(`torsotrim-${flat}`, chest.palette.trim, 0.5, 38 / 44, (j, p) => [j.hip, p.lean + p.chest * 0.6 * p.weighted]),
    ];
    // A turning chest shows narrower.
    placers.push((j, p) => torso.forEach((img) => img.setScale(j.width * (1 - 0.18 * Math.min(1, Math.abs(p.twist))), j.height)));
    // The skirt hangs from the hips and sways with the legs.
    skirt = part(`skirt-${flat}`, flat === 'twohand' || flat === 'halberd' ? chest.palette.trim : chest.palette.cloth, 0.5, 0.05,
      (j, p) => [j.hip, -(p.thighF + p.thighB) * 0.25]);
  }
  if (scarfed) headPart('acc-scarf', scarf);
  // The original face has its mouth painted on; any other choice draws head and mouth apart.
  const plain = look.faceShape === 'standard' && look.nose === 'standard' && look.mouth === 'standard';
  if (refined && !plain) headPart(faceKey(look.faceShape, look.nose), look.skin);
  else headPart(refined ? 'face-refined' : 'face', look.skin);
  if (look.complexion !== 'clear') headPart(`complexion-${look.complexion}`);
  headPart(`marking-${look.marking}`);
  headPart(`eye-${look.eyeShape}`);
  headPart(look.irisStyle === 'standard' ? `iris-${look.eyeShape}` : `iris-${look.eyeShape}-${look.irisStyle}`, look.eyeColor);
  if (look.lashes !== 'none') headPart(`lash-${look.eyeShape}-${look.lashes}`);
  if (!plain) headPart(`mouth-${look.mouth}`);
  tress('side');
  tress('front');
  // Drawn over the bangs, as anime does, so an expression always reads.
  if (look.brows !== 'none') headPart(`brow-${look.brows}`, shade(look.hairColor));
  // Headwear goes over hair so every style fits under every hat.
  if (worn.head) {
    headPart(`hat-${worn.head.set}`, worn.head.palette.cloth);
    headPart(`hattrim-${worn.head.set}`, worn.head.palette.trim);
  }
  if (look.accessory !== 'none' && look.accessory !== 'scarf') headPart(`acc-${look.accessory}`);
  /** One sword in a given hand. Position and angle only: scenes set the scale. */
  const sword = (hand: 'hand' | 'handB', angle: 'blade' | 'bladeB') => {
    const img = scene.add.image(0, 0, `wpn-${cls}`).setOrigin(cls === 'marksman' || cls === 'bowgun' ? 0.2 : 0.14, 0.5);
    tinted.push([img, 0xffffff, `wpn-${cls}`]);
    order.push(img);
    placers.push((j, p) => img.setPosition(j[hand].x, j[hand].y).setRotation(p[angle]));
    return img;
  };
  /** A gauntlet follows its own forearm instead of the weapon angle. */
  const gauntlet = (hand: 'hand' | 'handB', elbow: 'elbow' | 'elbowB', tint: number) => {
    const img = scene.add.image(0, 0, 'wpn-knuckle').setOrigin(0.5, 0.5);
    paint(img, 'wpn-knuckle', tint);
    tinted.push([img, tint, 'wpn-knuckle']);
    order.push(img);
    placers.push((j) => img.setPosition(j[hand].x, j[hand].y)
      .setRotation(Math.atan2(j[hand].y - j[elbow].y, j[hand].x - j[elbow].x)));
    return img;
  };
  const fists = cls === 'knuckle';
  let offhand = dual ? sword('handB', 'bladeB') : null;
  /** One piece of a drawn pair; it lies along the forearm once in the hand. */
  const piece = (texture: string, tint: number) => {
    const img = scene.add.image(0, 0, texture);
    paint(img, texture, tint);
    tinted.push([img, tint, texture]);
    order.push(img);
    return img;
  };
  const farPiece = carried ? piece(carried.texture, shade(0xffffff)) : null;
  if (refined) farForearm();
  else {
    limb('forearm', shade(chest.palette.cloth), 'elbowB', 'handB');
    if (bracer) limb(bracer, dim, 'elbowB', 'handB');
    part('hand', shade(look.skin), 0.5, 0.5, (j) => [j.handB, 0]);
  }
  if (fists) offhand = gauntlet('handB', 'elbowB', shade(0xffffff));
  // The near gauntlet is added after the near hand, below, so it covers it.
  let weapon = fists ? null! : sword('hand', 'blade');
  const weaponHome = order.length - 1;
  // Grip and guard showing at the scabbard's mouth while sheathed.
  // The sliver of steel an iai draw shows between the scabbard's mouth and the guard.
  // An Image, not a Rectangle: the lighting and portraits read every part's texture.
  let steel: Phaser.GameObjects.Image | null = null;
  if (cls === 'katana') {
    steel = scene.add.image(0, 0, '__WHITE').setOrigin(0, 0.5).setTint(0xf2fbff).setVisible(false);
    order.push(steel);
    placers.push((j, p) => {
      const mouth = sayaMouth(j.hip);
      steel!.setPosition(mouth.x, mouth.y).setRotation(SAYA_ANGLE).setDisplaySize(Math.max(1, p.bare), 3)
        .setVisible(p.stow > 0.5 && p.bare > 0.5);
    });
  }
  const hilt = cls === 'katana' ? part('hilt-katana', 0xffffff, 0, 0.5, () => [{ x: 0, y: 0 }, SAYA_ANGLE]) : null;
  if (hilt) {
    placers.push((j, p) => {
      const at = sayaPoint(sayaMouth(j.hip), p.bare);
      hilt.setPosition(at.x, at.y);
    });
  }
  if (refined) {
    nearArm();
    if (top.pauldron) part('pauldron-refined', chest.palette.trim, 0.5, 0.42, (j, p) => [j.shoulder, p.lean * 0.6 + (p.shoulder - 0.4) * -0.25]);
  } else {
    limb('upperArm', chest.palette.cloth, 'shoulder', 'elbow');
    if (flat === 'twohand' || flat === 'halberd') part('pauldron', chest.palette.trim, 0.5, 0.45, (j, p) => [j.shoulder, p.lean]);
    limb('forearm', chest.palette.cloth, 'elbow', 'hand');
    if (bracer) limb(bracer, 0xffffff, 'elbow', 'hand');
    part('hand', look.skin, 0.5, 0.5, (j) => [j.hand, 0]);
  }
  if (fists) weapon = gauntlet('hand', 'elbow', 0xffffff);
  const nearPiece = carried ? piece(carried.texture, 0xffffff) : null;

  const parts = scene.add.container(0, 0, order as Phaser.GameObjects.Image[]);
  // A damped spring: loose things lag behind the body, overshoot and settle.
  const drag = { angle: 0, velocity: 0, frame: 0, lean: 0 };
  const apply = (pose: Pose, frame = 0, speed = 0): Joints => {
    const grip = cls === 'marksman' ? (pose.pull > 0.05 ? 4 + pose.pull * 15 : null) : (GRIP[cls] ?? null);
    // Punches need both arms free.
    const free = pose.shoulderB > 1.2 || pose.elbowB > 1.4 || pose.draw > 0.5;
    const joints = solve(pose, look, free ? null : grip, cls === 'twohand');
    drape.trail = drag.angle;
    drape.swing = drag.angle * 1.5 + Math.sin(frame / 12) * 0.05;
    drape.wave = frame / 9;
    for (const place of placers) place(joints, pose);
    // Scenes scale the weapon evenly, so depth only narrows it along its own length.
    weapon.scaleX = weapon.scaleY * joints.bladeScale;
    if (offhand && dual) sheathe(pose.stow > 0.5, joints.neck);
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
    // Twin tails hang either side of the head, so a full swing would pull the far one loose.
    for (const img of behind) img.rotation += drag.angle * (hair.tail === 'twin' && img.texture.key.startsWith('hairtail') ? 0.15 : 0.55);
    if (skirt) skirt.rotation += drag.angle * 0.35;
    // The cape streams back as the body leans into a run or lunge.
    if (cape && !refined) cape.rotation = 0.12 + Math.max(0, pose.lean) + drag.angle * 1.5 + Math.sin(frame / 12) * 0.07;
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
    const slot = hairEnd;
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
      parts.moveTo(img, t > 0.5 ? order.indexOf(img) : slot);
    }
    if (t > 0.5) {
      const at = mounted(weaponRest, j.neck, pose.lean);
      weapon.setPosition(at.x, at.y).setRotation(at.rotation);
      parts.moveTo(weapon, slot);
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
      swords.forEach((s) => parts.moveTo(s, hairEnd));
    } else {
      // Put them back where the draw order had them.
      swords.forEach((s) => parts.moveTo(s, order.indexOf(s)));
    }
  };
  apply(dual ? { ...readyPose(cls), ...dualSword.READY } : readyPose(cls));
  return { parts, tinted, cape, weapon, offhand, apply };
}
