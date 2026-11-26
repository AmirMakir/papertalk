// The camera. A pinhole camera that projects world points to stage pixels on the 1920×1080 frame.
// y is up. `orbit` is the usual way to place it: around a target, by azimuth, elevation and distance.
import { V3, add, cross, dot, mul, norm, sub } from './math';

export const W = 1920;
export const H = 1080;

export type CamOpts = {
  /** where the optical centre sits on screen (pixels); move it to put the subject left or right of centre */
  cx?: number;
  cy?: number;
  /** roll about the viewing axis, radians */
  roll?: number;
};

export class Camera {
  eye: V3;
  /** forward, right and up, unit vectors */
  f: V3;
  r: V3;
  u: V3;
  /** focal length in pixels */
  focal: number;
  cx: number;
  cy: number;
  constructor(eye: V3, target: V3, fovDeg: number, opts: CamOpts = {}) {
    this.eye = eye;
    this.f = norm(sub(target, eye));
    let r = norm(cross(this.f, [0, 1, 0]));
    let u = cross(r, this.f);
    const roll = opts.roll ?? 0;
    if (roll) {
      const c = Math.cos(roll), s = Math.sin(roll);
      const r2 = add(mul(r, c), mul(u, s));
      const u2 = add(mul(u, c), mul(r, -s));
      r = r2;
      u = u2;
    }
    this.r = r;
    this.u = u;
    this.focal = H / 2 / Math.tan((fovDeg * Math.PI) / 360);
    this.cx = opts.cx ?? W / 2;
    this.cy = opts.cy ?? H / 2;
  }
  /** [x, y, depth]; depth <= 0.05 means behind the camera */
  project(p: V3): [number, number, number] {
    const d = sub(p, this.eye);
    const z = dot(d, this.f);
    const zz = Math.max(z, 0.05);
    return [this.cx + (dot(d, this.r) * this.focal) / zz, this.cy - (dot(d, this.u) * this.focal) / zz, z];
  }
  /** pixels per world unit at a point */
  scaleAt(p: V3) {
    return this.focal / Math.max(0.05, dot(sub(p, this.eye), this.f));
  }
  /** unit vector from a point towards the eye */
  toEye(p: V3): V3 {
    return norm(sub(this.eye, p));
  }
}

/** Orbit camera: azimuth about y (0 = looking along -z), elevation above the xz plane, in degrees. */
export function orbit(target: V3, azDeg: number, elDeg: number, dist: number, fovDeg: number, opts: CamOpts = {}) {
  const az = (azDeg * Math.PI) / 180, el = (elDeg * Math.PI) / 180;
  const eye: V3 = [target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az)];
  return new Camera(eye, target, fovDeg, opts);
}
