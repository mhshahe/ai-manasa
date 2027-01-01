/* CourseRunner — runs student code in the browser.
 * JavaScript: sandboxed iframe (srcdoc, allow-scripts only) with a CSP that blocks all network.
 * Python: Pyodide inside a Web Worker, terminated after the timeout (5s).
 * Everything is local: no code leaves the browser and nothing runs on a server.
 */
(function () {
  'use strict';
  var TIMEOUT = 5000;
  var LOAD_TIMEOUT = 90000;

  /* ---------------- JavaScript ---------------- */
  var jsSeq = 0;
  var JS_SRCDOC = '<!doctype html><html><head><meta charset="utf-8">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\'; connect-src \'none\';">' +
    '</head><body><script>' +
    '(function(){' +
    'function str(v){ if (typeof v === "string") return v; if (typeof v === "undefined") return "undefined"; try { return JSON.stringify(v); } catch(e){ return String(v); } }' +
    'window.addEventListener("message", function(ev){' +
    '  var d = ev.data || {}; if (d.__courseRun !== true) return;' +
    '  var out = ""; var lines = String(d.input || "").split("\\n"); var idx = 0;' +
    '  function log(){ out += Array.prototype.map.call(arguments, str).join(" ") + "\\n"; }' +
    '  var cons = { log: log, info: log, warn: log, error: log, debug: log };' +
    '  function prompt(){ return idx < lines.length ? lines[idx++] : ""; }' +
    '  function alert(m){ log(m); }' +
    '  function blocked(){ throw new Error("غير مسموح بالوصول إلى الشبكة أو الملفات في وضع التدريب"); }' +
    '  var mem = {};' +
    '  var ls = { getItem: function(k){ return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }, setItem: function(k, v){ mem[k] = String(v); }, removeItem: function(k){ delete mem[k]; }, clear: function(){ mem = {}; } };' +
    '  try {' +
    '    var fn = new Function("console", "prompt", "alert", "fetch", "XMLHttpRequest", "WebSocket", "importScripts", "localStorage", "return (async function(){\\n" + d.code + "\\n})();");' +
    '    var ret = fn(cons, prompt, alert, blocked, blocked, blocked, blocked, ls);' +
    '    Promise.resolve(ret).then(function(){' +
    '      parent.postMessage({ __courseResult: true, id: d.id, ok: true, output: out }, "*");' +
    '    }, function(err){' +
    '      parent.postMessage({ __courseResult: true, id: d.id, ok: false, output: out, error: (err && err.name ? err.name + ": " : "") + (err && err.message ? err.message : String(err)) }, "*");' +
    '    });' +
    '  } catch (err) {' +
    '    parent.postMessage({ __courseResult: true, id: d.id, ok: false, output: out, error: (err && err.name ? err.name + ": " : "") + (err && err.message ? err.message : String(err)) }, "*");' +
    '  }' +
    '});' +
    '})();' +
    '<\/script></body></html>';

  function runJS(code, input) {
    return new Promise(function (resolve) {
      var id = ++jsSeq;
      var iframe = document.createElement('iframe');
      iframe.setAttribute('sandbox', 'allow-scripts');
      iframe.setAttribute('title', 'مشغل الأكواد');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.display = 'none';
      iframe.srcdoc = JS_SRCDOC;
      var done = false;
      var timer = setTimeout(function () {
        finish({ ok: false, output: '', error: 'انتهى الوقت (5 ثوانٍ). قد يكون في الكود حلقة لا نهائية.', timedOut: true });
      }, TIMEOUT);
      function finish(res) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener('message', onMsg);
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        resolve(res);
      }
      function onMsg(ev) {
        var d = ev.data;
        if (!d || d.__courseResult !== true || d.id !== id) return;
        finish({ ok: !!d.ok, output: d.output || '', error: d.error || '' });
      }
      window.addEventListener('message', onMsg);
      iframe.onload = function () {
        try {
          iframe.contentWindow.postMessage({ __courseRun: true, id: id, code: code, input: input || '' }, '*');
        } catch (e) {
          finish({ ok: false, output: '', error: 'تعذر تشغيل الكود.' });
        }
      };
      // If the iframe never loads (blocked), the timeout reports it.
      document.body.appendChild(iframe);
    });
  }

  /* ---------------- Python (Pyodide in a worker) ---------------- */
  var pyWorker = null, pyReady = false, pyBusy = false, pyTimer = null, pyCurrent = null, pyQueue = [], pySeq = 0;

  function pyodideURL() {
    var base = (window.COURSE && window.COURSE.pyodideBase) || 'assets/pyodide/';
    if (base.charAt(base.length - 1) !== '/') base += '/';
    return new URL(base + 'pyodide.js', location.href).href;
  }
  function workerSource() {
    return [
      'var py = null;',
      'var currentOut = "";',
      'self.onmessage = async function (e) {',
      '  var d = e.data || {};',
      '  if (d.type !== "run" && d.type !== "warm") return;',
      '  try {',
      '    if (!py) {',
      '      importScripts(d.pyodideURL);',
      '      py = await loadPyodide({ indexURL: d.indexURL });',
      '      py.setStdout({ batched: function (s) { currentOut += s + "\\n"; } });',
      '      py.setStderr({ batched: function (s) { currentOut += s + "\\n"; } });',
      '      self.postMessage({ type: "ready" });',
      '    }',
      '    if (d.type === "warm") return;',
      '    currentOut = "";',
      '    py.globals.set("__course_input", d.input || "");',
      '    await py.runPythonAsync("import builtins\\n_lines = __course_input.split(\'\\\\n\') if __course_input else []\\ndef _input(prompt=\'\'):\\n    return _lines.pop(0) if _lines else \'\'\\nbuiltins.input = _input\\n");',
      '    await py.runPythonAsync(d.code);',
      '    self.postMessage({ type: "result", id: d.id, ok: true, output: currentOut });',
      '  } catch (err) {',
      '    var msg = (err && err.message) ? err.message : String(err);',
      '    var lines = String(msg).trim().split("\\n");',
      '    var last = lines[lines.length - 1] || "خطأ غير معروف";',
      '    self.postMessage({ type: "result", id: d.id, ok: false, output: currentOut, error: last });',
      '  }',
      '};'
    ].join('\n');
  }
  function createPyWorker() {
    var url = pyodideURL();
    var indexURL = url.replace(/pyodide\.js(\?.*)?$/, '');
    var blob = new Blob([workerSource()], { type: 'text/javascript' });
    var w = new Worker(URL.createObjectURL(blob));
    w.onmessage = function (ev) {
      var d = ev.data || {};
      if (d.type === 'ready') {
        pyReady = true;
        if (pyCurrent && pyCurrent.sent) {
          clearTimeout(pyTimer);
          pyTimer = setTimeout(function () { pyFail(pyCurrent, 'انتهى الوقت (5 ثوانٍ). قد يكون في الكود حلقة لا نهائية.', true); }, TIMEOUT);
        }
        return;
      }
      if (d.type === 'result' && pyCurrent && d.id === pyCurrent.id) {
        var cur = pyCurrent;
        pyCurrent = null;
        clearTimeout(pyTimer);
        pyBusy = false;
        cur.resolve({ ok: !!d.ok, output: d.output || '', error: d.error || '' });
        pumpPy();
      }
    };
    w.onerror = function () {
      var cur = pyCurrent;
      pyCurrent = null;
      pyBusy = false;
      pyReady = false;
      pyWorker = null;
      clearTimeout(pyTimer);
      try { w.terminate(); } catch (e) {}
      if (cur) cur.resolve({ ok: false, output: '', error: 'تعذر تحميل مشغل بايثون. تأكد من وجود مجلد assets/pyodide.' });
      // fail the rest of the queue
      while (pyQueue.length) {
        var q = pyQueue.shift();
        q.resolve({ ok: false, output: '', error: 'تعذر تحميل مشغل بايثون. تأكد من وجود مجلد assets/pyodide.' });
      }
    };
    w.postMessage({ type: 'warm', pyodideURL: url, indexURL: indexURL });
    return w;
  }
  function pyFail(req, msg, timedOut) {
    var w = pyWorker;
    pyWorker = null;
    pyReady = false;
    pyBusy = false;
    pyCurrent = null;
    clearTimeout(pyTimer);
    if (w) { try { w.onmessage = null; w.terminate(); } catch (e) {} }
    req.resolve({ ok: false, output: '', error: msg, timedOut: !!timedOut });
    pumpPy();
  }
  function pumpPy() {
    if (pyBusy || !pyQueue.length) return;
    if (!pyWorker) pyWorker = createPyWorker();
    var req = pyQueue.shift();
    req.id = ++pySeq;
    pyBusy = true;
    pyCurrent = req;
    var url = pyodideURL();
    pyTimer = setTimeout(function () {
      if (pyCurrent === req) pyFail(req, 'تعذر تحميل مشغل بايثون في الوقت المحدد.', false);
    }, pyReady ? TIMEOUT : LOAD_TIMEOUT);
    pyWorker.postMessage({ type: 'run', id: req.id, code: req.code, input: req.input || '', pyodideURL: url, indexURL: url.replace(/pyodide\.js(\?.*)?$/, '') });
    req.sent = true;
  }
  function runPython(code, input) {
    return new Promise(function (resolve) {
      pyQueue.push({ code: code, input: input || '', resolve: resolve });
      pumpPy();
    });
  }
  function warmPython() {
    if (!pyWorker) pyWorker = createPyWorker();
  }

  function run(lang, code, input) {
    if (lang === 'python') return runPython(code, input);
    return runJS(code, input);
  }

  window.CourseRunner = {
    run: run,
    runJS: runJS,
    runPython: runPython,
    warmPython: warmPython,
    isPythonReady: function () { return pyReady; }
  };
})();
