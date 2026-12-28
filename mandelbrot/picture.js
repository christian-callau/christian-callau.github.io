// Draws a part of the Mandelbrot set on the graphics card, which only counts with some seven digits: far too few to zoom
// in. So a single point, the reference, is followed with exact numbers, and for each pixel the card only follows how far it
// is from that one. Whenever a pixel is closer to zero than to the reference, it goes on from the start of the reference,
// which is zero as well. That keeps the differences small, and the picture right.
import { normal, step } from './precise.js';

const { min, max, round, ceil, sqrt, hypot } = Math;
const STEPS = { moving: 2000, still: 12000 }; // before a point counts as being on the edge
const PASSES = 8; // that are averaged into the final picture
const BUDGET = 10; // milliseconds for the card, per frame
const ROW = 1024; // places in a row of the texture with the reference

const corners = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1);
}`;

const colors = `#version 300 es
precision highp float;
precision highp sampler2D;

uniform sampler2D reference;
uniform int last;    // place of the reference
uniform int steps;
uniform vec2 centre; // seen from the reference
uniform vec2 middle; // of the picture, in pixels
uniform float pixel; // how wide one is
uniform float unit;  // the same for a pixel of the page, which can have several of the screen
uniform bool contours;
out vec4 color;

vec2 times(vec2 a, vec2 b) {
  return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}
vec2 at(int i) {
  return texelFetch(reference, ivec2(i % ${ROW}, i / ${ROW}), 0).xy;
}
float size(vec2 a) {
  return max(abs(a.x), abs(a.y));
}

