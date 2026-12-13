/* ==========================================================================
   DevVault — application core
   Loads structured content, renders pages, manages bookmarks/recent topics,
   copy actions, and the shared UI utilities.
   ========================================================================== */
(function () {
  "use strict";

  var DV = (window.DevVault = window.DevVault || {});
  var VERSION = "1.0.0";
  var BOOKMARKS_KEY = "devvault:bookmarks:v1";
  var RECENT_KEY = "devvault:recent:v1";
  var MAX_RECENT = 8;

  var esc = DV.escapeHtml;

  var ICONS = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.4-3.4"/></svg>',
    bookmark: '<svg class="icon-bookmark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    bookmarkFilled: '<svg class="icon-bookmarked" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1.1"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2.8 20h18.4L12 4Z"/><path d="M12 10v4M12 17.2v.2"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>',
    bookmarkEmpty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="22" height="22"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    arrowUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4 10 14"/><path d="M19 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6"/></svg>'
  };

  /* ------------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------------ */
  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  var store = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(key);
        if (!raw) return fallback;
        return JSON.parse(raw);
      } catch (err) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (err) {
        return false;
      }
    }
  };

  function debounce(fn, wait) {
    var timer;
    return function () {
      var args = arguments;
      var context = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(context, args); }, wait);
    };
  }

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  function topicUrl(id, categoryId) {
    var url = "topic.html?id=" + encodeURIComponent(id);
    if (categoryId) url += "&cat=" + encodeURIComponent(categoryId);
    return url;
  }

  function setMeta(name, content) {
    var node = document.querySelector('meta[name="' + name + '"]');
    if (!node) {
      node = document.createElement("meta");
      node.setAttribute("name", name);
      document.head.appendChild(node);
    }
    node.setAttribute("content", content);
  }

  function toast(message, kind) {
    var region = document.getElementById("toast-region");
    if (!region) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.innerHTML =
      '<span class="toast-check" aria-hidden="true">' + (kind === "error" ? "!" : "✓") + "</span>" +
      "<span>" + esc(message) + "</span>";
    region.appendChild(el);
    window.setTimeout(function () {
      el.classList.add("is-out");
      window.setTimeout(function () { el.remove(); }, 220);
    }, 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        var ok = document.execCommand("copy");
        area.remove();
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (err) {
        area.remove();
        reject(err);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Content loading
     ------------------------------------------------------------------------ */
  var categoriesPromise = null;
  var allPromise = null;
  var categoryCache = Object.create(null);

  function fetchJson(path) {
    return fetch(path, { cache: "no-cache" }).then(function (response) {
      if (!response.ok) throw new Error("Could not load " + path + " (" + response.status + ")");
      return response.json();
    });
  }

  function loadCategories() {
    if (!categoriesPromise) {
      categoriesPromise = fetchJson("data/categories.json").then(function (data) {
        var list = Array.isArray(data) ? data : data.categories;
        if (!Array.isArray(list)) throw new Error("Invalid category data");
        // Arrays cannot carry metadata in JSON, so expose the content version
        // on the returned array for the search index cache key.
        list.contentVersion = String((data && data.contentVersion) || "0");
        list.updated = (data && data.updated) || "";
        return list;
      });
    }
    return categoriesPromise;
  }

  function loadCategory(id) {
    if (!categoryCache[id]) {
      categoryCache[id] = fetchJson("data/" + id + ".json").then(function (data) {
        if (!data || !Array.isArray(data.topics)) throw new Error("Invalid topic data for " + id);
        return data;
      });
    }
    return categoryCache[id];
  }

  function loadAll() {
    if (!allPromise) {
      allPromise = loadCategories().then(function (categories) {
        return Promise.all(categories.map(function (category) {
          return loadCategory(category.id).then(function (data) {
            return { category: category, data: data };
          });
        }));
      });
    }
    return allPromise;
  }

  /* ------------------------------------------------------------------------
     Bookmarks & recent topics
     ------------------------------------------------------------------------ */
  function getBookmarks() {
    var list = store.get(BOOKMARKS_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function isBookmarked(id) {
    return getBookmarks().some(function (item) { return item.id === id; });
  }

  function saveBookmarks(list) {
    var saved = store.set(BOOKMARKS_KEY, list);
    if (!saved) toast("Bookmarks could not be saved in this browser.", "error");
    document.dispatchEvent(new CustomEvent("devvault:bookmarks-changed"));
    return saved;
  }

  function toggleBookmark(button) {
    var id = button.getAttribute("data-bookmark-id");
    if (!id) return;
    var title = button.getAttribute("data-bookmark-title") || "topic";
    var list = getBookmarks();
    var exists = list.some(function (item) { return item.id === id; });

    if (exists) {
      list = list.filter(function (item) { return item.id !== id; });
      saveBookmarks(list);
      syncBookmarkButtons(id, false);
      toast("Removed “" + title + "” from bookmarks.");
    } else {
      list.unshift({
        id: id,
        title: title,
        summary: button.getAttribute("data-bookmark-summary") || "",
        categoryId: button.getAttribute("data-bookmark-category") || "",
        categoryTitle: button.getAttribute("data-bookmark-category-title") || "",
        savedAt: Date.now()
      });
      saveBookmarks(list);
      syncBookmarkButtons(id, true);
      toast("Saved “" + title + "” to bookmarks.");
    }
  }

  function syncBookmarkButtons(id, saved) {
    $$('[data-bookmark-id="' + id.replace(/"/g, '\\"') + '"]').forEach(function (button) {
      button.setAttribute("aria-pressed", saved ? "true" : "false");
      var title = button.getAttribute("data-bookmark-title") || "topic";
      button.setAttribute("aria-label", (saved ? "Remove " : "Save ") + title + (saved ? " from" : " to") + " bookmarks");
      button.setAttribute("title", saved ? "Remove from bookmarks" : "Save to bookmarks");
      var label = button.querySelector("[data-bookmark-label]");
      if (label) label.textContent = saved ? "Saved" : "Save topic";
    });
  }

  function bookmarkControl(topic, category, options) {
    var saved = isBookmarked(topic.id);
    var opts = options || {};
    var attrs =
      ' data-bookmark-id="' + esc(topic.id) + '"' +
      ' data-bookmark-title="' + esc(topic.title) + '"' +
      ' data-bookmark-summary="' + esc(topic.summary || "") + '"' +
      ' data-bookmark-category="' + esc(category.id) + '"' +
      ' data-bookmark-category-title="' + esc(category.title) + '"' +
      ' aria-pressed="' + (saved ? "true" : "false") + '"' +
      ' aria-label="' + (saved ? "Remove " : "Save ") + esc(topic.title) + (saved ? " from" : " to") + ' bookmarks"' +
      ' title="' + (saved ? "Remove from bookmarks" : "Save to bookmarks") + '"';

    if (opts.action) {
      return '<button class="btn bookmark-action" type="button"' + attrs + ">" +
        ICONS.bookmark.replace('class="icon-bookmark"', 'class="icon-bookmark" width="16" height="16"') +
        '<span data-bookmark-label>' + (saved ? "Saved" : "Save topic") + "</span></button>";
    }

    return '<button class="bookmark-btn" type="button"' + attrs + ">" +
      ICONS.bookmark + ICONS.bookmarkFilled + "</button>";
  }

  function getRecent() {
    var list = store.get(RECENT_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function addRecent(topic, category) {
    var list = getRecent().filter(function (item) { return item.id !== topic.id; });
    list.unshift({
      id: topic.id,
      title: topic.title,
      summary: topic.summary || "",
      categoryId: category.id,
      categoryTitle: category.title,
      viewedAt: Date.now()
    });
    store.set(RECENT_KEY, list.slice(0, MAX_RECENT));
  }

  /* ------------------------------------------------------------------------
     Content block rendering
     ------------------------------------------------------------------------ */
  function mdInline(text) {
    return DV.markdown && DV.markdown.inline ? DV.markdown.inline(text) : esc(text);
  }

  function renderCodeBlock(block) {
    var lang = block.lang || "text";
    var code = block.code || "";
    var visibleLang = lang === "text" ? "output" : lang;
    var title = block.title || (lang === "text" ? "Output" : lang);
    var warning = block.warn
      ? '<div class="codeblock-warning">' + ICONS.warning +
        "<span>" + esc(typeof block.warn === "string" ? block.warn : "Destructive or system-changing command — read the explanation before running.") + "</span></div>"
      : "";
    var caption = block.caption
      ? '<div class="codeblock-caption">' + mdInline(block.caption) + "</div>"
      : "";

    return '<div class="codeblock">' +
      '<div class="codeblock-head">' +
        '<span class="code-title">' + esc(title) + "</span>" +
        '<span class="code-lang">' + esc(visibleLang) + "</span>" +
        '<button class="copy-btn" type="button" data-copy aria-label="Copy ' + esc(title) + '">' +
          ICONS.copy + '<span class="copy-label">Copy</span>' +
        "</button>" +
      "</div>" +
      warning +
      "<pre><code>" + DV.highlight(code, lang) + "</code></pre>" +
      caption +
      "</div>";
  }

  var NOTE_LABELS = { info: "Note", tip: "Tip", warning: "Warning", danger: "Important" };
  var NOTE_ICONS = { info: "i", tip: "✓", warning: "!", danger: "!" };

  function renderNote(block) {
    var tone = ["info", "tip", "warning", "danger"].indexOf(block.tone) !== -1 ? block.tone : "info";
    var title = block.title || NOTE_LABELS[tone];
    var body = DV.markdown.render(block.value || "").html;
    return '<div class="callout ' + tone + '">' +
      '<div class="callout-title"><span class="callout-icon" aria-hidden="true">' + NOTE_ICONS[tone] + "</span>" + esc(title) + "</div>" +
      body +
      "</div>";
  }

  function renderTable(block) {
    var headers = Array.isArray(block.headers) ? block.headers : [];
    var rows = Array.isArray(block.rows) ? block.rows : [];
    var caption = block.caption ? "<caption>" + mdInline(block.caption) + "</caption>" : "";
    var head = headers.length
      ? "<thead><tr>" + headers.map(function (cell) { return "<th scope=\"col\">" + mdInline(cell) + "</th>"; }).join("") + "</tr></thead>"
      : "";
    var body = rows.map(function (row) {
      return "<tr>" + row.map(function (cell, index) {
        var tag = index === 0 && block.rowHeader ? "th" : "td";
        var scope = tag === "th" ? ' scope="row"' : "";
        return "<" + tag + scope + ">" + mdInline(cell) + "</" + tag + ">";
      }).join("") + "</tr>";
    }).join("");
    return '<div class="table-wrap"><table>' + caption + head + (body ? "<tbody>" + body + "</tbody>" : "") + "</table></div>";
  }

  function renderBlocks(blocks, usedIds) {
    var html = [];
    var headings = [];
    (blocks || []).forEach(function (block) {
      if (!block) return;
      switch (block.type) {
        case "md": {
          var result = DV.markdown.render(block.value || "", usedIds);
          html.push(result.html);
          headings.push.apply(headings, result.headings);
          break;
        }
        case "code":
          html.push(renderCodeBlock(block));
          break;
        case "note":
          html.push(renderNote(block));
          break;
        case "table":
          html.push(renderTable(block));
          break;
        default:
          break;
      }
    });
    return { html: html.join("\n"), headings: headings };
  }

  function errorState(title, message) {
    return '<div class="error-state">' +
      "<h2>" + esc(title) + "</h2>" +
      "<p>" + esc(message) + "</p>" +
      '<button class="btn" type="button" onclick="location.reload()">Try again</button>' +
      "</div>";
  }

  /* ------------------------------------------------------------------------
     Global interactions
     ------------------------------------------------------------------------ */
  function hydrateSidebarCounts() {
    loadCategories().then(function (categories) {
      categories.forEach(function (category) {
        $$('[data-nav-count="' + category.id + '"]').forEach(function (node) {
          node.textContent = String(Number(category.topics) || 0);
        });
      });
      var total = categories.reduce(function (sum, category) {
        return sum + (Number(category.topics) || 0);
      }, 0);
      $$("[data-total-topics]").forEach(function (node) { node.textContent = String(total); });
    }).catch(function () { /* static fallback counts stay in place */ });
  }

  function initGlobalActions() {
    document.addEventListener("click", function (event) {
      var bookmarkButton = event.target.closest("[data-bookmark-id]");
      if (bookmarkButton) {
        event.preventDefault();
        toggleBookmark(bookmarkButton);
        return;
      }

      var copyButton = event.target.closest("[data-copy]");
      if (copyButton) {
        event.preventDefault();
        var block = copyButton.closest(".codeblock");
        var code = block ? block.querySelector("code") : null;
        if (!code) return;
        copyText(code.textContent).then(function () {
          copyButton.classList.add("is-copied");
          var label = copyButton.querySelector(".copy-label");
          if (label) label.textContent = "Copied";
          toast("Code copied to clipboard.");
          window.setTimeout(function () {
            copyButton.classList.remove("is-copied");
            if (label) label.textContent = "Copy";
          }, 1800);
        }).catch(function () {
          toast("Copy failed — select the code and copy it manually.", "error");
        });
        return;
      }

      var linkButton = event.target.closest("[data-copy-link]");
      if (linkButton) {
        event.preventDefault();
        copyText(window.location.href).then(function () {
          toast("Link to this topic copied.");
        }).catch(function () {
          toast("Copy failed — copy the URL from the address bar.", "error");
        });
      }
    });

    $$("[data-version]").forEach(function (node) { node.textContent = VERSION; });
    $$("[data-year]").forEach(function (node) { node.textContent = new Date().getFullYear(); });
  }

  /* ------------------------------------------------------------------------
     Home
     ------------------------------------------------------------------------ */
  function renderHome() {
    var categoryGrid = $("#category-grid");
    var recentList = $("#recent-list");
    var popularList = $("#popular-list");

    loadCategories().then(function (categories) {
      var totals = categories.reduce(function (sum, category) {
        return sum + (Number(category.topics) || 0);
      }, 0);

      var catCount = $("[data-stat-categories]");
      var topicCount = $("[data-stat-topics]");
      if (catCount) catCount.textContent = String(categories.length);
      if (topicCount) topicCount.textContent = String(totals);

      if (categoryGrid) {
        categoryGrid.innerHTML = categories.map(function (category, index) {
          return '<a class="category-card" href="' + esc(category.page) + '">' +
            '<div class="category-card-top">' +
              '<span class="category-glyph">' + esc(category.code || pad(index + 1)) + "</span>" +
              "<span>" + pad(index + 1) + "</span>" +
            "</div>" +
            "<h3>" + esc(category.title) + "</h3>" +
            "<p>" + esc(category.description) + "</p>" +
            '<div class="category-card-foot">' +
              "<span>" + (Number(category.topics) || 0) + " topics</span>" +
              '<span class="arrow" aria-hidden="true">' + ICONS.arrowRight + "</span>" +
            "</div>" +
          "</a>";
        }).join("");
      }

      return fetchJson("data/featured.json").then(function (featured) {
        if (popularList) {
          var items = (featured.topics || []).slice(0, 5);
          popularList.innerHTML = items.length ? items.map(function (item, index) {
            return '<a class="mini-link" href="' + esc(topicUrl(item.id, item.category)) + '">' +
              '<span class="mini-index">' + pad(index + 1) + "</span>" +
              '<span class="mini-text">' +
                '<span class="mini-title">' + esc(item.title) + "</span>" +
                '<span class="mini-sub">' + esc(item.summary || "") + "</span>" +
              "</span>" +
              '<span class="mini-arrow" aria-hidden="true">' + ICONS.arrowRight + "</span>" +
            "</a>";
          }).join("") : '<p class="empty-mini">Featured references are being prepared.</p>';
        }
      }).catch(function () {
        if (popularList) popularList.innerHTML = '<p class="empty-mini">Could not load featured references.</p>';
      });
    }).then(function () {
      if (!recentList) return;
      var recent = getRecent();
      if (!recent.length) {
        recentList.innerHTML = '<p class="empty-mini">Nothing viewed yet. Open a topic and it will appear here. ' +
          '<a href="#categories">Browse the categories</a> to get started.</p>';
        return;
      }
      recentList.innerHTML = recent.slice(0, 5).map(function (item, index) {
        return '<a class="mini-link" href="' + esc(topicUrl(item.id, item.categoryId)) + '">' +
          '<span class="mini-index">' + pad(index + 1) + "</span>" +
          '<span class="mini-text">' +
            '<span class="mini-title">' + esc(item.title) + "</span>" +
            '<span class="mini-sub">' + esc(item.categoryTitle || "") + "</span>" +
          "</span>" +
          '<span class="mini-arrow" aria-hidden="true">' + ICONS.arrowRight + "</span>" +
        "</a>";
      }).join("");
    }).catch(function (error) {
      if (categoryGrid) {
        categoryGrid.innerHTML = errorState("Content could not be loaded", error.message + ". If you opened this file directly, serve the folder over HTTP instead (see README).");
      }
      if (recentList) recentList.innerHTML = "";
      if (popularList) popularList.innerHTML = "";
    });
  }

  /* ------------------------------------------------------------------------
     Category pages
     ------------------------------------------------------------------------ */
  var categoryFilter = { tag: "all", level: "all" };

  function renderCategoryPage() {
    var categoryId = document.body.getAttribute("data-category");
    var grid = $("#topic-list");
    var intro = $("#page-intro");
    var filterBar = $("#filter-bar");
    if (!categoryId || !grid) return;

    loadCategories().then(function (categories) {
      var category = categories.filter(function (item) { return item.id === categoryId; })[0];
      if (!category) throw new Error("Unknown category: " + categoryId);
      return loadCategory(categoryId).then(function (data) {
        return { category: category, data: data };
      });
    }).then(function (result) {
      var category = result.category;
      var topics = result.data.topics;
      document.title = category.title + " Reference · DevVault";
      setMeta("description", category.description + " Practical, searchable DevVault reference with examples and warnings.");

      if (intro) {
        var titleNode = $("[data-category-title]", intro);
        var descNode = $("[data-category-description]", intro);
        var countNode = $("[data-category-count]", intro);
        var codeNode = $("[data-category-code]", intro);
        if (titleNode) titleNode.textContent = category.title;
        if (descNode) descNode.textContent = category.description;
        if (countNode) countNode.textContent = topics.length + " topics";
        if (codeNode) codeNode.textContent = category.code || "DV";
        intro.classList.remove("is-loading");
      }

      if (!topics.length) {
        grid.innerHTML = '<div class="empty-state"><h2>No topics yet</h2><p>This section is being prepared.</p></div>';
        return;
      }

      grid.innerHTML = topics.map(function (topic) {
        var tags = (topic.tags || []).slice(0, 3);
        return '<article class="topic-card" data-tags="' + esc((topic.tags || []).join(" ")) + '" data-level="' + esc(topic.level || "") + '">' +
          bookmarkControl(topic, category) +
          '<div class="topic-card-head">' +
            (topic.level ? '<span class="badge badge-accent">' + esc(topic.level) + "</span>" : "") +
          "</div>" +
          "<h2><a href=\"" + esc(topicUrl(topic.id, category.id)) + "\">" + esc(topic.title) + "</a></h2>" +
          "<p>" + esc(topic.summary || "") + "</p>" +
          '<div class="topic-card-foot">' + tags.map(function (tag) {
            return '<span class="tag">' + esc(tag) + "</span>";
          }).join("") + "</div>" +
        "</article>";
      }).join("");

      buildCategoryFilters(topics, filterBar);
      updateCategoryCount(topics.length, topics.length);
    }).catch(function (error) {
      grid.innerHTML = errorState("Could not load this category", error.message);
    });
  }

  function buildCategoryFilters(topics, filterBar) {
    if (!filterBar) return;
    var counts = Object.create(null);
    topics.forEach(function (topic) {
      (topic.tags || []).forEach(function (tag) {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    var tags = Object.keys(counts).sort(function (a, b) {
      if (counts[b] !== counts[a]) return counts[b] - counts[a];
      return a.localeCompare(b);
    }).slice(0, 7);
    var levels = [];
    topics.forEach(function (topic) {
      if (topic.level && levels.indexOf(topic.level) === -1) levels.push(topic.level);
    });

    var chips = ['<span class="filter-label">Filter</span>',
      '<button class="chip is-active" type="button" data-filter-tag="all" aria-pressed="true">All topics</button>'];
    tags.forEach(function (tag) {
      chips.push('<button class="chip" type="button" data-filter-tag="' + esc(tag) + '" aria-pressed="false">' +
        esc(tag) + ' <span class="count">' + counts[tag] + "</span></button>");
    });
    if (levels.length > 1) {
      levels.forEach(function (level) {
        chips.push('<button class="chip" type="button" data-filter-level="' + esc(level) + '" aria-pressed="false">' + esc(level) + "</button>");
      });
    }
    chips.push('<span class="muted" id="filter-count" aria-live="polite" style="margin-left:auto;font-size:.72rem"></span>');
    filterBar.innerHTML = chips.join("");
    filterBar.hidden = false;

    filterBar.addEventListener("click", function (event) {
      var tagButton = event.target.closest("[data-filter-tag]");
      if (tagButton) {
        categoryFilter.tag = tagButton.getAttribute("data-filter-tag");
        $$("[data-filter-tag]", filterBar).forEach(function (button) {
          var active = button === tagButton;
          button.classList.toggle("is-active", active);
          button.setAttribute("aria-pressed", active ? "true" : "false");
        });
        applyCategoryFilter();
        return;
      }
      var levelButton = event.target.closest("[data-filter-level]");
      if (levelButton) {
        var level = levelButton.getAttribute("data-filter-level");
        categoryFilter.level = categoryFilter.level === level ? "all" : level;
        $$("[data-filter-level]", filterBar).forEach(function (button) {
          var active = button.getAttribute("data-filter-level") === categoryFilter.level;
          button.classList.toggle("is-active", active);
          button.setAttribute("aria-pressed", active ? "true" : "false");
        });
        applyCategoryFilter();
      }
    });

    function applyCategoryFilter() {
      var cards = $$(".topic-card");
      var visible = 0;
      cards.forEach(function (card) {
        var tags = (card.getAttribute("data-tags") || "").split(/\s+/);
        var matchTag = categoryFilter.tag === "all" || tags.indexOf(categoryFilter.tag) !== -1;
        var matchLevel = categoryFilter.level === "all" || card.getAttribute("data-level") === categoryFilter.level;
        var show = matchTag && matchLevel;
        card.hidden = !show;
        if (show) visible++;
      });
      updateCategoryCount(visible, cards.length);
    }

    function updateCategoryCount(visible, total) {
      var count = document.getElementById("filter-count");
      if (count) count.textContent = visible + " of " + total + " topics";
      var empty = document.getElementById("filter-empty");
      if (visible === 0) {
        if (!empty) {
          empty = document.createElement("div");
          empty.id = "filter-empty";
          empty.className = "empty-state";
          empty.style.gridColumn = "1 / -1";
          empty.innerHTML = '<h2>No matching topics</h2><p>Try a different tag or level filter.</p>';
          var grid = document.getElementById("topic-list");
          if (grid) grid.appendChild(empty);
        }
        empty.hidden = false;
      } else if (empty) {
        empty.hidden = true;
      }
    }
  }

  function updateCategoryCount(visible, total) {
    var count = document.getElementById("filter-count");
    if (count) count.textContent = visible + " of " + total + " topics";
  }

  /* ------------------------------------------------------------------------
     Topic page
     ------------------------------------------------------------------------ */
  function initTopicPage() {
    var params = new URLSearchParams(window.location.search);
    var topicId = params.get("id");
    var categoryId = params.get("cat");
    var body = $("#topic-body");
    var loading = $("#topic-loading");

    if (!topicId) {
      if (loading) loading.hidden = true;
      if (body) body.innerHTML = errorState("Topic not found", "No topic was requested. Choose a reference from the sidebar or the home page.");
      return;
    }

    var lookup = categoryId
      ? loadCategories().then(function (categories) {
          var category = categories.filter(function (item) { return item.id === categoryId; })[0];
          if (!category) throw new Error("Unknown category: " + categoryId);
          return loadCategory(categoryId).then(function (data) {
            return { category: category, data: data };
          });
        })
      : loadAll().then(function (pairs) {
          for (var i = 0; i < pairs.length; i++) {
            var pair = pairs[i];
            var found = pair.data.topics.some(function (topic) { return topic.id === topicId; });
            if (found) return pair;
          }
          throw new Error("Topic not found");
        });

    lookup.then(function (result) {
      var category = result.category;
      var topics = result.data.topics;
      var index = -1;
      for (var i = 0; i < topics.length; i++) {
        if (topics[i].id === topicId) { index = i; break; }
      }
      if (index === -1) throw new Error("Topic not found");

      var topic = topics[index];
      renderTopic(topic, category, topics, index);
      addRecent(topic, category);
    }).catch(function (error) {
      if (loading) loading.hidden = true;
      if (body) body.innerHTML = errorState("Could not load this topic", error.message + ". Check the link or return to the category page.");
    });
  }

  function renderTopic(topic, category, topics, index) {
    if (DV.setActiveNav) DV.setActiveNav(category.id);

    document.title = topic.title + " · " + category.title + " · DevVault";
    setMeta("description", topic.summary || category.description);

    var breadcrumbs = $("#breadcrumbs");
    if (breadcrumbs) {
      breadcrumbs.innerHTML =
        '<a href="index.html">Home</a><span class="sep" aria-hidden="true">/</span>' +
        '<a href="' + esc(category.page) + '">' + esc(category.title) + "</a>" +
        '<span class="sep" aria-hidden="true">/</span>' +
        '<span aria-current="page">' + esc(topic.title) + "</span>";
    }

    var header = $("#topic-header");
    if (header) {
      var tags = (topic.tags || []).map(function (tag) { return '<span class="tag">' + esc(tag) + "</span>"; }).join("");
      header.innerHTML =
        '<div class="article-kicker">' +
          '<span class="badge badge-accent">' + esc(category.title) + "</span>" +
          (topic.level ? '<span class="badge badge-violet">' + esc(topic.level) + "</span>" : "") +
          '<span class="badge">' + topics.length + " in section</span>" +
        "</div>" +
        "<h1>" + esc(topic.title) + "</h1>" +
        '<p class="article-summary">' + esc(topic.summary || "") + "</p>" +
        (tags ? '<div class="tag-row">' + tags + "</div>" : "") +
        '<div class="article-actions">' +
          bookmarkControl(topic, category, { action: true }) +
          '<button class="btn" type="button" data-copy-link>' + ICONS.link + "<span>Copy link</span></button>" +
        "</div>" +
        '<div class="article-meta">' +
          "<span>" + ICONS.layers + esc(category.title) + " reference</span>" +
          "<span>" + ICONS.clock + "Reviewed " + esc(category.updated || "2026") + "</span>" +
        "</div>";
    }

    var usedIds = Object.create(null);
    var rendered = renderBlocks(topic.blocks, usedIds);
    var body = $("#topic-body");
    if (body) {
      body.innerHTML = rendered.html || "<p>This topic does not have content yet.</p>";
      body.setAttribute("data-topic", topic.id);
    }

    var loading = $("#topic-loading");
    if (loading) loading.hidden = true;

    var toc = $("#toc");
    if (toc) {
      var tocHeadings = rendered.headings.filter(function (heading) { return heading.level <= 3; });
      if (tocHeadings.length >= 2) {
        toc.innerHTML = '<p class="toc-label">On this page</p><ol>' + tocHeadings.map(function (heading) {
          return '<li class="toc-h' + heading.level + '"><a href="#' + heading.id + '">' + esc(heading.text) + "</a></li>";
        }).join("") + "</ol>";
        toc.hidden = false;
        if (DV.initTOC) DV.initTOC(toc);
      } else {
        toc.hidden = true;
        var layout = $(".article-layout");
        if (layout) layout.classList.add("no-toc");
      }
    } else {
      var layoutNoToc = $(".article-layout");
      if (layoutNoToc) layoutNoToc.classList.add("no-toc");
    }

    renderRelated(topic, category, topics);
    renderPager(category, topics, index);
  }

  function renderRelated(topic, category, topics) {
    var container = $("#related");
    if (!container) return;
    var topicTags = topic.tags || [];
    var candidates = topics.filter(function (item) { return item.id !== topic.id; }).map(function (item) {
      var score = (item.tags || []).filter(function (tag) { return topicTags.indexOf(tag) !== -1; }).length;
      return { topic: item, score: score };
    }).sort(function (a, b) {
      return b.score - a.score;
    }).slice(0, 3);

    container.innerHTML = candidates.map(function (entry) {
      return '<a class="related-card" href="' + esc(topicUrl(entry.topic.id, category.id)) + '">' +
        '<span class="rc-cat">' + esc(category.title) + "</span>" +
        '<span class="rc-title">' + esc(entry.topic.title) + "</span>" +
      "</a>";
    }).join("");
  }

  function renderPager(category, topics, index) {
    var container = $("#pager");
    if (!container) return;
    var previous = index > 0 ? topics[index - 1] : null;
    var next = index < topics.length - 1 ? topics[index + 1] : null;
    var html = [];

    if (previous) {
      html.push('<a class="pager-link prev" href="' + esc(topicUrl(previous.id, category.id)) + '">' +
        '<span class="pager-dir">← Previous</span>' +
        '<span class="pager-title">' + esc(previous.title) + "</span>" +
      "</a>");
    } else {
      html.push('<a class="pager-link prev" href="' + esc(category.page) + '">' +
        '<span class="pager-dir">← Back to</span>' +
        '<span class="pager-title">All ' + esc(category.title) + " topics</span>" +
      "</a>");
    }

    if (next) {
      html.push('<a class="pager-link next" href="' + esc(topicUrl(next.id, category.id)) + '">' +
        '<span class="pager-dir">Next →</span>' +
        '<span class="pager-title">' + esc(next.title) + "</span>" +
      "</a>");
    } else {
      html.push('<a class="pager-link next" href="' + esc(category.page) + '">' +
        '<span class="pager-dir">Browse →</span>' +
        '<span class="pager-title">All ' + esc(category.title) + " topics</span>" +
      "</a>");
    }

    container.innerHTML = html.join("");
  }

  /* ------------------------------------------------------------------------
     Bookmarks page
     ------------------------------------------------------------------------ */
  function renderBookmarksPage() {
    var listNode = $("#bookmarks-list");
    var emptyNode = $("#bookmarks-empty");
    var countNode = $("#bookmark-count");
    if (!listNode) return;
    var bookmarks = getBookmarks();

    if (countNode) countNode.textContent = bookmarks.length ? bookmarks.length + (bookmarks.length === 1 ? " saved topic" : " saved topics") : "Nothing saved yet";

    if (!bookmarks.length) {
      listNode.innerHTML = "";
      if (emptyNode) emptyNode.hidden = false;
      return;
    }

    if (emptyNode) emptyNode.hidden = true;
    listNode.innerHTML = bookmarks.map(function (item) {
      return '<div class="bookmark-row">' +
        '<div class="bm-main">' +
          '<span class="bm-cat">' + esc(item.categoryTitle || "") + "</span>" +
          '<a class="bm-title" href="' + esc(topicUrl(item.id, item.categoryId)) + '">' + esc(item.title) + "</a>" +
        "</div>" +
        '<button class="bookmark-btn" type="button" data-bookmark-id="' + esc(item.id) + '"' +
          ' data-bookmark-title="' + esc(item.title) + '"' +
          ' data-bookmark-summary="' + esc(item.summary || "") + '"' +
          ' data-bookmark-category="' + esc(item.categoryId || "") + '"' +
          ' data-bookmark-category-title="' + esc(item.categoryTitle || "") + '"' +
          ' aria-pressed="true" aria-label="Remove ' + esc(item.title) + ' from bookmarks" title="Remove from bookmarks">' +
          ICONS.bookmark + ICONS.bookmarkFilled +
        "</button>" +
      "</div>";
    }).join("");
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function init() {
    initGlobalActions();
    hydrateSidebarCounts();

    var page = document.body.getAttribute("data-page");
    if (page === "home") renderHome();
    else if (page === "category") renderCategoryPage();
    else if (page === "topic") initTopicPage();
    else if (page === "bookmarks") {
      renderBookmarksPage();
      document.addEventListener("devvault:bookmarks-changed", renderBookmarksPage);
    }

    // Re-render bookmarks when storage changes in another tab.
    window.addEventListener("storage", function (event) {
      if (event.key === BOOKMARKS_KEY && page === "bookmarks") renderBookmarksPage();
    });
  }

  DV.version = VERSION;
  DV.icons = ICONS;
  DV.$ = $;
  DV.$$ = $$;
  DV.toast = toast;
  DV.topicUrl = topicUrl;
  DV.loadCategories = loadCategories;
  DV.loadCategory = loadCategory;
  DV.loadAll = loadAll;
  DV.getBookmarks = getBookmarks;
  DV.getRecent = getRecent;
  DV.isBookmarked = isBookmarked;
  DV.renderBlocks = renderBlocks;
  DV.store = store;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
