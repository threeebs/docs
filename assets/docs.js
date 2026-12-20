(() => {
  'use strict';

  const state = { documents: [], categories: {}, current: null, searchTimer: null, expandedCategories: new Set() };
  const $ = (selector) => document.querySelector(selector);
  const nav = $('#sidebar-nav');
  const main = $('#main-content');
  const toc = $('#toc-nav');
  const searchInput = $('#global-search');
  const searchResults = $('#search-results');

  const icons = {
    'book-open': '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"></path><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20M8 7h8"></path></svg>',
    users: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
    'code-2': '<svg viewBox="0 0 24 24"><path d="m16 18 6-6-6-6M8 6l-6 6 6 6m6-14-4 20"></path></svg>'
  };

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  const api = async (params) => {
    const url = new URL(window.location.href);
    url.search = new URLSearchParams(params).toString();
    url.hash = '';
    const response = await fetch(url.toString(), {
      headers: { 'Accept': 'application/json' },
      credentials: 'same-origin',
      cache: 'no-store'
    });
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('O servidor não retornou JSON. Verifique a versão publicada do Threeebs Docs.');
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Não foi possível carregar o conteúdo.');
    return data;
  };

  const slugify = (value) => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  function categoryMarkup(category, docs) {
    const info = state.categories[category] || {};
    const items = docs.filter((doc) => doc.category === category);
    const expanded = state.expandedCategories.has(category);
    return `
      <section class="category-block${expanded ? ' expanded' : ''}">
        <button class="category-toggle" type="button" data-category-toggle="${escapeHtml(category)}" aria-expanded="${expanded}">
          <span class="category-toggle-main">${icons[info.icon] || ''}<span>${escapeHtml(info.label || category)}</span></span>
          <span class="category-count">${items.length}</span>
          <svg class="category-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>
        </button>
        <div class="category-items"${expanded ? '' : ' hidden'}>
          ${items.length ? items.map((doc) => `<a class="nav-link" data-doc-link="${escapeHtml(doc.slug)}" href="?doc=${encodeURIComponent(doc.slug)}">${escapeHtml(doc.title)}</a>`).join('') : '<div class="category-empty">Nenhum artigo publicado.</div>'}
        </div>
      </section>`;
  }

  function renderNav() {
    nav.innerHTML = Object.keys(state.categories).map((category) =>
      categoryMarkup(category, state.documents)
    ).join('') || '<div class="empty-state">Nenhum documento publicado.</div>';
    updateActiveNav();
  }

  function updateActiveNav() {
    nav.querySelectorAll('[data-doc-link]').forEach((link) => {
      link.classList.toggle('active', Boolean(state.current && link.dataset.docLink === state.current.slug));
    });
  }

  function renderHome() {
    const categories = Object.entries(state.categories);
    const cards = categories.map(([key, info]) => {
      const count = state.documents.filter((doc) => doc.category === key).length;
      const first = state.documents.find((doc) => doc.category === key);
      return `
        <a class="category-card" href="${first ? `?doc=${encodeURIComponent(first.slug)}` : '#'}" ${first ? `data-doc-link="${escapeHtml(first.slug)}"` : ''}>
          <span class="category-icon">${icons[info.icon] || icons['book-open']}</span>
          <span><h3>${escapeHtml(info.label)}</h3><p>${escapeHtml(info.description)} · ${count} ${count === 1 ? 'artigo' : 'artigos'}</p></span>
        </a>`;
    }).join('');

    const latest = state.documents.slice(0, 8);
    main.innerHTML = `
      <div class="content-inner">
        <section class="hero">
          <div class="hero-kicker">Central de conhecimento · Threeebs</div>
          <h1>Conhecimento que conecta.</h1>
          <p>Encontre guias, referências e documentação para utilizar, construir e evoluir dentro do ecossistema Threeebs.</p>
        </section>
        <div class="eyebrow"><span class="eyebrow-dot"></span> Explore o ecossistema</div>
        <h2 class="section-heading">Por onde você quer começar?</h2>
        <div class="category-grid">${cards}</div>
        <h2 class="section-heading">Documentação disponível</h2>
        <div class="doc-list">
          ${latest.length ? latest.map((doc) => `
            <a class="doc-list-item" href="?doc=${encodeURIComponent(doc.slug)}" data-doc-link="${escapeHtml(doc.slug)}">
              <span><strong>${escapeHtml(doc.title)}</strong><small>${escapeHtml(doc.categoryLabel)} · ${escapeHtml(doc.description)}</small></span>
              <span class="arrow">→</span>
            </a>`).join('') : '<div class="empty-state"><strong>Estamos preparando os primeiros guias.</strong>Os artigos aparecerão aqui assim que os arquivos Markdown forem publicados.</div>'}
        </div>
      </div>`;
    toc.innerHTML = '';
    updateActiveNav();
  }

  function resolveMarkdownLink(href, currentSlug) {
    if (!href || /^(https?:|mailto:|tel:|#|\/\/)/i.test(href)) return null;
    const clean = href.split('#')[0].split('?')[0];
    if (!clean.toLowerCase().endsWith('.md')) return null;

    let path = clean.replace(/^\.\//, '');
    const categories = Object.keys(state.categories);
    if (path.startsWith('../')) {
      const currentDir = currentSlug.split('/').slice(0, -1);
      const parts = currentDir.concat(path.split('/'));
      const normalized = [];
      parts.forEach((part) => {
        if (part === '..') normalized.pop();
        else if (part && part !== '.') normalized.push(part);
      });
      path = normalized.join('/');
    } else if (!categories.some((category) => path.startsWith(category + '/'))) {
      path = currentSlug.split('/').slice(0, -1).concat(path).join('/');
    }
    return path.replace(/\.md$/i, '');
  }

  function renderToc() {
    const headings = [...main.querySelectorAll('.article-body h2, .article-body h3')];
    const used = new Set();
    headings.forEach((heading) => {
      let id = slugify(heading.textContent);
      if (!id) id = 'secao';
      let candidate = id, n = 2;
      while (used.has(candidate)) candidate = `${id}-${n++}`;
      used.add(candidate);
      heading.id = candidate;
    });
    toc.innerHTML = headings.map((heading) =>
      `<a class="toc-link level-${heading.tagName === 'H3' ? '3' : '2'}" href="#${heading.id}">${escapeHtml(heading.textContent)}</a>`
    ).join('');
  }

  function renderPager(article) {
    const index = state.documents.findIndex((item) => item.slug === article.slug);
    const previous = index > 0 ? state.documents[index - 1] : null;
    const next = index >= 0 && index < state.documents.length - 1 ? state.documents[index + 1] : null;
    if (!previous && !next) return '';
    return `<nav class="article-pager" aria-label="Navegar entre artigos">
      <span>${previous ? `<a class="pager-link" href="?doc=${encodeURIComponent(previous.slug)}" data-doc-link="${escapeHtml(previous.slug)}"><small>← Anterior</small><strong>${escapeHtml(previous.title)}</strong></a>` : ''}</span>
      <span>${next ? `<a class="pager-link next" href="?doc=${encodeURIComponent(next.slug)}" data-doc-link="${escapeHtml(next.slug)}"><small>Próximo →</small><strong>${escapeHtml(next.title)}</strong></a>` : ''}</span>
    </nav>`;
  }

  async function openDocument(slug, push = true) {
    main.innerHTML = '<div class="content-loading"><span class="loader"></span><span>Carregando artigo…</span></div>';
    try {
      const article = await api({ api: 'doc', slug });
      state.current = article;
      state.expandedCategories.add(article.category);
      renderNav();
      const html = DOMPurify.sanitize(marked.parse(article.content || ''));
      main.innerHTML = `
        <article class="content-inner">
          <div class="breadcrumb"><a href="./" data-home>Início</a><span class="sep">/</span><span>${escapeHtml(article.categoryLabel)}</span><span class="sep">/</span><span>${escapeHtml(article.title)}</span></div>
          <div class="eyebrow"><span class="eyebrow-dot"></span>${escapeHtml(article.categoryLabel)}</div>
          <h1 class="page-title">${escapeHtml(article.title)}</h1>
          ${article.description ? `<p class="page-description">${escapeHtml(article.description)}</p>` : ''}
          <div class="article-meta"><span>◷ Atualizado em ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(article.updatedAt))}</span><span>↗ Conteúdo Markdown</span></div>
          <div class="article-body">${html}</div>
          ${renderPager(article)}
        </article>`;
      main.querySelectorAll('.article-body a').forEach((link) => {
        const target = resolveMarkdownLink(link.getAttribute('href'), article.slug);
        if (target) {
          link.dataset.docLink = target;
          link.href = `?doc=${encodeURIComponent(target)}`;
        } else if (/^https?:/i.test(link.href)) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
      });
      main.querySelectorAll('pre code').forEach((block) => {
        if (window.hljs) hljs.highlightElement(block);
      });
      renderToc();
      updateActiveNav();
      if (push) history.pushState({ doc: slug }, '', `?doc=${encodeURIComponent(slug)}`);
      window.document.title = `${article.title} — Threeebs Docs`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      closeMobileNav();
    } catch (error) {
      state.current = null;
      main.innerHTML = `<div class="content-inner"><div class="empty-state"><strong>Não foi possível abrir este artigo.</strong>${escapeHtml(error.message)}</div><p><a href="./" data-home>Voltar ao início</a></p></div>`;
    }
  }

  function showHome(push = true) {
    state.current = null;
    renderHome();
    window.document.title = 'Threeebs Docs — Conhecimento que conecta';
    if (push) history.pushState({}, '', './');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    closeMobileNav();
  }

  function closeMobileNav() {
    $('#sidebar').classList.remove('open');
    $('#mobile-menu').setAttribute('aria-expanded', 'false');
  }

  async function runSearch(query) {
    const q = query.trim();
    if (q.length < 2) {
      searchResults.hidden = true;
      searchResults.innerHTML = '';
      return;
    }
    searchResults.hidden = false;
    searchResults.innerHTML = '<div class="search-empty">Pesquisando em todas as categorias…</div>';
    try {
      const data = await api({ api: 'search', q });
      if (searchInput.value.trim() !== q) return;
      searchResults.innerHTML = data.results.length ? data.results.map((item) => `
        <a class="search-result" href="?doc=${encodeURIComponent(item.slug)}" data-doc-link="${escapeHtml(item.slug)}">
          <strong>${escapeHtml(item.title)}</strong>
          <small>${escapeHtml(item.category)}</small>
          <p>${escapeHtml(item.snippet)}</p>
        </a>`).join('') : '<div class="search-empty">Nenhum resultado encontrado. Tente outros termos.</div>';
    } catch (error) {
      searchResults.innerHTML = '<div class="search-empty">A pesquisa está temporariamente indisponível.</div>';
    }
  }

  document.addEventListener('click', (event) => {
    const categoryToggle = event.target.closest('[data-category-toggle]');
    if (categoryToggle) {
      const category = categoryToggle.dataset.categoryToggle;
      if (state.expandedCategories.has(category)) state.expandedCategories.delete(category);
      else state.expandedCategories.add(category);
      renderNav();
      return;
    }

    const docLink = event.target.closest('[data-doc-link]');
    if (docLink) {
      event.preventDefault();
      searchResults.hidden = true;
      searchInput.value = '';
      openDocument(docLink.dataset.docLink);
      return;
    }
    if (event.target.closest('[data-home]') || event.target.closest('.brand')) {
      event.preventDefault();
      showHome();
      return;
    }
    if (!event.target.closest('.topbar-search')) searchResults.hidden = true;
  });

  searchInput.addEventListener('input', () => {
    clearTimeout(state.searchTimer);
    state.searchTimer = setTimeout(() => runSearch(searchInput.value), 220);
  });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      searchResults.hidden = true;
      searchInput.blur();
    }
    if (event.key === 'Enter') {
      const first = searchResults.querySelector('[data-doc-link]');
      if (first) first.click();
    }
  });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  });
  window.addEventListener('popstate', () => {
    const slug = new URLSearchParams(location.search).get('doc');
    if (slug) openDocument(slug, false);
    else showHome(false);
  });

  $('#theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('threeebs-docs-theme', next); } catch (_) {}
  });
  $('#mobile-menu').addEventListener('click', () => {
    const open = $('#sidebar').classList.toggle('open');
    $('#mobile-menu').setAttribute('aria-expanded', String(open));
  });

  async function init() {
    try {
      const data = await api({ api: 'nav' });
      state.categories = data.categories || {};
      state.documents = data.documents || [];
      renderNav();
      const slug = new URLSearchParams(location.search).get('doc');
      if (slug) await openDocument(slug, false);
      else renderHome();
    } catch (error) {
      nav.innerHTML = `<div class="empty-state"><strong>Não foi possível carregar a navegação.</strong>${escapeHtml(error.message)}</div>`;
      main.innerHTML = `<div class="content-inner"><div class="empty-state"><strong>Não foi possível carregar a documentação.</strong>${escapeHtml(error.message)}</div></div>`;
    }
  }

  try {
    const savedTheme = localStorage.getItem('threeebs-docs-theme');
    if (savedTheme === 'dark' || savedTheme === 'light') document.documentElement.dataset.theme = savedTheme;
  } catch (_) {}
  init();
})();
