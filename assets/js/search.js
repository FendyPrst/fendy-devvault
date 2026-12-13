/* ==========================================================================
   DevVault — instant global search
   Builds a client-side index from the structured JSON content and presents
   a keyboard-friendly search dialog.
   ========================================================================== */
(function () {
  "use strict";

  var DV = (window.DevVault = window.DevVault || {});
  var esc = DV.escapeHtml;
  var $ = DV.$ || function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = DV.$$ || function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  var ICONS = DV.icons || {};
  var SEARCH_ICON = ICONS.search || "";
  var CLOSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  var INDEX_KEY = "devvault:search-index:v1";

  var indexPromise = null;
  var categoriesPromise = null;
  var overlay = null;
  var input = null;
  var resultsEl = null;
  var statusEl = null;
  var filtersEl = null;
  var dialog = null;
  var activeFilter = "all";
  var activeIndex = -1;
  var currentResults = [];
  var query = "";
  var lastFocused = null;
  var isOpen = false;

  /* ------------------------------------------------------------------------
     Index
     ------------------------------------------------------------------------ */
  function stripMarkdown(text) {
    return String(text || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/[#>*_~]/g, " ")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function blockText(block) {
    if (!block) return "";
    switch (block.type) {
      case "md":
        return stripMarkdown(block.value);
      case "code":
        return [block.title, block.code, block.caption].filter(Boolean).join(" ");
      case "note":
        return [block.title, stripMarkdown(block.value)].filter(Boolean).join(" ");
      case "table":
        return [block.caption].concat(block.headers || []).concat(
          (block.rows || []).reduce(function (all, row) { return all.concat(row); }, [])
        ).filter(Boolean).join(" ");
      default:
        return "";
    }
  }

  function buildIndex() {
    if (indexPromise) return indexPromise;

    indexPromise = DV.loadCategories().then(function (categories) {
      categoriesPromise = Promise.resolve(categories);
      var cacheKey = INDEX_KEY + ":" + (categories.contentVersion || "0");

      try {
        var cached = window.sessionStorage.getItem(cacheKey);
        if (cached) {
          var parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length) return parsed;
        }
      } catch (err) { /* ignore cache errors */ }

      return DV.loadAll().then(function (pairs) {
        var entries = [];
        pairs.forEach(function (pair) {
          pair.data.topics.forEach(function (topic) {
            var text = [
              topic.title,
              topic.summary,
              (topic.tags || []).join(" "),
              (topic.blocks || []).map(blockText).join(" ")
            ].join(" ").replace(/\s+/g, " ").trim().toLowerCase();

            entries.push({
              id: topic.id,
              title: topic.title,
              summary: topic.summary || "",
              tags: topic.tags || [],
              level: topic.level || "",
              categoryId: pair.category.id,
              categoryTitle: pair.category.title,
              categoryPage: pair.category.page,
              text: text.slice(0, 12000),
              url: DV.topicUrl(topic.id, pair.category.id)
            });
          });
        });
        entries.sort(function (a, b) { return a.title.localeCompare(b.title); });

        try {
          window.sessionStorage.setItem(cacheKey, JSON.stringify(entries));
        } catch (err) { /* storage may be full or disabled */ }

        return entries;
      });
    });

    return indexPromise;
  }

  function getCategories() {
    if (!categoriesPromise) categoriesPromise = DV.loadCategories();
    return categoriesPromise;
  }

  function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlight(text, terms) {
    var safe = esc(text || "");
    if (!terms.length) return safe;
    var ordered = terms.slice().sort(function (a, b) { return b.length - a.length; });
    try {
      var regex = new RegExp("(" + ordered.map(escapeRegExp).join("|") + ")", "gi");
      return safe.replace(regex, "<mark>$1</mark>");
    } catch (err) {
      return safe;
    }
  }

  function scoreEntry(entry, terms, phrase) {
    var title = entry.title.toLowerCase();
    var summary = entry.summary.toLowerCase();
    var tags = entry.tags.join(" ").toLowerCase();
    var haystack = entry.text;
    var score = 0;

    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      var inTitle = title.indexOf(term);
      var inSummary = summary.indexOf(term);
      var inTags = tags.indexOf(term);
      var inText = haystack.indexOf(term);

      if (inTitle === -1 && inSummary === -1 && inTags === -1 && inText === -1) return 0;

      if (inTitle === 0) score += 48;
      else if (inTitle !== -1) score += 26;
      if (inTags !== -1) score += 14;
      if (inSummary !== -1) score += 9;
      if (inText !== -1) score += 2;
    }

    if (phrase) {
      var phraseLower = phrase.toLowerCase();
      if (title === phraseLower) score += 70;
      else if (title.indexOf(phraseLower) !== -1) score += 30;
      else if (tags.indexOf(phraseLower) !== -1) score += 18;
    }

    // Small preference for shorter, more focused titles.
    score -= Math.min(entry.title.length / 40, 1);
    return score;
  }

  function searchEntries(entries, rawQuery) {
    var normalized = rawQuery.trim().toLowerCase().replace(/\s+/g, " ");
    var pool = activeFilter === "all"
      ? entries
      : entries.filter(function (entry) { return entry.categoryId === activeFilter; });

    if (!normalized) {
      return pool.slice().sort(function (a, b) { return a.title.localeCompare(b.title); }).slice(0, 40);
    }

    var terms = normalized.split(" ");
    var phrase = normalized;

    return pool.map(function (entry) {
      return { entry: entry, score: scoreEntry(entry, terms, phrase) };
    }).filter(function (item) {
      return item.score > 0;
    }).sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.entry.title.localeCompare(b.entry.title);
    }).slice(0, 40).map(function (item) { return item.entry; });
  }

  /* ------------------------------------------------------------------------
     Dialog construction
     ------------------------------------------------------------------------ */
  function buildOverlay() {
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.className = "search-overlay";
    overlay.id = "search-overlay";
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="search-dialog" role="dialog" aria-modal="true" aria-labelledby="search-title">' +
        '<div class="search-top">' + SEARCH_ICON +
          '<label class="sr-only" id="search-title" for="search-input">Search DevVault</label>' +
          '<input class="search-input" id="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Search commands, topics, errors, tags…" aria-controls="search-results" aria-autocomplete="list">' +
          '<span class="kbd" aria-hidden="true">Esc</span>' +
          '<button class="search-close" type="button" data-search-close aria-label="Close search">' + CLOSE_ICON + "</button>" +
        "</div>" +
        '<div class="search-filters" id="search-filters" role="group" aria-label="Filter results by category"></div>' +
        '<div class="search-status"><span id="search-status" role="status" aria-live="polite">Loading references…</span><span class="search-hint" aria-hidden="true">↑ ↓ to navigate</span></div>' +
        '<div class="search-results" id="search-results" aria-label="Search results"></div>' +
        '<div class="search-foot">' +
          '<div class="hints"><span><span class="kbd">↵</span> open</span><span><span class="kbd">esc</span> close</span><span><span class="kbd">⌘K</span> search</span></div>' +
          '<span>Local search · no tracking</span>' +
        "</div>" +
      "</div>";

    document.body.appendChild(overlay);

    dialog = $(".search-dialog", overlay);
    input = $("#search-input", overlay);
    resultsEl = $("#search-results", overlay);
    statusEl = $("#search-status", overlay);
    filtersEl = $("#search-filters", overlay);

    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) close();
    });

    overlay.addEventListener("click", function (event) {
      if (event.target.closest("[data-search-close]")) close();
    });

    input.addEventListener("input", function () {
      query = input.value;
      runSearch();
    });

    input.addEventListener("keydown", onInputKeydown);
    resultsEl.addEventListener("mousemove", onResultsHover);
    resultsEl.addEventListener("click", function (event) {
      var example = event.target.closest("[data-search-example]");
      if (example) {
        event.preventDefault();
        setQuery(example.getAttribute("data-search-example"));
      }
    });

    dialog.addEventListener("keydown", trapFocus);
    renderFilters();
    initFilterEvents();
    return overlay;
  }

  function renderFilters() {
    if (!filtersEl) return;
    filtersEl.innerHTML = '<button class="chip" type="button" data-filter="all" aria-pressed="true">All</button>';

    getCategories().then(function (categories) {
      if (!filtersEl) return;
      filtersEl.innerHTML = '<button class="chip" type="button" data-filter="all" aria-pressed="true">All</button>' +
        categories.map(function (category) {
          return '<button class="chip" type="button" data-filter="' + esc(category.id) + '" aria-pressed="false">' + esc(category.title) + "</button>";
        }).join("");

      $$("[data-filter]", filtersEl).forEach(function (button) {
        if (button.getAttribute("data-filter") === activeFilter) {
          button.classList.add("is-active");
          button.setAttribute("aria-pressed", "true");
        }
      });
    }).catch(function () {
      filtersEl.innerHTML = '<button class="chip" type="button" data-filter="all" aria-pressed="true">All</button>';
    });
  }

  function initFilterEvents() {
    // Delegated once; the filter bar is re-rendered after categories load.
    if (!filtersEl) return;
    filtersEl.addEventListener("click", function (event) {
      var button = event.target.closest("[data-filter]");
      if (!button) return;
      activeFilter = button.getAttribute("data-filter");
      $$("[data-filter]", filtersEl).forEach(function (item) {
        var active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", active ? "true" : "false");
      });
      runSearch();
      input.focus();
    });
  }

  /* ------------------------------------------------------------------------
     Search UI state
     ------------------------------------------------------------------------ */
  function setQuery(value) {
    query = value || "";
    if (input) {
      input.value = query;
      input.focus();
    }
    runSearch();
  }

  function runSearch() {
    if (!resultsEl) return;
    var normalized = query.trim();
    statusEl.textContent = normalized ? "Searching…" : "Loading references…";

    buildIndex().then(function (entries) {
      currentResults = searchEntries(entries, query);
      activeIndex = -1;
      input.removeAttribute("aria-activedescendant");

      if (!normalized && activeFilter === "all") {
        renderStartState();
        return;
      }

      if (!currentResults.length) {
        renderNoResults(normalized);
        return;
      }

      if (!normalized) {
        statusEl.textContent = currentResults.length + " topics in " + filterLabel() + " · type to narrow";
      } else {
        statusEl.textContent = currentResults.length + (currentResults.length === 1 ? " result" : " results") +
          ' for "' + normalized + '"' + (activeFilter === "all" ? "" : " in " + filterLabel());
      }

      var terms = normalized ? normalized.toLowerCase().split(/\s+/).filter(Boolean) : [];
      resultsEl.setAttribute("role", "listbox");
      resultsEl.innerHTML = currentResults.map(function (entry, index) {
        return '<a class="result" role="option" id="search-option-' + index + '" aria-selected="false" data-index="' + index + '" href="' + esc(entry.url) + '">' +
          '<span class="result-top">' +
            '<span class="result-cat">' + esc(entry.categoryTitle) + "</span>" +
            (entry.level ? '<span class="result-level">· ' + esc(entry.level) + "</span>" : "") +
          "</span>" +
          '<span class="result-title">' + highlight(entry.title, terms) + "</span>" +
          '<span class="result-summary">' + highlight(entry.summary, terms) + "</span>" +
        "</a>";
      }).join("");
      resultsEl.scrollTop = 0;
    }).catch(function (error) {
      resultsEl.removeAttribute("role");
      statusEl.textContent = "Search is unavailable";
      resultsEl.innerHTML = '<div class="search-empty"><div class="empty-icon">!</div><h2>Could not load the search index</h2>' +
        "<p>" + esc(error.message) + ". If you opened the site from disk, run a local web server (see README).</p></div>";
    });
  }

  function filterLabel() {
    if (activeFilter === "all") return "all categories";
    var button = filtersEl ? filtersEl.querySelector('[data-filter="' + activeFilter + '"]') : null;
    return button ? button.textContent.trim() : activeFilter;
  }

  function renderStartState() {
    resultsEl.removeAttribute("role");
    resultsEl.innerHTML =
      '<div class="search-empty">' +
        '<div class="empty-icon">' + SEARCH_ICON + "</div>" +
        "<h2>Search the vault</h2>" +
        "<p>Find commands, syntax, concepts, and fixes across every DevVault category.</p>" +
        '<div class="chip-row">' +
          ["permission denied", "git reset", "flexbox", "join", "regex", "venv"].map(function (example) {
            return '<button class="chip" type="button" data-search-example="' + esc(example) + '">' + esc(example) + "</button>";
          }).join("") +
        "</div>" +
      "</div>";
    statusEl.textContent = "Type to search · try a tag like beginner or networking";
  }

  function renderNoResults(normalized) {
    resultsEl.removeAttribute("role");
    statusEl.textContent = normalized
      ? "No results for \"" + normalized + "\"" + (activeFilter === "all" ? "" : " in " + filterLabel())
      : "No topics in this category yet";
    resultsEl.innerHTML =
      '<div class="search-empty">' +
        '<div class="empty-icon">' + SEARCH_ICON + "</div>" +
        "<h2>No matching topics</h2>" +
        "<p>Check the spelling, use fewer words, or remove the category filter. Search looks at titles, tags, and full article text.</p>" +
        '<div class="chip-row">' +
          '<button class="chip" type="button" data-search-example="linux">Try "linux"</button>' +
          '<button class="chip" type="button" data-search-example="troubleshooting">Try "troubleshooting"</button>' +
          (activeFilter !== "all" ? '<button class="chip" type="button" data-filter-reset>Remove filter</button>' : "") +
        "</div>" +
      "</div>";

    var reset = resultsEl.querySelector("[data-filter-reset]");
    if (reset) {
      reset.addEventListener("click", function () {
        activeFilter = "all";
        $$("[data-filter]", filtersEl).forEach(function (item) {
          var active = item.getAttribute("data-filter") === "all";
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", active ? "true" : "false");
        });
        runSearch();
        input.focus();
      });
    }
  }

  function setActive(index) {
    if (!currentResults.length) return;
    if (index < 0) index = currentResults.length - 1;
    if (index >= currentResults.length) index = 0;
    activeIndex = index;

    $$(".result", resultsEl).forEach(function (result, resultIndex) {
      var active = resultIndex === activeIndex;
      result.classList.toggle("is-active", active);
      result.setAttribute("aria-selected", active ? "true" : "false");
    });

    var active = document.getElementById("search-option-" + activeIndex);
    if (active) {
      input.setAttribute("aria-activedescendant", active.id);
      active.scrollIntoView({ block: "nearest" });
    }
  }

  function onInputKeydown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(activeIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(activeIndex - 1);
    } else if (event.key === "Home" && currentResults.length) {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End" && currentResults.length) {
      event.preventDefault();
      setActive(currentResults.length - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      var target = currentResults[activeIndex >= 0 ? activeIndex : 0];
      if (target) window.location.href = target.url;
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  function onResultsHover(event) {
    var result = event.target.closest(".result");
    if (!result) return;
    var index = Number(result.getAttribute("data-index"));
    if (!Number.isNaN(index) && index !== activeIndex) setActive(index);
  }

  function trapFocus(event) {
    if (event.key !== "Tab" || !dialog) return;
    var focusables = $$('a[href], button:not([disabled]), input:not([disabled])', dialog).filter(function (node) {
      return node.offsetParent !== null;
    });
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ------------------------------------------------------------------------
     Open / close
     ------------------------------------------------------------------------ */
  function open(prefill) {
    buildOverlay();
    if (!isOpen) lastFocused = document.activeElement;
    isOpen = true;
    overlay.hidden = false;
    document.body.classList.add("search-open");
    query = typeof prefill === "string" ? prefill : "";
    input.value = query;
    activeIndex = -1;
    currentResults = [];

    window.setTimeout(function () {
      input.focus();
      var length = input.value.length;
      try { input.setSelectionRange(length, length); } catch (err) { /* type=search */ }
    }, 20);

    runSearch();
  }

  function close() {
    if (!overlay || !isOpen) return;
    isOpen = false;
    overlay.hidden = true;
    document.body.classList.remove("search-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
    lastFocused = null;
  }

  function initShortcuts() {
    document.addEventListener("keydown", function (event) {
      var target = event.target;
      var typing = target && (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      );

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (isOpen) close(); else open();
        return;
      }

      if (event.key === "/" && !typing && !isOpen) {
        event.preventDefault();
        open();
        return;
      }

      if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        close();
      }
    });
  }

  function initTriggers() {
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-search-open]");
      if (!trigger) return;
      event.preventDefault();
      open(trigger.getAttribute("data-search-query") || undefined);
    });
  }

  function init() {
    initTriggers();
    initShortcuts();
    // Prepare the index when the browser is idle so the first search is quick.
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(function () { buildIndex().catch(function () {}); }, { timeout: 4000 });
    } else {
      window.setTimeout(function () { buildIndex().catch(function () {}); }, 1800);
    }
  }

  DV.search = { open: open, close: close, buildIndex: buildIndex };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
