/* حارس محتوى Qureo:
 * - المدير: النسخ والطباعة والتصوير متاحة (بدون قيود وبدون علامة مائية).
 * - الطالب/الزائر: منع النسخ والقص والقائمة اليمنى والسحب والتحديد واختصارات النسخ
 *   والطباعة والمعاينة، وإخفاء المحتوى عند الطباعة، وعلامة مائية باسم الطالب ورقمه.
 * الدور يأتي من /api/qureo/me بعد التحقق من رمز جلسة Convex.
 */
(function () {
  var html = document.documentElement;
  var isAdmin = false;
  var me = null;
  var listenersOn = false;
  var watermarkEl = null;
  var badgeEl = null;

  function lock() {
    html.classList.remove("qureo-admin");
    html.classList.add("qureo-locked");
  }

  function unlockAdmin() {
    isAdmin = true;
    html.classList.remove("qureo-locked");
    html.classList.add("qureo-admin");
    if (watermarkEl && watermarkEl.parentNode) watermarkEl.parentNode.removeChild(watermarkEl);
    watermarkEl = null;
    showBadge("وضع المدير: النسخ والطباعة متاحان");
  }

  function showBadge(text) {
    if (badgeEl) badgeEl.textContent = text;
    else {
      badgeEl = document.createElement("div");
      badgeEl.className = "qureo-badge";
      badgeEl.textContent = text;
      document.body.appendChild(badgeEl);
    }
  }

  function addWatermark() {
    if (watermarkEl || isAdmin || !document.body) return;
    var label = "محتوى محمي";
    if (me && me.name) label = me.name + (me.phone ? " · " + me.phone : "");
    else if (me && me.phone) label = me.phone;
    watermarkEl = document.createElement("div");
    watermarkEl.className = "qureo-watermark";
    watermarkEl.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 24; i++) {
      var s = document.createElement("span");
      s.textContent = label;
      watermarkEl.appendChild(s);
    }
    document.body.appendChild(watermarkEl);
  }

  function isEditable(t) {
    if (!t || !t.tagName) return false;
    var tag = t.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t.isContentEditable === true;
  }

  function onKey(e) {
    if (isAdmin) return;
    var k = (e.key || "").toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
    if (e.key === "PrintScreen" || k === "printscreen") {
      e.preventDefault();
      return;
    }
    if (e.key === "F12") {
      e.preventDefault();
      return;
    }
    if (!mod) return;
    if (isEditable(e.target) && (k === "c" || k === "x")) return;
    if (k === "c" || k === "x" || k === "s" || k === "u" || k === "p") {
      e.preventDefault();
    }
  }

  function blockEvent(e) {
    if (isAdmin) return;
    if ((e.type === "copy" || e.type === "cut") && isEditable(e.target)) return;
    if ((e.type === "contextmenu" || e.type === "dragstart") && isEditable(e.target)) return;
    e.preventDefault();
  }

  function onSelectStart(e) {
    if (isAdmin) return;
    if (isEditable(e.target)) return;
    e.preventDefault();
  }

  function onBeforePrint(e) {
    if (!isAdmin) e.preventDefault();
  }

  function attach() {
    if (listenersOn) return;
    listenersOn = true;
    document.addEventListener("keydown", onKey, true);
    ["copy", "cut", "contextmenu", "dragstart"].forEach(function (type) {
      document.addEventListener(type, blockEvent, true);
    });
    document.addEventListener("selectstart", onSelectStart, true);
    window.addEventListener("beforeprint", onBeforePrint, true);
  }

  function tokens() {
    var out = [];
    try {
      if (!window.localStorage) return out;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k !== "__convexAuthJWT" && k.indexOf("__convexAuthJWT_") !== 0) continue;
        var v = localStorage.getItem(k);
        if (v && out.indexOf(v) === -1) out.push(v);
      }
    } catch (e) {}
    return out;
  }

  function checkRole() {
    var list = tokens();
    if (!list.length) {
      lock();
      addWatermark();
      return;
    }
    var idx = 0;
    function next() {
      if (idx >= list.length) {
        lock();
        addWatermark();
        return;
      }
      var token = list[idx++];
      fetch("/api/qureo/me", {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      })
        .then(function (r) {
          if (!r.ok) throw new Error("http");
          return r.json();
        })
        .then(function (d) {
          if (d && d.signedIn) {
            me = d;
            if (d.admin) unlockAdmin();
            else {
              lock();
              // نعيد بناء العلامة المائية باسم الطالب ورقمه بعد معرفة بياناته.
              if (watermarkEl && watermarkEl.parentNode) watermarkEl.parentNode.removeChild(watermarkEl);
              watermarkEl = null;
              addWatermark();
            }
          } else {
            next();
          }
        })
        .catch(next);
    }
    next();
  }

  function start() {
    attach();
    if (!isAdmin) addWatermark();
    checkRole();
  }

  window.addEventListener("storage", function (e) {
    if (!e || !e.key || e.key.indexOf("__convexAuthJWT") !== 0) return;
    isAdmin = false;
    lock();
    checkRole();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
