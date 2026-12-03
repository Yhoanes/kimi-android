/* Kimi Code for Android — WebView Compatibility Polyfills & Full Desktop-Parity Platform Bridge
 *
 * Exposes:
 *  1. window.kimiDesktop — native Kimi Code Desktop bridge consumed directly by Kimi's Vue 3 UI:
 *       - NativeTerminalBridge (createNativeTerminal, nativeTerminalInput, nativeTerminalResize,
 *         closeNativeTerminal, onNativeTerminalOutput, onNativeTerminalExit, inspectNativeTerminals)
 *         backed by authenticated WebSocket /api/android/pty + ARM64 node-pty bash!
 *       - showOpenDialog (Android SAF native directory picker via AndroidBridge)
 *       - openExternal (Android Chrome Custom Tabs via AndroidBridge)
 *       - writeClipboardText (Clipboard API + fallback)
 *       - UpdateBridge (getUpdateStatus, onUpdateStatus, checkForUpdates, downloadUpdate, installUpdate)
 *         wired live to AppUpdateManager (GitHub Releases OTA)
 *       - reportStartupMilestone('ui-ready') -> instant zero-flicker splash dismissal
 *       - Safe no-ops for Electron-only APIs (vibrancy, global shortcuts, menu bar, screenshots)
 *  2. window.__KM_ANDROID_PLATFORM__ — OLED Pure Black mode, native ARM64 MCP Plugins Marketplace,
 *     notifications, and host diagnostics.
 */
(function () {
  "use strict";

  // 0. Idempotent WebView Compatibility Polyfills (HarmonyOS / older Chromium WebView)
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.any !== "function") {
    AbortSignal.any = function (signals) {
      var controller = new AbortController();
      var list = Array.prototype.slice.call(signals || []);
      for (var i = 0; i < list.length; i++) {
        var sig = list[i];
        if (sig && sig.aborted) {
          controller.abort(sig.reason);
          return controller.signal;
        }
      }
      for (var j = 0; j < list.length; j++) {
        (function (s) {
          if (!s || typeof s.addEventListener !== "function") return;
          s.addEventListener("abort", function () {
            if (!controller.signal.aborted) controller.abort(s.reason);
          }, { once: true });
        })(list[j]);
      }
      return controller.signal;
    };
  }

  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout !== "function") {
    AbortSignal.timeout = function (ms) {
      var controller = new AbortController();
      setTimeout(function () {
        try {
          controller.abort(new DOMException("The operation timed out.", "TimeoutError"));
        } catch (_) {
          controller.abort();
        }
      }, ms);
      return controller.signal;
    };
  }

  if (typeof Promise !== "undefined" && typeof Promise.withResolvers !== "function") {
    Promise.withResolvers = function () {
      var resolve, reject;
      var promise = new Promise(function (res, rej) {
        resolve = res;
        reject = rej;
      });
      return { promise: promise, resolve: resolve, reject: reject };
    };
  }

  if (typeof Object.hasOwn !== "function") {
    Object.hasOwn = function (obj, prop) {
      return Object.prototype.hasOwnProperty.call(obj, prop);
    };
  }

  if (!Array.prototype.toSorted) {
    Object.defineProperty(Array.prototype, "toSorted", {
      value: function (compareFn) {
        var copy = Array.prototype.slice.call(this);
        return compareFn !== undefined ? copy.sort(compareFn) : copy.sort();
      },
      writable: true,
      configurable: true
    });
  }

  if (!Array.prototype.toReversed) {
    Object.defineProperty(Array.prototype, "toReversed", {
      value: function () {
        return Array.prototype.slice.call(this).reverse();
      },
      writable: true,
      configurable: true
    });
  }

  if (typeof window.crypto !== "undefined" && typeof window.crypto.randomUUID !== "function"
      && typeof window.crypto.getRandomValues === "function") {
    window.crypto.randomUUID = function () {
      var buf = new Uint8Array(16);
      window.crypto.getRandomValues(buf);
      buf[6] = (buf[6] & 0x0f) | 0x40;
      buf[8] = (buf[8] & 0x3f) | 0x80;
      var hex = [];
      for (var i = 0; i < 16; i++) hex.push((buf[i] + 0x100).toString(16).slice(1));
      return hex.slice(0, 4).join("") + "-" + hex.slice(4, 6).join("") + "-"
        + hex.slice(6, 8).join("") + "-" + hex.slice(8, 10).join("") + "-" + hex.slice(10, 16).join("");
    };
  }
})();

