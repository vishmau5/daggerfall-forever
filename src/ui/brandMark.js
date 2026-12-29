// INTRO2: one asset for the title, the front door and its section masthead.
// BR5 (Mac, 2026-10-11): DFO Online's logo - his own file, with real alpha,
// cut to its painted bounds and nothing else (every pixel inside is his,
// unchanged; no pixel outside them had any alpha). It draws as it is: no
// blend mode, because its dark outlines and shadow are the art.
// BR6 (Mac, 2026-10-26): the dragon mark replaces it - his 2000 x 1434
// file cut to the 1680 x 1410 its paint covers (none outside it had any
// alpha), then scaled to 1232 x 1034 at his word, the same 56:47, so the
// page stays light; it is drawn no wider than 595px.
import { t } from '../systems/textManager.js'; // L10N4: the mark's alt text in the player's language
import { FORK_FLAGS } from '../config/forkFlags.js';

export const BRAND_LOGO_URL = new URL('../assets/branding/dfo-online.png', import.meta.url).href;
// LOGO-CENTRE (Mac, 2026-10-26: "The main logo is off center"): the file is cut to its paint, and the dragon's wing
// and tail reach far left of the letters, so a box centred on the page put the WORDMARK right of centre - at 1280 x 720
// the Online scroll sat about 100 px right of the Tap to continue box under it. The letters at mid-height (the D's bowl
// at x 265 to the O's outline at 1212, of 1232) centre 10% of the width right of the file's; every surface that centres
// the mark draws it that 10% back (the film's title, the door and the masthead, the site's page), so DFO stands on the
// centre line and the dragon hangs to its left. test/ui/brand.test.js measures it from the file, so the next logo
// reddens there rather than in a layout. The launcher sets the mark at its left edge and is not moved.
export const BRAND_LOGO_OPTICAL_SHIFT = 0.1;
export const BRAND_LOGO_ALT = 'Daggerfall Ultimate';
/** L10N4: the alt text a screen reader hears, in the player's language (BRAND_LOGO_ALT stays the English). */
export const brandLogoAlt = () => t('menu.brand.alt', BRAND_LOGO_ALT);

/** The Ultimate's own logo (Vishesh, 2026-12-23), cut to its paint. */
export const ULTIMATE_LOGO_URL = new URL('../assets/branding/daggerfall-ultimate.webp', import.meta.url).href;
/** Its size on each face: the title, the front door, the menu's masthead. Never past a share of the screen's height - a phone lies on its side. */
const ULTIMATE_LOGO_CSS = `
.brand-text .brand-picture { display: block; width: min(560px, 80vw, 80vh); max-width: none; height: auto; margin: 0 auto; image-rendering: auto; }
.brand-home .brand-text .brand-picture { width: 100%; max-width: 260px; }
div.intro-title { width: max-content; max-width: none; }
.intro-title .brand-text .brand-picture { width: min(700px, 74vw, 92vh); }
.brand-text .brand-picture + .brand-byline { margin-top: 0 !important; }
@media (max-height: 500px) and (min-width: 600px) { .brand-text .brand-picture + .brand-byline { font-size: 13px !important; } }
`;
function pictureOf(doc) {
  if (doc.head && !doc.getElementById('ultimate-logo-css')) {
    const css = doc.createElement('style');
    css.id = 'ultimate-logo-css';
    css.textContent = ULTIMATE_LOGO_CSS;
    doc.head.append(css);
  }
  const image = doc.createElement('img');
  image.className = 'brand-picture';
  image.src = ULTIMATE_LOGO_URL;
  image.alt = brandLogoAlt();
  image.width = 1228;
  image.height = 598;
  image.fetchPriority = 'high';
  image.decoding = 'async';
  image.draggable = false;
  image.onerror = () => image.replaceWith(brandLogoAlt()); // the name in words, as it stood before
  return image;
}

export function brandMark(doc = document, { textOnly = FORK_FLAGS.TEXT_BRAND_MARK } = {}) {
  if (textOnly) {
    const text = doc.createElement('span');
    text.className = 'brand-text';
    if (doc.head) text.append(pictureOf(doc));
    else text.textContent = brandLogoAlt();
    const by = doc.createElement('span');   // KIT70: the port's byline, under the name
    by.className = 'brand-byline';
    by.textContent = 'Ported by Vishesh';
    by.style.cssText = 'display:block;font-size:0.3em;line-height:1.3;margin-top:0.25em;letter-spacing:0.08em;opacity:0.85;font-family:Georgia,serif;font-style:italic;text-shadow:inherit';
    text.append(by);
    return text;
  }
  const image = doc.createElement('img');
  image.src = BRAND_LOGO_URL;
  image.alt = brandLogoAlt();
  image.className = 'brand-logo';
  image.width = 1232;
  image.height = 1034;
  image.fetchPriority = 'high';
  image.decoding = 'async';
  image.draggable = false;
  return image;
}