void main() {
  vec2 c = centre + (gl_FragCoord.xy - middle) * pixel;
  vec2 z = vec2(0);       // the point
  vec2 away = vec2(0);    // from the reference
  vec2 slope = vec2(0);   // how z changes with c, for each unit
  vec2 pull = vec2(1, 0); // how z changes with where it starts: to nothing, if it is drawn into a cycle
  int i = 0;
  bool escaped = false;
  float light = 1.0;
  float n = 0.0;
  for (int k = 0; k < steps; k++) {
    slope = 2.0 * times(z, slope) + vec2(unit, 0);
    away = times(2.0 * at(i) + away, away) + c;
    i++;
    z = at(i) + away;
    if (dot(z, z) > 1e4) {
      escaped = true;
      n = float(k);
      break;
    }
    pull = 2.0 * times(z, pull);
    if (size(pull) < 1e-4) {
      light = 0.0;
      break;
    }
    if (i == last || size(z) < size(away)) {
      away = z;
      i = 0;
    }
  }

  if (escaped) {
    // How far the set is, in pixels of the page. Everything near it is white.
    float r = length(z);
    float far = 2.0 * r * log(r) / length(slope);
    light = 1.0 - tanh(min(far, 9.0));
    if (contours) {
      // A line wherever points need one more step to escape, unless they are too close together.
      float gap = far * 0.3466;
      float level = fract(n - log2(log(r)));
      float line = smoothstep(1.0, 0.25, min(level, 1.0 - level) * gap);
      light = max(light, line * smoothstep(2.0, 6.0, gap));
    }
  }
  color = vec4(vec3(light), 1);
}`;

const follow = (place, most) => {
  const path = [];
  for (let z = [0n, 0n]; path.length < 2 * most; z = step(z, place)) {
    const [x, y] = z.map(normal);
    path.push(x, y);
    if (x * x + y * y > 1e4) break;
  }
  return path;
};

// A view has its centre `at` an exact place, and is `wide` along the shortest side.
export const picture = (canvas) => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return null;

  let at; // the uniforms
  let sketched; // the quick picture, which can have fewer pixels
  let refined; // the final one, in the making
  const start = () => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, corners],
      [gl.FRAGMENT_SHADER, colors],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const names = ['last', 'steps', 'centre', 'middle', 'pixel', 'unit', 'contours'];
    at = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)]));
    [sketched, refined] = [0, 1].map(() => ({ texture: gl.createTexture(), buffer: gl.createFramebuffer() }));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); // for the reference
    gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
  };
  start();

  let view;
  let reference;
  let goal; // a place to use as the reference as soon as possible
  let contours = false;
  let share = 0.5; // of the pixels along each side, in a sketch
  let rows = 64; // of the final picture, in each frame
  let pass = 0;
  let row = 0;

  const fit = () => {
    const density = min(devicePixelRatio, 2);
    canvas.width = round(canvas.clientWidth * density);
    canvas.height = round(canvas.clientHeight * density);
    const kept = gl.getParameter(gl.TEXTURE_BINDING_2D);
    for (const { texture, buffer } of [sketched, refined]) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    }
    gl.bindTexture(gl.TEXTURE_2D, kept);
  };

  // The view seen from a place, and whether that is close enough to be exact.
  const from = (place) => place.at.map((v, i) => normal(view.at[i] - v));
  const isClose = (place) => hypot(...from(place)) < 200 * view.wide;
  const refer = () => {
    if (reference && reference !== goal && goal && isClose(goal)) reference = null;
    if (reference && isClose(reference)) return;
    reference = goal && isClose(goal) ? goal : { at: view.at };
    // The one in the middle of a copy comes back to zero, and from there it is all the same again.
    const path = follow(reference.at, (reference.period ?? STEPS.still) + 1);
    const data = new Float32Array(2 * ROW * ceil(path.length / 2 / ROW));
    data.set(path);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, ROW, data.length / 2 / ROW, 0, gl.RG, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.uniform1i(at.last, path.length / 2 - 1);
  };

  // Draws into a buffer, and gives how long that takes: reading a pixel waits until it is done.
  const draw = ({ buffer }, scale, steps, [x, y] = [0, 0]) => {
    const [width, height] = [canvas.width, canvas.height].map((v) => max(1, round(v * scale)));
    const side = min(canvas.clientWidth, canvas.clientHeight);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.viewport(0, 0, width, height);
    gl.uniform1i(at.steps, steps);
    gl.uniform2f(at.centre, ...from(reference));
    gl.uniform2f(at.middle, width / 2 + x, height / 2 + y);
    gl.uniform1f(at.pixel, view.wide / min(width, height));
    gl.uniform1f(at.unit, view.wide / side);
    gl.uniform1i(at.contours, contours);
    const before = performance.now();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return max(0.5, performance.now() - before);
  };
  const present = ({ buffer }, scale) => {
    const { width, height } = canvas;
    const [w, h] = [width, height].map((v) => max(1, round(v * scale)));
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, buffer);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.LINEAR);
  };

  // At once, with as many pixels as there is time for.
  const sketch = () => {
    if (!view || gl.isContextLost()) return;
    refer();
    [pass, row] = [0, 0];
    const time = draw(sketched, share, STEPS.moving);
    present(sketched, share);
    share = min(1, max(0.2, share * (0.7 + 0.3 * sqrt(BUDGET / time))));
  };
  // One more part of the final picture. It is drawn several times, a little to the side, for smooth edges.
  const refine = () => {
    if (!view || pass === PASSES || gl.isContextLost()) return false;
    gl.enable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.scissor(0, row, canvas.width, rows);
    gl.blendColor(0, 0, 0, 1 / (pass + 1));
    const time = draw(
      refined,
      1,
      STEPS.still,
      [(pass * 0.7549) % 1, (pass * 0.5698) % 1].map((v) => v - 0.5),
    );
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    row += rows;
    rows = ceil(min(canvas.height, max(8, rows * min(2, BUDGET / time))));
    if (row >= canvas.height) {
      present(refined, 1);
      [row, pass] = [0, pass + 1];
    }
    return true;
  };

  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    reference = null;
    start();
    fit();
    sketch();
  });

  return {
    fit,
    refine,
    show: (next) => {
      view = next;
      sketch();
    },
    aim: (place) => (goal = place),
    contour: (on) => {
      contours = on;
      sketch();
    },
  };
};
