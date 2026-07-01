'use strict';

/* ── helpers ── */
const qs  = (s, c = document) => c.querySelector(s);
const qsa = (s, c = document) => [...c.querySelectorAll(s)];
const rnd = (a, b) => a + Math.random() * (b - a);
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ── loader ── */
(function loader() {
  const FINAL = 'SPARK';
  const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const el = qs('#loaderText');
  const bar = qs('#loaderBarFill');
  document.body.style.overflow = 'hidden';

  let iter = 0;
  const scr = setInterval(() => {
    el.textContent = FINAL.split('').map((c, i) =>
      i < iter ? FINAL[i] : CHARS[(Math.random() * CHARS.length) | 0]).join('');
    if (iter >= FINAL.length) { clearInterval(scr); el.textContent = FINAL; fill(); }
    iter += 0.5;
  }, 55);

  function fill() {
    let p = 0;
    const iv = setInterval(() => {
      p += rnd(2, 7);
      bar.style.width = Math.min(p, 100) + '%';
      if (p >= 100) {
        clearInterval(iv);
        setTimeout(() => {
          qs('#loader').classList.add('hidden');
          document.body.style.overflow = '';
          document.body.classList.add('loaded');
          boot();
        }, 300);
      }
    }, 55);
  }
})();

/* ── boot everything after loader ── */
function boot() {
  initLava();
  initNav();
  initReveal();
  initWorkFilter();
  initLightbox();
  initContactForm();
  if (fine && !reduced) { initCursor(); initMagnetic(); initTilt(); }
}

/* ── nav (scrolled state + active link) ── */
function initNav() {
  const nav = qs('#navbar');
  const links = qsa('.nav-links a');
  const sections = links.map(a => qs(a.getAttribute('href'))).filter(Boolean);
  addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', scrollY > 40);
    let cur = '';
    for (const s of sections) if (scrollY >= s.offsetTop - 160) cur = '#' + s.id;
    links.forEach(a => a.style.color = a.getAttribute('href') === cur ? 'var(--text)' : '');
  }, { passive: true });
}

/* ── scroll reveal ── */
function initReveal() {
  if (reduced) { qsa('.reveal').forEach(el => el.classList.add('in')); return; }
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target); } });
  }, { threshold: 0.12 });
  qsa('.reveal').forEach(el => obs.observe(el));
}

/* ── refined cursor (dot + easing ring, no trail) ── */
function initCursor() {
  const ring = qs('#cursorRing'), dot = qs('#cursorDot');
  let mx = -100, my = -100, rx = mx, ry = my;
  addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; });
  (function loop() {
    rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
    ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  })();
  qsa('a,button,.magnetic,.album-card,input,select,textarea').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cur-hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cur-hover'));
  });
}

/* ── magnetic buttons ── */
function initMagnetic() {
  qsa('.magnetic').forEach(el => {
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.25}px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });
}

