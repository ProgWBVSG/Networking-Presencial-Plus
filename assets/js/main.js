/* NP+ · Landing de inscripción */

// Datos a completar por NP+. El número va con código de país, sin + ni espacios (ej: 5491112345678).
const NP_CONFIG = {
  whatsapp: '5493484359294',
  // Link del botón "Ingresar" (el acceso de los miembros). Mientras esté vacío, el botón abre WhatsApp con la coordinación.
  ingresarUrl: '',
};

document.documentElement.classList.add('js');

// ---------- WhatsApp ----------
// Cada botón puede tener su propio número con data-wa-to (si no, usa el de la coordinación)
function waLink(message, to) {
  const text = encodeURIComponent(message);
  const number = to || NP_CONFIG.whatsapp;
  return number
    ? `https://wa.me/${number}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

function trackLead(source) {
  if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: source });
  // Google Analytics: cada clic a WhatsApp cuenta como oportunidad de venta
  if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { source });
}

// Botón "Ingresar": va al acceso de miembros si está cargado; si no, a WhatsApp
document.querySelectorAll('[data-login]').forEach((el) => {
  if (!NP_CONFIG.ingresarUrl) return;
  el.href = NP_CONFIG.ingresarUrl;
  el.target = '_blank';
  el.rel = 'noopener';
  el.removeAttribute('data-wa');
});

document.querySelectorAll('[data-wa]').forEach((el) => {
  el.href = waLink(el.dataset.wa, el.dataset.waTo);
  el.target = '_blank';
  el.rel = 'noopener';
  el.addEventListener('click', () => trackLead(el.dataset.wa));
});

// ---------- Reserva en dos toques ----------
const form = document.getElementById('reserva');
const preview = document.getElementById('wa-preview');

function buildMessage() {
  const motivo = form.querySelector('input[name="motivo"]:checked').value;
  const cuando = form.querySelector('input[name="cuando"]:checked').value;
  const quiero = cuando.startsWith('por ahora') ? cuando : `me gustaría ${cuando}`;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  return `Hola. ${cap(motivo)}. ${cap(quiero)}. ¿Me pasan la información?`;
}

if (form) {
  form.addEventListener('change', () => { preview.textContent = buildMessage(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const message = buildMessage();
    trackLead('reserva');
    window.open(waLink(message), '_blank', 'noopener');
  });
}

// ---------- Menú en celular ----------
const toggle = document.querySelector('.nav__toggle');
const menu = document.getElementById('menu');
if (toggle && menu) {
  const close = () => { menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Abrir menú'); };
  toggle.addEventListener('click', () => {
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  });
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

// ---------- Aparición al hacer scroll ----------
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  reveals.forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el); });
} else {
  reveals.forEach((el) => el.classList.add('is-visible'));
}

// ---------- Carrusel de la comunidad ----------
const carousel = document.querySelector('.carousel');
if (carousel) {
  const slides = [...carousel.querySelectorAll('.carousel__slide')];
  const dotsBox = carousel.querySelector('.carousel__dots');
  const N = slides.length;
  const INTERVAL = 5000;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 1;
  let timer = null;

  const dots = slides.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Foto ${i + 1} de ${N}`);
    b.addEventListener('click', () => goTo(i));
    dotsBox.appendChild(b);
    return b;
  });

  function render() {
    slides.forEach((slide, i) => {
      let off = ((i - current) % N + N) % N;
      if (off > N / 2) off -= N;
      slide.style.setProperty('--off', off);
      slide.classList.toggle('is-active', off === 0);
      slide.classList.toggle('is-near', Math.abs(off) <= 1);
      slide.setAttribute('aria-hidden', String(Math.abs(off) > 1));
    });
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === current)));
  }

  function goTo(i) {
    current = (i + N) % N;
    render();
    restart();
  }

  function restart() {
    clearTimeout(timer);
    if (reduceMotion || document.hidden) return;
    timer = setTimeout(() => goTo(current + 1), INTERVAL);
  }

  let swiped = false;
  slides.forEach((s, i) => s.addEventListener('click', () => {
    if (swiped) { swiped = false; return; }
    if (i !== current) goTo(i);
  }));

  document.addEventListener('visibilitychange', restart);

  // Deslizar con el dedo
  let startX = null;
  const track = carousel.querySelector('.carousel__track');
  track.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  track.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) { swiped = true; goTo(current + (dx < 0 ? 1 : -1)); }
  });

  render();
  restart();
}

// ---------- Barra que acompaña el scroll ----------
const nav = document.querySelector('.nav');
if (nav) {
  const onScrollNav = () => nav.classList.toggle('is-fixed', window.scrollY > 140);
  window.addEventListener('scroll', onScrollNav, { passive: true });
  onScrollNav();

  // Marca la sección en la que estás
  const links = [...nav.querySelectorAll('.nav__menu > li > a[href^="#"]')];
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.remove('is-active'));
        byId.get(e.target.id)?.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    byId.forEach((_, id) => { const sec = document.getElementById(id); if (sec) spy.observe(sec); });
  }
}

