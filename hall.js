// Зал автоматов: сцена из hall.json (модель и свет запечены в Blender), шейдер в духе PS1, пингвин.
const Hall = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let ren, scene, cam, W = 320, H = 180, zones = {}, order = ['pingvi', 'dome', 'night', 'mini', 'hack'], sel = 0, mode = 'title', t0 = 0, mx = 0, my = 0, pin, mats = {}, halos = [], attract, word = 'PLAY', onPick = () => { }, onStep = () => { }, running = true;
  const res = { value: new THREE.Vector2(320, 180) }, fog = { value: new THREE.Color(0x1a1030) };
  // обстановка темнее и спокойнее автоматов: look = яркость, насыщенность, сила светлого пятна на полу у автомата, прибавка яркости самим автоматам
  const look = { value: new THREE.Vector4(.82, 1.08, .9, 1.12) }, shade = { value: new THREE.Vector3(1.3, .75, 1.55) }, glow2 = { value: new THREE.Vector3(1.4, .92, .8) }, spots = { value: order.map(() => new THREE.Vector3(0, 0, 1)) };
  // цвет самой комнаты: тёмный сливовый в тон ковра, чтобы ярче всего были автоматы
  const paint = { wall: [.52, .25, .82], panel: [.76, .6, .95], ceil: [.58, .5, .8], trim: [.8, .64, .95] };
  const VS = `attribute vec3 col; attribute float own; varying float vO; varying vec3 vW; uniform vec2 res; uniform float lit; uniform float em; varying vec2 vU; varying vec3 vC; varying float vD;
void main(){ vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); vec2 g=res*(em>.5?2.:.5); p.xy=floor(p.xy/p.w*g+.5)/g*p.w; vU=uv; vD=p.w; vC=col; vO=max(own,step(.5,lit)); vW=(modelMatrix*vec4(position,1.)).xyz;
 if(lit>0.){ vec3 n=normalize(mat3(modelMatrix)*normal); vC=vec3(.27,.23,.34)+vec3(.27,.23,.17)*max(0.,dot(n,normalize(vec3(-.3,.9,.6))))+vec3(.06,.10,.24)*max(0.,dot(n,normalize(vec3(.6,.1,-.8)))); }
 gl_Position=p; }`;
  const FS = `uniform sampler2D map; uniform float gain,em,lit; uniform vec4 look; uniform vec3 shade,glow2; uniform vec3 spots[5]; varying float vO; varying vec3 vW; uniform vec3 tint,fog; varying vec2 vU; varying vec3 vC; varying float vD;
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);} float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
void main(){ vec4 t=texture2D(map,vU); if(t.a<.5)discard; vec3 c=t.rgb*tint*mix(vC*1.95,vec3(1.),em)*gain; c=mix(c,fog,clamp((vD-8.)/16.,0.,.55)*(1.-em));
 if(vO<.5){ float p=0.; for(int i=0;i<5;i++) p=max(p,1.-smoothstep(spots[i].z*.3,spots[i].z,distance(vW.xz,spots[i].xy))); p*=look.z*step(vW.y,.03)*(1.-em); float g=dot(c,vec3(.3,.59,.11)); vec3 q=max(mix(g*mix(shade,glow2,smoothstep(.05,.5,g)),c,look.y),0.)*look.x; c=mix(mix(q,c,em*.45),c,p); } else if(lit<.5) c*=look.w;
 c=floor(c*31.+b4(gl_FragCoord.xy))/31.; gl_FragColor=vec4(c,1.); }`;
  const tl = new THREE.TextureLoader();
  const tex = n => { const t = near(new THREE.Texture()); Load.now(`tex/${n}.png`).then(u => tl.loadAsync(u)).then(x => { t.image = x.image; t.needsUpdate = true; }).catch(console.error); return t; };
  const near = t => { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const white = near(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)); white.needsUpdate = true;
  const M = (map, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, uniforms: { map: { value: map || white }, gain: { value: o.gain ?? 1 }, em: { value: o.em ?? 0 }, lit: { value: o.lit ?? 0 }, tint: { value: new THREE.Color().fromArray(o.tint || [1, 1, 1]) }, res, fog, look, shade, glow2, spots } });
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // --- пингвин: тело вращения с нарисованным лицом
  function face(kind) {
    const c = cv(128, 64), g = c.getContext('2d'), P = '#ff6bd6', D = '#38102e'; g.fillStyle = P; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(64, 40, 19, 19, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(56, 22, 10, 9, 0, 0, 7); g.ellipse(72, 22, 10, 9, 0, 0, 7); g.fill();
    g.fillStyle = D; const shut = kind !== 'idle';
    if (shut) { for (const x of kind === 'yawn' ? [49, 72] : [51, 70]) { g.fillRect(x, 21, 7, 2); g.fillRect(x - 1, 22, 2, 2); g.fillRect(x + 6, 22, 2, 2); } } else for (const x of [52, 71]) { g.fillRect(x, 17, 5, 8); g.fillStyle = '#fff'; g.fillRect(x + 1, 18, 2, 2); g.fillStyle = D; }
    g.fillStyle = '#ffb3a0'; g.fillRect(44, 27, 6, 3); g.fillRect(78, 27, 6, 3);
    return near(new THREE.CanvasTexture(c));
  }
  function penguin() {
    const g = new THREE.Group(), F = { idle: face('idle'), blink: face('blink'), yawn: face('yawn') }, body = new THREE.Group(); g.add(body);
    const add = (geo, m, x, y, z, p = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
    const prof = [[0, 0], [.2, .015], [.285, .12], [.3, .25], [.27, .39], [.225, .5], [.215, .6], [.17, .7], [.08, .765], [0, .78]].map(a => new THREE.Vector2(...a));
    const bm = M(F.idle, { lit: 1 }), pink = M(null, { lit: 1, tint: [1, .42, .84] }), tan = M(null, { lit: 1, tint: [.95, .68, .4] });
    const b = add(new THREE.LatheGeometry(prof, 10, Math.PI), bm, 0, .05, 0); b.scale.z = .92;
    const beak = add(new THREE.ConeGeometry(.055, .12, 5), tan, 0, .575, .245); beak.rotation.x = Math.PI / 2;
    // нижняя половинка клюва: видна, пока пингвин зевает
    const jaw = add(new THREE.ConeGeometry(.056, .11, 5), tan, 0, .5, .262); jaw.rotation.x = Math.PI / 2 + .5; jaw.scale.z = .55; jaw.visible = false;
    // рот объёмный и сидит между половинками клюва, поэтому не выглядывает из-за них ни с какой стороны
    const maw = add(new THREE.SphereGeometry(1, 8, 6), M(null, { lit: 1, tint: [.3, .06, .16] }), 0, .54, .207), tongue = add(new THREE.SphereGeometry(1, 6, 4), M(null, { lit: 1, tint: [1, .46, .54] }), 0, .519, .238); tongue.scale.set(.026, .012, .034);
    const gape = v => { maw.visible = tongue.visible = v > .05; maw.scale.set(.04, .012 + v * .036, .034); beak.position.y = .575 + v * .034; beak.rotation.x = Math.PI / 2 - v * .5; beak.scale.z = 1 - v * .4; jaw.position.y = .56 - v * .085; jaw.rotation.x = Math.PI / 2 + v * .25; jaw.visible = v > .05; };
    const wing = s => { const p = new THREE.Group(); p.position.set(s * .245, .47, 0); body.add(p); const w = add(new THREE.SphereGeometry(.15, 6, 5), pink, s * .03, -.13, 0, p); w.scale.set(.32, 1, .62); return p; };
    const foot = s => { const f = add(new THREE.SphereGeometry(.1, 6, 4), tan, s * .12, .035, .07, g); f.scale.set(.85, .4, 1.25); return f; };
    return Object.assign(g, { body, F, bm, beak, gape, wl: wing(-1), wr: wing(1), fl: foot(-1), fr: foot(1), act: null, at: 0, next: 5, yaw: 0, hop: 0 });
  }
  function animate(p, t, walk) {
    p.body.rotation.set(0, 0, 0); p.body.position.set(0, 0, 0); p.wl.rotation.z = -.12; p.wr.rotation.z = .12; p.wl.rotation.x = p.wr.rotation.x = 0; p.fl.position.y = p.fr.position.y = .035; p.fl.position.z = p.fr.position.z = .07; let f = 'idle';
    if (walk) { const s = Math.sin(t * 11); p.body.rotation.z = s * .13; p.body.position.y = Math.abs(s) * .035; p.fl.position.y += Math.max(0, s) * .09; p.fr.position.y += Math.max(0, -s) * .09; p.wl.rotation.z = -.55 - s * .15; p.wr.rotation.z = .55 - s * .15; p.act = null; p.next = t + 3; }
    else {
      p.body.scale.y = 1 + Math.sin(t * 2.4) * .012; if (t % 3.7 < .13) f = 'blink';
      if (!p.act && t > p.next) { p.act = p.last === 'yawn' ? 'scratch' : 'yawn'; p.last = p.act; p.at = t; }
      const k = t - p.at;
      if (p.act === 'yawn') { if (k < 2) { f = k > .35 && k < 1.6 ? 'yawn' : 'blink'; const e = Math.sin(Math.min(1, k / 2) * Math.PI); p.body.rotation.x = -e * .2; p.wl.rotation.z = -.12 - e * 1.7; p.wr.rotation.z = .12 + e * 1.7; } else { p.act = null; p.next = t + 4; } }
      if (p.act === 'scratch') { if (k < 2.2) { f = 'blink'; p.body.rotation.z = -.1; p.body.rotation.y = -.5; p.wl.rotation.x = 1.0 + Math.sin(k * 20) * .22; p.wl.rotation.z = -.25; } else { p.act = null; p.next = t + 4; } }
      if (p.act === 'joy') { if (k < 1.6) { p.body.position.y = Math.abs(Math.sin(k * 8)) * .16; p.wl.rotation.z = -1.9; p.wr.rotation.z = 1.9; } else p.act = null; }
    }
    p.bm.uniforms.map.value = p.F[f]; const y = p.act === 'yawn' ? t - p.at : 9; p.gape(Math.max(0, Math.min(1, (y - .3) * 6, (1.65 - y) * 6)));
  }
  const front = z => { const a = z.r * Math.PI / 180; return new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); };
  // в зале стоит сбоку от автомата, чтобы не загораживать экран; играть запрыгивает на табурет
  const spot = i => { const z = zones[order[i]], f = front(z), v = new THREE.Vector3(z.x, 0, z.z); if (z.at && mode === 'hall' && W / H >= 1.15) return new THREE.Vector3(z.at[0], 0, z.at[1]); if (mode === 'game') { v.add(f.multiplyScalar(z.d)); v.y = z.h; } else if (W / H < 1.15 && mode !== 'title') { const n = z.n || [z.s[0] > 0 ? .62 : -.62, 1.15]; v.add(f.clone().multiplyScalar(n[1])).add(new THREE.Vector3(f.z, 0, -f.x).multiplyScalar(n[0])); } else v.add(f.clone().multiplyScalar(z.s[1])).add(new THREE.Vector3(f.z, 0, -f.x).multiplyScalar(z.s[0])); return v; };

  // мебель, которую пингвин обходит: x, z, радиус (автоматы, два табурета, пуф-мимик, три обычных пуфа, два телевизора); места из blender/hall.py
  const solid = [[-3.15, 1.55, .6], [-1.42, .95, .6], [.82, .85, .6], [2.42, 1.15, .6], [3.42, 2.28, .7], [-2.45, 2.55, .2], [.73, 2.15, .2], [3.8, 3.22, .52], [-2.42, .66, .42], [-.27, .56, .42], [3.27, 1.08, .46], [-4.06, 1.92, .62]], BODY = .36;
  function route(a, b) {
    const far = (p, o) => Math.hypot(p[0] - o[0], p[1] - o[1]), O = solid.map(o => { const r = Math.min(o[2] + BODY, far(a, o) - .01, far(b, o) - .01); return [o[0], o[1], r < BODY ? 0 : r]; });
    const free = (p, q) => O.every(o => { const x = q[0] - p[0], z = q[1] - p[1], k = Math.max(0, Math.min(1, ((o[0] - p[0]) * x + (o[1] - p[1]) * z) / (x * x + z * z || 1))); return Math.hypot(p[0] + x * k - o[0], p[1] + z * k - o[1]) >= o[2]; });
    if (free(a, b)) return [b]; const N = [a, b]; for (const o of O) if (o[2]) for (let i = 0; i < 8; i++) { const n = [o[0] + Math.cos(i * Math.PI / 4) * o[2] * 1.1, o[1] + Math.sin(i * Math.PI / 4) * o[2] * 1.1]; if (n[1] > 1.2 && n[1] < 5.5 && Math.abs(n[0]) < 4.1 && O.every(q => far(n, q) >= q[2])) N.push(n); }
    const D = N.map((_, i) => i ? 1e9 : 0), from = [], done = new Set(); for (; ;) { let i = -1; D.forEach((d, j) => { if (!done.has(j) && d < 1e9 && (i < 0 || d < D[i])) i = j; }); if (i < 0) return [b]; if (i === 1) break; done.add(i); N.forEach((n, j) => { const d = D[i] + far(n, N[i]); if (!done.has(j) && d < D[j] && free(N[i], n)) { D[j] = d; from[j] = i; } }); }
    const P = []; for (let i = 1; i; i = from[i]) P.unshift(N[i]); return P;
  }
  let way = [], wayTo = '';

  // --- камера: общий вид, автомат крупно (узкий экран), экран автомата
  const first = () => W / H < 1.15 ? { p: new THREE.Vector3(.5, 1.5, 7.6), l: new THREE.Vector3(.5, .42, 3.7), fov: 48 } : { p: new THREE.Vector3(-.75, 1.2, 6.55), l: new THREE.Vector3(-.95, 1.02, 0), fov: 44 };
  // где пингвин ждёт на первом экране; чем уже окно, тем он ближе к билету. Сдвинешь его, поправь отступ #title в style.css
  const waits = () => W / H < 1.15 ? new THREE.Vector3(-.1, 0, 1.9) : new THREE.Vector3(.45 - Math.max(0, 1.6 - W / H) * .9, 0, 3.45);
  // его место и рост на странице: там затемнение первого экрана слабее
  function lamp() { const q = first(), c = new THREE.PerspectiveCamera(q.fov, W / H, .1, 60), g = waits(), st = document.getElementById('title').style; c.position.copy(q.p); c.lookAt(q.l); c.updateMatrixWorld(); const a = g.clone().project(c), b = g.clone().setY(1.12).project(c); st.setProperty('--px', (a.x + 1) * 50 + '%'); st.setProperty('--py', 50 - (a.y + b.y) * 25 + '%'); st.setProperty('--ph', (b.y - a.y) * 50 + 'vh'); }
  function shot() {
    const asp = W / H, z = zones[order[sel]], f = front(z), P = new THREE.Vector3(z.x, 0, z.z);
    if (mode === 'game' && z.eye) { const e = z.eye; return { p: e.c.clone().add(e.n.clone().multiplyScalar(Math.max(e.h / .8, e.w / .98 / asp) / (2 * Math.tan(21 * Math.PI / 180)))), l: e.c, fov: 42 }; }
    if (mode === 'game') { const s = new THREE.Vector3(z.x, 1.36, z.z); return { p: s.clone().add(f.clone().multiplyScalar(asp < 1 ? 1.25 : .95)).setY(1.5), l: s, fov: 42 }; }
    if (asp < 1.15) { const c = f.clone().lerp(new THREE.Vector3(0, 0, 1), .35).normalize(), l = P.clone().add(f.clone().multiplyScalar(.35)); if (mode === 'title') return first(); // пока пингвин идёт, камера шагает рядом и держит его ближе к середине, у автомата возвращается на место
      const q = { p: l.clone().add(c.multiplyScalar(5.7)).setY(2.05), l: l.setY(.98).add(new THREE.Vector3(f.z, 0, -f.x).multiplyScalar(z.side ?? (z.s[0] > 0 ? .2 : -.2))), fov: 44 }; if (pin && mode === 'hall') { const g = spot(sel), r = new THREE.Vector3(c.z, 0, -c.x).normalize(), o = g.clone().sub(q.l).dot(r), u = pin.position.clone().sub(g).setY(0), far = Math.min(1, u.length() * 1.6); u.z *= .6; u.add(r.multiplyScalar(o * far)); q.p.add(u); q.l.add(u); } return q; }
    if (mode === 'title') return first();
    const k = Math.max(1, 1.72 / asp), lean = z.x * .07;
    return { p: new THREE.Vector3(.25 + lean, 2.75, 1.6 + 7.0 * k), l: new THREE.Vector3(.1 + lean * 1.4, .92 - (k - 1) * 1.7, 1.35), fov: 44 }; // чем квадратнее окно, тем ниже взгляд: меньше потолка
  }
  // телефон стоя: сцена поднимается в свободное место между шапкой и билетом (low = верх билета в пикселях страницы)
  let low = 0, lift = 0;
  const raise = k => { const to = W / H < 1.15 && mode === 'hall' && low ? ((innerHeight - low - 58) / 2 + (order[sel] === 'hack' ? 16 : 0)) / innerHeight * H : mode === 'hall' && low && innerHeight < 561 ? Math.max(0, .72 * innerHeight - low + 4) / innerHeight * H : 0; lift += (to - lift) * k; if (lift > .5) cam.setViewOffset(W, H, 0, lift, W, H); else if (cam.view && cam.view.enabled) cam.clearViewOffset(); };
  const cur = { p: null, l: null, fov: 41 };
  function size() {
    const w = innerWidth, h = innerHeight, s = Math.max(1, Math.round(Math.min(w, h * 1.7) / (w < 700 ? 330 : 700) * 2) / 2);
    W = Math.ceil(w / s); H = Math.ceil(h / s); ren.setPixelRatio(1); ren.setSize(W, H, false); res.value.set(W, H); cam.aspect = w / h; cam.updateProjectionMatrix(); lamp();
  }
  function glow(x, y, z, r, color, a = .5) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow.t || (glow.t = (() => { const c = cv(32, 32), g = c.getContext('2d'), d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(.3, '#777'); d.addColorStop(1, '#000'); g.fillStyle = d; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })()), color, blending: THREE.AdditiveBlending, transparent: true, opacity: a, depthWrite: false })); o.scale.setScalar(r); o.position.set(x, y, z); o.a = a; scene.add(o); halos.push(o); return o; }

  // --- на экранах автоматов идёт сама игра
  const pieces = new Image(); pieces.src = 'tex/pieces.png'; const film = () => Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto' }), films = { pingvi: film(), dome: film(), mini: film(), hack: film(), night: film() };
  function drawFilms() { for (const k in films) { const v = films[k], a = attract[k]; if (!v.src) continue; if (!calm && v.paused) v.play().catch(() => { }); if (v.readyState < 2) continue; a.g.drawImage(v, 0, 0, a.w, a.h); a.tex.needsUpdate = true; } }

  // старый телевизор слева: тусклый экран с еле заметной рябью. Это фон, внимание должно оставаться на автоматах
  const tubes = {}; let tubeAt = -1;
  function drawTubes(t) {
    if (!tubes.tva || t - tubeAt < .12 || calm && tubeAt >= 0) return; tubeAt = t; const { g, w, h, tex } = tubes.tva, d = g.createImageData(w, h), k = calm ? 1 : 1 + .06 * Math.sin(t * 1.7);
    for (let i = 0; i < w * h; i++) { const v = (52 + Math.random() * 14) * k; d.data.set([v * .8, v * .92, v * 1.3, 255], i * 4); } g.putImageData(d, 0, 0); tex.needsUpdate = true;
  }
  const FILM = { pingvi: 'pv', dome: 'dm', night: 'ny', mini: 'mn', hack: 'hk' };
  async function load(progress) {
    const box = Load.file('hall.json', progress);
    for (const k of order) Load.now(`media/${FILM[k]}-hall.mp4`).then(u => { films[k].src = u; });
    const D = JSON.parse(await (await box).text());
    ren = new THREE.WebGLRenderer({ canvas: document.getElementById('hall'), antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); ren.outputEncoding = THREE.LinearEncoding;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x120b24); cam = new THREE.PerspectiveCamera(41, 1, .1, 60);
    const lcd = (w, h) => { const c = cv(w, h); return { w, h, g: c.getContext('2d'), tex: near(new THREE.CanvasTexture(c)) }; }; attract = { pingvi: lcd(188, 130), dome: lcd(140, 130), mini: lcd(140, 134), hack: lcd(164, 130), night: lcd(168, 130) }; tubes.tva = lcd(24, 18);
    // комната кончается у камеры (z = 6.6): в квадратном окне был виден край. Продолжаем её зеркальной копией крайней полосы, узор и свет сходятся без шва
    for (const n of ['carpet', 'ceil', 'wall', 'panel', 'trim']) { const m = D.mesh[n], E = 6.6, from = n === 'trim' ? E - .05 : E - 3.2, N = m.p.length / 9; for (let t = 0; t < N; t++) { if (Math.max(m.p[t * 9 + 2], m.p[t * 9 + 5], m.p[t * 9 + 8]) < from) continue; for (const v of [0, 2, 1]) { const i = (t * 3 + v) * 3, j = (t * 3 + v) * 2; m.p.push(m.p[i], m.p[i + 1], 2 * E - m.p[i + 2]); m.u.push(m.u[j], m.u[j + 1]); m.c.push(m.c[i], m.c[i + 1], m.c[i + 2]); } } }
    for (const [name, m] of Object.entries(D.mesh)) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(m.u, 2)); g.setAttribute('col', new THREE.Uint8BufferAttribute(m.c, 3, true)); g.computeVertexNormals(); if (m.m) g.setAttribute('own', new THREE.Float32BufferAttribute(new Float32Array(m.p.length / 3).fill(1, 0, m.m), 1));
      const em = /^(em_|scr_)/.test(name) ? 1 : 0, base = name.replace(/^em_/, ''); let map = null, tint;
      if (/^c_/.test(base)) tint = base.split('_').slice(1).map(v => (v / 255) ** 1.15); else if (/^scr_/.test(name)) map = attract[name.slice(4)]?.tex || tex('soon'); else if (/^em_tv/.test(name)) map = tubes[base].tex; else if (!/^em_(lamp|edge)$/.test(name)) map = tex(name);
      if (name === 'em_lamp') tint = [1, .95, .7]; if (name === 'em_edge') tint = [.15, .32, .52]; tint = tint || paint[name];
      const mt = M(map, { em, tint, gain: 1 }); mats[name] = mt; scene.add(new THREE.Mesh(g, mt));
    }
    for (const [k, [x, z, r]] of Object.entries(D.zones)) zones[k] = { x, z, r, d: 1.15, h: 0, s: [.85, .75] };
    zones.pingvi.h = zones.night.h = .61; zones.night.d = 1.3; zones.hack.d = 1.35; zones.mini.s = [-.95, .8]; zones.hack.at = [2.4, 2.75]; zones.hack.side = .46; zones.hack.n = [.3, 1.5]; zones.night.s = [1.0, .8];
    // у «электроники» и компьютера экран ниже и в стороне от оси корпуса: камера въезжает по самому экрану из модели (центр, наклон, размер)
    for (const k of ['night', 'hack']) { const p = D.mesh['scr_' + k].p, v = []; for (let i = 0; i < p.length; i += 3) v.push(new THREE.Vector3(p[i], p[i + 1], p[i + 2])); const c = new THREE.Box3().setFromPoints(v).getCenter(new THREE.Vector3()), n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize(); if (n.dot(front(zones[k])) < 0) n.negate(); const r = new THREE.Vector3(n.z, 0, -n.x).normalize(), u = n.clone().cross(r), span = a => { const d = v.map(q => q.dot(a)); return Math.max(...d) - Math.min(...d); }; zones[k].eye = { c, n, w: span(r), h: span(u) }; }
    order.forEach((k, i) => { const z = zones[k], f = front(z), r = k === 'hack' ? 1.6 : 1.35; spots.value[i].set(z.x + f.x * .45, z.z + f.z * .45, r); });
    order.forEach((k, i) => { const z = zones[k], b = new THREE.Mesh(new THREE.BoxGeometry(k === 'hack' ? 2 : 1.35, 2.5, 1.2), new THREE.MeshBasicMaterial({ visible: false })); b.position.set(z.x, 1.2, z.z); if (k === 'hack') b.position.add(new THREE.Vector3(.17, 0, .25)); b.rotation.y = z.r * Math.PI / 180; b.i = i; b.updateMatrixWorld(); scene.add(b); z.box = b; });
    const pile = new THREE.Mesh(new THREE.BoxGeometry(1, 1.4, .8), new THREE.MeshBasicMaterial({ visible: false })); pile.position.set(-4.06, .7, 1.92); pile.rotation.y = 34 * Math.PI / 180; pile.i = -1; pile.updateMatrixWorld(); scene.add(pile);
    for (const x of [-2.2, 2.2]) glow(x, 2.68, 3.2, 1.7, 0xffc890, .55);
    const lz = zones.pingvi; glow(lz.x, 2.5, lz.z, 1.1, 0xfff0b0, .7); glow(-.22, 2.06, .25, 2.6, 0x5a6cff, .25);
    // луч маяка на крыше автомата
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 2.6, .32, 0, 2.6, -.32, 0, 0, 0, 0, -2.6, .32, 0, -2.6, -.32, 0], 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute([.5, .46, .3, 0, 0, 0, 0, 0, 0, .5, .46, .3, 0, 0, 0, 0, 0, 0], 3));
    const beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(lz.x, 2.5, lz.z); scene.add(beam); Hall.beam = beam;
    pin = penguin(); pin.scale.setScalar(1.12); pin.position.set(.45, 0, 3.45); scene.add(pin); Hall.pin = pin;
    // снег за окном и пылинки в свете ламп
    const N = 70, dp = new Float32Array(N * 3); for (let i = 0; i < N; i++) dp.set([Math.random() * 1.6 - 1.02, 1.5 + Math.random() * 1.15, .035], i * 3); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); Hall.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe8f0ff, size: 1.4, sizeAttenuation: false })); scene.add(Hall.snow);
    addEventListener('resize', size); size(); const s = shot(); cur.p = s.p; cur.l = s.l; cur.fov = s.fov;
    const el = ren.domElement, ray = new THREE.Raycaster(), hit = e => { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); return ray.intersectObjects([...order.map(k => zones[k].box), pile])[0]?.object.i ?? -1; };
    let sx = 0; el.addEventListener('pointerdown', e => sx = e.clientX);
    el.addEventListener('pointerup', e => { if (mode !== 'hall') return; const dx = e.clientX - sx; if (Math.abs(dx) > 50) return onPick('move', dx < 0 ? 1 : -1); const i = hit(e); if (i >= 0) onPick('zone', i); });
    el.addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; el.style.cursor = mode === 'hall' && hit(e) >= 0 ? 'pointer' : ''; });
    requestAnimationFrame(tick);
  }
  // --- комната с телевизором (или автомат крупно, виды cabw и cabt, blender/cab.py), в ней открывается кейс. Картинка из blender/room.py в трёх слоях света: лампа, экран и огоньки; свет экрана красится цветом ролика
  const ROOM = { wide: [-2.3, 3.5, -1.25, 2.15, 1.04], tall: [-1.7, 1.7, -3.3, 2.1, 1.28], cabw: [-2.1, 2.1, -.85, 1.75, 1.15], cabt: [-1.45, 1.45, -1.75, 3.15, 1.85] }, shelf = {}, glowTo = new THREE.Vector3(.5, .45, .6), lit = new THREE.Vector3(), dusk = new THREE.Color(0x0a0610); power = [1, 1]; let room = null, quad = null, again = false;
  // у корпусов из blender/cab2.py картинка шире и выше, у TulaHack экран с полосой окна
  const boxOf = (z, v) => v[0] !== 'c' || z === 'pingvi' ? ROOM[v] : v === 'cabt' ? [-1.45, 1.45, -1.75, 3.35, z === 'hack' ? 1.92 : 1.85] : [-2.35, 2.35, -.95, 1.9, z === 'hack' ? 1.22 : 1.15];
  const sheets = (z, v) => ['lamp', 'tv', 'fx'].map(l => `room/${z}_${v}_${l}.jpg`);
  const layers = (z, v) => shelf[z + v] || (shelf[z + v] = Promise.all(sheets(z, v).map(p => Load.now(p).then(u => tl.loadAsync(u)).then(async t => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; await t.image.decode?.().catch(() => { }); ren.initTexture(t); return t; }))).catch(e => { delete shelf[z + v]; throw e; }));
  function setRoom(z, v) {
    if (!z) { room = null; again = true; return; } const key = z + v; if (room?.key === key) return;
    if (!quad) { const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: null }, b: { value: null }, c: { value: null }, map: { value: new THREE.Vector4(0, 0, 1, 1) }, tv: { value: glowTo.clone() }, fx: { value: 1 }, on: { value: 0 }, dis: { value: 0 } }, vertexShader: 'varying vec2 vU,vS; uniform vec4 map; void main(){ vS=uv; vU=map.xy+uv*map.zw; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform sampler2D a,b,c; uniform vec3 tv; uniform float fx,on,dis; varying vec2 vU,vS; float b2(vec2 q){q=floor(q);return fract(q.x/2.+q.y*q.y*.75);} float b4(vec2 q){return b2(.5*q)*.25+b2(q);} vec3 l(vec3 x){return pow(x,vec3(2.2));}
