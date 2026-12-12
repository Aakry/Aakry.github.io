/*
  Shared by every page: theme, language, windows, keyboard support and the contact form.
  Pages that build their content from data/*.json call window.Site.refresh() after rendering,
  so new elements get translated and new windows can be dragged.
*/
(function () {
  var root = document.documentElement;
  var desktop = document.getElementById("desktop");
  var themeToggle = document.getElementById("theme-toggle");
  var langToggle = document.getElementById("lang-toggle");
  var yearEl = document.getElementById("year");
  var notice = document.getElementById("notice");
  var noticeOk = document.getElementById("notice-ok");
  var topZ = 10;
  var currentLang = "en";

  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ===== Theme (light / dark) ===== */
  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
  }

  var savedTheme = null;
  try { savedTheme = localStorage.getItem("theme"); } catch (e) {}

  if (savedTheme === "light" || savedTheme === "dark") {
    applyTheme(savedTheme);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("dark");
  } else {
    applyTheme("light");
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  /* ===== Language (English / Turkish) =====
     Each element carries both languages, e.g. data-en="Notes" data-tr="Notlar".
     A ?lang=tr or ?lang=en link opens the page in that language, so either version can be shared. */
  function translate(scope, lang) {
    scope.querySelectorAll("[data-" + lang + "]").forEach(function (el) {
      el.textContent = el.getAttribute("data-" + lang);
    });
    scope.querySelectorAll("[data-" + lang + "-label]").forEach(function (el) {
      el.setAttribute("aria-label", el.getAttribute("data-" + lang + "-label"));
    });
    scope.querySelectorAll("[data-" + lang + "-placeholder]").forEach(function (el) {
      el.setAttribute("placeholder", el.getAttribute("data-" + lang + "-placeholder"));
    });
    scope.querySelectorAll("[data-" + lang + "-alt]").forEach(function (el) {
      el.setAttribute("alt", el.getAttribute("data-" + lang + "-alt"));
    });
  }

  function updateUrlLang(lang) {
    if (!window.history || !window.history.replaceState || !window.URL) return;
    try {
      var url = new URL(window.location.href);
      if (lang === "tr") url.searchParams.set("lang", "tr");
      else url.searchParams.delete("lang");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (e) {}
  }

  // Search engines see ?lang=tr as the Turkish page, so point its canonical link there
  function updateCanonical(lang) {
    var link = document.querySelector('link[rel="canonical"]');
    if (!link) return;
    var base = link.getAttribute("href").split("?")[0];
    link.setAttribute("href", lang === "tr" ? base + "?lang=tr" : base);
  }

  function setLanguage(lang, fromUser) {
    currentLang = lang;
    root.setAttribute("lang", lang);
    updateCanonical(lang);
    translate(document, lang);

    // The button shows the language you can switch TO
    if (langToggle) {
      langToggle.textContent = lang === "tr" ? "EN" : "TR";
      langToggle.setAttribute("aria-label", lang === "tr" ? "Dili İngilizce yap" : "Switch to Turkish");
    }

    if (fromUser) {
      try { localStorage.setItem("lang", lang); } catch (e) {}
      updateUrlLang(lang);
    }
  }

  var urlLang = null;
  try { urlLang = new URLSearchParams(window.location.search).get("lang"); } catch (e) {}
  var savedLang = null;
  try { savedLang = localStorage.getItem("lang"); } catch (e) {}
  var startLang = (urlLang === "tr" || urlLang === "en") ? urlLang :
    (savedLang === "tr" || savedLang === "en") ? savedLang :
    (navigator.language && navigator.language.toLowerCase().indexOf("tr") === 0 ? "tr" : "en");
  setLanguage(startLang, false);

  if (langToggle) {
    langToggle.addEventListener("click", function () {
      setLanguage(currentLang === "tr" ? "en" : "tr", true);
    });
  }

  /* ===== Windows ===== */
  function getWindow(id) {
    return document.querySelector('.window[data-id="' + id + '"]');
  }

  function bringToFront(win) {
    topZ += 1;
    win.style.zIndex = topZ;
  }

  function openWindow(id, opener) {
    var win = getWindow(id);
    if (!win) return;
    win.hidden = false;
    bringToFront(win);
    if (opener) win._opener = opener;
    // Move keyboard focus into the window so it can be read and closed with Escape
    if (!win.hasAttribute("tabindex")) win.setAttribute("tabindex", "-1");
    // On phones the windows are stacked in the page, so let the browser scroll to it
    win.focus({ preventScroll: !window.matchMedia("(max-width: 720px)").matches });
  }

  function closeWindow(win) {
    if (win.getAttribute("data-locked") === "true") {
      showNotice();
      return;
    }
    win.hidden = true;
    var opener = win._opener;
    win._opener = null;
    if (opener && document.body.contains(opener) && !opener.closest("[hidden]")) opener.focus();
  }

  function topOpenWindow() {
    var best = null;
    var bestZ = -1;
    document.querySelectorAll(".window:not([hidden])").forEach(function (win) {
      if (win.getAttribute("data-locked") === "true") return;
      var z = parseInt(win.style.zIndex, 10) || 0;
      if (z >= bestZ) { best = win; bestZ = z; }
    });
    return best;
  }

  // One listener for the whole page, so windows added later (from JSON data) work too
  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-open]");
    if (opener) {
      openWindow(opener.getAttribute("data-open"), opener);
      return;
    }
    var close = e.target.closest(".window button.close-btn");
    if (close) closeWindow(close.closest(".window"));
  });

  /* ===== Notice (home window close attempt) ===== */
  var noticeReturn = null;

  function showNotice() {
    if (!notice) return;
    noticeReturn = document.activeElement;
    notice.hidden = false;
    if (noticeOk) noticeOk.focus();
  }

  function hideNotice() {
    if (!notice) return;
    notice.hidden = true;
    if (noticeReturn && document.body.contains(noticeReturn)) noticeReturn.focus();
    noticeReturn = null;
  }

  if (noticeOk) noticeOk.addEventListener("click", hideNotice);
  if (notice) {
    notice.addEventListener("click", function (e) {
      if (e.target === notice) hideNotice();
    });
  }

  /* ===== Keyboard: Escape closes, Tab stays inside the notice ===== */
  function focusables(container) {
    return Array.prototype.filter.call(
      container.querySelectorAll('a[href], button:not([disabled]), input:not([type="hidden"]):not([tabindex="-1"]), select, textarea, [tabindex]:not([tabindex="-1"])'),
      function (el) { return !el.closest("[hidden]"); }
    );
  }

  document.addEventListener("keydown", function (e) {
    var noticeOpen = notice && !notice.hidden;

    if (e.key === "Escape") {
      if (noticeOpen) { hideNotice(); e.preventDefault(); return; }
      var win = topOpenWindow();
      if (win) { closeWindow(win); e.preventDefault(); }
      return;
    }

    if (e.key === "Tab" && noticeOpen) {
      var items = focusables(notice);
      if (!items.length) { e.preventDefault(); return; }
      var first = items[0];
      var last = items[items.length - 1];
      if (!notice.contains(document.activeElement)) { first.focus(); e.preventDefault(); }
      else if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    }
  });

  /* ===== Dragging (desktop only; phones stack the windows) ===== */
  var smallScreen = window.matchMedia("(max-width: 720px)");

  function initWindow(win) {
    if (win._ready) return;
    win._ready = true;

    // Clicking anywhere in a window brings it to the front
    win.addEventListener("pointerdown", function () { bringToFront(win); });

    var bar = win.querySelector(".window-bar");
    if (!bar) return;
    var drag = null;

    bar.addEventListener("pointerdown", function (e) {
      if (smallScreen.matches) return;
      if (e.target.closest(".close-btn, button, a")) return;

      // Switch from centered (transform) to plain pixel positioning before moving
      var rect = win.getBoundingClientRect();
      var isFixed = window.getComputedStyle(win).position === "fixed";
      var parentRect = isFixed || !desktop ? null : desktop.getBoundingClientRect();
      win.style.transform = "none";
      win.style.left = (rect.left - (parentRect ? parentRect.left : 0)) + "px";
      win.style.top = (rect.top - (parentRect ? parentRect.top : 0)) + "px";

      drag = {
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        fixed: isFixed || !desktop
      };

      win.classList.add("is-dragging");
      bar.setPointerCapture(e.pointerId);
      bringToFront(win);
      e.preventDefault();
    });

    bar.addEventListener("pointermove", function (e) {
      if (!drag) return;

      var parentRect = drag.fixed ? null : desktop.getBoundingClientRect();
      var newLeft = e.clientX - drag.offsetX - (parentRect ? parentRect.left : 0);
      var newTop = e.clientY - drag.offsetY - (parentRect ? parentRect.top : 0);

      // Keep the title bar inside the visible area
      var maxLeft = drag.fixed ? window.innerWidth - 60 : desktop.clientWidth - 60;
      var maxTop = drag.fixed ? window.innerHeight - 40 : desktop.clientHeight - 40;
      newLeft = Math.max(-win.offsetWidth + 80, Math.min(newLeft, maxLeft));
      newTop = Math.max(0, Math.min(newTop, maxTop));

      win.style.left = newLeft + "px";
      win.style.top = newTop + "px";
    });

    function endDrag(e) {
      if (!drag) return;
      win.classList.remove("is-dragging");
      try { bar.releasePointerCapture(e.pointerId); } catch (err) {}
      drag = null;
    }

    bar.addEventListener("pointerup", endDrag);
    bar.addEventListener("pointercancel", endDrag);
  }

  function initWindows() {
    document.querySelectorAll(".window").forEach(initWindow);
  }
  initWindows();

  /* ===== Contact form: send in the background and thank the sender on the page ===== */
  document.querySelectorAll("form.msg-form").forEach(function (form) {
    var ok = form.querySelector(".form-status-ok");
    var fail = form.querySelector(".form-status-error");
    var submit = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", function (e) {
      if (!window.fetch || !window.FormData) return; // very old browsers: normal form post
      e.preventDefault();
      if (ok) ok.hidden = true;
      if (fail) fail.hidden = true;
      if (submit) submit.disabled = true;

      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        form.reset();
        if (ok) { ok.hidden = false; ok.focus(); }
      }).catch(function () {
        if (fail) { fail.hidden = false; fail.focus(); }
      }).then(function () {
        if (submit) submit.disabled = false;
      });
    });
  });

  /* ===== Small helpers for pages that render from JSON ===== */
  window.Site = {
    lang: function () { return currentLang; },
    refresh: function (scope) {
      translate(scope || document, currentLang);
      initWindows();
    },
    openWindow: openWindow,
    closeWindow: closeWindow
  };
})();