// ---------- Volver arriba ----------
const toTop = document.getElementById('to-top');
if (toTop) {
  const onScroll = () => toTop.classList.toggle('is-shown', window.scrollY > window.innerHeight * 0.9);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// ---------- Globo de WhatsApp ----------
// Aparece a los 5 segundos, se va solo a los 10 y vuelve cada 40, hasta 3 veces. Si la persona lo cierra, no vuelve.
const bubble = document.getElementById('wa-bubble');
if (bubble) {
  let times = 0;
  let closed = false;
  const show = () => {
    if (closed || times >= 3) return;
    times += 1;
    bubble.hidden = false;
    requestAnimationFrame(() => bubble.classList.add('is-shown'));
    setTimeout(hide, 10000);
  };
  const hide = () => {
    bubble.classList.remove('is-shown');
    setTimeout(() => { bubble.hidden = true; }, 450);
    if (!closed && times < 3) setTimeout(show, 40000);
  };
  bubble.querySelector('.wa__close').addEventListener('click', () => { closed = true; hide(); });
  setTimeout(show, 5000);
}

// ---------- Barra fija en celular ----------
const sticky = document.getElementById('sticky');
const hero = document.querySelector('.hero');
const enroll = document.getElementById('inscripcion');
if (sticky && hero && 'IntersectionObserver' in window) {
  let heroVisible = true;
  let enrollVisible = false;
  const update = () => {
    const show = !heroVisible && !enrollVisible;
    sticky.classList.toggle('is-visible', show);
    sticky.setAttribute('aria-hidden', String(!show));
    sticky.querySelector('a').tabIndex = show ? 0 : -1;
  };
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; update(); }).observe(hero);
  if (enroll) new IntersectionObserver(([e]) => { enrollVisible = e.isIntersecting; update(); }).observe(enroll);
}

// Reseñas de los fundadores: abrir y cerrar
document.querySelectorAll('.more-btn').forEach((btn) => {
  const box = document.getElementById(btn.getAttribute('aria-controls'));
  if (!box) return;
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    btn.firstElementChild.textContent = open ? 'Cerrar reseña' : 'Ver reseña';
    box.classList.toggle('is-open', open);
  });
});

// Video sin sonido: solo se reproduce mientras se ve
const vids = document.querySelectorAll('video[autoplay]');
if (vids.length && 'IntersectionObserver' in window) {
  const vio = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); });
  }, { threshold: 0.25 });
  vids.forEach((v) => vio.observe(v));
}

// Menú "Grupos": se abre con el mouse o con un clic
const sub = document.querySelector('.nav__menu .has-sub');
if (sub) {
  const parent = sub.querySelector(':scope > a');
  const setOpen = (v) => { sub.classList.toggle('is-open', v); parent.setAttribute('aria-expanded', String(v)); };
  parent.addEventListener('click', (e) => {
    if (window.matchMedia('(min-width: 861px)').matches) { e.preventDefault(); setOpen(!sub.classList.contains('is-open')); }
  });
  document.addEventListener('click', (e) => { if (!sub.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  sub.addEventListener('focusin', () => setOpen(true));
  sub.addEventListener('mouseenter', () => setOpen(true));
  sub.addEventListener('mouseleave', () => setOpen(false));
}

// ---------- Aviso de cookies ----------
// No bloquea la página. Si la persona elige "Rechazar", Analytics se apaga y se borran sus cookies.
(function () {
  const KEY = 'np-cookies';
  try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
  const box = document.createElement('div');
  box.className = 'cookies';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', 'Aviso de cookies');
  box.innerHTML = '<p><strong>Cuidamos la privacidad.</strong> Utilizamos cookies de Google Analytics para mejorar el sitio. No se solicitan datos personales ni se usan con fines publicitarios.</p>'
    + '<div class="cookies__actions"><button type="button" class="cookies__no">Rechazar</button><button type="button" class="cookies__ok">Aceptar</button></div>';
  const choose = (value) => {
    try { localStorage.setItem(KEY, value); } catch (e) { /* modo privado */ }
    if (value === 'no') {
      window['ga-disable-G-LLSG6J7QPC'] = true;
      const host = location.hostname.replace(/^www\./, '');
      ['_ga', '_ga_LLSG6J7QPC'].forEach((name) => {
        ['', `; domain=.${host}`].forEach((domain) => { document.cookie = `${name}=; Max-Age=0; path=/${domain}`; });
      });
    }
    box.remove();
    document.body.classList.remove('has-cookies');
  };
  box.querySelector('.cookies__ok').addEventListener('click', () => choose('ok'));
  box.querySelector('.cookies__no').addEventListener('click', () => choose('no'));
  document.body.appendChild(box);
  document.body.classList.add('has-cookies');
})();