void main(){ if(dis>.5&&on<b4(gl_FragCoord.xy)*.98+.01)discard; vec2 u=clamp(vU,0.,1.),o=abs(vU-u),s=vS-.5; vec3 q=l(texture2D(a,u).rgb)+l(texture2D(b,u).rgb)*tv*1.7+l(texture2D(c,u).rgb)*fx; q*=(1.-dot(s,s)*.8)*(1.-clamp((o.x+o.y)*7.,0.,1.))*max(on,dis); q=pow(clamp(q,0.,1.),vec3(1./2.2)); gl_FragColor=vec4(floor(q*31.+b4(gl_FragCoord.xy))/31.,1.); }` });
      quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false; quad.scene = new THREE.Scene(); quad.scene.add(quad); }
    room = { key, box: boxOf(z, v), ready: false, cab: v[0] === 'c' }; quad.material.uniforms.dis.value = +room.cab; quad.scene.background = room.cab ? null : dusk; quad.visible = false; quad.material.uniforms.on.value = calm ? 1 : 0;
    layers(z, v).then(([a, b, c]) => { if (room?.key !== key) return; const u = quad.material.uniforms; u.a.value = a; u.b.value = b; u.c.value = c; quad.visible = room.ready = true; }).catch(console.error);
  }
  // где на странице стоит экран телевизора: левый верхний угол и число пикселей в одной единице сцены
  const setFrame = (x, y, p) => { if (!room) return; const [X0, X1, Z0, Z1, top] = room.box, el = ren.domElement, w = el.clientWidth / p, h = el.clientHeight / p; quad.material.uniforms.map.value.set((-.8 - x / p - X0) / (X1 - X0), (top + y / p - h - Z0) / (Z1 - Z0), w / (X1 - X0), h / (Z1 - Z0)); };
  // автомат крупно проступает поверх зала россыпью точек, пока зал ещё рисуется
  const mixing = () => room.cab && (!room.ready || quad.material.uniforms.on.value < .995);
  function drawRoom(t, dt) { const u = quad.material.uniforms; if (room.ready) u.on.value = room.cab ? Math.min(1, u.on.value + dt * 3.2) : u.on.value + (1 - u.on.value) * Math.min(1, dt * 5); if (!mixing()) for (const k in films) if (!films[k].paused) films[k].pause(); u.tv.value.lerp(lit.copy(glowTo).multiplyScalar(power[1]), calm ? 1 : Math.min(1, dt * (power[1] ? 7 : 30))); u.fx.value = calm ? 1 : power[0] * (1 + .05 * Math.sin(t * 7.3) + .05 * Math.sin(t * 11.9 + 1) + .04 * Math.sin(t * 2.1)); if (room.cab && u.on.value < 1) { ren.autoClear = false; ren.render(quad.scene, cam); ren.autoClear = true; } else ren.render(quad.scene, cam); }
  let last = 0, stepAt = 0;
  function tick(ms) {
    requestAnimationFrame(tick); if (room && !mixing()) { const t = ms / 1000, dt = Math.min(.05, t - last); last = t; return drawRoom(t, dt); } if (!running && !again && !room) return; again = false; const t = ms / 1000, dt = Math.min(.05, t - last); last = t; const s = shot(), tall = W / H < 1.15 && mode === 'hall', k = calm ? 1 : 1 - Math.exp(-dt * (mode === 'game' ? 4.2 : tall ? 6.5 : 3));
    cur.p.lerp(s.p, k); cur.l.lerp(s.l, k); cur.fov += (s.fov - cur.fov) * k; const sw = calm || mode === 'game' ? 0 : 1; cam.fov = cur.fov; raise(k); cam.updateProjectionMatrix(); cam.position.copy(cur.p); cam.position.x += sw * (mx * .7 + Math.sin(t * .35) * .06); cam.position.y += sw * (-my * .35 + Math.sin(t * .5) * .03); cam.lookAt(cur.l);
    // пингвин идёт к выбранному автомату и запрыгивает на табурет
    const goal = mode === 'title' ? waits() : spot(sel), d = goal.clone().sub(pin.position); const flat = Math.hypot(d.x, d.z), walk = flat > .04, to = goal.x.toFixed(2) + goal.z.toFixed(2); if (to !== wayTo) { wayTo = to; way = route([pin.position.x, pin.position.z], [goal.x, goal.z]); } while (way.length > 1 && Math.hypot(way[0][0] - pin.position.x, way[0][1] - pin.position.z) < .05) way.shift();
    if (walk) { const wx = way[0][0] - pin.position.x, wz = way[0][1] - pin.position.z, leg = Math.hypot(wx, wz) || 1, v = Math.min(leg, dt * (flat > 3 ? 3.4 : 2.5) * (tall ? .8 : 1)); pin.position.x += wx / leg * v; pin.position.z += wz / leg * v; pin.yaw = Math.atan2(wx, wz); if (t - stepAt > .28) { stepAt = t; onStep(); } } else { const z = zones[order[sel]]; pin.yaw = mode === 'game' ? Math.atan2(z.x - pin.position.x, z.z - pin.position.z) : Math.atan2(cam.position.x - pin.position.x, cam.position.z - pin.position.z); }
    const want = flat < .5 ? goal.y : 0; pin.position.y += (want - pin.position.y) * Math.min(1, dt * 9); let dy = pin.yaw - pin.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); pin.rotation.y += dy * Math.min(1, dt * 9); animate(pin, t, walk && !calm); pin.visible = mode !== 'game' || cur.p.distanceTo(s.p) > 1.4;
    for (const n of order) { const on = order[sel] === n && mode !== 'title'; mats['em_m_' + n].uniforms.gain.value = on ? 1.12 + .2 * Math.sin(t * 6) : .8; mats['scr_' + n].uniforms.gain.value = films[n] ? 1.1 : (on ? .95 : .62) + (Math.random() < .03 ? .2 : 0); }
    let i = 0; for (const n in mats) if (/^em_c_/.test(n) && !/236_190/.test(n)) mats[n].uniforms.gain.value = Math.sin(t * 2.4 + i++ * 1.3) > -.2 ? 1.15 : .45;
    drawFilms(); drawTubes(t); Hall.beam.rotation.y = t * .9; if (!calm) { const p = Hall.snow.geometry.attributes.position; for (let j = 0; j < p.count; j++) { let y = p.getY(j) - dt * (.12 + j % 5 * .04); if (y < 1.46) y = 2.64; p.setY(j, y); } p.needsUpdate = true; }
    ren.render(scene, cam); if (room?.ready) drawRoom(t, dt);
  }
  // портрет пингвина для панели игры
  function portrait(canvas, mood) { const sc = new THREE.Scene(); sc.background = new THREE.Color(0x5a2350); const p = penguin(); if (mood === 'joy') { p.wl.rotation.z = -2; p.wr.rotation.z = 2; } p.bm.uniforms.map.value = p.F[mood === 'joy' ? 'blink' : mood]; p.gape(+(mood === 'yawn')); p.rotation.y = -.35; sc.add(p); const c = new THREE.PerspectiveCamera(30, 1, .1, 10); c.position.set(0, .72, 1.75); c.lookAt(0, .52, 0); const r0 = res.value.clone(); res.value.set(96, 96); ren.setSize(96, 96, false); ren.render(sc, c); canvas.getContext('2d').drawImage(ren.domElement, 0, 0, 96, 96, 0, 0, canvas.width, canvas.height); res.value.copy(r0); size(); }
  return { mats, look: look.value, shade: shade.value, glow2: glow2.value, films, sheets, box: boxOf, front: (z, v) => v[0] === 'c' && (z === 'mini' || z === 'dome') ? [`room/${z}_${v}_front.webp`] : [], load, portrait, room: setRoom, frame: setFrame, warm: (z, v) => layers(z, v).catch(() => { }), light: (r, g, b) => glowTo.set(r, g, b), power(fx, tv) { power[0] = fx; power[1] = tv; },   // сила огоньков и экрана: 0 выключен
     view(o) { const b = new THREE.Box3().setFromObject(o); let l = 9, r = -9, d = -9; for (let i = 0; i < 8; i++) { const v = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam); l = Math.min(l, v.x); r = Math.max(r, v.x); d = Math.max(d, -v.y); } return [(l + 1) / 2, (r + 1) / 2, (d + 1) / 2]; }, // где предмет на экране, в долях: слева, справа, низ (для проверок)
     eye: k => { const e = zones[k].eye; if (!e) return ''; const r = new THREE.Vector3(e.n.z, 0, -e.n.x).normalize(), u = e.n.clone().cross(r), q = (a, b) => e.c.clone().add(r.clone().multiplyScalar(a * e.w / 2)).add(u.clone().multiplyScalar(b * e.h / 2)).project(cam), A = q(-1, 1), B = q(1, -1); return [(A.x + 1) / 2, (1 - A.y) / 2, (B.x + 1) / 2, (1 - B.y) / 2].map(x => +x.toFixed(2)); }, // экран автомата в кадре, в долях: слева, сверху, справа, снизу (для проверок)
     order, solid, set low(v) { low = v; }, set sel(i) { sel = i; }, get sel() { return sel; }, set mode(m) { mode = m; }, get mode() { return mode; }, set onPick(f) { onPick = f; }, set onStep(f) { onStep = f; }, set run(v) { running = v; }, joy() { pin.act = 'joy'; pin.at = last; }, set attractText(s) { word = s; }, pieces, beam: null, snow: null, pin: null, arrived: () => cur.p.distanceTo(shot().p) < .12 };
})();
