/* /galerie/: la Galerie (thread « Build an art gallery of all artwork », 2026-12-17).
   From the owner's pasted component gallery (pixel reveal, glass lens, scramble titles,
   detail sheet, mono HUD), reworked on the owner's notes on the prototype: "an infinite
   bento box where the images are not cropped but stacked together in their real sizes",
   "more preem cyberpunk", animated icons. Plain WebGL: no three.js, no React.

   The wall: masonry columns, every piece at its own aspect ratio, never cropped. It is
   infinite both ways: the columns repeat sideways, and each column loops on its own
   height. Odd columns travel a little faster (parallax). Drag, wheel, arrows; it drifts
   on its own when left alone, for 5 s at most; the lens lights turn only while the wall moves. Every piece is a file the site already ships (works.json);
   textures are shrunk to 360 px in the browser and dropped once off screen.
   Without WebGL, or for a keyboard/screen reader, the same works are a plain list of
   buttons (.gx-list). Reduced motion: no reveal, no drift, no lens drift, no inertia.
   French is baked in the page; ?lang=en|ar swaps the words from T below. Piece titles
   are French; in EN/AR a piece is named by its series and number. */
(() => {
  'use strict';
  const T = {
    fr: { works: (n) => `${n} œuvre${n > 1 ? 's' : ''}`, dense: 'Vue serrée', wide: 'Vue large', soundOn: 'Couper le son', soundOff: 'Activer le son',
      canvas: (t) => `Galerie, mur sans fin. Pièce au centre : ${t}. Flèches pour se déplacer, Entrée pour ouvrir.`,
      names: { tout: 'Tout', yasser: 'Yasser', kuro: 'Kūro', planches: 'Planches', fil: 'Le fil d’or', mercury: 'Mercury', affiches: 'Affiches' },
      lines: { yasser: 'Le fondateur, ses têtes, ses poses, ses tours.', kuro: 'Le chat noir du studio, juge de tout.', planches: 'Les planches des livres de la Librairie Lanterne.', fil: 'La bande dessinée et ses décors de nuit.', mercury: 'Mercury Retrograde, l’univers sombre.', affiches: 'Identités, affiches et print, aussi sur Behance.' } },
    en: { works: (n) => `${n} piece${n > 1 ? 's' : ''}`, dense: 'Dense view', wide: 'Wide view', soundOn: 'Sound off', soundOff: 'Sound on',
      canvas: (t) => `Gallery, endless wall. Centre piece: ${t}. Arrows to move, Enter to open.`,
      names: { tout: 'All', yasser: 'Yasser', kuro: 'Kūro', planches: 'Plates', fil: 'Golden thread', mercury: 'Mercury', affiches: 'Posters' },
      lines: { yasser: 'The founder: faces, poses, turnarounds.', kuro: 'The studio’s black cat, judge of everything.', planches: 'The plates from the Lantern Library books.', fil: 'The comic and its night scenes.', mercury: 'Mercury Retrograde, the dark universe.', affiches: 'Identities, posters and print, also on Behance.' } },
    ar: { works: (n) => `${n} عمل`, dense: 'عرض مكثّف', wide: 'عرض واسع', soundOn: 'إيقاف الصوت', soundOff: 'تشغيل الصوت',
      canvas: (t) => `المعرض، جدار بلا نهاية. القطعة في الوسط: ${t}. الأسهم للتنقل، Enter للفتح.`,
      names: { tout: 'الكل', yasser: 'ياسر', kuro: 'كورو', planches: 'اللوحات', fil: 'الخيط الذهبي', mercury: 'ميركوري', affiches: 'الملصقات' },
      lines: { yasser: 'المؤسس: وجوهه ووضعياته ودوراته.', kuro: 'قطّ الاستوديو الأسود، الحَكَم في كل شيء.', planches: 'لوحات كتب مكتبة الفانوس.', fil: 'القصة المصوّرة ومشاهدها الليلية.', mercury: 'ميركوري ريتروغراد، العالم المظلم.', affiches: 'هويات وملصقات ومطبوعات، وأيضاً على Behance.' } },
  };
  const qs = new URLSearchParams(location.search);
  const LANG = T[qs.get('lang')] ? qs.get('lang') : 'fr', L = T[LANG];
  const SERIES = [
    { id: 'tout', code: 'NL', tint: [0.055, 0.05, 0.06] },
    { id: 'yasser', code: 'YS', tint: [0.075, 0.045, 0.045] },
    { id: 'kuro', code: 'KR', tint: [0.04, 0.05, 0.085] },
    { id: 'planches', code: 'PL', tint: [0.07, 0.06, 0.04] },
    { id: 'fil', code: 'FO', tint: [0.065, 0.052, 0.035] },
    { id: 'mercury', code: 'MR', tint: [0.075, 0.035, 0.04] },
    { id: 'affiches', code: 'AF', tint: [0.04, 0.055, 0.065] },
  ].map((s) => ({ ...s, name: L.names[s.id], line: L.lines[s.id] || '' }));
  const sOf = (id) => SERIES.find((s) => s.id === id);
  const num = (it) => String(it.n).padStart(2, '0');
  const title = (it) => LANG === 'fr' ? it.t : `${L.names[it.s]} ${num(it)}`;
  const TEX_W = 360, SCR = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/_';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);
  const stage = $('.gx'), canvas = $('.gx-canvas'), labels = $('.gx-labels');
  const readT = $('.gx-read b'), readC = $('.gx-read i'), countEl = $('.gx-count');
  const detail = $('.gx-detail'), dImg = $('.gx-detail img'), dKick = $('.gx-kicker'), dTitle = $('.gx-dtitle'), dLine = $('.gx-dline');
  const list = $('.gx-list');

  let ALL = [], MIX = [], items = [], series = SERIES[0], GLOK = false;
  let W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  let dense = false, detailOpen = false, sfx = false;
  const base = [0.055, 0.05, 0.06], baseTo = base.slice();

  const rnd = (n) => { let o = ''; for (let i = 0; i < n; i++) o += SCR[(Math.random() * SCR.length) | 0]; return o; };
  const mod = (a, b) => ((a % b) + b) % b;
  const mob = () => W < 720;

  /* ---------- the bento: masonry columns, real aspect ratios, repeated until the wall overfills the screen both ways */
  let COLS = [], colW = 200, GAP = 10, PX = 1;
  function layout() {
    GAP = mob() ? 6 : 10;
    const target = mob() ? (dense ? 3 : 2) : (dense ? 9 : 6);
    colW = Math.floor((W - GAP * (target + 1)) / target);
    const nc = Math.max(target + 2, 3);
    PX = nc * (colW + GAP);
    COLS = Array.from({ length: nc }, (_, c) => ({ x: c * (colW + GAP), h: 0, tiles: [], sp: c % 2 ? 1.14 : 1 }));
    if (!items.length) return;
    const minH = H * 1.6;
    let k = 0, used = 0;
    const n = items.length;
    // deal items to the shortest column; keep dealing (repeats) until every item is out once and every column overfills
    while (used < n || COLS.some((c) => c.h < minH)) {
      const c = COLS.reduce((a, b) => (b.h < a.h ? b : a));
      const it = items[k % n];
      const h = Math.round(colW * it.h / it.w);
      c.tiles.push({ ix: k % n, y: c.h, h, seed: (k * 1.37 + 0.23) % 97 });
      c.h += h + GAP; k++; used++;
      if (k > n * 40) break;
    }
  }

  /* ---------- WebGL */
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false });
  const VQ = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FBG = `precision mediump float;uniform vec3 uBase;uniform vec2 uRes;uniform vec2 uCam;varying vec2 vUv;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float d=clamp(length(vUv-.5)*2.,0.,1.);vec3 c=uBase*(1.+.3*(1.-d));
vec2 g=mod(gl_FragCoord.xy+uCam*vec2(1.,-1.)*.35,vec2(48.));float l=step(g.x,1.)+step(g.y,1.);c+=vec3(.9,.65,.3)*min(l,1.)*.018;
c+=(h(gl_FragCoord.xy)-.5)*.014;gl_FragColor=vec4(c,1.);}`;
  // a tile: a rectangle in CSS px; the image fills it whole (it has the image's own shape, nothing is cropped)
  const VT = `attribute vec2 uv;uniform vec4 uR;uniform vec2 uRes;uniform float uS;varying vec2 vUv;varying vec2 vSize;
void main(){vec2 c=uR.xy+uR.zw*.5;vec2 P=c+(uv-.5)*uR.zw*uS;vUv=uv;vSize=uR.zw*uS;gl_Position=vec4(P.x/uRes.x*2.-1.,1.-P.y/uRes.y*2.,0.,1.);}`;
  const FT = `precision mediump float;uniform sampler2D uTex;uniform float uLoaded,uRev,uSeed,uHover;varying vec2 vUv,vSize;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 p=(vUv-.5)*vSize;vec2 hs=.5*vSize;float r=3.;vec2 q=abs(p)-(hs-r);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
float a=1.-smoothstep(-.8,.8,d);if(a<=.001)discard;
float gx=6.;vec2 g=vec2(gx,max(2.,floor(gx*vSize.y/vSize.x+.5)));vec2 cell=floor(clamp(vUv,0.,.999)*g);vec2 cu=(cell+.5)/g;
vec3 ink=vec3(.10,.09,.085);float off=uHover*2.2/vSize.x;
vec3 tc=ink;vec3 cc=ink;if(uLoaded>.5){tc=vec3(texture2D(uTex,vUv+vec2(off,0.)).r,texture2D(uTex,vUv).g,texture2D(uTex,vUv-vec2(off,0.)).b);cc=texture2D(uTex,cu).rgb;}
float th=h(cell+uSeed)*.92+.04;vec3 c;
if(th>uRev){c=ink;}else{float e=uRev-th;float m=step(e,.12)*(1.-smoothstep(.88,1.,uRev));vec3 glitch=mix(vec3(.94,.69,.35),vec3(.37,.89,.84),step(.5,h(cell+uSeed+3.)));
c=mix(tc,mix(cc*.85,glitch,.35),m);}
c*=1.-uHover*.10*step(.5,fract(gl_FragCoord.y/3.));c*=1.+.06*uHover;
vec2 ap=abs(p);vec2 e=hs-ap;float L=min(16.,min(vSize.x,vSize.y)*.18);
float br=(step(e.x,2.)*step(e.y,L)+step(e.y,2.)*step(e.x,L));c=mix(c,vec3(.94,.69,.35),min(br,1.)*(.18+.82*uHover)*step(.99,uRev));
gl_FragColor=vec4(c,a);}`;
  const FG = `precision mediump float;uniform sampler2D tS;uniform vec2 uRes;uniform float uTime,uVel;varying vec2 vUv;
float sb(vec2 p,vec2 b,float r){vec2 q=abs(p)-(b-r);return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec2 uv=vUv;vec2 px=uv*uRes;float md=min(uRes.x,uRes.y);float cr=.22*md;vec2 hb=.5*uRes;vec2 cp=px-hb;float s=sb(cp,hb,cr);float d=max(0.,-s);
float rim=.15*md*(1.+.3*smoothstep(.25,0.,uv.y));float t=clamp(1.-d/rim,0.,1.);
vec2 n=normalize(vec2(sb(cp+vec2(1,0),hb,cr)-sb(cp-vec2(1,0),hb,cr),sb(cp+vec2(0,1),hb,cr)-sb(cp-vec2(0,1),hb,cr))+1e-6);vec2 tg=vec2(-n.y,n.x);
vec2 ds=n*(t*t*rim*.42);float sp=t*t*t*.003*md+uVel*.004*md*length(cp)/md;vec3 c=vec3(0.);
for(int i=-2;i<=2;i++){vec2 o=tg*(float(i)*sp);vec2 k=vec2(uVel*2.,0.);c.r+=texture2D(tS,clamp((px-ds*1.06+o+k)/uRes,.001,.999)).r;c.g+=texture2D(tS,clamp((px-ds+o)/uRes,.001,.999)).g;c.b+=texture2D(tS,clamp((px-ds*.94+o-k)/uRes,.001,.999)).b;}
c/=5.;float an=atan((px.y-.5*uRes.y)/uRes.y,(px.x-.5*uRes.x)/uRes.x);float T=uTime;
float la=smoothstep(.32,.9,.5+.5*(.62*sin(2.*an+.55*T)+.38*sin(3.*an-.41*T+1.7)));
float lc=smoothstep(.32,.9,.5+.5*(.62*sin(2.*an-.47*T+2.3)+.38*sin(an-.33*T+4.1)));
float lm=smoothstep(.32,.9,.5+.5*(.62*sin(an+.38*T+4.6)+.38*sin(3.*an+.52*T+.9)));
float k2=clamp(min(min(uv.x,1.-uv.x)/.12,min(uv.y/.19,(1.-uv.y)/.09)),0.,1.);float m=pow(1.-k2,1.7);
vec3 Lc=vec3(.94,.69,.35)*la+vec3(.37,.89,.84)*lc*.8+vec3(.85,.25,.45)*lm*.55;c+=Lc*m*.26;
c*=.94+.06*step(.5,fract(gl_FragCoord.y/3.));c*=1.-.35*pow(length(uv-.5)*1.25,2.5);
gl_FragColor=vec4(c,1.);}`;

  function prog(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.bindAttribLocation(p, 0, v.includes('attribute vec2 uv') ? 'uv' : 'p');
    gl.linkProgram(p);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  let PB, PT, PG;
  if (gl) { try { PB = prog(VQ, FBG); PT = prog(VT, FT); PG = prog(VQ, FG); GLOK = true; } catch (e) { GLOK = false; } }
  if (!GLOK) { stage.classList.add('is-nogl'); boot(); return; }

  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  // the tiles' 0..1 square (top-left first: y grows down the page, as the rectangles do)
  const uvq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, uvq);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]), gl.STATIC_DRAW);
  let fbo, fbt;
  const params = (t) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  function size() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (fbt) gl.deleteTexture(fbt); if (fbo) gl.deleteFramebuffer(fbo);
    fbt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, fbt);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); params();
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fbt, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* ---------- textures: the shipped file, shrunk to 360 px on a dark card (cut-outs read on the night ground) */
  const tex = new Map();
  function want(it) {
    if (tex.has(it.f)) return tex.get(it.f);
    const rec = { t: null };
    tex.set(it.f, rec);
    const img = new Image(); img.decoding = 'async'; img.src = it.f;
    img.decode().then(() => {
      if (tex.get(it.f) !== rec) return;
      const w = Math.min(TEX_W, img.naturalWidth), h = Math.round(w * img.naturalHeight / img.naturalWidth);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.fillStyle = '#2C2824'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); params();
      rec.t = t;
    }).catch(() => {});
    return rec;
  }
  function drop(f) { const r = tex.get(f); if (r && r.t) gl.deleteTexture(r.t); tex.delete(f); }

  /* ---------- camera: position, velocity, input */
  let camX = 0, camY = 0, vx = 0, vy = 0, lastInput = performance.now() - 2200, hovered = null, vis = [], center = null;
  const seen = new Map();
  let drag = false, px0 = 0, py0 = 0, moved = 0, lastPX = 0, lastPY = 0, lastPT = 0;
  canvas.addEventListener('wheel', (e) => { if (detailOpen) return; e.preventDefault(); const k = e.deltaMode === 1 ? 16 : 1; vx += e.deltaX * k * 0.12; vy += e.deltaY * k * 0.12; if (e.shiftKey) { vx += e.deltaY * k * 0.12; vy -= e.deltaY * k * 0.12; } lastInput = performance.now(); }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => { if (detailOpen) return; drag = true; px0 = lastPX = e.clientX; py0 = lastPY = e.clientY; lastPT = performance.now(); moved = 0; vx = vy = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) {
      const dx = e.clientX - lastPX, dy = e.clientY - lastPY, now = performance.now(), dt = Math.max(1, now - lastPT);
      camX -= dx; camY -= dy; vx = -dx / dt * 16; vy = -dy / dt * 16;
      lastPX = e.clientX; lastPY = e.clientY; lastPT = now; moved = Math.max(moved, Math.hypot(e.clientX - px0, e.clientY - py0)); lastInput = now;
    }
    hovered = pick(e.clientX, e.clientY);
    canvas.style.cursor = drag ? 'grabbing' : hovered ? 'pointer' : 'grab';
  });
  canvas.addEventListener('pointerup', (e) => { if (!drag) return; drag = false; if (reduce) vx = vy = 0; if (moved < 6) { const p = pick(e.clientX, e.clientY); if (p) openDetail(p.ix); } });
  canvas.addEventListener('pointerleave', () => { hovered = null; });
  canvas.addEventListener('pointercancel', () => { drag = false; });
  function pick(x, y) { for (let i = vis.length - 1; i >= 0; i--) { const r = vis[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r; } return null; }

  /* ---------- sound: the original's square blips, off by default */
  let actx;
  function blip(f, force) {
    if (!sfx && !force) return;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = 'square'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(0.028, t + 0.005); g.gain.exponentialRampToValueAtTime(1e-4, t + 0.065);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.07); } catch (e) { /* no audio */ }
  }

  /* ---------- scramble: text settles letter by letter, the original's code titles */
  const scr = new WeakMap();
  function scramble(el, text, ms = 420) {
    if (reduce) { el.textContent = text; return; }
    const t0 = performance.now(), prev = scr.get(el); if (prev) cancelAnimationFrame(prev);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms), n = Math.floor(text.length * k);
      el.textContent = text.slice(0, n) + [...text.slice(n)].map((ch) => (ch === ' ' ? ' ' : SCR[(Math.random() * SCR.length) | 0])).join('');
      if (k < 1) scr.set(el, requestAnimationFrame(step)); else { el.textContent = text; scr.delete(el); }
    };
    scr.set(el, requestAnimationFrame(step));
  }

  /* ---------- frame */
  let t0 = performance.now(), last = t0, vel = 0, lastCenterKey = '', lt = 0;
  function frame(now) {
    if (document.hidden) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    let moving = false;
    for (let k = 0; k < 3; k++) base[k] += (baseTo[k] - base[k]) * 0.06;
    if (!drag) {
      camX += vx; camY += vy;
      const f = reduce ? 0 : Math.pow(0.9, dt * 60); vx *= f; vy *= f;
      // the idle drift: 2.2 s after the last input, for 5 s at most, then the wall holds still (every motion ends)
      const idle = now - lastInput;
      if (!reduce && !detailOpen && idle > 2200 && idle < 7200) { camY += 22 * dt; moving = true; }
    }
    if (drag || Math.abs(vx) + Math.abs(vy) > 0.05) moving = true;
    if (moving && !reduce) lt += dt;   // the lens lights turn only while the wall moves
    vel += (Math.min(1, Math.hypot(vx, vy) / 40) - vel) * 0.15;

    // which tiles are on screen
    vis = [];
    const pad = 60;
    for (let c = 0; c < COLS.length; c++) {
      const col = COLS[c];
      const x = mod(col.x - camX, PX) - (colW + GAP);
      for (const sx of [x, x + PX]) {
        if (sx > W || sx + colW < 0) continue;
        const oy = mod(camY * col.sp, col.h);
        for (const t of col.tiles) {
          for (let k = -1; k <= Math.ceil(H / col.h) + 1; k++) {
            const y = t.y - oy + k * col.h;
            if (y > H + pad || y + t.h < -pad) continue;
            vis.push({ x: sx + GAP / 2, y, w: colW, h: t.h, ix: t.ix, seed: t.seed, key: `${c}:${t.y}:${k}:${sx > x ? 1 : 0}` });
          }
        }
      }
    }
    // reveal: a tile that enters the screen dissolves in, cell by cell
    const keep = new Set();
    for (const r of vis) {
      keep.add(r.key);
      if (!seen.has(r.key)) seen.set(r.key, { t: now + Math.random() * 140, hov: 0 });
      const s = seen.get(r.key); r.rev = reduce ? 1 : Math.max(0, Math.min(1, (now - s.t) / 700));
      s.hov += ((hovered && hovered.key === r.key ? 1 : 0) - s.hov) * Math.min(1, dt * 14); r.hov = s.hov;
      want(items[r.ix]);
    }
    for (const k of [...seen.keys()]) if (!keep.has(k)) seen.delete(k);
    if (tex.size > 70) { const need = new Set(vis.map((r) => items[r.ix].f)); for (const f of [...tex.keys()]) if (!need.has(f)) drop(f); }

    // the piece nearest the centre names the readout
    let bd = 1e9; center = null;
    for (const r of vis) { const d = Math.hypot(r.x + r.w / 2 - W / 2, r.y + r.h / 2 - H / 2); if (d < bd) { bd = d; center = r; } }
    if (center && items[center.ix]) {
      const ck = center.key;
      if (ck !== lastCenterKey) {
        lastCenterKey = ck; const it = items[center.ix];
        scramble(readT, title(it)); readC.textContent = `${sOf(it.s).code} ${num(it)}`;
        canvas.setAttribute('aria-label', L.canvas(title(it))); blip(1400);
      }
    }

    // labels: the code of the hovered piece, at its corner
    const lb = labels.firstElementChild;
    if (hovered && vis.some((r) => r.key === hovered.key)) {
      const r = vis.find((v) => v.key === hovered.key), it = items[r.ix];
      lb.textContent = `${sOf(it.s).code} ${num(it)} · ${it.w}×${it.h}`;
      lb.style.transform = `translate3d(${(r.x + 6).toFixed(1)}px,${(r.y - 6).toFixed(1)}px,0) translateY(-100%)`; lb.style.opacity = '1';
    } else lb.style.opacity = '0';

    // draw: ground and tiles to the offscreen target, then the glass lens
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
    gl.useProgram(PB.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(PB.u.uBase, base); gl.uniform2f(PB.u.uRes, W, H); gl.uniform2f(PB.u.uCam, camX, camY); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(PT.p); gl.bindBuffer(gl.ARRAY_BUFFER, uvq); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const U = PT.u;
    gl.uniform2f(U.uRes, W, H); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.uTex, 0);
    for (const r of vis) {
      const rec = tex.get(items[r.ix].f);
      gl.bindTexture(gl.TEXTURE_2D, rec && rec.t ? rec.t : null);
      gl.uniform1f(U.uLoaded, rec && rec.t ? 1 : 0);
      gl.uniform4f(U.uR, r.x, r.y, r.w, r.h); gl.uniform1f(U.uS, 1 + 0.025 * r.hov);
      gl.uniform1f(U.uRev, r.rev); gl.uniform1f(U.uSeed, r.seed); gl.uniform1f(U.uHover, r.hov);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND);
    gl.useProgram(PG.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, fbt); gl.uniform1i(PG.u.tS, 0);
    gl.uniform2f(PG.u.uRes, W, H); gl.uniform1f(PG.u.uTime, reduce ? 0 : lt); gl.uniform1f(PG.u.uVel, reduce ? 0 : vel);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { size(); layout(); });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); requestAnimationFrame(frame); } });
  boot(() => { size(); layout(); requestAnimationFrame(frame); });

  /* ---------- UI (shared with the no-WebGL page) */
  function setSeries(id, silent) {
    series = sOf(id) || SERIES[0];
    items = series.id === 'tout' ? MIX : ALL.filter((it) => it.s === series.id);
    baseTo.splice(0, 3, ...series.tint);
    document.querySelectorAll('.gx-chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === series.id)));
    countEl.textContent = L.works(items.length);
    if (GLOK) { camX = 0; camY = 0; vx = vy = 0; seen.clear(); lastCenterKey = ''; layout(); }
    renderList();
    if (!silent) blip(520);
  }
  function renderList() {
    list.textContent = '';
    items.forEach((it, i) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'gx-li';
      const im = document.createElement('img'); im.src = it.f; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.width = it.w; im.height = it.h;
      const sp = document.createElement('span'); sp.textContent = title(it);
      b.append(im, sp); b.addEventListener('click', () => openDetail(i));
      li.appendChild(b); list.appendChild(li);
    });
  }
  let blocksT = [];
  // a piece has its own address (#ys-01, #kr-03…): opening one writes it, so the link can be shared; closing clears it
  const tag = (it) => `${sOf(it.s).code}-${num(it)}`.toLowerCase();
  const keep = (h) => { try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) { /* file:// or sandboxed frame */ } };
  function openDetail(i) {
    const it = items[i]; if (!it) return;
    keep('#' + tag(it));
    blocksT.forEach(clearTimeout); blocksT = [];
    dImg.src = it.f; dImg.alt = title(it); dImg.width = it.w; dImg.height = it.h;
    const s = sOf(it.s);
    dKick.textContent = `${s.code} ${num(it)} / ${String(ALL.filter((x) => x.s === it.s).length).padStart(2, '0')} · ${s.name} · ${it.w}×${it.h}`;
    dLine.textContent = s.line;
    detail.querySelectorAll('.gx-block').forEach((b) => { b.style.opacity = reduce ? '0' : '1'; if (!reduce) blocksT.push(setTimeout(() => { b.style.opacity = '0'; }, 220 + Math.random() * 650)); });
    detail.hidden = false; requestAnimationFrame(() => detail.classList.add('is-open'));
    detailOpen = true; detail.dataset.i = i; blip(440);
    scramble(dTitle, title(it), 520);
    detail.querySelector('.gx-close').focus();
  }
  function closeDetail() {
    detail.classList.remove('is-open'); detailOpen = false; keep('');
    setTimeout(() => { if (!detailOpen) detail.hidden = true; }, 260);
    const b = list.querySelectorAll('.gx-li')[+detail.dataset.i];
    if (b && !GLOK) b.focus(); else canvas.focus();
  }
  function step(d) { if (detailOpen) openDetail(mod(+detail.dataset.i + d, items.length)); }
  function setDense(v) {
    dense = v; const b = $('.gx-mode');
    b.setAttribute('aria-pressed', String(dense)); b.setAttribute('aria-label', dense ? L.wide : L.dense); b.title = dense ? L.wide : L.dense;
    if (GLOK) { const cx = camX / PX, cy = camY; layout(); camX = cx * PX; camY = cy; seen.clear(); }
    blip(330);
  }
  function words() {
    const r = document.documentElement; r.lang = LANG; r.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    if (LANG !== 'fr') document.querySelectorAll('[data-en]').forEach((n) => { const v = n.dataset[LANG]; if (v) n.textContent = v; });
    if (LANG !== 'fr') document.querySelectorAll('[data-en-aria]').forEach((n) => { const v = n.dataset[LANG + 'Aria']; if (v) n.setAttribute('aria-label', v); });
    const m = $('.gx-mode'); m.setAttribute('aria-label', L.dense); m.title = L.dense;
    const s = $('.gx-sfx'); s.setAttribute('aria-label', L.soundOff); s.title = L.soundOff;
    r.classList.remove('gx-wait');
  }
  function boot(then) {
    words();
    fetch('works.json').then((r) => r.json()).then((all) => {
      const per = {};
      ALL = all.map((it) => ({ ...it, n: (per[it.s] = (per[it.s] || 0) + 1) }));
      // « Tout » deals the series in turn (a Yasser, a Kūro, a plate…) so the wall reads as one mixed bento, not six blocks
      const by = SERIES.slice(1).map((sr) => ALL.filter((it) => it.s === sr.id));
      MIX = [];
      for (let i = 0; MIX.length < ALL.length; i++) by.forEach((g) => { if (g[i]) MIX.push(g[i]); });
      const chips = $('.gx-chips');
      for (const s of SERIES) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gx-chip'; b.dataset.s = s.id;
        const n = s.id === 'tout' ? ALL.length : ALL.filter((x) => x.s === s.id).length;
        const a = document.createElement('span'), m = document.createElement('sup');
        a.textContent = s.name; m.textContent = String(n).padStart(2, '0'); b.append(a, m);
        b.addEventListener('click', () => setSeries(s.id));
        b.addEventListener('pointerenter', () => scramble(a, s.name, 260));
        chips.appendChild(b);
      }
      setSeries(qs.get('s') || 'tout', true);
      if (then) then();
      const h = location.hash.slice(1).toLowerCase(), at = h ? items.findIndex((it) => tag(it) === h) : -1;
      if (at > -1) openDetail(at);
    });
    $('.gx-mode').addEventListener('click', () => setDense(!dense));
    $('.gx-sfx').addEventListener('click', (e) => { sfx = !sfx; const b = e.currentTarget; b.setAttribute('aria-pressed', String(sfx)); b.setAttribute('aria-label', sfx ? L.soundOn : L.soundOff); b.title = sfx ? L.soundOn : L.soundOff; if (sfx) blip(660, true); });
    $('.gx-seal').addEventListener('click', (e) => {
      if (detailOpen || !GLOK) return;
      const b = e.currentTarget; b.classList.remove('is-spin'); void b.offsetWidth; b.classList.add('is-spin');
      if (reduce) { camX += colW * 3; camY += H * 0.8; } else { vx += 18 + Math.random() * 14; vy += 26 + Math.random() * 20; }
      lastInput = performance.now(); blip(220);
    });
    $('.gx-close').addEventListener('click', closeDetail);
    $('.gx-prev').addEventListener('click', () => step(-1));
    $('.gx-next').addEventListener('click', () => step(1));
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && detailOpen) { closeDetail(); return; }
      if (detailOpen) { if (e.key === 'ArrowRight') step(LANG === 'ar' ? -1 : 1); else if (e.key === 'ArrowLeft') step(LANG === 'ar' ? 1 : -1); return; }
      if (e.target !== canvas || !GLOK) return;
      const kx = { ArrowRight: 1, ArrowLeft: -1 }[e.key], ky = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (kx || ky) { e.preventDefault(); if (reduce) { camX += (kx || 0) * (colW + GAP); camY += (ky || 0) * colW; } else { vx += (kx || 0) * (colW + GAP) * 0.1; vy += (ky || 0) * colW * 0.1; } lastInput = performance.now(); }
      else if ((e.key === 'Enter' || e.key === ' ') && center) { e.preventDefault(); openDetail(center.ix); }
    });
  }
})();
