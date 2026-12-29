/* ==========================================================================
   التقييم التفاعلي — أسئلة من نماذج المنهج، تصحيح فوري، وإرسال النتيجة
   إلى المهندس محمد محمود شاهين على واتساب مع بيانات الطالب.
   ========================================================================== */
(function(){
  'use strict';
  var $ = function(id){ return document.getElementById(id); };
  var dataEl = $('quizData');
  if(!dataEl) return;
  var DATA = { items: [], scopes: [], wa: '', teacher: '' };
  try { DATA = JSON.parse(dataEl.textContent); } catch(e){ return; }

  var setup = $('quizSetup'), run = $('quizRun'), resultBox = $('quizResult');
  if(!setup || !run || !resultBox) return;

  var LETTERS = ['أ', 'ب', 'جـ', 'د'];
  var STORE = 'bermaga_student_v1';
  var norm = function(s){
    return (s || '').toString().toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064Aa-z0-9]/g, '')
      .trim();
  };
  var esc = function(s){
    return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c];
    });
  };
  var fmtTime = function(sec){
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  };

  var nameEl = $('qzName'), schoolEl = $('qzSchool'), classEl = $('qzClass');
  var scopeEl = $('qzScope'), countEl = $('qzCount'), errEl = $('qzError');

  /* fill scope select */
  if(scopeEl){
    scopeEl.innerHTML = DATA.scopes.map(function(sc){
      return '<option value="' + esc(sc.id) + '">' + esc(sc.label) + '</option>';
    }).join('');
    var params = new URLSearchParams(location.search);
    var want = '';
    if(params.get('lesson')) want = 'lesson-' + params.get('lesson');
    else if(params.get('unit')) want = 'unit-' + params.get('unit');
    else if(params.get('scope')) want = params.get('scope');
    if(want && Array.prototype.some.call(scopeEl.options, function(o){ return o.value === want; })) scopeEl.value = want;
  }
  try {
    var st = JSON.parse(localStorage.getItem(STORE) || 'null');
    if(st && st.name && nameEl) nameEl.value = st.name;
    if(st && st.school && schoolEl) schoolEl.value = st.school;
    if(st && st.cls && classEl) classEl.value = st.cls;
  } catch(e){}

  var state = {
    items: [], idx: 0, correct: 0, answered: [], answeredCount: 0,
    locked: false, startedAt: 0, sec: 0, timer: null, scopeLabel: '', student: {}
  };

  var poolFor = function(scope){
    if(scope === 'all') return DATA.items.slice();
    if(scope.indexOf('unit-') === 0){
      var u = scope.slice(5) + '-';
      return DATA.items.filter(function(it){
        return it.l.some(function(c){ return c.indexOf(u) === 0; });
      });
    }
    if(scope.indexOf('lesson-') === 0){
      var c = scope.slice(7);
      return DATA.items.filter(function(it){ return it.l.indexOf(c) !== -1; });
    }
    return DATA.items.slice();
  };
  var shuffle = function(arr){
    for(var i = arr.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };

  /* ---------- start ---------- */
  var startBtn = $('qzStart');
  if(startBtn) startBtn.addEventListener('click', function(){
    var name = (nameEl && nameEl.value || '').trim();
    if(!name){
      if(errEl){ errEl.textContent = 'من فضلك اكتب اسم الطالب أولًا حتى تُرسل النتيجة باسمه.'; errEl.classList.add('show'); }
      if(nameEl) nameEl.focus();
      return;
    }
    if(errEl) errEl.classList.remove('show');
    var scope = scopeEl ? scopeEl.value : 'all';
    var pool = poolFor(scope);
    if(!pool.length){ if(errEl){ errEl.textContent = 'لا توجد أسئلة متاحة لهذا النطاق.'; errEl.classList.add('show'); } return; }
    var count = parseInt(countEl && countEl.value, 10) || 10;
    count = Math.min(count, pool.length);
    state.items = shuffle(pool).slice(0, count);
    state.idx = 0; state.correct = 0; state.answered = []; state.answeredCount = 0; state.locked = false;
    state.student = { name: name, school: (schoolEl && schoolEl.value || '').trim(), cls: (classEl && classEl.value || '').trim() };
    try { localStorage.setItem(STORE, JSON.stringify(state.student)); } catch(e){}
    var opt = scopeEl && scopeEl.options[scopeEl.selectedIndex];
    state.scopeLabel = opt ? opt.textContent : 'تقييم شامل';
    state.startedAt = Date.now(); state.sec = 0;
    if(state.timer) clearInterval(state.timer);
    state.timer = setInterval(function(){
      state.sec++;
      var t = $('qzTimer'); if(t) t.textContent = fmtTime(state.sec);
    }, 1000);
    setup.hidden = true; resultBox.hidden = true; run.hidden = false;
    var t = $('qzTimer'); if(t) t.textContent = '00:00';
    renderQuestion();
    try { run.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch(e){}
  });

  /* ---------- render question ---------- */
  var renderQuestion = function(){
    var it = state.items[state.idx];
    if(!it) return;
    state.locked = false;
    var pos = $('qzPos'), kind = $('qzKind'), q = $('qzQ'), opts = $('qzOptions'), fillRow = $('qzFillRow');
    var fb = $('qzFeedback'), next = $('qzNext'), score = $('qzScore'), bar = $('qzBar');
    if(pos) pos.textContent = 'السؤال ' + (state.idx + 1) + ' من ' + state.items.length;
    if(score) score.textContent = 'صحيح: ' + state.correct;
    if(bar) bar.style.width = Math.round(state.idx / state.items.length * 100) + '%';
    if(kind){
      kind.textContent = it.t === 'mcq' ? 'اختيار من متعدد' : (it.t === 'tf' ? 'صح أم خطأ' : 'أكمل الفراغ') + (it.s ? ' · ' + it.s : '');
      if(it.t === 'mcq' && it.s) kind.textContent = 'اختيار من متعدد · ' + it.s;
    }
    if(q) q.innerHTML = esc(it.q).replace(/\.{3,}|\.{5,}|\.{3}/g, ' ......... ');
    if(fb){ fb.className = 'qz-feedback'; fb.innerHTML = ''; }
    if(next){ next.hidden = true; next.textContent = state.idx === state.items.length - 1 ? 'عرض النتيجة ←' : 'السؤال التالي ←'; }
    if(!opts) return;
    opts.innerHTML = '';
    if(fillRow) fillRow.hidden = it.t !== 'fill';
    if(it.t === 'fill'){
      var fi = $('qzFill');
      if(fi){ fi.value = ''; fi.disabled = false; }
      var ok = $('qzFillOk'); if(ok) ok.disabled = false;
      setTimeout(function(){ if(fi) fi.focus(); }, 30);
      return;
    }
    var list = it.t === 'tf' ? ['صح ✓', 'خطأ ✗'] : it.o;
    list.forEach(function(text, i){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'qz-opt';
      b.innerHTML = '<span class="qz-letter">' + (it.t === 'tf' ? (i === 0 ? '✓' : '✗') : LETTERS[i]) + '</span><span>' + esc(text) + '</span>';
      b.addEventListener('click', function(){ answer(it, i); });
      opts.appendChild(b);
    });
  };

  var fillOk = $('qzFillOk');
  if(fillOk) fillOk.addEventListener('click', function(){
    var it = state.items[state.idx];
    if(!it || state.locked) return;
    var fi = $('qzFill');
    var val = fi ? fi.value : '';
    if(!val.trim()){ if(fi) fi.focus(); return; }
    answer(it, val);
  });
  var fillInput = $('qzFill');
  if(fillInput) fillInput.addEventListener('keydown', function(e){
    if(e.key === 'Enter'){ e.preventDefault(); if(fillOk) fillOk.click(); }
  });

  /* ---------- answer ---------- */
  var answer = function(it, val){
    if(state.locked) return;
    state.locked = true;
    var correct = false, correctText = '';
    if(it.t === 'mcq'){
      correct = val === it.a;
      correctText = it.o[it.a];
      Array.prototype.forEach.call($('qzOptions').children, function(btn, i){
        btn.disabled = true;
        if(i === it.a) btn.classList.add('correct');
        if(i === val && val !== it.a) btn.classList.add('wrong');
      });
    } else if(it.t === 'tf'){
      correct = val === it.a;
      correctText = it.a === 0 ? 'صح ✓' : 'خطأ ✗';
      Array.prototype.forEach.call($('qzOptions').children, function(btn, i){
        btn.disabled = true;
        if(i === it.a) btn.classList.add('correct');
        if(i === val && val !== it.a) btn.classList.add('wrong');
      });
    } else {
      correct = norm(val) === norm(it.a);
      correctText = it.a;
      if($('qzFill')) $('qzFill').disabled = true;
      if(fillOk) fillOk.disabled = true;
    }
    if(correct) state.correct++;
    state.answeredCount++;
    state.answered.push({ it: it, ok: correct, given: it.t === 'fill' ? val : (it.t === 'tf' ? (val === 0 ? 'صح ✓' : 'خطأ ✗') : it.o[val]) });
    var fb = $('qzFeedback');
    if(fb){
      fb.className = 'qz-feedback show ' + (correct ? 'ok' : 'no');
      fb.innerHTML = '<b>' + (correct ? '✓ إجابة صحيحة' : '✗ إجابة غير صحيحة') + '</b>' +
        (correct ? '' : 'الإجابة الصحيحة: <b>' + esc(correctText) + '</b>. ') +
        (it.e ? esc(it.e) : '');
    }
    var score = $('qzScore');
    if(score) score.textContent = 'صحيح: ' + state.correct;
    var next = $('qzNext');
    if(next){ next.hidden = false; next.focus(); }
    var bar = $('qzBar');
    if(bar) bar.style.width = Math.round((state.idx + 1) / state.items.length * 100) + '%';
  };

  /* ---------- next / finish ---------- */
  var nextBtn = $('qzNext');
  if(nextBtn) nextBtn.addEventListener('click', function(){
    if(!state.locked) return;
    if(state.idx < state.items.length - 1){
      state.idx++;
      renderQuestion();
      try { run.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch(e){}
    } else {
      finish();
    }
  });
  var quitBtn = $('qzQuit');
  if(quitBtn) quitBtn.addEventListener('click', function(){
    if(state.answeredCount === 0) return;
    finish();
  });

  var finish = function(){
    if(state.timer){ clearInterval(state.timer); state.timer = null; }
    run.hidden = true;
    resultBox.hidden = false;
    var total = state.items.length;
    var correct = state.correct;
    var pct = total ? Math.round(correct / total * 100) : 0;
    var grade = pct >= 90 ? 'ممتاز' : pct >= 80 ? 'جيد جدًا' : pct >= 65 ? 'جيد' : pct >= 50 ? 'مقبول' : 'يحتاج مزيدًا من المذاكرة';
    var msg = pct >= 90 ? 'أداء رائع! أنت على الطريق الصحيح.' : pct >= 65 ? 'نتيجة جيدة — راجع الأسئلة التي أخطأت فيها وستصل للقمة.' : 'لا تقلق — اقرأ شرح الدروس المرتبطة ثم أعد المحاولة.';

    var big = $('qzBig'); if(big) big.textContent = correct + ' من ' + total + ' — ' + pct + '% (' + grade + ')';
    var rm = $('qzResMsg'); if(rm) rm.textContent = msg;
    var ringPct = $('qzRingPct'); if(ringPct) ringPct.textContent = pct + '%';
    var ring = $('qzRingBar');
    if(ring){
      var C = 2 * Math.PI * 82;
      ring.setAttribute('stroke-dasharray', C.toFixed(1));
      ring.setAttribute('stroke-dashoffset', (C * (1 - pct / 100)).toFixed(1));
    }
    var st = state.student;
    var studHtml = '<b>الطالب:</b> ' + esc(st.name) +
      (st.school ? ' · <b>المدرسة/الإدارة:</b> ' + esc(st.school) : '') +
      (st.cls ? ' · <b>الصف:</b> ' + esc(st.cls) : '') +
      '<br><b>الاختبار:</b> ' + esc(state.scopeLabel) + ' · <b>الوقت:</b> ' + fmtTime(state.sec) +
      ' · <b>أُجيب عن:</b> ' + state.answeredCount + ' من ' + total;
    var sEl = $('qzStudent'); if(sEl) sEl.innerHTML = studHtml;

    var lines = [
      'نتيجة التقييم التفاعلي — البرمجة والذكاء الاصطناعي (الصف الثاني الثانوي)',
      'الطالب: ' + st.name,
      st.school ? 'المدرسة/الإدارة: ' + st.school : '',
      st.cls ? 'الصف/الفصل: ' + st.cls : '',
      'الاختبار: ' + state.scopeLabel,
      'النتيجة: ' + correct + ' من ' + total + ' (' + pct + '%) — ' + grade,
      'الوقت: ' + fmtTime(state.sec),
      'الموقع: موقع منهج البرمجة والذكاء الاصطناعي — إعداد المهندس محمد محمود شاهين'
    ].filter(function(x){ return x; });
    var waText = lines.join('\n');
    var waLink = 'https://wa.me/' + DATA.wa + '?text=' + encodeURIComponent(waText);
    var waBtn = $('qzWa');
    if(waBtn) waBtn.setAttribute('href', waLink);
    var waNote = $('qzWaNote');
    if(waNote) waNote.textContent = 'اضغط الزر الأخضر ليُفتح واتساب برسالة النتيجة جاهزة إلى ' + DATA.teacher + ' — راجع الرسالة ثم اضغط إرسال.';

    /* review */
    var rev = $('qzReview');
    if(rev){
      var rows = state.answered.map(function(a, i){
        var it = a.it;
        var corr = it.t === 'fill' ? it.a : (it.t === 'tf' ? (it.a === 0 ? 'صح ✓' : 'خطأ ✗') : it.o[it.a]);
        return '<details><summary>' + (a.ok ? '<span class="rv-y">✓</span> ' : '<span class="rv-n">✗</span> ') +
          'السؤال ' + (i + 1) + ' — ' + esc(it.q).slice(0, 90) + (it.q.length > 90 ? '…' : '') + '</summary>' +
          '<div class="rv-line">إجابتك: <b>' + esc(a.given) + '</b>' + (a.ok ? ' <span class="rv-y">(صحيحة)</span>' : ' · الإجابة الصحيحة: <b>' + esc(corr) + '</b>') + '</div>' +
          (it.e ? '<div class="rv-line" style="color:var(--muted)">' + esc(it.e) + '</div>' : '') + '</details>';
      });
      rev.innerHTML = '<h3 style="margin:0 0 4px;font-size:1.02rem">مراجعة الإجابات</h3>' + rows.join('');
    }

    /* copy button */
    var copyBtn = $('qzCopy');
    if(copyBtn){
      copyBtn.onclick = function(){
        var done = function(){
          copyBtn.textContent = '✓ تم النسخ';
          setTimeout(function(){ copyBtn.textContent = 'نسخ النتيجة'; }, 1800);
        };
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(waText).then(done, function(){ fallback(); });
        } else { fallback(); }
        function fallback(){
          var ta = document.createElement('textarea');
          ta.value = waText; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); done(); } catch(e){}
          document.body.removeChild(ta);
        }
      };
    }
    /* again */
    var again = $('qzAgain');
    if(again) again.onclick = function(){
      resultBox.hidden = true; setup.hidden = false;
      try { setup.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch(e){}
    };
    try { resultBox.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch(e){}
  };
})();
