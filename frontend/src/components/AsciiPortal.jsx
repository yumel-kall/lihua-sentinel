import { useEffect, useRef } from "react";

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_scroll;
  uniform float u_offsetX;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      val += amp * noise(p);
      p = rot * p * 2.02;
      amp *= 0.5;
    }
    return val;
  }

  vec3 sanctuaryPalette(float t) {
    vec3 peach    = vec3(0.957, 0.596, 0.525);
    vec3 apricot  = vec3(0.992, 0.831, 0.698);
    vec3 pink     = vec3(0.984, 0.522, 0.741);
    vec3 lavender = vec3(0.824, 0.573, 0.949);

    t = fract(t);
    if (t < 0.25) return mix(peach, apricot, t * 4.0);
    if (t < 0.50) return mix(apricot, pink, (t - 0.25) * 4.0);
    if (t < 0.75) return mix(pink, lavender, (t - 0.50) * 4.0);
    return mix(lavender, peach, (t - 0.75) * 4.0);
  }

  vec3 starLayer(vec2 uv, float scale, float density, float speed, float glowAmt) {
    vec2 p = uv * scale;
    vec2 id = floor(p);
    vec2 f = fract(p) - 0.5;

    vec2 rnd = hash22(id);
    float seed = hash(id + 13.7);
    if (seed < density) return vec3(0.0);

    vec2 pos = (rnd - 0.5) * 0.72;
    float d = length(f - pos);
    float twinkle = 0.55 + 0.45 * sin(u_time * speed + seed * 62.8318);
    float core = smoothstep(0.085, 0.012, d);
    float halo = exp(-d * 18.0) * glowAmt;
    vec3 starCol = mix(vec3(1.0, 0.96, 0.98), sanctuaryPalette(seed * 3.1), 0.48);

    return starCol * (core + halo) * twinkle;
  }

  void main() {
    vec2 rawUv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
    float s = clamp(u_scroll, 0.0, 1.0);

    // 1. Bintang galaksi memenuhi 100% layar tanpa celah hitam
    float starZoom = 1.0 + s * 0.9;
    vec2 bgUv = rawUv / starZoom;
    float bgSpin = u_time * 0.012;
    vec2 rotBg = mat2(cos(bgSpin), -sin(bgSpin), sin(bgSpin), cos(bgSpin)) * bgUv;

    vec3 bgStars = vec3(0.0);
    bgStars += starLayer(rotBg + vec2(0.12, -0.07), 34.0, 0.915, 1.4, 0.16) * 0.55;
    bgStars += starLayer(rotBg + vec2(-0.34, 0.21), 19.0, 0.935, 2.0, 0.28) * 0.85;
    bgStars += starLayer(rotBg + vec2(0.55, 0.42), 11.0, 0.965, 2.6, 0.42) * 1.15;

    float galaxyBand = exp(-pow((rotBg.y + rotBg.x * 0.35) * 2.8, 2.0));
    float dustNoise = fbm(rotBg * 3.2 + vec2(u_time * 0.02, -u_time * 0.015));
    vec3 galaxyDust = sanctuaryPalette(dustNoise * 0.65 + rotBg.x * 0.2) * galaxyBand * dustNoise * 0.13;

    // 2. Black hole digeser secara internal lewat u_offsetX
    vec2 shiftedUv = rawUv - vec2(u_offsetX, 0.0);
    float zoom = 1.0 + pow(s, 1.35) * 3.8;
    vec2 uv = shiftedUv / zoom;

    float r = length(uv);
    float angle = atan(uv.y, uv.x);
    float horizon = 0.345;

    float warp = 0.085 / max(r, 0.16);
    float swirlA = angle + warp * 1.4 - u_time * 0.16;
    float swirlB = angle - warp * 0.9 - u_time * 0.11;

    vec2 flowA = vec2(cos(swirlA), sin(swirlA)) * (r * 3.1) + vec2(u_time * 0.06, -u_time * 0.04);
    vec2 flowB = vec2(cos(swirlB), sin(swirlB)) * (log(max(r, 0.08)) * 2.1 + 1.8) + vec2(-u_time * 0.04, u_time * 0.05);

    float plasmaA = fbm(flowA * 1.4);
    float plasmaB = fbm(flowB * 1.65 + plasmaA * 1.25);
    float filaments = smoothstep(0.24, 0.92, plasmaA * 0.52 + plasmaB * 0.62);

    float ringBand = exp(-pow((r - horizon - 0.09) * 5.0, 2.0));
    float outerAura = exp(-pow((r - horizon - 0.19) * 2.6, 2.0)) * 0.45;

    float tilt = -0.18;
    float ct = cos(tilt);
    float st = sin(tilt);
    vec2 diskUv = mat2(ct, -st, st, ct) * uv;
    diskUv.y *= 4.4;
    float dr = length(diskUv);
    vec2 dNorm = diskUv / max(dr, 0.001);
    float dSpin = u_time * 0.32;
    vec2 dRot = mat2(cos(dSpin), -sin(dSpin), sin(dSpin), cos(dSpin)) * dNorm;
    float dNoise = fbm(dRot * 2.4 + vec2(dr * 5.2, -dr * 3.4));
    float diskGlow = exp(-pow((dr - (horizon + 0.14)) * 6.0, 2.0)) * (0.3 + 0.72 * dNoise);
    diskGlow *= smoothstep(horizon * 0.95, horizon * 1.28, r);

    float photonRing = exp(-pow((r - horizon - 0.006) * 72.0, 2.0)) * 0.85;
    float innerGlow  = exp(-pow((r - horizon - 0.024) * 20.0, 2.0)) * 0.38;

    float doppler = 0.78 + 0.24 * cos(angle - 2.35);

    vec3 colHalo = sanctuaryPalette(angle / 6.28318 + u_time * 0.02 + plasmaA * 0.1);
    vec3 colDisk = sanctuaryPalette(atan(diskUv.y, diskUv.x) / 6.28318 + u_time * 0.025 + 0.18);
    vec3 colPhoton = mix(vec3(0.992, 0.86, 0.76), colHalo, 0.5);

    vec3 color = bgStars + galaxyDust;

    vec3 bhColor = vec3(0.0);
    bhColor += colHalo * (ringBand * (0.28 + 0.68 * filaments) + outerAura * filaments) * doppler;
    bhColor += colDisk * diskGlow * 0.72;
    bhColor += colPhoton * (photonRing + innerGlow * (0.65 + 0.35 * plasmaB));

    bhColor = bhColor / (1.0 + bhColor * 0.42);

    float holeMask = smoothstep(horizon - 0.01, horizon + 0.014, r);
    float innerStarLeak = smoothstep(0.45, 0.88, s) * 0.48;
    color = color * mix(innerStarLeak, 1.0, holeMask);

    float bhFade = 1.0 - smoothstep(0.68, 0.98, s);
    color += bhColor * holeMask * bhFade;

    float grain = (hash(gl_FragCoord.xy + fract(u_time) * 100.0) - 0.5) * 0.015;
    color = max(vec3(0.0), color + grain);

    gl_FragColor = vec4(color, 1.0);
  }
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("Shader compile error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function AsciiPortal({ scrollProgress = 0, offsetX = 0 }) {
  const canvasRef = useRef(null);
  const scrollRef = useRef(scrollProgress);
  const offsetRef = useRef(offsetX);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    offsetRef.current = offsetX;
  }, [offsetX]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", { alpha: false, antialias: true });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(program, "u_resolution");
    const timeLoc = gl.getUniformLocation(program, "u_time");
    const scrollLoc = gl.getUniformLocation(program, "u_scroll");
    const offsetLoc = gl.getUniformLocation(program, "u_offsetX");

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const resize = () => {
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      gl.viewport(0, 0, w, h);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId;
    const start = performance.now();

    const render = (now) => {
      const elapsed = (now - start) * 0.001;
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform1f(scrollLoc, scrollRef.current);
      gl.uniform1f(offsetLoc, offsetRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return <canvas ref={canvasRef} className="ascii-portal-canvas" />;
}
