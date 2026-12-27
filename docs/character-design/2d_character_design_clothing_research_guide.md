# 2D Character Design & Clothing Research Guide

A practical guide to body shape, costume design, fabric folds, silhouette, and animation-aware clothing.

> **Project purpose:** Use 2D art principles to guide the game's character redesign: less block-like anatomy, better-fitting clothing, clearer silhouettes, and garments that appear to move naturally with the body.
>
> Prepared for the Toram Online-inspired PvP game development project.

## 1. The most important principles

### Build the body before dressing it
Clothing should be designed over a clear underlying body structure. If the torso, shoulders, hips, and limbs are only boxes, the clothes will inherit that blockiness.

### Think in volumes, not outlines
Treat the torso as a connected volume and limbs as tapered forms. Clothing must wrap around those volumes; it should not read as a flat rectangle pasted onto them.

### Silhouette comes before detail
A character should remain recognizable from its outer shape. Hair, sleeves, capes, armor, weapons, and accessories all contribute to that silhouette.

### Fabric has material-specific behavior
Heavy leather, stiff cloth, soft fabric, padded garments, and metal armor should not share identical folds, highlights, or deformation.

### Clothing must respond to pose and motion
Gravity, tension points, compression at joints, and character movement determine where folds form and how loose pieces trail.

**Project direction:** Do not model clothing as separate rigid boxes around a skeleton. Start with the body form, then design each garment as a shaped layer that fits or hangs from it.

## 2. Recommended reading

