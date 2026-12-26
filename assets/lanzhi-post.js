/* 蓝纸文章页 & 子页公共交互：进度条 / 主题同步 / Giscus / 已阅邮戳 / 目录 / 代码复制 */
(function () {
  "use strict";

  var root = document.documentElement;
  var nav = document.getElementById("nav");
  var bar = document.getElementById("progress");

  /* 1. 顶栏滚动加深 + 阅读进度条 */
  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle("scrolled", y > 24);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, Math.max(0, (y / h) * 100)) : 0) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* 2. 主题切换（与根站 / 和主页共用 localStorage("theme")，同步 meta 与 Giscus） */
  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }
  var tt = document.getElementById("theme-toggle");
  function syncThemeMeta(theme) {
    if (tt) {
      tt.title = theme === "dark" ? "切换浅色模式" : "切换深色模式";
      tt.setAttribute("aria-label", tt.title);
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#14130f" : "#f4f2ec");
  }
  syncThemeMeta(currentTheme());

  if (tt) {
    tt.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      syncThemeMeta(next);
      var frame = document.querySelector("iframe.giscus-frame");
      if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage(
          { giscus: { setConfig: { theme: next === "dark" ? "noborder_dark" : "noborder_light" } } },
          "https://giscus.app"
        );
      }
    });
  }

  /* 3. Giscus 评论区（统一正确仓库 ID 与 General 分类） */
  var mount = document.getElementById("giscus-mount");
  if (mount) {
    var s = document.createElement("script");
    s.src = "https://giscus.app/client.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.setAttribute("data-repo", "Batianxieshen1/blog");
    s.setAttribute("data-repo-id", "R_kgDOUvGydw");
    s.setAttribute("data-category", "General");
    s.setAttribute("data-category-id", "DIC_kwDOUvGyd84DGj1s");
    s.setAttribute("data-mapping", "pathname");
    s.setAttribute("data-strict", "0");
    s.setAttribute("data-reactions-enabled", "1");
    s.setAttribute("data-emit-metadata", "0");
    s.setAttribute("data-input-position", "top");
    s.setAttribute("data-theme", currentTheme() === "dark" ? "noborder_dark" : "noborder_light");
    s.setAttribute("data-lang", "zh-CN");
    s.setAttribute("data-loading", "lazy");
    mount.appendChild(s);
  }

  /* 4. 读到文末盖「已阅」小章（主页札记行会点亮） */
  var postId = document.body.getAttribute("data-post");
  if (postId) {
    var readKey = "lz-read-" + postId;
    var marked = false;
    try { marked = localStorage.getItem(readKey) === "1"; } catch (e) {}
    function markRead() {
      if (marked) return;
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 80) {
        marked = true;
        try { localStorage.setItem(readKey, "1"); } catch (e) {}
        window.removeEventListener("scroll", markRead);
      }
    }
    if (!marked) {
      window.addEventListener("scroll", markRead, { passive: true });
      markRead();
    }
  }

  /* 5. 自动生成章节目录（安全 DOM 构建，零 innerHTML） */
  var article = document.querySelector("article");
  if (article) {
    var headings = article.querySelectorAll("h2");
    if (headings.length >= 2) {
      var toc = document.createElement("nav");
      toc.className = "post-toc";
      toc.setAttribute("aria-label", "文章目录");
      var label = document.createElement("div");
      label.className = "toc-label";
      label.textContent = "目录 · CONTENTS";
      var ul = document.createElement("ul");
      ul.className = "toc-list";
      headings.forEach(function (h, idx) {
        if (!h.id) h.id = "sec-" + (idx + 1);
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = "#" + h.id;
        var noEl = h.querySelector(".no");
        var labelText = h.textContent.replace(/\s+/g, " ").trim();
        if (noEl) {
          var noTxt = noEl.textContent.trim();
          var restTxt = labelText.indexOf(noTxt) === 0 ? labelText.slice(noTxt.length).trim() : labelText;
          labelText = noTxt + " · " + restTxt;
        }
        a.textContent = labelText;
        li.appendChild(a);
        ul.appendChild(li);
      });
      toc.appendChild(label);
      toc.appendChild(ul);
      article.parentNode.insertBefore(toc, article);
    }

    /* 6. 代码块一键复制 */
    article.querySelectorAll("pre").forEach(function (pre) {
      var wrap = document.createElement("div");
      wrap.className = "code-wrap";
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = "复制";
      btn.addEventListener("click", function () {
        var text = pre.textContent || "";
        var done = function () {
          btn.textContent = "已复制 ✓";
          setTimeout(function () { btn.textContent = "复制"; }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(fallbackCopy);
        } else {
          fallbackCopy();
        }
        function fallbackCopy() {
          try {
            var ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            done();
          } catch (e) {}
        }
      });
      wrap.appendChild(btn);
    });
  }
})();
