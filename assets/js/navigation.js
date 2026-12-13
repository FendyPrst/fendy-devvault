/* ==========================================================================
   DevVault — navigation, theme, sidebar, TOC scroll-spy, back-to-top
   ========================================================================== */
(function () {
  "use strict";

  var DV = (window.DevVault = window.DevVault || {});
  var $ = DV.$ || function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = DV.$$ || function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  var THEME_KEY = "devvault:theme";
  var MOBILE_QUERY = window.matchMedia("(max-width: 900px)");

  /* ------------------------------------------------------------------------
     Theme
     ------------------------------------------------------------------------ */
  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    if (persist) {
      try { window.localStorage.setItem(THEME_KEY, theme); } catch (err) { /* ignore */ }
    }

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f4f7fc" : "#060a12");

    $$("[data-theme-toggle]").forEach(function (button) {
      var next = theme === "light" ? "dark" : "light";
      button.setAttribute("aria-label", "Switch to " + next + " theme");
      button.setAttribute("title", "Switch to " + next + " theme");
      button.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    });
  }

  function initTheme() {
    applyTheme(currentTheme(), false);
    $$("[data-theme-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        var next = currentTheme() === "dark" ? "light" : "dark";
        applyTheme(next, true);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Sidebar
     ------------------------------------------------------------------------ */
  function initSidebar() {
    var toggle = $("[data-sidebar-toggle]");
    var backdrop = $("[data-sidebar-backdrop]");
    var sidebar = $("#sidebar");

    function setOpen(open) {
      document.body.classList.toggle("sidebar-open", open);
      if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (backdrop) backdrop.hidden = !open;
      if (sidebar) {
        var hidden = !open && MOBILE_QUERY.matches;
        sidebar.setAttribute("aria-hidden", hidden ? "true" : "false");
        sidebar.inert = hidden;
      }
    }

    if (toggle) {
      toggle.addEventListener("click", function () {
        setOpen(!document.body.classList.contains("sidebar-open"));
      });
    }

    if (backdrop) backdrop.addEventListener("click", function () { setOpen(false); });

    $$(".nav-link").forEach(function (link) {
      link.addEventListener("click", function () {
        if (MOBILE_QUERY.matches) setOpen(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && document.body.classList.contains("sidebar-open")) {
        setOpen(false);
        if (toggle) toggle.focus();
      }
    });

    var onChange = function () {
      if (!MOBILE_QUERY.matches) {
        setOpen(false);
        if (sidebar) {
          sidebar.setAttribute("aria-hidden", "false");
          sidebar.inert = false;
        }
      } else if (sidebar) {
        var open = document.body.classList.contains("sidebar-open");
        sidebar.setAttribute("aria-hidden", open ? "false" : "true");
        sidebar.inert = !open;
      }
    };

    if (MOBILE_QUERY.addEventListener) MOBILE_QUERY.addEventListener("change", onChange);
    else if (MOBILE_QUERY.addListener) MOBILE_QUERY.addListener(onChange);

    onChange();
  }

  /* ------------------------------------------------------------------------
     Active navigation
     ------------------------------------------------------------------------ */
  function setActiveNav(id) {
    $$(".nav-link[data-nav-id]").forEach(function (link) {
      var active = link.getAttribute("data-nav-id") === id;
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function initActiveNav() {
    var page = document.body.getAttribute("data-page");
    if (page === "category") setActiveNav(document.body.getAttribute("data-category"));
    else if (page === "home") setActiveNav("home");
    else if (page === "bookmarks") setActiveNav("bookmarks");
    else if (page === "about") setActiveNav("about");
  }

  /* ------------------------------------------------------------------------
     Header shadow
     ------------------------------------------------------------------------ */
  function initHeader() {
    var header = $(".site-header");
    if (!header) return;
    var update = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Back to top
     ------------------------------------------------------------------------ */
  function initBackToTop() {
    var button = $("[data-to-top]");
    if (!button) return;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    var update = function () {
      button.classList.toggle("is-visible", window.scrollY > 500);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });

    button.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
      var skip = document.querySelector(".skip-link");
      if (skip) skip.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------------------
     Table of contents scroll-spy
     ------------------------------------------------------------------------ */
  var tocCleanup = null;

  function initTOC(container) {
    if (tocCleanup) {
      tocCleanup();
      tocCleanup = null;
    }
    if (!container) return;

    var links = $$('a[href^="#"]', container);
    var headings = links.map(function (link) {
      var id = link.getAttribute("href").slice(1);
      try { id = decodeURIComponent(id); } catch (err) { /* ignore */ }
      var heading = document.getElementById(id);
      return heading ? { link: link, heading: heading } : null;
    }).filter(Boolean);

    if (!headings.length) return;

    var ticking = false;

    function update() {
      ticking = false;
      var offset = 96;
      var active = headings[0];

      for (var i = 0; i < headings.length; i++) {
        if (headings[i].heading.getBoundingClientRect().top <= offset) active = headings[i];
        else break;
      }

      headings.forEach(function (item) {
        var isActive = item === active;
        item.link.classList.toggle("is-active", isActive);
        if (isActive) item.link.setAttribute("aria-current", "true");
        else item.link.removeAttribute("aria-current");
      });
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    tocCleanup = function () {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function init() {
    initTheme();
    initSidebar();
    initActiveNav();
    initHeader();
    initBackToTop();
  }

  DV.setActiveNav = setActiveNav;
  DV.initTOC = initTOC;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
