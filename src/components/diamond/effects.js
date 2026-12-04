/**
 * Shaders for the footer diamond: the stone itself, and what its light does
 * to the page around it (a soft shadow, the rainbow caustic it projects, and
 * star-shaped sparkles on facets that catch a light).
 */

/** Where the studio's lights are, as seen from the stone (world space, y up, z towards the visitor). */
export const LIGHTS = [
  [-0.45, 0.75, 0.5],
  [0.55, 0.6, 0.55],
  [0.05, 1, 0.1],
  [-0.85, 0.3, -0.3],
  [0.8, 0.25, -0.35],
].map(([x, y, z]) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
});

const LIGHT_LIST = `vec3[5](${LIGHTS.map((l) => `vec3(${l.map((v) => v.toFixed(4)).join(", ")})`).join(", ")})`;

/**
 * The stone. A ray enters through the facet being drawn, bounces off the
 * pavilion (found in the back-face normal texture) and leaves through the
 * crown (the front-face normal texture), or out of the back. That is traced
 * six times, each with a slightly different refractive index, one per band of
 * the spectrum, so the light that comes back out is split into colour the
 * way a diamond splits it.
 *
 * A ray that leaves towards the visitor shows the studio the stone is lit by.
 * A ray that leaves through the back sees whatever is behind the stone, so
 * that share of the pixel is left transparent and the page shows through.
 * Output is premultiplied: colour is the light the stone adds, alpha how much
 * of the page it hides.
 */
export const GEM_FRAGMENT = /* glsl */ `
  uniform sampler2D uBack;
  uniform sampler2D uFront;
  uniform sampler2D uEnv;
  uniform float uIor;
  uniform float uDispersion;
  uniform float uClarity;
  uniform float uSheen;
  uniform float uFade;
  uniform vec2 uRes;
  uniform vec2 uThick;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vRim;

  const vec3 LIGHTS[5] = ${LIGHT_LIST};

  vec3 envColor(vec3 d) {
    vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
    return texture2D(uEnv, uv).rgb;
  }

  vec3 normalAt(sampler2D map, vec2 uv, vec3 fallback) {
    vec4 s = texture2D(map, uv);
    return s.a < 0.5 ? fallback : normalize(s.xyz * 2.0 - 1.0);
  }

  vec2 screenStep(vec3 d) {
    return (viewMatrix * vec4(d, 0.0)).xy * uThick;
  }

  vec3 trace(vec3 view, vec3 normal, float ior, vec2 uv) {
    vec3 d = refract(view, normal, 1.0 / ior);
    vec2 o = screenStep(d);
    vec3 nb = normalAt(uBack, uv + o, -normal);
    vec3 exit = refract(d, -nb, ior);
    if (dot(exit, exit) > 0.0) return exit;

    d = reflect(d, nb);
    o += screenStep(d);
    vec3 nb2 = normalAt(uBack, uv + o, nb);
    if (dot(d, nb2) > 0.0) {
      exit = refract(d, -nb2, ior);
      if (dot(exit, exit) > 0.0) return exit;
      d = reflect(d, nb2);
      o += screenStep(d) * 0.7;
    }

    vec3 nf = normalAt(uFront, uv + o, normal);
    if (dot(d, nf) > 0.0) {
      exit = refract(d, -nf, ior);
      if (dot(exit, exit) > 0.0) return exit;
      d = reflect(d, nf);
    }
    return d;
  }

  // 0 is red, 1 is violet.
  vec3 spectrum(float t) {
    return clamp(vec3(1.5 - 3.0 * t, 1.5 - abs(3.0 * t - 1.5), 3.0 * t - 1.5), 0.0, 1.0);
  }

  // A light seen straight down a ray: the hard white flash of a facet.
  float glint(vec3 d) {
    float g = 0.0;
    for (int i = 0; i < 5; i++) g += pow(max(dot(d, LIGHTS[i]), 0.0), 360.0);
    return g;
  }

  // The studio, with a little more contrast, the way a stone photographs.
  vec3 room(vec3 d, float flash) {
    vec3 c = envColor(d) + glint(d) * flash;
    return pow(max(c, 0.0), vec3(1.25)) * 1.08;
  }

  void main() {
    vec3 view = normalize(vWorldPos - cameraPosition);
    vec3 normal = normalize(vWorldNormal);
    vec2 uv = gl_FragCoord.xy / uRes;

    vec3 light = vec3(0.0);
    vec3 weight = vec3(0.0);
    float through = 0.0;
    for (int i = 0; i < 6; i++) {
      float t = float(i) / 5.0;
      vec3 band = spectrum(t);
      vec3 d = trace(view, normal, uIor + uDispersion * (t - 0.5), uv);
      float back = 1.0 - smoothstep(-0.35, 0.05, d.z);
      light += room(d, 3.0) * (1.0 - back) * band;
      weight += band;
      through += back;
    }
    light /= weight;
    through = through / 6.0 * uClarity;

    vec3 mirror = reflect(view, normal);
    float fresnel = uSheen + (1.0 - uSheen) * pow(1.0 - max(dot(-view, normal), 0.0), 5.0);
    vec3 color = mix(light, room(mirror, 2.0), fresnel);
    float alpha = 1.0 - through * (1.0 - fresnel);

    // The cut lines catch a little light.
    float edge = 1.0 - smoothstep(0.0, fwidth(vRim) * 1.4, vRim);
    color += edge * 0.08;

    gl_FragColor = vec4(color * uFade, alpha * uFade);
    #include <colorspace_fragment>
  }
`;

