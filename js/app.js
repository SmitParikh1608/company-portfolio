/* Runs the website: builds the page from projects.js, then draws the live 3D scene.
   You do not need to change this file. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement, N = PROJECTS.length;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const soft = (t) => t * t * (3 - 2 * t);
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const out = (t) => 1 - Math.pow(1 - t, 4);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  /* ---------- 1 Page content from company.js and projects.js ---------- */
  const isSet = (v) => Boolean(v) && !v.startsWith("[");
  $$("[data-company]").forEach((el) => {
    const key = el.dataset.company, value = COMPANY[key] || "";
    const href = key === "phone" ? "tel:" + value.replace(/[^+\d]/g, "") : key === "email" ? "mailto:" + value : "";
    if (href && isSet(value)) { const a = make("a", "", value); a.href = href; el.replaceChildren(a); } else el.textContent = value;
  });
  document.title = COMPANY.name + " | Websites for shops, startups, charities and companies";

  const panels = [], steps = [], chips = [];
  PROJECTS.forEach((p, i) => {
    const panel = make("article", "panel" + (i % 2 ? " right" : ""));
    const still = make("img", "still"); still.dataset.src = p.still; still.alt = p.name;
    const look = make("button", "btn look", "Look closer"); look.type = "button"; look.addEventListener("click", () => setCloser(!closer));
    panel.append(make("p", "kind", p.kind), make("h2", "", p.name), make("p", "", p.text), look, still);
    panels.push(panel); $("#panels").append(panel);
    const step = make("button", "", p.kind); step.type = "button"; step.setAttribute("aria-label", p.name); step.addEventListener("click", () => goTo(i));
    steps.push(step); $("#steps").append(step);
    const chip = make("button", "", p.kind); chip.type = "button"; chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", () => { picked = picked === i ? -1 : i; chips.forEach((c, k) => c.setAttribute("aria-pressed", String(k === picked))); });
    chips.push(chip); $("#chips").append(chip);
  });
  const word = (n) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] || String(n), kinds = new Set(PROJECTS.map((p) => p.kind)).size;
  $("#all h2").textContent = word(N).replace(/^./, (c) => c.toUpperCase()) + (N === 1 ? " project, " : " projects, ") + word(kinds) + (kinds === 1 ? " kind of business" : " kinds of business");
  let picked = -1, closer = false;
  const setCloser = (on) => {
    closer = on; root.classList.toggle("closer", on);
    $$(".look").forEach((b) => { b.textContent = on ? "Step back" : "Look closer"; });
  };
  addEventListener("keydown", (e) => { if (e.key === "Escape") setCloser(false); });

  $("#enquiry").addEventListener("submit", (e) => {
    e.preventDefault();
    const note = $(".form-note"), value = (id) => document.getElementById(id).value.trim();
    const text = ["New enquiry from the website", picked >= 0 ? "Needs: " + PROJECTS[picked].kind : "", "Name: " + value("f-name"), "Contact: " + value("f-reach"), "", value("f-need")].filter((l, k) => l || k === 4).join("\n");
    const number = COMPANY.whatsapp.replace(/\D/g, "");
    const url = number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
      : isSet(COMPANY.email) ? `mailto:${COMPANY.email}?subject=${encodeURIComponent("Website enquiry")}&body=${encodeURIComponent(text)}` : "";
    if (!url) { note.textContent = "This form is not connected yet. Add your WhatsApp number or email in js/company.js."; return; }
    const a = make("a", "", number ? "open WhatsApp" : "open your email app"); a.href = url; a.target = "_blank"; a.rel = "noopener";
    note.replaceChildren("Your message is ready. If nothing opened, ", a, " and press send."); a.click();
  });

  /* ---------- 2 Scrolling ---------- */
  const secs = { work: $("#work"), all: $("#all"), services: $("#services"), contact: $("#contact") };
  secs.work.style.height = N * 105 + 60 + "vh";
  let vw = 1, vh = 1, tall = false;
  const measure = () => { vw = innerWidth; vh = innerHeight; tall = vw < 760 || vw / vh < 0.95; root.classList.toggle("tall", tall); };
  measure();
  const part = (el) => { const r = el.getBoundingClientRect(); return { near: clamp((vh - r.top) / vh), p: clamp(-r.top / Math.max(1, r.height - vh)) }; };
  const goTo = (i) => {
    const top = secs.work.getBoundingClientRect().top + scrollY, len = secs.work.offsetHeight - vh;
    scrollTo({ top: top + len * ((i + 0.22) / N), behavior: calm.matches ? "instant" : "smooth" });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.hash.slice(1), el = document.getElementById(id); if (!el) return;
    e.preventDefault(); setCloser(false);
    if (id === "work") goTo(0); else scrollTo({ top: id === "home" ? 0 : el.getBoundingClientRect().top + scrollY + (id === "services" ? vh * 0.3 : 0), behavior: calm.matches ? "instant" : "smooth" });
  });
  $$(".up").forEach((el) => {
    const io = new IntersectionObserver((list) => { if (list.some((x) => x.isIntersecting)) { el.classList.add("seen"); io.disconnect(); } }, { rootMargin: "0px 0px -3% 0px" });
    io.observe(el);
  });

  /* Words fade before they slide under the menu or a flying screen */
  const words = [["#home .say", 0], ["#home .hint", 0], ["#work .pin > *", 1], ["#all .say", 2], ["#services .say", 3]].map(([q, k]) => [$$(q), k]);
  const fadeWords = (gone) => {
    words.forEach(([els, k]) => els.forEach((el) => { const v = clamp(1 - gone[k]).toFixed(2); if (el.dataset.v !== v) { el.dataset.v = v; el.style.opacity = v === "1.00" ? "" : v; } }));
    root.style.setProperty("--leave", clamp(gone[1]).toFixed(2));
    root.classList.toggle("past", secs.contact.getBoundingClientRect().top < -20);
  };
  let shown = -2, layerOn = -1;
  const updateWords = (f, wp, inWork, svc) => {
    const whole = Math.floor(Math.min(f, N - 0.001)), rest = f - whole, now = !inWork ? -1 : rest < 0.63 || whole >= N - 1 ? whole : rest > 0.92 ? whole + 1 : -1;
    const next = whole + (rest > 0.72 ? 1 : 0);
    if (now !== shown) {
      shown = now;
      panels.forEach((p, k) => { p.classList.toggle("on", k === now); p.classList.toggle("after", k >= (now < 0 ? next : now + 1)); });
      steps.forEach((s, k) => (k === (now < 0 && inWork ? next : now) ? s.setAttribute("aria-current", "true") : s.removeAttribute("aria-current")));
    }
    steps.forEach((s, k) => s.style.setProperty("--p", clamp(f - k).toFixed(3)));
    const on = svc >= 0.86 ? 4 : Math.floor(clamp(svc / 0.86, 0, 0.999) * 4);
    if (on !== layerOn) { layerOn = on; $$("#layers li").forEach((l, k) => l.classList.toggle("on", k === Math.min(on, 3))); $("#layers").classList.toggle("done", on === 4); }
  };

  const flat = () => {
    root.classList.add("flat", "go"); secs.work.style.height = "auto"; $("#pick").textContent = ""; $$(".still").forEach((i) => { i.src = i.dataset.src; }); $$(".up").forEach((e) => e.classList.add("seen"));
    addEventListener("resize", measure);
  };

  /* ---------- 3 The live 3D scene ---------- */
  const start3D = () => {
    const T = THREE, canvas = $("#scene");
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    gl.outputColorSpace = T.SRGBColorSpace; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    let dpr = Math.min(devicePixelRatio || 1, vw < 760 ? 1.5 : 1.75);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.1, 90);
    const col = (h) => new T.Color(h);

    /* Studio light reflected in the metal */
    const room = new T.Scene();
    room.add(new T.Mesh(new T.BoxGeometry(24, 14, 24), new T.MeshBasicMaterial({ color: 0x07080a, side: T.BackSide })));
    [[-3.1, 6.6, 0, 1.9, 0.1, 7, 8], [3.6, 6.6, -1, 1, 0.1, 6, 7], [-11, 2, 2, 0.1, 6, 3, 9], [11, 3, -4, 0.1, 5, 2, 12], [2, 1, 11, 7, 3, 0.1, 1.6], [0, 3, -11, 10, 0.5, 0.1, 10]].forEach(([x, y, z, a, b, c, e]) => {
      const m = new T.Mesh(new T.BoxGeometry(a, b, c), new T.MeshBasicMaterial({ color: new T.Color(e, e, e * 1.03) })); m.position.set(x, y, z); room.add(m);
    });
    const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, 0.03).texture; scene.environmentIntensity = 0.55; pm.dispose();

    /* Shapes */
    const rounded = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
    const slab = (w, h, d, r, b = 0.014) => { const g = new T.ExtrudeGeometry(rounded(w, h, r), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, b); return g; };
    const plate = (w, h, r) => { const g = new T.ShapeGeometry(rounded(w, h, r), 10), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5; } g.setAttribute("uv", new T.BufferAttribute(uv, 2)); return g; };
    const metal = (h, rough = 0.32) => new T.MeshPhysicalMaterial({ color: h, metalness: 1, roughness: rough });
    const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o; };

    /* A glowing screen that shows part of a tall page */
    const WIN = 900 / 2520;
    const glass = (map) => new T.ShaderMaterial({
      uniforms: { map: { value: map }, y: { value: 0 }, win: { value: WIN }, power: { value: 1 }, sheen: { value: 0 }, alpha: { value: 1 } }, transparent: true,
      vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform sampler2D map; uniform float y, win, power, sheen, alpha; varying vec2 v;
        void main(){ vec3 c = texture2D(map, vec2(v.x, 1. - (y + (1. - v.y) * win))).rgb * power;
        float s = smoothstep(.16, .0, abs(v.x * .8 + v.y * .45 - sheen)); c += s * .05; gl_FragColor = vec4(c, alpha);
        #include <colorspace_fragment>
        }`
    });

    /* Backdrop: a circle of coloured light, and a sunrise for the last section */
    const back = new T.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tone: { value: col("#3a1c08") }, c: { value: new T.Vector2(0.7, 0.5) }, asp: { value: 1 }, R: { value: 0.42 }, str: { value: 1 }, edge: { value: 0 }, dawn: { value: 0 }, t: { value: 0 }, a: { value: col("#8f8b9c") }, b: { value: col("#dd9468") }, d: { value: col("#f6c595") } },
      vertexShader: "varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }",
      fragmentShader: `varying vec2 v; uniform vec3 tone, a, b, d; uniform vec2 c; uniform float asp, R, str, edge, dawn, t;
        float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ vec2 p = (v - c) * vec2(asp, 1.); float l = length(p);
        float disc = 1. - smoothstep(R * .93, R * 1.03, l), halo = exp(-l * l / (R * R) * 1.25);
        vec3 k = vec3(.0016, .0013, .0016) + tone * (disc * .62 * edge + halo * .5) * str;
        k *= 1. - .55 * smoothstep(.45, 1.25, length((v - .5) * vec2(1.35, 1.)));
        vec3 s = mix(d, b, smoothstep(0., .4, v.y)); s = mix(s, a, smoothstep(.36, 1., v.y)); k = mix(k, s, dawn);
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (n(v * vec2(913., 617.) + fract(t)) - .5) * .014; }`
    });
    const bg = new T.Mesh(new T.PlaneGeometry(2, 2), back); bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);

    /* City lights far behind, and fine dust close by */
    const lights = (n, box, size, warm) => {
      const p = new Float32Array(n * 3), s = new Float32Array(n * 2), c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        p.set([(Math.random() - 0.5) * box[0], box[1] + Math.pow(Math.random(), 1.5) * box[2], box[3] - Math.random() * box[4]], i * 3);
        s.set([size * (0.45 + Math.random() * 0.75), Math.random() * 6.28], i * 2); const k = col(warm[i % warm.length]); c.set([k.r, k.g, k.b], i * 3);
      }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("s", new T.BufferAttribute(s, 2)); g.setAttribute("c", new T.BufferAttribute(c, 3));
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 }, o: { value: 1 }, up: { value: 0 }, clear: { value: size > 100 && !tall ? 1 : 0 }, soft: { value: size > 100 ? 0.16 : 0.9 } },
        vertexShader: `attribute vec2 s; attribute vec3 c; uniform float t, px, up, clear; varying vec3 k; varying float f;
          void main(){ vec3 q = position; q.x += sin(t * .11 + s.y * 3.) * .7; q.y += sin(t * .17 + s.y) * .3 + up * (2. + s.y); vec4 m = modelViewMatrix * vec4(q, 1.);
          k = c; f = .55 + .45 * sin(t * .7 + s.y * 5.); gl_Position = projectionMatrix * m; f *= mix(1., .12 + .88 * smoothstep(-.35, .3, gl_Position.x / gl_Position.w), clear) * (1. - .9 * smoothstep(.62, .86, gl_Position.y / gl_Position.w)); gl_PointSize = s.x * px / -m.z; }`,
        fragmentShader: `varying vec3 k; varying float f; uniform float o, soft; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
          float a = (1. - smoothstep(1. - soft, 1., d)) * (.62 + .38 * d); gl_FragColor = vec4(k * a * f * o, a * f * o);
          #include <colorspace_fragment>
          }` });
      const pts = new T.Points(g, m); pts.frustumCulled = false; scene.add(pts); return m;
    };
    const city = lights(tall ? 60 : 110, [34, -0.6, 9, -11, 9], 900, ["#ffb35c", "#ff8a3a", "#ffe0b0", "#ff6438", "#8fbcff", "#fff0d8"]);
    const dust = lights(tall ? 50 : 120, [16, -3, 9, 4, 12], 26, ["#ffffff", "#ffe8cc"]);

    /* The laptop */
    const lap = new T.Group(); scene.add(lap);
    const body = new T.Group(); lap.add(body);
    const alu = metal(0x9c9ea4, 0.38), dark = new T.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.6 }), black = new T.MeshPhysicalMaterial({ color: 0x020203, roughness: 0.16 });
    const base = mesh(slab(3.12, 2.18, 0.11, 0.12).rotateX(-Math.PI / 2), alu, body);
    mesh(plate(2.76, 1.04, 0.045).rotateX(-Math.PI / 2), dark, body, 0, 0.1112, -0.41);
    mesh(plate(1.26, 0.76, 0.045).rotateX(-Math.PI / 2), metal(0xa2a4a9, 0.24), body, 0, 0.1112, 0.62);
    const keys = []; [14, 14, 13, 12].forEach((n, r) => { const w = (2.66 - (n - 1) * 0.024) / n; for (let i = 0; i < n; i++) keys.push([-1.33 + w / 2 + i * (w + 0.024), -0.81 + r * 0.2, w]); });
    let kx = -1.33; [0.17, 0.17, 0.17, 0.21, 1.05, 0.21, 0.17, 0.17, 0.17].forEach((w) => { keys.push([kx + w / 2, -0.01, w]); kx += w + 0.024; });
    const caps = new T.InstancedMesh(slab(0.17, 0.17, 0.02, 0.026, 0.005).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x17181b, roughness: 0.52 }), keys.length);
    const mat = new T.Matrix4(); keys.forEach(([x, z, w], i) => caps.setMatrixAt(i, mat.makeScale(w / 0.17, 1, 1).setPosition(x, 0.113, z))); body.add(caps);
    mesh(new T.CylinderGeometry(0.045, 0.045, 2.3, 20).rotateZ(Math.PI / 2), metal(0x3a3b3f, 0.4), body, 0, 0.1, -1.07);
    const lid = new T.Group(); lid.position.set(0, 0.125, -1.06); body.add(lid);
    const cover = mesh(slab(3.12, 2.06, 0.05, 0.12), alu, lid, 0, 1.05, -0.05);
    mesh(plate(3.085, 2.025, 0.105), black, lid, 0, 1.05, 0.0015);
    const show = mesh(plate(2.96, 1.85, 0.05), glass(null), lid, 0, 1.075, 0.005);
    const mark = mesh(new T.CircleGeometry(0.15, 40), metal(0x2a2b2f, 0.2), lid, 0, 1.05, -0.0515); mark.rotation.y = Math.PI;
    [base, cover].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    const shine = new T.PointLight(0xffffff, 0, 5, 1.6); shine.position.set(0, 0.9, 0.9); lid.add(shine);

    /* The round stage */
    const stage = new T.Group(); scene.add(stage);
    const paint = new T.MeshStandardMaterial({ color: 0x331100, roughness: 0.72 });
    [[2.62, 0.2, -0.1], [3.25, 0.26, -0.33]].forEach(([r, h, y]) => { const m = mesh(new T.CylinderGeometry(r, r, h, 120), paint, stage, 0, y, 0); m.receiveShadow = true; });
    const spot = new T.SpotLight(0xffe6cc, 300, 40, 0.34, 0.35, 1.7); spot.position.set(-5.4, 8.4, 7.2); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.02; spot.shadow.radius = 5; scene.add(spot, spot.target);
    const rim = new T.DirectionalLight(0xffffff, 1.5); rim.position.set(6, 4, -5); scene.add(rim);

    /* Pictures for the screens */
    let ready = 0; const files = PROJECTS.map((p) => p.screen), maps = [];
    const loader = new T.TextureLoader(), max = gl.capabilities.getMaxAnisotropy();
    const prep = (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, max); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; };
    const loaded = Promise.all(files.map((f, i) => new Promise((ok) => {
      const src = (typeof OFFLINE_SCREENS !== "undefined" && OFFLINE_SCREENS[f]) || f;
      const tick = () => { ready++; $("#load i").style.transform = `scaleX(${ready / N})`; ok(); };
      loader.load(src, (t) => { maps[i] = prep(t); gl.initTexture(t); tick(); }, undefined, () => { const c = document.createElement("canvas"); c.width = 64; c.height = 112; const x = c.getContext("2d"); x.fillStyle = PROJECTS[i].light; x.fillRect(0, 0, 64, 112); maps[i] = prep(new T.CanvasTexture(c)); tick(); });
    })));

    /* Typing screen for the contact section */
    const tc = document.createElement("canvas"); tc.width = 1024; tc.height = 640; const tx = tc.getContext("2d"), typed = prep(new T.CanvasTexture(tc)); typed.generateMipmaps = false; typed.minFilter = T.LinearFilter;
    const lines = ["A shop that is easy to run", "A page investors understand", "A site people want to give to", "Something nobody has made yet"]; let lastType = "";
    const type = (t) => {
      const span = 4.6, k = Math.floor(t / span) % lines.length, u = (t % span) / span, full = lines[k], n = calm.matches ? full.length : Math.round(full.length * clamp(u < 0.8 ? u / 0.42 : (1 - u) / 0.2));
      const s = full.slice(0, n), on = calm.matches || Math.floor(t * 2.2) % 2 === 0, id = s + on; if (id === lastType) return; lastType = id;
      tx.fillStyle = "#14192a"; tx.fillRect(0, 0, 1024, 640); tx.fillStyle = "#f6c595"; tx.font = "600 34px Archivo, Arial, sans-serif"; tx.fillText("Your website", 70, 100);
      tx.fillStyle = "#fff"; tx.font = "640 88px Archivo, Arial, sans-serif"; const words = s.split(" "), rows = [""]; words.forEach((w) => { const r = rows[rows.length - 1]; if (r && tx.measureText(r + " " + w).width > 880) rows.push(w); else rows[rows.length - 1] = r ? r + " " + w : w; });
      rows.forEach((r, i) => tx.fillText(r, 70, 300 + i * 96)); if (on) tx.fillRect(78 + tx.measureText(rows[rows.length - 1]).width, 230 + (rows.length - 1) * 96, 8, 84); typed.needsUpdate = true;
    };

    /* Floating screens */
    const fly = new T.Group(); scene.add(fly);
    const wide = [[0.1, 0.12, 0.75, 0.05, -0.1, 0.03, 1.28], [-3.15, 1.12, -0.7, 0.1, 0.4, 0.08, 1], [3.0, -1.0, 0.3, -0.12, -0.38, 0.08, 1], [3.15, 1.12, -0.6, 0.12, -0.42, -0.08, 1], [-2.85, -1.05, 0.35, -0.12, 0.36, -0.07, 1], [0.3, 1.86, -1.9, 0.22, -0.05, -0.04, 0.95]];
    const spotFor = (i) => tall ? [(i % 2 ? 1 : -1) * 0.98, 1.75 - Math.floor(i / 2) * 1.52, 0, 0.04, (i % 2 ? -1 : 1) * 0.24, (i % 2 ? 1 : -1) * 0.03, 0.82] : wide[i] || [Math.cos(i * 2.4) * 4, Math.sin(i * 2.4) * 2.2, -3, 0, 0, 0, 0.9];
    const frameMat = metal(0x8d9096, 0.28), fg = slab(2.26, 1.44, 0.06, 0.09), pg = plate(2.16, 1.35, 0.06), bz = plate(2.24, 1.42, 0.08);
    const cards = PROJECTS.map((p, i) => { const g = new T.Group(); mesh(fg, frameMat, g, 0, 0, -0.06); mesh(bz, black, g, 0, 0, 0.0015); const s = mesh(pg, glass(null), g, 0, 0, 0.004); s.userData.i = i; g.userData = { s, hot: 0 }; fly.add(g); return g; });

    /* Four layers of one website */
    const draw = (fn) => { const c = document.createElement("canvas"); c.width = 1280; c.height = 800; fn(c.getContext("2d")); return prep(new T.CanvasTexture(c)); };
    const box = (x, a, b, w, h, r = 10) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
    const plan = (x) => {
      x.fillStyle = "rgba(20,40,80,.55)"; box(x, 0, 0, 1280, 800, 24); x.fill(); x.strokeStyle = "rgba(170,205,255,.22)"; x.lineWidth = 1.5; for (let i = 40; i < 1280; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 800); x.stroke(); } for (let i = 40; i < 800; i += 40) { x.beginPath(); x.moveTo(0, i); x.lineTo(1280, i); x.stroke(); }
      x.strokeStyle = "#cfe1ff"; x.lineWidth = 5; [[50, 40, 170, 40], [820, 40, 400, 40], [50, 130, 620, 170], [800, 170, 300, 130], ...[0, 1, 2, 3].map((k) => [50 + k * 298, 350, 280, 340])].forEach((b) => { box(x, ...b); x.stroke(); });
      [0, 1, 2, 3].forEach((k) => { const a = 50 + k * 298; x.lineWidth = 3; x.beginPath(); x.moveTo(a, 350); x.lineTo(a + 280, 690); x.moveTo(a + 280, 350); x.lineTo(a, 690); x.stroke(); });
    };
    const design = (x) => {
      x.fillStyle = "rgba(255,255,255,.93)"; box(x, 0, 0, 1280, 800, 24); x.fill(); x.fillStyle = "#14161a"; x.font = "700 104px Archivo, Arial, sans-serif"; x.fillText("Made slowly,", 50, 205); x.fillText("used daily", 50, 300);
      x.fillStyle = "#1c3f4f"; box(x, 800, 236, 230, 62); x.fill(); x.fillStyle = "#c9c9cd"; [170, 200].forEach((y, k) => { box(x, 800, y - 14, 380 - k * 90, 16, 8); x.fill(); });
      ["#c8d6dc", "#ecd2c2", "#b9c2b0", "#d8c79c"].forEach((c, k) => { x.fillStyle = c; box(x, 50 + k * 298, 350, 280, 340, 14); x.fill(); x.fillStyle = "#14161a"; box(x, 50 + k * 298, 712, 130, 16, 8); x.fill(); });
    };
    const build = (x) => {
      x.fillStyle = "rgba(10,14,16,.9)"; box(x, 0, 0, 1280, 800, 24); x.fill(); x.font = "500 31px ui-monospace, Menlo, Consolas, monospace";
      [["<header>", 0, "#7fd6b0"], ["Shop", 1, "#fff"], ["<nav> New, Tableware, Vases </nav>", 1, "#7fd6b0"], ["</header>", 0, "#7fd6b0"], ["<main>", 0, "#ffb27a"], ["<h1> Made slowly, used daily </h1>", 1, "#fff"], ["products.map(show)", 1, "#9db8ff"], ["  picture, name, price", 1, "#c9c9cd"], ["  add to bag", 1, "#c9c9cd"], ["</main>", 0, "#ffb27a"], ["<form> checkout, pay, confirm </form>", 0, "#9db8ff"], ["<footer> delivery, returns, help </footer>", 0, "#7fd6b0"]].forEach(([s, d, c], k) => { x.fillStyle = "#5a6468"; x.fillText(String(k + 1), 46, 98 + k * 55); x.fillStyle = c; x.fillText(s, 116 + d * 50, 98 + k * 55); });
    };
    const lay = new T.Group(); scene.add(lay); const LW = 3.5, LH = LW * 0.625;
    const sheets = [plan, design, build, null].map((fn, i) => {
      const g = new T.Group(), m = fn ? new T.MeshBasicMaterial({ map: draw(fn), transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false }) : glass(null);
      const p = mesh(plate(LW, LH, 0.06), m, g); p.renderOrder = 2 + i * 2;
      const e = new T.BufferGeometry(), a = LW / 2, b = LH / 2; e.setAttribute("position", new T.BufferAttribute(new Float32Array([-a, -b, 0, a, -b, 0, a, -b, 0, a, b, 0, a, b, 0, -a, b, 0, -a, b, 0, -a, -b, 0]), 3));
      const l = new T.LineSegments(e, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })); l.renderOrder = 3 + i * 2; g.add(l); lay.add(g); g.userData = { m, l: l.material, on: 0, set: (o) => { if (fn) m.opacity = o; else m.uniforms.alpha.value = o; } }; return g;
    });
    const wire = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })); wire.geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(24), 3)); wire.frustumCulled = false; lay.add(wire);

    /* Pointer */
    const ptr = { x: 0, y: 0, sx: 0, sy: 0 }, ray = new T.Raycaster(), v2 = new T.Vector2(); let hot = -1, canPick = false;
    addEventListener("pointermove", (e) => { ptr.x = (e.clientX / vw) * 2 - 1; ptr.y = (e.clientY / vh) * 2 - 1; }, { passive: true });
    const pick = (e) => { if (!canPick) return -1; v2.set((e.clientX / vw) * 2 - 1, 1 - (e.clientY / vh) * 2); ray.setFromCamera(v2, cam); const h = ray.intersectObjects(cards.map((c) => c.userData.s))[0]; return h ? h.object.userData.i : -1; };
    const setHot = (i) => { if (i === hot) return; hot = i; canvas.style.cursor = i >= 0 ? "pointer" : ""; $("#pick").textContent = i >= 0 ? PROJECTS[i].name : tall ? "Tap a screen to open it." : "Point at a screen, then click to open it."; };
    canvas.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") setHot(pick(e)); });
    canvas.addEventListener("click", (e) => { const i = pick(e); if (i >= 0) goTo(i); });

    const resize = () => { measure(); gl.setPixelRatio(dpr); gl.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); back.uniforms.asp.value = vw / vh; [city, dust].forEach((m) => { m.uniforms.px.value = vh * dpr / 900; }); };
    addEventListener("resize", resize); resize(); if (tall) $("#pick").textContent = "Tap a screen to open it.";

    /* ---------- 4 One frame ---------- */
    const tones = PROJECTS.map((p) => col(p.light)), warm = col("#6b2f0c"), deep = col("#123a92"), slate = col("#27506b"), tone = col("#6b2f0c"), tmp = new T.Color(), wp3 = new T.Vector3(), q = new T.Quaternion();
    const sm = { h: 0, f: 0, an: 0, ap: 0, sn: 0, sp: 0, cn: 0, cl: 0 }; let t0 = 0, last = 0, first = true, opened = 0, readY = 0, dawnOn = false;
    const HERO = Math.min(2, N - 1), side = (i) => (tall ? 0 : i % 2 ? -1.85 : 1.85), face = (i) => (i % 2 ? 0.44 : -0.44) * (tall ? 0.6 : 1);
    const slow = []; let shadows = true, fit = 9;

    const frame = (now) => {
      requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); const raw = now - last; last = now; const still = calm.matches; if (!still) t0 += dt; const t = t0;
      /* Lower the sharpness a little on slow devices, so that it stays smooth */
      if (!first && raw < 400) { slow.push(raw); if (slow.length > 50) { const avg = slow.reduce((a, b) => a + b) / slow.length; slow.length = 0; const least = avg > 42 ? 0.75 : 1; if (avg > 25 && dpr > least) { dpr = Math.max(least, dpr - 0.3); resize(); } else if (avg > 34 && shadows) { shadows = false; spot.castShadow = false; } } }

      const w = part(secs.work), a = part(secs.all), s = part(secs.services), c = part(secs.contact), hero = clamp(scrollY / vh);
      const goal = { h: hero, f: w.p * N, an: a.near, ap: a.p, sn: s.near, sp: s.p, cn: c.near, cl: closer ? 1 : 0 };
      const k = still || first ? 1 : 1 - Math.exp(-dt * 7.5); for (const n in sm) sm[n] += (goal[n] - sm[n]) * k;
      updateWords(goal.f, w.p, w.near > 0.75 && a.near < 0.5, s.p); fadeWords([hero * 2.4 - 0.25, a.near * 5, s.near * 3 - 0.3, c.near * 2.2 - 0.5]); if (closer && (w.p <= 0 || w.p >= 1)) setCloser(false);
      ptr.sx += ((still ? 0 : ptr.x) - ptr.sx) * (1 - Math.exp(-dt * 4)); ptr.sy += ((still ? 0 : ptr.y) - ptr.sy) * (1 - Math.exp(-dt * 4)); first = false;

      /* Which project, and how far the laptop has turned */
      let from, to, turn; const f = Math.min(sm.f, N - 0.001), i = Math.floor(f), fr = f - i;
      if (sm.f < 0.012) { from = -1; to = 0; turn = inOut(clamp((sm.h - 0.18) / 0.8)); } else { from = i; to = Math.min(i + 1, N - 1); turn = i < N - 1 ? inOut(clamp((fr - 0.6) / 0.4)) : 0; }
      if (still) turn = turn < 0.5 ? 0 : 1;
      const now_ = turn > 0.5 ? to : from, sideA = from < 0 ? (tall ? 0 : 1.75) : side(from), faceA = from < 0 ? (tall ? -0.3 : -0.52) : face(from);
      opened += ((performance.now() - bornAt > 250 ? 1 : 0) - opened) * (still ? 1 : 1 - Math.exp(-dt * 2.1));
      const leave = soft(clamp(sm.an * 1.15)), arrive = out(clamp((sm.cn - 0.1) / 0.9)), last_ = sm.cn > 0.02;
      const spin = Math.sin(Math.PI * turn), dir = from % 2 === 0 ? 1 : -1;
      const S = tall ? 1.06 : last_ ? 1.08 : 1.24; lap.scale.setScalar(S);
      lap.visible = leave < 0.99 || last_; stage.visible = lap.visible && !last_;
      if (!last_) {
        lap.position.set(lerp(sideA, side(to), turn), spin * 0.5 - leave * 7 + (still ? 0 : Math.sin(t * 0.9) * 0.012), leave * 1.5);
        lap.rotation.set(leave * 0.7, lerp(faceA, face(to), turn) + dir * turn * Math.PI * 2 + ptr.sx * 0.1 * (1 - sm.cl), 0);
        lid.rotation.x = -((lerp(2, 109, out(opened)) - spin * 66) - 90) * Math.PI / 180;
      } else {
        lap.position.set(tall ? 0 : 2.25, lerp(-6, tall ? 0.3 : -0.15, arrive) + Math.max(0, -secs.contact.getBoundingClientRect().top) / vh * 0.611 * fit + (still ? 0 : Math.sin(t * 0.9) * 0.05), 0); lap.rotation.set(0.05, -0.5 * (tall ? 0.5 : 1) + (1 - arrive) * 2.4 + ptr.sx * 0.12, 0);
        lid.rotation.x = -(lerp(8, 108, soft(clamp((sm.cn - 0.45) / 0.5))) - 90) * Math.PI / 180;
      }
      stage.position.set(lap.position.x, lap.position.y * (leave > 0 ? 1 : 0) - (last_ ? 9 : 0), 0); stage.scale.setScalar(S);

      /* What the laptop shows: the page on it scrolls while you scroll */
      const u = show.material.uniforms, pr = now_ < 0 ? HERO : now_;
      if (last_) { if (picked >= 0) { u.map.value = maps[picked]; u.win.value = WIN; readY += (clamp((Math.sin(t * 0.35 - 1.57) + 1) / 2) * PROJECTS[picked].end - readY) * 0.05; } else { type(t); u.map.value = typed; u.win.value = 1; readY = 0; } u.y.value = readY; }
      else { u.map.value = maps[pr] || null; u.win.value = WIN; const read = now_ < 0 ? 0 : now_ === from ? soft(clamp((fr - 0.07) / (i < N - 1 ? 0.5 : 0.8))) : 0; readY += (read * PROJECTS[pr].end - readY) * (turn > 0.45 && turn < 0.55 ? 1 : 0.2); u.y.value = readY; }
      const lit = soft(clamp((opened - 0.55) / 0.4)) * (1 - spin * 0.75); u.power.value = u.map.value ? lit : 0; u.sheen.value = 0.62 + lap.rotation.y * 0.9 + ptr.sx * 0.25; shine.intensity = lit * (last_ ? 1.5 : 5);

      /* Light */
      const A = from < 0 ? warm : tones[from], B = tones[to]; tone.copy(A).lerp(B, turn); tone.lerp(deep, leave); tone.lerp(slate, soft(sm.sn)); if (last_) tmp.copy(tones[Math.max(picked, 0)]);
      back.uniforms.tone.value.copy(tone); paint.color.copy(tone).multiplyScalar(from < 0 ? lerp(0.1, 0.85, turn) : 0.85); shine.color.copy(tone).lerp(tmp.set(0xffffff), 0.65);
      spot.intensity = lerp(from < 0 ? lerp(60, 270, turn) : 270, 130, leave) * (last_ ? 1.1 : 1 - spin * 0.6); spot.target.position.set(lap.position.x, 0.6, 0); spot.position.x = lap.position.x - 5.2; rim.intensity = last_ ? 3 : 1.6;
      const dawn = soft(clamp((sm.cn - 0.05) / 0.8)); back.uniforms.dawn.value = dawn; back.uniforms.t.value = still ? 0 : t % 1; scene.environmentIntensity = lerp(0.5 - spin * 0.2, 1.15, dawn);
      if (dawn > 0.55 !== dawnOn) { dawnOn = !dawnOn; root.classList.toggle("at-dawn", dawnOn); }
      back.uniforms.edge.value = (from < 0 ? turn : 1) * (1 - leave); back.uniforms.str.value = from < 0 ? lerp(0.35, 1, turn) : lerp(1, 0.55, soft(sm.sn));
      city.uniforms.o.value = lerp(from < 0 ? lerp(0.95, 0.0, turn) : 0, 0.0, leave) * out(opened) ; city.uniforms.t.value = dust.uniforms.t.value = t; dust.uniforms.o.value = lerp(0.45, 0.9, leave) * (1 - dawn * 0.4); dust.uniforms.up.value = dawn * 0.6;

      /* Camera */
      fit = Math.max(8.9, (tall ? 4.5 : 9.3) / (0.611 * cam.aspect), tall ? 12.4 : 0); const lift = tall ? -0.2 * 0.611 * fit : 0;
      cam.position.set(ptr.sx * 0.45, 2.05 - ptr.sy * 0.28 + (tall ? 0.2 : 0), fit); wp3.set(ptr.sx * 0.1, (tall ? 1.05 : 1.12) + lift * (1 - sm.cl), 0);
      if (sm.an > 0.4 && !last_) { const v = soft(clamp((sm.an - 0.4) / 0.6)); wp3.y = lerp(wp3.y, tall ? -0.35 : 0.12, v); cam.position.y = lerp(cam.position.y, 0.5 - ptr.sy * 0.3, v); if (tall) wp3.y = lerp(wp3.y, -1.25, soft(sm.sn)); }
      if (sm.cl > 0.002) { /* move right up to the screen */
        show.updateWorldMatrix(true, false); const z = new T.Vector3(0, 0, 0).applyMatrix4(show.matrixWorld); show.getWorldQuaternion(q); const n = new T.Vector3(0, 0, 1).applyQuaternion(q); const need = Math.max((1.85 * S) / 0.611, (2.96 * S) / (0.611 * cam.aspect)) * (tall ? 1.1 : 1.24), e = soft(clamp(sm.cl));
        z.y -= tall ? 0 : 0.17; cam.position.lerp(n.multiplyScalar(need).add(z), e); wp3.lerp(z, e);
      }
      cam.lookAt(wp3); wp3.set(lap.position.x, 1.0 * S, 0).project(cam); back.uniforms.c.value.set(lerp(lap.visible && !last_ ? wp3.x * 0.5 + 0.5 : 0.5, 0.5, leave), lerp(wp3.y * 0.5 + 0.56, 0.5, leave)); back.uniforms.R.value = lerp(tall ? 0.27 : 0.46, 0.75, leave);

      /* Floating screens fly in, drift, and pass the camera on the way out */
      const inn = clamp((sm.an - 0.18) / 0.82), exit = soft(clamp(sm.sn * 1.1)); fly.visible = inn > 0.001 && exit < 0.985; canPick = inn > 0.9 && exit < 0.25; if (!canPick) setHot(-1);
      if (fly.visible) {
        fly.rotation.set(ptr.sy * 0.07, ptr.sx * 0.16 + (sm.ap - 0.5) * 0.34, 0); fly.position.y = tall ? -0.1 : 0.32;
        cards.forEach((g, j) => { const e = out(clamp(inn * 1.5 - j * 0.09)), [x, y, z, rx, ry, rz, sc] = spotFor(j), d = 1 - e, W = still ? 0 : 1; g.userData.hot += ((hot === j ? 1 : 0) - g.userData.hot) * 0.14; const hh = g.userData.hot;
          g.position.set(x * (1 + d * 2.2 + exit * 1.7), y * (1 + d * 2.5 + exit * 1.7) + Math.sin(t * 0.7 + j * 1.7) * 0.055 * W, z - d * 24 + exit * 10.5 + hh * 0.55);
          g.rotation.set(rx * (1 - hh) + d * 2.2, ry * (1 - hh * 0.8) + d * (j % 2 ? 3.4 : -3.4) + Math.sin(t * 0.5 + j) * 0.035 * W, rz * (1 - hh)); g.scale.setScalar(sc * (1 + hh * 0.07));
          const m = g.userData.s.material.uniforms; m.map.value = maps[j] || null; m.power.value = (maps[j] ? 1 : 0) * lerp(0.86, 1.06, hh); m.y.value = still ? 0 : (0.5 - 0.5 * Math.cos(t * 0.24 + j * 0.9)) * PROJECTS[j].end * soft(inn); m.sheen.value = 0.5 + ry + Math.sin(t * 0.4 + j) * 0.5; });
      }

      /* The layers slide apart, light up one by one and become a website */
      const li = out(clamp((sm.sn - 0.25) / 0.75)), up = soft(clamp(sm.cn * 1.3)); lay.visible = li > 0.001 && up < 0.99;
      if (lay.visible) {
        const join = inOut(clamp((sm.sp - 0.84) / 0.13)), step = Math.min(3, Math.floor(clamp(sm.sp / 0.86, 0, 0.999) * 4)), gap = lerp(0.2, tall ? 0.62 : 0.82, li) * (1 - join) + 0.012;
        lay.position.set(tall ? 0 : 2.05, (tall ? 0.2 : 0.25) + up * 6 - (1 - li) * 5, 0); lay.scale.setScalar((tall ? 0.68 : 1) * (1 + join * 0.16)); lay.rotation.set(lerp(0.34, 0.02, join) + ptr.sy * 0.05, lerp(-0.78, -0.2, join) + ptr.sx * 0.14 + (1 - li) * -1.4, 0);
        sheets.forEach((g, j) => { const d = g.userData, on = j === step && join < 0.5 ? 1 : 0; d.on += (on - d.on) * (still ? 1 : 0.1); g.position.set(0, d.on * 0.66 * (1 - join), (j - 1.5) * gap); d.set(lerp(lerp(j > step ? 0.05 : j === 1 ? 0.13 : 0.26, 1, d.on), j === 3 ? 1 : 0, join)); d.l.opacity = lerp(0.35 + d.on * 0.6, j === 3 ? 0.2 : 0, join); });
        const m = sheets[3].userData.m.uniforms; m.map.value = maps[0] || null; m.power.value = maps[0] ? 1 : 0; m.y.value = join > 0.98 && !still ? (0.5 - 0.5 * Math.cos((t - joinedAt) * 0.6)) * 0.5 * PROJECTS[0].end : 0; if (join < 0.98) joinedAt = t;
        const P = wire.geometry.attributes.position; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], n) => { P.setXYZ(n * 2, x * LW / 2, y * LH / 2, -1.5 * gap); P.setXYZ(n * 2 + 1, x * LW / 2, y * LH / 2, 1.5 * gap); }); P.needsUpdate = true; wire.material.opacity = 0.28 * (1 - join);
      }
      gl.render(scene, cam);
    };
    let bornAt = Infinity, joinedAt = 0;
    Promise.race([loaded, new Promise((ok) => setTimeout(ok, 7000))]).then(() => { bornAt = performance.now(); root.classList.add("ready", "go"); requestAnimationFrame((n) => { last = n; frame(n); }); });
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); flat(); });
  };

  try { if (typeof THREE === "undefined") throw 0; start3D(); } catch (e) { flat(); }
})();
