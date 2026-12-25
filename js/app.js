/* ==========================================================================
   Netflix India — Interactive Application Logic (Vanilla ES6+)
   Handles: i18n, Trending Carousel & Filters, Plans & Billing, FAQ Accordion,
   Email Validation, Auth & Multi-Step Sign Up, Profiles, Full Browse App,
   Live Search, My List & Progress Persistence, Modals & Video Player.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'netflix_india_clone_v2';
  const I18N = window.NETFLIX_I18N;
  const DATA = window.NETFLIX_DATA;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const INFO_MODAL_COPY = {
    FAQ: 'Browse our Frequently Asked Questions section above for instant answers on pricing, supported devices, cancellation, and Kids profiles.',
    'Help Centre': 'Need assistance in this demo? Try switching languages (English, हिन्दी, मराठी), exploring the Browse App catalog, or signing in with the Demo Account button.',
    'Media Centre': 'All visual artwork and original titles showcased in this portfolio build are custom local assets crafted specifically for zero broken links.',
    'Investor Relations': 'This is a front-end portfolio showcase built with semantic HTML5, modern CSS3, and vanilla JavaScript to demonstrate streaming UI craftsmanship.',
    Jobs: 'Want to inspect the code? Visit the project repository on GitHub to explore the modular architecture across index.html, style.css, and js/.',
    'Ways to Watch': 'This website is fully responsive and works seamlessly across smartphones, tablets, laptops, and widescreen desktop monitors.',
    'Terms of Use': 'All content, accounts, plans, and playback inside this clone run locally in your browser via localStorage. No real payments or accounts exist.',
    Privacy: 'Zero external tracking or backend data transmission. Preferences such as language, My List, profiles, and watch progress stay strictly in your browser.',
    'Cookie Preferences': 'Only localStorage is used to remember your selected language, demo profile, My List titles, likes, and watch progress.',
    'Corporate Information': 'Netflix India Interactive Clone — Upgraded from a static HTML/CSS template into a complete multi-view vanilla JavaScript experience.',
    'Contact Us': 'Demo support line shown for design authenticity: 000-800-919-1694. For code feedback, open an issue on the GitHub repository.',
    'Speed Test': 'All posters and preview video assets load locally with zero third-party image CDNs, delivering crisp instant rendering.',
    'Legal Notices': 'Netflix brand name and logo asset belong to Netflix, Inc. This project is strictly an educational front-end portfolio clone.',
    Accessibility: 'Built with skip links, semantic landmarks, keyboard-friendly accordions, Escape-to-close modals, ARIA labels, and prefers-reduced-motion support.'
  };

  /* ------------------------------------------------------------------------
     STATE & PERSISTENCE
     ------------------------------------------------------------------------ */
  const defaultState = {
    lang: 'en',
    billing: 'monthly',
    trendingFilter: 'all',
    view: 'landing', // 'landing' | 'profiles' | 'browse'
    browseTab: 'home', // 'home' | 'series' | 'movie' | 'new' | 'mylist'
    searchQuery: '',
    user: null, // { name, email, planId }
    profiles: DATA.defaultProfiles.map((p) => ({ ...p })),
    activeProfileId: 'dipak',
    myList: ['shadows-of-mumbai', 'skywhale-isles'],
    liked: [],
    progress: Object.fromEntries(
      DATA.catalog.filter((item) => item.defaultProgress > 0).map((item) => [item.id, item.defaultProgress])
    ),
    selectedSignupPlan: 'standard'
  };

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        ...defaultState,
        ...saved,
        profiles: Array.isArray(saved.profiles) && saved.profiles.length ? saved.profiles : defaultState.profiles,
        myList: Array.isArray(saved.myList) ? saved.myList : defaultState.myList,
        liked: Array.isArray(saved.liked) ? saved.liked : defaultState.liked,
        progress: saved.progress && typeof saved.progress === 'object' ? saved.progress : defaultState.progress
      };
    } catch {
      return { ...defaultState };
    }
  }

  let state = loadState();
  let activeDetailId = null;
  let activePlayerId = null;
  let currentBillboardId = 'shadows-of-mumbai';
  let lastFocusedEl = null;
  let downloadTimer = null;
  let downloadProgress = 32;
  let searchDebounce = null;
  let billboardTimer = null;

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lang: state.lang,
          billing: state.billing,
          user: state.user,
          profiles: state.profiles,
          activeProfileId: state.activeProfileId,
          myList: state.myList,
          liked: state.liked,
          progress: state.progress
        })
      );
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function getCatalogSorted() {
    return [...DATA.catalog].sort((a, b) => a.rank - b.rank);
  }

  function getActiveProfile() {
    return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0];
  }

  function getProfileCatalog() {
    const profile = getActiveProfile();
    const sorted = getCatalogSorted();
    if (profile && profile.kids) {
      return sorted.filter((item) => item.rating === 'U' || item.rating === 'UA 13+');
    }
    return sorted;
  }

  function getItemById(id) {
    return DATA.catalog.find((item) => item.id === id) || null;
  }

  function getPlanById(id) {
    return DATA.plans.find((p) => p.id === id) || DATA.plans[2];
  }

  /* ------------------------------------------------------------------------
     TOAST NOTIFICATIONS
     ------------------------------------------------------------------------ */
  function showToast(message, variant = 'info') {
    const container = $('#toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${variant}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 220ms ease';
      setTimeout(() => toast.remove(), 240);
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     I18N / LANGUAGE SWITCHER
     ------------------------------------------------------------------------ */
  function applyLanguage(lang, notify = false) {
    state.lang = I18N[lang] ? lang : 'en';
    document.documentElement.lang = state.lang;
    document.title = t('pageTitle');

    $$('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (typeof val === 'string') el.textContent = val;
    });

    const headerSelect = $('#header-lang-select');
    const footerSelect = $('#footer-lang-select');
    if (headerSelect) headerSelect.value = state.lang;
    if (footerSelect) footerSelect.value = state.lang;

    updateNavUI();
    renderPlans();
    renderFaq();
    saveState();
    if (notify) showToast(t('langChanged'), 'success');
  }

  /* ------------------------------------------------------------------------
     HEADER & VIEW SWITCHING
     ------------------------------------------------------------------------ */
  function updateNavUI() {
    const isBrowse = state.view === 'browse';
    const isProfiles = state.view === 'profiles';
    const browseNav = $('#browse-nav');
    const headerSearch = $('#header-search');
    const headerLang = $('#header-lang-picker');
    const toggleBtn = $('#toggle-browse-btn');
    const signInBtn = $('#header-signin-btn');
    const profileMenu = $('#profile-menu-wrap');
    const myListBadge = $('#nav-mylist-count');

    browseNav.hidden = !isBrowse;
    headerSearch.hidden = !isBrowse;
    headerLang.hidden = isBrowse || isProfiles;
    toggleBtn.textContent = isBrowse ? t('navBackLanding') : t('navBrowse');
    toggleBtn.hidden = isProfiles;

    const showAccount = Boolean(state.user) || isBrowse;
    signInBtn.hidden = showAccount;
    profileMenu.hidden = !showAccount;

    const profile = getActiveProfile();
    const avatar = $('#header-avatar');
    if (avatar && profile) {
      avatar.textContent = profile.emoji || profile.name.charAt(0).toUpperCase();
      avatar.style.background = profile.avatarBg;
    }

    const plan = getPlanById(state.user ? state.user.planId : 'standard');
    $('#dropdown-user-name').textContent = state.user ? `${state.user.name} (${profile.name})` : profile.name;
    $('#dropdown-user-plan').textContent = `${plan.name} • ${plan.subtitle}`;

    if (state.myList.length > 0) {
      myListBadge.hidden = false;
      myListBadge.textContent = String(state.myList.length);
    } else {
      myListBadge.hidden = true;
    }

    $$('.browse-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.browseTab === state.browseTab);
    });
  }

  function switchView(nextView) {
    state.view = nextView;
    $('#landing-view').hidden = nextView !== 'landing';
    $('#profiles-view').hidden = nextView !== 'profiles';
    $('#browse-view').hidden = nextView !== 'browse';
    $('#site-footer').hidden = nextView === 'profiles';

    closeProfileDropdown();
    updateNavUI();

    if (nextView === 'profiles') {
      renderProfiles();
      stopBillboardCycle();
    } else if (nextView === 'browse') {
      renderBillboard(currentBillboardId);
      renderBrowseCatalog();
      startBillboardCycle();
    } else {
      stopBillboardCycle();
      updateCarouselArrows();
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ------------------------------------------------------------------------
     TRENDING TOP 10 CAROUSEL
     ------------------------------------------------------------------------ */
  function renderTrendingCarousel() {
    const track = $('#trending-track');
    const filter = state.trendingFilter;
    const sorted = getCatalogSorted();

    const filtered = sorted.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'movie' || filter === 'series') return item.type === filter;
      return item.genres.includes(filter);
    });

    if (!filtered.length) {
      track.innerHTML = `<div class="empty-state" style="width:100%"><h3>No titles in this filter</h3><p>Try selecting another category.</p></div>`;
      updateCarouselArrows();
      return;
    }

    track.innerHTML = filtered
      .map((item) => {
        const saved = state.myList.includes(item.id);
        return `
          <article class="trending-card" data-id="${escapeHtml(item.id)}" tabindex="0" role="button" aria-label="${escapeHtml(item.title)}, ranked #${item.rank}">
            <span class="rank-num" aria-hidden="true">${item.rank}</span>
            <div class="poster-frame">
              ${item.isNew ? '<span class="poster-top-badge">NEW</span>' : item.isOriginal ? '<span class="poster-top-badge">ORIGINAL</span>' : ''}
              <img src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)} poster" loading="lazy" />
              <div class="poster-hover-overlay">
                <h3 class="poster-card-title">${escapeHtml(item.title)}</h3>
                <div class="poster-card-meta">
                  <span class="poster-card-match">${item.match}%</span>
                  <span>${item.year}</span>
                  <span>${escapeHtml(item.rating)}</span>
                </div>
                <div class="card-quick-actions">
                  <button type="button" class="mini-circle-btn play" data-action="play" data-id="${escapeHtml(item.id)}" aria-label="Play ${escapeHtml(item.title)} preview">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"></polygon></svg>
                  </button>
                  <button type="button" class="mini-circle-btn ${saved ? 'saved' : ''}" data-action="toggle-list" data-id="${escapeHtml(item.id)}" aria-label="${saved ? 'Remove from' : 'Add to'} My List">
                    ${saved ? '✓' : '+'}
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    track.scrollLeft = 0;
    requestAnimationFrame(updateCarouselArrows);
  }

  function updateCarouselArrows() {
    const track = $('#trending-track');
    const prev = $('#trending-prev');
    const next = $('#trending-next');
    if (!track || !prev || !next) return;
    prev.disabled = track.scrollLeft <= 6;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 6;
  }

  /* ------------------------------------------------------------------------
     PLANS COMPARISON
     ------------------------------------------------------------------------ */
  function renderPlans() {
    const grid = $('#plans-grid');
    if (!grid) return;
    const isAnnual = state.billing === 'annual';

    $$('.billing-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.billing === state.billing);
    });

    grid.innerHTML = DATA.plans
      .map((plan) => {
        const price = isAnnual ? plan.annualPrice : plan.monthlyPrice;
        const suffix = isAnnual ? t('perYear') : t('perMonth');
        return `
          <article class="plan-card ${plan.popular ? 'popular' : ''}">
            <div class="plan-banner" style="background: ${plan.gradient}">
              ${plan.popular ? `<span class="plan-popular-tag">${escapeHtml(t('popularBadge'))}</span>` : ''}
              <h3>${escapeHtml(plan.name)}</h3>
              <span>${escapeHtml(plan.subtitle)}</span>
            </div>
            <div class="plan-body">
              <div class="plan-price">₹${price.toLocaleString('en-IN')}<small>${escapeHtml(suffix)}</small></div>
              <ul class="plan-features">
                <li><span>Video quality</span><strong>${escapeHtml(plan.quality)}</strong></li>
                <li><span>Resolution</span><strong>${escapeHtml(plan.resolution)}</strong></li>
                <li><span>Devices</span><strong>${escapeHtml(plan.streams)}</strong></li>
                <li><span>Downloads</span><strong>${escapeHtml(plan.downloads)}</strong></li>
                <li><span>Audio</span><strong>${escapeHtml(plan.audio)}</strong></li>
              </ul>
              <button type="button" class="btn ${plan.popular ? 'btn-red' : 'btn-glass'} btn-block" data-select-plan="${escapeHtml(plan.id)}">
                ${escapeHtml(t('selectPlan'))}
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* ------------------------------------------------------------------------
     FAQ ACCORDION
     ------------------------------------------------------------------------ */
  function renderFaq() {
    const list = $('#faq-list');
    if (!list) return;
    const faqs = t('faq');
    list.innerHTML = faqs
      .map((entry, idx) => `
        <div class="faq-item" data-faq-index="${idx}">
          <button type="button" class="faq-question" aria-expanded="false" aria-controls="faq-panel-${idx}" id="faq-btn-${idx}">
            <span>${escapeHtml(entry.q)}</span>
            <svg class="faq-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
          <div class="faq-answer-wrap" id="faq-panel-${idx}" role="region" aria-labelledby="faq-btn-${idx}">
            <div class="faq-answer">
              <p>${escapeHtml(entry.a)}</p>
            </div>
          </div>
        </div>
      `)
      .join('');
  }

  /* ------------------------------------------------------------------------
     DEVICE SHOWCASE INTERACTIVE DEMOS
     ------------------------------------------------------------------------ */
  function initShowcaseDemos() {
    const tvVideo = $('#showcase-tv-video');
    const tvToggle = $('#tv-play-toggle');
    if (tvVideo && tvToggle) {
      tvToggle.addEventListener('click', () => {
        if (tvVideo.paused) {
          tvVideo.play().catch(() => {});
          tvToggle.textContent = 'Pause Preview';
        } else {
          tvVideo.pause();
          tvToggle.textContent = 'Play Preview';
        }
      });
    }

    const dlBtn = $('#download-demo-btn');
    const dlCard = $('#download-card');
    const dlText = $('#download-status-text');
    const dlFill = $('#dl-bar-fill');
    const dlInd = $('#download-indicator');

    function runDownloadSim() {
      clearInterval(downloadTimer);
      downloadProgress = 8;
      dlCard.classList.remove('complete');
      dlText.textContent = t('mobileDownloading');
      dlFill.style.width = `${downloadProgress}%`;
      dlInd.innerHTML = '<span class="dl-spinner"></span>';

      downloadTimer = setInterval(() => {
        downloadProgress += Math.floor(Math.random() * 14) + 8;
        if (downloadProgress >= 100) {
          downloadProgress = 100;
          clearInterval(downloadTimer);
          dlCard.classList.add('complete');
          dlText.textContent = t('mobileDownloaded');
          dlInd.innerHTML = '✓';
          dlBtn.textContent = t('mobileResetBtn');
          showToast('The Midnight Viaduct saved for offline viewing!', 'success');
        }
        dlFill.style.width = `${downloadProgress}%`;
      }, 240);
    }

    if (dlBtn) dlBtn.addEventListener('click', runDownloadSim);

    const kidsBtn = $('#launch-kids-btn');
    if (kidsBtn) {
      kidsBtn.addEventListener('click', () => {
        state.activeProfileId = 'kids';
        if (!state.user) {
          state.user = { name: 'Guest', email: 'kids@netflixdemo.in', planId: 'standard' };
        }
        state.browseTab = 'home';
        saveState();
        switchView('browse');
        showToast('Previewing Kid-Safe Profile (U & UA 13+)', 'success');
      });
    }
  }

  /* ------------------------------------------------------------------------
     EMAIL VALIDATION HELPERS
     ------------------------------------------------------------------------ */
  function attachEmailForm(formId, inputId, errorId) {
    const form = $(formId);
    const input = $(inputId);
    const errorEl = $(errorId);
    if (!form || !input || !errorEl) return;
    const field = input.closest('.floating-field');

    function validate(showEmpty = true) {
      const val = input.value.trim();
      if (!val) {
        field.classList.remove('valid');
        field.classList.toggle('invalid', showEmpty);
        errorEl.textContent = showEmpty ? t('emailErrorEmpty') : '';
        return false;
      }
      if (!EMAIL_REGEX.test(val)) {
        field.classList.remove('valid');
        field.classList.add('invalid');
        errorEl.textContent = t('emailErrorInvalid');
        return false;
      }
      field.classList.remove('invalid');
      field.classList.add('valid');
      errorEl.textContent = '';
      return true;
    }

    input.addEventListener('input', () => {
      if (input.value.trim().length > 0) validate(false);
      else {
        field.classList.remove('valid', 'invalid');
        errorEl.textContent = '';
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate(true)) {
        input.focus();
        return;
      }
      openAuthModal('signup', input.value.trim());
    });
  }

  /* ------------------------------------------------------------------------
     PROFILES VIEW
     ------------------------------------------------------------------------ */
  function renderProfiles() {
    const grid = $('#profiles-grid');
    if (!grid) return;
    const tiles = state.profiles
      .map((profile) => `
        <button type="button" class="profile-tile" data-profile-id="${escapeHtml(profile.id)}">
          <div class="profile-avatar" style="background: ${profile.avatarBg}">${escapeHtml(profile.emoji || profile.name.charAt(0).toUpperCase())}</div>
          <span>${escapeHtml(profile.name)}${profile.kids ? ' ★' : ''}</span>
        </button>
      `)
      .join('');

    const addTile = state.profiles.length < 6
      ? `
        <button type="button" class="profile-tile add-new" id="open-add-profile-btn">
          <div class="profile-avatar">+</div>
          <span>Add Profile</span>
        </button>
      `
      : '';

    grid.innerHTML = tiles + addTile;
  }

  /* ------------------------------------------------------------------------
     FULL BROWSE APP VIEW
     ------------------------------------------------------------------------ */
  function renderBillboard(titleId) {
    const catalog = getProfileCatalog();
    const item = catalog.find((c) => c.id === titleId) || catalog[0];
    if (!item) return;
    currentBillboardId = item.id;

    $('#billboard-img').src = item.poster;
    $('#billboard-img').alt = `${item.title} artwork`;
    $('#billboard-img-blur').src = item.poster;
    $('#billboard-type-label').textContent = item.type === 'series' ? 'SERIES' : 'FILM';
    $('#billboard-title').textContent = item.title;
    $('#billboard-tagline').textContent = `${item.match}% Match • ${item.tagline}`;
    $('#billboard-desc').textContent = item.synopsis;
    $('#billboard-maturity').textContent = item.rating;
    $('#billboard-tags').innerHTML = [item.year, item.duration, ...item.genres.slice(0, 2)]
      .map((tag) => `<span>${escapeHtml(tag)}</span>`)
      .join('');

    updateBillboardListBtn();
  }

  function updateBillboardListBtn() {
    const btn = $('#billboard-list-btn');
    if (!btn) return;
    const saved = state.myList.includes(currentBillboardId);
    btn.classList.toggle('active', saved);
    btn.setAttribute('aria-label', saved ? 'Remove from My List' : 'Add to My List');
    btn.innerHTML = saved
      ? '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"></polyline></svg>'
      : '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';
  }

  function startBillboardCycle() {
    stopBillboardCycle();
    billboardTimer = setInterval(() => {
      if (state.view !== 'browse' || state.searchQuery) return;
      const catalog = getProfileCatalog();
      if (catalog.length < 2) return;
      const idx = catalog.findIndex((i) => i.id === currentBillboardId);
      const next = catalog[(idx + 1) % Math.min(4, catalog.length)];
      renderBillboard(next.id);
    }, 8500);
  }

  function stopBillboardCycle() {
    if (billboardTimer) {
      clearInterval(billboardTimer);
      billboardTimer = null;
    }
  }

  function createCatalogCardHtml(item, showProgress = false) {
    const pct = state.progress[item.id] || 0;
    return `
      <article class="catalog-card" data-id="${escapeHtml(item.id)}" tabindex="0" role="button" aria-label="${escapeHtml(item.title)}">
        <div class="catalog-card-poster">
          ${item.isNew ? '<span class="poster-top-badge">NEW</span>' : ''}
          <img src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)}" loading="lazy" />
        </div>
        <div class="catalog-card-body">
          <strong>${escapeHtml(item.title)}</strong>
          <div class="catalog-card-sub">
            <span class="poster-card-match">${item.match}%</span>
            <span>${item.year} • ${escapeHtml(item.rating)}</span>
          </div>
          ${showProgress && pct > 0 ? `<div class="catalog-progress-bar" title="${pct}% watched"><span style="width:${pct}%"></span></div>` : ''}
        </div>
      </article>
    `;
  }

  function renderBrowseCatalog() {
    const container = $('#browse-catalog');
    const billboard = $('#billboard');
    if (!container || !billboard) return;

    const catalog = getProfileCatalog();
    const q = state.searchQuery.trim().toLowerCase();

    if (q) {
      billboard.hidden = true;
      $('#browse-view').classList.add('no-billboard');
      const results = catalog.filter((item) => (
        item.title.toLowerCase().includes(q) ||
        item.synopsis.toLowerCase().includes(q) ||
        item.director.toLowerCase().includes(q) ||
        item.genres.some((g) => g.toLowerCase().includes(q)) ||
        item.cast.some((c) => c.toLowerCase().includes(q)) ||
        String(item.year).includes(q)
      ));

      container.innerHTML = results.length
        ? `<div class="browse-grid">${results.map((i) => createCatalogCardHtml(i, true)).join('')}</div>`
        : `
          <div class="browse-grid" style="grid-template-columns:1fr">
            <div class="empty-state">
              <h3>No matches for “${escapeHtml(state.searchQuery)}”</h3>
              <p>Try searching by title, genre (Sci-Fi, Thriller, Kids), actor, or year.</p>
              <button type="button" class="btn btn-red" id="reset-search-btn">Clear Search</button>
            </div>
          </div>
        `;
      const resetBtn = $('#reset-search-btn');
      if (resetBtn) resetBtn.addEventListener('click', clearSearch);
      return;
    }

    if (state.browseTab === 'mylist') {
      billboard.hidden = true;
      $('#browse-view').classList.add('no-billboard');
      const listItems = catalog.filter((item) => state.myList.includes(item.id));
      container.innerHTML = listItems.length
        ? `<div class="browse-grid">${listItems.map((i) => createCatalogCardHtml(i, true)).join('')}</div>`
        : `
          <div class="browse-grid" style="grid-template-columns:1fr">
            <div class="empty-state">
              <h3>Your list is empty</h3>
              <p>Save movies and TV shows you want to watch later using the + button.</p>
              <button type="button" class="btn btn-red" id="explore-home-btn">Browse Catalog</button>
            </div>
          </div>
        `;
      const expBtn = $('#explore-home-btn');
      if (expBtn) {
        expBtn.addEventListener('click', () => {
          state.browseTab = 'home';
          updateNavUI();
          renderBrowseCatalog();
        });
      }
      return;
    }

    if (state.browseTab === 'movie' || state.browseTab === 'series' || state.browseTab === 'new') {
      billboard.hidden = false;
      $('#browse-view').classList.remove('no-billboard');
      const subset = state.browseTab === 'new'
        ? catalog.filter((i) => i.isNew || i.year >= 2026)
        : catalog.filter((i) => i.type === state.browseTab);
      if (subset.length) renderBillboard(subset[0].id);
      container.innerHTML = `
        <div class="catalog-row">
          <h2>${state.browseTab === 'movie' ? 'Movies' : state.browseTab === 'series' ? 'TV Shows' : 'New & Popular'}</h2>
          <div class="row-track">${subset.map((i) => createCatalogCardHtml(i, true)).join('')}</div>
        </div>
      `;
      return;
    }

    // Home curated rows
    billboard.hidden = false;
    $('#browse-view').classList.remove('no-billboard');
    const continueWatching = catalog.filter((i) => (state.progress[i.id] || 0) > 0);
    const myListItems = catalog.filter((i) => state.myList.includes(i.id));
    const thrillers = catalog.filter((i) => i.genres.some((g) => ['Thriller', 'Action', 'Spy', 'Crime'].includes(g)));
    const scifiDrama = catalog.filter((i) => i.genres.some((g) => ['Sci-Fi', 'Mystery', 'Fantasy', 'Drama'].includes(g)));
    const familyDocs = catalog.filter((i) => i.genres.some((g) => ['Kids', 'Family', 'Documentary', 'Nature'].includes(g)));

    const rows = [
      { title: 'Continue Watching', items: continueWatching, progress: true },
      { title: 'Top 10 in India Today', items: catalog, progress: false },
      { title: 'My List', items: myListItems, progress: true },
      { title: 'Action, Crime & Thrillers', items: thrillers, progress: false },
      { title: 'Sci-Fi, Mystery & Drama', items: scifiDrama, progress: false },
      { title: 'Family, Kids & Documentaries', items: familyDocs, progress: false }
    ].filter((row) => row.items.length > 0);

    container.innerHTML = rows
      .map((row) => `
        <div class="catalog-row">
          <h2>${escapeHtml(row.title)}</h2>
          <div class="row-track">${row.items.map((item) => createCatalogCardHtml(item, row.progress)).join('')}</div>
        </div>
      `)
      .join('');
  }

  function clearSearch() {
    state.searchQuery = '';
    const input = $('#search-input');
    if (input) input.value = '';
    $('#search-clear-btn').hidden = true;
    $('#header-search').classList.remove('open');
    renderBrowseCatalog();
  }

  /* ------------------------------------------------------------------------
     MY LIST & LIKES
     ------------------------------------------------------------------------ */
  function toggleMyList(id) {
    const item = getItemById(id);
    if (!item) return;
    const exists = state.myList.includes(id);
    if (exists) {
      state.myList = state.myList.filter((x) => x !== id);
      showToast(`Removed “${item.title}” from My List`);
    } else {
      state.myList.unshift(id);
      showToast(`Added “${item.title}” to My List`, 'success');
    }
    saveState();
    updateNavUI();
    renderTrendingCarousel();
    updateBillboardListBtn();
    if (activeDetailId === id) updateDetailButtons(item);
    if (state.view === 'browse') renderBrowseCatalog();
  }

  function toggleLike(id) {
    const item = getItemById(id);
    if (!item) return;
    const exists = state.liked.includes(id);
    if (exists) {
      state.liked = state.liked.filter((x) => x !== id);
      showToast(`Removed like from “${item.title}”`);
    } else {
      state.liked.push(id);
      showToast(`Liked “${item.title}”!`, 'success');
    }
    saveState();
    if (activeDetailId === id) updateDetailButtons(item);
  }

  /* ------------------------------------------------------------------------
     MODAL UTILITIES
     ------------------------------------------------------------------------ */
  function openModal(id) {
    const modal = $(`#${id}`);
    if (!modal) return;
    lastFocusedEl = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    const firstBtn = modal.querySelector('button, input, select');
    if (firstBtn) setTimeout(() => firstBtn.focus(), 40);
  }

  function closeModal(id) {
    const modal = $(`#${id}`);
    if (!modal) return;
    modal.hidden = true;
    const anyOpen = $$('.modal-backdrop').some((m) => !m.hidden) || !$('#player-overlay').hidden;
    if (!anyOpen) document.body.classList.remove('modal-open');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  /* ------------------------------------------------------------------------
     TITLE DETAIL MODAL
     ------------------------------------------------------------------------ */
  function updateDetailButtons(item) {
    const listBtn = $('#detail-list-btn');
    const likeBtn = $('#detail-like-btn');
    const saved = state.myList.includes(item.id);
    const liked = state.liked.includes(item.id);

    listBtn.classList.toggle('active', saved);
    listBtn.setAttribute('aria-label', saved ? 'Remove from My List' : 'Add to My List');
    listBtn.innerHTML = saved
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"></polyline></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';

    likeBtn.classList.toggle('active', liked);
    likeBtn.setAttribute('aria-label', liked ? 'Unlike title' : 'Like title');
  }

  function openDetailModal(id) {
    const item = getItemById(id);
    if (!item) return;
    activeDetailId = id;

    $('#detail-banner-img').src = item.poster;
    $('#detail-banner-img').alt = `${item.title} banner`;
    $('#detail-banner-blur').src = item.poster;
    $('#detail-type-label').textContent = item.type === 'series' ? 'SERIES' : 'MOVIE';
    $('#detail-title').textContent = item.title;
    $('#detail-tagline').textContent = item.tagline;
    $('#detail-match').textContent = `${item.match}% Match`;
    $('#detail-year').textContent = String(item.year);
    $('#detail-rating').textContent = item.rating;
    $('#detail-duration').textContent = item.duration;
    $('#detail-synopsis').textContent = item.synopsis;
    $('#detail-cast').textContent = item.cast.join(', ');
    $('#detail-genres').textContent = item.genres.join(', ');
    $('#detail-director').textContent = item.director;
    $('#detail-language').textContent = item.language;

    updateDetailButtons(item);

    const epWrap = $('#detail-episodes');
    const epList = $('#episodes-list');
    if (item.seasons && item.seasons.length > 0) {
      epWrap.hidden = false;
      epList.innerHTML = item.seasons
        .map((ep) => `
          <div class="episode-row" data-play-ep="${ep.ep}" role="button" tabindex="0">
            <span class="ep-num">${ep.ep}</span>
            <div class="ep-meta">
              <strong>${escapeHtml(ep.title)}</strong>
              <p>${escapeHtml(ep.desc)}</p>
            </div>
            <span class="ep-dur">${escapeHtml(ep.duration)}</span>
          </div>
        `)
        .join('');
    } else {
      epWrap.hidden = true;
      epList.innerHTML = '';
    }

    const related = DATA.catalog
      .filter((c) => c.id !== item.id && c.genres.some((g) => item.genres.includes(g)))
      .slice(0, 3);
    const fallbackRelated = related.length >= 3
      ? related
      : DATA.catalog.filter((c) => c.id !== item.id).slice(0, 3);

    $('#related-grid').innerHTML = fallbackRelated
      .map((rel) => `
        <article class="related-card" data-related-id="${escapeHtml(rel.id)}" tabindex="0" role="button">
          <img src="${escapeHtml(rel.poster)}" alt="${escapeHtml(rel.title)}" loading="lazy" />
          <div>
            <strong>${escapeHtml(rel.title)}</strong>
            <span>${rel.match}% Match</span>
          </div>
        </article>
      `)
      .join('');

    openModal('detail-modal');
  }

  /* ------------------------------------------------------------------------
     AUTH MODAL (SIGN IN & MULTI-STEP SIGN UP)
     ------------------------------------------------------------------------ */
  function openAuthModal(mode = 'signin', prefillEmail = '', prefillPlan = null) {
    if (prefillPlan) state.selectedSignupPlan = prefillPlan;
    const isSignup = mode === 'signup';
    $('#auth-signin-pane').hidden = isSignup;
    $('#auth-signup-pane').hidden = !isSignup;
    $('#signin-error').textContent = '';
    $('#signup-error').textContent = '';

    if (isSignup) {
      $('#signup-step-1').hidden = false;
      $('#signup-step-2').hidden = true;
      $('#signup-step-label').textContent = 'STEP 1 OF 2';
      if (prefillEmail) $('#signup-email').value = prefillEmail;
      renderSignupPlans();
    } else if (prefillEmail) {
      $('#signin-email').value = prefillEmail;
    }

    openModal('auth-modal');
  }

  function renderSignupPlans() {
    const list = $('#signup-plan-list');
    if (!list) return;
    list.innerHTML = DATA.plans
      .map((plan) => `
        <div class="signup-plan-option ${state.selectedSignupPlan === plan.id ? 'selected' : ''}" data-plan-choice="${escapeHtml(plan.id)}" role="button" tabindex="0">
          <div>
            <strong>${escapeHtml(plan.name)} (${escapeHtml(plan.subtitle)})</strong>
            <span>${escapeHtml(plan.streams)} • ${escapeHtml(plan.audio)}</span>
          </div>
          <strong>₹${plan.monthlyPrice}/mo</strong>
        </div>
      `)
      .join('');
  }

  /* ------------------------------------------------------------------------
     FULLSCREEN VIDEO PLAYER OVERLAY
     ------------------------------------------------------------------------ */
  const PLAY_SVG = '<polygon points="6,4 20,12 6,20"></polygon>';
  const PAUSE_SVG = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
  const VOL_ON_SVG = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>';
  const VOL_OFF_SVG = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>';

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function openPlayer(id, episodeLabel = '') {
    const item = getItemById(id);
    if (!item) return;
    activePlayerId = id;
    closeModal('detail-modal');

    const overlay = $('#player-overlay');
    const video = $('#player-video');
    $('#player-title').textContent = item.title;
    $('#player-subtitle').textContent = episodeLabel || `${item.type === 'series' ? 'Series Preview' : 'Official Preview'} • 4K HDR`;
    $('#player-rating').textContent = item.rating;
    $('#player-poster-backdrop').style.backgroundImage = `url('${item.poster}')`;

    overlay.hidden = false;
    document.body.classList.add('modal-open');

    video.currentTime = 0;
    video.volume = parseFloat($('#player-volume').value || '0.8');
    video.playbackRate = parseFloat($('#player-speed').value || '1');
    video.play().catch(() => {});
    syncPlayerIcons();
  }

  function closePlayer() {
    const overlay = $('#player-overlay');
    const video = $('#player-video');
    if (overlay.hidden) return;
    video.pause();
    overlay.hidden = true;
    document.body.classList.remove('modal-open');

    if (activePlayerId && video.duration > 0) {
      const pct = Math.min(98, Math.max(12, Math.round((video.currentTime / video.duration) * 100)));
      state.progress[activePlayerId] = pct;
      saveState();
      if (state.view === 'browse') renderBrowseCatalog();
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    activePlayerId = null;
  }

  function syncPlayerIcons() {
    const video = $('#player-video');
    $('#player-play-icon').innerHTML = video.paused ? PLAY_SVG : PAUSE_SVG;
    $('#player-center-play').hidden = !video.paused;
    $('#player-vol-icon').innerHTML = video.muted || video.volume === 0 ? VOL_OFF_SVG : VOL_ON_SVG;
  }

  function closeProfileDropdown() {
    $('#profile-dropdown').hidden = true;
    $('#profile-trigger').setAttribute('aria-expanded', 'false');
  }

  /* ------------------------------------------------------------------------
     SCROLL REVEAL OBSERVER
     ------------------------------------------------------------------------ */
  function initScrollReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    items.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------------
     EVENT BINDINGS
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Sticky header glass transition
    window.addEventListener('scroll', () => {
      $('#site-header').classList.toggle('scrolled', window.scrollY > 30);
    }, { passive: true });

    // Brand logo -> Landing or Browse Home
    $('#brand-logo').addEventListener('click', (e) => {
      e.preventDefault();
      if (state.view === 'browse') {
        clearSearch();
        state.browseTab = 'home';
        updateNavUI();
        renderBrowseCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        switchView('landing');
      }
    });

    // Language switchers
    ['#header-lang-select', '#footer-lang-select'].forEach((sel) => {
      $(sel).addEventListener('change', (e) => applyLanguage(e.target.value, true));
    });

    // Toggle Landing <-> Browse App
    $('#toggle-browse-btn').addEventListener('click', () => {
      if (state.view === 'browse') {
        switchView('landing');
      } else if (state.user) {
        switchView('browse');
      } else {
        switchView('profiles');
      }
    });

    $('#hero-explore-btn').addEventListener('click', () => switchView('profiles'));
    $('#profiles-back-btn').addEventListener('click', () => switchView('landing'));

    // Sign In button
    $('#header-signin-btn').addEventListener('click', () => openAuthModal('signin'));

    // Browse Tabs (desktop + mobile)
    ['#browse-nav', '#mobile-browse-tabs'].forEach((sel) => {
      $(sel).addEventListener('click', (e) => {
        const tab = e.target.closest('.browse-tab');
        if (!tab) return;
        state.browseTab = tab.dataset.browseTab;
        clearSearch();
        updateNavUI();
        renderBrowseCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Live Search
    const searchToggle = $('#search-toggle-btn');
    const searchWrap = $('#header-search');
    const searchInput = $('#search-input');
    const searchClear = $('#search-clear-btn');

    searchToggle.addEventListener('click', () => {
      const open = searchWrap.classList.toggle('open');
      searchToggle.setAttribute('aria-expanded', String(open));
      if (open) searchInput.focus();
    });

    searchInput.addEventListener('input', () => {
      searchClear.hidden = searchInput.value.length === 0;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        state.searchQuery = searchInput.value;
        renderBrowseCatalog();
      }, 120);
    });

    searchClear.addEventListener('click', clearSearch);

    // Profile dropdown menu
    $('#profile-trigger').addEventListener('click', (e) => {
      e.stopPropagation();
      const dd = $('#profile-dropdown');
      const willOpen = dd.hidden;
      dd.hidden = !willOpen;
      $('#profile-trigger').setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#profile-menu-wrap')) closeProfileDropdown();
    });

    $('#menu-switch-profile').addEventListener('click', () => switchView('profiles'));
    $('#menu-my-list').addEventListener('click', () => {
      state.browseTab = 'mylist';
      switchView('browse');
    });
    $('#menu-landing').addEventListener('click', () => switchView('landing'));
    $('#menu-signout').addEventListener('click', () => {
      state.user = null;
      saveState();
      closeProfileDropdown();
      switchView('landing');
      showToast('Signed out successfully');
    });

    // Email Forms
    attachEmailForm('#hero-email-form', '#hero-email-input', '#hero-email-error');
    attachEmailForm('#footer-email-form', '#footer-email-input', '#footer-email-error');

    // Trending Filter Chips
    $('#trending-filters').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      state.trendingFilter = chip.dataset.filter;
      $$('#trending-filters .chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderTrendingCarousel();
    });

    // Carousel Arrows & Scroll Sync
    const track = $('#trending-track');
    $('#trending-prev').addEventListener('click', () => {
      track.scrollBy({ left: -Math.max(260, track.clientWidth * 0.72), behavior: 'smooth' });
    });
    $('#trending-next').addEventListener('click', () => {
      track.scrollBy({ left: Math.max(260, track.clientWidth * 0.72), behavior: 'smooth' });
    });
    track.addEventListener('scroll', updateCarouselArrows, { passive: true });
    window.addEventListener('resize', updateCarouselArrows, { passive: true });

    // Trending Card Clicks & Quick Actions
    track.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        e.stopPropagation();
        const id = actionBtn.dataset.id;
        if (actionBtn.dataset.action === 'play') openPlayer(id);
        if (actionBtn.dataset.action === 'toggle-list') toggleMyList(id);
        return;
      }
      const card = e.target.closest('.trending-card');
      if (card) openDetailModal(card.dataset.id);
    });
    track.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('trending-card')) {
        e.preventDefault();
        openDetailModal(e.target.dataset.id);
      }
    });

    // Billing Toggle & Plan Selection
    $('.billing-toggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.billing-btn');
      if (!btn) return;
      state.billing = btn.dataset.billing;
      renderPlans();
      saveState();
    });

    $('#plans-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-plan]');
      if (!btn) return;
      openAuthModal('signup', '', btn.dataset.selectPlan);
    });

    // FAQ Accordion
    $('#faq-list').addEventListener('click', (e) => {
      const btn = e.target.closest('.faq-question');
      if (!btn) return;
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');

      $$('.faq-item').forEach((other) => {
        other.classList.remove('open');
        const q = other.querySelector('.faq-question');
        if (q) q.setAttribute('aria-expanded', 'false');
      });

      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });

    // Profile Selection & Add Profile
    $('#profiles-grid').addEventListener('click', (e) => {
      if (e.target.closest('#open-add-profile-btn')) {
        $('#new-profile-name').value = '';
        $('#new-profile-kids').checked = false;
        openModal('add-profile-modal');
        return;
      }
      const tile = e.target.closest('.profile-tile[data-profile-id]');
      if (!tile) return;
      state.activeProfileId = tile.dataset.profileId;
      if (!state.user) {
        const p = getActiveProfile();
        state.user = { name: p.name, email: 'demo@netflixindia.in', planId: 'standard' };
      }
      state.browseTab = 'home';
      saveState();
      switchView('browse');
      showToast(`Watching as ${getActiveProfile().name}`, 'success');
    });

    $('#add-profile-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#new-profile-name').value.trim();
      if (!name) return;
      const kids = $('#new-profile-kids').checked;
      const palettes = [
        'linear-gradient(135deg, #06b6d4, #0e7490)',
        'linear-gradient(135deg, #8b5cf6, #6d28d9)',
        'linear-gradient(135deg, #f97316, #c2410c)'
      ];
      const newProfile = {
        id: `profile-${Date.now()}`,
        name,
        kids,
        emoji: name.charAt(0).toUpperCase(),
        avatarBg: palettes[state.profiles.length % palettes.length]
      };
      state.profiles.push(newProfile);
      saveState();
      closeModal('add-profile-modal');
      renderProfiles();
      showToast(`Created profile “${name}”`, 'success');
    });

    // Billboard & Browse Catalog Clicks
    $('#billboard-play-btn').addEventListener('click', () => openPlayer(currentBillboardId));
    $('#billboard-info-btn').addEventListener('click', () => openDetailModal(currentBillboardId));
    $('#billboard-list-btn').addEventListener('click', () => toggleMyList(currentBillboardId));

    $('#browse-catalog').addEventListener('click', (e) => {
      const card = e.target.closest('.catalog-card');
      if (card) openDetailModal(card.dataset.id);
    });
    $('#browse-catalog').addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('catalog-card')) {
        e.preventDefault();
        openDetailModal(e.target.dataset.id);
      }
    });

    // Detail Modal Actions
    $('#detail-play-btn').addEventListener('click', () => activeDetailId && openPlayer(activeDetailId));
    $('#detail-list-btn').addEventListener('click', () => activeDetailId && toggleMyList(activeDetailId));
    $('#detail-like-btn').addEventListener('click', () => activeDetailId && toggleLike(activeDetailId));

    $('#episodes-list').addEventListener('click', (e) => {
      const row = e.target.closest('.episode-row');
      if (row && activeDetailId) {
        const epNum = row.dataset.playEp;
        const epTitle = row.querySelector('strong').textContent;
        openPlayer(activeDetailId, `Episode ${epNum}: ${epTitle}`);
      }
    });

    $('#related-grid').addEventListener('click', (e) => {
      const card = e.target.closest('.related-card');
      if (card) openDetailModal(card.dataset.relatedId);
    });

    // Auth Modal Events
    $('#switch-to-signup-btn').addEventListener('click', () => openAuthModal('signup', $('#signin-email').value.trim()));
    $('#switch-to-signin-btn').addEventListener('click', () => openAuthModal('signin', $('#signup-email').value.trim()));

    $('#signin-pw-toggle').addEventListener('click', () => {
      const input = $('#signin-password');
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      $('#signin-pw-toggle').textContent = showing ? 'Show' : 'Hide';
    });

    $('#fill-demo-btn').addEventListener('click', () => {
      $('#signin-email').value = 'dipak@netflixdemo.in';
      $('#signin-password').value = 'NetflixDemo@2026';
      $('#signin-error').textContent = '';
    });

    $('#signin-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = $('#signin-email').value.trim();
      const pw = $('#signin-password').value;
      if (!EMAIL_REGEX.test(email)) {
        $('#signin-error').textContent = t('emailErrorInvalid');
        return;
      }
      if (pw.length < 4) {
        $('#signin-error').textContent = 'Password must be at least 4 characters.';
        return;
      }
      const nameGuess = email.split('@')[0].replace(/[._-]/g, ' ');
      const displayName = nameGuess.charAt(0).toUpperCase() + nameGuess.slice(1);
      state.user = { name: displayName, email, planId: state.user?.planId || 'standard' };
      saveState();
      closeModal('auth-modal');
      switchView('profiles');
      showToast(`Welcome back, ${displayName}!`, 'success');
    });

    $('#signup-next-btn').addEventListener('click', () => {
      const name = $('#signup-name').value.trim();
      const email = $('#signup-email').value.trim();
      const pw = $('#signup-password').value;
      if (name.length < 2) {
        $('#signup-error').textContent = 'Please enter your name.';
        return;
      }
      if (!EMAIL_REGEX.test(email)) {
        $('#signup-error').textContent = t('emailErrorInvalid');
        return;
      }
      if (pw.length < 6) {
        $('#signup-error').textContent = 'Password must be at least 6 characters.';
        return;
      }
      $('#signup-error').textContent = '';
      $('#signup-step-1').hidden = true;
      $('#signup-step-2').hidden = false;
      $('#signup-step-label').textContent = 'STEP 2 OF 2';
    });

    $('#signup-back-btn').addEventListener('click', () => {
      $('#signup-step-2').hidden = true;
      $('#signup-step-1').hidden = false;
      $('#signup-step-label').textContent = 'STEP 1 OF 2';
    });

    $('#signup-plan-list').addEventListener('click', (e) => {
      const opt = e.target.closest('.signup-plan-option');
      if (!opt) return;
      state.selectedSignupPlan = opt.dataset.planChoice;
      renderSignupPlans();
    });

    $('#signup-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#signup-name').value.trim() || 'Member';
      const email = $('#signup-email').value.trim();
      state.user = { name, email, planId: state.selectedSignupPlan };
      saveState();
      closeModal('auth-modal');
      switchView('profiles');
      showToast(`Demo ${getPlanById(state.selectedSignupPlan).name} plan activated!`, 'success');
    });

    // Footer Modal & Action Links
    $('#site-footer').addEventListener('click', (e) => {
      const actionLink = e.target.closest('[data-footer-action]');
      if (actionLink) {
        e.preventDefault();
        if (actionLink.dataset.footerAction === 'signin') openAuthModal('signin');
        if (actionLink.dataset.footerAction === 'browse') switchView('profiles');
        return;
      }
      const modalLink = e.target.closest('[data-footer-modal]');
      if (modalLink) {
        const href = modalLink.getAttribute('href');
        if (href && href.startsWith('#') && href.length > 1 && state.view === 'landing') {
          return; // allow anchor jump to #faq, #plans, #trending
        }
        e.preventDefault();
        const key = modalLink.dataset.footerModal;
        $('#info-modal-title').textContent = key;
        $('#info-modal-body').textContent = INFO_MODAL_COPY[key] || 'Simulated Netflix India portfolio feature.';
        openModal('info-modal');
      }
    });

    // Close modals via close button or backdrop click
    $$('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    $$('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });

    // Player Controls
    const video = $('#player-video');
    const togglePlay = () => {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
      syncPlayerIcons();
    };
    $('#player-close-btn').addEventListener('click', closePlayer);
    $('#player-play-btn').addEventListener('click', togglePlay);
    $('#player-center-play').addEventListener('click', togglePlay);
    video.addEventListener('click', togglePlay);
    video.addEventListener('play', syncPlayerIcons);
    video.addEventListener('pause', syncPlayerIcons);
    video.addEventListener('timeupdate', () => {
      if (!video.duration) return;
      $('#player-seek').value = String((video.currentTime / video.duration) * 100);
      $('#player-time').textContent = `${formatTime(video.currentTime)} / ${formatTime(video.duration)}`;
    });
    $('#player-seek').addEventListener('input', (e) => {
      if (video.duration) {
        video.currentTime = (parseFloat(e.target.value) / 100) * video.duration;
      }
    });
    $('#player-rewind-btn').addEventListener('click', () => {
      video.currentTime = Math.max(0, video.currentTime - 10);
    });
    $('#player-forward-btn').addEventListener('click', () => {
      video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
    });
    $('#player-mute-btn').addEventListener('click', () => {
      video.muted = !video.muted;
      syncPlayerIcons();
    });
    $('#player-volume').addEventListener('input', (e) => {
      video.volume = parseFloat(e.target.value);
      video.muted = video.volume === 0;
      syncPlayerIcons();
    });
    $('#player-speed').addEventListener('change', (e) => {
      video.playbackRate = parseFloat(e.target.value);
    });
    $('#player-fullscreen-btn').addEventListener('click', () => {
      const overlay = $('#player-overlay');
      if (!document.fullscreenElement) overlay.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('#player-overlay').hidden) {
          closePlayer();
          return;
        }
        const openModals = $$('.modal-backdrop').filter((m) => !m.hidden);
        if (openModals.length) {
          closeModal(openModals[openModals.length - 1].id);
          return;
        }
        closeProfileDropdown();
      }
      if (!$('#player-overlay').hidden) {
        if (e.key === ' ') {
          e.preventDefault();
          togglePlay();
        } else if (e.key.toLowerCase() === 'm') {
          video.muted = !video.muted;
          syncPlayerIcons();
        } else if (e.key === 'ArrowLeft') {
          video.currentTime = Math.max(0, video.currentTime - 10);
        } else if (e.key === 'ArrowRight') {
          video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     INITIALIZE
     ------------------------------------------------------------------------ */
  function init() {
    applyLanguage(state.lang, false);
    renderTrendingCarousel();
    initShowcaseDemos();
    initScrollReveal();
    bindEvents();
    switchView('landing');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
