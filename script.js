// Shared UI behavior for every page.
// Motion rules: respond within ~300ms, animate entrances only the first time a
// page is seen this session (frequent use = less motion), and honor
// prefers-reduced-motion everywhere.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Frequency of use: after the first view of a page in a session, skip entrance
// animations so repeat visits feel instant.
const pageKey = 'seen:' + (location.pathname.split('/').pop() || 'index.html');
let repeatVisit = false;
try {
  repeatVisit = sessionStorage.getItem(pageKey) === '1';
  sessionStorage.setItem(pageKey, '1');
} catch (e) { /* storage blocked: treat as first visit */ }
if (repeatVisit || reduceMotion) document.documentElement.classList.add('calm');

// Header minimize: icon crossfades with a blur, header morphs (View Transitions
// when available) instead of jumping.
function addHeaderMinimizeFunctionality() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const btn = document.createElement('button');
  btn.className = 'minimize-btn';
  btn.type = 'button';
  btn.innerHTML = '<span class="icon icon-min" aria-hidden="true">−</span><span class="icon icon-max" aria-hidden="true">+</span>';
  btn.setAttribute('aria-label', 'Minimize header');
  btn.setAttribute('aria-expanded', 'true');
  header.appendChild(btn);

  const apply = () => {
    const minimized = !header.classList.contains('minimized');
    header.classList.toggle('minimized', minimized);
    document.body.classList.toggle('header-minimized', minimized);
    btn.setAttribute('aria-label', minimized ? 'Expand header' : 'Minimize header');
    btn.setAttribute('aria-expanded', String(!minimized));
  };

  btn.addEventListener('click', () => {
    if (document.startViewTransition && !reduceMotion) {
      document.startViewTransition(apply);
    } else {
      apply();
    }
    pulse(btn);
  });
}

// Pulse: a short scale + glow to confirm an action landed.
function pulse(el) {
  if (!el || reduceMotion) return;
  el.classList.remove('pulse');
  void el.offsetWidth; // restart the animation
  el.classList.add('pulse');
  el.addEventListener('animationend', () => el.classList.remove('pulse'), { once: true });
}
window.pulse = pulse;

// Mark the current page's nav link as active
function markActiveNav() {
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.top-nav a').forEach(a => {
    if (a.getAttribute('href') === page) {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
    }
  });
}

// Entrance: mask wipe (clip-path) instead of a plain fade. Watches for cards
// rendered later from data.json too.
const REVEAL_SELECTOR = '.card, .photo-card, .inline-photo, .card-image';
let revealObserver = null;

function observeReveal(el) {
  if (el.dataset.reveal) return;
  el.dataset.reveal = '1';
  if (!revealObserver || document.documentElement.classList.contains('calm')) return;
  el.classList.add('reveal');
  revealObserver.observe(el);
}

function initEntranceAnimations() {
  if ('IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const siblings = Array.from(entry.target.parentElement?.children || []);
        const idx = Math.max(0, siblings.indexOf(entry.target));
        entry.target.style.animationDelay = `${Math.min(idx * 40, 200)}ms`;
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.06 });
  }

  document.querySelectorAll(REVEAL_SELECTOR).forEach(observeReveal);

  const main = document.querySelector('main');
  if (main && 'MutationObserver' in window) {
    new MutationObserver(muts => {
      muts.forEach(m => m.addedNodes.forEach(n => {
        if (n.nodeType !== 1) return;
        if (n.matches(REVEAL_SELECTOR)) observeReveal(n);
        n.querySelectorAll?.(REVEAL_SELECTOR).forEach(observeReveal);
      }));
    }).observe(main, { childList: true, subtree: true });
  }
}

// Accordions grow and shrink in place (height animation on the same element)
// instead of snapping open.
function initAccordions() {
  document.addEventListener('click', (e) => {
    const summary = e.target.closest('details > summary');
    if (!summary || reduceMotion || !summary.parentElement.animate) return;
    const details = summary.parentElement;
    if (details.dataset.animating) { e.preventDefault(); return; }
    e.preventDefault();

    const startH = details.offsetHeight;
    let endH;
    details.dataset.animating = '1';
    details.style.overflow = 'hidden';

    if (details.open) {
      endH = summary.offsetHeight;
      details.classList.add('closing');
    } else {
      details.open = true;
      endH = details.offsetHeight;
    }

    const anim = details.animate(
      { height: [`${startH}px`, `${endH}px`] },
      { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    );
    anim.onfinish = anim.oncancel = () => {
      if (details.classList.contains('closing')) {
        details.open = false;
        details.classList.remove('closing');
      }
      details.style.overflow = '';
      delete details.dataset.animating;
    };
  });
}

document.addEventListener('DOMContentLoaded', () => {
  addHeaderMinimizeFunctionality();
  markActiveNav();
  initEntranceAnimations();
  initAccordions();
});
