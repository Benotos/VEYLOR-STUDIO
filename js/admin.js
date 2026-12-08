(function () {
  var OWNER = "Benotos";
  var REPO = "VEYLOR-STUDIO";
  var BRANCH = "main";
  var TOKEN_KEY = "veylor.admin.token";
  var API = "https://api.github.com";
  var MAX_WIDTH = 1800;

  var token = "";
  var pieces = [];
  var savedPieces = [];
  var headSha = "";
  var treeSha = "";
  var newFiles = {};
  var deletePaths = [];
  var selectedSrc = "";
  var view = "all";
  var query = "";
  var saving = false;

  var statusEl = document.getElementById("status");
  var gate = document.getElementById("gate");
  var studio = document.getElementById("studio");
  var grid = document.getElementById("admin-grid");
  var editor = document.getElementById("editor");
  var saveBtn = document.getElementById("save");
  var who = document.getElementById("who");
  var forgetBtn = document.getElementById("forget");
  var groupList = document.getElementById("group-list");

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function setStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.classList.toggle("is-ok", kind === "ok");
    statusEl.classList.toggle("is-bad", kind === "bad");
  }

  function safeError(text) {
    return String(text || "GitHub request failed").replace(/github_pat_[A-Za-z0-9_]+/g, "[token]").slice(0, 320);
  }

  function repoPath(path) {
    if (!path || typeof path !== "string") return "";
    if (path.indexOf("..") !== -1 || path.charAt(0) === "/" || path.indexOf("\\") !== -1) return "";
    return path;
  }

  function artPath(path) {
    path = repoPath(path);
    return path.indexOf("images/art/") === 0 ? path : "";
  }

  function gh(path, options) {
    options = options || {};
    var headers = {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (options.body) headers["Content-Type"] = "application/json";
    return fetch(API + path, {
      method: options.method || "GET",
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(function (res) {
      if (res.status === 204) return null;
      return res.text().then(function (text) {
        var data = null;
        if (text) {
          try { data = JSON.parse(text); }
          catch (err) { data = { message: text.slice(0, 200) }; }
        }
        if (!res.ok) {
          var message = data && data.message ? data.message : res.statusText;
          var error = new Error(safeError(message));
          error.status = res.status;
          throw error;
        }
        return data;
      });
    });
  }

  function decodeBase64Utf8(b64) {
    var clean = String(b64 || "").replace(/\s/g, "");
    var bin = atob(clean);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function utf8ToBase64(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function publicCopy(piece) {
    var copy = {};
    Object.keys(piece).forEach(function (key) {
      if (key.charAt(0) === "_") return;
      if (piece[key] === undefined || piece[key] === "") return;
      copy[key] = piece[key];
    });
    if (!copy.hidden) delete copy.hidden;
    return copy;
  }

  function serialize(list) {
    return JSON.stringify(list.map(publicCopy), null, 2) + "\n";
  }

  function dirty() {
    return serialize(pieces) !== serialize(savedPieces) || Object.keys(newFiles).length > 0 || deletePaths.length > 0;
  }

  function refreshSave() {
    var pending = dirty();
    saveBtn.disabled = saving || !pending || !token;
    var hiddenCount = pieces.filter(function (piece) { return piece.hidden; }).length;
    var noun = pieces.length === 1 ? "piece" : "pieces";
    var line = pieces.length + " " + noun + " · " + hiddenCount + " hidden";
    if (saving) line += " · Saving…";
    else if (pending) line += " · Unsaved changes";
    if (!statusEl.classList.contains("is-ok") && !statusEl.classList.contains("is-bad")) setStatus(line, "");
    else if (pending && !saving) setStatus(line, "");
  }

  function slug(title) {
    var base = String(title || "piece").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
    return (base || "piece") + "-" + Math.random().toString(36).slice(2, 6);
  }

  function findPiece(src) {
    for (var i = 0; i < pieces.length; i++) {
      if (pieces[i].src === src) return pieces[i];
    }
    return null;
  }

  function groups() {
    var list = [];
    pieces.forEach(function (piece) {
      var group = piece.group || "Studio";
      if (list.indexOf(group) === -1) list.push(group);
    });
    list.sort();
    return list;
  }

  function fillGroups() {
    groupList.innerHTML = groups().map(function (group) {
      return "<option value=\"" + esc(group) + "\"></option>";
    }).join("");
  }

  function visiblePieces() {
    var q = query.trim().toLowerCase();
    return pieces.filter(function (piece) {
      if (view === "hidden" && !piece.hidden) return false;
      if (view === "visible" && piece.hidden) return false;
      if (!q) return true;
      return String(piece.title || "").toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderGrid() {
    var shown = visiblePieces();
    if (!shown.length) {
      grid.innerHTML = "<p class=\"empty\">Nothing in this view.</p>";
      return;
    }
    grid.innerHTML = shown.map(function (piece) {
      var src = piece._localUrl || piece.src;
      var flags = "";
      if (piece.hidden) flags += "<small class=\"badge-hide\">HIDDEN</small>";
      if (piece._new) flags += "<small>NEW</small>";
      return (
        "<button type=\"button\" class=\"admin-card" + (piece.src === selectedSrc ? " is-selected" : "") + (piece.hidden ? " is-hidden" : "") + "\" data-src=\"" + esc(piece.src) + "\">" +
          "<img src=\"" + esc(src) + "\" alt=\"\" width=\"" + Number(piece.width || 800) + "\" height=\"" + Number(piece.height || 800) + "\" loading=\"lazy\">" +
          "<span class=\"cap\"><span>" + esc(piece.title || "Untitled") + "</span>" + flags + "</span>" +
        "</button>"
      );
    }).join("");
  }

  function renderEditor() {
    var piece = findPiece(selectedSrc);
    editor.classList.toggle("is-open", !!piece);
    if (!piece) {
      editor.innerHTML = "<p class=\"admin-editor-empty\">Select a piece to edit the title, category, or year, or to hide or delete it.</p>";
      return;
    }
    var preview = piece._localUrl || piece.src;
    editor.innerHTML = (
      "<img src=\"" + esc(preview) + "\" alt=\"\">" +
      "<h2>" + esc(piece.title || "Untitled") + "</h2>" +
      "<form id=\"edit-form\">" +
        "<div class=\"field field-title\">" +
          "<label for=\"edit-title\">Title</label>" +
          "<input id=\"edit-title\" type=\"text\" value=\"" + esc(piece.title || "") + "\" autocomplete=\"off\">" +
        "</div>" +
        "<div class=\"field\">" +
          "<label for=\"edit-group\">Category</label>" +
          "<input id=\"edit-group\" type=\"text\" value=\"" + esc(piece.group || "") + "\" list=\"group-list\" autocomplete=\"off\">" +
        "</div>" +
        "<div class=\"field\">" +
          "<label for=\"edit-year\">Year</label>" +
          "<input id=\"edit-year\" type=\"text\" inputmode=\"numeric\" value=\"" + esc(piece.year || "") + "\" placeholder=\"2024\" autocomplete=\"off\">" +
        "</div>" +
        "<div class=\"admin-editor-actions\">" +
          "<button class=\"btn btn-ghost\" id=\"toggle-hide\" type=\"button\">" + (piece.hidden ? "Unhide" : "Hide") + "</button>" +
          "<button class=\"btn btn-danger\" id=\"delete-piece\" type=\"button\">Delete permanently</button>" +
        "</div>" +
      "</form>"
    );
    document.getElementById("edit-title").addEventListener("input", function (event) {
      piece.title = event.target.value;
      if (piece._new) piece.alt = event.target.value || "Artwork";
      editor.querySelector("h2").textContent = piece.title || "Untitled";
      var card = grid.querySelector("[data-src=\"" + CSS.escape(piece.src) + "\"] .cap span");
      if (card) card.textContent = piece.title || "Untitled";
      refreshSave();
    });
    document.getElementById("edit-group").addEventListener("input", function (event) {
      piece.group = event.target.value.trim() || "Commissions";
      fillGroups();
      refreshSave();
    });
    document.getElementById("edit-year").addEventListener("input", function (event) {
      var year = event.target.value.trim();
      if (year) piece.year = year;
      else delete piece.year;
      refreshSave();
    });
    document.getElementById("toggle-hide").addEventListener("click", function () {
      if (piece.hidden) delete piece.hidden;
      else piece.hidden = true;
      renderEditor();
      renderGrid();
      refreshSave();
    });
    document.getElementById("delete-piece").addEventListener("click", function () {
      var name = piece.title || piece.src;
      var ok = window.confirm("Delete “" + name + "” permanently? The image file is removed from the repo on the next save.");
      if (!ok) return;
      removePiece(piece);
    });
  }

  function removePiece(piece) {
    if (piece._new) {
      delete newFiles[piece.src];
      if (piece._localUrl) URL.revokeObjectURL(piece._localUrl);
    } else {
      [piece.src, piece.original].forEach(function (path) {
        var safe = artPath(path);
        if (safe && deletePaths.indexOf(safe) === -1) deletePaths.push(safe);
      });
    }
    pieces = pieces.filter(function (item) { return item !== piece; });
    if (selectedSrc === piece.src) selectedSrc = "";
    fillGroups();
    renderGrid();
    renderEditor();
    refreshSave();
  }

  function select(src) {
    selectedSrc = src;
    renderGrid();
    renderEditor();
    if (window.matchMedia("(max-width: 979px)").matches) {
      editor.scrollIntoView({ block: "nearest" });
    }
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var data = String(reader.result);
        resolve(data.slice(data.indexOf(",") + 1));
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function compress(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var image = new Image();
      image.onload = function () {
        var scale = Math.min(1, MAX_WIDTH / image.naturalWidth);
        var width = Math.max(2, Math.round(image.naturalWidth * scale));
        var height = Math.max(2, Math.round(image.naturalHeight * scale));
        var canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#080808";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(image, 0, 0, width, height);
        canvas.toBlob(function (blob) {
          URL.revokeObjectURL(url);
          if (!blob) {
            reject(new Error("Could not compress " + file.name));
            return;
          }
          resolve({ blob: blob, width: width, height: height });
        }, "image/jpeg", 0.82);
      };
      image.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Could not read " + file.name));
      };
      image.src = url;
    });
  }

  function titleFromFile(file) {
    var name = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    return name || "Untitled";
  }

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []).filter(function (file) {
      return /^image\//.test(file.type);
    });
    if (!files.length) {
      setStatus("Choose image files.", "bad");
      return;
    }
    var category = document.getElementById("default-group").value.trim() || "Commissions";
    setStatus("Preparing " + files.length + (files.length === 1 ? " image…" : " images…"), "");
    var chain = Promise.resolve();
    files.forEach(function (file) {
      chain = chain.then(function () {
        return compress(file).then(function (result) {
          return blobToBase64(result.blob).then(function (base64) {
            var title = titleFromFile(file);
            var path = "images/art/display/" + slug(title) + ".jpg";
            var piece = {
              src: path,
              alt: title,
              title: title,
              meta: "Added from the admin page",
              group: category,
              width: result.width,
              height: result.height,
              wide: result.width / result.height >= 1.8,
              feature: false,
              _new: true,
              _localUrl: URL.createObjectURL(result.blob)
            };
            newFiles[path] = base64;
            pieces.unshift(piece);
            selectedSrc = path;
          });
        });
      });
    });
    chain.then(function () {
      fillGroups();
      renderGrid();
      renderEditor();
      refreshSave();
      setStatus(files.length + (files.length === 1 ? " image ready." : " images ready.") + " Save to commit.", "");
    }).catch(function (error) {
      setStatus(safeError(error.message), "bad");
    });
  }

  function loadHead() {
    return gh("/repos/" + OWNER + "/" + REPO + "/git/ref/heads/" + BRANCH).then(function (ref) {
      headSha = ref.object.sha;
      return gh("/repos/" + OWNER + "/" + REPO + "/git/commits/" + headSha);
    }).then(function (commit) {
      treeSha = commit.tree.sha;
    });
  }

  function loadGallery() {
    return gh("/repos/" + OWNER + "/" + REPO + "/contents/data/gallery.json?ref=" + encodeURIComponent(BRANCH)).then(function (file) {
      if (file.content) return decodeBase64Utf8(file.content);
      if (!file.download_url) throw new Error("gallery.json has no content.");
      return fetch(file.download_url).then(function (res) {
        if (!res.ok) throw new Error("Could not download gallery.json");
        return res.text();
      });
    }).then(function (text) {
      var data = JSON.parse(text);
      if (!Array.isArray(data)) throw new Error("gallery.json is not a list.");
      pieces = data;
      savedPieces = JSON.parse(JSON.stringify(data));
      newFiles = {};
      deletePaths = [];
      selectedSrc = "";
    });
  }

  function connect(nextToken) {
    token = String(nextToken || "").trim();
    if (!token) {
      setStatus("Paste a token first.", "bad");
      return;
    }
    setStatus("Checking the token against Benotos/VEYLOR-STUDIO…", "");
    gh("/repos/" + OWNER + "/" + REPO).then(function (repo) {
      if (repo.permissions && repo.permissions.push === false) {
        throw new Error("That token can read the repo but cannot write to it.");
      }
      return loadHead().then(loadGallery);
    }).then(function () {
      localStorage.setItem(TOKEN_KEY, token);
      gate.hidden = true;
      studio.hidden = false;
      forgetBtn.hidden = false;
      who.textContent = "Connected to " + OWNER + "/" + REPO;
      fillGroups();
      renderGrid();
      renderEditor();
      refreshSave();
      setStatus(pieces.length + " pieces loaded from main. Changes stay in this browser until you save.", "");
    }).catch(function (error) {
      token = "";
      var hint = error.status === 401 ? "GitHub refused that token." : safeError(error.message);
      setStatus(hint, "bad");
    });
  }

  function summarize() {
    var before = {};
    var after = {};
    savedPieces.forEach(function (piece) { before[piece.src] = piece; });
    pieces.forEach(function (piece) { after[piece.src] = piece; });
    var added = 0;
    var removed = 0;
    var hidden = 0;
    var unhidden = 0;
    var edited = 0;
    pieces.forEach(function (piece) {
      var old = before[piece.src];
      if (!old) {
        added += 1;
        return;
      }
      if (!old.hidden && piece.hidden) hidden += 1;
      if (old.hidden && !piece.hidden) unhidden += 1;
      var same = old.title === piece.title && (old.group || "") === (piece.group || "") && (old.year || "") === (piece.year || "");
      if (!same) edited += 1;
    });
    savedPieces.forEach(function (piece) {
      if (!after[piece.src]) removed += 1;
    });
    var parts = [];
    if (added) parts.push("add " + added);
    if (hidden) parts.push("hide " + hidden);
    if (unhidden) parts.push("unhide " + unhidden);
    if (edited) parts.push("edit " + edited);
    if (removed) parts.push("delete " + removed);
    var line = "Update the gallery from the admin page";
    if (parts.length) line += ": " + parts.join(", ");
    return line + ".";
  }

  function createBlob(base64) {
    return gh("/repos/" + OWNER + "/" + REPO + "/git/blobs", {
      method: "POST",
      body: { content: base64, encoding: "base64" }
    });
  }

  function save() {
    if (saving || !dirty()) return;
    saving = true;
    refreshSave();
    setStatus("Saving one commit to main…", "");
    var message = summarize();
    var galleryBody = serialize(pieces);
    gh("/repos/" + OWNER + "/" + REPO + "/git/ref/heads/" + BRANCH).then(function (ref) {
      if (ref.object.sha !== headSha) {
        throw new Error("Main changed while this page was open. Reload, then save again.");
      }
      var jobs = [{ path: "data/gallery.json", content: utf8ToBase64(galleryBody) }];
      Object.keys(newFiles).forEach(function (path) {
        jobs.push({ path: path, content: newFiles[path] });
      });
      var created = [];
      var chain = Promise.resolve();
      jobs.forEach(function (job, index) {
        chain = chain.then(function () {
          setStatus("Uploading " + (index + 1) + " of " + jobs.length + "…", "");
          return createBlob(job.content).then(function (blob) {
            created.push({ path: job.path, sha: blob.sha });
          });
        });
      });
      return chain.then(function () { return created; });
    }).then(function (created) {
      var tree = created.map(function (item) {
        return { path: item.path, mode: "100644", type: "blob", sha: item.sha };
      });
      deletePaths.forEach(function (path) {
        if (newFiles[path]) return;
        tree.push({ path: path, mode: "100644", type: "blob", sha: null });
      });
      return gh("/repos/" + OWNER + "/" + REPO + "/git/trees", {
        method: "POST",
        body: { base_tree: treeSha, tree: tree }
      });
    }).then(function (tree) {
      return gh("/repos/" + OWNER + "/" + REPO + "/git/commits", {
        method: "POST",
        body: { message: message, tree: tree.sha, parents: [headSha] }
      });
    }).then(function (commit) {
      return gh("/repos/" + OWNER + "/" + REPO + "/git/refs/heads/" + BRANCH, {
        method: "PATCH",
        body: { sha: commit.sha, force: false }
      }).then(function () { return commit; });
    }).then(function (commit) {
      headSha = commit.sha;
      return gh("/repos/" + OWNER + "/" + REPO + "/git/commits/" + headSha).then(function (fresh) {
        treeSha = fresh.tree.sha;
        pieces.forEach(function (piece) { delete piece._new; });
        savedPieces = JSON.parse(JSON.stringify(pieces.map(publicCopy)));
        newFiles = {};
        deletePaths = [];
        saving = false;
        renderGrid();
        renderEditor();
        refreshSave();
        setStatus("Saved, will be live after deploy.", "ok");
      });
    }).catch(function (error) {
      saving = false;
      refreshSave();
      setStatus(safeError(error.message), "bad");
    });
  }

  document.getElementById("token-form").addEventListener("submit", function (event) {
    event.preventDefault();
    connect(document.getElementById("token").value);
    document.getElementById("token").value = "";
  });

  forgetBtn.addEventListener("click", function () {
    localStorage.removeItem(TOKEN_KEY);
    token = "";
    saveBtn.disabled = true;
    forgetBtn.hidden = true;
    who.textContent = "Not connected";
    studio.hidden = true;
    gate.hidden = false;
    setStatus("Token removed from this browser.", "");
  });

  saveBtn.addEventListener("click", save);

  grid.addEventListener("click", function (event) {
    var card = event.target.closest("[data-src]");
    if (!card) return;
    select(card.getAttribute("data-src"));
  });

  document.getElementById("view-filters").addEventListener("click", function (event) {
    var button = event.target.closest("button[data-view]");
    if (!button) return;
    view = button.getAttribute("data-view");
    document.querySelectorAll("#view-filters button").forEach(function (el) {
      el.setAttribute("aria-pressed", el === button ? "true" : "false");
    });
    renderGrid();
  });

  document.getElementById("search").addEventListener("input", function (event) {
    query = event.target.value;
    renderGrid();
  });

  var drop = document.getElementById("drop");
  drop.addEventListener("submit", function (event) { event.preventDefault(); });
  var fileInput = document.getElementById("files");
  fileInput.addEventListener("change", function () {
    addFiles(fileInput.files);
    fileInput.value = "";
  });
  ["dragenter", "dragover"].forEach(function (name) {
    drop.addEventListener(name, function (event) {
      event.preventDefault();
      drop.classList.add("is-over");
    });
  });
  ["dragleave", "drop"].forEach(function (name) {
    drop.addEventListener(name, function (event) {
      event.preventDefault();
      drop.classList.remove("is-over");
    });
  });
  drop.addEventListener("drop", function (event) {
    addFiles(event.dataTransfer.files);
  });

  window.addEventListener("beforeunload", function (event) {
    if (!dirty()) return;
    event.preventDefault();
    event.returnValue = "";
  });

  var stored = localStorage.getItem(TOKEN_KEY);
  if (stored) connect(stored);
})();
