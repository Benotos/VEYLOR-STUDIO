(function () {
  document.documentElement.classList.add("js");
  var state = {
    projects: [],
    gallery: [],
    category: "all",
    query: "",
    artIndex: 0
  };

  var labels = {
    product: "Product",
    launch: "Launch site",
    agent: "Agent",
    store: "Storefront"
  };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function safeUrl(url) {
    if (!url || typeof url !== "string") return "";
    try {
      var parsed = new URL(url);
      if (parsed.protocol !== "https:") return "";
      return parsed.href;
    } catch (err) {
      return "";
    }
  }

  function asset(path) {
    if (!path || typeof path !== "string") return "";
    if (path.indexOf("..") !== -1 || path.indexOf("://") !== -1) return "";
    return path;
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function pills(stack) {
    if (!stack || !stack.length) return "";
    return "<ul class=\"pills\">" + stack.map(function (item) {
      return "<li class=\"pill\">" + esc(item) + "</li>";
    }).join("") + "</ul>";
  }

  function links(project) {
    var repo = safeUrl(project.repoUrl);
    var live = safeUrl(project.liveUrl);
    var html = "";
    if (repo) html += "<a href=\"" + esc(repo) + "\" target=\"_blank\" rel=\"noopener noreferrer\">Repository</a>";
    if (live && project.status !== "archived") html += "<a href=\"" + esc(live) + "\" target=\"_blank\" rel=\"noopener noreferrer\">Live site</a>";
    return html;
  }

  function card(project, index) {
    var live = safeUrl(project.liveUrl);
    var repo = safeUrl(project.repoUrl);
    var href = live || repo;
    var preview = asset(project.preview);
    var media = preview
      ? "<img src=\"" + esc(preview) + "\" alt=\"\" loading=\"lazy\" width=\"1200\" height=\"750\">"
      : "";
    var mediaWrap = href
      ? "<a class=\"card-media\" href=\"" + esc(href) + "\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"" + esc(project.name) + " preview\">" + media + "</a>"
      : "<div class=\"card-media\">" + media + "</div>";
    var badges = "<span>" + esc(labels[project.category] || project.category || "Work") + "</span>";
    var right = "<span>" + esc(project.updated || "") + "</span>";
    if (project.status === "archived") right = "<span class=\"badge badge-arch\">ARCHIVED</span>" + right;
    if (project.fork) right = "<span class=\"badge badge-violet\">FORK</span>" + right;
    return (
      "<article class=\"card\">" +
        mediaWrap +
        "<div class=\"card-body\">" +
          "<div class=\"meta-row\">" + badges + "<span>" + right + "</span></div>" +
          "<h3>" + esc(project.name) + "</h3>" +
          "<p>" + esc(project.summary) + "</p>" +
          (project.note ? "<p class=\"note\">" + esc(project.note) + "</p>" : "") +
          pills(project.stack) +
          "<div class=\"card-links\">" + links(project) + "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function filtered() {
    var q = state.query.trim().toLowerCase();
    return state.projects.filter(function (project) {
      if (state.category !== "all" && project.category !== state.category) return false;
      if (!q) return true;
      var hay = [project.name, project.summary, project.note, (project.stack || []).join(" "), project.category]
        .join(" ")
        .toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderReel() {
    var root = document.getElementById("reel");
    if (!root) return;
    var art = state.gallery.filter(function (piece) { return piece.feature && asset(piece.src); }).map(function (piece) {
      return (
        "<a class=\"reel-card\" href=\"#gallery\">" +
          "<img src=\"" + esc(asset(piece.src)) + "\" alt=\"" + esc(piece.alt || piece.title) + "\" width=\"" + Number(piece.width || 640) + "\" height=\"" + Number(piece.height || 400) + "\" loading=\"lazy\" decoding=\"async\">" +
          "<span>" + esc(piece.title) + "</span>" +
        "</a>"
      );
    }).join("");
    var picks = state.projects.filter(function (project) {
      return project.preview && project.status !== "archived" && (project.featured || safeUrl(project.liveUrl));
    }).slice(0, 12);
    var cards = art + picks.map(function (project) {
      var href = safeUrl(project.liveUrl) || safeUrl(project.repoUrl) || "#projects";
      return (
        "<a class=\"reel-card\" href=\"" + esc(href) + "\"" + (href.indexOf("http") === 0 ? " target=\"_blank\" rel=\"noopener noreferrer\"" : "") + ">" +
          "<img src=\"" + esc(asset(project.preview)) + "\" alt=\"" + esc(project.name) + " preview\" width=\"640\" height=\"400\" loading=\"lazy\" decoding=\"async\">" +
          "<span>" + esc(project.name) + "</span>" +
        "</a>"
      );
    }).join("");
    root.innerHTML = "<div class=\"reel-track\"><div class=\"reel-set\">" + cards + "</div><div class=\"reel-set\" aria-hidden=\"true\" inert>" + cards + "</div></div>";
  }

  function renderGalleryFilters() {
    var bar = document.getElementById("gallery-filters");
    if (!bar) return;
    var groups = ["All"];
    state.gallery.forEach(function (piece) {
      var group = piece.group || "Studio";
      if (groups.indexOf(group) === -1) groups.push(group);
    });
    bar.innerHTML = groups.map(function (group, index) {
      return "<button type=\"button\" data-gallery=\"" + esc(group) + "\" aria-pressed=\"" + (index === 0 ? "true" : "false") + "\">" + esc(group) + "</button>";
    }).join("");
  }

  function renderFeatured() {
    var root = document.getElementById("featured");
    var picks = state.projects.filter(function (project) { return project.featured; });
    root.innerHTML = picks.map(card).join("");
  }

  function renderProjects() {
    var root = document.getElementById("project-grid");
    var items = filtered();
    var line = document.getElementById("result-line");
    line.textContent = items.length + " of " + state.projects.length + " builds";
    if (!items.length) {
      root.innerHTML = "<p class=\"empty\">Nothing in the index matches that filter. Clear the search or switch category.</p>";
      return;
    }
    root.innerHTML = items.map(card).join("");
  }

  function renderGallery() {
    var root = document.getElementById("gallery-grid");
    root.innerHTML = state.gallery.map(function (piece, index) {
      var src = asset(piece.src);
      return (
        "<button class=\"tile" + (piece.wide ? " wide" : "") + "\" type=\"button\" data-art-index=\"" + index + "\" data-group=\"" + esc(piece.group || "Studio") + "\">" +
          "<img src=\"" + esc(src) + "\" alt=\"" + esc(piece.alt || piece.title || "Artwork") + "\" width=\"" + Number(piece.width || 1200) + "\" height=\"" + Number(piece.height || 1200) + "\" loading=\"lazy\" decoding=\"async\">" +
          "<span class=\"cap\"><span>" + esc(piece.title || "Untitled") + "</span><small>" + pad(index + 1) + "</small></span>" +
        "</button>"
      );
    }).join("");
    root.querySelectorAll("[data-art-index]").forEach(function (button) {
      button.addEventListener("click", function () {
        openArt(Number(button.getAttribute("data-art-index")), button);
      });
    });
  }

  var dialog = document.getElementById("lightbox");
  var lightboxImage = document.getElementById("lightbox-image");
  var lightboxTitle = document.getElementById("lightbox-title");
  var lightboxMeta = document.getElementById("lightbox-meta");
  var lastTrigger = null;

  function renderArt() {
    var piece = state.gallery[state.artIndex];
    if (!piece) return;
    lightboxImage.src = asset(piece.src);
    lightboxImage.alt = piece.alt || piece.title || "Artwork";
    lightboxTitle.textContent = piece.title || "Untitled";
    var metaBits = [];
    if (piece.year) metaBits.push(String(piece.year));
    if (piece.meta) metaBits.push(piece.meta);
    lightboxMeta.textContent = metaBits.join("  ·  ") + "  ·  " + pad(state.artIndex + 1) + " / " + pad(state.gallery.length);
  }

  function openArt(index, trigger) {
    state.artIndex = index;
    lastTrigger = trigger || null;
    renderArt();
    if (!dialog.open) dialog.showModal();
  }

  function stepArt(delta) {
    if (!state.gallery.length) return;
    state.artIndex = (state.artIndex + delta + state.gallery.length) % state.gallery.length;
    renderArt();
  }

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function bindTilt(root) {
    if (!finePointer || reducedMotion) return;
    root.querySelectorAll(".card, .tile").forEach(function (el) {
      if (el.getAttribute("data-tilt")) return;
      el.setAttribute("data-tilt", "1");
      el.addEventListener("pointermove", function (event) {
        var rect = el.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - 0.5;
        var y = (event.clientY - rect.top) / rect.height - 0.5;
        el.style.transform = "rotateX(" + (-y * 5).toFixed(2) + "deg) rotateY(" + (x * 6).toFixed(2) + "deg)";
      });
      el.addEventListener("pointerleave", function () {
        el.style.transform = "";
      });
    });
  }

  function bindReveal() {
    var nodes = document.querySelectorAll(".reveal");
    if (reducedMotion || !("IntersectionObserver" in window)) {
      nodes.forEach(function (node) { node.classList.add("is-in"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
    nodes.forEach(function (node) { observer.observe(node); });
  }

  function bindChrome() {
    var toggle = document.getElementById("nav-toggle");
    var panel = document.getElementById("nav-panel");
    toggle.addEventListener("click", function () {
      var open = panel.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
    });
    panel.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        panel.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Menu";
      });
    });

    document.getElementById("filters").addEventListener("click", function (event) {
      var button = event.target.closest("button[data-filter]");
      if (!button) return;
      state.category = button.getAttribute("data-filter");
      document.querySelectorAll("#filters button").forEach(function (el) {
        el.setAttribute("aria-pressed", el === button ? "true" : "false");
      });
      renderProjects();
    });

    document.getElementById("search").addEventListener("input", function (event) {
      state.query = event.target.value;
      renderProjects();
      bindTilt(document.getElementById("project-grid"));
    });

    var galleryFilters = document.getElementById("gallery-filters");
    if (galleryFilters) {
      galleryFilters.addEventListener("click", function (event) {
        var button = event.target.closest("button[data-gallery]");
        if (!button) return;
        var group = button.getAttribute("data-gallery");
        galleryFilters.querySelectorAll("button").forEach(function (el) {
          el.setAttribute("aria-pressed", el === button ? "true" : "false");
        });
        document.querySelectorAll("#gallery-grid .tile").forEach(function (tile) {
          tile.hidden = group !== "All" && tile.getAttribute("data-group") !== group;
        });
      });
    }

    var hero = document.querySelector(".hero");
    if (hero && finePointer && !reducedMotion) {
      hero.addEventListener("pointermove", function (event) {
        var rect = hero.getBoundingClientRect();
        hero.style.setProperty("--mx", (event.clientX - rect.left) + "px");
        hero.style.setProperty("--my", (event.clientY - rect.top) + "px");
      });
    }

    var wordmark = document.querySelector(".wordmark");
    var egg = document.getElementById("egg");
    var eggClicks = 0;
    if (wordmark && egg) {
      wordmark.addEventListener("click", function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (wordmark.getAttribute("href") === "#top" && window.scrollY < 40) {
          eggClicks += 1;
          if (eggClicks >= 4) {
            eggClicks = 0;
            document.body.classList.add("egg");
            egg.hidden = false;
            window.setTimeout(function () { egg.hidden = true; }, reducedMotion ? 1600 : 2600);
          }
        }
      });
    }

    var swipeX = null;
    dialog.addEventListener("pointerdown", function (event) {
      if (event.target.closest("button")) return;
      swipeX = event.clientX;
    });
    dialog.addEventListener("pointerup", function (event) {
      if (swipeX == null) return;
      var delta = event.clientX - swipeX;
      swipeX = null;
      if (Math.abs(delta) > 48) stepArt(delta < 0 ? 1 : -1);
    });

    document.getElementById("lightbox-close").addEventListener("click", function () { dialog.close(); });
    document.getElementById("lightbox-prev").addEventListener("click", function () { stepArt(-1); });
    document.getElementById("lightbox-next").addEventListener("click", function () { stepArt(1); });
    dialog.addEventListener("close", function () {
      if (lastTrigger) lastTrigger.focus();
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    document.addEventListener("keydown", function (event) {
      if (!dialog.open) return;
      if (event.key === "ArrowRight") stepArt(1);
      if (event.key === "ArrowLeft") stepArt(-1);
    });
  }

  function clock() {
    var timeEl = document.getElementById("et-time");
    var dot = document.getElementById("status-dot");
    var text = document.getElementById("status-text");
    if (!timeEl) return;
    var now = new Date();
    timeEl.textContent = now.toLocaleTimeString("en-US", {
      timeZone: "America/New_York",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
    var hour = parseInt(now.toLocaleString("en-US", {
      timeZone: "America/New_York",
      hour: "numeric",
      hour12: false
    }), 10);
    var sleeping = hour >= 1 && hour < 11;
    dot.style.background = sleeping ? "#666" : "#c8f135";
    text.textContent = sleeping ? "currently sleeping" : "currently available";
  }

  function counts() {
    document.getElementById("project-count").textContent = String(state.projects.length);
    document.getElementById("art-count").textContent = String(state.gallery.length);
    var live = state.projects.filter(function (project) { return safeUrl(project.liveUrl); }).length;
    document.getElementById("live-count").textContent = String(live);
  }

  bindChrome();
  clock();
  setInterval(clock, 30000);

  Promise.all([
    fetch("data/projects.json").then(function (res) { if (!res.ok) throw new Error("projects"); return res.json(); }),
    fetch("data/gallery.json").then(function (res) { if (!res.ok) throw new Error("gallery"); return res.json(); })
  ]).then(function (payload) {
    state.projects = payload[0];
    state.gallery = payload[1].filter(function (piece) { return piece && !piece.hidden; });
    counts();
    renderReel();
    renderFeatured();
    renderProjects();
    renderGallery();
    renderGalleryFilters();
    bindTilt(document);
    bindReveal();
  }).catch(function () {
    document.getElementById("featured").innerHTML = "<p class=\"empty\">The project index could not be loaded. Check data/projects.json.</p>";
    document.getElementById("gallery-grid").innerHTML = "<p class=\"empty\">The gallery could not be loaded. Check data/gallery.json.</p>";
  });
})();
