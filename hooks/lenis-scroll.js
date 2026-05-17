/**
 * Lenis + GSAP ScrollTrigger — défilement très fluide, synchronisé pour les futures animations.
 * Ancres internes : scroll via Lenis (offset navbar), sans conflit avec l’ancien smooth scroll natif.
 */

const ANCHOR_OFFSET = 130;

const GSAP_URL = 'https://esm.sh/gsap@3.12.5';
const SCROLL_TRIGGER_URL = 'https://esm.sh/gsap@3.12.5/ScrollTrigger';
const LENIS_URL = 'https://esm.sh/lenis@1.1.18';

const ANCHOR_EASING = (t) => 1 - Math.pow(1 - t, 3);

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function bindAnchorClicks(lenis) {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      let id;
      try {
        id = decodeURIComponent(href.slice(1));
      } catch {
        id = href.slice(1);
      }
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, {
        offset: -ANCHOR_OFFSET,
        duration: 1,
        easing: ANCHOR_EASING,
      });
    });
  });
}

function scrollToHash(lenis) {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return;
  let id;
  try {
    id = decodeURIComponent(raw);
  } catch {
    id = raw;
  }
  const target = document.getElementById(id);
  if (!target) return;
  requestAnimationFrame(() => {
    lenis.scrollTo(target, {
      offset: -ANCHOR_OFFSET,
      duration: 0.9,
      easing: ANCHOR_EASING,
    });
  });
}

/**
 * @returns {Promise<boolean>} true si Lenis est actif (false = fallback ancrages natifs)
 */
export async function initLenisScroll() {
  if (prefersReducedMotion()) return false;
  if (window.__lenis) return true;

  let gsap;
  let ScrollTrigger;
  let LenisCtor;
  try {
    const [gMod, stMod, lMod] = await Promise.all([
      import(GSAP_URL),
      import(SCROLL_TRIGGER_URL),
      import(LENIS_URL),
    ]);
    gsap = gMod.default;
    ScrollTrigger = stMod.ScrollTrigger ?? stMod.default;
    LenisCtor = lMod.default;
  } catch {
    return false;
  }

  if (!ScrollTrigger || !LenisCtor) return false;

  gsap.registerPlugin(ScrollTrigger);

  const sections = [
    document.getElementById('hero'),
    document.getElementById('expertise'),
    document.getElementById('skills'),
    document.getElementById('parcours'),
    document.getElementById('portfolio'),
    document.getElementById('contact'),
  ].filter(Boolean);

  const lenis = new LenisCtor({
    smoothWheel: true,
    syncTouch: false,
    lerp: 0.11,
    wheelMultiplier: 0.92,
    touchMultiplier: 1,
    duration: 1.05,
    smoothTouch: false,
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    infinite: false,
    prevent: ['[data-lenis-prevent]'],
  });

let isSnapping = false;
let wheelLocked = false;

const FIXED_SECTIONS = [
  'hero',
  'expertise',
  'parcours',
];

const portfolio = document.getElementById('portfolio');
const contact = document.getElementById('contact');

function getCurrentSectionIndex() {
  const scrollY = window.scrollY;

  let current = 0;

  FIXED_SECTIONS.forEach((id, index) => {
    const el = document.getElementById(id);

    if (!el) return;

    if (scrollY >= el.offsetTop - window.innerHeight * 0.2) {
      current = index;
    }
  });

  return current;
}

function snapToSection(element) {
  if (!element || isSnapping) return;

  isSnapping = true;

  lenis.scrollTo(element, {
    offset: -2,
    duration: 0.85,
    easing: ANCHOR_EASING,
    lock: true,
    force: true,
    immediate: false,
    onComplete: () => {
      setTimeout(() => {
        isSnapping = false;
        wheelLocked = false;
      }, 100);
    },
  });
}

window.addEventListener(
  'wheel',
  (e) => {
    const delta = e.deltaY;
    const scrollY = window.scrollY;

    if (wheelLocked || isSnapping) return;

    // Ignore micro mouvements trackpad
    if (Math.abs(delta) < 20) return;

    const portfolioTop = portfolio.offsetTop;
    const portfolioBottom =
      portfolio.offsetTop + portfolio.offsetHeight;

    const contactTop = contact.offsetTop;

    // =========================
    // PORTFOLIO LIBRE
    // =========================

    const insidePortfolio =
      scrollY >= portfolioTop - 5 &&
      scrollY + window.innerHeight <= contactTop - 5;

    if (insidePortfolio) {
      // Remontée vers section précédente uniquement quand on est tout en haut de portfolio
      if (delta < 0 && scrollY <= portfolioTop + 5) {
        wheelLocked = true;

        const lastFixed = document.getElementById('parcours');

        snapToSection(lastFixed);

        return;
      }

      // Descente vers contact uniquement quand on est tout en bas de portfolio
      if (delta > 0 && scrollY + window.innerHeight >= portfolioBottom - 10) {
        wheelLocked = true;

        snapToSection(contact);

        return;
      }

      // Scroll libre dans portfolio
      return;
    }

    // =========================
    // CONTACT
    // =========================

    if (scrollY >= contactTop - 5) {
      if (delta < 0 && scrollY <= contactTop + 5) {
        wheelLocked = true;

        snapToSection(portfolio);
      }

      return;
    }

    // =========================
    // HERO / EXPERTISE / PARCOURS
    // =========================

    wheelLocked = true;

    const currentIndex = getCurrentSectionIndex();

    // Scroll vers le bas
    if (delta > 0) {
      const nextIndex = currentIndex + 1;

      // Passage portfolio
      if (nextIndex >= FIXED_SECTIONS.length) {
        snapToSection(portfolio);
      } else {
        const nextEl = document.getElementById(
          FIXED_SECTIONS[nextIndex]
        );

        snapToSection(nextEl);
      }
    }

    // Scroll vers le haut
    else {
      const prevIndex = Math.max(currentIndex - 1, 0);

      const prevEl = document.getElementById(
        FIXED_SECTIONS[prevIndex]
      );

      snapToSection(prevEl);
    }

    setTimeout(() => {
      wheelLocked = false;
    }, 280);
  },
  { passive: true }
);

lenis.on('scroll', ScrollTrigger.update);
  window.__lenis = lenis;
  window.dispatchEvent(new CustomEvent('lenis-ready', { detail: { lenis } }));

  return true;
}
