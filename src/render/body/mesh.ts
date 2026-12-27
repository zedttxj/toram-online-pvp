/** Draws a `Sheet` as a Mesh2D with its ink outline underneath. WebGL only. */
import * as Phaser from 'phaser';
import type { Sheet } from './geometry';

export type BodyMaterial = 'cloth' | 'skin' | 'leather' | 'metal';
const MATERIALS: BodyMaterial[] = ['cloth', 'skin', 'leather', 'metal'];
export const INK = 0x14121c;
const OUTLINE = 1.2;

/**
 * Flat white textures whose key tells the lighting shader the material, and whether
 * the piece joins the one under it (no seam shading between the two).
 */
export const meshKey = (material: BodyMaterial, join: boolean): string => `mesh-${material}${join ? '-join' : ''}`;

export function createMeshTextures(scene: Phaser.Scene, g: Phaser.GameObjects.Graphics): void {
  for (const m of MATERIALS) {
    for (const join of [false, true]) {
      const key = meshKey(m, join);
      if (scene.textures.exists(key)) continue;
      g.clear().fillStyle(0xffffff).fillRect(0, 0, 4, 4);
      g.generateTexture(key, 4, 4);
    }
  }
}

/**
 * Writes the sheet into the mesh as a strip of quads, in place. `grow` widens it on
 * every side, which is how the ink outline is made: the fill then covers its middle.
 */
function write(mesh: Phaser.GameObjects.Mesh2D, { left, right }: Sheet, grow: number): void {
  const rows = left.length;
  // The outline has one extra row beyond each end.
  const extra = grow > 0 ? 1 : 0;
  const total = rows + extra * 2;
  const v = mesh.vertices;
  v.length = total * 8;
  const row = (k: number, i: number, along: number) => {
    const l = left[i];
    const r = right[i];
    let ax = l.x - r.x;
    let ay = l.y - r.y;
    const across = Math.hypot(ax, ay);
    const scale = across > 0.01 ? grow / across : 0;
    ax *= scale;
    ay *= scale;
    let tx = 0;
    let ty = 0;
    if (along !== 0) {
      // Away from the neighboring row.
      const n = along < 0 ? i + 1 : i - 1;
      tx = l.x + r.x - left[n].x - right[n].x;
      ty = l.y + r.y - left[n].y - right[n].y;
      const length = Math.hypot(tx, ty) || 1;
      tx = (tx / length) * grow;
      ty = (ty / length) * grow;
    }
    const o = k * 8;
    v[o] = l.x + ax + tx; v[o + 1] = l.y + ay + ty; v[o + 2] = 0.5; v[o + 3] = 0.5;
    v[o + 4] = r.x - ax + tx; v[o + 5] = r.y - ay + ty; v[o + 6] = 0.5; v[o + 7] = 0.5;
  };
  if (extra) row(0, 0, -1);
  for (let i = 0; i < rows; i++) row(i + extra, i, 0);
  if (extra) row(total - 1, rows - 1, 1);

  const index = mesh.indices;
  const wanted = (total - 1) * 8;
  if (index.length === wanted) return;
  index.length = 0;
  for (let i = 0; i < total - 1; i++) {
    const k = i * 2;
    index.push(k, k + 1, k + 3, 0, k, k + 3, k + 2, 0);
  }
  // Each pair of triangles makes a quad, which batches together with ordinary sprites.
  // Separate triangle batches would cost a draw call at every change between mesh and sprite.
  mesh.buildOrderedIndices(1, true);
}

/** A mesh has no size of its own, so tell containers what its vertices cover. */
function measured(mesh: Phaser.GameObjects.Mesh2D): Phaser.GameObjects.Mesh2D {
  const matrix = new Phaser.GameObjects.Components.TransformMatrix();
  const parentMatrix = new Phaser.GameObjects.Components.TransformMatrix();
  const corner = new Phaser.Math.Vector2();
  mesh.getBounds = ((out: Phaser.Geom.Rectangle = new Phaser.Geom.Rectangle()) => {
    const v = mesh.vertices;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    mesh.getWorldTransformMatrix(matrix, parentMatrix);
    for (let i = 0; i < v.length; i += 4) {
      matrix.transformPoint(v[i], v[i + 1], corner);
      x0 = Math.min(x0, corner.x); y0 = Math.min(y0, corner.y);
      x1 = Math.max(x1, corner.x); y1 = Math.max(y1, corner.y);
    }
    return out.setTo(x0, y0, x1 - x0, y1 - y0);
  }) as Phaser.GameObjects.Mesh2D['getBounds'];
  return mesh;
}

export interface Skin {
  ink: Phaser.GameObjects.Mesh2D;
  fill: Phaser.GameObjects.Mesh2D;
  set(sheet: Sheet): void;
}

export function skin(scene: Phaser.Scene, material: BodyMaterial, color: number, join = false): Skin {
  const make = (key: string, tint: number) => {
    const mesh = measured(scene.add.mesh2d(0, 0, key, [], []));
    mesh.setTint(tint);
    return mesh;
  };
  const ink = make(meshKey(material, join), INK);
  const top = make(meshKey(material, true), color);
  return {
    ink,
    fill: top,
    set(sheet) {
      write(ink, sheet, OUTLINE);
      write(top, sheet, 0);
    },
  };
}