(function () {
  "use strict";

  // Pre-apply persisted locale & RTL direction (synced with Arabic) before Vue mounts to avoid layout flicker
  try {
    var savedLoc = localStorage.getItem("kimi-locale");
    if (!savedLoc && typeof navigator !== "undefined" && navigator.language) {
      var navLang = String(navigator.language).toLowerCase();
      if (navLang.indexOf("ar") === 0) savedLoc = "ar";
      else if (navLang.indexOf("es") === 0) savedLoc = "es";
      else if (navLang.indexOf("zh") === 0) savedLoc = "zh";
    }
    if (savedLoc && document.documentElement) {
      var isRtl = String(savedLoc).toLowerCase().indexOf("ar") === 0;
      document.documentElement.setAttribute("lang", savedLoc);
      document.documentElement.setAttribute("dir", isRtl ? "rtl" : "ltr");
      document.documentElement.dataset.dir = isRtl ? "rtl" : "ltr";
    }
  } catch (_) {}

  function getHost() {
    var h = window.Android || window.AndroidBridge || null;
    if (h && !window.AndroidBridge) {
      try { window.AndroidBridge = h; } catch (_) {}
    }
    return h;
  }

  if (window.__KM_ANDROID_BOOTED__ && getHost()) return;

  var BRIDGE_TOKEN = typeof window.__KM_BRIDGE_TOKEN__ === "string" ? window.__KM_BRIDGE_TOKEN__ : "";
  var SERVER_TOKEN = typeof window.__KM_SERVER_TOKEN__ === "string" ? window.__KM_SERVER_TOKEN__ : "";
  try { delete window.__KM_BRIDGE_TOKEN__; } catch (e) { window.__KM_BRIDGE_TOKEN__ = undefined; }
  try { delete window.__KM_SERVER_TOKEN__; } catch (e) { window.__KM_SERVER_TOKEN__ = undefined; }

  // Persist server bearer credential right away so Kimi's serverAuth.ts never prompts for a token
  if (SERVER_TOKEN) {
    try {
      localStorage.setItem(
        "kimi-web.server-credential",
        JSON.stringify({
          version: 1,
          credential: SERVER_TOKEN,
          expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
        })
      );
    } catch (_) {}
  }

  if (getHost()) {
    window.__KM_ANDROID_BOOTED__ = true;
  }

  // Unregister any stale ServiceWorker
  try {
    if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === "function") {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (r) { r.unregister(); });
      }).catch(function () {});
    }
  } catch (_) {}

  // 1. Pure Black (OLED) mode state & reactive subscribers
  var OLED_STORAGE_KEY = "km_android_oled_mode";
  var oledListeners = [];

  function isOledEnabled() {
    try { return localStorage.getItem(OLED_STORAGE_KEY) === "1"; } catch (_) { return false; }
  }

  function applyOledStyle() {
    var existing = document.getElementById("km-android-oled-css");
    if (!isOledEnabled()) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) return;
    var st = document.createElement("style");
    st.id = "km-android-oled-css";
    st.textContent = [
      ":root.dark, html[data-theme='dark'], html[data-color-scheme='dark'] {",
      "  --bg-primary: #000000 !important;",
      "  --bg-secondary: #050507 !important;",
      "  --bg-sidebar: #000000 !important;",
      "  --surface-primary: #000000 !important;",
      "  --surface-secondary: #0a0a0c !important;",
      "  --color-bg: #000000 !important;",
      "  --color-sidebar-bg: #000000 !important;",
      "}",
      "html.dark, html.dark body, html.dark #app, html[data-theme='dark'], html[data-theme='dark'] body, html[data-theme='dark'] #app, html[data-color-scheme='dark'], html[data-color-scheme='dark'] body, html[data-color-scheme='dark'] #app {",
      "  background: #000000 !important;",
      "}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }
  applyOledStyle();

  function setOledEnabled(enabled) {
    var next = Boolean(enabled);
    try {
      if (next) localStorage.setItem(OLED_STORAGE_KEY, "1");
      else localStorage.removeItem(OLED_STORAGE_KEY);
    } catch (_) {}
    applyOledStyle();
    lastVisual = "";
    syncTheme();
    oledListeners.forEach(function (fn) {
      try { fn(next); } catch (_) {}
    });
  }

  // 2. Async callback table for AndroidBridge worker methods
  var pendingCallbacks = Object.create(null);
  var pendingTimers = Object.create(null);
  var cbSeq = 0;

  function registerCb(prefix, timeoutMs, fn) {
    var id = (prefix || "km_cb_") + (++cbSeq) + "_" + Date.now();
    pendingCallbacks[id] = fn;
    pendingTimers[id] = setTimeout(function () {
      var expired = pendingCallbacks[id];
      delete pendingCallbacks[id];
      delete pendingTimers[id];
      if (expired) {
        try { expired({ ok: false, error: "timeout" }); } catch (_) {}
      }
    }, timeoutMs || 90000);
    return id;
  }

  function settleCb(cbId, payload) {
    var fn = pendingCallbacks[cbId];
    if (pendingTimers[cbId]) {
      clearTimeout(pendingTimers[cbId]);
      delete pendingTimers[cbId];
    }
    if (fn) {
      delete pendingCallbacks[cbId];
      fn(payload);
    }
  }

  window.__kmOnPluginOpDone = function (cbId, resJson) {
    var parsed = {};
    try {
      parsed = typeof resJson === "string" ? JSON.parse(resJson) : (resJson || {});
    } catch (_) {}
    settleCb(cbId, parsed);
  };

  window.__kmOnDirectoryPicked = function (cbId, pickedPath) {
    settleCb(cbId, typeof pickedPath === "string" ? pickedPath : "");
  };

  window.__kmOnUpdateCheckDone = function (cbId, resJson) {
    var parsed = { outcome: "latest" };
    try {
      parsed = typeof resJson === "string" ? JSON.parse(resJson) : (resJson || { outcome: "latest" });
    } catch (_) {}
    settleCb(cbId, parsed);
  };

  // 3. Native OTA Updater bridge mapped directly to Kimi Code's useUpdateStatus / UpdateIndicator.vue
  var latestRawUpdateState = null;
  var rawUpdaterListeners = [];
  var kimiUpdateListeners = [];

  function ensureRawUpdateStateHydrated() {
    if (latestRawUpdateState) return latestRawUpdateState;
    var host = getHost();
    try {
      if (host && typeof host.getUpdateStateJson === "function") {
        latestRawUpdateState = JSON.parse(host.getUpdateStateJson() || '{"type":"idle"}');
      }
    } catch (_) {}
    if (!latestRawUpdateState) latestRawUpdateState = { type: "idle" };
    return latestRawUpdateState;
  }

  function mapToKimiUpdateStatus(raw) {
    var st = raw || { type: "idle" };
    var t = st.type || "idle";
    var ver = st.version || (st.update && st.update.version) || undefined;
    var extra = {};
    if (typeof st.releaseDate === "string" && st.releaseDate.length > 0) {
      extra.releaseDate = st.releaseDate;
    }
    if (st.releaseNotes && typeof st.releaseNotes === "object") {
      extra.releaseNotes = st.releaseNotes;
    }
    if (t === "ready") {
      return Object.assign({ state: "downloaded", version: ver || "latest" }, extra);
    }
    if (t === "downloading") {
      var p = typeof st.progress === "number" && isFinite(st.progress)
        ? Math.max(0, Math.min(100, Math.round(st.progress)))
        : 0;
      return Object.assign({ state: "downloading", version: ver || "", percent: p }, extra);
    }
    if (t === "available for download") {
      return Object.assign({ state: "available", version: ver || "" }, extra);
    }
    if (t === "error") {
      return Object.assign({ state: "error", message: st.message || st.error || "Update check failed" }, extra);
    }
    return { state: "idle" };
  }

  window.__kmOnUpdaterStateChanged = function (st) {
    var nextRaw = st || { type: "idle" };
    latestRawUpdateState = nextRaw;
    var mapped = mapToKimiUpdateStatus(nextRaw);
    rawUpdaterListeners.forEach(function (fn) {
      try { fn(nextRaw); } catch (_) {}
    });
    kimiUpdateListeners.forEach(function (fn) {
      try { fn(mapped); } catch (_) {}
    });
  };

  // 4. Authenticated WebSocket PTY Bridge (/api/android/pty) for Kimi's native xterm.js TerminalPanel
  var ptyWs = null;
  var ptyConnectPromise = null;
  var ptyReqSeq = 0;
  var ptyPending = Object.create(null);
  var ptyOutputListeners = [];
  var ptyExitListeners = [];

  function resolveServerToken() {
    if (SERVER_TOKEN) return SERVER_TOKEN;
    try {
      var raw = localStorage.getItem("kimi-web.server-credential");
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.credential === "string" && parsed.credential.length > 0) {
          return parsed.credential;
        }
      }
    } catch (_) {}
    return "";
  }

  function ensurePtySocket() {
    if (ptyWs && ptyWs.readyState === WebSocket.OPEN) {
      return Promise.resolve(ptyWs);
    }
    if (ptyConnectPromise) return ptyConnectPromise;

    ptyConnectPromise = new Promise(function (resolve, reject) {
      try {
        var proto = window.location.protocol === "https:" ? "wss:" : "ws:";
        var tok = resolveServerToken();
        var qs = tok ? ("?token=" + encodeURIComponent(tok)) : "";
        var wsUrl = proto + "//" + window.location.host + "/api/android/pty" + qs;
        var ws = new WebSocket(wsUrl);
        var settled = false;

        ws.onopen = function () {
          ptyWs = ws;
          ptyConnectPromise = null;
          settled = true;
          resolve(ws);
        };

        ws.onmessage = function (ev) {
          var msg;
          try { msg = JSON.parse(ev.data); } catch (_) { return; }
          if (!msg || typeof msg !== "object") return;
          if (msg.type === "output" && typeof msg.id === "string" && typeof msg.data === "string") {
            for (var i = 0; i < ptyOutputListeners.length; i++) {
              try { ptyOutputListeners[i](msg.id, msg.data); } catch (_) {}
            }
          } else if (msg.type === "exit" && typeof msg.id === "string") {
            var code = typeof msg.exitCode === "number" ? msg.exitCode : null;
            for (var j = 0; j < ptyExitListeners.length; j++) {
              try { ptyExitListeners[j](msg.id, code); } catch (_) {}
            }
          } else if (msg.type === "created" && msg.reqId && ptyPending[msg.reqId]) {
            var p = ptyPending[msg.reqId];
            delete ptyPending[msg.reqId];
            p.resolve(msg.info);
          } else if (msg.type === "inspected" && msg.reqId && ptyPending[msg.reqId]) {
            var pi = ptyPending[msg.reqId];
            delete ptyPending[msg.reqId];
            pi.resolve(Array.isArray(msg.activities) ? msg.activities : []);
          } else if (msg.type === "error" && msg.reqId && ptyPending[msg.reqId]) {
            var pe = ptyPending[msg.reqId];
            delete ptyPending[msg.reqId];
            pe.reject(new Error(msg.message || "Terminal error"));
          }
        };

        ws.onclose = function () {
          if (ptyWs === ws) ptyWs = null;
          ptyConnectPromise = null;
          var keys = Object.keys(ptyPending);
          for (var k = 0; k < keys.length; k++) {
            var item = ptyPending[keys[k]];
            delete ptyPending[keys[k]];
            try { item.reject(new Error("Terminal socket closed")); } catch (_) {}
          }
          if (!settled) {
            settled = true;
            reject(new Error("Failed to connect to Android PTY WebSocket"));
          }
        };

        ws.onerror = function () {
          if (!settled) {
            settled = true;
            ptyConnectPromise = null;
            reject(new Error("Android PTY WebSocket error"));
          }
        };
      } catch (err) {
        ptyConnectPromise = null;
        reject(err);
      }
    });
    return ptyConnectPromise;
  }

  function sendPty(payload) {
    ensurePtySocket().then(function (ws) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    }).catch(function () {});
  }

  // 5. Native Android ARM64 Plugins catalog
  var cachedCatalogData = null;

  function loadBundledCatalogFallback() {
    var host = getHost();
    try {
      if (host && typeof host.getPluginsCatalogJson === "function") {
        var parsed = JSON.parse(host.getPluginsCatalogJson() || "{}");
        if (Array.isArray(parsed.plugins)) {
          return { plugins: parsed.plugins, source: "bundled", repo: "Yhoanes/antigravity-android-plugins" };
        }
      }
    } catch (_) {}
    return { plugins: [], source: "bundled", repo: "Yhoanes/antigravity-android-plugins" };
  }

  function fetchPluginsCatalog(forceRefresh) {
    if (!forceRefresh && cachedCatalogData && Array.isArray(cachedCatalogData.plugins) && cachedCatalogData.plugins.length > 0) {
      return Promise.resolve(cachedCatalogData);
    }
    var host = getHost();
    if (host && BRIDGE_TOKEN && typeof host.fetchPluginsCatalogAsync === "function") {
      return new Promise(function (resolve) {
        var cbId = registerCb("km_cat_", 15000, function (res) {
          if (res && Array.isArray(res.plugins) && res.plugins.length > 0) {
            cachedCatalogData = res;
            resolve(res);
          } else {
            var fb = loadBundledCatalogFallback();
            if (!cachedCatalogData) cachedCatalogData = fb;
            resolve(cachedCatalogData);
          }
        });
        try {
          host.fetchPluginsCatalogAsync(BRIDGE_TOKEN, cbId, Boolean(forceRefresh));
        } catch (_) {
          settleCb(cbId, loadBundledCatalogFallback());
        }
      });
    }
    var fb = loadBundledCatalogFallback();
    cachedCatalogData = fb;
    return Promise.resolve(fb);
  }

  function listInstalledPlugins() {
    var host = getHost();
    try {
      if (host && BRIDGE_TOKEN && typeof host.listAndroidPluginsAuth === "function") {
        return JSON.parse(host.listAndroidPluginsAuth(BRIDGE_TOKEN) || "{}") || {};
      }
    } catch (_) {}
    return {};
  }

  function pickDirectoryNative() {
    var host = getHost();
    if (!host || !BRIDGE_TOKEN || typeof host.pickProjectDirectoryAuth !== "function") {
      return Promise.resolve(null);
    }
    return new Promise(function (resolve) {
      var cbId = registerCb("km_dir_", 120000, function (pickedPath) {
        resolve(typeof pickedPath === "string" && pickedPath.length > 0 ? pickedPath : null);
      });
      try {
        host.pickProjectDirectoryAuth(BRIDGE_TOKEN, cbId);
      } catch (_) {
        settleCb(cbId, "");
      }
    });
  }

  function openExternalNative(url) {
    var host = getHost();
    if (host && BRIDGE_TOKEN && typeof host.openUrlAuth === "function") {
      try {
        host.openUrlAuth(BRIDGE_TOKEN, String(url || ""));
        return Promise.resolve();
      } catch (_) {}
    }
    try { window.open(url, "_blank", "noopener,noreferrer"); } catch (_) {}
    return Promise.resolve();
  }

  // 6. Expose window.__KM_ANDROID_PLATFORM__
  window.__KM_ANDROID_PLATFORM__ = {
    getAppVersion: function () {
      var host = getHost();
      try {
        if (host && typeof host.getAppVersion === "function") {
          return host.getAppVersion() || "2.8.1-r3";
        }
      } catch (_) {}
      return "2.8.1-r3";
    },
    pickDirectory: pickDirectoryNative,
    openExternal: openExternalNative,
    onUiReady: function () { signalReady(); },
    postNotification: function (title, body) {
      var host = getHost();
      if (host && BRIDGE_TOKEN && typeof host.postNotificationAuth === "function") {
        try {
          host.postNotificationAuth(BRIDGE_TOKEN, String(title || "Kimi Code"), String(body || ""), "kimi_task");
        } catch (_) {}
      }
    },
    isOledEnabled: isOledEnabled,
    setOledEnabled: setOledEnabled,
    onOledChanged: function (cb) {
      if (typeof cb !== "function") return function () {};
      oledListeners.push(cb);
      return function () {
        var idx = oledListeners.indexOf(cb);
        if (idx >= 0) oledListeners.splice(idx, 1);
      };
    },
    getPluginsCatalog: fetchPluginsCatalog,
    listInstalledPlugins: listInstalledPlugins,
    installPlugin: function (item) {
      var host = getHost();
      if (!host || !BRIDGE_TOKEN || typeof host.installMarketplacePluginAsync !== "function") {
        return Promise.resolve({ ok: false, error: "Bridge unavailable" });
      }
      return new Promise(function (resolve) {
        var cbId = registerCb("km_plg_", 180000, resolve);
        try {
          host.installMarketplacePluginAsync(
            BRIDGE_TOKEN,
            cbId,
            String((item && item.name) || ""),
            String((item && item.archiveUrl) || ""),
            String((item && (item.id || item.name)) || ""),
            "android-arm64",
            String((item && item.version) || "1.0.0")
          );
        } catch (err) {
          settleCb(cbId, { ok: false, error: String(err) });
        }
      });
    },
    togglePlugin: function (name, enabled) {
      var host = getHost();
      if (!host || !BRIDGE_TOKEN || typeof host.toggleAndroidPluginAsync !== "function") {
        return Promise.resolve({ ok: false, error: "Bridge unavailable" });
      }
      return new Promise(function (resolve) {
        var cbId = registerCb("km_tog_", 45000, resolve);
        try {
          host.toggleAndroidPluginAsync(BRIDGE_TOKEN, cbId, String(name || ""), Boolean(enabled));
        } catch (err) {
          settleCb(cbId, { ok: false, error: String(err) });
        }
      });
    },
    uninstallPlugin: function (name) {
      var host = getHost();
      if (!host || !BRIDGE_TOKEN || typeof host.uninstallMarketplacePluginAsync !== "function") {
        return Promise.resolve({ ok: false, error: "Bridge unavailable" });
      }
      return new Promise(function (resolve) {
        var cbId = registerCb("km_del_", 60000, resolve);
        try {
          host.uninstallMarketplacePluginAsync(BRIDGE_TOKEN, cbId, String(name || ""));
        } catch (err) {
          settleCb(cbId, { ok: false, error: String(err) });
        }
      });
    }
  };

  // 7. Expose window.kimiDesktop — Complete Desktop-Parity Bridge for Kimi Code Vue 3 Renderer
  var noopUnsub = function () { return function () {}; };
  var initialThemeReported = false;
  var lastReportedScheme = "";
  window.kimiDesktop = {
    sessionLinksSupported: false,
    browserOverlaySupported: false,

    // Interactive ARM64 Terminal (node-pty over authenticated WebSocket /api/android/pty)
    createNativeTerminal: function (opts) {
      var o = opts || {};
      return ensurePtySocket().then(function (ws) {
        return new Promise(function (resolve, reject) {
          var reqId = "pty_" + (++ptyReqSeq) + "_" + Date.now();
          ptyPending[reqId] = { resolve: resolve, reject: reject };
          ws.send(JSON.stringify({
            type: "create",
            reqId: reqId,
            cwd: typeof o.cwd === "string" ? o.cwd : undefined,
            cols: typeof o.cols === "number" ? o.cols : 80,
            rows: typeof o.rows === "number" ? o.rows : 24
          }));
        });
      });
    },
    nativeTerminalInput: function (id, data) {
      sendPty({ type: "input", id: String(id || ""), data: String(data || "") });
    },
    nativeTerminalResize: function (id, cols, rows) {
      sendPty({ type: "resize", id: String(id || ""), cols: Number(cols) || 80, rows: Number(rows) || 24 });
    },
    closeNativeTerminal: function (id) {
      sendPty({ type: "close", id: String(id || "") });
    },
    onNativeTerminalOutput: function (cb) {
      if (typeof cb !== "function") return function () {};
      ptyOutputListeners.push(cb);
      return function () {
        var idx = ptyOutputListeners.indexOf(cb);
        if (idx >= 0) ptyOutputListeners.splice(idx, 1);
      };
    },
    onNativeTerminalExit: function (cb) {
      if (typeof cb !== "function") return function () {};
      ptyExitListeners.push(cb);
      return function () {
        var idx = ptyExitListeners.indexOf(cb);
        if (idx >= 0) ptyExitListeners.splice(idx, 1);
      };
    },
    inspectNativeTerminals: function (ids) {
      if (!Array.isArray(ids) || ids.length === 0) return Promise.resolve([]);
      return ensurePtySocket().then(function (ws) {
        return new Promise(function (resolve, reject) {
          var reqId = "insp_" + (++ptyReqSeq) + "_" + Date.now();
          ptyPending[reqId] = { resolve: resolve, reject: reject };
          ws.send(JSON.stringify({ type: "inspect", reqId: reqId, ids: ids }));
        });
      }).catch(function () { return []; });
    },

    // WindowBridge (complete contract matching apps/desktop/src/main/ipc/bridge/windowBridge.ts)
    setTheme: function (scheme) {
      var mode = (scheme === "light" || scheme === "dark" || scheme === "system") ? scheme : "system";
      var host = getHost();
      try {
        if (host) {
          if (initialThemeReported && mode !== lastReportedScheme && BRIDGE_TOKEN && typeof host.setThemeByUserAuth === "function") {
            host.setThemeByUserAuth(BRIDGE_TOKEN, mode);
          } else if (typeof host.setTheme === "function") {
            host.setTheme(mode);
          }
        }
      } catch (_) {}
      initialThemeReported = true;
      lastReportedScheme = mode;
      syncTheme();
    },
    popupWindowsMenu: function () { return Promise.resolve({ opened: false }); },
    onMenuAction: noopUnsub,
    onShortcut: noopUnsub,
    setOnboarded: function () {},
    isFullscreen: function () { return Promise.resolve(false); },
    onFullscreenChanged: noopUnsub,
    setTrayAttention: function () {},
    onTraySelectSession: noopUnsub,
    setLocale: function () {},
    setMenuShortcuts: function () {},
    setMenuSuspended: function () {},
    setTerminalMenuFocus: function () {},
    setGlobalShortcut: function () { return Promise.resolve({ ok: false, reason: "unsupported" }); },
    setGlobalShortcutSuspended: function () { return Promise.resolve(false); },
    showWindow: function () {},
    hideWindow: function () {},
    showSelectionContextMenu: function () {},
    setJumpList: function () {},
    onLaunchAction: noopUnsub,
    onQuitConfirm: noopUnsub,
    onQuitConfirmCancel: noopUnsub,
    respondQuitConfirm: function () { return Promise.resolve(); },
    onDeepLinkAuth: noopUnsub,
    getVibrancy: function () { return Promise.resolve(false); },
    setVibrancy: function () {},
    setLinuxNativeTitleBar: function () { return Promise.resolve({ status: "unavailable" }); },

    // Native Android SAF Directory Picker & File Dialogs
    showOpenDialog: function () {
      return pickDirectoryNative().then(function (pickedPath) {
        if (pickedPath) {
          return { canceled: false, filePaths: [pickedPath] };
        }
        return { canceled: true, filePaths: [] };
      });
    },
    showSaveDialog: function () { return Promise.resolve({ canceled: true }); },
    getPathForFile: function () { return null; },

    // External URLs & OAuth -> Chrome Custom Tabs
    openExternal: openExternalNative,

    // Clipboard
    writeClipboardText: function (text) {
      var str = String(text || "");
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        return navigator.clipboard.writeText(str).then(function () { return true; }).catch(function () { return false; });
      }
      return Promise.resolve(false);
    },

    // ReleaseBridge (complete contract wired to AppUpdateManager GitHub Releases OTA)
    getUpdateStatus: function () {
      return Promise.resolve(mapToKimiUpdateStatus(ensureRawUpdateStateHydrated()));
    },
    onUpdateStatus: function (cb) {
      if (typeof cb !== "function") return function () {};
      kimiUpdateListeners.push(cb);
      return function () {
        var idx = kimiUpdateListeners.indexOf(cb);
        if (idx >= 0) kimiUpdateListeners.splice(idx, 1);
      };
    },
    checkForUpdates: function () {
      var host = getHost();
      if (host && BRIDGE_TOKEN && typeof host.checkForAppUpdatesAsync === "function") {
        return new Promise(function (resolve) {
          var cbId = registerCb("km_upd_", 30000, function (res) {
            if (res && typeof res.outcome === "string") {
              resolve(res);
            } else {
              resolve({ outcome: "error", message: "Update check timed out" });
            }
          });
          try {
            host.checkForAppUpdatesAsync(BRIDGE_TOKEN, cbId, true);
          } catch (err) {
            settleCb(cbId, { outcome: "error", message: String(err) });
          }
        });
      }
      return Promise.resolve({ outcome: "unsupported" });
    },
    downloadUpdate: function () {
      var host = getHost();
      if (host && BRIDGE_TOKEN && typeof host.downloadAppUpdateAuth === "function") {
        try { host.downloadAppUpdateAuth(BRIDGE_TOKEN); } catch (_) {}
      } else if (host && typeof host.checkForAppUpdates === "function") {
        try { host.checkForAppUpdates(true); } catch (_) {}
      }
      return Promise.resolve();
    },
    installUpdate: function () {
      var host = getHost();
      if (host && BRIDGE_TOKEN && typeof host.applyAppUpdateAuth === "function") {
        try { host.applyAppUpdateAuth(BRIDGE_TOKEN); } catch (_) {}
      }
      return Promise.resolve();
    },
    getUpdateAutoDownload: function () {
      var host = getHost();
      try {
        if (host && typeof host.getUpdateAutoDownload === "function") {
          return Promise.resolve(Boolean(host.getUpdateAutoDownload()));
        }
      } catch (_) {}
      return Promise.resolve(false);
    },
    setUpdateAutoDownload: function (enabled) {
      var host = getHost();
      if (host && BRIDGE_TOKEN && typeof host.setUpdateAutoDownloadAuth === "function") {
        try { host.setUpdateAutoDownloadAuth(BRIDGE_TOKEN, Boolean(enabled)); } catch (_) {}
      }
      return Promise.resolve();
    },
    getRemoteControlRestoreState: function () {
      return Promise.resolve({ restoreEnabled: false, previousEnabled: false });
    },
    setRemoteControlRestoreState: function () { return Promise.resolve(); },
    onRemoteControlRestoreFinished: noopUnsub,
    getCanaryInfo: function () {
      return Promise.resolve({ enabled: false, isCanaryBuild: false, isRealCanaryBuild: false });
    },
    getRuntimeEnvironmentOverrides: function () {
      return Promise.resolve({ status: "unavailable" });
    },
    saveRuntimeEnvironmentOverrides: function () {
      return Promise.resolve({ status: "unavailable" });
    },
    resetRuntimeEnvironmentOverrides: function () {
      return Promise.resolve({ status: "unavailable" });
    },

    // SystemBridge extras (startup milestones, sleep state, screenshot no-ops, logs, credentials)
    reportStartupMilestone: function (milestone) {
      if (milestone === "ui-ready") {
        requestAnimationFrame(function () {
          requestAnimationFrame(signalReady);
        });
      }
    },
    setPreventSystemSleep: function () {
      return Promise.resolve({ system: "allow-sleep", lid: false, lidSupported: false });
    },
    getPreventSystemSleep: function () { return Promise.resolve(false); },
    getPreventSleepState: function () {
      return Promise.resolve({ system: "allow-sleep", lid: false, lidSupported: false });
    },
    setPreventLidSleep: function () {
      return Promise.resolve({ system: "allow-sleep", lid: false, lidSupported: false });
    },
    log: function () {},
    track: function () {},
    onFailureToast: noopUnsub,
    updateServerCredential: function (token) {
      if (typeof token === "string" && token.length > 0) {
        SERVER_TOKEN = token;
      }
      return Promise.resolve();
    },
    isScreenshotSupported: function () { return false; },
    captureScreenshot: function () { return Promise.resolve({ status: "cancelled" }); },
    cancelScreenshotCapture: function () {},
    getScreenshotGuidance: function () { return Promise.resolve(null); },
    onScreenshotGuidance: noopUnsub,
    screenshotGuidanceAction: function () { return Promise.resolve(); },
    onScreenshotHotkey: noopUnsub,
    onScreenshotHotkeyResult: noopUnsub
  };

  // 8. Mobile Touch CSS & Virtual Viewport Keyboard Adaptation
  function injectMobileCss() {
    if (document.getElementById("km-android-mobile-css")) return;
    var st = document.createElement("style");
    st.id = "km-android-mobile-css";
    st.textContent = [
      "button, a, [role='button'], [role='tab'], input, select, textarea { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }",
      "html, body, #app { height: var(--km-vvh, 100dvh) !important; max-height: var(--km-vvh, 100dvh) !important; }"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function updateVisualViewport() {
    if (!window.visualViewport) return;
    var h = Math.round(window.visualViewport.height);
    if (h > 120) {
      document.documentElement.style.setProperty("--km-vvh", h + "px");
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", updateVisualViewport);
    updateVisualViewport();
  }

  // 9. Dismiss native splash once Kimi Code Vue app mounts inside #app
  var uiSignaled = false;
  function signalReady() {
    if (uiSignaled) return;
    var host = getHost();
    if (!host) return;
    uiSignaled = true;
    window.__KM_ANDROID_BOOTED__ = true;
    try {
      if (typeof host.onUiReady === "function") host.onUiReady();
    } catch (_) {}
  }

  function checkAppMounted() {
    var appEl = document.getElementById("app");
    if (!appEl || !appEl.childNodes || appEl.childNodes.length === 0) return false;
    if (appEl.innerText && appEl.innerText.trim().length > 0) {
      requestAnimationFrame(function () {
        requestAnimationFrame(signalReady);
      });
      return true;
    }
    return false;
  }

  // 10. Bi-directional theme sync (Light / Dark / OLED Pure Black)
  var lastVisual = "";
  function syncTheme() {
    var host = getHost();
    if (!host || !document.documentElement) return;
    try {
      applyOledStyle();
      var html = document.documentElement;
      var scheme = (html.getAttribute("data-color-scheme") || html.getAttribute("data-theme") || "").toLowerCase();
      var prefersDark = typeof window.matchMedia === "function"
        && window.matchMedia("(prefers-color-scheme: dark)").matches;
      var isDark = scheme === "dark"
        || html.classList.contains("dark")
        || (scheme !== "light" && (prefersDark || window.__KM_HOST_THEME__ === "dark"));
      var visual = isDark ? (isOledEnabled() ? "oled" : "dark") : "light";
      if (visual !== lastVisual && typeof host.onVisualThemeChanged === "function") {
        lastVisual = visual;
        host.onVisualThemeChanged(visual);
      }
    } catch (_) {}
  }

  // 11. Background-resume health check
  function checkWsResume() {
    if (document.visibilityState === "hidden") return;
    fetch("/api/android/health", { cache: "no-store" })
      .catch(function () {});
  }
  document.addEventListener("visibilitychange", checkWsResume);
  window.addEventListener("focus", checkWsResume);
  window.addEventListener("km:host-theme", syncTheme);

  // 12. Lifecycle observers
  var domSyncTimer = null;
  var bootMountObs = null;

  function scheduleDomSync() {
    if (domSyncTimer || document.visibilityState === "hidden") return;
    domSyncTimer = setTimeout(function () {
      domSyncTimer = null;
      if (!uiSignaled && checkAppMounted() && bootMountObs) {
        try { bootMountObs.disconnect(); } catch (_) {}
        bootMountObs = null;
      }
      syncTheme();
    }, 180);
  }

  function startObservers() {
    injectMobileCss();
    updateVisualViewport();
    syncTheme();
    var alreadyMounted = checkAppMounted();

    if (!alreadyMounted && typeof MutationObserver === "function") {
      var rootEl = document.getElementById("app") || document.documentElement;
      bootMountObs = new MutationObserver(scheduleDomSync);
      bootMountObs.observe(rootEl, { childList: true, subtree: true });
    }
    if (typeof MutationObserver === "function" && document.documentElement) {
      var themeObs = new MutationObserver(syncTheme);
      themeObs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class", "data-theme", "data-color-scheme", "style"]
      });
    }
    setTimeout(signalReady, 6000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObservers, { once: true });
  } else {
    startObservers();
  }
})();