export const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SHADOW_FRAGMENT = /* glsl */ `
  uniform float uAlpha;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float d = length(p);
    float a = smoothstep(1.0, 0.0, d);
    a = a * a * uAlpha;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

/**
 * The light that passes through the stone and lands on the page: a star of
 * sixteen rays with a ring of points, turning with the stone. Each colour
 * lands at a slightly different angle and distance, which splits the edges
 * of the rays into a spectrum.
 */
export const CAUSTIC_FRAGMENT = /* glsl */ `
  uniform float uSpin;
  uniform float uAlpha;
  uniform float uDark;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x) - uSpin;
    vec3 light = vec3(0.0);
    for (int k = 0; k < 3; k++) {
      float w = float(k) - 1.0;
      float sr = r * (1.0 - w * 0.06);
      float sa = a + w * 0.04 * r;
      // Thin rays, broken where the facets' beams cross, and two rings of points.
      float rays = pow(abs(cos(sa * 8.0)), 160.0) * smoothstep(0.66, 0.1, sr) * (0.55 + 0.45 * sin(sr * 38.0 + sa * 3.0));
      float inner = pow(abs(cos(sa * 16.0 + 0.4)), 160.0) * exp(-pow((sr - 0.4) * 16.0, 2.0)) * 1.5;
      float outer = pow(abs(cos(sa * 8.0 + 1.1)), 110.0) * exp(-pow((sr - 0.62) * 14.0, 2.0));
      light[k] = rays * 0.7 + inner + outer;
    }
    light += exp(-r * r * 160.0) * 0.35;
    // On the light page the white part disappears, so the colour carries it;
    // on a dark card the whole star shows.
    vec3 grey = vec3(dot(light, vec3(0.333)));
    vec3 colour = mix(grey + (light - grey) * 1.7, light, uDark);
    float alpha = clamp(max(colour.r, max(colour.g, colour.b)), 0.0, 1.0) * uAlpha;
    gl_FragColor = vec4(max(colour, 0.0) * uAlpha, alpha * mix(0.5, 0.85, uDark));
    #include <colorspace_fragment>
  }
`;

/** A sparkle: a bright point with long thin spikes, drawn where a facet catches a light. */
export const FLARE_VERTEX = /* glsl */ `
  attribute vec3 aCentre;
  attribute float aSize;
  attribute float aStrength;
  varying vec2 vUv;
  varying float vStrength;
  void main() {
    vUv = uv;
    vStrength = aStrength;
    vec4 centre = viewMatrix * vec4(aCentre, 1.0);
    centre.xy += position.xy * aSize;
    gl_Position = projectionMatrix * centre;
  }
`;

export const FLARE_FRAGMENT = /* glsl */ `
  uniform float uTwist;
  varying vec2 vUv;
  varying float vStrength;
  float spike(vec2 p, float thin, float reach) {
    return exp(-abs(p.y) * thin) * pow(max(1.0 - abs(p.x) * reach, 0.0), 3.0);
  }
  void main() {
    vec2 q = (vUv - 0.5) * 2.0;
    float c = cos(uTwist);
    float s = sin(uTwist);
    vec2 p = mat2(c, -s, s, c) * q;
    vec2 d = mat2(0.70710678, -0.70710678, 0.70710678, 0.70710678) * p;
    float r = length(q);
    float glow = spike(p, 70.0, 1.0) + spike(p.yx, 70.0, 1.0);
    glow += (spike(d, 110.0, 1.9) + spike(d.yx, 110.0, 1.9)) * 0.5;
    glow += exp(-r * r * 90.0) * 1.6 + exp(-r * r * 12.0) * 0.22;
    // The spikes split into colour further out, as they do through a lens.
    vec3 tint = 0.5 + 0.5 * cos(6.2831853 * (r * 1.6 + vec3(0.0, 0.33, 0.67)));
    vec3 colour = mix(vec3(1.0), tint, smoothstep(0.12, 0.75, r) * 0.7) * glow * vStrength;
    float alpha = clamp(glow * vStrength, 0.0, 1.0);
    gl_FragColor = vec4(colour, alpha * 0.85);
    #include <colorspace_fragment>
  }
`;
