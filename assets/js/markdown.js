/* DevVault — minimal Markdown renderer for trusted reference content.
   Supports headings, paragraphs, lists, blockquotes, inline code, emphasis,
   and links. HTML is always escaped before formatting is applied. */
(function () {
  "use strict";

  var esc = window.DevVault.escapeHtml;

  function slugify(text) {
    return String(text)
      .toLowerCase()
      .replace(/<[^>]*>/g, "")
      .replace(/&[a-z]+;/g, " ")
      .replace(/[`*_~]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "section";
  }

  function plainHeading(text) {
    return String(text)
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .trim();
  }

  function safeHref(href) {
    var value = String(href).trim();
    if (/^(https?:|mailto:|#|\/|\.\/|\.\.\/)/i.test(value)) return value;
    if (/^[\w./-]+\.(html|md)([?#].*)?$/i.test(value)) return value;
    if (/^\?/.test(value)) return value;
    return null;
  }

  function inline(raw) {
    var codes = [];
    var text = esc(raw);

    // Protect inline code before applying other inline formatting.
    text = text.replace(/`([^`]+)`/g, function (_, code) {
      codes.push(code);
      return "\u0000" + (codes.length - 1) + "\u0000";
    });

    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (whole, label, href) {
      var safe = safeHref(href);
      if (!safe) return label;
      var external = /^https?:/i.test(safe);
      var attrs = external ? ' target="_blank" rel="noopener noreferrer"' : "";
      return '<a href="' + safe.replace(/"/g, "&quot;") + '"' + attrs + ">" + label + "</a>";
    });

    text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");

    text = text.replace(/\u0000(\d+)\u0000/g, function (_, index) {
      return "<code>" + codes[Number(index)] + "</code>";
    });

    return text;
  }

  function isBlockStart(line) {
    return /^\s*(#{2,4})\s+/.test(line) ||
      /^\s*[-*]\s+/.test(line) ||
      /^\s*\d+\.\s+/.test(line) ||
      /^\s*>\s?/.test(line) ||
      /^\s*```/.test(line);
  }

  function render(markdown, usedIds) {
    var lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
    var html = [];
    var headings = [];
    var ids = usedIds || Object.create(null);
    var i = 0;

    function uniqueId(base) {
      var id = base;
      var n = 2;
      while (ids[id]) { id = base + "-" + n++; }
      ids[id] = true;
      return id;
    }

    while (i < lines.length) {
      var line = lines[i];

      if (!line.trim()) { i++; continue; }

      var heading = line.match(/^\s*(#{2,4})\s+(.+?)\s*#*\s*$/);
      if (heading) {
        var level = heading[1].length;
        var text = heading[2];
        var label = plainHeading(text);
        var id = uniqueId(slugify(label));
        headings.push({ level: level, id: id, text: label });
        html.push(
          "<h" + level + ' id="' + id + '">' + inline(text) +
          '<a class="heading-anchor" href="#' + id + '" aria-label="Link to ' +
          esc(label).replace(/"/g, "&quot;") + '">#</a></h' + level + ">"
        );
        i++;
        continue;
      }

      if (/^\s*```/.test(line)) {
        var lang = line.replace(/^\s*```/, "").trim();
        var codeLines = [];
        i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) {
          codeLines.push(lines[i]);
          i++;
        }
        i++;
        var highlighted = window.DevVault.highlight(codeLines.join("\n"), lang || "text");
        html.push('<div class="codeblock"><pre><code>' + highlighted + "</code></pre></div>");
        continue;
      }

      if (/^\s*[-*]\s+/.test(line)) {
        var items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
          i++;
        }
        html.push("<ul>" + items.map(function (item) {
          return "<li>" + inline(item) + "</li>";
        }).join("") + "</ul>");
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        var ordered = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          ordered.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
          i++;
        }
        html.push("<ol>" + ordered.map(function (item) {
          return "<li>" + inline(item) + "</li>";
        }).join("") + "</ol>");
        continue;
      }

      if (/^\s*>\s?/.test(line)) {
        var quote = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quote.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        html.push("<blockquote><p>" + inline(quote.join(" ")) + "</p></blockquote>");
        continue;
      }

      var paragraph = [line.trim()];
      i++;
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
        paragraph.push(lines[i].trim());
        i++;
      }
      html.push("<p>" + inline(paragraph.join(" ")) + "</p>");
    }

    return { html: html.join("\n"), headings: headings };
  }

  window.DevVault = window.DevVault || {};
  window.DevVault.markdown = { render: render, inline: inline, slugify: slugify };
})();
