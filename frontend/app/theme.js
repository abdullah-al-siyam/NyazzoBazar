// Runs before the page paints (plain script in <head>), so a saved day/night choice shows with no flash.
// Uses its own attribute (data-mode) so a host page that sets data-theme cannot undo the visitor's choice.
(() => {
  try {
    const t = localStorage.getItem('nb-theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-mode', t);
  } catch {
    /* storage unavailable: follow the device */
  }
})();
