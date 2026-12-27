/**
 * One pass over a whole character. `uColor` holds the flat albedo drawing and `uIds`
 * holds, for the same pixels, what each one is made of (red) and which body part it
 * belongs to (green, higher is nearer). All shading is worked out here from those two,
 * so nothing is painted into the textures. Positions are pixels, y upward.
 */
export const CHARACTER_FRAG = `
#pragma phaserTemplate(shaderName)
precision mediump float;
uniform sampler2D uColor;
uniform sampler2D uIds;
uniform vec2 uSize;
uniform float uScale;
uniform float uTime;
uniform float uFeet;
uniform float uAlpha;
uniform vec2 uKey;
uniform vec2 uBack;
uniform vec4 uRim;
uniform vec4 uLightPos[4];
uniform vec3 uLightColor[4];
uniform vec4 uGlow;
uniform vec4 uEnergy;
uniform float uElement;
uniform vec4 uImpact;
uniform vec3 uImpactColor;
uniform vec4 uFlash;
uniform vec4 uWash;
uniform float uJitter;
uniform vec4 uBounds;
varying vec2 outTexCoord;

// x: covered, y: material, z: part.
vec3 probe (vec2 p)
{
    vec4 t = texture2D(uIds, p / uSize);
    if (t.a < 0.5) return vec3(0.0, -1.0, -1.0);
    return vec3(1.0, floor(t.r / t.a * 255.0 / 32.0), floor(t.g / t.a * 255.0 / 5.0 + 0.5));
}

float hash (vec2 v)
{
    return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453);
}

// How much of the skill's energy shows at this pixel.
float pattern (vec2 p)
{
    vec2 q = p / uScale;
    if (uElement < 0.5) return smoothstep(0.55, 1.0, sin((q.y - uTime * 90.0) * 0.16));
    if (uElement < 1.5) return smoothstep(0.35, 1.0, sin(q.y * 0.19 - uTime * 14.0 + sin(q.x * 0.23 + uTime * 5.0) * 2.2));
    if (uElement < 2.5) {
        float row = floor(q.y / 5.0 + sin(q.x * 0.3) * 1.3);
        return step(0.84, hash(vec2(row, floor(uTime * 12.0))));
    }
    if (uElement < 3.5) return smoothstep(0.7, 1.0, sin(length(q - uSize / uScale * 0.5) * 0.22 - uTime * 10.0));
    return smoothstep(0.6, 1.0, sin(q.y * 0.45 + sin(q.x * 0.05 - uTime * 16.0) * 2.0));
}

void main ()
{
    float s = uScale;
    vec2 p = outTexCoord * uSize;
    // Most of the area is empty air around the character.
    if (p.x < uBounds.x || p.y < uBounds.y || p.x > uBounds.z || p.y > uBounds.w) {
        gl_FragColor = vec4(0.0);
        return;
    }
    if (uJitter > 0.0) p.x += (hash(vec2(floor(p.y / (14.0 * s)), floor(uTime * 30.0))) - 0.5) * 2.0 * uJitter * s;
    vec4 base = texture2D(uColor, p / uSize);
    vec3 me = probe(p);

    if (me.x < 0.5 || base.a < 0.02) {
        // Outside the body: the weapon's glow, and a halo while energy gathers.
        float blade = 0.0;
        float body = 0.0;
        if (uGlow.a > 0.0 || uEnergy.a > 0.0) {
            for (int i = 0; i < 8; i++) {
                float a = float(i) * 0.7853982;
                vec2 d = vec2(cos(a), sin(a)) * s;
                vec3 n = probe(p + d * 2.5);
                vec3 f = probe(p + d * 6.0);
                if (n.y > 5.5) blade += 0.2;
                if (f.y > 5.5) blade += 0.07;
                body += n.x * 0.09 + f.x * 0.05;
            }
        }
        float g = min(1.0, blade) * min(1.0, uGlow.a);
        float h = min(1.0, body) * uEnergy.a * (0.4 + 0.6 * pattern(p));
        vec4 halo = vec4(uGlow.rgb * g + uEnergy.rgb * h, max(g, h));
        gl_FragColor = (base + halo * (1.0 - base.a)) * uAlpha;
        return;
    }

    vec3 albedo = base.rgb / base.a;
    float lum = dot(albedo, vec3(0.299, 0.587, 0.114));
    float ink = 1.0 - step(0.13, lum);
    float mat = me.y;
    vec3 col = albedo;

    // Shadow color and highlight strength for each material.
    vec3 shadow = vec3(0.68, 0.66, 0.83);
    float shine = 0.13;
    if (mat > 0.5 && mat < 1.5) { shadow = vec3(0.89, 0.70, 0.70); shine = 0.10; }
    else if (mat > 1.5 && mat < 2.5) { shadow = vec3(0.62, 0.60, 0.80); shine = 0.10; }
    else if (mat > 2.5 && mat < 3.5) { shadow = vec3(0.50, 0.53, 0.74); shine = 0.55; }
    else if (mat > 3.5 && mat < 4.5) { shadow = vec3(0.60, 0.56, 0.68); shine = 0.26; }
    else if (mat > 5.5) { shadow = vec3(0.66, 0.70, 0.88); shine = 0.40; }

    if (ink < 0.5 && (mat < 4.5 || mat > 5.5)) {
        bool metal = mat > 2.5 && mat < 3.5;
        // The side of each part turned from the key light.
        vec3 away = probe(p - uKey * 4.5 * s);
        if (away.x < 0.5 || away.z < me.z - 0.5 || (metal && away.y != mat)) col *= shadow;
        // Contact shadow from something nearer, between this pixel and the light.
        vec3 over = probe(p + uKey * 5.0 * s);
        vec3 close = probe(p + uKey * 2.5 * s);
        if ((over.x > 0.5 && over.z > me.z + 0.5 && over.y != 5.0) || (close.x > 0.5 && close.z > me.z + 0.5 && close.y != 5.0)) col *= vec3(0.70, 0.66, 0.82);
        // The edge that faces it.
        // Thin weapon shafts would light up all over with the wider reach.
        vec3 toward = probe(p + uKey * (mat > 5.5 ? 2.4 : 3.6) * s);
        if (mat > 5.5) shine *= smoothstep(0.35, 0.75, lum);
        if (toward.x < 0.5 || toward.z < me.z - 0.5 || (metal && toward.y != mat)) col += vec3(1.0, 0.94, 0.82) * shine * (0.45 + 0.55 * albedo);
        // A band of light below the crown of the hair.
        if (mat > 1.5 && mat < 2.5) {
            vec3 high = probe(p + uKey * 9.0 * s);
            vec3 mid = probe(p + uKey * 6.0 * s);
            if (high.y != mat && mid.y == mat) col += vec3(0.20, 0.18, 0.22);
        }
        // Metal reflects in two tones, with a slow glint running across it.
        if (metal || mat > 5.5) {
            vec3 far = probe(p + uKey * 7.0 * s);
            if (far.z == me.z) col *= 0.92;
            float sweep = fract((p.x + p.y) / (130.0 * s) - uTime * 0.22);
            col += vec3(0.30) * smoothstep(0.90, 0.94, sweep) * (1.0 - smoothstep(0.94, 0.98, sweep));
        }
    }
    // Legs sit in the floor's shade.
    col *= mix(0.80, 1.0, smoothstep(0.0, 46.0 * s, p.y - uFeet));

    // Edge light from behind, just inside the ink so the outline stays dark.
    vec3 behind = probe(p + uBack * 3.8 * s);
    if (ink < 0.5 && mat != 5.0 && (behind.x < 0.5 || behind.z < me.z - 0.5)) {
        // Shafts and straps thinner than the rim would turn into rim all over.
        float thin = probe(p - uBack * 3.8 * s).x < 0.5 ? 0.0 : 1.0;
        float k = uRim.a * thin * (behind.x < 0.5 ? 1.0 : 0.3);
        col = mix(col, uRim.rgb, k);
    }

    // Light thrown by skills: a colored edge facing the source and a wash on the surface.
    vec3 thrown = vec3(0.0);
    for (int i = 0; i < 4; i++) {
        float power = uLightPos[i].w;
        if (power <= 0.0) continue;
        vec2 to = uLightPos[i].xy - p;
        float dist = max(length(to), 0.001);
        float fall = clamp(1.0 - dist / uLightPos[i].z, 0.0, 1.0);
        if (fall <= 0.0) continue;
        vec2 dir = to / dist;
        vec3 edge = probe(p + dir * 3.8 * s);
        float rim = edge.x < 0.5 ? 1.0 : (edge.z < me.z - 0.5 ? 0.6 : 0.0);
        vec3 deep = probe(p + dir * 8.0 * s);
        float side = deep.x < 0.5 || deep.z != me.z ? 1.0 : 0.0;
        float k = power * sqrt(fall);
        col = mix(col, uLightColor[i], clamp(rim * k, 0.0, 0.92) * (1.0 - 0.7 * ink));
        thrown += uLightColor[i] * (albedo * 0.7 + 0.12) * k * (0.28 + 0.34 * side);
    }
    // Capped, so several lights at once never flatten the surface colors.
    col += min(thrown, vec3(0.38)) * (1.0 - ink);

    // Lighter on the blade, so the weapon's shape stays readable.
    if (uEnergy.a > 0.0) col += uEnergy.rgb * uEnergy.a * pattern(p) * (ink > 0.5 ? 0.35 : mat > 5.5 ? 0.4 : 0.75);

    if (uImpact.w > 0.0) {
        float d = distance(p, uImpact.xy);
        float r = uImpact.z * s;
        float ring = 1.0 - smoothstep(0.0, 9.0 * s, abs(d - r));
        float core = 1.0 - smoothstep(0.0, r + 10.0 * s, d);
        col = mix(col, uImpactColor, clamp(ring * uImpact.w, 0.0, 1.0));
        col = mix(col, vec3(1.0), clamp(core * uImpact.w, 0.0, 1.0));
    }

    col = mix(col, col * uWash.rgb, uWash.a);
    col = mix(col, uFlash.rgb, uFlash.a);
    gl_FragColor = vec4(min(col, 1.0) * base.a, base.a) * uAlpha;
}
`;