1. **[Fundamentals of 2D Game Art — Mai Huynh Thi Nguyen (PDF)](https://www.theseus.fi/bitstream/handle/10024/504796/Nguyen_Mai_Fundamentals_of_2D_Game_Art.pdf?isAllowed=y&sequence=2)**  
   A broad foundation for game-art visual language: character silhouette, shape language, proportion, value, color, and a staged character-art workflow.

2. **[Character Design — Sherm Cohen (PDF)](https://www.raatti.net/~raatti/books/drawing/cartooning_characterdesign.pdf)**  
   A practical character-design resource covering body construction, proportions, posture, props, and costumes. Its clothing guidance emphasizes preserving the roundness and construction of the body underneath.

3. **[Character Costume Design Concepts & Fold Shadows — Clip Studio TIPS](https://tips.clip-studio.com/en-us/articles/9630)**  
   Explains material and garment-cut differences, column folds, compression folds, stacking folds, and why tight clothing follows body direction while loose clothing is also affected by gravity.

4. **[Characters and their clothing — Sketchbook](https://www.sketchbook.com/blog/character-clothing)**  
   A concise guide to costume silhouette and fabric behavior, including tension points, simplifying garments into shapes, and how fabric reacts to gravity and movement.

## 3. How to understand clothing folds

Do not add random wrinkle lines. First identify what is holding, pulling, compressing, or hanging the fabric. Then choose only the folds that communicate the form.

| Fold type | Cause | Where to look |
|---|---|---|
| Column / hanging | Fabric hangs from support points under gravity. | Robes, skirts, loose sleeves. |
| Compression | Fabric bunches where the body bends. | Inside elbows, behind knees, waist bends. |
| Stacking | Fabric layers overlap or bunch. | Cuffs, belts, layered skirts, rolled sleeves. |
| Tension / stretch | Fabric is pulled between an anchor and a moving area. | Shoulders, elbows, knees, straps, tight clothing. |

### Material changes the shape

- **Stiff materials** tend to hold larger, sharper planes and have fewer broad wrinkles.
- **Soft or thin fabrics** tend to drape, overlap, and form more rounded folds.
- **Leather and padded garments** should communicate thickness and resistance differently from thin cloth.
- **Metal armor** should preserve its rigid plate shape. It should follow the skeleton through attachment points rather than stretch like cloth.

A useful art test is to draw the same pose wearing a fitted leather tunic, a loose cloth robe, and segmented metal armor. If all three have the same folds and silhouette, the material language is not clear enough.

## 4. Translating 2D principles into the game

### Body anatomy
Replace box-like torso and limb shapes with continuous, readable volumes. Pay particular attention to shoulders, elbows, hips, knees, wrists, ankles, and transitions between body parts.

### Skin
Treat exposed skin as part of the underlying body surface, not as disconnected blocks. Avoid gaps and abrupt intersections when the skeleton bends.

### Cloth
Fit garments over the body. Use skeleton-driven deformation at joints; add limited secondary motion only to loose hems, sleeves, straps, and capes.

### Armor
Use rigid or semi-rigid pieces attached to appropriate bones. Preserve plate shape and avoid stretching metal across joints; use overlapping plates where needed.

### Customization
Design garments as reusable layers with clear attachment points and consistent fit rules. Test different body proportions and outfit combinations early.

### Gameplay readability
Check front, side, back, and three-quarter views, plus small in-game scale. A beautiful concept drawing is not enough if the silhouette becomes muddy during combat.

## 5. Suggested art and engineering workflow

1. **Establish a neutral base body.** Create front, side, and back views with clear proportions. Validate the torso, shoulders, pelvis, limbs, hands, feet, and head before adding clothes.
2. **Create silhouette studies.** Design several outfit silhouettes for each class or weapon identity. Test readability as a solid dark shape before adding color or small details.
3. **Build garment layers.** Start with large forms: tunic, trousers, robe, coat, sleeves, boots, gloves, armor plates, belts, and accessories. Add seams and trim after fit and silhouette work.
4. **Define material rules.** Document which parts are cloth, leather, skin, hair, or metal, and how each should shade and deform.
5. **Skin and test deformation.** Bind flexible garments to the skeleton. Test run, jump, attack, evade, guard, cast, and landing poses.
6. **Add limited secondary motion.** Only after base deformation works, add small motion to loose cloth elements. Keep it performant; avoid full cloth simulation unless necessary.
7. **Validate in gameplay.** Review at actual camera distance, with weapons equipped, effects active, and multiple animation styles. Check clipping, silhouette, readability, and performance.

## 6. Character review checklist

- [ ] Does the torso have a clear chest, waist, and pelvis shape rather than one rectangular block?
- [ ] Do shoulders transition naturally into upper arms?
- [ ] Do elbows and knees bend without gaps, pinching, or obvious intersections?
- [ ] Do sleeves and trousers follow body volume without looking shrink-wrapped?
- [ ] Do loose garments hang from believable support points?
- [ ] Do different materials look and move differently?
- [ ] Does armor retain rigid plate forms while following the correct bones?
- [ ] Do clothing and accessories remain readable from gameplay camera distance?
- [ ] Do garments survive actual attack, dodge, guard, and casting animations?
- [ ] Can outfits be reused or customized without extensive per-animation fixes?

## 7. What to ask developers to produce

The goal is not simply “make everything more realistic.” It is to make stylized characters feel like coherent bodies wearing designed garments.

Ask for a small proof of concept before reworking every model:

- One neutral base body.
- One fitted outfit.
- One loose-cloth outfit.
- One armor set.
- Neutral, running, and attack poses for each relevant garment type.

Review that prototype before scaling the work across all characters. This should expose anatomy, fit, deformation, and material problems early without committing the project to a full character refactor prematurely.

## 8. Scope and implementation notes

- Treat this document as visual and technical guidance, not a demand for photorealism.
- Preserve the game's stylized anime/RPG direction.
- Prefer believable anatomy, coherent garment construction, readable silhouettes, and natural movement over unnecessary detail.
- Use skeletal deformation as the foundation. Add secondary motion selectively.
- Avoid full cloth simulation unless a specific garment genuinely needs it and performance testing supports it.
- Keep character readability and combat clarity as acceptance criteria, not just close-up appearance.

## Source note

This guide summarizes and synthesizes the linked educational resources; it does not reproduce their full text or artwork. Illustration principles should be adapted—not copied literally—for the game's rendering and animation pipeline.
