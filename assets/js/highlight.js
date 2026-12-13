/* DevVault — lightweight, dependency-free syntax highlighting.
   Only the most useful tokens are coloured; code stays readable without JS. */
(function () {
  "use strict";

  var ESCAPE = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) { return ESCAPE[ch]; });
  }

  var rules = {
    bash: [
      ["com", "#[^\\n]*"],
      ["str", "\"(?:\\\\.|[^\"\\\\])*\"|'[^']*'"],
      ["var", "\\$\\{[^}]+\\}|\\$[A-Za-z_][A-Za-z0-9_]*|\\$[0-9@?#!$*-]"],
      ["kw", "\\b(?:if|then|else|elif|fi|for|while|until|do|done|case|esac|function|in|select|export|local|readonly|declare|return|exit|set|unset|shift|source|alias|trap)\\b"],
      ["fn", "\\b(?:sudo|apt|apt-get|dnf|pacman|systemctl|journalctl|chmod|chown|chgrp|mkdir|rmdir|rm|cp|mv|ln|find|grep|sed|awk|tar|gzip|zip|unzip|ssh|scp|rsync|curl|wget|ping|ip|ss|df|du|lsblk|ps|kill|pkill|dig|nslookup|traceroute|tracepath|git|python3|node|npm|git)\\b"],
      ["num", "\\b\\d+(?:\\.\\d+)?\\b"]
    ],
    python: [
      ["com", "#[^\\n]*"],
      ["str", "\"\"\"[\\s\\S]*?\"\"\"|'''[\\s\\S]*?'''|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'"],
      ["kw", "\\b(?:def|class|return|if|elif|else|for|while|in|not|and|or|is|import|from|as|try|except|finally|raise|with|pass|break|continue|lambda|yield|global|nonlocal|assert|del|async|await|match|case)\\b"],
      ["bool", "\\b(?:True|False|None)\\b"],
      ["fn", "\\b(?:print|len|range|open|int|str|float|list|dict|set|tuple|enumerate|zip|sum|min|max|sorted|isinstance|type|input|super|repr|format)\\b"],
      ["num", "\\b\\d+(?:\\.\\d+)?\\b"]
    ],
    sql: [
      ["com", "--[^\\n]*|/\\*[\\s\\S]*?\\*/"],
      ["str", "'(?:''|[^'])*'"],
      ["kw", "\\b(?:SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|ALTER|DROP|TABLE|INDEX|VIEW|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|CROSS|ON|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|DISTINCT|AS|AND|OR|NOT|NULL|IS|IN|BETWEEN|LIKE|EXISTS|UNION|ALL|CASE|WHEN|THEN|ELSE|END|PRIMARY|FOREIGN|KEY|REFERENCES|DEFAULT|AUTOINCREMENT|AUTO_INCREMENT|BEGIN|COMMIT|ROLLBACK|TRANSACTION|EXPLAIN|ANALYZE|PRAGMA|INTEGER|TEXT|REAL|BLOB|VARCHAR|CHAR|BOOLEAN|DATE|DATETIME|TIMESTAMP)\\b"],
      ["num", "\\b\\d+(?:\\.\\d+)?\\b"],
      ["prop", '"(?:[^"]|"")*"|`[^`]*`']
    ],
    js: [
      ["com", "//[^\\n]*|/\\*[\\s\\S]*?\\*/"],
      ["str", "`(?:\\\\.|[^`\\\\])*`|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'"],
      ["kw", "\\b(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|super|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|delete|void|yield|static|get|set)\\b"],
      ["bool", "\\b(?:true|false|null|undefined|NaN|Infinity)\\b"],
      ["fn", "\\b[A-Za-z_$][A-Za-z0-9_$]*(?=\\s*\\()"],
      ["num", "\\b\\d+(?:\\.\\d+)?\\b"]
    ],
    json: [
      ["prop", '"(?:\\\\.|[^"\\\\])*"(?=\\s*:)'],
      ["str", '"(?:\\\\.|[^"\\\\])*"'],
      ["bool", "\\b(?:true|false|null)\\b"],
      ["num", "-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b"]
    ],
    html: [
      ["com", "<!--[\\s\\S]*?-->"],
      ["com", "<!DOCTYPE[^>]*>"],
      ["tag", "</?[A-Za-z][A-Za-z0-9:-]*"],
      ["attr", "[A-Za-z_:][-A-Za-z0-9_:.]*(?=\\s*=)"],
      ["str", "\"[^\"]*\"|'[^']*'"],
      ["punct", "/?>"]
    ],
    css: [
      ["com", "/\\*[\\s\\S]*?\\*/"],
      ["str", "\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'"],
      ["kw", "@[A-Za-z-]+"],
      ["prop", "[-A-Za-z]+(?=\\s*:)"],
      ["num", "\\b\\d+(?:\\.\\d+)?(?:px|rem|em|ex|ch|vh|vw|vmin|vmax|%|s|ms|deg|fr)?\\b"],
      ["var", "--[A-Za-z0-9-]+"]
    ],
    text: []
  };

  var aliases = {
    sh: "bash", shell: "bash", console: "bash", zsh: "bash",
    py: "python", python3: "python",
    javascript: "js", jsx: "js", mjs: "js", ts: "js", typescript: "js",
    sqlite: "sql", mysql: "sql", postgresql: "sql", psql: "sql",
    xml: "html", svg: "html",
    scss: "css",
    plaintext: "text", txt: "text", output: "text", diff: "text"
  };

  function compile(lang) {
    var list = rules[lang];
    if (!list || !list.length) return null;
    var source = list.map(function (r) { return "(" + r[1] + ")"; }).join("|");
    return new RegExp(source, "gi");
  }

  var compiled = {};

  function highlight(code, lang) {
    var key = (aliases[String(lang || "").toLowerCase()] || String(lang || "").toLowerCase());
    var list = rules[key];
    if (!list || !list.length) return escapeHtml(code);

    if (!compiled[key]) compiled[key] = compile(key);
    var regex = compiled[key];
    if (!regex) return escapeHtml(code);

    var source = String(code);
    var out = "";
    var last = 0;
    var match;
    regex.lastIndex = 0;

    while ((match = regex.exec(source)) !== null) {
      if (match[0] === "") { regex.lastIndex++; continue; }
      out += escapeHtml(source.slice(last, match.index));
      var type = "tok-punct";
      for (var i = 1; i < match.length; i++) {
        if (match[i] !== undefined) {
          type = "tok-" + list[i - 1][0];
          break;
        }
      }
      out += '<span class="' + type + '">' + escapeHtml(match[0]) + "</span>";
      last = match.index + match[0].length;
    }
    out += escapeHtml(source.slice(last));
    return out;
  }

  window.DevVault = window.DevVault || {};
  window.DevVault.highlight = highlight;
  window.DevVault.escapeHtml = escapeHtml;
})();
