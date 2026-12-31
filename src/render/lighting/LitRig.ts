import * as Phaser from 'phaser';
import { LIGHTING, MATERIAL } from '../../data/lighting';
import { session } from '../../core/session';
import { isWebGL } from '../../textures/paint';
import { THEMES } from '../../textures/backdrops';
import type { Rig } from '../rig';
import { joinsPrevious, materialOf } from './materials';
import { CHARACTER_FRAG } from './shader';

/** The area around a character that gets drawn and shaded, at scale 1. */
const BOX = { w: 400, h: 360 };
/** Its middle, above the feet. */
const MIDDLE = 55;
export const MAX_LIGHTS = 4;

/** A light in the same coordinates as the character's parent. */
export interface LocalLight {
  x: number;
  y: number;
  color: number;
  power: number;
  radius: number;
}

/** What changes from frame to frame. Every field may be left out. */
export interface LightState {
  lights?: LocalLight[];
  glow?: { color: number; strength: number };
  /** Takes over the arena's cool edge light from behind. */
  rim?: { color: number; strength: number };
  energy?: { color: number; amount: number; element: number };
  impact?: { x: number; y: number; radius: number; amount: number; color: number };
  flash?: { color: number; amount: number };
  wash?: number | null;
  jitter?: number;
  /** Height of the feet in the parent, when it isn't the rig's own position. */
  feet?: number;
  /** The rig itself is flipped to face left, so the lights on it must flip too. */
  mirrored?: boolean;
}

export interface Lit {
  /** What to put on screen: the shaded picture, or the plain rig without WebGL. */
  readonly view: Phaser.GameObjects.Image | Phaser.GameObjects.Container;
  readonly shaded: boolean;
  /** Call after posing or moving `rig.parts`. */
  render(state?: LightState): void;
}

export const lightingOn = (scene: Phaser.Scene): boolean =>
  isWebGL(scene) && new URLSearchParams(window.location.search).get('lighting') !== 'off';

const rgb = (c: number): [number, number, number] => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
let serial = 0;

/**
 * Shades a rig with the character shader. `rig.parts` leaves the display list and is
 * only drawn into textures; keep posing and placing it as before, and show `view`.
 * `scale` is the largest scale the rig will be shown at, so portraits stay sharp.
 */
