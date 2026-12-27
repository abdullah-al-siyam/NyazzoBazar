// @ts-check
/** Day / night switch. The choice is remembered on this device only. */
import { icon } from '../../shared/icons.js';

const root = document.documentElement;
const dark = matchMedia('(prefers-color-scheme: dark)');

/** The mode in effect: visitor's choice, then the host page's theme, then the device. */
export function currentMode() {
  for (const attr of ['data-mode', 'data-theme']) {
    const v = root.getAttribute(attr);
    if (v === 'light' || v === 'dark') return v;
  }
  return dark.matches ? 'dark' : 'light';
}

/**
 * Change modes softly: the new colours open out in a widening circle from the switch, like a light
 * being turned on or off. Where the browser has no View Transitions, colours fade instead.
 * With reduced motion the change is immediate.
 * @param {HTMLElement} from @param {string} next @param {() => void} apply
 */
function morph(from, next, apply) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
  root.classList.add('theming', `to-${next}`);
  const done = () => setTimeout(() => root.classList.remove('theming', 'to-light', 'to-dark'), 80);
  const doc = /** @type {any} */ (document);
  if (typeof doc.startViewTransition !== 'function') {
    root.classList.add('fading');
    apply();
    setTimeout(() => {
      root.classList.remove('fading');
      done();
    }, 700);
    return;
  }
  const r = from.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = doc.startViewTransition(apply);
  vt.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 900, easing: 'cubic-bezier(.45,.05,.2,1)', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {});
  vt.finished.then(done, done);
}

/** @param {HTMLButtonElement | null} btn */
export function wireThemeToggle(btn) {
  if (!btn) return;
  const paint = () => {
    const m = currentMode();
    btn.setAttribute('aria-label', (m === 'dark' ? btn.dataset.light : btn.dataset.dark) ?? '');
    btn.setAttribute('aria-pressed', String(m === 'dark'));
    const label = btn.querySelector('span');
    btn.innerHTML = icon(m === 'dark' ? 'sun' : 'moon') + (label ? label.outerHTML : '');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', m === 'dark' ? '#091719' : '#0b5d63');
  };
  paint();
  btn.addEventListener('click', () => {
    const next = currentMode() === 'dark' ? 'light' : 'dark';
    const apply = () => {
      root.setAttribute('data-mode', next);
      try {
        localStorage.setItem('nb-theme', next);
      } catch {
        /* storage unavailable: applies to this visit only */
      }
      paint();
    };
    morph(btn, next, apply);
  });
  dark.addEventListener('change', paint);
  new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
}
