/* Trytec · landing — motion. Idea: la visita a la página es una tarjeta de sellos, y cada toque deja una onda. */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;   // only turns off smooth scrolling
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hasGsap = typeof window.gsap !== 'undefined';

  /* ---------- Nav + floating CTA ---------- */
  const nav = $('#nav'), float = $('.wa-float'), hero = $('.hero'), hud = $('.hud');
  const onScroll = () => {
    const y = window.scrollY, past = y > hero.offsetHeight * 1.2;
    nav.classList.toggle('scrolled', y > 20);
    float.classList.toggle('show', past);
    hud.classList.toggle('show', past);
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Film player ---------- */
  const film = $('#film'), filmWrap = $('.film-player');
  $('.film-play').addEventListener('click', () => film.play());
  film.addEventListener('play', () => { film.controls = true; filmWrap.classList.add('playing'); });
  film.addEventListener('ended', () => filmWrap.classList.remove('playing'));

  /* ---------- Loop videos play only while visible ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { if (v.preload === 'none') { v.preload = 'auto'; v.load(); } v.play().catch(() => {}); } else v.pause();
    }), { threshold: .2 });
    $$('video.loop').forEach(v => io.observe(v));
  }

  /* ---------- Decorative QR on the back of the sticker ---------- */
  const qr = $('.qr');
  if (qr) {
    const N = 13, finder = (x, y) => [[0, 0], [N - 5, 0], [0, N - 5]].some(([a, b]) => x >= a && x < a + 5 && y >= b && y < b + 5);
    const ring = (x, y) => { for (const [a, b] of [[0, 0], [N - 5, 0], [0, N - 5]]) { const dx = x - a, dy = y - b; if (dx >= 0 && dx < 5 && dy >= 0 && dy < 5) return dx === 0 || dy === 0 || dx === 4 || dy === 4 || (dx === 2 && dy === 2); } return false; };
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = document.createElement('i');
      if (finder(x, y) ? !ring(x, y) : rnd() > .5) i.className = 'o';
      qr.appendChild(i);
    }
  }

  /* ---------- Phone card state ---------- */
  const stamps = $$('#stamps i'), count = $('#count'), left = $('#left');
  const toast = $('#toast'), toastText = $('#toast-text');
  const setCount = n => {
    stamps.forEach((s, i) => s.classList.toggle('on', i < n));
    count.textContent = `${n}/8`;
    left.textContent = n >= 8 ? '¡Premio listo!' : `Te faltan ${8 - n}`;
  };
  const rvStars = $$('.rv-stars i'), rsStars = $$('.rs-row i'), rvText = $('.rv-typing'), fullReview = rvText.textContent;

  if (!hasGsap) { setCount(5); rvStars.concat(rsStars).forEach(s => s.classList.add('on')); return; }

  const { gsap } = window;
  gsap.registerPlugin(ScrollTrigger);
  const whileVisible = (tl, trigger) => ScrollTrigger.create({ trigger, start: 'top bottom', end: 'bottom top', onToggle: s => s.isActive ? tl.play() : tl.pause() });
  const mm = gsap.matchMedia();

  /* ---------- Smooth scroll (Lenis) — off if the visitor asked for less motion ---------- */
  if (!reduce && typeof window.Lenis !== 'undefined') {
    const lenis = new Lenis({ lerp: .1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) { e.preventDefault(); lenis.scrollTo(0); return; }
      const el = $(id); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { offset: -96 });
    }));
  }

  /* =========================================================
     1. TAP EVERYWHERE — every click or touch leaves an NFC wave
     ========================================================= */
  const tapAt = (x, y, big = false) => {
    ['a', 'b'].forEach((k, i) => {
      const t = document.createElement('span');
      t.className = `tap ${k}`; t.style.left = `${x}px`; t.style.top = `${y}px`;
      document.body.appendChild(t);
      gsap.fromTo(t, { scale: .15, opacity: 1 }, { scale: big ? 5 : 2.4, opacity: 0, duration: big ? 1.3 : .9, delay: i * .12, ease: 'expo.out', onComplete: () => t.remove() });
    });
  };
  window.addEventListener('pointerdown', e => tapAt(e.clientX, e.clientY));

  // ring cursor that grows over anything you can tap
  if (fine) {
    const cur = $('.cursor');
    const cx = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
    window.addEventListener('pointermove', e => { cur.classList.add('on'); cx(e.clientX); cy(e.clientY); cur.classList.toggle('hot', !!e.target.closest('a, button, summary')); });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));

    // magnetic pills
    $$('.pill, .film-play').forEach(p => {
      const px = gsap.quickTo(p, 'x', { duration: .5, ease: 'elastic.out(1, .4)' }), py = gsap.quickTo(p, 'y', { duration: .5, ease: 'elastic.out(1, .4)' });
      p.addEventListener('pointermove', e => { const r = p.getBoundingClientRect(); px((e.clientX - r.left - r.width / 2) * .3); py((e.clientY - r.top - r.height / 2) * .35); });
      p.addEventListener('pointerleave', () => { px(0); py(0); });
    });
  }

  /* =========================================================
     2. THE VISIT IS A STAMP CARD — 8 checkpoints, 8 stamps
     ========================================================= */
  const hudDots = $$('.hud-dots i'), hudN = $('#hud-n'), hudMsg = $('#hud-msg');
  let earned = 0;
  const award = label => {
    if (earned >= 8) return;
    earned++;
    hudDots[earned - 1].classList.add('on');
    hudN.textContent = `${earned}/8`;
    gsap.fromTo(hudDots[earned - 1], { scale: 2.2 }, { scale: 1, duration: .6, ease: 'back.out(3)' });
    if (!hud.classList.contains('show')) return;
    const r = hud.getBoundingClientRect();
    const pop = document.createElement('span');
    pop.className = 'hud-pop'; pop.textContent = earned === 8 ? '¡Tarjeta completa!' : label;
    pop.style.left = `${r.left + 14}px`; pop.style.top = `${r.top - 10}px`;
    document.body.appendChild(pop);
    gsap.fromTo(pop, { y: 0, opacity: 0, scale: .8 }, { y: -38, opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)' });
    gsap.to(pop, { y: -60, opacity: 0, duration: .5, delay: 1.3, ease: 'power2.in', onComplete: () => pop.remove() });
    tapAt(r.left + r.width - 40, r.top + r.height / 2);
    if (earned === 8) {
      hud.classList.add('full'); hudMsg.textContent = '¡Premio! Cotiza gratis';
      for (let i = 0; i < 4; i++) gsap.delayedCall(i * .18, () => tapAt(r.left + r.width / 2, r.top + r.height / 2, true));
    }
  };
  [['.intro', '+1 sello · bienvenida'], ['.statement', '+1 sello'], ['.sol-loyal', '+1 sello · fidelizar'], ['.card-pair', '+1 sello · reseñas'],
   ['.sol-panel', '+1 sello · tu panel'], ['.spotlight', '+1 sello · el sticker'], ['.start', '+1 sello'], ['.close', '+1 sello']]
    .forEach(([sel, label]) => ScrollTrigger.create({ trigger: sel, start: 'top 55%', once: true, onEnter: () => award(label) }));

  /* =========================================================
     3. PRODUCT LOOPS (phones, review, stars, hero rings)
     ========================================================= */
  setCount(1);
  const cycle = gsap.timeline({ repeat: -1, delay: .8, paused: true });
  const STEP = 1.6;
  for (let n = 2; n <= 8; n++) {
    const t = (n - 2) * STEP, last = n === 8;
    cycle
      .add(() => { toastText.textContent = last ? '¡Completaste tu tarjeta! Premio listo' : '¡Sumaste 1 sello!'; }, t)
      .fromTo('.ripple', { scale: .2, opacity: .95 }, { scale: 3.2, opacity: 0, duration: 1, ease: 'expo.out', stagger: .14, immediateRender: false }, t)
      .fromTo('.touch-sticker', { y: 0 }, { y: 10, duration: .14, yoyo: true, repeat: 1, ease: 'power2.inOut', immediateRender: false }, t - .1)
      .add(() => setCount(n), t + .12)
      .fromTo(stamps[n - 1], { scale: 1.35 }, { scale: 1, duration: .6, ease: 'back.out(3)', immediateRender: false }, t + .12)
      .fromTo(toast, { y: -10, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'expo.out', immediateRender: false }, t + .1)
      .to(toast, { opacity: 0, duration: .35, ease: 'power2.in' }, t + (last ? 2.4 : 1.15));
  }
  cycle.add(() => setCount(1), 6 * STEP + 3.2).to({}, { duration: .6 });
  whileVisible(cycle, '.phones');

  rvText.textContent = '';
  const review = gsap.timeline({ repeat: -1, repeatDelay: 1.6, paused: true });
  rvStars.forEach((s, i) => review.add(() => s.classList.add('on'), .3 + i * .16));
  const typer = { n: 0 };
  review.to(typer, { n: fullReview.length, duration: 2.2, ease: 'none', onUpdate: () => { rvText.textContent = fullReview.slice(0, Math.round(typer.n)); } }, 1.3)
    .add(() => { rvStars.forEach(s => s.classList.remove('on')); rvText.textContent = ''; typer.n = 0; }, 5.8);
  whileVisible(review, '.phones');

  const rs = gsap.timeline({ repeat: -1, repeatDelay: 2, paused: true });
  rsStars.forEach((s, i) => rs.add(() => s.classList.add('on'), .2 + i * .18).fromTo(s, { scale: 1.5 }, { scale: 1, duration: .5, ease: 'back.out(3)' }, .2 + i * .18));
  rs.add(() => rsStars.forEach(s => s.classList.remove('on')), 3.4);
  whileVisible(rs, '.sol-review');

  gsap.fromTo('.ring', { scale: 1, opacity: .85 }, { scale: 2.8, opacity: 0, duration: 2.4, ease: 'power2.out', stagger: .8, repeat: -1 });

  /* ---------- word / char splitting (accessible name kept) ---------- */
  const split = (el, chars = false) => {
    el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          if (chars) [...part].forEach(ch => { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); });
          else w.textContent = part;
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
    walk(el);
    return chars ? $$('.c', el) : $$('.w', el);
  };

  /* =========================================================
     4. HERO — load intro, then the scroll-driven TAP
     ========================================================= */
  const heroChars = split($('#hero-title'), true);
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from('.planet', { yPercent: 10, duration: 2.4 }, 0)
    .from('.stars', { opacity: 0, duration: 2 }, 0)
    .from('.rise', { y: 140, duration: 2.2, ease: 'power3.out' }, .2)
    .from(heroChars, { yPercent: 110, rotateX: -80, opacity: 0, filter: 'blur(10px)', duration: 1.4, stagger: { each: .025, from: 'start' } }, .15)
    .from('.lede', { y: 24, opacity: 0, duration: 1.1 }, .8)
    .from('.cta-row .pill', { y: 24, opacity: 0, scale: .9, duration: 1, stagger: .1 }, .95)
    .from('.hero-hint, .made-for', { opacity: 0, y: 14, duration: 1, stagger: .12 }, 1.2);

  // the tap: hero pins, a phone drops from the sky onto the sticker, the whole sky ripples
  const vh = () => window.innerHeight;
  const tapTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=130%', pin: true, scrub: .6, anticipatePin: 1, invalidateOnRefresh: true }
  });
  tapTl
    .fromTo('.hero-phone', { y: () => -vh() * 1.6, rotate: -18 }, { y: () => -($('.hero-phone').offsetHeight / 2 + $('.rise').offsetWidth * .62), rotate: -4, ease: 'power2.in', duration: .5 }, 0)
    .to(heroChars, { yPercent: -120, opacity: 0, filter: 'blur(8px)', stagger: { each: .006, from: 'center' }, duration: .3 }, .05)
    .to('.lede, .cta-row, .hero-hint', { y: -60, opacity: 0, duration: .25, stagger: .03 }, .08)
    .to('.made-for', { y: 40, opacity: 0, duration: .25 }, .1)
    .to('.rise .ring', { opacity: 0, duration: .1 }, .35)
    // contact
    .to('.rise-sticker', { scale: .9, duration: .04 }, .5)
    .to('.rise-sticker', { scale: 1, duration: .1, ease: 'back.out(4)' }, .54)
    .fromTo('.shock i', { scale: .3, opacity: 1 }, { scale: () => Math.max(window.innerWidth, vh()) / 40, opacity: 0, stagger: .05, duration: .4, ease: 'power2.out' }, .5)
    .fromTo('.flash', { opacity: 0 }, { opacity: 1, duration: .08 }, .5)
    .to('.flash', { opacity: 0, duration: .3 }, .58)
    .to('.planet', { filter: 'brightness(1.8) saturate(1.3)', duration: .08 }, .5)
    .to('.planet', { filter: 'brightness(1) saturate(1)', duration: .3 }, .58)
    .to('.hp-check', { scale: 1, duration: .1, ease: 'back.out(3)' }, .53)
    .to('.hp-screen b, .hp-screen small', { opacity: 1, duration: .08 }, .56)
    .add(() => $('.hp-new').classList.toggle('on', tapTl.progress() > .55), .55)
    // the answer
    .fromTo('.hero-after', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .2 }, .66)
    .to('.hero-phone', { y: () => -vh() * .9, rotate: 8, duration: .35, ease: 'power2.in' }, .72)
    .to('.sky', { opacity: .35, duration: .3 }, .75);
  // keep the lima dot honest when scrubbing back up
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: '+=130%', onUpdate: s => $('.hp-new').classList.toggle('on', s.progress > .55) });

  /* =========================================================
     5. PHONES — parallax + tilt
     ========================================================= */
  gsap.fromTo('.phone-front', { y: 80 }, { y: -50, ease: 'none', scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.phone-back', { y: 160, rotate: 14 }, { y: -70, rotate: 5, ease: 'none', scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.facts li', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.facts', start: 'top 85%', once: true } });
  $$('.facts b').forEach(b => { const v = +b.textContent; const o = { v: 0 }; gsap.to(o, { v, duration: 1.4, ease: 'power2.out', onUpdate: () => { b.textContent = Math.round(o.v); }, scrollTrigger: { trigger: b, start: 'top 85%', once: true } }); });
  if (fine) {
    const stage = $('.phones'), front = $('.phone-front');
    const rx = gsap.quickTo(front, 'rotationY', { duration: .8, ease: 'power3' }), ry = gsap.quickTo(front, 'rotationX', { duration: .8, ease: 'power3' });
    gsap.set(front, { transformPerspective: 1200 });
    stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); rx(((e.clientX - r.left) / r.width - .5) * 14); ry(-((e.clientY - r.top) / r.height - .5) * 10); });
    stage.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }

  /* =========================================================
     6. STATEMENT — the orb opens, words light up one by one
     ========================================================= */
  const stWords = split($('#statement-title')).concat(split($('.statement-sub')));
  gsap.fromTo(stWords, { opacity: .12 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top 65%', end: 'center 40%', scrub: true } });
  gsap.fromTo('.orb span', { scale: .3, rotate: -40 }, { scale: 1.1, rotate: 0, stagger: .06, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.to('.orb span:nth-child(4)', { scale: 1.35, duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  gsap.fromTo('.notif', { y: -60, scale: .85, rotateX: 40, transformPerspective: 800 }, { y: 30, scale: 1, rotateX: 0, ease: 'none', scrollTrigger: { trigger: '.notif', start: 'top bottom', end: 'bottom 45%', scrub: true } });

  /* ---------- Generic heading reveals ---------- */
  $$('.split').forEach(h => {
    if (h.id === 'hero-title' || h.id === 'statement-title') return;
    gsap.from(split(h), { yPercent: 60, rotateX: -50, opacity: 0, filter: 'blur(8px)', duration: 1.2, ease: 'expo.out', stagger: .05, scrollTrigger: { trigger: h, start: 'top 86%', once: true } });
  });

  /* =========================================================
     7. SOLUTIONS — cards stack like a deck
     ========================================================= */
  mm.add('(min-width: 861px)', () => {
    const cards = $$('.stack');
    cards.forEach((c, i) => {
      const next = cards[i + 1]; if (!next) return;
      gsap.to(c, { scale: .9 + i * .02, filter: 'brightness(.7)', ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 15%', scrub: true } });
    });
  });
  $$('.card').forEach(c => gsap.from(c, { y: 80, rotateX: 8, transformPerspective: 1400, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 92%', once: true } }));
  const barsN = $('#bars-n');
  gsap.timeline({ scrollTrigger: { trigger: '.bars', start: 'top 80%', once: true } })
    .from('.bars-row i', { scaleY: 0, duration: 1.2, ease: 'expo.out', stagger: .09 })
    .from('.bars-row i.prize span', { y: 10, opacity: 0, duration: .5, ease: 'back.out(3)' }, '-=.3')
    .from({ v: 0 }, { v: 0, duration: 1.3, ease: 'power2.out', onUpdate() { barsN.textContent = Math.round(this.progress() * 8); } }, 0);
  gsap.to('.bars-row i.prize', { boxShadow: '0 0 40px rgba(197, 242, 61, .55)', duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  gsap.from('.feed li', { x: -60, opacity: 0, duration: 1, ease: 'expo.out', stagger: .18, scrollTrigger: { trigger: '.feed', start: 'top 85%', once: true } });
  gsap.timeline({ repeat: -1, repeatDelay: 1.4, scrollTrigger: { trigger: '.feed', start: 'top bottom', toggleActions: 'play pause resume pause' } })
    .fromTo('.feed li:first-child', { boxShadow: '0 0 0 0 rgba(197,242,61,0)' }, { boxShadow: '0 0 0 2px rgba(197,242,61,.7)', duration: .4, yoyo: true, repeat: 1 });

  /* =========================================================
     8. SPOTLIGHT — the sticker spins to show its QR, chips orbit
     ========================================================= */
  const orbit = $$('.orbit span'), ang = { a: 0 };
  const R = () => Math.min(window.innerWidth * .38, 260);
  const placeOrbit = () => orbit.forEach((s, i) => {
    const t = (ang.a + i * 120) * Math.PI / 180, z = Math.sin(t);
    gsap.set(s, { x: Math.cos(t) * R(), y: z * R() * .28, scale: .8 + (z + 1) * .15, zIndex: z > 0 ? 4 : 1, opacity: .55 + (z + 1) * .225 });
  });
  placeOrbit();
  gsap.timeline({ scrollTrigger: { trigger: '.spotlight', start: 'top top', end: '+=140%', pin: true, scrub: .6, anticipatePin: 1 } })
    .fromTo('.flip', { rotateY: 0, y: 40, scale: .85 }, { rotateY: 180, y: 0, scale: 1, duration: .45, ease: 'power2.inOut' }, 0)
    .to('.flip', { rotateY: 360, duration: .45, ease: 'power2.inOut' }, .55)
    .to(ang, { a: 360, duration: 1, ease: 'none', onUpdate: placeOrbit }, 0)
    .fromTo('.spot-beam', { opacity: 0, scaleX: .4 }, { opacity: 1, scaleX: 1, duration: .3 }, 0)
    .from('.specs li', { y: 30, opacity: 0, stagger: .08, duration: .2 }, .3);

  /* ---------- Chat: typing, then bubbles arrive ---------- */
  gsap.from('.bubble', { y: 24, opacity: 0, scale: .9, transformOrigin: 'left bottom', duration: .6, ease: 'back.out(1.8)', stagger: .7, scrollTrigger: { trigger: '.chat', start: 'top 75%', once: true } });

  /* ---------- Steps: lima line draws, cards drop in ---------- */
  gsap.timeline({ scrollTrigger: { trigger: '.steps', start: 'top 80%', once: true } })
    .from('.steps-line', { scaleX: 0, transformOrigin: '0 50%', duration: 1.6, ease: 'expo.inOut' })
    .from('.step', { y: 70, opacity: 0, rotate: i => (i - 1) * 3, duration: 1.1, ease: 'expo.out', stagger: .15 }, .1)
    .from('.step-n', { scale: 0, duration: .7, ease: 'back.out(3)', stagger: .15 }, .4);

  /* ---------- Film: card opens up ---------- */
  gsap.fromTo('.film-card', { scale: .84, borderRadius: 80 }, { scale: 1, borderRadius: 32, ease: 'none', scrollTrigger: { trigger: '.film', start: 'top bottom', end: 'top 30%', scrub: true } });
  gsap.fromTo('.film-player', { rotate: 8, y: 80 }, { rotate: 0, y: 0, ease: 'none', scrollTrigger: { trigger: '.film', start: 'top bottom', end: 'center center', scrub: true } });

  /* ---------- FAQ: answers unfold ---------- */
  $$('.faq-list details').forEach(d => d.addEventListener('toggle', () => { if (d.open) gsap.from($('p', d), { height: 0, opacity: 0, y: -8, duration: .5, ease: 'expo.out', clearProps: 'height' }); }));
  gsap.from('.faq-list details', { x: 40, opacity: 0, stagger: .08, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: '.faq-list', start: 'top 85%', once: true } });

  /* ---------- Close: beam rises, button gets tapped ---------- */
  gsap.fromTo('.beam', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.close', start: 'top 70%', end: 'bottom bottom', scrub: true } });
  ScrollTrigger.create({ trigger: '.close', start: 'center 60%', once: true, onEnter: () => {
    const b = $('.close .pill').getBoundingClientRect();
    for (let i = 0; i < 3; i++) gsap.delayedCall(i * .25, () => tapAt(b.left + b.width / 2, b.top + b.height / 2, true));
  } });

  const refresh = () => ScrollTrigger.refresh();
  document.fonts?.ready.then(refresh);
  window.addEventListener('load', refresh);
})();
