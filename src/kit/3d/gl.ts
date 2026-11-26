// The WebGL2 fragment runner: one full-screen fragment shader drawn on a WebGL2 canvas (preserveDrawingBuffer),
// which the Stage then lays under the scene's 2D canvas. Programs are compiled once per canvas and key.
// Pass the time as a uniform (seconds into the scene), never a clock, so every frame stays a pure function of
// the frame number. Headless Chrome needs a GL backend: render with --gl=angle.
type Entry = { gl: WebGL2RenderingContext; prog: WebGLProgram; locs: Map<string, WebGLUniformLocation | null> };
const CACHE = new WeakMap<HTMLCanvasElement, Map<string, Entry>>();

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

export type Uniforms = Record<string, number | number[]>;

/** draw `frag` over the whole canvas with these uniforms (numbers and vec2/3/4 as arrays) */
export function drawFrag(cv: HTMLCanvasElement, key: string, frag: string, uniforms: Uniforms) {
  let per = CACHE.get(cv);
  if (!per) {
    per = new Map();
    CACHE.set(cv, per);
  }
  let e = per.get(key);
  if (!e) {
    const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false })!;
    if (!gl) throw new Error('WebGL2 not available (render with --gl=angle)');
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    e = { gl, prog, locs: new Map() };
    per.set(key, e);
  }
  const { gl, prog, locs } = e;
  gl.useProgram(prog);
  gl.viewport(0, 0, cv.width, cv.height);
  for (const [name, v] of Object.entries(uniforms)) {
    if (!locs.has(name)) locs.set(name, gl.getUniformLocation(prog, name));
    const l = locs.get(name)!;
    if (l === null) continue;
    if (typeof v === 'number') gl.uniform1f(l, v);
    else if (v.length === 2) gl.uniform2fv(l, v);
    else if (v.length === 3) gl.uniform3fv(l, v);
    else if (v.length === 4) gl.uniform4fv(l, v);
  }
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.finish();
}
