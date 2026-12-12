/* Adnan Browser — 4K animasyonlu arka planlar.
   Hepsi WebGL ile çalışır: ekran çözünürlüğünden bağımsız, 4K'da da keskin.
   Video dosyası indirilmez, uygulama boyutu artmaz, internet gerekmez.

   Kullanım:
     const bg = createBackdrop(canvas);
     bg.set('aurora');            // sahne seç
     bg.quality('ultra');         // low | normal | ultra (piksel oranı)
     bg.pause() / bg.resume();

   Sahneler: aurora, nebula, mesh, grid, particles, waves, matrix, aurora-red
   Hiçbiri döngüde takılmaz: her karede requestAnimationFrame ile çizilir,
   pencere gizlenince (visibilitychange) kendiliğinden durur. */
(function (root) {
  'use strict';

  const VERT = `
    attribute vec2 p;
    void main() { gl_Position = vec4(p, 0.0, 1.0); }
  `;

  /* Her sahne: fragment shader gövdesi. Ortak değişkenler:
     u_res (çözünürlük), u_time (saniye), u_mouse (0..1), u_hue (ana renk kayması) */
  const SCENES = {
    aurora: {
      name: 'Kuzey Işıkları',
      body: `
        float noise(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float smoothNoise(vec2 p){
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(noise(i), noise(i + vec2(1,0)), u.x),
                     mix(noise(i + vec2(0,1)), noise(i + vec2(1,1)), u.x), u.y);
        }
        float fbm(vec2 p){
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 5; i++) { v += a * smoothNoise(p); p *= 2.0; a *= 0.5; }
          return v;
        }
        void main(){
          vec2 uv = gl_FragCoord.xy / u_res.xy;
          vec2 p = uv * vec2(3.0, 2.0);
          float t = u_time * 0.08;
          float n = fbm(p + vec2(t, -t * 0.6) + fbm(p * 1.7 - t * 0.3));
          float band = smoothstep(0.25, 0.95, n + uv.y * 0.35);
          vec3 c1 = vec3(0.05, 0.55, 0.75);   // turkuaz
          vec3 c2 = vec3(0.45, 0.12, 0.85);   // mor
          vec3 c3 = vec3(0.05, 0.85, 0.55);   // yeşil
          vec3 col = mix(c1, c2, smoothstep(0.2, 0.8, uv.x + sin(t) * 0.2));
          col = mix(col, c3, band * 0.55);
          col *= band * 0.9 + 0.12;
          col += vec3(0.02, 0.03, 0.06);
          gl_FragColor = vec4(col, 1.0);
        }`
    },
    nebula: {
      name: 'Nebula',
      body: `
        float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float noise(vec2 p){
          vec2 i = floor(p), f = fract(p);
          vec2 u = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
        }
        void main(){
          vec2 uv = (gl_FragCoord.xy - 0.5 * u_res.xy) / u_res.y;
          float t = u_time * 0.05;
          vec2 q = uv * 1.6;
          float f = 0.0, a = 0.5;
          for (int i = 0; i < 6; i++) { f += a * noise(q + t * (1.0 + float(i) * 0.3)); q *= 1.9; a *= 0.55; }
          float d = length(uv - vec2(sin(t) * 0.15, cos(t * 0.7) * 0.1));
          float core = smoothstep(0.85, 0.0, d) * 1.4;
          vec3 col = mix(vec3(0.06, 0.02, 0.12), vec3(0.55, 0.12, 0.45), f);
          col += vec3(0.95, 0.45, 0.15) * core * f;
          col += vec3(0.2, 0.35, 0.9) * pow(f, 3.0) * 1.2;
          // yıldızlar
          vec2 sp = uv * 90.0;
          float st = step(0.9975, hash(floor(sp))) * (0.6 + 0.4 * sin(u_time * 3.0 + hash(floor(sp)) * 40.0));
          col += vec3(st);
          gl_FragColor = vec4(col * 0.9, 1.0);
        }`
    },
    mesh: {
      name: 'Akışkan Renk',
      body: `
        vec3 pal(float t){ return 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + t)); }
        void main(){
          vec2 uv = gl_FragCoord.xy / u_res.xy;
          float t = u_time * 0.12;
          vec2 p = uv * 3.0;
          float a = sin(p.x * 1.3 + t) + sin(p.y * 1.7 - t * 1.3);
          float b = sin((p.x + p.y) * 0.9 + t * 0.7) + cos(length(p - 1.5) * 2.0 - t);
          vec3 col = pal(a * 0.15 + b * 0.1 + uv.y * 0.25);
          col *= 0.55;
          col += pow(max(0.0, sin(a + b + t) ), 8.0) * 0.25;
          gl_FragColor = vec4(col, 1.0);
        }`
    },
    grid: {
      name: 'Neon Izgara',
      body: `
        void main(){
          vec2 uv = (gl_FragCoord.xy - 0.5 * u_res.xy) / u_res.y;
          float t = u_time * 0.6;
          vec2 p = uv;
          p.y += 0.42;
          float z = 1.0 / max(0.06, p.y);
          vec2 g = vec2(p.x * z, z + t);
          vec2 grid = abs(fract(g * vec2(1.0, 0.6)) - 0.5);
          float line = smoothstep(0.48, 0.5, max(grid.x, grid.y));
          float fade = smoothstep(1.4, 0.05, abs(p.y));
          vec3 col = vec3(0.9, 0.1, 0.2) * line * fade * 1.6;
          col += vec3(0.25, 0.05, 0.35) * fade * 0.35;
          col += vec3(0.02, 0.02, 0.05);
          gl_FragColor = vec4(col, 1.0);
        }`
    },
    particles: {
      name: 'Parçacık Ağı',
      body: `
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float dots(vec2 uv, float scale, float t){
          vec2 g = uv * scale;
          vec2 i = floor(g), f = fract(g);
          float d = 1e9;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 o = vec2(float(x), float(y));
            vec2 r = o + vec2(hash(i + o), hash(i + o + 3.7)) * 0.9;
            r.y += sin(t + hash(i + o) * 6.28) * 0.15;
            d = min(d, length(f - r));
          }
          return smoothstep(0.12, 0.0, d);
        }
        void main(){
          vec2 uv = gl_FragCoord.xy / u_res.xy;
          float t = u_time * 0.5;
          float a = dots(uv, 26.0, t);
          float b = dots(uv + 0.013, 44.0, t * 1.3);
          vec3 col = vec3(0.15, 0.7, 0.95) * a + vec3(0.9, 0.2, 0.4) * b * 0.7;
          col += vec3(0.03, 0.04, 0.07);
          gl_FragColor = vec4(col, 1.0);
        }`
    },
    waves: {
      name: 'Dalgalar',
      body: `
        void main(){
          vec2 uv = gl_FragCoord.xy / u_res.xy;
          float t = u_time * 0.4;
          vec3 col = vec3(0.02, 0.03, 0.07);
          for (int i = 0; i < 7; i++) {
            float fi = float(i);
            float y = 0.5 + 0.16 * sin(uv.x * (4.0 + fi) + t * (1.0 + fi * 0.3)) + 0.08 * sin(uv.x * 11.0 - t * 2.0 + fi);
            float d = abs(uv.y - y);
            col += vec3(0.1 + fi * 0.03, 0.55 - fi * 0.05, 0.85) * smoothstep(0.02, 0.0, d) * 0.9;
          }
          col += vec3(0.0, 0.05, 0.1) * (1.0 - uv.y);
          gl_FragColor = vec4(col, 1.0);
        }`
    },
    matrix: {
      name: 'Kod Yağmuru',
      body: `
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          vec2 uv = gl_FragCoord.xy / u_res.xy;
          float cols = 110.0;
          float x = floor(uv.x * cols);
          float speed = 0.25 + hash(vec2(x, 1.0)) * 0.9;
          float y = fract(uv.y + u_time * speed * 0.35 + hash(vec2(x, 7.0)));
          float trail = pow(1.0 - y, 8.0);
          float on = step(0.15, hash(vec2(x, floor((uv.y + u_time * speed) * 30.0))));
          vec3 col = vec3(0.15, 1.0, 0.45) * trail * on;
          col += vec3(0.0, 0.04, 0.02);
          gl_FragColor = vec4(col * 0.85, 1.0);
        }`
    },
    'bullet': {
      name: 'Mermi & Kan',
      body: `
        // Ekranın içinde seken mermiler: her mermi kendi yönünde gider, kenara
        // çarpınca seker, ara sıra kan lekesi bırakır. Hepsi shader içinde,
        // CPU'ya yük binmez.
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float sdSeg(vec2 p, vec2 a, vec2 b){
          vec2 pa = p - a, ba = b - a;
          float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
          return length(pa - ba * h);
        }
        // sekme: ucgen dalgasi
        float bounce(float x){ float f = fract(x); return f < 0.5 ? f * 2.0 : 2.0 - f * 2.0; }
        void main(){
          vec2 uv = gl_FragCoord.xy / u_res.xy;
          float ar = u_res.x / u_res.y;
          vec2 p = vec2(uv.x * ar, uv.y);
          float t = u_time;

          // arka plan: koyu, hafif kirmizi vinyet
          vec3 col = vec3(0.045, 0.012, 0.015);
          col += vec3(0.14, 0.01, 0.02) * smoothstep(0.9, 0.0, length(p - vec2(ar * 0.5, 0.5)));

          // kan sicramalari (sabit yerlerde, cok hafif nefes alir)
          for (int i = 0; i < 9; i++) {
            float fi = float(i);
            vec2 c = vec2(hash(vec2(fi, 1.0)) * ar, hash(vec2(fi, 7.0)));
            float r = 0.012 + hash(vec2(fi, 3.0)) * 0.03;
            float d = length(p - c);
            float splat = smoothstep(r, r * 0.2, d) * (0.55 + 0.15 * sin(t * 0.6 + fi));
            col += vec3(0.62, 0.03, 0.05) * splat;
          }

          // mermiler
          for (int i = 0; i < 5; i++) {
            float fi = float(i);
            float sp = 0.32 + hash(vec2(fi, 11.0)) * 0.5;
            float phase = hash(vec2(fi, 5.0)) * 6.2831;
            // yatay: ekran icinde ileri geri, dikey: hafif egik
            float x = bounce(t * sp + phase) * ar;
            float y = 0.18 + hash(vec2(fi, 2.0)) * 0.64 + 0.12 * sin(t * sp * 1.3 + phase);
            vec2 head = vec2(x, y);
            // yon: bounce'un turevi
            float dir = fract(t * sp + phase) < 0.5 ? 1.0 : -1.0;
            vec2 tail = head - vec2(dir * 0.12, 0.0);
            float d = sdSeg(p, tail, head);
            float glow = smoothstep(0.006, 0.0, d);
            float trail = smoothstep(0.022, 0.0, d) * 0.35;
            col += vec3(1.0, 0.85, 0.55) * glow * 1.6;
            col += vec3(1.0, 0.35, 0.15) * trail;

            // sicrama: mermi ekranin ortasina yaklasinca kucuk kan
            float hit = smoothstep(0.55, 0.0, abs(y - 0.5)) * smoothstep(0.5, 0.0, abs(x - ar * 0.5));
            col += vec3(0.75, 0.02, 0.04) * hit * 0.12;
          }

          // film grain
          col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * 0.03;
          gl_FragColor = vec4(col, 1.0);
        }`
    },
    'aurora-red': {
      name: 'Ateş Hattı',
      body: `
        float noise(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float smoothNoise(vec2 p){
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(noise(i), noise(i + vec2(1,0)), u.x), mix(noise(i + vec2(0,1)), noise(i + vec2(1,1)), u.x), u.y);
        }
        float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * smoothNoise(p); p *= 2.1; a *= 0.5; } return v; }
        void main(){
          vec2 uv = gl_FragCoord.xy / u_res.xy;
          float t = u_time * 0.1;
          float n = fbm(uv * vec2(4.0, 2.2) + vec2(t, -t * 0.7));
          float glow = smoothstep(0.2, 1.0, n + (1.0 - uv.y) * 0.5);
          vec3 col = mix(vec3(0.06, 0.0, 0.02), vec3(0.95, 0.12, 0.18), glow);
          col += vec3(1.0, 0.55, 0.1) * pow(glow, 4.0) * 0.8;
          col *= 0.9;
          gl_FragColor = vec4(col, 1.0);
        }`
    }
  };

  const QUALITY = { low: 0.5, normal: 1.0, ultra: 2.0 };

  function createBackdrop(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return { ok: false, set() {}, quality() {}, pause() {}, resume() {}, list: Object.keys(SCENES) };

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    let program = null;
    let loc = {};
    let scene = 'aurora';
    let raf = 0;
    let running = true;
    let start = performance.now();
    let scale = 1;
    const mouse = { x: 0.5, y: 0.5 };

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('shader', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }

    function build(name) {
      const sc = SCENES[name] || SCENES.aurora;
      const frag = `
        precision highp float;
        uniform vec2 u_res;
        uniform float u_time;
        uniform vec2 u_mouse;
        ${sc.body}
      `;
      const vs = compile(gl.VERTEX_SHADER, VERT);
      const fs = compile(gl.FRAGMENT_SHADER, frag);
      if (!vs || !fs) return false;
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.warn('link', gl.getProgramInfoLog(p));
        return false;
      }
      if (program) gl.deleteProgram(program);
      program = p;
      gl.useProgram(program);
      const pos = gl.getAttribLocation(program, 'p');
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
      loc = {
        res: gl.getUniformLocation(program, 'u_res'),
        time: gl.getUniformLocation(program, 'u_time'),
        mouse: gl.getUniformLocation(program, 'u_mouse')
      };
      return true;
    }

    function resize() {
      const w = Math.max(1, Math.floor(canvas.clientWidth * scale));
      const h = Math.max(1, Math.floor(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      resize();
      if (!program) return;
      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform1f(loc.time, (now - start) / 1000);
      gl.uniform2f(loc.mouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    canvas.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / Math.max(1, r.width);
      mouse.y = 1 - (e.clientY - r.top) / Math.max(1, r.height);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
      else resume();
    });

    function pause() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
    function resume() {
      if (running) return;
      running = true;
      start = performance.now() - 1000;
      raf = requestAnimationFrame(frame);
    }

    build(scene);
    raf = requestAnimationFrame(frame);

    return {
      ok: true,
      list: Object.keys(SCENES),
      names: () => Object.fromEntries(Object.entries(SCENES).map(([k, v]) => [k, v.name])),
      set(name) {
        if (!SCENES[name]) return false;
        scene = name;
        start = performance.now();
        return build(name);
      },
      quality(q) {
        scale = QUALITY[q] || 1;
        resize();
      },
      pause,
      resume,
      get scene() { return scene; }
    };
  }

  root.createBackdrop = createBackdrop;
  root.BACKDROP_SCENES = SCENES;
  if (typeof module !== 'undefined' && module.exports) module.exports = { createBackdrop, SCENES };
})(typeof window !== 'undefined' ? window : globalThis);
