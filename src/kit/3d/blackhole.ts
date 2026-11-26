// A ray-traced Schwarzschild black hole with a gold accretion disk: the example of a shader element.
// Units: the Schwarzschild radius r_s = 1. Each pixel's ray bends by the exact null-geodesic acceleration
// a = -1.5 h^2 r / |r|^5 (h = |r x v|), stepped up to 520 times; the thin disk (2.6 < r < 10) is lit with its
// Doppler shift g^3. Stars are fixed-size round points in screen space: the lens map's Jacobian (from dFdx/dFdy of
// the final ray direction) gives the pixel offset to each star, so strong lensing does not smear them into
// streaks, and stars fade where the map squeezes the sky (at the shadow's edge).
//
//   blackHole(gl, { t, az: 0.35 + 0.03 * t, el: 0.13, dist: 24 })     inside a scene with usesGL: true
//
// Colours are the house white and gold, nothing else; the frame is dithered so the dark sky does not band.
import { drawFrag } from './gl';
import { H, W } from './cam';

export type BlackHoleOpts = {
  /** seconds into the scene: turns the disk */
  t: number;
  /** camera azimuth and elevation (radians) and distance (in r_s), looking at the hole */
  az: number;
  el: number;
  dist: number;
  /** vertical field of view, degrees (28) */
  fovDeg?: number;
  /** 0..1, fades the whole picture in from black (1) */
  fade?: number;
  /** moves the hole sideways on screen, pixels (negative = left) (0) */
  shift?: number;
};

/** draw the black hole over the whole WebGL canvas */
export function blackHole(gl: HTMLCanvasElement, o: BlackHoleOpts) {
  const { az, el, dist } = o;
  const cam = [dist * Math.cos(el) * Math.sin(az), dist * Math.sin(el), dist * Math.cos(el) * Math.cos(az)];
  const f = cam.map((v) => -v / dist);
  const cr = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nz = (a: number[]) => {
    const l = Math.hypot(...a);
    return a.map((x) => x / l);
  };
  const r = nz(cr(f, [0, 1, 0]));
  const u = cr(r, f);
  drawFrag(gl, 'blackhole', BH_FRAG, {
    uRes: [W, H],
    uT: o.t,
    uCam: cam,
    uR: r,
    uU: u,
    uF: f,
    uTan: Math.tan((((o.fovDeg ?? 28) * Math.PI) / 180) / 2),
    uFade: o.fade ?? 1,
    uShift: o.shift ?? 0,
  });
}

