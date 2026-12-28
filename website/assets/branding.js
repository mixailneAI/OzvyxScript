(() => {
  'use strict';

  const root = document.documentElement;
  const themeKey = 'ozvyx-docs-theme';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

  const savedTheme = () => {
    try {
      const value = localStorage.getItem(themeKey);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  };

  const syncLogoImages = () => {
    const theme = root.dataset.theme === 'light' ? 'light' : 'dark';
    document.querySelectorAll('[data-theme-logo]').forEach((image) => {
      const slot = image.closest('.brand-mark-slot');
      const nextSrc = theme === 'light' ? image.dataset.logoLight : image.dataset.logoDark;
      if (!slot || !nextSrc) return;

      if (image.dataset.activeLogoSrc === nextSrc) {
        if (image.complete && image.naturalWidth > 0) slot.classList.add('is-image-ready');
        return;
      }

      slot.classList.remove('is-image-ready');
      image.dataset.activeLogoSrc = nextSrc;
      image.addEventListener('load', () => {
        if (image.dataset.activeLogoSrc === nextSrc) slot.classList.add('is-image-ready');
      }, { once: true });
      image.addEventListener('error', () => {
        if (image.dataset.activeLogoSrc === nextSrc) slot.classList.remove('is-image-ready');
      }, { once: true });
      image.src = nextSrc;
    });
  };

  // Follow the operating-system theme unless the visitor has explicitly chosen one.
  systemTheme.addEventListener('change', (event) => {
    if (savedTheme()) return;
    root.dataset.theme = event.matches ? 'dark' : 'light';
  });

  // The existing theme toggle updates data-theme; observe it so both marks switch together.
  new MutationObserver(syncLogoImages).observe(root, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  syncLogoImages();
})();
