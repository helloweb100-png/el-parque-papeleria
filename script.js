/* =====================================================================
   EL PARQUE PAPELERÍA · script.js
   JS vanilla, sin librerías. Cada módulo va aislado en safe() para que
   un fallo nunca deje la página incompleta. El contenido es visible por
   defecto: html.ready (puesta aquí) activa los estados iniciales ocultos
   y SIEMPRE hay respaldo por geometría que los revela.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- Configuración: el número de WhatsApp vive SOLO aquí ---------- */
  const WHATSAPP_NUMBER = "529224071954"; // formato 52 + 10 dígitos. Vacío = se ocultan botón, formulario y enlaces.

  /* ---------- Utilidades ---------- */
  const doc = document, root = doc.documentElement;
  const $ = (s, c = doc) => c.querySelector(s);
  const $$ = (s, c = doc) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const safe = fn => { try { fn(); } catch (err) { if (window.console) console.warn('[El Parque]', err); } };

  root.classList.add('js', 'ready');
  root.classList.add(reduce ? 'rm' : 'pin');
  const pinOn = !reduce;

  const WA_OK = /^\d{10,15}$/.test(String(WHATSAPP_NUMBER || ''));
  const waUrl = msg => 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);

  /* ---------- 1 · Cargador ---------- */
  let loaderDone = false;
  const heroGo = () => root.classList.add('hero-in');
  safe(function () {
    const L = $('#loader'), num = $('#ldNum');
    const dur = reduce ? 300 : 1550;
    const t0 = performance.now();
    function finish() {
      if (loaderDone) return;
      loaderDone = true;
      if (num) num.textContent = '100';
      if (L) {
        L.classList.add('done');
        setTimeout(() => L.classList.add('gone'), 800);
      }
      root.classList.remove('is-loading');
      setTimeout(heroGo, reduce ? 0 : 280);
      schedule();
    }
    function step(now) {
      if (loaderDone) return;
      const t = clamp((now - t0) / dur);
      if (num) num.textContent = String(Math.round(t * 100));
      if (t >= 1) { setTimeout(finish, 120); return; }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    setTimeout(finish, 2100);        // seguro: nunca más de ~2.1 s
    setTimeout(heroGo, 3200);        // respaldo del titular
  });

  /* ---------- 2 · WhatsApp ---------- */
  safe(function () {
    if (!WA_OK) root.classList.add('no-wa');
    $$('[data-wa]').forEach(a => {
      if (!WA_OK) return;
      a.href = waUrl(a.dataset.waMsg || 'Hola, me gustaría más información.');
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
    $$('[data-wa-text]').forEach(a => {
      if (!WA_OK) return;
      a.href = waUrl('Hola, me gustaría más información.');
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
    const bubble = $('#waBubble'), close = $('#waClose');
    if (bubble && WA_OK) {
      setTimeout(() => { if (!bubble.dataset.closed) bubble.classList.add('show'); }, 6000);
      setTimeout(() => bubble.classList.remove('show'), 20000);
      close && close.addEventListener('click', () => { bubble.dataset.closed = '1'; bubble.classList.remove('show'); });
      const wa = $('#waFloat');
      wa && wa.addEventListener('click', () => { bubble.dataset.closed = '1'; bubble.classList.remove('show'); });
    }
  });

  /* ---------- 3 · Reveal (IntersectionObserver + respaldo por geometría) ---------- */
  const revealEls = $$('[data-reveal]');
  const show = el => el.classList.add('is-in');
  let rio = null;
  function geoReveal() {
    const vh = innerHeight;
    revealEls.forEach(el => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.96 && r.bottom > 0) { show(el); rio && rio.unobserve(el); }
    });
  }
  safe(function () {
    $$('[data-stagger]').forEach(g => {
      $$(':scope > [data-reveal]', g).forEach((c, i) => c.style.setProperty('--d', (i * 80) + 'ms'));
    });
    if ('IntersectionObserver' in window) {
      rio = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { show(e.target); rio.unobserve(e.target); }
      }), { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });
      revealEls.forEach(el => rio.observe(el));
    } else {
      revealEls.forEach(show);
    }
    setTimeout(geoReveal, 2000);
    setTimeout(geoReveal, 4500);
    addEventListener('load', () => setTimeout(geoReveal, 300));
  });

  /* ---------- 4 · Pausa de bucles fuera de vista ---------- */
  safe(function () {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-off', !e.isIntersecting)), { rootMargin: '120px' });
    $$('[data-loop], #inicio, #procTrack, #contacto, #regalos').forEach(el => io.observe(el));
  });

  /* ---------- 5 · Motor de scroll (un único rAF) ---------- */
  const hdr = $('#hdr');
  const scrubs = $$('[data-scrub]');
  const handlers = {};
  const navLinks = $$('[data-nav]');
  const navSecs = ['servicios', 'tramites', 'proceso', 'visitanos', 'contacto'].map(id => $('#' + id)).filter(Boolean);
  let ticking = false;
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }
  function tick() {
    ticking = false;
    const vh = innerHeight, sy = scrollY;
    const docH = root.scrollHeight - vh;
    root.style.setProperty('--sp', docH > 0 ? clamp(sy / docH).toFixed(4) : '0');
    hdr && hdr.classList.toggle('is-scrolled', sy > 8);

    scrubs.forEach(el => {
      const type = el.dataset.scrub;
      const r = el.getBoundingClientRect();
      let p;
      if (type === 'hero') {
        p = clamp(-r.top / Math.max(1, r.height));
        if (Math.abs(p - (el._p === undefined ? -1 : el._p)) > 0.0008) { el._p = p; el.style.setProperty('--hp', p.toFixed(4)); }
        return;
      }
      if (type === 'pin') {
        if (!pinOn) return;
        p = clamp(-r.top / Math.max(1, r.height - vh));
      } else {
        p = clamp((vh - r.top) / (vh + r.height));
      }
      if (Math.abs(p - (el._p === undefined ? -1 : el._p)) < 0.0006) return;
      el._p = p;
      el.style.setProperty('--p', p.toFixed(4));
      const h = handlers[el.id];
      if (h) h(p, el);
    });

    // enlace activo del menú
    let active = '';
    navSecs.forEach(s => {
      const r = s.getBoundingClientRect();
      if (r.top <= vh * 0.4 && r.bottom > vh * 0.4) active = s.id;
    });
    navLinks.forEach(a => a.classList.toggle('is-active', a.dataset.nav === active));

    geoReveal();
  }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', () => { schedule(); safe(placePins); }, { passive: true });
  addEventListener('load', () => { schedule(); safe(placePins); });

  /* ---------- 6 · Menú móvil ---------- */
  safe(function () {
    const burger = $('#burger'), menu = $('#menu');
    if (!burger || !menu) return;
    function setMenu(o) {
      root.classList.toggle('menu-open', o);
      burger.setAttribute('aria-expanded', String(o));
      burger.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', String(!o));
    }
    burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    addEventListener('resize', () => { if (innerWidth >= 900) setMenu(false); });
  });

  /* ---------- 7 · Hero: titular, partículas, inclinación de la pila ---------- */
  safe(function () {
    const h = $('#h1');
    if (!h) return;
    let n = 0;
    $$('.line-in', h).forEach(li => {
      Array.from(li.childNodes).forEach(node => {
        if (node.nodeType === 3) {
          const frag = doc.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(doc.createTextNode(' ')); return; }
            const wd = doc.createElement('span');
            wd.className = 'wd';
            wd.setAttribute('aria-hidden', 'true');
            Array.from(tok).forEach(chr => {
              const s = doc.createElement('span');
              s.className = 'ch';
              s.style.setProperty('--c', n++);
              s.textContent = chr;
              wd.appendChild(s);
            });
            frag.appendChild(wd);
          });
          li.replaceChild(frag, node);
        } else if (node.nodeType === 1) {
          node.classList.add('ch');
          node.style.setProperty('--c', n++);
        }
      });
    });
    h.setAttribute('aria-label', 'Papelería El Parque. Tu idea, nuestro papel.');
  });

  safe(function () {
    const hero = $('#inicio'), cv = $('#parts'), stack = $('#stack');
    if (!hero) return;
    const ctx = cv && !reduce ? cv.getContext('2d') : null;
    let W = 0, H = 0, dpr = 1, ps = [];
    const mouse = { x: -999, y: -999 };
    let tx = 0, ty = 0, cx = 0, cy = 0;
    let visible = true, running = false, last = 0;

    function mk(init) {
      const t = Math.random();
      const type = t < 0.5 ? 0 : t < 0.8 ? 1 : 2;
      return {
        type, x: Math.random() * W, y: init ? Math.random() * H : H + 30,
        s: type === 0 ? 8 + Math.random() * 9 : type === 1 ? 2 + Math.random() * 3 : 5 + Math.random() * 6,
        vy: 0.14 + Math.random() * 0.34, ph: Math.random() * 6.28, sw: 0.2 + Math.random() * 0.4,
        r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.02, ox: 0, oy: 0
      };
    }
    function resize() {
      if (!ctx) return;
      const r = hero.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const N = innerWidth < 700 ? 38 : 70;
      ps = [];
      for (let i = 0; i < N; i++) ps.push(mk(true));
    }
    function star(x, y, r, rot) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r;
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    }
    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.y -= p.vy * dt;
        p.ph += 0.01 * dt;
        p.r += p.vr * dt;
        const bx = p.x + Math.sin(p.ph) * 18 * p.sw;
        const dx = bx + p.ox - mouse.x, dy = p.y + p.oy - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 12100) {
          const d = Math.sqrt(d2) || 1, f = (110 - d) / 110;
          p.ox += (dx / d) * f * 3.2; p.oy += (dy / d) * f * 3.2;
        }
        p.ox *= 0.94; p.oy *= 0.94;
        const x = bx + p.ox, y = p.y + p.oy;
        if (p.y < -30) Object.assign(p, mk(false));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.r);
        if (p.type === 0) {
          ctx.fillStyle = 'rgba(10,22,64,.10)';
          ctx.fillRect(-p.s / 2 + 2, -p.s * 0.7 + 3, p.s, p.s * 1.4);
          ctx.fillStyle = '#fff';
          ctx.fillRect(-p.s / 2, -p.s * 0.7, p.s, p.s * 1.4);
          ctx.fillStyle = 'rgba(30,79,216,.28)';
          ctx.fillRect(-p.s / 2 + 2, -p.s * 0.7 + 3, p.s - 4, 1.4);
          ctx.fillRect(-p.s / 2 + 2, -p.s * 0.7 + 6, p.s - 7, 1.4);
        } else if (p.type === 1) {
          ctx.fillStyle = 'rgba(226,169,27,.85)';
          ctx.beginPath(); ctx.arc(0, 0, p.s, 0, 6.283); ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(246,207,91,.95)';
          star(0, 0, p.s, 0); ctx.fill();
        }
        ctx.restore();
      });
    }
    function frame(now) {
      if (!visible || doc.hidden) { running = false; return; }
      const dt = Math.min(2.5, (now - (last || now)) / 16.67); last = now;
      if (ctx) draw(dt);
      if (stack && !reduce) {
        cx = lerp(cx, tx, 0.08); cy = lerp(cy, ty, 0.08);
        stack.style.setProperty('--tx', cx.toFixed(2));
        stack.style.setProperty('--ty', cy.toFixed(2));
      }
      requestAnimationFrame(frame);
    }
    function kick() { if (!running && visible && !reduce) { running = true; last = 0; requestAnimationFrame(frame); } }

    if (ctx) {
      resize();
      if ('ResizeObserver' in window) new ResizeObserver(() => resize()).observe(hero);
      else addEventListener('resize', resize);
    }
    if (!reduce) {
      hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        hero.style.setProperty('--mx', x + 'px');
        hero.style.setProperty('--my', y + 'px');
        mouse.x = x; mouse.y = y;
        tx = (x / r.width - 0.5) * 18;
        ty = -(y / r.height - 0.5) * 18;
        kick();
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; tx = ty = 0; });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(hero);
      }
      doc.addEventListener('visibilitychange', () => { if (!doc.hidden) kick(); });
      kick();
    }
  });

  /* ---------- 8 · Cinta: duplicar contenido para el bucle ---------- */
  safe(function () {
    $$('.rb-track').forEach(t => {
      const set = $('.rb-set', t);
      if (!set) return;
      const c = set.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      t.appendChild(c);
    });
  });

  /* ---------- 9 · Inclinación 3D con puntero (tarjetas) ---------- */
  safe(function () {
    if (!fine || reduce) return;
    $$('[data-tilt]').forEach(el => {
      const max = parseFloat(el.dataset.tilt) || 6;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', ((px - 0.5) * 2 * max).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-(py - 0.5) * 2 * max).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  });

  /* ---------- 10 · Proceso: la hoja que viaja ---------- */
  safe(function () {
    const track = $('#procTrack'), stage = $('#pstage');
    if (!track || !stage || !pinOn) return;
    const chaps = $$('.chap', stage), rail = $$('.rail li', stage), rings = $$('.ps-rings i', stage), pct = $('.ps-pct', stage);
    const W = 0.176;
    const L = (p, i) => clamp((p - i * W) / W);
    handlers.procTrack = function (p, el) {
      const st = Math.min(5, Math.floor(p / W) + 1);
      if (stage.dataset.stage !== String(st)) {
        stage.dataset.stage = String(st);
        chaps.forEach(c => c.classList.toggle('is-active', Number(c.dataset.n) === st));
        rail.forEach((li, i) => { li.classList.toggle('is-active', i === st - 1); li.classList.toggle('is-done', i < st - 1); });
      }
      const t1 = L(p, 0) * 6;
      const li = Math.min(5, Math.floor(t1));
      el.style.setProperty('--t', t1.toFixed(3));
      el.style.setProperty('--px', (t1 - li).toFixed(3));
      el.style.setProperty('--py', String(li));
      const s2 = L(p, 1);
      el.style.setProperty('--sw', (s2 < 0.5 ? s2 * 2 : 2 - s2 * 2).toFixed(3));
      if (pct) pct.textContent = 'SCAN ' + String(Math.round(s2 * 100)).padStart(3, '0') + '%';
      el.style.setProperty('--p3', L(p, 2).toFixed(3));
      el.style.setProperty('--p4', L(p, 3).toFixed(3));
      const s5 = L(p, 4);
      el.style.setProperty('--p5', s5.toFixed(3));
      const cnt = Math.floor(s5 * 9);
      rings.forEach((r, i) => r.classList.toggle('on', i < cnt));
      stage.classList.toggle('is-final', p > 0.9);
    };
    // estado inicial (p = 0)
    track._p = undefined;
    handlers.procTrack(0, track);
    track.style.setProperty('--p', '0');
  });

  /* ---------- 11 · Visítanos: la foto que se abre ---------- */
  function placePins() {
    const sec = $('#visitanos'), st = sec && $('.vstage', sec);
    if (!st) return;
    const Wd = st.clientWidth, Ht = st.clientHeight;
    if (!Wd || !Ht) return;
    const sc = Math.max(Wd / 1400, Ht / 1678);
    const iw = 1400 * sc, ih = 1678 * sc;
    const ox = (Wd - iw) * 0.5, oy = (Ht - ih) * 0.24;
    $$('.pins li', sec).forEach(li => {
      li.style.left = (ox + iw * Number(li.dataset.x) / 100).toFixed(1) + 'px';
      li.style.top = (oy + ih * Number(li.dataset.y) / 100).toFixed(1) + 'px';
    });
    const cw = Math.min(0.72 * Wd, 300), ch = Math.min(0.54 * Ht, 400);
    sec.style.setProperty('--s0', Math.max(cw / Wd, ch / Ht).toFixed(4));
  }
  safe(function () {
    const sec = $('#visitanos');
    if (!sec) return;
    placePins();
    if (!pinOn) return;
    handlers.visitanos = function (p, el) {
      el.style.setProperty('--e', ease(clamp(p / 0.7)).toFixed(4));
      el.style.setProperty('--c', clamp((p - 0.72) / 0.2).toFixed(3));
    };
    sec.style.setProperty('--e', '0');
    sec.style.setProperty('--c', '0');
  });

  /* ---------- 12 · Regalos: la lupa ---------- */
  safe(function () {
    const frame = $('#lensFrame'), lens = $('#lens');
    if (!frame || !lens) return;
    const img = $('img', frame);
    lens.style.backgroundImage = 'url("' + img.getAttribute('src') + '")';
    const ZOOM = 2.4;
    let W = 0, H = 0, R = 65, iw = 0, ih = 0, ox = 0, oy = 0;
    let cx = 0, cy = 0, tx = 0, ty = 0;
    let mode = 'patrol', holdUntil = 0, visible = false, running = false, dragging = false;

    function measure() {
      const r = frame.getBoundingClientRect();
      W = r.width; H = r.height; R = lens.offsetWidth / 2 || 65;
      const s = Math.max(W / 1600, H / 1040);
      iw = 1600 * s; ih = 1040 * s; ox = (W - iw) / 2; oy = (H - ih) / 2;
      lens.style.backgroundSize = (iw * ZOOM).toFixed(1) + 'px ' + (ih * ZOOM).toFixed(1) + 'px';
    }
    function place() {
      lens.style.transform = 'translate(' + (cx - R).toFixed(1) + 'px,' + (cy - R).toFixed(1) + 'px)';
      lens.style.backgroundPosition = (R - (cx - ox) * ZOOM).toFixed(1) + 'px ' + (R - (cy - oy) * ZOOM).toFixed(1) + 'px';
    }
    function frameLoop(now) {
      if (!visible || doc.hidden) { running = false; return; }
      if (mode === 'hold' && now > holdUntil) mode = 'patrol';
      if (mode === 'patrol') {
        tx = W * (0.5 + 0.36 * Math.sin(now * 0.00042));
        ty = H * (0.5 + 0.34 * Math.sin(now * 0.00063 + 1.2));
      }
      cx = lerp(cx, tx, mode === 'follow' ? 0.35 : 0.08);
      cy = lerp(cy, ty, mode === 'follow' ? 0.35 : 0.08);
      place();
      requestAnimationFrame(frameLoop);
    }
    function kick() { if (!running && visible) { running = true; requestAnimationFrame(frameLoop); } }
    function pos(e) { const r = frame.getBoundingClientRect(); return [clamp(e.clientX - r.left, 0, r.width), clamp(e.clientY - r.top, 0, r.height)]; }

    measure();
    cx = tx = W * 0.35; cy = ty = H * 0.3;
    place();
    addEventListener('resize', () => { measure(); place(); });
    frame.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') mode = 'follow'; });
    frame.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' || dragging) { mode = 'follow'; [tx, ty] = pos(e); kick(); }
    });
    frame.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') dragging = true;
      mode = 'follow'; [tx, ty] = pos(e); kick();
    });
    const endDrag = () => { dragging = false; if (mode === 'follow') { mode = 'hold'; holdUntil = performance.now() + 1500; } };
    frame.addEventListener('pointerup', endDrag);
    frame.addEventListener('pointercancel', endDrag);
    frame.addEventListener('pointerleave', () => { if (mode === 'follow') { mode = 'hold'; holdUntil = performance.now() + 900; } });

    const chips = $$('.lchip');
    chips.forEach(c => c.addEventListener('click', () => {
      const [fx, fy] = c.dataset.lens.split(',').map(Number);
      tx = W * fx / 100; ty = H * fy / 100;
      mode = 'hold'; holdUntil = performance.now() + 3500;
      chips.forEach(o => o.classList.toggle('is-on', o === c));
      if (reduce) { cx = tx; cy = ty; place(); }
      kick();
    }));

    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { measure(); kick(); } }, { threshold: 0.05 }).observe(frame);
    } else {
      mode = 'hold'; holdUntil = Infinity;
      frame.addEventListener('pointermove', e => { [cx, cy] = pos(e); place(); });
    }
  });

  /* ---------- 13 · Lista de útiles ---------- */
  safe(function () {
    const chips = $$('.uchip'), list = $('#nbList'), empty = $('#nbEmpty'), count = $('#nbCount');
    const send = $('#nbSend'), form = $('#uadd'), input = $('#ucustom'), nb = $('#notebook'), pen = $('#nbPencil');
    if (!list || !send) return;
    const items = [];

    function sync(lastLi) {
      count.textContent = String(items.length);
      empty.style.display = items.length ? 'none' : '';
      const off = items.length === 0;
      send.setAttribute('aria-disabled', String(off));
      if (WA_OK) {
        const msg = off
          ? 'Hola, quiero cotizar una lista de útiles.'
          : 'Hola, quiero cotizar esta lista de útiles:\n' + items.map(i => '- ' + i).join('\n');
        send.href = waUrl(msg);
      }
      if (lastLi && pen) {
        const pr = pen.offsetParent ? pen.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
        const lr = lastLi.getBoundingClientRect();
        const tw = $('.nb-t', lastLi).getBoundingClientRect();
        pen.style.left = (tw.right - pr.left + 4) + 'px';
        pen.style.top = (lr.top - pr.top - 8) + 'px';
        pen.classList.remove('go'); void pen.offsetWidth; pen.classList.add('go');
      }
    }
    function find(name) { return $$('li', list).find(li => li.dataset.name === name); }
    function add(name) {
      if (items.includes(name)) return;
      items.push(name);
      const li = doc.createElement('li');
      li.dataset.name = name;
      li.title = 'Toca para quitar de la lista';
      li.innerHTML = '<span class="nb-t"></span><svg class="nb-ck" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M4 12.5l5 5L20 6.5"/></svg>';
      $('.nb-t', li).textContent = name;
      li.addEventListener('click', () => remove(name));
      list.appendChild(li);
      sync(li);
    }
    function remove(name) {
      const i = items.indexOf(name);
      if (i < 0) return;
      items.splice(i, 1);
      const li = find(name);
      li && li.remove();
      chips.forEach(c => { if (c.textContent.trim() === name) c.setAttribute('aria-pressed', 'false'); });
      sync(null);
    }
    chips.forEach(c => c.addEventListener('click', () => {
      const name = c.textContent.trim();
      const on = c.getAttribute('aria-pressed') !== 'true';
      c.setAttribute('aria-pressed', String(on));
      on ? add(name) : remove(name);
    }));
    form && form.addEventListener('submit', e => {
      e.preventDefault();
      let v = (input.value || '').trim().replace(/\s+/g, ' ');
      if (!v) { input.focus(); return; }
      v = v.charAt(0).toUpperCase() + v.slice(1);
      add(v);
      input.value = '';
    });
    send.addEventListener('click', e => {
      if (items.length === 0) {
        e.preventDefault();
        if (nb) { nb.classList.remove('shake'); void nb.offsetWidth; nb.classList.add('shake'); }
        return;
      }
      if (!WA_OK) e.preventDefault();
    });
    sync(null);
  });

  /* ---------- 14 · Zona digital: constelaciones ---------- */
  safe(function () {
    const cv = $('#constel'), sec = $('#digital');
    if (!cv || !sec || reduce) return;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, pts = [], visible = false, running = false;
    const mouse = { x: -999, y: -999 };
    function resize() {
      const r = sec.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const N = innerWidth < 700 ? 34 : 64;
      pts = [];
      for (let i = 0; i < N; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.28, vy: (Math.random() - 0.5) * 0.28, r: 1 + Math.random() * 1.6, g: Math.random() < 0.18 });
    }
    function frame() {
      if (!visible || doc.hidden) { running = false; return; }
      ctx.clearRect(0, 0, W, H);
      const D = innerWidth < 700 ? 95 : 130;
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      });
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < D) {
            ctx.strokeStyle = 'rgba(160,185,255,' + (0.28 * (1 - d / D)).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        const mx = a.x - mouse.x, my = a.y - mouse.y, md = Math.sqrt(mx * mx + my * my);
        if (md < 180) {
          ctx.strokeStyle = 'rgba(246,207,91,' + (0.55 * (1 - md / 180)).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
        ctx.fillStyle = a.g ? 'rgba(246,207,91,.95)' : 'rgba(210,225,255,.85)';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    function kick() { if (!running && visible) { running = true; requestAnimationFrame(frame); } }
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(sec); else addEventListener('resize', resize);
    sec.addEventListener('pointermove', e => { const r = sec.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; }, { passive: true });
    sec.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(sec);
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden) kick(); });
  });

  /* ---------- 15 · Manifiesto: palabras que se encienden con el scroll ---------- */
  safe(function () {
    const t = $('#h-manif');
    if (!t) return;
    const st = { n: 0 };
    function wrap(node) {
      Array.from(node.childNodes).forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = doc.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(doc.createTextNode(tok)); return; }
            const s = doc.createElement('span');
            s.className = 'w';
            s.dataset.i = String(st.n++);
            s.textContent = tok;
            frag.appendChild(s);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1) wrap(ch);
      });
    }
    wrap(t);
    const total = Math.max(1, st.n);
    $$('.w', t).forEach(w => w.style.setProperty('--wi', (Number(w.dataset.i) / total).toFixed(3)));
    $$('mark', t).forEach(m => {
      const first = $('.w', m);
      const i = first ? Number(first.dataset.i) : 0;
      m.style.setProperty('--ms', (0.16 + (i / total) * 0.46 + 0.06).toFixed(3));
    });
  });

  /* ---------- 16 · Formulario de contacto → WhatsApp ---------- */
  safe(function () {
    const form = $('#pedido');
    if (!form) return;
    const nombre = $('#fNombre'), msg = $('#fMsg'), plane = $('#plane');
    const field = nombre.closest('.field');
    nombre.addEventListener('input', () => field.classList.remove('is-bad'));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = nombre.value.trim();
      if (!n) { field.classList.add('is-bad'); nombre.focus(); return; }
      field.classList.remove('is-bad');
      if (!WA_OK) return;
      const checked = form.querySelector('input[name="servicio"]:checked');
      const serv = checked ? checked.value : 'Otra cosa';
      const extra = msg.value.trim();
      const text = 'Hola, soy ' + n + '. Me interesa: ' + serv + '.' + (extra ? ' ' + extra : '');
      if (plane && !reduce) { plane.classList.remove('fly'); void plane.getBoundingClientRect(); plane.classList.add('fly'); }
      const w = window.open(waUrl(text), '_blank');
      if (w) { try { w.opener = null; } catch (err) { /* nada */ } } else { location.href = waUrl(text); }
    });
  });

  /* ---------- 17 · Volver arriba (avioncito) ---------- */
  safe(function () {
    const b = $('#toTop');
    if (!b) return;
    b.addEventListener('click', () => {
      b.classList.add('fly');
      setTimeout(() => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }), reduce ? 0 : 250);
      setTimeout(() => b.classList.remove('fly'), 1100);
    });
  });

  /* ---------- Arranque ---------- */
  schedule();
  setTimeout(schedule, 400);
  setTimeout(geoReveal, 600);
})();
