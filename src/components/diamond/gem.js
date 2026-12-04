import * as THREE from "three";

/**
 * A round brilliant cut, built facet by facet (girdle radius 1, table up +Y).
 *
 * Every facet is flat and gets one normal, which is what makes the stone
 * scintillate: a whole facet flashes at once. The kite-shaped facets are kept
 * planar by placing their side points on the line between the kite's top and
 * bottom points.
 */
export function brilliantGeometry() {
  const N = 8;
  const TAU = Math.PI * 2;
  const tableR = 0.56;
  const girdle = 0.028; // half the girdle's height
  const crown = 0.33;
  const pavilion = 0.86;
  const half = Math.cos(Math.PI / N); // a side point seen from the kite's own plane

  const ring = (count, radius, y, offset = 0) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * TAU + offset;
      return new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius);
    });

  const yTable = girdle + crown;
  const starR = 0.77;
  const yStar = yTable + ((starR * half - tableR) / (1 - tableR)) * (girdle - yTable);
  const lowR = 0.24;
  const yLow = -girdle - pavilion * (1 - lowR * half);

  const T = ring(N, tableR, yTable);
  const S = ring(N, starR, yStar, Math.PI / N);
  const U = ring(N * 2, 1, girdle);
  const L = ring(N * 2, 1, -girdle);
  const Q = ring(N, lowR, yLow, Math.PI / N);
  const culet = new THREE.Vector3(0, -girdle - pavilion, 0);

  const facets = [];
  const at = (list, i) => list[(i + list.length) % list.length];
  facets.push(T.slice());
  for (let i = 0; i < N; i += 1) {
    facets.push([T[i], at(T, i + 1), S[i]]); // star
    facets.push([T[i], S[i], U[2 * i], at(S, i - 1)]); // bezel
    facets.push([S[i], U[2 * i], U[2 * i + 1]]); // upper girdle
    facets.push([S[i], U[2 * i + 1], at(U, 2 * i + 2)]);
    facets.push([L[2 * i], at(Q, i - 1), culet, Q[i]]); // pavilion main
    facets.push([Q[i], L[2 * i], L[2 * i + 1]]); // lower girdle
    facets.push([Q[i], L[2 * i + 1], at(L, 2 * i + 2)]);
  }
  for (let j = 0; j < N * 2; j += 1) {
    facets.push([U[j], at(U, j + 1), at(L, j + 1), L[j]]);
  }

  const positions = [];
  const normals = [];
  const rims = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();

  facets.forEach((points) => {
    const centre = points.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(points.length);
    const normal = new THREE.Vector3();
    for (let i = 0; i < points.length; i += 1) {
      a.subVectors(points[i], centre);
      b.subVectors(points[(i + 1) % points.length], centre);
      normal.add(a.clone().cross(b));
    }
    normal.normalize();
    // The stone is convex, so "outward" is simply away from the middle.
    const ordered = normal.dot(centre) < 0 ? points.slice().reverse() : points;
    if (normal.dot(centre) < 0) normal.negate();

    // A fan from the facet's centre: `rim` is 0 on the facet's real edges and
    // 1 in the middle, so the shader can draw the cut lines without also
    // drawing the fan's own spokes.
    for (let i = 0; i < ordered.length; i += 1) {
      const p = ordered[i];
      const q = ordered[(i + 1) % ordered.length];
      positions.push(centre.x, centre.y, centre.z, p.x, p.y, p.z, q.x, q.y, q.z);
      for (let k = 0; k < 3; k += 1) normals.push(normal.x, normal.y, normal.z);
      rims.push(1, 0, 0);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("aRim", new THREE.Float32BufferAttribute(rims, 1));
  // Centre the stone on its own height so it turns around its middle.
  geometry.translate(0, (pavilion - crown) / 2, 0);
  geometry.computeBoundingSphere();
  return geometry;
}

/** World-space normals, written to a texture once for the back faces and once for the front. */
export const NORMAL_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

export const NORMAL_FRAGMENT = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    gl_FragColor = vec4(normalize(vNormal) * 0.5 + 0.5, 1.0);
  }
`;

export const GEM_VERTEX = /* glsl */ `
  attribute float aRim;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vRim;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vRim = aRim;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/**
 * The stone. A ray enters through the facet being drawn, bounces off the
 * pavilion (found in the back-face normal texture), and leaves through the
 * crown (front-face normal texture). That is done six times with a slightly
 * different refractive index each, one per band of the spectrum, so the light
 * that comes back out is split into colour the way a real diamond splits it.
 */
export const GEM_FRAGMENT = /* glsl */ `
  uniform sampler2D uBack;
  uniform sampler2D uFront;
  uniform sampler2D uEnvA;
  uniform sampler2D uEnvB;
  uniform float uEnvMix;
  uniform float uIor;
  uniform float uDispersion;
  uniform vec2 uRes;
  uniform vec2 uThick;
  uniform vec3 uLights[3];
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vRim;

  vec3 envColor(vec3 d) {
    vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
    return mix(texture2D(uEnvA, uv).rgb, texture2D(uEnvB, uv).rgb, uEnvMix);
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

  // 0 is red, 1 is blue.
  vec3 spectrum(float t) {
    return clamp(vec3(1.5 - 3.0 * t, 1.5 - abs(3.0 * t - 1.5), 3.0 * t - 1.5), 0.0, 1.0);
  }

  float glint(vec3 d) {
    float g = 0.0;
    for (int i = 0; i < 3; i++) g += pow(max(dot(d, uLights[i]), 0.0), 220.0);
    return g;
  }

  void main() {
    vec3 view = normalize(vWorldPos - cameraPosition);
    vec3 normal = normalize(vWorldNormal);
    vec2 uv = gl_FragCoord.xy / uRes;

    vec3 inside = vec3(0.0);
    vec3 weight = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float t = float(i) / 5.0;
      vec3 band = spectrum(t);
      vec3 d = trace(view, normal, uIor + uDispersion * (t - 0.5), uv);
      inside += (envColor(d) + glint(d) * 2.2) * band;
      weight += band;
    }
    inside /= weight;

    vec3 mirror = reflect(view, normal);
    float fresnel = 0.17 + 0.83 * pow(1.0 - max(dot(-view, normal), 0.0), 5.0);
    vec3 color = mix(inside, envColor(mirror) + glint(mirror) * 1.5, fresnel);

    // The cut lines catch a little light.
    float edge = 1.0 - smoothstep(0.0, fwidth(vRim) * 1.4, vRim);
    color += edge * 0.14;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;