/* ── subtle card tilt ── */
function initTilt() {
  qsa('.album-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 9}deg) rotateX(${-y * 7}deg)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

/* ── lava / marble WebGL atmosphere ── */
function initLava() {
  const canvas = qs('#lavaCanvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) return;

  const SCALE = 0.5;
  const resize = () => { canvas.width = canvas.offsetWidth * SCALE; canvas.height = canvas.offsetHeight * SCALE; gl.viewport(0, 0, canvas.width, canvas.height); };
  resize();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); }, { passive: true });

  const vs = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const fs = `
    precision mediump float; uniform float t; uniform vec2 r;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float sn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<7;i++){v+=a*sn(p);p=p*2.06+vec2(1.7,9.2);a*=.52;}return v;}
    vec2 swirl(vec2 p,float a,float pw){float d=length(p);float s=sin(a+pw/(d+.22)),c=cos(a+pw/(d+.22));return mat2(c,-s,s,c)*p;}
    void main(){
      vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y); p.x*=.82;
      float tm=t*.02;
      vec2 a=swirl(p+vec2(.18*sin(tm*.8),.10*cos(tm*.7)),tm*.28,1.05);
      vec2 b=swirl(p*1.22+vec2(.45,-.18),-tm*.22,.78);
      vec2 q=vec2(fbm(a*1.35+vec2(tm,-tm*.4)),fbm(b*1.12+vec2(-tm*.65,tm*.5)));
      vec2 flow=p+.74*sin(vec2(q.y,q.x)*6.283+vec2(tm*1.8,-tm*1.35));
      flow=swirl(flow+q*.32,tm*.18,.9);
      float river=flow.x*3.2+flow.y*2.35+fbm(flow*2.6+q*2.2)*3.4;
      float bands=sin(river*5.7);
      float contour=1.0-smoothstep(.035,.18,abs(bands));
      float redMass=smoothstep(-.56,.72,bands+fbm(flow*3.1+tm)*.82);
      float blackPool=smoothstep(.18,.88,fbm(flow*1.55-q*1.4)-.08+abs(bands)*.22);
      vec3 c=mix(vec3(.016,0.,0.),vec3(.17,0.,0.),redMass);
      c=mix(c,vec3(.82,0.,0.),pow(redMass,4.0)*.5);
      c=mix(c,vec3(0.),blackPool*.84);
      c=mix(c,vec3(.02,0.,0.),contour*.92);
      float vig=smoothstep(1.02,.18,length(p)); c*=mix(.46,1.02,vig);
      gl_FragColor=vec4(c,1.);
    }`;

  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uT = gl.getUniformLocation(prog, 't'), uR = gl.getUniformLocation(prog, 'r');
  const start = performance.now();
  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) draw(); });
  function draw() {
    if (!running) return;
    gl.uniform1f(uT, (performance.now() - start) / 1000);
    gl.uniform2f(uR, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(draw);
  }
  draw();
}

/* ── work filter ── */
function initWorkFilter() {
  const btns = qsa('.filter-btn'), grid = qs('#workGrid'), cards = qsa('.album-card');
  btns.forEach(btn => btn.addEventListener('click', () => {
    btns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    grid.style.opacity = '0'; grid.style.transform = 'translateY(16px)';
    setTimeout(() => {
      cards.forEach(c => c.classList.toggle('card-hidden', f !== 'all' && c.dataset.category !== f));
      grid.style.opacity = '1'; grid.style.transform = 'none';
    }, 250);
  }));
}

