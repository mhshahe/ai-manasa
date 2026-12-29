(function(){
  'use strict';

  /* ---------- mobile nav ---------- */
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('siteNav');
  if(toggle && nav){
    toggle.addEventListener('click', function(){
      var open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function(e){
      if(e.target.closest('a')) { document.body.classList.remove('nav-open'); toggle.setAttribute('aria-expanded','false'); }
    });
  }

  /* ---------- high contrast toggle ---------- */
  var hcKey = 'bermaga_hc_v1';
  var hcBtn = document.getElementById('hcToggle');
  if(hcBtn){
    var applyHc = function(on){
      document.documentElement.classList.toggle('hc', on);
      hcBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      hcBtn.setAttribute('title', on ? 'إيقاف التباين العالي' : 'تشغيل التباين العالي');
    };
    var savedHc = false;
    try { savedHc = localStorage.getItem(hcKey) === '1'; } catch(e){}
    applyHc(savedHc);
    hcBtn.addEventListener('click', function(){
      var on = !document.documentElement.classList.contains('hc');
      try { localStorage.setItem(hcKey, on ? '1' : '0'); } catch(e){}
      applyHc(on);
    });
  }

  /* ---------- reading progress bar ---------- */
  var readBar = document.querySelector('.read-bar i');
  if(readBar){
    var updBar = function(){
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      readBar.style.width = (max > 0 ? Math.min(100, Math.max(0, h.scrollTop / max * 100)) : 0) + '%';
    };
    window.addEventListener('scroll', updBar, {passive:true});
    window.addEventListener('resize', updBar);
    updBar();
  }

  /* ---------- back to top ---------- */
  var backTop = document.getElementById('backTop');
  if(backTop){
    window.addEventListener('scroll', function(){
      backTop.classList.toggle('show', window.scrollY > 600);
    }, {passive:true});
    backTop.addEventListener('click', function(){ window.scrollTo({top:0, behavior:'smooth'}); });
  }

  /* ---------- interactive page: open the viewer at a unit/form anchor ---------- */
  var frame = document.getElementById('viewerFrame');
  if(frame){
    var syncHash = function(){
      if(!location.hash) return;
      var base = frame.getAttribute('data-base') || 'exams/interactive_exam_viewer.html';
      frame.src = base + location.hash;
    };
    window.addEventListener('hashchange', syncHash);
    syncHash();
  }

  /* ---------- glossary filter ---------- */
  var search = document.getElementById('termSearch');
  var units = document.querySelectorAll('.gloss-unit');
  if(search && units.length){
    var chipsBox = document.getElementById('unitChips');
    var info = document.getElementById('filterInfo');
    var empty = document.getElementById('noResults');
    var activeUnit = 'all';
    var rows = Array.prototype.slice.call(document.querySelectorAll('.term-row'));
    var total = rows.length;

    var norm = function(s){
      return (s || '').toString().toLowerCase()
        .replace(/[\u064B-\u0652\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ').trim();
    };
    rows.forEach(function(r){ r.dataset.norm = norm(r.dataset.search || r.textContent); });

    var apply = function(){
      var q = norm(search.value);
      var shown = 0;
      rows.forEach(function(r){
        var okU = activeUnit === 'all' || r.dataset.unit === activeUnit;
        var okQ = !q || r.dataset.norm.indexOf(q) !== -1;
        var show = okU && okQ;
        r.classList.toggle('hide', !show);
        if(show) shown++;
      });
      units.forEach(function(u){
        var any = u.querySelector('.term-row:not(.hide)');
        u.classList.toggle('hide', !any);
        u.querySelectorAll('.gloss-lesson').forEach(function(l){
          var has = l.querySelector('.term-row:not(.hide)');
          l.classList.toggle('hide', !has);
        });
      });
      if(info) info.textContent = 'عرض ' + shown + ' من ' + total + ' مصطلحًا';
      if(empty && shown === 0) empty.classList.add('show');
      if(empty && shown > 0) empty.classList.remove('show');
    };

    if(chipsBox){
      chipsBox.addEventListener('click', function(e){
        var b = e.target.closest('button[data-unit]');
        if(!b) return;
        activeUnit = b.dataset.unit;
        chipsBox.querySelectorAll('button').forEach(function(x){ x.classList.toggle('active', x === b); });
        apply();
      });
    }
    search.addEventListener('input', apply);
    apply();
  }

  /* ---------- lesson progress (localStorage) ---------- */
  var markBtns = document.querySelectorAll('.mark-btn[data-lesson]');
  if(markBtns.length){
    var KEY = 'bermaga_done_v1';
    var load = function(){
      try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch(e){ return []; }
    };
    var save = function(list){
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch(e){}
    };
    var done = load();
    var paint = function(){
      markBtns.forEach(function(b){
        var on = done.indexOf(b.dataset.lesson) !== -1;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.querySelector('.mb-txt').textContent = on ? 'تمت مذاكرته' : 'علّمتُه كمذاكَر';
        var sec = b.closest('.lesson');
        if(sec) sec.classList.toggle('is-done', on);
        var dot = b.parentElement.querySelector('.lsdot');
        if(dot) dot.style.background = on ? 'var(--green)' : '';
      });
      var box = document.getElementById('sideProgress');
      if(box){
        var all = Array.prototype.slice.call(markBtns).map(function(b){ return b.dataset.lesson; });
        var n = all.filter(function(x){ return done.indexOf(x) !== -1; }).length;
        var bar = box.querySelector('.sp-bar i');
        var txt = box.querySelector('.sp-text');
        if(bar) bar.style.width = (all.length ? Math.round(n / all.length * 100) : 0) + '%';
        if(txt) txt.innerHTML = 'أنجزتَ <b>' + n + '</b> من ' + all.length + ' دروس';
      }
    };
    markBtns.forEach(function(b){
      b.addEventListener('click', function(){
        var id = b.dataset.lesson;
        var i = done.indexOf(id);
        if(i === -1) done.push(id); else done.splice(i, 1);
        save(done);
        paint();
      });
    });
    paint();
  }

  /* ---------- extra bilingual explanation (parmaga.com) ---------- */
  document.querySelectorAll('.pm-box').forEach(function(box){
    var btns = box.querySelectorAll('.pm-lang-btns button');
    var pages = Array.prototype.slice.call(box.querySelectorAll('.pm-page'));
    btns.forEach(function(b){
      b.addEventListener('click', function(){
        btns.forEach(function(x){ x.classList.toggle('active', x === b); });
        box.classList.remove('pm-hide-en', 'pm-only-en');
        if(b.dataset.lang === 'ar') box.classList.add('pm-hide-en');
        if(b.dataset.lang === 'en') box.classList.add('pm-only-en');
      });
    });
    var openAll = box.querySelector('.pm-open-all');
    var closeAll = box.querySelector('.pm-close-all');
    if(openAll) openAll.addEventListener('click', function(){ pages.forEach(function(p){ p.open = true; }); });
    if(closeAll) closeAll.addEventListener('click', function(){ pages.forEach(function(p){ p.open = false; }); });

    /* narration audio player (recordings hosted on parmaga.com) */
    var player = box.querySelector('.pm-player');
    if(player){
      var el = player.querySelector('.pm-audio-el');
      var playBtn = player.querySelector('.pm-play');
      var now = player.querySelector('.pm-player-now');
      var langBtns = Array.prototype.slice.call(player.querySelectorAll('.pm-aud-lang button'));
      var stepBtns = Array.prototype.slice.call(player.querySelectorAll('.pm-step'));
      var base = player.getAttribute('data-base') || '';
      var ver = player.getAttribute('data-ver') || '';
      var toList = function(s){
        return (s || '').split(',').filter(function(x){ return x !== ''; }).map(Number);
      };
      var lists = { ar: toList(player.getAttribute('data-ar')), en: toList(player.getAttribute('data-en')) };
      var lang = 'ar', idx = 0, playing = false;
      var pad = function(n){ return ('000' + n).slice(-3); };
      var list = function(){ return lists[lang] || []; };
      var paintPlayer = function(){
        var l = list();
        if(now){
          if(l.length){
            now.textContent = 'الصفحة ' + l[idx] + ' من ' + l[l.length - 1] + ' · ' + (lang === 'ar' ? 'عربي' : 'English');
          } else {
            now.textContent = 'لا يوجد تسجيل صوتي لهذه اللغة';
          }
        }
        if(playBtn) playBtn.textContent = playing ? '⏸ إيقاف التسجيل' : '▶ استمع للشرح كاملًا';
        langBtns.forEach(function(b){ b.classList.toggle('active', b.dataset.lang === lang); });
      };
      var srcFor = function(i, lg){
        var l = lists[lg] || [];
        if(!l.length) return '';
        return base + 'page-' + pad(l[i]) + '-' + lg + '.mp3' + (ver ? '?v=' + ver : '');
      };
      var load = function(autoplay){
        var l = list();
        if(!l.length) { paintPlayer(); return; }
        if(idx < 0) idx = l.length - 1;
        if(idx >= l.length) idx = 0;
        el.src = srcFor(idx, lang);
        paintPlayer();
        if(autoplay){
          var p = el.play();
          if(p && p.catch) p.catch(function(){});
        }
      };
      el.addEventListener('play', function(){ playing = true; paintPlayer(); });
      el.addEventListener('pause', function(){ playing = false; paintPlayer(); });
      el.addEventListener('ended', function(){
        var l = list();
        if(idx < l.length - 1){ idx++; load(true); }
        else {
          playing = false;
          if(now) now.textContent = 'انتهى التسجيل (' + (lang === 'ar' ? 'عربي' : 'English') + ')';
          paintPlayer();
          if(now) now.textContent = 'انتهى التسجيل (' + (lang === 'ar' ? 'عربي' : 'English') + ')';
        }
      });
      el.addEventListener('error', function(){
        playing = false;
        if(now) now.textContent = 'تعذّر تحميل التسجيل — تأكد من الاتصال بالإنترنت';
      });
      if(playBtn){
        playBtn.addEventListener('click', function(){
          if(!el.getAttribute('src')){ idx = 0; load(true); return; }
          if(el.paused){ var p = el.play(); if(p && p.catch) p.catch(function(){}); }
          else el.pause();
        });
      }
      langBtns.forEach(function(b){
        b.addEventListener('click', function(){
          if(b.dataset.lang === lang) return;
          var cur = list()[idx];
          lang = b.dataset.lang;
          var nl = list();
          var at = nl.indexOf(cur);
          idx = at === -1 ? 0 : at;
          if(el.getAttribute('src')) load(!el.paused);
          else paintPlayer();
        });
      });
      stepBtns.forEach(function(b){
        b.addEventListener('click', function(){
          var d = parseInt(b.getAttribute('data-step'), 10) || 0;
          var l = list();
          if(!l.length) return;
          idx = (idx + d + l.length) % l.length;
          if(el.getAttribute('src')) load(!el.paused && !el.ended);
          else paintPlayer();
        });
      });
      box.addEventListener('click', function(e){
        var ab = e.target.closest('.pm-aud-btn');
        if(!ab) return;
        var page = parseInt(ab.getAttribute('data-aud-page'), 10);
        var lg = ab.getAttribute('data-aud-lang');
        lang = lg;
        var l = list();
        var at = l.indexOf(page);
        idx = at === -1 ? 0 : at;
        load(true);
        player.classList.add('flash');
        setTimeout(function(){ player.classList.remove('flash'); }, 1400);
      });
      paintPlayer();
    }
  });

  /* ---------- lessons page filter ---------- */
  var lsearch = document.getElementById('lessonSearch');
  var lcards = document.querySelectorAll('#lessonsList .lesson-card');
  if(lsearch && lcards.length){
    var lchips = document.getElementById('lessonChips');
    var linfo = document.getElementById('lessonsInfo');
    var lno = document.getElementById('lessonsNo');
    var lactive = 'all';
    var ln = function(s){
      return (s || '').toString().toLowerCase()
        .replace(/[\u064B-\u0652\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ').trim();
    };
    var lapply = function(){
      var q = ln(lsearch.value);
      var shown = 0;
      lcards.forEach(function(c){
        var okU = lactive === 'all' || c.dataset.unit === lactive;
        var okQ = !q || ln(c.dataset.search).indexOf(q) !== -1;
        var show = okU && okQ;
        c.classList.toggle('hide', !show);
        var item = c.closest('.lesson-item');
        if(item) item.classList.toggle('hide', !show);
        if(show) shown++;
      });
      document.querySelectorAll('.unit-block').forEach(function(blk){
        var any = blk.querySelector('.lesson-card:not(.hide)');
        blk.classList.toggle('hide', !any);
      });
      if(linfo) linfo.textContent = 'عرض ' + shown + ' من ' + lcards.length + ' درسًا';
      if(lno) lno.classList.toggle('show', shown === 0);
    };
    if(lchips){
      lchips.addEventListener('click', function(e){
        var b = e.target.closest('button[data-unit]');
        if(!b) return;
        lactive = b.dataset.unit;
        lchips.querySelectorAll('button').forEach(function(x){ x.classList.toggle('active', x === b); });
        lapply();
      });
    }
    lsearch.addEventListener('input', lapply);
    lapply();
  }

  /* ---------- flashcards ---------- */
  var fcData = document.getElementById('fcData');
  if(fcData){
    var terms = [];
    try { terms = JSON.parse(fcData.textContent); } catch(e){}
    var card = document.getElementById('fcCard');
    var elTerm = document.getElementById('fcTerm');
    var elEn = document.getElementById('fcEn');
    var elMean = document.getElementById('fcMean');
    var elKick = document.getElementById('fcKick');
    var elCount = document.getElementById('fcCount');
    var elBar = document.querySelector('#fcProgress i');
    var selUnit = document.getElementById('fcUnit');
    var deck = [], idx = 0;

    var build = function(){
      var u = selUnit ? selUnit.value : 'all';
      deck = terms.filter(function(t){ return u === 'all' || String(t.u) === u; });
      idx = 0;
      show();
    };
    var show = function(){
      if(!deck.length){ elTerm.textContent = 'لا توجد مصطلحات'; elEn.textContent = ''; elMean.textContent = ''; return; }
      var t = deck[idx];
      card.classList.remove('flipped');
      elKick.textContent = 'الوحدة ' + t.u + ' · الدرس ' + t.c;
      elTerm.textContent = t.a;
      elEn.textContent = t.e;
      elMean.innerHTML = t.m;
      elCount.textContent = 'البطاقة ' + (idx + 1) + ' من ' + deck.length;
      if(elBar) elBar.style.width = (deck.length ? Math.round((idx + 1) / deck.length * 100) : 0) + '%';
    };
    var go = function(d){
      if(!deck.length) return;
      idx = (idx + d + deck.length) % deck.length;
      show();
    };
    var shuffle = function(){
      for(var i = deck.length - 1; i > 0; i--){
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
      }
      idx = 0; show();
    };
    if(card){
      card.addEventListener('click', function(){ card.classList.toggle('flipped'); });
    }
    var prev = document.getElementById('fcPrev');
    var next = document.getElementById('fcNext');
    var shuf = document.getElementById('fcShuffle');
    var flip = document.getElementById('fcFlip');
    if(prev) prev.addEventListener('click', function(){ go(-1); });
    if(next) next.addEventListener('click', function(){ go(1); });
    if(shuf) shuf.addEventListener('click', shuffle);
    if(flip) flip.addEventListener('click', function(){ card.classList.toggle('flipped'); });
    if(selUnit) selUnit.addEventListener('change', build);
    document.addEventListener('keydown', function(e){
      if(e.target.closest('input, select, textarea')) return;
      if(e.key === 'ArrowLeft') go(1);
      else if(e.key === 'ArrowRight') go(-1);
      else if(e.key === ' ' && e.target === document.body){ e.preventDefault(); card.classList.toggle('flipped'); }
    });
    build();
  }
})();
