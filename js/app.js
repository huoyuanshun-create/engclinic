/**
 * 知错 EngClinic — 应用主控制器（Hash 路由、三语刷新、导览条同步、Toast）
 */
(function (global) {
  'use strict';

  const EngClinic = (global.EngClinic = global.EngClinic || {});

  const VALID_ROUTES = ['home', 'diagnosis', 'review', 'workflow'];
  let currentRoute = 'home';

  function parseRoute() {
    const hash = (global.location.hash || '').replace(/^#\/?/, '').toLowerCase();
    return VALID_ROUTES.indexOf(hash) >= 0 ? hash : 'home';
  }

  function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const item = document.createElement('div');
    item.className = 'toast';
    item.textContent = message;
    container.appendChild(item);
    setTimeout(function () {
      item.remove();
    }, 3200);
  }

  function updateNavBadge() {
    const mistakes = EngClinic.Storage.getMistakes();
    // 顶栏角标仅统计用户真实保存且今日到期的错题，不把预置演示记录算作未完成任务
    const dueCount = mistakes.filter(function (m) {
      return !m.isDemo && EngClinic.Storage.isDueTodayOrPast(m);
    }).length;
    document.querySelectorAll('[data-due-badge]').forEach(function (badge) {
      if (dueCount > 0) {
        badge.style.display = 'inline-flex';
        badge.textContent = String(dueCount);
      } else {
        badge.style.display = 'none';
      }
    });
  }

  function syncChromeTranslations() {
    const t = EngClinic.t;
    const lang = EngClinic.state.lang;
    document.documentElement.lang = lang === 'en' ? 'en' : (lang === 'zh-HK' ? 'zh-Hant-HK' : 'zh-CN');

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });

    document.querySelectorAll('[data-route]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-route') === currentRoute);
    });

    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-set-lang') === lang);
    });
  }

  function renderCurrentRoute() {
    currentRoute = parseRoute();
    syncChromeTranslations();
    updateNavBadge();

    const root = document.getElementById('appRoot');
    if (!root) return;

    if (currentRoute === 'home') {
      EngClinic.Views.renderHome(root);
    } else if (currentRoute === 'diagnosis') {
      EngClinic.Views.renderDiagnosis(root);
    } else if (currentRoute === 'review') {
      EngClinic.Views.renderReview(root);
    } else {
      EngClinic.Views.renderWorkflow(root);
    }
  }

  function navigate(route) {
    const target = VALID_ROUTES.indexOf(route) >= 0 ? route : 'home';
    const drawer = document.getElementById('mobileDrawer');
    const mobileBtn = document.getElementById('mobileMenuBtn');
    if (drawer) drawer.classList.remove('open');
    if (mobileBtn) mobileBtn.setAttribute('aria-expanded', 'false');

    if (global.location.hash !== '#' + target) {
      global.location.hash = '#' + target;
    } else {
      renderCurrentRoute();
    }
    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function init() {
    EngClinic.state.lang = EngClinic.Storage.getLang();

    document.querySelectorAll('[data-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigate(btn.getAttribute('data-route'));
      });
    });

    const brandBtn = document.getElementById('brandHomeBtn');
    if (brandBtn) {
      brandBtn.addEventListener('click', function (e) {
        e.preventDefault();
        navigate('home');
      });
    }

    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const nextLang = btn.getAttribute('data-set-lang');
        EngClinic.state.lang = nextLang;
        EngClinic.Storage.setLang(nextLang);
        renderCurrentRoute();
      });
    });

    const mobileBtn = document.getElementById('mobileMenuBtn');
    const drawer = document.getElementById('mobileDrawer');
    if (mobileBtn && drawer) {
      mobileBtn.addEventListener('click', function () {
        const isOpen = drawer.classList.toggle('open');
        mobileBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }

    global.addEventListener('hashchange', renderCurrentRoute);
    renderCurrentRoute();
  }

  EngClinic.navigate = navigate;
  EngClinic.showToast = showToast;
  EngClinic.updateNavBadge = updateNavBadge;

  document.addEventListener('DOMContentLoaded', init);
})(window);