export const BH_FRAG = `#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2 uRes; uniform float uT; uniform vec3 uCam; uniform vec3 uR; uniform vec3 uU; uniform vec3 uF; uniform float uTan;
uniform float uFade; uniform float uShift;
const vec3 WHITE = vec3(0.949, 0.929, 0.894);
const vec3 GOLD = vec3(0.831, 0.659, 0.294);
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }

vec3 starLayer(vec2 uv, float face, mat2 Jinv, float Sg, float thr, float seed, float gain){
  vec2 cell = floor(uv * Sg);
  float h = h31(vec3(cell, face * 17.0 + seed));
  if (h < thr) return vec3(0.0);
  vec2 jit = vec2(h31(vec3(cell, face + seed + 3.1)), h31(vec3(cell, face + seed + 7.7)));
  vec2 ctr = (cell + 0.3 + 0.4 * jit) / Sg;
  vec2 dpx = Jinv * (ctr - uv);            // offset to the star, in pixels
  float r2 = dot(dpx, dpx);
  float k = (h - thr) / (1.0 - thr);
  float b = gain * (0.25 + 0.75 * pow(k, 2.5));
  float sig = 0.62 + 0.5 * pow(k, 3.0);
  vec3 col = mix(WHITE, GOLD, step(0.86, h31(vec3(cell, face + seed + 9.3))) * 0.7);
  return col * b * exp(-r2 / (2.0 * sig * sig));
}

void main(){
  vec2 frag = gl_FragCoord.xy - vec2(uShift, 0.0);
  vec2 uv = (frag - 0.5 * uRes) / uRes.y;
  vec3 v = normalize(uF + uv.x * 2.0 * uTan * uR + uv.y * 2.0 * uTan * uU);
  vec3 p = uCam;
  vec3 hc = cross(p, v); float h2 = dot(hc, hc);
  vec3 col = vec3(0.0); float alpha = 0.0;
  const float RIN = 2.6; const float ROUT = 10.0;
  for (int i = 0; i < 520; i++){
    float r2 = dot(p, p); float r = sqrt(r2);
    float dt = clamp(0.045 * r, 0.008, 0.5);
    vec3 pp = p;
    v += -1.5 * h2 * p / (r2 * r2 * r) * dt;
    p += v * dt;
    if (dot(p, p) < 1.0){ alpha = 1.0; break; }
    if (pp.y * p.y < 0.0){
      float t = pp.y / (pp.y - p.y); vec3 q = mix(pp, p, t); float rq = length(q.xz);
      if (rq > RIN && rq < ROUT){
        float phi = atan(q.z, q.x);
        float om = sqrt(0.5 / (rq * rq * rq));
        float ph = phi - om * uT * 6.0;
        float tex = 0.55 + 0.45 * vnoise(vec2(rq * 3.2, ph * 5.0 + rq * 0.7)) * vnoise(vec2(rq * 9.0, ph * 11.0));
        float rings = 0.8 + 0.2 * sin(rq * 7.0 + 2.0 * vnoise(vec2(ph * 3.0, rq)));
        vec3 vel = sqrt(0.5 / rq) * normalize(vec3(-q.z, 0.0, q.x));
        vec3 n = -normalize(v);
        float g = 1.0 / (inversesqrt(1.0 - dot(vel, vel)) * (1.0 - dot(vel, n)));
        float heat = pow(RIN / rq, 1.6);
        float edge = smoothstep(RIN, RIN + 0.35, rq) * (1.0 - smoothstep(ROUT - 3.5, ROUT, rq));
        float I = 2.4 * heat * tex * rings * pow(g, 3.0) * edge;
        vec3 dc = mix(GOLD, WHITE, clamp(heat * g * 0.9, 0.0, 1.0)) * I;
        float da = clamp(edge * (0.55 + 0.45 * tex), 0.0, 1.0);
        col += (1.0 - alpha) * dc; alpha += (1.0 - alpha) * da;
        if (alpha > 0.985) break;
      }
    }
    if (r > 80.0) break;
  }
  // stars, as clean points (computed for every pixel so the derivatives stay valid)
  vec3 d = normalize(v);
  vec3 a = abs(d);
  vec2 suv; float face;
  if (a.x > a.y && a.x > a.z) { suv = d.yz / a.x; face = d.x > 0.0 ? 0.0 : 1.0; }
  else if (a.y > a.z) { suv = d.xz / a.y; face = d.y > 0.0 ? 2.0 : 3.0; }
  else { suv = d.xy / a.z; face = d.z > 0.0 ? 4.0 : 5.0; }
  vec2 du = dFdx(suv), dv = dFdy(suv);
  mat2 J = mat2(du, dv);
  float det = abs(determinant(J));
  float pix = 2.0 * uTan / uRes.y;           // unlensed size of a pixel on the sky
  float squeeze = det / (pix * pix);         // > 1: many sky cells per pixel
  float ok = (1.0 - smoothstep(2.0, 5.0, squeeze)) * step(1e-12, det) * (1.0 - smoothstep(0.02, 0.06, max(length(du), length(dv))));
  mat2 Jinv = inverse(J + mat2(1e-9, 0.0, 0.0, 1e-9));
  vec3 st = starLayer(suv, face, Jinv, 70.0, 0.93, 1.0, 1.15) + starLayer(suv, face, Jinv, 120.0, 0.9, 5.0, 0.45);
  col += (1.0 - alpha) * ok * st;
  col = 1.0 - exp(-col * 1.15);
  col *= uFade;
  col += (h21(gl_FragCoord.xy + uT * 61.0) - 0.5) / 160.0;
  fragColor = vec4(max(col, 0.0), 1.0);
}`;
