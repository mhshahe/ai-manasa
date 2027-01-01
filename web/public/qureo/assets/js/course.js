/* Interactive course player: narration audio with timeline, runnable examples,
 * auto-checked exercises (MCQ, trace, fill, order, code, project), hints, solutions,
 * points and progress saved in localStorage. No server needed. */
(function () {
  'use strict';
  var C = window.COURSE || { page: 'home' };
  if (!C) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ESC = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

  /* ---------------- storage (one shared object per page) ---------------- */
  var progCache = {};
  function loadProg(slug) {
    if (progCache[slug]) return progCache[slug];
    var p = {};
    try { p = JSON.parse(localStorage.getItem('acad.course.' + slug)) || {}; } catch (e) { p = {}; }
    p.exercises = p.exercises || {};
    p.lessons = p.lessons || {};
    progCache[slug] = p;
    return p;
  }
  function saveProg(slug, p) {
    progCache[slug] = p;
    try { localStorage.setItem('acad.course.' + slug, JSON.stringify(p)); } catch (e) {}
  }
  function totalXP(p) {
    var t = 0;
    for (var k in p.exercises) { if (p.exercises[k] && p.exercises[k].solved) t += p.exercises[k].pts || 0; }
    return t;
  }
  function lessonSolvedCount(p, lessonId, exercises) {
    var n = 0;
    for (var i = 0; i < exercises.length; i++) { if (p.exercises[exercises[i].id] && p.exercises[exercises[i].id].solved) n++; }
    return n;
  }

  /* ---------------- theme + toast ---------------- */
  function initTheme() {
    var btn = $('#themeToggle');
    var saved = null;
    try { saved = localStorage.getItem('acad.theme'); } catch (e) {}
    if (saved === 'dark') document.documentElement.classList.add('dark');
    function paint() { if (btn) btn.textContent = document.documentElement.classList.contains('dark') ? '☀️ نهاري' : '🌙 ليلي'; }
    if (btn) btn.addEventListener('click', function () {
      var dark = document.documentElement.classList.toggle('dark');
      try { localStorage.setItem('acad.theme', dark ? 'dark' : 'light'); } catch (e) {}
      paint();
    });
    paint();
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.innerHTML = '<span></span>'; document.body.appendChild(t); }
    $('span', t).textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ---------------- output helpers ---------------- */
  function normOut(s) {
    return String(s == null ? '' : s).replace(/\r/g, '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/^\n+|\n+$/g, '');
  }
  function looksLikeCode(s) { return /[(){}=<>;[\]]|console\.|print\(|let |const |function /.test(String(s)); }

  /* ================= HOME ================= */
  function renderHome() {
    var box = $('#courseCards');
    if (!box) return;
    var list = window.COURSES || [];
    box.innerHTML = list.map(function (c) {
      var p = loadProg(c.slug);
      var done = 0;
      for (var i = 0; i < c.lessons.length; i++) { if (p.lessons[c.lessons[i].id]) done++; }
      var pct = c.lessons.length ? Math.round(done / c.lessons.length * 100) : 0;
      return '<article class="course-card">' +
        '<div class="emoji" aria-hidden="true">' + c.emoji + '</div>' +
        '<h3>' + ESC(c.titleAr) + '</h3>' +
        '<div class="en">' + ESC(c.titleEn) + '</div>' +
        '<p>' + ESC(c.descAr) + '</p>' +
        '<div class="feats">' +
          '<span>' + c.lessonCount + ' دروس</span>' +
          '<span>' + c.exerciseCount + ' تمرين ومشروع</span>' +
          '<span>شرح صوتي لكل درس</span>' +
          '<span>تشغيل الكود فورًا</span>' +
        '</div>' +
        '<div class="progress" aria-label="تقدمك"><i style="width:' + pct + '%"></i></div>' +
        '<div style="font-size:13px;color:var(--muted)">أنجزت ' + done + ' من ' + c.lessons.length + ' دروس · ' + totalXP(p) + ' نقطة</div>' +
        '<div><a class="btn primary" href="' + c.slug + '/index.html">' + (done ? 'أكمل التعلم ←' : 'ابدأ الكورس ←') + '</a></div>' +
      '</article>';
    }).join('');
  }

  /* ================= COURSE INDEX ================= */
  function lessonLink(slug, lessonId) { return '../' + slug + '/lesson-' + lessonId + '/index.html'; }

  function renderCourseIndex() {
    var p = loadProg(C.slug);
    var box = $('#courseLessons');
    if (!box) return;
    var doneCount = 0, totalEx = 0;
    C.lessons.forEach(function (l) { totalEx += l.exerciseCount; if (p.lessons[l.id]) doneCount++; });
    var pct = C.lessons.length ? Math.round(doneCount / C.lessons.length * 100) : 0;
    var sum = $('#courseSummary');
    if (sum) {
      sum.innerHTML = '<div class="progress" aria-label="تقدمك في الكورس"><i style="width:' + pct + '%"></i></div>' +
        '<b>' + doneCount + ' / ' + C.lessons.length + ' دروس</b>' +
        '<span class="xp-chip">⭐ ' + totalXP(p) + ' نقطة</span>';
    }
    var nextIdx = -1;
    for (var i = 0; i < C.lessons.length; i++) {
      var unlocked = i === 0 || !!p.lessons[C.lessons[i - 1].id];
      if (unlocked && !p.lessons[C.lessons[i].id]) { nextIdx = i; break; }
    }
    var nextBtn = $('#btnNextLesson');
    if (nextBtn) {
      if (nextIdx >= 0) { nextBtn.href = lessonLink(C.slug, C.lessons[nextIdx].id); nextBtn.textContent = 'الدرس التالي: ' + C.lessons[nextIdx].titleAr + ' ←'; }
      else { nextBtn.textContent = 'أكملت جميع دروس الكورس 🎉'; nextBtn.removeAttribute('href'); nextBtn.classList.add('btn'); }
    }
    var rows = C.lessons.map(function (l, idx) {
      var st = p.lessons[l.id] ? p.lessons[l.id].status : null;
      var unlocked = idx === 0 || !!p.lessons[C.lessons[idx - 1].id];
      var cls = st ? (st === 'PERFECT' ? 'perfect' : 'clear') : (unlocked ? '' : 'locked');
      var label = st === 'PERFECT' ? '🏆 متقن' : st === 'CLEAR' ? '✓ مكتمل' : unlocked ? '▶ متاح' : '🔒 مقفل';
      var solved = 0, exercises = l._exercises || [];
      for (var k in p.exercises) { if (p.exercises[k] && p.exercises[k].solved && p.exercises[k].lesson === l.id) solved++; }
      var tag = unlocked ? 'a' : 'div';
      var kindLabel = l.kind === 'REVIEW' ? 'مراجعة فهم' : l.kind === 'MIDTERM' ? 'اختبار منتصف الطريق' : l.kind === 'FINAL' ? 'اختبار نهائي' : '';
      return '<' + tag + ' class="lesson-row ' + cls + '" data-lesson="' + l.id + '"' + (unlocked ? ' href="lesson-' + l.id + '/index.html"' : '') + '>' +
        '<span class="num">' + (st ? (st === 'PERFECT' ? '★' : '✓') : (unlocked ? l.order : '🔒')) + '</span>' +
        '<span class="info"><h3>' + ESC(l.titleAr) + (kindLabel ? ' <span class="pill type">' + kindLabel + '</span>' : '') + '</h3><p>' + ESC(l.descAr) + '</p>' +
          '<span style="font-size:12.5px;color:var(--muted)">' + l.exerciseCount + ' تمرين ومشروع · ' + (l.minutes || 15) + ' دقيقة' + (unlocked ? ' · ' + solved + '/' + l.exerciseCount + ' تمرين' : '') + '</span></span>' +
        '<span class="side"><span class="pill status ' + (st ? st.toLowerCase() : unlocked ? 'available' : 'locked') + '">' + label + '</span>' +
          (st ? '<span style="font-size:12px;color:var(--muted)">' + (l.points || 0) + ' نقطة</span>' : '') + '</span>' +
      '</' + tag + '>';
    }).join('');
    box.innerHTML = rows;
  }

  /* ================= LESSON ================= */
  function renderLesson() {
    var L = C.lesson;
    var p = loadProg(C.slug);
    var idx = 0;
    for (var i = 0; i < C.lessons.length; i++) if (C.lessons[i].id === C.lessonId) idx = i;
    var unlocked = idx === 0 || !!p.lessons[C.lessons[idx - 1].id];

    /* sidebar */
    var side = $('#lessonSide');
    if (side) {
      var prevLesson = idx > 0 ? C.lessons[idx - 1] : null;
      side.innerHTML = '<h4>دروس الكورس</h4>' + C.lessons.map(function (li, k) {
        var st = p.lessons[li.id] ? p.lessons[li.id].status : null;
        var un = k === 0 || !!p.lessons[C.lessons[k - 1].id];
        var cls = (li.id === C.lessonId ? 'current ' : '') + (st ? (st === 'PERFECT' ? 'perfect ' : 'clear ') : '') + (un ? '' : 'locked');
        var tag = un ? 'a' : 'span';
        return '<' + tag + ' class="side-link ' + cls + '"' + (un ? ' href="../lesson-' + li.id + '/index.html"' : '') + '>' +
          '<span class="sn">' + (st ? (st === 'PERFECT' ? '★' : '✓') : un ? li.order : '🔒') + '</span>' +
          '<span>' + ESC(li.titleAr) + '</span></' + tag + '>';
      }).join('') +
      (prevLesson ? '<div style="margin-top:8px"><a class="btn small ghost" href="../lesson-' + prevLesson.id + '/index.html">→ الدرس السابق</a></div>' : '');
    }

    /* XP chip */
    var chip = $('#xpChip');
    if (chip) chip.textContent = '⭐ ' + totalXP(p) + ' نقطة';

    if (!unlocked) {
      var prev = C.lessons[idx - 1];
      var lockBox = $('#lockedScreen');
      lockBox.classList.add('show');
      lockBox.innerHTML = '<div class="big">🔒</div><h2>هذا الدرس مقفل حاليًا</h2>' +
        '<p>أكمل الدرس السابق «' + ESC(prev.titleAr) + '» أولًا: احل تمارينه كلها وسيُفتح هذا الدرس تلقائيًا.</p>' +
        '<a class="btn primary" href="../lesson-' + prev.id + '/index.html">اذهب إلى الدرس السابق ←</a>';
      $('#lessonBody').classList.add('hidden');
      return;
    }

    /* head */
    var head = $('#lessonHead');
    var kindLabel = C.kind === 'REVIEW' ? 'مراجعة فهم' : C.kind === 'MIDTERM' ? 'اختبار منتصف الطريق' : C.kind === 'FINAL' ? 'اختبار نهائي' : 'الدرس';
    if (head) head.innerHTML =
      '<span class="kicker">' + ESC(C.courseTitleAr) + ' · ' + kindLabel + ' ' + L.id + '</span>' +
      '<h1>' + ESC(L.titleAr) + '</h1>' +
      '<div class="en">' + ESC(L.titleEn || '') + '</div>' +
      '<p>' + ESC(L.descAr || '') + '</p>' +
      '<div class="meta"><span>🎧 شرح صوتي</span><span>💻 أكواد تعمل أمامك</span><span>📝 ' + L.exercises.length + ' تمرين ومشروع</span><span>⏱ ' + (L.minutes || 15) + ' دقيقة</span></div>' +
      '<div class="progress-row"><div class="progress" aria-label="تقدمك في الدرس"><i id="lessonBar" style="width:0%"></i></div><b id="lessonBarText">0 من ' + L.exercises.length + '</b></div>';

    /* audio */
    renderAudio($('#audioCard'), L);
    if (C.lang === 'python') CourseRunner.warmPython();

    /* examples */
    var exBox = $('#examples');
    if (exBox) {
      exBox.innerHTML = (L.examples || []).map(function (ex, i) {
        return '<div class="example" data-ex="' + i + '">' +
          '<h3>' + (i + 1) + '. ' + ESC(ex.titleAr) + '</h3>' +
          '<p class="note">' + ESC(ex.noteAr || '') + '</p>' +
          '<div class="codebox">' + ESC(ex.code) + '</div>' +
          '<div class="run-row"><button type="button" class="btn primary small js-run-example">▶ شغّل الكود</button>' +
            '<button type="button" class="btn small js-reset-example">↺ نسخة الأصل</button>' +
            '<span style="font-size:12.5px;color:var(--muted)">عدّل الكود ثم شغّله لترى النتيجة</span></div>' +
          '<div class="editor-wrap"><textarea class="code-editor" spellcheck="false" dir="ltr" aria-label="محرر كود المثال" rows="5">' + ESC(ex.code) + '</textarea></div>' +
          '<div class="output-label">الناتج:</div><pre class="output" aria-live="polite">— اضغط تشغيل —</pre>' +
        '</div>';
      }).join('');
      Array.prototype.forEach.call(exBox.querySelectorAll('.example'), function (card) {
        var i = parseInt(card.getAttribute('data-ex'), 10);
        var ex = L.examples[i];
        var ta = $('.code-editor', card);
        var out = $('.output', card);
        var runBtn = $('.js-run-example', card);
        var resetBtn = $('.js-reset-example', card);
        bindEditorKeys(ta, function () { runExample(); });
        function runExample() {
          runBtn.disabled = true;
          var old = runBtn.textContent;
          runBtn.textContent = C.lang === 'python' && !CourseRunner.isPythonReady() ? '⏳ جاري تحضير بايثون...' : '⏳ جاري التشغيل...';
          out.classList.remove('error');
          out.textContent = '...';
          CourseRunner.run(C.lang, ta.value, ex.input || '').then(function (res) {
            runBtn.disabled = false;
            runBtn.textContent = old;
            out.textContent = (res.output || '') + (res.error ? (res.output ? '\n' : '') + '⚠ ' + res.error : '') || '(لا يوجد ناتج — استخدم print أو console.log لطباعة شيء)';
            if (res.error) out.classList.add('error');
          });
        }
        runBtn.addEventListener('click', runExample);
        resetBtn.addEventListener('click', function () { ta.value = ex.code; out.classList.remove('error'); out.textContent = '— اضغط تشغيل —'; });
      });
    }

    /* common errors */
    var errBox = $('#errors');
    if (errBox) {
      errBox.innerHTML = (L.errors || []).map(function (er, i) {
        return '<div class="err-card" data-err="' + i + '">' +
          '<h3>⚠ ' + ESC(er.titleAr) + '</h3>' +
          '<div class="codebox">' + ESC(er.wrong) + '</div>' +
          '<div class="run-row"><button type="button" class="btn small js-run-err">▶ شغّل الكود الخاطئ لترى الخطأ</button></div>' +
          '<pre class="output error js-err-out" style="display:none"></pre>' +
          '<div class="err-grid">' +
            '<div><div class="k">الخطأ المتوقع</div><div class="v ltr" style="font-size:13px;color:var(--red);white-space:pre-wrap">' + ESC(er.error) + '</div></div>' +
            '<div><div class="k">السبب</div><div class="v">' + ESC(er.causeAr) + '</div></div>' +
            '<div><div class="k">الحل الصحيح</div><div class="codebox" style="margin-bottom:0">' + ESC(er.fix) + '</div></div>' +
          '</div></div>';
      }).join('');
      Array.prototype.forEach.call(errBox.querySelectorAll('.err-card'), function (card) {
        var i = parseInt(card.getAttribute('data-err'), 10);
        var er = L.errors[i];
        var btn = $('.js-run-err', card);
        var out = $('.js-err-out', card);
        btn.addEventListener('click', function () {
          btn.disabled = true;
          out.style.display = 'block';
          out.textContent = '...';
          CourseRunner.run(C.lang, er.wrong, er.input || '').then(function (res) {
            btn.disabled = false;
            if (res.error) out.textContent = '✖ ' + res.error + (res.output ? '\n' + res.output : '');
            else out.textContent = 'لم يظهر خطأ هذه المرة. الناتج:\n' + (res.output || '(فارغ)') + '\n' + (er.noteAr || 'لاحظ الفرق عن الحل الصحيح.');
          });
        });
      });
    }

    /* summary */
    var sumBox = $('#summary');
    if (sumBox) {
      sumBox.innerHTML = '<div class="summary-box"><h3 style="margin:0;font-size:17px">📌 ملخص الدرس في 5 نقاط</h3><ol>' +
        (L.summary || []).map(function (s) { return '<li>' + ESC(s) + '</li>'; }).join('') + '</ol></div>';
    }

    /* exercises */
    var exWrap = $('#exercises');
    var exList = L.exercises || [];
    exWrap.innerHTML = exList.map(function (ex, i) { return exerciseHtml(ex, i); }).join('');
    exList.forEach(function (ex, i) { bindExercise(ex, i, exWrap); });

    refreshLessonProgress();

    function refreshLessonProgress() {
      var n = lessonSolvedCount(p, L.id, exList);
      var bar = $('#lessonBar'), txt = $('#lessonBarText');
      if (bar) bar.style.width = (exList.length ? Math.round(n / exList.length * 100) : 0) + '%';
      if (txt) txt.textContent = n + ' من ' + exList.length + ' تمرين';
    }
    window.__courseRefresh = function () {
      refreshLessonProgress();
      if (chip) chip.textContent = '⭐ ' + totalXP(p) + ' نقطة';
      var sb = $('#lessonSide');
      if (sb) {
        var links = sb.querySelectorAll('.side-link');
        Array.prototype.forEach.call(links, function (a, k) {
          var li = C.lessons[k];
          var st = p.lessons[li.id] ? p.lessons[li.id].status : null;
          a.classList.remove('clear', 'perfect');
          if (st) a.classList.add(st === 'PERFECT' ? 'perfect' : 'clear');
          var sn = a.querySelector('.sn');
          if (sn && st) sn.textContent = st === 'PERFECT' ? '★' : '✓';
        });
      }
    };
    window.__lessonSolved = function () {
      var n = lessonSolvedCount(p, L.id, exList);
      if (n < exList.length) return;
      var perfect = exList.every(function (ex) {
        var r = p.exercises[ex.id];
        return r && r.solved && !r.sol && !(r.hints > 0);
      });
      var status = perfect ? 'PERFECT' : 'CLEAR';
      var prevStatus = p.lessons[L.id] ? p.lessons[L.id].status : null;
      if (prevStatus !== 'PERFECT') { p.lessons[L.id] = { status: status, at: Date.now() }; saveProg(C.slug, p); }
      var banner = $('#completeBanner');
      if (banner) {
        var next = C.next;
        banner.innerHTML = '<h3>' + (perfect ? '🏆 أحسنت! أتقنت الدرس بالكامل دون تلميحات' : '🎉 أحسنت! أكملت تمارين الدرس') + '</h3>' +
          '<p>حصلت على ' + totalXP(p) + ' نقطة في الكورس. ' + (next ? 'الدرس التالي مفتوح الآن.' : 'هذا آخر درس متاح حاليًا في هذا الكورس.') + '</p>' +
          (next ? '<a class="btn primary" href="../lesson-' + next.id + '/index.html">الدرس التالي: ' + ESC(next.titleAr) + ' ←</a>' : '<a class="btn primary" href="../index.html">العودة إلى الكورس</a>');
        banner.classList.add('show');
        banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      window.__courseRefresh();
    };
  }

  /* ---------------- exercise HTML ---------------- */
  var TYPE_LABEL = { mcq: 'اختيار من متعدد', trace: 'تتبع الكود', fill: 'أكمل الفراغ', order: 'ترتيب الأسطر', code: 'كتابة كود', project: 'مشروع مصغر' };
  var DIFF_LABEL = { easy: 'سهل', medium: 'متوسط', hard: 'تحدٍّ' };

  function exerciseHtml(ex, i) {
    var diff = ex.difficulty || 'easy';
    var html = '<article class="ex" data-ex-id="' + ESC(ex.id) + '" data-idx="' + i + '">' +
      '<div class="ex-top"><span class="no">تمرين ' + (i + 1) + '</span>' +
      '<span class="pill type">' + (TYPE_LABEL[ex.type] || ex.type) + '</span>' +
      '<span class="pill ' + diff + '">' + (DIFF_LABEL[diff] || diff) + '</span>' +
      '<span class="pill" style="background:var(--accent-soft);color:var(--amber)">+' + (ex.points || 10) + ' نقطة</span>' +
      '<span class="state">لم يُحل</span></div>' +
      '<p class="ex-prompt">' + ESC(ex.promptAr) + '</p>';
    if (ex.code) html += '<div class="codebox ex-code-ref">' + ESC(ex.code) + '</div>';
    if (ex.type === 'mcq' || ex.type === 'trace') {
      html += '<div class="opts" role="radiogroup">' + (ex.options || []).map(function (o, k) {
        var codeish = looksLikeCode(o);
        return '<label class="opt"><input type="radio" name="opt-' + ESC(ex.id) + '" value="' + k + '">' +
          '<span class="txt' + (codeish ? ' ltr' : '') + '">' + ESC(o) + '</span></label>';
      }).join('') + '</div>';
      html += '<div class="ex-actions"><button type="button" class="btn primary js-check">تحقق من الإجابة</button></div>';
    } else if (ex.type === 'fill') {
      html += '<div class="fill-row"><input type="text" class="js-fill" dir="ltr" placeholder="اكتب الجزء الناقص هنا" aria-label="إجابة الفراغ" autocomplete="off" spellcheck="false">' +
        '<button type="button" class="btn primary js-check">تحقق</button></div>';
    } else if (ex.type === 'order') {
      html += '<div class="order-label">اضغط الأسطر بالترتيب الصحيح:</div><div class="order-pool js-pool"></div>' +
        '<div class="order-label">ترتيبك:</div><div class="order-picked js-picked"></div>' +
        '<div class="ex-actions"><button type="button" class="btn primary js-check">تحقق من الترتيب</button>' +
        '<button type="button" class="btn small js-order-reset">↺ إعادة الترتيب</button></div>';
    } else {
      html += '<div class="editor-wrap"><textarea class="code-editor js-code" spellcheck="false" dir="ltr" aria-label="محرر الكود" rows="' + Math.max(4, Math.min(10, (ex.starter || ex.solution || '').split('\n').length + 2)) + '">' + ESC(ex.starter || '') + '</textarea></div>' +
        '<div class="tests-info">' + testsInfo(ex) + '</div>' +
        '<div class="ex-actions"><button type="button" class="btn primary js-check">✓ تحقق من الحل</button>' +
        '<button type="button" class="btn small js-play">▶ تشغيل وتجربة</button></div>' +
        '<div class="output-label" style="display:none">ناتج التشغيل:</div><pre class="output js-out" style="display:none"></pre>';
    }
    html += '<div class="ex-actions" style="margin-top:8px">' +
        '<button type="button" class="btn small js-hint">💡 تلميح</button>' +
        '<button type="button" class="btn small ghost js-sol">👁 أظهر الحل</button></div>' +
      '<div class="ex-hint js-hints" style="display:none"></div>' +
      '<div class="ex-feedback js-feedback" aria-live="polite"></div>' +
      '<div class="ex-solution js-solution" style="display:none"></div>' +
    '</article>';
    return html;
  }
  function testsInfo(ex) {
    var ts = ex.tests || [];
    if (!ts.length) return '';
    var items = ts.map(function (t) {
      var inp = t.input ? ('<code>' + ESC(t.input) + '</code>') : 'بدون إدخال';
      return '<li>المدخل: ' + inp + ' ← الناتج المتوقع: <code>' + ESC(t.expected) + '</code></li>';
    }).join('');
    return 'حالات الاختبار التي يجب أن يطابقها برنامجك:<ul>' + items + '</ul>';
  }

  function bindEditorKeys(ta, onRun) {
    if (!ta) return;
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        e.preventDefault();
        var s = ta.selectionStart, epos = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + '    ' + ta.value.slice(epos);
        ta.selectionStart = ta.selectionEnd = s + 4;
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        onRun();
      }
    });
  }

  /* ---------------- order shuffle ---------------- */
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var t = seed >>> 0; return function () { t += 0x6D2B79F5; var r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
  function shuffled(arr, seedStr) {
    var a = arr.slice(), r = rng(hashStr(seedStr));
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
    return a;
  }

  /* ---------------- bind exercise logic ---------------- */
  function bindExercise(ex, idx, wrap) {
    var p = loadProg(C.slug);
    var card = wrap.querySelector('.ex[data-ex-id="' + ex.id + '"]');
    if (!card) return;
    var stateEl = $('.state', card);
    var hintsBox = $('.js-hints', card);
    var fb = $('.js-feedback', card);
    var solBox = $('.js-solution', card);
    var hintBtn = $('.js-hint', card);
    var solBtn = $('.js-sol', card);
    var checkBtn = $('.js-check', card);
    var rec = p.exercises[ex.id] || { solved: false, hints: 0, sol: false, pts: 0, lesson: C.lessonId };
    var hintLevel = rec.hints || 0;
    var solViewed = !!rec.sol;

    if (rec.solved) markSolved(rec.pts, false);

    function store(patch) {
      rec = Object.assign({ solved: false, hints: 0, sol: false, pts: 0, lesson: C.lessonId, at: Date.now() }, rec, patch || {});
      p.exercises[ex.id] = rec;
      saveProg(C.slug, p);
    }
    function showFeedback(kind, html) {
      fb.className = 'ex-feedback js-feedback show ' + kind;
      fb.innerHTML = html;
    }
    function markSolved(pts, announce) {
      card.classList.add('solved');
      stateEl.textContent = '✓ تم الحل (+' + pts + ')';
      stateEl.style.color = 'var(--green)';
      checkBtn.disabled = true;
      if (announce) toast('أحسنت! +' + pts + ' نقطة');
      if (window.__courseRefresh) window.__courseRefresh();
      if (window.__lessonSolved) window.__lessonSolved();
    }
    function awarded() {
      var base = ex.points || 10;
      var loss = 5 * hintLevel + (solViewed ? Math.ceil(base / 2) : 0);
      return Math.max(0, base - loss);
    }

    /* hints */
    hintBtn.textContent = '💡 تلميح (' + hintLevel + '/3)';
    if (hintLevel > 0) {
      hintsBox.style.display = 'block';
      hintsBox.innerHTML = ex.hints.slice(0, hintLevel).map(function (h, k) { return '<div><b>تلميح ' + (k + 1) + '</b>' + ESC(h) + '</div>'; }).join('');
    }
    if (rec.solved) { hintBtn.disabled = true; }
    hintBtn.addEventListener('click', function () {
      if (hintLevel >= 3 || hintLevel >= (ex.hints || []).length) return;
      hintLevel++;
      hintsBox.style.display = 'block';
      hintsBox.innerHTML = ex.hints.slice(0, hintLevel).map(function (h, k) { return '<div><b>تلميح ' + (k + 1) + '</b>' + ESC(h) + '</div>'; }).join('');
      hintBtn.textContent = '💡 تلميح (' + hintLevel + '/3)';
      if (hintLevel >= 3) hintBtn.disabled = true;
      store({ hints: hintLevel });
      showFeedback('info', 'التلميح يخصم 5 نقاط من نقاط التمرين.');
    });

    /* solution */
    if (solViewed) showSolution(false);
    function showSolution(announce) {
      solBox.style.display = 'block';
      var body = looksLikeCode(ex.solution) || ex.type === 'code' || ex.type === 'project'
        ? '<div class="codebox" style="margin:0">' + ESC(ex.solution) + '</div>'
        : '<div style="font-size:14.5px;font-weight:700">' + ESC(ex.solution) + '</div>';
      solBox.innerHTML = '<div class="ex-hint" style="margin:0"><b>الحل</b>' + body + (ex.explanationAr ? '<div style="margin-top:6px;font-size:13.5px;color:var(--muted)"><b style="display:inline;color:var(--muted)">الشرح: </b>' + ESC(ex.explanationAr) + '</div>' : '') + '</div>';
      if (announce) showFeedback('info', 'عرض الحل يخصم نصف نقاط التمرين. جرّب كتابته بنفسك ثم اضغط تحقق.');
    }
    solBtn.addEventListener('click', function () {
      if (solViewed) return;
      if (rec.solved) { solViewed = true; showSolution(false); return; }
      if (!window.confirm('عرض الحل سيخصم نصف نقاط هذا التمرين. هل تريد المتابعة؟')) return;
      solViewed = true;
      solBtn.disabled = true;
      store({ sol: true, hints: hintLevel });
      showSolution(true);
      if (ex.type === 'code' || ex.type === 'project') {
        var ta = $('.js-code', card);
        if (ta && !ta.value.trim()) ta.value = ex.solution;
      }
    });

    /* per-type */
    var getAnswer = null, runTests = null;
    if (ex.type === 'mcq' || ex.type === 'trace') {
      getAnswer = function () {
        var sel = card.querySelector('input[type=radio]:checked');
        return sel ? parseInt(sel.value, 10) : null;
      };
      runTests = function (ans) {
        var opts = Array.prototype.slice.call(card.querySelectorAll('.opt'));
        opts.forEach(function (o, k) {
          o.classList.remove('correct', 'wrong');
          if (k === ex.answer) o.classList.add('correct');
          else if (k === ans) o.classList.add('wrong');
        });
        if (ans === null) return Promise.resolve({ ok: false, msg: 'اختر إجابة أولًا.' });
        if (ans === ex.answer) {
          return Promise.resolve({ ok: true, html: '✓ إجابة صحيحة! ' + (ex.explanationAr ? '<br>' + ESC(ex.explanationAr) : '') });
        }
        return Promise.resolve({ ok: false, msg: '✖ إجابة غير صحيحة. راجع الشرح أو اطلب تلميحًا.', hint: true });
      };
    } else if (ex.type === 'fill') {
      var fillInput = $('.js-fill', card);
      getAnswer = function () { return fillInput.value; };
      runTests = function (ans) {
        if (!String(ans).trim()) return Promise.resolve({ ok: false, msg: 'اكتب إجابتك في الفراغ أولًا.' });
        var norm = function (s) { return String(s).trim().replace(/\s+/g, ' '); };
        var ok = (ex.answers || []).some(function (a) { return norm(a) === norm(ans); });
        if (ok) return Promise.resolve({ ok: true, html: '✓ إجابة صحيحة! ' + (ex.explanationAr ? '<br>' + ESC(ex.explanationAr) : '') });
        return Promise.resolve({ ok: false, msg: '✖ ليست الإجابة المطلوبة. راجع تلميح 1 ثم أعد المحاولة.', hint: true });
      };
    } else if (ex.type === 'order') {
      var pool = $('.js-pool', card), picked = $('.js-picked', card);
      var correctItems = ex.items || [];
      var poolItems = [], pickedItems = [];
      function renderOrder() {
        pool.innerHTML = poolItems.map(function (it) { return '<button type="button" class="order-item" data-k="' + it.k + '"><span class="n">+</span><span>' + ESC(it.text) + '</span></button>'; }).join('') || '<div style="font-size:13px;color:var(--muted)">أضفت كل الأسطر.</div>';
        picked.innerHTML = pickedItems.map(function (it, n) { return '<button type="button" class="order-item" data-k="' + it.k + '" title="اضغط للإزالة"><span class="n">' + (n + 1) + '</span><span>' + ESC(it.text) + '</span></button>'; }).join('') || '<div style="font-size:13px;color:var(--muted)">لم تختر شيئًا بعد.</div>';
      }
      function initOrder() {
        poolItems = shuffled(correctItems.map(function (t, k) { return { k: k, text: t }; }), ex.id);
        pickedItems = [];
        renderOrder();
      }
      initOrder();
      pool.addEventListener('click', function (e) {
        var b = e.target.closest('.order-item'); if (!b) return;
        var k = parseInt(b.getAttribute('data-k'), 10);
        var pos = poolItems.findIndex(function (it) { return it.k === k; });
        if (pos === -1) return;
        pickedItems.push(poolItems.splice(pos, 1)[0]);
        renderOrder();
      });
      picked.addEventListener('click', function (e) {
        var b = e.target.closest('.order-item'); if (!b) return;
        var k = parseInt(b.getAttribute('data-k'), 10);
        var pos = pickedItems.findIndex(function (it) { return it.k === k; });
        if (pos === -1) return;
        poolItems.push(pickedItems.splice(pos, 1)[0]);
        renderOrder();
      });
      $('.js-order-reset', card).addEventListener('click', function () { pickedItems.forEach(function (it) { poolItems.push(it); }); pickedItems = []; initOrder(); });
      getAnswer = function () { return pickedItems.map(function (it) { return it.k; }); };
      runTests = function (ans) {
        if (ans.length < correctItems.length) return Promise.resolve({ ok: false, msg: 'رتّب كل الأسطر أولًا.' });
        var ok = ans.every(function (k, n) { return k === n; });
        if (ok) return Promise.resolve({ ok: true, html: '✓ الترتيب صحيح! ' + (ex.explanationAr ? '<br>' + ESC(ex.explanationAr) : '') });
        return Promise.resolve({ ok: false, msg: '✖ الترتيب غير صحيح. اضغط على سطر في «ترتيبك» لإعادته ثم جرّب مرة أخرى.', hint: true });
      };
    } else {
      var ta = $('.js-code', card);
      var outEl = $('.js-out', card);
      var outLabel = outEl.previousElementSibling;
      var playBtn = $('.js-play', card);
      bindEditorKeys(ta, function () { playBtn.click(); });
      playBtn.addEventListener('click', function () {
        playBtn.disabled = true;
        outEl.style.display = 'block'; outLabel.style.display = 'block';
        outEl.classList.remove('error');
        outEl.textContent = C.lang === 'python' && !CourseRunner.isPythonReady() ? '⏳ أول تشغيل: جاري تحميل مشغل بايثون في متصفحك (مرة واحدة فقط)...' : '...';
        var sample = (ex.tests && ex.tests[0] && ex.tests[0].input) || '';
        CourseRunner.run(C.lang, ta.value, sample).then(function (res) {
          playBtn.disabled = false;
          outEl.textContent = (res.output || '') + (res.error ? (res.output ? '\n' : '') + '⚠ ' + res.error : '') || '(لا يوجد ناتج)';
          if (res.error) outEl.classList.add('error');
        });
      });
      runTests = function () {
        var ts = ex.tests || [];
        checkBtn.disabled = true;
        checkBtn.textContent = '⏳ جاري التصحيح...';
        var chain = Promise.resolve();
        var results = [];
        ts.forEach(function (t) {
          chain = chain.then(function () {
            return CourseRunner.run(C.lang, ta.value, t.input || '').then(function (res) {
              var actual = normOut(res.output || '');
              var expected = normOut(t.expected || '');
              results.push({ ok: !res.error && actual === expected, error: res.error || '', actual: actual, expected: expected, input: t.input || '' });
            });
          });
        });
        return chain.then(function () {
          checkBtn.disabled = false;
          checkBtn.textContent = '✓ تحقق من الحل';
          var passed = results.filter(function (r) { return r.ok; }).length;
          var html = results.map(function (r, n) {
            var label = 'اختبار ' + (n + 1) + (r.input ? ' (المدخل: ' + ESC(r.input.replace(/\n/g, ' / ')) + ')' : '');
            if (r.ok) return '<div class="t-pass">✓ ' + label + ' — ناتج صحيح</div>';
            var got = r.error ? ('خطأ: ' + ESC(r.error)) : ('الناتج: ' + ESC(r.actual || '(فارغ)') + ' — المتوقع: ' + ESC(r.expected));
            return '<div class="t-fail">✖ ' + label + ' — ' + got + '</div>';
          }).join('');
          if (passed === results.length && results.length > 0) {
            return { ok: true, html: '✓ نجحت كل الاختبارات! ' + (ex.explanationAr ? '<br>' + ESC(ex.explanationAr) : '') + '<div class="tests-result">' + html + '</div>' };
          }
          return { ok: false, msg: '✖ لم ينجح كل الاختبارات (' + passed + ' من ' + results.length + '). صحّح الكود وأعد المحاولة.', html: html };
        });
      };
    }

    checkBtn.addEventListener('click', function () {
      var ans = getAnswer ? getAnswer() : null;
      Promise.resolve(runTests(ans)).then(function (res) {
        if (res.ok) {
          if (!rec.solved) {
            var pts = awarded();
            store({ solved: true, pts: pts, hints: hintLevel, sol: solViewed });
            showFeedback('ok', res.html || '✓ إجابة صحيحة!');
            markSolved(pts, true);
          } else {
            showFeedback('ok', res.html || '✓ إجابة صحيحة!');
          }
        } else {
          var html = ESC(res.msg || 'إجابة غير صحيحة.');
          if (res.html) html += '<div class="tests-result">' + res.html + '</div>';
          showFeedback('bad', html);
        }
      });
    });
  }

  /* ================= AUDIO PLAYER ================= */
  function renderAudio(container, L) {
    if (!container) return;
    var pages = L.pages || [];
    if (!pages.length) { container.style.display = 'none'; return; }
    var base = C.assetBase;
    var st = { page: 0, lang: 'ar', speed: 1, playing: false, timelines: {}, tlLoading: {} };
    container.innerHTML =
      '<div class="audio-head"><h2>🎧 الشرح الصوتي التفاعلي</h2>' +
        '<div class="lang-switch" role="group" aria-label="لغة الشرح الصوتي">' +
          '<button type="button" data-lang="ar" class="on">عربي</button>' +
          '<button type="button" data-lang="en">English</button>' +
        '</div></div>' +
      '<p class="sub">استمع إلى الشرح، وتابع السطر المظلل، ثم انتقل إلى مختبر الكود وطبّق بنفسك. ينتقل الصوت تلقائيًا إلى المقطع التالي.</p>' +
      '<svg class="whiteboard" id="wb" viewBox="0 0 640 220" preserveAspectRatio="xMidYMid meet" aria-label="لوحة شرح تفاعلية" xmlns="http://www.w3.org/2000/svg"></svg>' +
      '<div class="slide"><div class="slide-title"><h3 id="slideTitle"></h3><span class="en" id="slideTitleEn"></span></div>' +
        '<ol class="lines" id="slideLines"></ol></div>' +
      '<div class="audio-controls">' +
        '<button type="button" class="btn primary" id="btnPlay">▶ تشغيل الشرح</button>' +
        '<button type="button" class="btn small" id="btnPrevPage" aria-label="المقطع السابق">→ السابق</button>' +
        '<button type="button" class="btn small" id="btnNextPage" aria-label="المقطع التالي">التالي ←</button>' +
        '<progress id="aProg" max="1000" value="0" aria-label="تقدم الصوت"></progress>' +
        '<span class="time" id="aTime">0:00 / 0:00</span>' +
        '<select id="aSpeed" aria-label="سرعة الصوت"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select>' +
        '<span class="counter" id="aCounter"></span>' +
      '</div>' +
      '<div class="audio-status" id="aStatus"></div>' +
      '<div class="run-row"><button type="button" class="btn small" id="btnTryCode">💻 اذهب إلى مختبر الكود ↓</button></div>';

    var audio = new Audio();
    audio.preload = 'auto';
    var raf = null;
    var btnPlay = $('#btnPlay', container), btnPrev = $('#btnPrevPage', container), btnNext = $('#btnNextPage', container);
    var prog = $('#aProg', container), timeEl = $('#aTime', container), speedSel = $('#aSpeed', container), counter = $('#aCounter', container);
    var titleEl = $('#slideTitle', container), titleEn = $('#slideTitleEn', container), linesEl = $('#slideLines', container), statusEl = $('#aStatus', container);
    var wb = $('#wb', container);
    var langBtns = container.querySelectorAll('.lang-switch button');

    function pad3(n) { return ('00' + n).slice(-3); }
    function fmt(t) { if (!isFinite(t) || t < 0) t = 0; var m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; }
    function audioSrc(n) { return base + '/audio/page-' + pad3(n) + '-' + st.lang + '.ogg'; }
    function loadTimeline(lang) {
      if (st.timelines[lang]) return Promise.resolve(st.timelines[lang]);
      if (st.tlLoading[lang]) return st.tlLoading[lang];
      st.tlLoading[lang] = fetch(base + '/audio/timeline-' + lang + '.json').then(function (r) { return r.ok ? r.json() : { pages: {} }; }).catch(function () { return { pages: {} }; }).then(function (t) { st.timelines[lang] = t || { pages: {} }; return st.timelines[lang]; });
      return st.tlLoading[lang];
    }

    function renderSlide() {
      var pg = pages[st.page];
      titleEl.textContent = pg.titleAr || '';
      titleEn.textContent = pg.titleEn || '';
      linesEl.innerHTML = (pg.lines || []).map(function (ln) {
        return '<li><div class="ar">' + ESC(ln.ar || '') + '</div>' + (ln.en ? '<div class="en">' + ESC(ln.en) + '</div>' : '') + '</li>';
      }).join('');
      drawWhiteboard(pg.titleAr || '');
      counter.textContent = 'المقطع ' + (st.page + 1) + ' من ' + pages.length;
      btnPrev.disabled = st.page === 0;
      btnNext.disabled = st.page === pages.length - 1;
      highlight(-1);
      stop();
      prog.value = 0; timeEl.textContent = '0:00 / 0:00';
      statusEl.textContent = '';
    }
    function highlight(i) {
      var items = linesEl.children;
      for (var k = 0; k < items.length; k++) items[k].classList.toggle('active', k === i);
      drawWhiteboard(i >= 0 && pages[st.page] && (pages[st.page].lines || [])[i] ? (pages[st.page].lines[i].ar || '') : (pages[st.page] ? (pages[st.page].titleAr || '') : ''));
    }
    function wrapLines(text, maxChars) {
      var words = String(text || '').split(/\s+/).filter(Boolean);
      var out = [], line = '';
      for (var i = 0; i < words.length; i++) {
        var test = line ? line + ' ' + words[i] : words[i];
        if (test.length > maxChars && line) { out.push(line); line = words[i]; }
        else line = test;
      }
      if (line) out.push(line);
      return out.length ? out : [''];
    }
    function svgEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function drawWhiteboard(text) {
      if (!wb) return;
      var codeish = looksLikeCode(text);
      var lines = wrapLines(text, 48);
      var svg = '';
      svg += '<rect x="0" y="0" width="640" height="220" rx="16" fill="#fffef6"/>';
      svg += '<rect x="1" y="1" width="638" height="218" rx="15" fill="none" stroke="#d6c9a8" stroke-width="2"/>';
      svg += '<rect x="0" y="0" width="640" height="34" rx="16" fill="#1f3864"/>';
      svg += '<rect x="0" y="18" width="640" height="16" fill="#1f3864"/>';
      svg += '<text x="624" y="22" text-anchor="end" font-family="Cairo, sans-serif" font-size="15" font-weight="800" fill="#fffef6">لوحة الشرح</text>';
      svg += '<g transform="translate(12,8)"><path d="M2 18 L14 6 L18 10 L6 22 Z" fill="#c9a227" stroke="#7a4e28" stroke-width="1"/><circle cx="16" cy="4" r="2" fill="#c0501f"/></g>';
      if (codeish) {
        var bh = Math.min(160, 20 + lines.length * 22);
        svg += '<rect x="16" y="46" width="608" height="' + bh + '" rx="10" fill="#1e1e2e"/>';
        svg += '<text x="32" y="64" font-family="Cairo, sans-serif" font-size="12" fill="#8b949e">كود:</text>';
        var y = 86;
        for (var i = 0; i < lines.length && y < 200; i++) {
          svg += '<text x="612" y="' + y + '" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="15" fill="#e6edf3" direction="ltr">' + svgEsc(lines[i]) + '</text>';
          y += 22;
        }
      } else {
        var y = 52;
        for (var i = 0; i < lines.length && y < 200; i++) {
          svg += '<text x="624" y="' + y + '" text-anchor="end" font-family="Cairo, sans-serif" font-size="18" font-weight="700" fill="#222222">' + svgEsc(lines[i]) + '</text>';
          y += 26;
        }
        svg += '<line x1="16" y1="205" x2="624" y2="205" stroke="#d6c9a8" stroke-width="1" stroke-dasharray="4 4"/>';
      }
      wb.innerHTML = svg;
    }
    function paintPlay() { btnPlay.textContent = st.playing ? '⏸ إيقاف' : '▶ تشغيل الشرح'; }
    function stop() { st.playing = false; audio.pause(); if (raf) { cancelAnimationFrame(raf); raf = null; } paintPlay(); }
    function start() {
      var n = st.page + 1;
      loadTimeline(st.lang).then(function () {
        if (st.playing) return;
        var src = audioSrc(n);
        if (audio.getAttribute('data-src') !== src) {
          audio.setAttribute('data-src', src);
          audio.src = src;
        }
        audio.playbackRate = st.speed;
        statusEl.textContent = '';
        return audio.play().then(function () { st.playing = true; paintPlay(); tick(); }).catch(function () { statusEl.textContent = 'تعذر تشغيل الصوت لهذا المقطع. قد يكون الملف الصوتي غير موجود.'; });
      });
    }
    function toggle() { if (st.playing) stop(); else { if (audio.ended) audio.currentTime = 0; start(); } }
    function tick() {
      if (!st.playing) return;
      var cur = audio.currentTime;
      var tl = st.timelines[st.lang] && st.timelines[st.lang].pages && st.timelines[st.lang].pages[String(st.page + 1)];
      var dur = audio.duration;
      if (!isFinite(dur) || dur <= 0) dur = (tl && tl.duration) || 0;
      if (dur) { prog.value = Math.min(1000, Math.round(cur / dur * 1000)); timeEl.textContent = fmt(cur) + ' / ' + fmt(dur); }
      if (tl && tl.lines) {
        var active = -1;
        for (var i = 0; i < tl.lines.length; i++) {
          var w = tl.lines[i];
          if (w && cur >= w[0] - 0.05 && cur <= w[1] + 0.12) { active = i; break; }
        }
        highlight(active);
        if (active >= 0) {
          var el = linesEl.children[active];
          if (el && el.scrollIntoView && linesEl.scrollHeight > linesEl.clientHeight + 4) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }
      raf = requestAnimationFrame(tick);
    }
    function goTo(idx, autoplay) {
      if (idx < 0 || idx >= pages.length) return;
      var wasPlaying = st.playing || autoplay;
      stop();
      st.page = idx;
      audio.removeAttribute('data-src');
      audio.removeAttribute('src');
      renderSlide();
      if (wasPlaying) start();
    }
    function setLang(lang) {
      if (st.lang === lang) return;
      var wasPlaying = st.playing;
      stop();
      st.lang = lang;
      audio.removeAttribute('data-src');
      audio.removeAttribute('src');
      for (var i = 0; i < langBtns.length; i++) langBtns[i].classList.toggle('on', langBtns[i].getAttribute('data-lang') === lang);
      if (wasPlaying) start();
    }

    btnPlay.addEventListener('click', toggle);
    btnPrev.addEventListener('click', function () { goTo(st.page - 1, false); });
    btnNext.addEventListener('click', function () { goTo(st.page + 1, false); });
    prog.addEventListener('input', function () { if (audio.duration) audio.currentTime = prog.value / 1000 * audio.duration; });
    speedSel.addEventListener('change', function () { st.speed = parseFloat(speedSel.value); audio.playbackRate = st.speed; });
    for (var i = 0; i < langBtns.length; i++) {
      langBtns[i].addEventListener('click', function () { setLang(this.getAttribute('data-lang')); });
    }
    audio.addEventListener('ended', function () {
      st.playing = false;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      paintPlay();
      highlight(-1);
      if (st.page < pages.length - 1) { st.page += 1; audio.removeAttribute('data-src'); audio.removeAttribute('src'); renderSlide(); start(); }
    });
    audio.addEventListener('error', function () {
      if (!audio.getAttribute('data-src')) return;
      st.playing = false; paintPlay();
      statusEl.textContent = 'الصوت غير متاح لهذا المقطع.';
    });
    var tryBtn = $('#btnTryCode', container);
    if (tryBtn) tryBtn.addEventListener('click', function () {
      var target = $('#examples');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    renderSlide();
  }

  /* ================= init ================= */
  initTheme();
  var page = C.page || 'home';
  if (page === 'home') renderHome();
  else if (page === 'course') renderCourseIndex();
  else if (page === 'lesson') renderLesson();
})();
