(function(){
  'use strict';
  var outEl, statusEl, infoEl;
  var state = { mode:'answers', built:false, builtMode:null, pages:0, busy:false };
  var coverTop=null, coverInstr=null, stream=null, streamMode=null;
  var PAGE_HTML = "<div class='frame'><div class='pf-head'><span class='pf-left'>البرمجة والذكاء الاصطناعي — الصف الثاني الثانوي (البكالوريا المصرية)</span><span class='pf-title'></span></div><div class='body-area'></div><div class='pf-foot'><span class='pf-right'></span><span class='pf-center'></span><span class='pf-left'>النماذج الامتحانية المعيارية — 38 نموذجًا</span></div></div>";

  function qs(sel, root){ return (root||document).querySelector(sel); }
  function mk(tag, cls){ var d=document.createElement(tag); if(cls) d.className=cls; return d; }
  function txt(n){ return n ? n.textContent.replace(/\s+/g,' ').trim() : ''; }

  function strip(n){
    if(n.nodeType!==1) return n;
    if(n.id) n.removeAttribute('id');
    var ids = n.querySelectorAll('[id]'), i;
    for(i=0;i<ids.length;i++) ids[i].removeAttribute('id');
    var ds = n.querySelectorAll('details.ans');
    for(i=0;i<ds.length;i++) if(ds[i].parentNode) ds[i].parentNode.removeChild(ds[i]);
    return n;
  }

  function cloneBlock(node, mode){
    var c = node.cloneNode(true);
    if(mode==='student' && node.nodeType===1 && node.matches && node.matches('.q-item.essay-q')){
      var wrap = mk('div','pg-answer-inline');
      var ms = node.querySelectorAll('details.ans .model'), i;
      for(i=0;i<ms.length;i++) wrap.appendChild(ms[i].cloneNode(true));
      if(ms.length) c.appendChild(wrap);
    }
    return strip(c);
  }

  /* ---------- collect the printable source (screen DOM -> flat block list) ---------- */
  function collect(mode){
    var src = document.getElementById('screen-root');
    var wrap = qs('.wrap', src);
    coverTop = strip(qs('.top', src).cloneNode(true));
    var instr = null, i;
    for(i=0;i<wrap.children.length;i++){
      if(wrap.children[i].classList.contains('instructions')){ instr = wrap.children[i]; break; }
    }
    coverInstr = instr ? strip(instr.cloneNode(true)) : null;

    var blocks = [];
    function push(node, title, heading){
      if(!node || !node.matches) return;
      if(node.matches('details.ans, .toc-block')) return;
      blocks.push({ node: cloneBlock(node, mode), title: title||'', heading: !!heading });
    }

    function addForm(formEl, isComp, shortUnit){
      var cur = shortUnit || 'نموذج', k, c, shortName;
      for(k=0;k<formEl.children.length;k++){
        c = formEl.children[k];
        if(c.matches('details.ans, .toc-block')) continue;
        if(c.matches('.form-head')){
          shortName = (txt(qs('h2', c)) || '').split(' — ')[0];
          cur = isComp ? shortName : (shortUnit + ' — ' + shortName);
          push(c, cur, true); continue;
        }
        if(c.matches('h3.q')){ push(c, cur, true); continue; }
        push(c, cur, false);
      }
    }

    function addKeys(keysEl, isComp, shortUnit){
      var cur = isComp ? 'مفاتيح النماذج الشاملة' : ('مفاتيح ' + shortUnit), k, c, shortName;
      for(k=0;k<keysEl.children.length;k++){
        c = keysEl.children[k];
        if(c.matches('details.ans, .toc-block')) continue;
        if(c.matches('.unit-title')){ cur = txt(qs('h2', c)) || cur; push(c, cur, true); continue; }
        if(c.matches('.form-head')){
          shortName = (txt(qs('h2', c)) || '').replace(/^مفتاح\s+/, '').split(' — ')[0];
          cur = (isComp ? 'مفاتيح الشاملة' : ('مفاتيح ' + shortUnit)) + ' — ' + shortName;
          push(c, cur, true); continue;
        }
        if(c.matches('h3.q')){ push(c, cur, true); continue; }
        push(c, cur, false);
      }
    }

    function addQA(qaEl){
      var cur = 'تقرير ضبط الجودة الآلي', skip = [], k, c;
      if(mode==='student'){
        for(k=0;k<qaEl.children.length;k++){
          c = qaEl.children[k];
          if(c.matches('.comp-qa')){
            skip.push(c);
            if(c.previousElementSibling && c.previousElementSibling.matches('h3')) skip.push(c.previousElementSibling);
          }
        }
      }
      function addOne(node){
        if(node.matches('h2, h3')) push(node, cur, true); else push(node, cur, false);
      }
      for(k=0;k<qaEl.children.length;k++){
        c = qaEl.children[k];
        if(skip.indexOf(c) >= 0) continue;
        if(c.matches('.comp-qa')){
          if(mode==='answers') for(var j=0;j<c.children.length;j++) addOne(c.children[j]);
          continue;
        }
        addOne(c);
      }
    }

    function addUnit(unitEl){
      var isComp = unitEl.classList.contains('comp-block');
      var unitName = '', shortUnit = '', k, c;
      for(k=0;k<unitEl.children.length;k++){
        c = unitEl.children[k];
        if(c.matches('.toc-block')) continue;
        if(c.matches('.unit-title')){
          unitName = txt(qs('h2', c)) || txt(c);
          shortUnit = unitName.split(':')[0] || unitName;
          push(c, unitName, true); continue;
        }
        if(c.matches('article.form-block')){ addForm(c, isComp, shortUnit); continue; }
        if(c.matches('.print-keys')){ if(mode==='answers') addKeys(c, isComp, shortUnit); continue; }
      }
    }

    for(i=0;i<wrap.children.length;i++){
      var wc = wrap.children[i];
      if(wc.matches('nav, .toolbar, .toc-block')) continue;
      if(wc.matches('.instructions')) continue; /* shown once on the cover page */
      if(wc.matches('#qa')){ addQA(wc); continue; }
      if(wc.matches('.unit-block')) addUnit(wc);
    }
    return blocks;
  }

  /* ---------- page skeleton ---------- */
  function newPage(k, title){
    var p = mk('section','page');
    p.innerHTML = PAGE_HTML;
    var body = p.querySelector('.body-area');
    body.style.setProperty('--k', String(k));
    return { el:p, body:body, title:title||'' };
  }

  /* ---------- one pagination pass at font factor k ---------- */
  function packOnce(blocks, mode, k, final){
    outEl.innerHTML = '';
    var pages = [];

    var cover = newPage(1, 'الغلاف');
    cover.body.classList.add('pg-cover-body');
    cover.body.appendChild(cloneBlock(coverTop, null));
    if(coverInstr) cover.body.appendChild(cloneBlock(coverInstr, null));
    var note = mk('div','pg-cover-note');
    cover.body.appendChild(note);
    outEl.appendChild(cover.el); pages.push(cover);

    var cur = newPage(k, '');
    outEl.appendChild(cur.el); pages.push(cur);

    function contentHeight(p){
      var ch = p.body.children;
      if(!ch.length) return 0;
      var last = ch[ch.length - 1];
      var top = p.body.getBoundingClientRect().top;
      return last.getBoundingClientRect().bottom - top;
    }
    function overflow(p){ return contentHeight(p) > p.body.clientHeight + 1; }
    function newCur(){ cur = newPage(k, ''); outEl.appendChild(cur.el); pages.push(cur); }
    function setTitle(p, t){ if(!p.title && t) p.title = t; }
    function appendAll(page, nodes){ for(var i=0;i<nodes.length;i++) page.body.appendChild(nodes[i]); }
    function detachAll(page, nodes){ for(var i=0;i<nodes.length;i++) if(nodes[i].parentNode===page.body) page.body.removeChild(nodes[i]); }

    function shrinkToFit(page){
      var f = parseFloat(page.body.style.getPropertyValue('--k')) || k, g = 0;
      while(overflow(page) && f > 0.6 && g < 40){
        f = Math.max(0.6, f * 0.96);
        page.body.style.setProperty('--k', f.toFixed(3));
        g++;
      }
    }

    function fitCount(page, parent, kids){
      if(!kids.length) return 0;
      var i;
      for(i=0;i<kids.length;i++) parent.removeChild(kids[i]);
      var lo = 1, hi = kids.length, best = 0;
      while(lo <= hi){
        var mid = (lo + hi) >> 1, a;
        for(a=0;a<mid;a++) parent.appendChild(kids[a]);
        if(!overflow(page)){ best = mid; lo = mid + 1; } else { hi = mid - 1; }
        for(a=0;a<mid;a++) parent.removeChild(kids[a]);
      }
      for(i=0;i<kids.length;i++) parent.appendChild(kids[i]);
      return best;
    }

    function tableRows(t){
      return t.tBodies && t.tBodies[0] ? Array.prototype.slice.call(t.tBodies[0].rows) : [];
    }
    function makeTableCont(t, rest){
      if(!rest.length) return null;
      var c = t.cloneNode(false);
      if(t.tHead) c.appendChild(t.tHead.cloneNode(true));
      var tb = document.createElement('tbody');
      for(var i=0;i<rest.length;i++) tb.appendChild(rest[i]);
      c.appendChild(tb);
      return c;
    }

    function placeTable(headsIn, table, title){
      var heads = headsIn.slice(), t = table, guard = 0;
      while(t && guard++ < 1000){
        appendAll(cur, heads);
        cur.body.appendChild(t);
        if(!overflow(cur)){ setTitle(cur, title); return; }
        var tb = t.tBodies[0], rows = tableRows(t);
        if(!rows.length){
          if(cur.body.children.length === heads.length + 1){ shrinkToFit(cur); setTitle(cur, title); return; }
          detachAll(cur, heads);
          if(t.parentNode===cur.body) cur.body.removeChild(t);
          newCur(); continue;
        }
        var n = fitCount(cur, rows[0].parentNode, rows);
        if(n <= 0){
          detachAll(cur, heads);
          if(t.parentNode===cur.body) cur.body.removeChild(t);
          if(cur.body.children.length === 0){
            var restAll = rows.slice(1), d;
            for(d=1;d<rows.length;d++) rows[0].parentNode.removeChild(rows[d]);
            appendAll(cur, heads); cur.body.appendChild(t);
            shrinkToFit(cur); setTitle(cur, title);
            t = makeTableCont(t, restAll); heads = [];
            if(!t) return;
            newCur(); continue;
          }
          newCur(); continue;
        }
        var rest = rows.slice(n), r;
        for(r=0;r<rest.length;r++) rows[0].parentNode.removeChild(rest[r]);
        setTitle(cur, title);
        t = makeTableCont(t, rest); heads = [];
        newCur();
      }
    }

    function makeGenericCont(el, rest, consumed){
      if(!rest.length) return null;
      var c = el.cloneNode(false);
      c.removeAttribute('style');
      if(c.tagName === 'OL'){
        var st = parseInt(el.getAttribute('start') || '1', 10);
        c.setAttribute('start', String(st + consumed));
      }
      for(var i=0;i<rest.length;i++) c.appendChild(rest[i]);
      return c;
    }

    function placeGeneric(headsIn, node, title){
      var heads = headsIn.slice(), n = node, guard = 0;
      while(n && guard++ < 1000){
        appendAll(cur, heads);
        cur.body.appendChild(n);
        if(!overflow(cur)){ setTitle(cur, title); return; }
        var kids = [], i;
        for(i=0;i<n.children.length;i++) if(!n.children[i].matches('details.ans')) kids.push(n.children[i]);
        if(!kids.length){
          if(cur.body.children.length === heads.length + 1){ shrinkToFit(cur); setTitle(cur, title); return; }
          detachAll(cur, heads);
          if(n.parentNode===cur.body) cur.body.removeChild(n);
          newCur(); continue;
        }
        var parent = kids[0].parentNode;
        var best = fitCount(cur, parent, kids);
        if(best <= 0){
          detachAll(cur, heads);
          if(n.parentNode===cur.body) cur.body.removeChild(n);
          if(cur.body.children.length === 0){
            var rest0 = kids.slice(1);
            for(i=1;i<kids.length;i++) parent.removeChild(kids[i]);
            appendAll(cur, heads); cur.body.appendChild(n);
            shrinkToFit(cur); setTitle(cur, title);
            n = makeGenericCont(n, rest0, 1); heads = [];
            if(!n) return;
            newCur(); continue;
          }
          newCur(); continue;
        }
        var restK = kids.slice(best);
        for(i=0;i<restK.length;i++) parent.removeChild(restK[i]);
        setTitle(cur, title);
        n = makeGenericCont(n, restK, best); heads = [];
        newCur();
      }
    }

    function placeGroup(nodes, main, title){
      appendAll(cur, nodes);
      if(!overflow(cur)){ setTitle(cur, title); return; }
      detachAll(cur, nodes);
      if(main.tagName === 'TABLE'){ placeTable(nodes.slice(0, nodes.length - 1), main, title); return; }
      if(main.children && main.children.length > 1){ placeGeneric(nodes.slice(0, nodes.length - 1), main, title); return; }
      if(cur.body.children.length > 0){ newCur(); placeGroup(nodes, main, title); return; }
      appendAll(cur, nodes); shrinkToFit(cur); setTitle(cur, title);
    }

    var heads = [], headTitle = '', bi, b, nodes;
    for(bi=0; bi<blocks.length; bi++){
      b = blocks[bi];
      if(b.heading){
        heads.push(cloneBlock(b.node, null));
        if(b.title) headTitle = b.title;
        continue;
      }
      nodes = heads.slice();
      nodes.push(cloneBlock(b.node, null));
      placeGroup(nodes, nodes[nodes.length - 1], b.title || headTitle);
      heads = []; headTitle = '';
    }
    if(heads.length){
      var hs = heads.slice();
      appendAll(cur, hs);
      if(overflow(cur)){ detachAll(cur, hs); newCur(); appendAll(cur, hs); }
      if(headTitle) setTitle(cur, headTitle);
    }

    if(final){
      for(var s=1; s<pages.length; s++){
        var pg = pages[s];
        if(s === pages.length - 1){ pg.body.style.justifyContent = 'flex-start'; continue; }
        var baseK = parseFloat(pg.body.style.getPropertyValue('--k')) || k;
        var used = contentHeight(pg), avail = pg.body.clientHeight, g = 0;
        if(used > 0 && avail > used){
          var fac = Math.min(1.06, avail / used);
          while(fac > 1.001 && g < 30){
            pg.body.style.setProperty('--k', (baseK * fac).toFixed(3));
            if(!overflow(pg)) break;
            fac -= 0.01; g++;
          }
          if(fac <= 1.001) pg.body.style.setProperty('--k', baseK.toFixed(3));
        }
        pg.body.style.justifyContent = 'space-between';
      }
      var total = pages.length, i;
      for(i=0;i<total;i++){
        var p2 = pages[i];
        if(p2.title){
          var tr = qs('.pf-right', p2.el); if(tr) tr.textContent = p2.title;
          var tp = qs('.pf-title', p2.el); if(tp) tp.textContent = p2.title;
        }
        var pc = qs('.pf-center', p2.el);
        if(pc) pc.textContent = 'صفحة ' + (i + 1) + ' من ' + total;
      }
      note.innerHTML = '<b>وضع الطباعة:</b> ' +
        (mode === 'answers'
          ? 'مع الإجابات والمفاتيح — مفاتيح كل وحدة (وتشمل الإجابات النموذجية للمقالي ودراسة الحالة) بعد نماذجها وقبل الوحدة التالية، ثم النماذج الشاملة ومفاتيحها.'
          : 'نسخة الطالب — النماذج فقط مع الإجابات النموذجية للمقالي ودراسة الحالة، ودون المفاتيح الموضوعية.') +
        '<br><b>عدد الصفحات المحسوبة تلقائيًا:</b> ' + total + ' صفحة A4 — أقل عدد ممكن بأقل فراغ، وبالألوان نفسها التي تظهر في المتصفح.';
    }

    var free = 0;
    for(var pi=1; pi<pages.length; pi++){
      var pf = pages[pi];
      free += Math.max(0, pf.body.clientHeight - contentHeight(pf));
    }
    return { pages: pages.length, free: free };
  }

  /* ---------- choose the font factor: fewest pages, then least free space ---------- */
  function rebuild(){
    var mode = state.mode;
    if(!stream || streamMode !== mode){ stream = collect(mode); streamMode = mode; }
    var ks = [0.93,0.95,0.97,0.99,1.01,1.03,1.05,1.06];
    var best = null, t0 = Date.now(), i;
    for(i=0;i<ks.length;i++){
      var trial = packOnce(stream, mode, ks[i], false);
      var cand = { k: ks[i], pages: trial.pages, free: trial.free };
      if(!best || cand.pages < best.pages || (cand.pages === best.pages && cand.free < best.free - 1)) best = cand;
      if(cand.pages > best.pages) break;
      if(i > 0 && Date.now() - t0 > 7000) break;
    }
    var fin = packOnce(stream, mode, best.k, true);
    state.built = true; state.builtMode = mode; state.pages = fin.pages;
    if(infoEl) infoEl.textContent = 'صفحات الطباعة: ' + fin.pages + ' صفحة A4 — ' + (mode === 'answers' ? 'مع الإجابات والمفاتيح' : 'نسخة الطالب فقط');
    return fin;
  }

  /* ---------- answer / print modes ---------- */
  function setMode(m){
    state.mode = (m === 'student') ? 'student' : 'answers';
    document.body.classList.toggle('student-copy', state.mode === 'student');
    document.body.classList.toggle('print-with-answers', state.mode === 'answers');
    var cb = document.getElementById('studentCopy');
    if(cb) cb.checked = (state.mode === 'student');
  }

  function ensureBuilt(cb){
    if(state.built && state.builtMode === state.mode){ cb(); return; }
    if(state.busy){ cb(); return; }
    state.busy = true;
    if(statusEl){ statusEl.classList.add('on'); statusEl.textContent = 'جارٍ توزيع الصفحات تلقائيًا على أقل عدد من أوراق A4…'; }
    setTimeout(function(){
      try { rebuild(); } catch(err){ if(window.console) console.error(err); }
      state.busy = false;
      if(statusEl) statusEl.classList.remove('on');
      cb();
    }, 60);
  }

  window.printWithAnswers = function(){ setMode('answers'); ensureBuilt(function(){ window.print(); }); };
  window.printWithoutAnswers = function(){ setMode('student'); ensureBuilt(function(){ window.print(); }); };
  window.toggleAnswers = function(){
    setMode(state.mode === 'answers' ? 'student' : 'answers');
    if(infoEl) infoEl.textContent = 'وضع الطباعة: ' + (state.mode === 'answers' ? 'مع الإجابات والمفاتيح' : 'نسخة الطالب فقط') + ' — يُحسب عدد الصفحات عند الطباعة.';
  };
  window.toggleAllDetails = function(){
    var ds = document.querySelectorAll('#screen-root details.ans'), i, openAll = false;
    for(i=0;i<ds.length;i++) if(!ds[i].open){ openAll = true; break; }
    for(i=0;i<ds.length;i++) ds[i].open = openAll;
  };

  window.addEventListener('beforeprint', function(){
    if(!state.built || state.builtMode !== state.mode){
      try { rebuild(); } catch(err){ if(window.console) console.error(err); }
    }
  });

  function init(){
    outEl = document.getElementById('pages-out');
    statusEl = document.getElementById('pgStatus');
    infoEl = document.getElementById('pgInfo');
    setMode('answers');
    if(infoEl) infoEl.textContent = 'وضع الطباعة: مع الإجابات والمفاتيح — تُحسب الصفحات تلقائيًا عند الطباعة.';
    var cb = document.getElementById('studentCopy');
    if(cb) cb.addEventListener('change', function(){
      setMode(this.checked ? 'student' : 'answers');
      if(infoEl) infoEl.textContent = 'وضع الطباعة: ' + (this.checked ? 'نسخة الطالب فقط' : 'مع الإجابات والمفاتيح') + ' — تُحسب الصفحات عند الطباعة.';
    });
  }
  window.__examPrint = { rebuild: rebuild, setMode: setMode, state: state, collect: function(){ return collect(state.mode); } };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