/* ── album viewer / lightbox wheel ── */
function initLightbox() {
  const lightbox = qs('#lightbox'), stage = qs('#albumStage');
  const titleEl = qs('#albumTitle'), countEl = qs('#albumCount');
  const slots = ['wheel-far-prev', 'wheel-prev', 'wheel-current', 'wheel-next', 'wheel-far-next'].map(c => qs('.' + c, stage));
  const tf = [
    'translate(-50%,-50%) translateZ(-260px) translateY(-200px) rotateX(24deg) scale(.6)',
    'translate(-50%,-50%) translateZ(-120px) translateY(-100px) rotateX(14deg) scale(.78)',
    'translate(-50%,-50%) translateZ(0) translateY(0) rotateX(0) scale(1)',
    'translate(-50%,-50%) translateZ(-120px) translateY(100px) rotateX(-14deg) scale(.78)',
    'translate(-50%,-50%) translateZ(-260px) translateY(200px) rotateX(-24deg) scale(.6)',
  ];
  const op = [0.25, 0.55, 1, 0.55, 0.25], fl = ['blur(4px)', 'blur(2px)', 'blur(0)', 'blur(2px)', 'blur(4px)'];
  const DUR = 340;
  let imgs = [], idx = 0, locked = false, delta = 0, savedY = 0;

  const style = (el, i, anim = true) => {
    el.style.transform = tf[i]; el.style.opacity = op[i]; el.style.filter = fl[i];
    el.style.zIndex = i === 2 ? 10 : 5 - Math.abs(i - 2);
    el.style.transition = anim ? `transform ${DUR}ms cubic-bezier(.18,.86,.16,1),opacity ${DUR}ms ease,filter ${DUR}ms ease` : 'none';
  };
  const render = () => {
    slots.forEach((el, i) => {
      const j = (idx + i - 2 + imgs.length * 10) % imgs.length;
      el.querySelector('img').src = imgs[j];
      style(el, i, false);
    });
    countEl.textContent = `${idx + 1} / ${imgs.length}`;
  };
  const spin = dir => {
    if (!imgs.length || locked) return;
    locked = true;
    slots.forEach((el, i) => {
      const target = i - dir;
      el.style.transition = `transform ${DUR}ms cubic-bezier(.18,.86,.16,1),opacity ${DUR}ms ease,filter ${DUR}ms ease`;
      if (target >= 0 && target < tf.length) {
        el.style.transform = tf[target]; el.style.opacity = op[target]; el.style.filter = fl[target];
        el.style.zIndex = target === 2 ? 10 : 5 - Math.abs(target - 2);
      } else {
        const y = dir > 0 ? -310 : 310;
        el.style.transform = `translate(-50%,-50%) translateZ(-360px) translateY(${y}px) rotateX(${dir > 0 ? 34 : -34}deg) scale(.48)`;
        el.style.opacity = '0'; el.style.filter = 'blur(6px)'; el.style.zIndex = '1';
      }
    });
    setTimeout(() => { idx = (idx + dir + imgs.length) % imgs.length; render(); requestAnimationFrame(() => locked = false); }, Math.round(DUR * 0.6));
  };
  const open = card => {
    imgs = card.dataset.images.split('|'); titleEl.textContent = card.dataset.title; idx = 0; render();
    savedY = scrollY; document.body.style.top = `-${savedY}px`;
    lightbox.classList.add('open'); lightbox.setAttribute('aria-hidden', 'false'); document.body.classList.add('modal-open');
  };
  const close = () => {
    lightbox.classList.remove('open'); lightbox.setAttribute('aria-hidden', 'true'); document.body.classList.remove('modal-open');
    document.body.style.top = ''; scrollTo({ top: savedY, behavior: 'instant' });
  };

  qsa('.album-card').forEach(c => c.addEventListener('click', () => open(c)));
  qs('#lightboxClose').addEventListener('click', close);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) close(); });
  addEventListener('keydown', e => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') spin(1);
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') spin(-1);
  });
  stage.addEventListener('wheel', e => {
    if (!lightbox.classList.contains('open')) return;
    e.preventDefault();
    delta += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(delta) < 3 || locked) return;
    spin(delta > 0 ? 1 : -1); delta = 0;
  }, { passive: false });
  let dragY = null;
  stage.addEventListener('mousedown', e => dragY = e.clientY);
  stage.addEventListener('mousemove', e => { if (dragY !== null && Math.abs(e.clientY - dragY) > 22) { spin(e.clientY < dragY ? 1 : -1); dragY = e.clientY; } });
  stage.addEventListener('mouseup', () => dragY = null);
  stage.addEventListener('mouseleave', () => dragY = null);
  let tY = null;
  stage.addEventListener('touchstart', e => tY = e.touches[0].clientY, { passive: true });
  stage.addEventListener('touchmove', e => { if (tY !== null) { const d = tY - e.touches[0].clientY; if (Math.abs(d) > 18 && !locked) { spin(d > 0 ? 1 : -1); tY = e.touches[0].clientY; } } }, { passive: true });
  stage.addEventListener('touchend', () => tY = null);
}

/* ── contact form ── */
function initContactForm() {
  const form = qs('#contactForm'), success = qs('#formSuccess');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    const label = btn.innerHTML;
    btn.textContent = 'SENDING…'; btn.disabled = true;
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
      if (res.ok) { form.style.display = 'none'; success.style.display = 'block'; }
      else { btn.innerHTML = 'TRY AGAIN'; btn.disabled = false; }
    } catch { btn.innerHTML = 'TRY AGAIN'; btn.disabled = false; }
  });
}
