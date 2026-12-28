(() => {
  'use strict';

  const body = document.body;
  const root = body.dataset.siteRoot || './';
  const currentPage = body.dataset.pageId || '';
  const currentLang = body.dataset.lang || document.documentElement.lang || 'ru';
  const themeKey = 'ozvyx-docs-theme';
  const searchInput = document.getElementById('doc-search');
  const searchResults = document.getElementById('search-results');
  let documents = [];
  let searchTimer = 0;

  const safeGet = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const safeSet = (key, value) => {
    try { localStorage.setItem(key, value); } catch { /* storage may be disabled */ }
  };

  const initialTheme = safeGet(themeKey);
  if (initialTheme === 'light' || initialTheme === 'dark') {
    document.documentElement.dataset.theme = initialTheme;
  }

  const themeToggle = document.getElementById('theme-toggle');
  themeToggle?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    safeSet(themeKey, next);
  });

  const menuToggle = document.getElementById('mobile-menu-toggle');
  const scrim = document.getElementById('mobile-scrim');
  const closeMenu = () => {
    body.classList.remove('nav-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  };
  menuToggle?.addEventListener('click', () => {
    const open = !body.classList.contains('nav-open');
    body.classList.toggle('nav-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  scrim?.addEventListener('click', closeMenu);
  document.querySelectorAll('.side-nav a').forEach((link) => link.addEventListener('click', closeMenu));

  document.getElementById('print-page')?.addEventListener('click', () => window.print());

  // Build a local, language-aware table of contents from the actual rendered headings.
  const article = document.getElementById('article');
  const tocContainers = [document.getElementById('toc-list'), document.getElementById('mobile-toc-list')].filter(Boolean);
  if (article) {
    // Source chapters sometimes include a Markdown contents list for raw-file
    // readers. The website provides a live TOC, so remove that duplicate only
    // from the rendered HTML. The original Markdown source remains untouched.
    const firstSubheading = article.querySelector('h2');
    if (firstSubheading && /^(?:содержание|contents|table of contents)$/i.test(firstSubheading.textContent.trim())) {
      const manualList = firstSubheading.nextElementSibling;
      firstSubheading.remove();
      if (manualList && (manualList.tagName === 'UL' || manualList.tagName === 'OL')) manualList.remove();
    }

    const headings = [...article.querySelectorAll('h2[id], h3[id], h4[id]')];
    tocContainers.forEach((container) => container.replaceChildren());
    if (!headings.length) {
      const empty = document.createElement('span');
      empty.className = 'toc-empty';
      empty.textContent = currentLang === 'ru' ? 'На этой странице нет подразделов' : 'No subsections on this page';
      tocContainers.forEach((container) => container.append(empty.cloneNode(true)));
    } else {
      headings.forEach((heading) => {
        tocContainers.forEach((container) => {
          const link = document.createElement('a');
          link.className = `toc-link level-${heading.tagName.slice(1)}`;
          link.href = `#${encodeURIComponent(heading.id)}`;
          link.textContent = heading.textContent.trim();
          container.append(link);
        });
        if (!heading.querySelector('.heading-anchor')) {
          const anchor = document.createElement('a');
          anchor.className = 'heading-anchor';
          anchor.href = `#${encodeURIComponent(heading.id)}`;
          anchor.setAttribute('aria-label', currentLang === 'ru' ? 'Ссылка на раздел' : 'Link to section');
          anchor.textContent = '#';
          heading.prepend(anchor);
        }
      });

      if ('IntersectionObserver' in window) {
        const links = tocContainers.flatMap((container) => [...container.querySelectorAll('a')]);
        const linksById = new Map();
        links.forEach((link) => {
          const id = decodeURIComponent(link.hash.slice(1));
          if (!linksById.has(id)) linksById.set(id, []);
          linksById.get(id).push(link);
        });
        const observer = new IntersectionObserver((entries) => {
          const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (!visible.length) return;
          links.forEach((link) => link.classList.remove('is-active'));
          linksById.get(visible[0].target.id)?.forEach((link) => link.classList.add('is-active'));
        }, { rootMargin: '-100px 0px -68% 0px', threshold: 0 });
        headings.forEach((heading) => observer.observe(heading));
      }
    }

    // Add one-click code copying without an external syntax-highlighting dependency.
    article.querySelectorAll('pre').forEach((pre) => {
      const code = pre.querySelector('code');
      if (!code || pre.querySelector('.code-copy')) return;
      const button = document.createElement('button');
      button.className = 'code-copy';
      button.type = 'button';
      button.textContent = currentLang === 'ru' ? 'Копировать' : 'Copy';
      button.addEventListener('click', async () => {
        const text = code.innerText;
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const area = document.createElement('textarea');
          area.value = text;
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.append(area);
          area.select();
          try { document.execCommand('copy'); } catch { /* host may deny clipboard access */ }
          area.remove();
        }
        button.textContent = currentLang === 'ru' ? 'Скопировано' : 'Copied';
        window.setTimeout(() => { button.textContent = currentLang === 'ru' ? 'Копировать' : 'Copy'; }, 1600);
      });
      pre.append(button);
    });

    const progress = document.getElementById('reading-progress-bar');
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      if (progress) progress.style.width = `${ratio * 100}%`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // Mark external links and make them safe to open in a new tab.
  document.querySelectorAll('a[href^="http://"], a[href^="https://"]').forEach((link) => {
    if (link.hostname === window.location.hostname) return;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  });

  const renderSearch = (query) => {
    if (!searchResults) return;
    const normalized = query.trim().toLocaleLowerCase(currentLang === 'ru' ? 'ru' : 'en');
    if (!normalized) {
      searchResults.hidden = true;
      searchResults.replaceChildren();
      return;
    }
    const terms = normalized.split(/\s+/).filter(Boolean);
    const matches = documents.map((doc) => {
      const title = (doc.title || '').toLocaleLowerCase(currentLang === 'ru' ? 'ru' : 'en');
      const text = (doc.search_text || '').toLocaleLowerCase(currentLang === 'ru' ? 'ru' : 'en');
      const haystack = `${title} ${text}`;
      const baseScore = terms.reduce((total, term) => total + (title.includes(term) ? 5 : 0) + (text.includes(term) ? 1 : 0), 0);
      const languageBonus = doc.lang === currentLang ? 3 : doc.lang === 'both' ? 1 : 0;
      const score = baseScore + languageBonus;
      return { doc, score, haystack };
    }).filter((item) => item.score > 0 && terms.every((term) => item.haystack.includes(term)))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    searchResults.replaceChildren();
    const label = document.createElement('div');
    label.className = 'search-results-label';
    label.textContent = currentLang === 'ru' ? `Результаты поиска · ${matches.length}` : `Search results · ${matches.length}`;
    searchResults.append(label);
    if (!matches.length) {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = currentLang === 'ru' ? 'Ничего не найдено. Попробуйте другие слова.' : 'No results. Try a different search phrase.';
      searchResults.append(empty);
    } else {
      for (const { doc } of matches) {
        const link = document.createElement('a');
        link.className = 'search-result';
        link.href = `${root}${doc.href}`;
        const title = document.createElement('span');
        title.className = 'search-result-title';
        title.textContent = doc.title;
        const meta = document.createElement('span');
        meta.className = 'search-result-meta';
        const lang = doc.lang === 'ru' ? 'Русский' : doc.lang === 'en' ? 'English' : 'RU / EN';
        const groups = currentLang === 'ru'
          ? { guides: 'Руководство', specification: 'Спецификация', architecture: 'Архитектура', project: 'Проект' }
          : { guides: 'Guides', specification: 'Specification', architecture: 'Architecture', project: 'Project' };
        meta.textContent = `${lang} · ${groups[doc.group] || doc.group}`;
        const excerpt = document.createElement('span');
        excerpt.className = 'search-result-excerpt';
        excerpt.textContent = doc.excerpt || '';
        link.append(title, meta, excerpt);
        searchResults.append(link);
      }
    }
    searchResults.hidden = false;
  };

  // Copy the repository setup command without adding a third-party dependency.
  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const value = button.dataset.copy || '';
      const original = button.dataset.originalLabel || button.textContent;
      button.dataset.originalLabel = original;
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(value);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied) {
        const field = document.createElement('textarea');
        field.value = value;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.append(field);
        field.select();
        try { copied = document.execCommand('copy'); } catch { copied = false; }
        field.remove();
      }
      button.textContent = copied
        ? (currentLang === 'ru' ? '✓ Команды скопированы' : '✓ Commands copied')
        : (currentLang === 'ru' ? 'Не удалось скопировать' : 'Copy unavailable');
      button.setAttribute('aria-live', 'polite');
      window.setTimeout(() => { button.textContent = original; }, 1800);
    });
  });

  if (searchInput && searchResults) {
    searchInput.addEventListener('input', () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => renderSearch(searchInput.value), 90);
    });
    searchInput.addEventListener('focus', () => {
      if (searchInput.value.trim()) renderSearch(searchInput.value);
    });
    document.addEventListener('click', (event) => {
      if (!searchResults.contains(event.target) && !searchInput.contains(event.target)) searchResults.hidden = true;
    });
    document.addEventListener('keydown', (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInput.focus();
      }
      if (event.key === 'Escape') {
        searchResults.hidden = true;
        searchInput.blur();
        closeMenu();
      }
    });
    fetch(`${root}assets/search-index.json`, { cache: 'no-cache' })
      .then((response) => { if (!response.ok) throw new Error('Search index unavailable'); return response.json(); })
      .then((payload) => {
        documents = Array.isArray(payload.documents) ? payload.documents : [];
        if (searchInput.value.trim()) renderSearch(searchInput.value);
      })
      .catch(() => { documents = []; });
  }

  // Documentation pages ship only the static "O." monogram in the header.
  // Upgrade it to the image logo used on the landing page. The logo JPGs must
  // sit next to this script (website/assets/) so the URLs resolve at any page
  // depth, both on GitHub Pages and when serving website/ locally.
  const appScriptUrl = document.currentScript?.src;
  const staticMark = document.querySelector('.brand .brand-mark');
  if (appScriptUrl && staticMark && !staticMark.closest('.brand-mark-slot')) {
    const style = document.createElement('style');
    style.textContent = [
      '.brand-mark-slot{position:relative;display:inline-flex;flex:0 0 37px;width:37px;height:37px;vertical-align:middle}',
      '.brand-mark-image{display:none;width:100%;height:100%;border-radius:10px;object-fit:contain}',
      '.brand-mark-slot.is-image-ready .brand-mark-image{display:block}',
      '.brand-mark-slot .brand-mark-fallback{position:absolute;inset:0;width:100%;height:100%}',
      '.brand-mark-slot.is-image-ready .brand-mark-fallback{display:none}',
      '@media (max-width:760px){.brand-mark-slot{flex-basis:34px;width:34px;height:34px}}',
    ].join('');
    document.head.append(style);

    const slot = document.createElement('span');
    slot.className = 'brand-mark-slot';
    slot.setAttribute('aria-hidden', 'true');
    const image = document.createElement('img');
    image.className = 'brand-mark-image';
    image.alt = '';
    image.dataset.logoLight = new URL('logo-light.jpg', appScriptUrl).href;
    image.dataset.logoDark = new URL('logo-dark.jpg', appScriptUrl).href;
    staticMark.classList.add('brand-mark-fallback');
    staticMark.replaceWith(slot);
    slot.append(image, staticMark);

    const syncBrandLogo = () => {
      const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
      const nextSrc = theme === 'light' ? image.dataset.logoLight : image.dataset.logoDark;
      if (image.dataset.activeLogoSrc === nextSrc) return;
      slot.classList.remove('is-image-ready');
      image.dataset.activeLogoSrc = nextSrc;
      image.addEventListener('load', () => {
        if (image.dataset.activeLogoSrc === nextSrc) slot.classList.add('is-image-ready');
      }, { once: true });
      image.addEventListener('error', () => {
        if (image.dataset.activeLogoSrc === nextSrc) slot.classList.remove('is-image-ready');
      }, { once: true });
      image.src = nextSrc;
    };
    new MutationObserver(syncBrandLogo).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    syncBrandLogo();
  }
})();
