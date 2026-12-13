/*
  Builds the Pictures and FOODIKO pages from data/pictures.json and data/foods.json.
  To add a photo or a food, add an entry to the JSON file; nothing here needs to change.
*/
(function () {
  "use strict";

  /* ===== Small DOM helpers ===== */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      var value = attrs[key];
      if (value === null || value === undefined || value === false) return;
      if (key === "text") node.textContent = value;
      else if (key === "className") node.className = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    (children || []).forEach(function (child) {
      if (child) node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  // An element whose text follows the page language: { en: "...", tr: "..." } or a plain string
  function t(tag, value, attrs) {
    attrs = attrs || {};
    if (value && typeof value === "object") {
      attrs["data-en"] = value.en;
      attrs["data-tr"] = value.tr || value.en;
      attrs.text = value.en;
    } else {
      attrs.text = value || "";
    }
    return el(tag, attrs);
  }

  function joined(parts) {
    return {
      en: parts.map(function (p) { return typeof p === "object" ? p.en : p; }).join(""),
      tr: parts.map(function (p) { return typeof p === "object" ? (p.tr || p.en) : p; }).join("")
    };
  }

  function windowShell(id, title, extraClass) {
    var titleId = id + "-title";
    var body = el("div", { className: "window-body" });
    var win = el("section", {
      className: "window " + extraClass,
      "data-id": id,
      hidden: true,
      role: "dialog",
      "aria-labelledby": titleId
    }, [
      el("div", { className: "window-bar" }, [
        t("span", title, { className: "window-title" }),
        el("button", {
          className: "close-btn", type: "button",
          "aria-label": "Close window", "data-en-label": "Close window", "data-tr-label": "Pencereyi kapat",
          text: "×"
        })
      ]),
      body
    ]);
    return { win: win, body: body, titleId: titleId };
  }

  function fillSelect(select, items) {
    items.forEach(function (item) {
      select.appendChild(t("option", item.label, { value: item.value }));
    });
  }

  // Unique { value, label } pairs, sorted by the English label
  function uniqueOptions(list, getValue, getLabel) {
    var seen = {};
    var out = [];
    list.forEach(function (item) {
      var value = getValue(item);
      if (!value || seen[value]) return;
      seen[value] = true;
      out.push({ value: value, label: getLabel(item) });
    });
    return out.sort(function (a, b) {
      var la = typeof a.label === "object" ? a.label.en : a.label;
      var lb = typeof b.label === "object" ? b.label.en : b.label;
      return la.localeCompare(lb);
    });
  }

  function loadJson(url) {
    return fetch(url, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error(url + ": HTTP " + res.status);
      return res.json();
    });
  }

  function showLoadError(container) {
    container.appendChild(t("p", {
      en: "The content could not be loaded. Please refresh the page.",
      tr: "İçerik yüklenemedi. Lütfen sayfayı yenile."
    }, { className: "muted", role: "alert" }));
  }

  function param(name) {
    try { return new URLSearchParams(window.location.search).get(name); } catch (e) { return null; }
  }

  // Pre-select a filter from the address, e.g. pictures.html?trip=china-2026
  function presetSelect(select, name) {
    var value = param(name);
    if (!select || !value) return;
    Array.prototype.forEach.call(select.options, function (o) {
      if (o.value === value) select.value = value;
    });
  }

  function loadTrips() {
    return loadJson("data/trips.json").then(function (d) {
      var byId = {};
      (d.trips || []).forEach(function (trip) { byId[trip.id] = trip; });
      return { list: d.trips || [], byId: byId };
    }).catch(function () { return { list: [], byId: {} }; });
  }

  function tripLabel(trip) {
    return joined([trip.name, ", ", trip.period]);
  }

  function refresh(scope) {
    if (window.Site) window.Site.refresh(scope);
  }

  function isTyping(target) {
    return target && /^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName);
  }

  /* ===== Pictures ===== */
  function initPictures(grid) {
    var main = grid.closest("main");
    var search = document.getElementById("picture-search");
    var noResults = document.getElementById("picture-no-results");
    var filters = {
      country: document.getElementById("picture-country"),
      city: document.getElementById("picture-city"),
      location: document.getElementById("picture-location"),
      theme: document.getElementById("picture-theme"),
      trip: document.getElementById("picture-trip")
    };

    Promise.all([loadJson("data/pictures.json"), loadTrips()]).then(function (all) {
      var data = all[0];
      var trips = all[1];
      var themes = data.themes || {};
      var photos = data.photos || [];

      fillSelect(filters.country, uniqueOptions(photos, function (p) { return p.country.en; }, function (p) { return p.country; }));
      fillSelect(filters.city, uniqueOptions(photos, function (p) { return p.city.en; }, function (p) { return p.city; }));
      fillSelect(filters.location, uniqueOptions(photos, function (p) { return p.location.en; }, function (p) { return p.location; }));
      fillSelect(filters.theme, uniqueOptions(photos, function (p) { return p.theme; }, function (p) { return themes[p.theme] || p.theme; }));
      fillSelect(filters.trip, uniqueOptions(photos, function (p) { return trips.byId[p.trip] ? p.trip : null; }, function (p) { return tripLabel(trips.byId[p.trip]); }));

      photos.forEach(function (p) {
        var winId = "photo-" + p.id;
        var theme = themes[p.theme] || { en: p.theme, tr: p.theme };
        var where = joined([p.location, ", ", p.city, ", ", p.country]);
        var thumb = "images/pictures/" + (p.thumb || p.image + "-thumb") + ".webp";

        grid.appendChild(el("button", {
          className: "picture-card", type: "button", "data-open": winId,
          "data-country": p.country.en, "data-city": p.city.en,
          "data-location": p.location.en, "data-theme": p.theme, "data-trip": p.trip || ""
        }, [
          el("img", { src: thumb, alt: "", width: 250, height: 250, loading: "lazy", decoding: "async" }),
          el("span", { className: "picture-card-caption" }, [
            t("strong", p.title),
            t("span", joined([where, " · ", theme]))
          ])
        ]));

        var shell = windowShell(winId, p.title, "picture-win");
        var meta = el("dl", { className: "picture-metadata" });
        [
          [{ en: "Location", tr: "Konum" }, p.location],
          [{ en: "City", tr: "Şehir" }, p.city],
          [{ en: "Country", tr: "Ülke" }, p.country],
          [{ en: "Date", tr: "Tarih" }, p.date],
          [{ en: "Theme", tr: "Tema" }, theme],
          [{ en: "Trip", tr: "Gezi" }, trips.byId[p.trip] ? tripLabel(trips.byId[p.trip]) : null]
        ].forEach(function (row) {
          if (!row[1]) return;
          meta.appendChild(t("dt", row[0]));
          meta.appendChild(t("dd", row[1]));
        });

        shell.body.appendChild(t("h2", p.title, { id: shell.titleId }));
        shell.body.appendChild(el("img", {
          className: "picture-original",
          src: "images/pictures/" + p.image + ".webp",
          alt: p.alt || "", width: p.width, height: p.height, loading: "lazy", decoding: "async"
        }));
        shell.body.appendChild(meta);
        if (p.note) {
          shell.body.appendChild(t("h3", { en: "Comment", tr: "Yorum" }));
          shell.body.appendChild(t("p", p.note));
        }
        shell.body.appendChild(el("div", { className: "picture-nav" }, [
          t("button", { en: "← previous", tr: "← önceki" }, { className: "btn btn-alt", type: "button", "data-step": "-1" }),
          t("button", { en: "next →", tr: "sonraki →" }, { className: "btn btn-alt", type: "button", "data-step": "1" })
        ]));
        main.appendChild(shell.win);
      });

      var cards = grid.querySelectorAll(".picture-card");

      function applyFilters() {
        var query = search.value.trim().toLowerCase();
        var hasResults = false;
        cards.forEach(function (card) {
          var matches = (!query || card.textContent.toLowerCase().indexOf(query) !== -1) &&
            Object.keys(filters).every(function (key) {
              var value = filters[key].value;
              return !value || card.getAttribute("data-" + key) === value;
            });
          card.hidden = !matches;
          if (matches) hasResults = true;
        });
        noResults.hidden = hasResults;
      }

      search.addEventListener("input", applyFilters);
      Object.keys(filters).forEach(function (key) {
        filters[key].addEventListener("change", applyFilters);
      });

      // Previous / next among the photos that the filters show
      function step(fromWin, delta) {
        var visible = Array.prototype.filter.call(cards, function (c) { return !c.hidden; });
        if (!visible.length) return;
        var id = fromWin.getAttribute("data-id");
        var index = -1;
        visible.forEach(function (c, i) { if (c.getAttribute("data-open") === id) index = i; });
        var next = visible[(index + delta + visible.length) % visible.length];
        fromWin.hidden = true;
        window.Site.openWindow(next.getAttribute("data-open"), next);
      }

      main.addEventListener("click", function (e) {
        var btn = e.target.closest(".picture-nav [data-step]");
        if (btn) step(btn.closest(".window"), parseInt(btn.getAttribute("data-step"), 10));
      });

      document.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        if (isTyping(e.target)) return;
        var open = main.querySelector(".picture-win:not([hidden])");
        if (!open) return;
        step(open, e.key === "ArrowRight" ? 1 : -1);
        e.preventDefault();
      });

      refresh(main);

      // Links like pictures.html?trip=china-2026 or ?photo=oberalpsee
      Object.keys(filters).forEach(function (key) { presetSelect(filters[key], key); });
      applyFilters();
      var photo = param("photo");
      if (photo && document.querySelector('.window[data-id="photo-' + photo + '"]')) {
        window.Site.openWindow("photo-" + photo, grid.querySelector('[data-open="photo-' + photo + '"]'));
      }
    }).catch(function (err) {
      console.error(err);
      showLoadError(grid);
      refresh(grid);
    });
  }

  /* ===== FOODIKO ===== */
  function initFoodiko(page) {
    var search = document.getElementById("food-search");
    var country = document.getElementById("food-country");
    var place = document.getElementById("food-place");
    var noResults = document.getElementById("food-no-results");
    var cookButtons = page.querySelectorAll(".cook-btn");
    var viewButtons = page.querySelectorAll(".seg-btn[data-view]");
    var sections = page.querySelectorAll(".food-section");
    var activeCook = "others";

    // Grid / list switch: changes both sections at once
    viewButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var list = btn.getAttribute("data-view") === "list";
        page.querySelectorAll(".food-grid").forEach(function (g) { g.classList.toggle("is-list", list); });
        viewButtons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      });
    });

    var trip = document.getElementById("food-trip");

    Promise.all([loadJson("data/foods.json"), loadTrips()]).then(function (all) {
      var foods = all[0].foods || [];
      var trips = all[1];
      fillSelect(trip, uniqueOptions(foods, function (f) { return trips.byId[f.trip] ? f.trip : null; }, function (f) { return tripLabel(trips.byId[f.trip]); }));

      fillSelect(country, uniqueOptions(foods, function (f) { return f.country.en; }, function (f) { return f.country; }));
      fillSelect(place, uniqueOptions(foods, function (f) { return f.place; }, function (f) { return f.place; }));

      foods.forEach(function (f) {
        var winId = "food-" + f.id;
        var grid = page.querySelector('.food-section[data-section="' + f.cookedBy + '"] .food-grid');
        if (!grid) return;

        grid.appendChild(el("button", {
          className: "food-card", type: "button", "data-open": winId,
          "data-country": f.country.en, "data-place": f.place, "data-cooked-by": f.cookedBy, "data-trip": f.trip || ""
        }, [
          el("img", { src: "images/foodiko/" + f.image + "-thumb.webp", alt: "", width: 400, height: 220, loading: "lazy", decoding: "async" }),
          el("span", { className: "food-card-text" }, [
            el("span", { className: "card-place", lang: "en", text: f.place }),
            t("span", f.dish, { className: "card-food" }),
            t("span", f.country, { className: "card-country" })
          ])
        ]));

        var shell = windowShell(winId, f.dish, "food-win");
        shell.body.appendChild(el("h2", { id: shell.titleId }, [
          el("span", { className: "card-place", lang: "en", text: f.place }),
          " ",
          t("span", f.dish)
        ]));
        shell.body.appendChild(el("img", {
          className: "picture-original",
          src: "images/foodiko/" + f.image + ".webp",
          alt: f.alt || "", width: f.width, height: f.height, loading: "lazy", decoding: "async"
        }));
        if (f.note) {
          shell.body.appendChild(t("h3", { en: "Notes", tr: "Notlar" }));
          shell.body.appendChild(t("p", f.note));
        }
        page.appendChild(shell.win);
      });

      var cards = page.querySelectorAll(".food-card");

      function applyFilters() {
        var query = search.value.trim().toLowerCase();
        var hasResults = false;
        var activeHasCards = false;

        cards.forEach(function (card) {
          var inActive = card.getAttribute("data-cooked-by") === activeCook;
          if (inActive) activeHasCards = true;
          var matches = inActive &&
            (!query || card.textContent.toLowerCase().indexOf(query) !== -1) &&
            (!country.value || card.getAttribute("data-country") === country.value) &&
            (!place.value || card.getAttribute("data-place") === place.value) &&
            (!trip.value || card.getAttribute("data-trip") === trip.value);
          card.hidden = !matches;
          if (matches) hasResults = true;
        });

        sections.forEach(function (section) {
          section.hidden = section.getAttribute("data-section") !== activeCook;
          var empty = section.querySelector(".food-empty");
          if (empty) empty.hidden = !!section.querySelector(".food-card");
        });
        // An empty section shows its own "nothing here yet" line instead
        noResults.hidden = hasResults || !activeHasCards;
      }

      cookButtons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeCook = btn.getAttribute("data-cook");
          cookButtons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
          applyFilters();
        });
      });
      search.addEventListener("input", applyFilters);
      [country, place, trip].forEach(function (control) { control.addEventListener("change", applyFilters); });

      presetSelect(country, "country");
      presetSelect(place, "place");
      presetSelect(trip, "trip");
      applyFilters();
      refresh(page);
    }).catch(function (err) {
      console.error(err);
      showLoadError(page.querySelector(".food-section"));
      refresh(page);
    });
  }

  /* ===== Home page: "recently added" line and the Trips window ===== */
  function initHome(latest, tripList) {
    Promise.all([loadJson("data/pictures.json"), loadJson("data/foods.json"), loadTrips()]).then(function (all) {
      var photos = all[0].photos || [];
      var foods = all[1].foods || [];
      var trips = all[2];

      if (latest) {
        // The newest entry is the last one in each file
        var photo = photos[photos.length - 1];
        var food = foods[foods.length - 1];
        var parts = [t("span", { en: "New: ", tr: "Yeni: " })];
        if (photo) parts.push(el("a", { href: "pictures.html?photo=" + encodeURIComponent(photo.id) }, [t("span", photo.title)]));
        if (photo && food) parts.push(" · ");
        if (food) parts.push(el("a", { href: "foodiko.html" }, [t("span", food.dish)]));
        parts.push(" · ");
        parts.push(el("a", { href: "events.html" }, [t("span", { en: "Inclusive Metaverse Co-creation Lab", tr: "Inclusive Metaverse Co-creation Lab" })]));
        parts.forEach(function (p) { latest.appendChild(typeof p === "string" ? document.createTextNode(p) : p); });
        latest.hidden = false;
      }

      if (tripList) {
        trips.list.forEach(function (trip) {
          var nPhotos = photos.filter(function (p) { return p.trip === trip.id; }).length;
          var nFoods = foods.filter(function (f) { return f.trip === trip.id; }).length;
          var links = el("p", { className: "trip-links" }, [
            el("a", { href: "pictures.html?trip=" + encodeURIComponent(trip.id) }, [
              t("span", { en: nPhotos + " photos", tr: nPhotos + " fotoğraf" })
            ])
          ]);
          if (nFoods) {
            links.appendChild(document.createTextNode(" · "));
            links.appendChild(el("a", { href: "foodiko.html?trip=" + encodeURIComponent(trip.id) }, [
              t("span", { en: nFoods + (nFoods === 1 ? " food" : " foods"), tr: nFoods + " yemek" })
            ]));
          }
          tripList.appendChild(el("li", { className: "trip" }, [
            el("strong", {}, [t("span", trip.name)]),
            " ",
            t("span", trip.period, { className: "muted" }),
            t("p", trip.summary),
            links
          ]));
        });
      }
      refresh(document);
    }).catch(function (err) {
      console.error(err);
      if (tripList) showLoadError(tripList);
    });
  }

  var latestEl = document.getElementById("latest");
  var tripListEl = document.getElementById("trip-list");
  if (latestEl || tripListEl) initHome(latestEl, tripListEl);

  var pictureGrid = document.querySelector(".picture-grid");
  if (pictureGrid) initPictures(pictureGrid);

  var foodPage = document.querySelector(".food-desk");
  if (foodPage) initFoodiko(foodPage);
})();