export function lightRig(scene: Phaser.Scene, rig: Rig, scale = 1): Lit {
  if (!lightingOn(scene)) return { view: rig.parts, shaded: false, render: () => {} };
  // Large portraits are already sharp enough without supersampling.
  const fine = scale > 1.5 ? 1 : LIGHTING.supersample;
  /** Texture pixels per unit of the rig's parent, and per unit of the rig itself. */
  const pixels = scale * fine;
  const w = Math.ceil((BOX.w * pixels) / 2) * 2;
  const h = Math.ceil((BOX.h * pixels) / 2) * 2;
  const id = ++serial;
  const keys = [`lit-color-${id}`, `lit-ids-${id}`];
  const out = `lit-out-${id}`;
  const color = scene.textures.addDynamicTexture(keys[0], w, h)!;
  const ids = scene.textures.addDynamicTexture(keys[1], w, h)!;
  // Ids must never be blended between neighbors.
  ids.setFilter(Phaser.Textures.FilterMode.NEAREST);
  const parts = rig.parts;
  parts.removeFromDisplayList();

  const uniforms: Record<string, unknown> = {};
  // The shader draws into a texture of its own, so it runs once per texture pixel and the
  // supersampling smooths the shading as well as the drawing.
  const shader = scene.add.shader({
    name: 'CharacterLight',
    fragmentSource: CHARACTER_FRAG,
    setupUniforms: (set: (name: string, value: unknown) => void) => {
      for (const name in uniforms) set(name, uniforms[name]);
    },
  }, 0, 0, w, h, keys);
  shader.removeFromDisplayList();
  shader.setRenderToTexture(out);
  const quad = scene.add.image(0, 0, out);
  // A lost WebGL context empties the textures, and menu portraits are only drawn once.
  const renderer = scene.sys.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  const redraw = () => render(last);
  renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, redraw);
  quad.once(Phaser.GameObjects.Events.DESTROY, () => {
    renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, redraw);
    parts.destroy(true);
    shader.destroy();
    for (const key of [...keys, out]) if (scene.textures.exists(key)) scene.textures.remove(key);
  });

  const matrix = new Phaser.GameObjects.Components.TransformMatrix();
  const local = new Phaser.Math.Vector2();
  const bounds = new Phaser.Geom.Rectangle();
  const saved: [number, Phaser.TintModes][] = [];

  /** The same drawing again, each part painted flat with its material and depth. */
  const drawIds = () => {
    const list = parts.list as Phaser.GameObjects.Image[];
    let part = 0;
    list.forEach((img, i) => {
      const key = img.texture.key;
      if (!part || !joinsPrevious(key)) part++;
      // A Mesh2D has one tint; an Image reports its corners.
      saved[i] = [img.tintTopLeft ?? (img as unknown as Phaser.GameObjects.Mesh2D).tint, img.tintMode];
      const code = ((MATERIAL[materialOf(key)] * 32 + 16) << 16) | (Math.min(part, 50) * 5 << 8);
      img.setTint(code).setTintMode(Phaser.TintModes.FILL);
    });
    ids.clear().draw(parts).render();
    list.forEach((img, i) => img.setTint(saved[i][0]).setTintMode(saved[i][1]));
  };

  let last: LightState = {};
  const render = (state: LightState = {}) => {
    last = state;
    const alpha = parts.alpha;
    parts.setAlpha(1);
    // Where the middle of the body is, in the parent's coordinates.
    parts.getLocalTransformMatrix(matrix);
    matrix.transformPoint(0, -MIDDLE, local);
    // Line texture pixels up with screen pixels, so shading doesn't soften the drawing.
    const parent = quad.parentContainer;
    const [ox, oy, flip] = parent ? [parent.x, parent.y, Math.sign(parent.scaleX) || 1] : [0, 0, 1];
    const cx = (Math.round(ox + local.x * flip) - ox) * flip;
    const cy = Math.round(oy + local.y) - oy;
    quad.setPosition(cx, cy).setScale(1 / fine).setVisible(parts.visible);
    /** Parent coordinates to texture pixels, counted downward. */
    const toTexture = (x: number, y: number): [number, number] => [w / 2 + (x - cx) * fine, h / 2 + (y - cy) * fine];
    const { x, y, scaleX, scaleY } = parts;
    parts.setPosition(...toTexture(x, y)).setScale(scaleX * fine, scaleY * fine);
    color.clear().draw(parts).render();
    // What the parts cover, plus room for the glow around them.
    parts.getBounds(bounds);
    const pad = 12 * pixels;
    drawIds();
    parts.setPosition(x, y).setScale(scaleX, scaleY).setAlpha(alpha);

    /** The same for the shader, which counts upward. */
    const toPx = (px: number, py: number): [number, number] => {
      const [tx, ty] = toTexture(px, py);
      return [tx, h - ty];
    };
    const positions = new Array<number>(MAX_LIGHTS * 4).fill(0);
    const colors = new Array<number>(MAX_LIGHTS * 3).fill(0);
    (state.lights ?? []).slice(0, MAX_LIGHTS).forEach((l, i) => {
      positions.splice(i * 4, 4, ...toPx(l.x, l.y), l.radius * pixels, l.power * LIGHTING.skill);
      colors.splice(i * 3, 3, ...rgb(l.color));
    });
    const { glow, rim, energy, impact, flash, wash } = state;
    Object.assign(uniforms, {
      uColor: 0,
      uIds: 1,
      uSize: [w, h],
      uScale: pixels,
      uTime: scene.time.now / 1000,
      uFeet: toPx(parts.x, state.feet ?? parts.y)[1],
      uAlpha: alpha,
      // Key light from above and in front; rim from behind, both in the character's frame.
      uKey: [state.mirrored ? -0.55 : 0.55, 0.84],
      uBack: [state.mirrored ? 0.95 : -0.95, 0.31],
      uRim: rim ? [...rgb(rim.color), Math.min(1, Math.max(LIGHTING.rim, rim.strength))] : [...rgb(THEMES[session.theme].orb), LIGHTING.rim],
      'uLightPos[0]': positions,
      'uLightColor[0]': colors,
      uGlow: glow ? [...rgb(glow.color), glow.strength] : [0, 0, 0, 0],
      uEnergy: energy ? [...rgb(energy.color), energy.amount] : [0, 0, 0, 0],
      uElement: energy?.element ?? 0,
      uImpact: impact ? [...toPx(impact.x, impact.y), impact.radius, impact.amount * LIGHTING.impact] : [0, 0, 0, 0],
      uImpactColor: rgb(impact?.color ?? 0xffffff),
      uFlash: flash ? [...rgb(flash.color), flash.amount * LIGHTING.impact] : [0, 0, 0, 0],
      uWash: wash == null ? [1, 1, 1, 0] : [...rgb(wash), 0.85],
      uJitter: state.jitter ?? 0,
      uBounds: [bounds.x - pad, h - bounds.bottom - pad, bounds.right + pad, h - bounds.y + pad],
    });
    shader.renderImmediate();
  };
  return { view: quad, shaded: true, render };
}
