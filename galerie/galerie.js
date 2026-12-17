/* /galerie/: la Galerie (thread « Build an art gallery of all artwork », 2026-12-17).
   The owner's pick: a 21st.dev React + three.js gallery (curved ribbon, pixel reveal,
   glass lens, ribbon/wall toggle, detail overlay), ported by hand to plain WebGL: no
   three.js, no React. Every piece is a file the site already ships (works.json points
   at it), so the gallery adds no image bytes; each card texture is shrunk to 360 px in
   the browser so 131 pieces stay light on the GPU, and textures far off the ribbon are
   dropped. Without WebGL, or for a keyboard/screen reader, the same works are a plain
   list of buttons (.gx-list). Reduced motion: no reveal, no lens drift, no easing.
   French is baked in the page; ?lang=en|ar swaps the words from T below. Piece titles
   are French; in EN/AR a piece is named by its series and number. */
(() => {
  'use strict';
  const T = {
    fr: { works: (n) => `${n} œuvre${n > 1 ? 's' : ''}`, wall: 'Mur', ribbon: 'Ruban', wallA: 'Voir tout le mur', ribbonA: 'Revenir au ruban',
      canvas: (t, i, n) => `Galerie, ${t}, ${i} sur ${n}. Flèches pour avancer, Entrée pour ouvrir.`,
      names: { tout: 'Tout', yasser: 'Yasser', kuro: 'Kūro', planches: 'Planches', fil: 'Le fil d’or', mercury: 'Mercury', affiches: 'Affiches' },
      lines: { yasser: 'Le fondateur, ses têtes, ses poses, ses tours.', kuro: 'Le chat noir du studio, juge de tout.', planches: 'Les planches des livres de la Librairie Lanterne.', fil: 'La bande dessinée et ses décors de nuit.', mercury: 'Mercury Retrograde, l’univers sombre.', affiches: 'Identités, affiches et print, aussi sur Behance.' } },
    en: { works: (n) => `${n} piece${n > 1 ? 's' : ''}`, wall: 'Wall', ribbon: 'Ribbon', wallA: 'See the whole wall', ribbonA: 'Back to the ribbon',
      canvas: (t, i, n) => `Gallery, ${t}, ${i} of ${n}. Arrows to move, Enter to open.`,
      names: { tout: 'All', yasser: 'Yasser', kuro: 'Kūro', planches: 'Plates', fil: 'The golden thread', mercury: 'Mercury', affiches: 'Posters' },
      lines: { yasser: 'The founder: faces, poses, turnarounds.', kuro: 'The studio’s black cat, judge of everything.', planches: 'The plates from the Lantern Library books.', fil: 'The comic and its night scenes.', mercury: 'Mercury Retrograde, the dark universe.', affiches: 'Identities, posters and print, also on Behance.' } },
    ar: { works: (n) => `${n} عمل`, wall: 'الجدار', ribbon: 'الشريط', wallA: 'عرض الجدار كاملاً', ribbonA: 'العودة إلى الشريط',
      canvas: (t, i, n) => `المعرض، ${t}، ${i} من ${n}. الأسهم للتنقل، Enter للفتح.`,
      names: { tout: 'الكل', yasser: 'ياسر', kuro: 'كورو', planches: 'اللوحات', fil: 'الخيط الذهبي', mercury: 'ميركوري', affiches: 'الملصقات' },
      lines: { yasser: 'المؤسس: وجوهه ووضعياته ودوراته.', kuro: 'قطّ الاستوديو الأسود، الحَكَم في كل شيء.', planches: 'لوحات كتب مكتبة الفانوس.', fil: 'القصة المصوّرة ومشاهدها الليلية.', mercury: 'ميركوري ريتروغراد، العالم المظلم.', affiches: 'هويات وملصقات ومطبوعات، وأيضاً على Behance.' } },
  };
  const LANG = T[new URLSearchParams(location.search).get('lang')] ? new URLSearchParams(location.search).get('lang') : 'fr', L = T[LANG];
  const SERIES = [
    { id: 'tout', code: 'NL', tint: [0.072, 0.064, 0.058] },
    { id: 'yasser', code: 'YS', tint: [0.085, 0.05, 0.045] },
    { id: 'kuro', code: 'KR', tint: [0.045, 0.055, 0.09] },
    { id: 'planches', code: 'PL', tint: [0.08, 0.068, 0.045] },
    { id: 'fil', code: 'FO', tint: [0.07, 0.058, 0.04] },
    { id: 'mercury', code: 'MR', tint: [0.08, 0.04, 0.04] },
    { id: 'affiches', code: 'AF', tint: [0.05, 0.06, 0.07] },
  ].map((s) => ({ ...s, name: L.names[s.id], line: L.lines[s.id] || '' }));
  const title = (it) => LANG === 'fr' ? it.t : `${L.names[it.s]} ${String(it.n).padStart(2, '0')}`;
  const CARD_W = 0.174, PITCH = CARD_W + 0.0046, TEX_W = 360;
  const SCR = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);
  const stage = $('.gx'), canvas = $('.gx-canvas'), labels = $('.gx-labels');
  const titleEl = $('.gx-title'), tick = $('.gx-rule i'), countEl = $('.gx-count');
  const detail = $('.gx-detail'), dImg = $('.gx-detail img'), dKick = $('.gx-kicker'), dTitle = $('.gx-dtitle'), dLine = $('.gx-dline');
  const list = $('.gx-list');

  let ALL = [], items = [], series = SERIES[0], GLOK = false;
  let W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  let target = 0, pos = 0, gridMode = false, gridProg = 0, detailOpen = false, sfx = false;
  let cards = [], span = 1, hovered = -1, lastCenter = -1, scr = 0;
  const base = [0.072, 0.064, 0.058], baseTo = base.slice();

  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const wrapX = (v, s) => { let r = ((v % s) + s) % s; return r > s / 2 ? r - s : r; };
  const code = () => { let o = ''; for (let i = 0; i < 2; i++) o += SCR[(Math.random() * 36) | 0]; o += ' '; for (let i = 0; i < 3; i++) o += SCR[(Math.random() * 36) | 0]; return o; };

  /* ---------- layout (same maths as the original, so hit-testing matches the shader) */
  const mob = () => W < 760;
  function gridRect(i, n) {
    const asp = 0.72, gap = 0.016 * W;
    const availW = W * (mob() ? 0.92 : 0.86), availH = H * 0.66;
    let cols = Math.max(2, Math.round(Math.sqrt(n * availW / (availH * asp))));
    let rows = Math.ceil(n / cols);
    let gw = Math.min((availW - gap * (cols - 1)) / cols, ((availH - gap * (rows - 1)) / rows) * asp);
    const gh = gw / asp, c = i % cols, r = (i / cols) | 0;
    const lastRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
    return { x: W / 2 + (c - (lastRow - 1) / 2) * (gw + gap), y: H * 0.47 + (r - (rows - 1) / 2) * (gh + gap), w: gw, h: gh };
  }
  function cardPt(x, u, v, s, g, gr) {
    const m = mob(), topB = m ? 0.26 : 0.217, botB = m ? 0.6 : 0.659, dm = m ? 1.6 : 1;
    const cw = CARD_W * W * (m ? 1.9 : 1), cx = (0.5 + x * (m ? 1.9 : 1)) * W, sx = cx + (u - 0.5) * cw * s;
    const dxn = (sx - W / 2) / W;
    const topY = H * (topB - 0.03 * ss(0.3, 0.45, Math.abs(dxn) * dm));
    const botY = H * (botB - 0.135 * ss(0.12, 0.39, Math.abs(x) * dm));
    const cy = (topY + botY) / 2, ch = (botY - topY) * s, sy = cy + (0.5 - v) * ch;
    const gx = gr.x + (u - 0.5) * gr.w * s, gy = gr.y + (0.5 - v) * gr.h * s;
    return { x: sx + (gx - sx) * g, y: sy + (gy - sy) * g };
  }

  /* ---------- WebGL */
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false });
  if (!gl) { stage.classList.add('is-nogl'); return boot(false); }
  const VQ = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FBG = 'precision mediump float;uniform vec3 uBase;varying vec2 vUv;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}void main(){float d=clamp(length(vUv-.5)*2.,0.,1.);vec3 c=uBase*(1.+.25*(1.-d));c+=(h(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(c,1.);}';
  const VC = `attribute vec2 uv;uniform float uX,uS,uGrid,uTop,uBot,uDm,uMw;uniform vec2 uRes;uniform vec4 uGR;varying vec2 vUv,vSize;
void main(){float cw=${CARD_W.toFixed(4)}*uRes.x*uMw;float cx=(.5+uX*uMw)*uRes.x;float sx=cx+(uv.x-.5)*cw*uS;float dxn=(sx-.5*uRes.x)/uRes.x;
float t=uRes.y*(uTop-.03*smoothstep(.3,.45,abs(dxn)*uDm));float b=uRes.y*(uBot-.135*smoothstep(.12,.39,abs(uX)*uDm));
float cy=.5*(t+b);float ch=(b-t)*uS;float sy=cy+(.5-uv.y)*ch;float gx=uGR.x+(uv.x-.5)*uGR.z*uS;float gy=uGR.y+(.5-uv.y)*uGR.w*uS;
vec2 P=mix(vec2(sx,sy),vec2(gx,gy),uGrid);vUv=uv;vSize=vec2(mix(cw,uGR.z,uGrid),mix(b-t,uGR.w,uGrid))*uS;
gl_Position=vec4(P.x/uRes.x*2.-1.,1.-P.y/uRes.y*2.,0.,1.);}`;
  const FC = `precision mediump float;uniform sampler2D uTex;uniform float uLoaded,uAsp,uRev,uSeed,uHover,uAlpha;varying vec2 vUv,vSize;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 cov(vec2 uv,float ca,float ia){if(ca>ia){return vec2(uv.x,(uv.y-.5)*(ia/ca)+.5);}return vec2((uv.x-.5)*(ca/ia)+.5,uv.y);}
void main(){vec2 p=(vUv-.5)*vSize;vec2 hs=.5*vSize;float r=.035*vSize.x;vec2 q=abs(p)-(hs-r);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
float a=(1.-smoothstep(-.8,.8,d))*uAlpha;if(a<=.001)discard;float ca=vSize.x/max(vSize.y,1.);vec2 su=cov(vUv,ca,uAsp);
vec2 g=vec2(5.,7.);vec2 cell=floor(clamp(vUv,0.,.999)*g);vec2 cu=cov((cell+.5)/g,ca,uAsp);
vec3 ink=vec3(.129,.118,.106);vec3 tc=uLoaded>.5?texture2D(uTex,su).rgb:ink;vec3 cc=uLoaded>.5?texture2D(uTex,cu).rgb:ink;
float th=h(cell+uSeed)*.92+.04;vec3 c;if(th>uRev){c=ink*.7;}else{float m=step(uRev-th,.12)*(1.-smoothstep(.88,1.,uRev));c=mix(tc,mix(tc,cc*.8,.85),m);}
float e=smoothstep(-2.5,-.5,d);c=mix(c,vec3(.85,.7,.42),e*.55*uHover);c*=1.+.06*uHover;gl_FragColor=vec4(c,a);}`;
  const FG = `precision mediump float;uniform sampler2D tS;uniform vec2 uRes;uniform float uTime;varying vec2 vUv;
float sb(vec2 p,vec2 b,float r){vec2 q=abs(p)-(b-r);return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec2 uv=vUv;vec2 px=uv*uRes;float md=min(uRes.x,uRes.y);float cr=.22*md;vec2 hb=.5*uRes;vec2 cp=px-hb;float s=sb(cp,hb,cr);float d=max(0.,-s);
float rim=.17*md*(1.+.3*smoothstep(.25,0.,uv.y));float t=clamp(1.-d/rim,0.,1.);
vec2 n=normalize(vec2(sb(cp+vec2(1,0),hb,cr)-sb(cp-vec2(1,0),hb,cr),sb(cp+vec2(0,1),hb,cr)-sb(cp-vec2(0,1),hb,cr))+1e-6);vec2 tg=vec2(-n.y,n.x);
vec2 ds=n*(t*t*rim*.46);float sp=t*t*t*.003*md;vec3 c=vec3(0.);
for(int i=-2;i<=2;i++){vec2 o=tg*(float(i)*sp);c.r+=texture2D(tS,clamp((px-ds*1.06+o)/uRes,.001,.999)).r;c.g+=texture2D(tS,clamp((px-ds+o)/uRes,.001,.999)).g;c.b+=texture2D(tS,clamp((px-ds*.94+o)/uRes,.001,.999)).b;}
c/=5.;float an=atan((px.y-.5*uRes.y)/uRes.y,(px.x-.5*uRes.x)/uRes.x);float T=uTime;
float lr=smoothstep(.32,.9,.5+.5*(.62*sin(2.*an+.55*T)+.38*sin(3.*an-.41*T+1.7)));
float lg=smoothstep(.32,.9,.5+.5*(.62*sin(2.*an-.47*T+2.3)+.38*sin(an-.33*T+4.1)));
float lb=smoothstep(.32,.9,.5+.5*(.62*sin(an+.38*T+4.6)+.38*sin(3.*an+.52*T+.9)));lg*=1.-.65*lr;
float k=clamp(min(min(uv.x,1.-uv.x)/.12,min(uv.y/.19,(1.-uv.y)/.09)),0.,1.);float m=pow(1.-k,1.7);
vec3 L=vec3(.94,.69,.35)*lr+vec3(.64,.25,.21)*lg+vec3(.82,.70,.42)*lb*.5+vec3(.10,.08,.05);c+=L*m*.24;gl_FragColor=vec4(c,1.);}`;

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
  let PB, PC, PG;
  try { PB = prog(VQ, FBG); PC = prog(VC, FC); PG = prog(VQ, FG); } catch (e) { stage.classList.add('is-nogl'); return boot(false); }
  GLOK = true;

  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const SEG = 48, uvs = [];
  for (let i = 0; i < SEG; i++) { const a = i / SEG, b = (i + 1) / SEG; uvs.push(a, 0, b, 0, a, 1, a, 1, b, 0, b, 1); }
  const strip = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
  const NV = uvs.length / 2;

  let fbo, fbt;
  function sizeFbo() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (fbt) gl.deleteTexture(fbt); if (fbo) gl.deleteFramebuffer(fbo);
    fbt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, fbt);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fbt, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* ---------- textures: load the shipped file, shrink to 360 px, upload; drop when far away */
  const tex = new Map();
  function want(it) {
    if (tex.has(it.f)) return tex.get(it.f);
    const rec = { t: null, asp: it.w / it.h, busy: true };
    tex.set(it.f, rec);
    const img = new Image(); img.decoding = 'async'; img.src = it.f;
    img.decode().then(() => {
      const w = Math.min(TEX_W, img.naturalWidth), h = Math.round(w * img.naturalHeight / img.naturalWidth);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#2C2824'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      if (!tex.has(it.f)) return;
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      rec.t = t; rec.asp = w / h; rec.busy = false;
    }).catch(() => { rec.busy = false; });
    return rec;
  }
  function drop(f) { const r = tex.get(f); if (r && r.t) gl.deleteTexture(r.t); tex.delete(f); }

  /* ---------- cards */
  function build() {
    const n = items.length;
    const copies = Math.max(1, Math.ceil(1.7 / (n * PITCH)));
    cards = [];
    for (let i = 0; i < n * copies; i++) {
      const ix = i % n;
      cards.push({ ix, x: 0, hov: 0, s: 1, a: 1, rev: reduce ? 1 : 0, rs: 0, ra: false, vis: false, intro: reduce, gr: gridRect(ix, n), seed: i * 1.37 + 0.23 });
    }
    span = cards.length * PITCH;
    labels.textContent = '';
    for (const c of cards) { const d = document.createElement('div'); d.className = 'gx-lbl'; d.textContent = `${SERIES.find(s => s.id === items[c.ix].s).code} ${String(items[c.ix].n).padStart(2, '0')}`; labels.appendChild(d); c.el = d; }
    winners();
    for (const f of [...tex.keys()]) if (!items.some(it => it.f === f)) drop(f);
  }
  const win = [];
  function winners() {
    const n = items.length; win.length = n;
    for (let e = 0; e < n; e++) { let b = e, bd = 1e9; for (let i = e; i < cards.length; i += n) { const d = Math.abs(wrapX(i * PITCH - pos, span)); if (d < bd) { bd = d; b = i; } } win[e] = b; }
  }
  function revealAll() { const now = performance.now(); for (const c of cards) { c.intro = true; c.rev = reduce ? 1 : 0; c.rs = now + Math.random() * 160; c.ra = !reduce; } }

  function pick(mx, my) {
    for (let i = cards.length - 1; i >= 0; i--) {
      const c = cards[i]; if (c.a < 0.25) continue;
      const tl = cardPt(c.x, 0, 1, c.s, gridProg, c.gr), tr = cardPt(c.x, 1, 1, c.s, gridProg, c.gr), bl = cardPt(c.x, 0, 0, c.s, gridProg, c.gr);
      if (mx < tl.x || mx > tr.x) continue;
      const u = (mx - tl.x) / Math.max(1, tr.x - tl.x), ty = tl.y + (tr.y - tl.y) * u;
      if (my >= ty && my <= bl.y) return i;
    }
    return -1;
  }

  /* ---------- sound (off by default, the original's square blips) */
  let actx;
  function blip(f, force) {
    if (!sfx && !force) return;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = 'square'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(0.03, t + 0.005); g.gain.exponentialRampToValueAtTime(1e-4, t + 0.065);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.07); } catch (e) { /* no audio */ }
  }

  /* ---------- UI */
  function setSeries(id, silent) {
    series = SERIES.find(s => s.id === id) || SERIES[0];
    items = series.id === 'tout' ? ALL : ALL.filter(it => it.s === series.id);
    baseTo.splice(0, 3, ...series.tint);
    document.querySelectorAll('.gx-chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.s === series.id)));
    countEl.textContent = L.works(items.length);
    target = pos = 0; lastCenter = -1;
    if (GLOK) { build(); revealAll(); }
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
      b.addEventListener('focus', () => { if (!gridMode) target = Math.round(pos / PITCH / items.length) * items.length * PITCH + i * PITCH; });
      li.appendChild(b); list.appendChild(li);
    });
  }
  let blocksT = [];
  function openDetail(i) {
    const it = items[i]; if (!it) return;
    blocksT.forEach(clearTimeout); blocksT = [];
    dImg.src = it.f; dImg.alt = title(it); dImg.width = it.w; dImg.height = it.h;
    const s = SERIES.find(x => x.id === it.s);
    dKick.textContent = `${s.name} · ${String(it.n).padStart(2, '0')} / ${ALL.filter(x => x.s === it.s).length}`;
    dTitle.textContent = title(it); dLine.textContent = s.line || '';
    const blocks = detail.querySelectorAll('.gx-block');
    blocks.forEach(b => { b.style.opacity = reduce ? '0' : '1'; if (!reduce) blocksT.push(setTimeout(() => { b.style.opacity = '0'; }, 250 + Math.random() * 650)); });
    detail.hidden = false; requestAnimationFrame(() => detail.classList.add('is-open'));
    detailOpen = true; detail.dataset.i = i; blip(440);
    detail.querySelector('.gx-close').focus();
  }
  function closeDetail() {
    detail.classList.remove('is-open'); detailOpen = false;
    setTimeout(() => { if (!detailOpen) detail.hidden = true; }, 260);
    const i = +detail.dataset.i, b = list.querySelectorAll('.gx-li')[i];
    if (b && stage.classList.contains('is-nogl')) b.focus(); else canvas.focus();
  }
  function step(d) { if (detailOpen) { const n = (+detail.dataset.i + d + items.length) % items.length; openDetail(n); return; } if (gridMode) return; target = Math.round(target / PITCH + d) * PITCH; }
  function toggleGrid() {
    gridMode = !gridMode; stage.classList.toggle('is-wall', gridMode);
    $('.gx-mode').textContent = gridMode ? L.ribbon : L.wall;
    $('.gx-mode').setAttribute('aria-label', gridMode ? L.ribbonA : L.wallA);
    if (gridMode) winners(); revealAll(); blip(330);
  }

  function words() {
    const r = document.documentElement; r.lang = LANG; r.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    if (LANG !== 'fr') document.querySelectorAll('[data-en]').forEach((n) => { const v = n.dataset[LANG]; if (v) n.textContent = v; });
    if (LANG !== 'fr') document.querySelectorAll('[data-en-aria]').forEach((n) => { const v = n.dataset[LANG + 'Aria']; if (v) n.setAttribute('aria-label', v); });
    $('.gx-mode').textContent = L.wall; $('.gx-mode').setAttribute('aria-label', L.wallA);
    r.classList.remove('gx-wait');
  }
  function boot(withGL) {
    words();
    fetch('works.json').then(r => r.json()).then(all => {
      const per = {};
      ALL = all.map(it => ({ ...it, n: (per[it.s] = (per[it.s] || 0) + 1) }));
      const chips = $('.gx-chips');
      for (const s of SERIES) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gx-chip'; b.dataset.s = s.id;
        const n = s.id === 'tout' ? ALL.length : ALL.filter(x => x.s === s.id).length;
        const a = document.createElement('span'), m = document.createElement('small'); a.textContent = s.name; m.textContent = n; b.append(a, m);
        b.addEventListener('click', () => setSeries(s.id)); chips.appendChild(b);
      }
      const q = new URLSearchParams(location.search).get('s');
      if (withGL) { sizeFbo(); }
      setSeries(q || 'tout', true);
      if (withGL) { startTime = performance.now(); last = startTime; requestAnimationFrame(frame); }
    });
    $('.gx-mode').addEventListener('click', toggleGrid);
    $('.gx-sfx').addEventListener('click', e => { sfx = !sfx; e.currentTarget.setAttribute('aria-pressed', String(sfx)); if (sfx) blip(660, true); });
    $('.gx-seal').addEventListener('click', () => { if (gridMode || detailOpen) return; target += (3 + ((Math.random() * 4) | 0)) * PITCH; blip(220); });
    $('.gx-close').addEventListener('click', closeDetail);
    $('.gx-prev').addEventListener('click', () => step(-1));
    $('.gx-next').addEventListener('click', () => step(1));
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && detailOpen) { closeDetail(); return; }
      if (e.target.closest && e.target.closest('.gx-list, .gx-chips, button:not(.gx-canvas)') && !detailOpen) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if ((e.key === 'Enter' || e.key === ' ') && e.target === canvas && !gridMode) { e.preventDefault(); openDetail(cards[centerIdx()].ix); }
    });
  }
  function centerIdx() { let b = 0, bd = 1e9; cards.forEach((c, i) => { const d = Math.abs(c.x); if (d < bd) { bd = d; b = i; } }); return b; }

  /* ---------- input */
  let drag = false, dx0 = 0, dy0 = 0, t0 = 0, moved = 0;
  canvas.addEventListener('wheel', e => { if (detailOpen || gridMode) return; e.preventDefault(); const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX; target += d * 0.00042 * (mob() ? 2 : 1); }, { passive: false });
  canvas.addEventListener('pointerdown', e => { if (detailOpen) return; drag = true; dx0 = e.clientX; dy0 = e.clientY; t0 = target; moved = 0; });
  addEventListener('pointermove', e => {
    if (detailOpen) { hovered = -1; return; }
    if (drag && !gridMode) { const dx = e.clientX - dx0; moved = Math.max(moved, Math.hypot(dx, e.clientY - dy0)); target = t0 - dx / Math.max(1, W) * (mob() ? 0.6 : 1.1); }
    hovered = e.target === canvas ? pick(e.clientX, e.clientY) : -1;
    canvas.style.cursor = hovered >= 0 ? 'pointer' : drag ? 'grabbing' : 'grab';
  });
  addEventListener('pointerup', e => { if (!drag) return; drag = false; if (detailOpen) return; if (moved < 6) { const p = pick(e.clientX, e.clientY); if (p >= 0) openDetail(cards[p].ix); } });
  canvas.addEventListener('pointerleave', () => { hovered = -1; });
  addEventListener('resize', () => { sizeFbo(); for (const c of cards) c.gr = gridRect(c.ix, items.length); });
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); requestAnimationFrame(frame); } });

  /* ---------- frame */
  let startTime = 0, last = 0;
  function frame(now) {
    if (document.hidden) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const el = (now - startTime) / 1000;
    for (let k = 0; k < 3; k++) base[k] += (baseTo[k] - base[k]) * 0.05;
    pos += (target - pos) * (reduce ? 1 : 1 - Math.pow(0.88, dt * 30));
    gridProg += ((gridMode ? 1 : 0) - gridProg) * (reduce ? 1 : 1 - Math.pow(0.88, dt * 60));

    let best = 0, bd = 1e9;
    const m = mob(), mw = m ? 1.9 : 1;
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i], x = wrapX(i * PITCH - pos, span); c.x = x;
      const ax = Math.abs(x); if (ax < bd) { bd = ax; best = i; }
      c.hov += ((hovered === i ? 1 : 0) - c.hov) * Math.min(1, dt * 14); c.s = 1 + 0.015 * c.hov;
      const isW = win[c.ix] === i;
      c.a += ((gridMode ? (isW ? 1 : 0) : isW ? 1 : 1 - gridProg) - c.a) * Math.min(1, dt * 12);
      const vis = ax * mw < 0.62 || (gridProg > 0.02 && isW);
      if (!c.intro) {
        if (vis) { const t = Math.max(0, Math.min(1, (el - 0.2 - ax * 0.8) / 0.9)); c.rev = t; if (t >= 1) { c.intro = true; c.vis = true; } }
        else { c.intro = true; c.vis = false; c.rev = 0; }
      } else {
        if (vis && !c.vis) { c.vis = true; if (!reduce) { c.rev = 0; c.rs = now + Math.random() * 120; c.ra = true; } else c.rev = 1; }
        else if (!vis && c.vis && !gridMode) { c.vis = false; c.ra = false; c.rev = reduce ? 1 : 0; }
        if (c.ra) { const p = (now - c.rs) / 750; if (p >= 1) { c.rev = 1; c.ra = false; } else c.rev = Math.max(0, p); }
      }
      // texture budget: keep what is near, drop what is far (ribbon); the wall keeps its winners
      const near = ax * mw < 1.1 || (gridProg > 0.02 && isW);
      if (near) want(items[c.ix]);
      const lb = c.el;
      if (near && c.a > 0.04) {
        const tl = cardPt(x, 0, 1, c.s, gridProg, c.gr), tr = cardPt(x, 1, 1, c.s, gridProg, c.gr);
        if (tr.x > -80 && tl.x < W + 80) {
          const ang = Math.atan2(tr.y - tl.y, tr.x - tl.x) * 180 / Math.PI;
          lb.style.transform = `translate3d(${(tl.x + 2).toFixed(1)}px,${(tl.y - 0.006 * H).toFixed(1)}px,0) translateY(-100%) rotate(${ang.toFixed(2)}deg)`;
          lb.style.opacity = String(gridProg > 0.5 && (items.length > 40 || m) ? 0 : c.a);
        } else lb.style.opacity = '0';
      } else lb.style.opacity = '0';
    }
    if (!gridMode && cards.length) {
      const keep = new Set(); for (const c of cards) if (Math.abs(c.x) * mw < 1.6) keep.add(items[c.ix].f);
      if (tex.size > 40) for (const f of [...tex.keys()]) if (!keep.has(f)) drop(f);
    }

    const ce = cards.length ? cards[best].ix : 0;
    if (ce !== lastCenter) { lastCenter = ce; blip(1400); tick.style.left = `${(ce / Math.max(1, items.length - 1)) * 100}%`; canvas.setAttribute('aria-label', L.canvas(title(items[ce]), ce + 1, items.length)); }
    const moving = Math.abs(target - pos) > 0.004;
    if (moving && !reduce) { if (scr++ % 3 === 0) titleEl.textContent = code(); }
    else if (items[ce]) { titleEl.textContent = title(items[ce]); scr = 0; }

    // draw: background + cards into the offscreen target, then the glass lens to screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(PB.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(PB.u.uBase, base); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(PC.p); gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = PC.u;
    gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uGrid, gridProg); gl.uniform1f(U.uTop, m ? 0.26 : 0.217); gl.uniform1f(U.uBot, m ? 0.6 : 0.659); gl.uniform1f(U.uDm, m ? 1.6 : 1); gl.uniform1f(U.uMw, mw);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.uTex, 0);
    for (const c of cards) {
      if (c.a < 0.01) continue;
      if (Math.abs(c.x) * mw > 0.75 && gridProg < 0.02) continue;
      const r = tex.get(items[c.ix].f);
      gl.bindTexture(gl.TEXTURE_2D, r && r.t ? r.t : null);
      gl.uniform1f(U.uLoaded, r && r.t ? 1 : 0); gl.uniform1f(U.uAsp, r ? r.asp : 0.72);
      gl.uniform1f(U.uX, c.x); gl.uniform1f(U.uS, c.s); gl.uniform4f(U.uGR, c.gr.x, c.gr.y, c.gr.w, c.gr.h);
      gl.uniform1f(U.uRev, c.rev); gl.uniform1f(U.uSeed, c.seed); gl.uniform1f(U.uHover, c.hov); gl.uniform1f(U.uAlpha, c.a);
      gl.drawArrays(gl.TRIANGLES, 0, NV);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND);
    gl.useProgram(PG.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, fbt); gl.uniform1i(PG.u.tS, 0);
    gl.uniform2f(PG.u.uRes, W, H); gl.uniform1f(PG.u.uTime, reduce ? 0 : el);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(frame);
  }

  boot(true);
})();
