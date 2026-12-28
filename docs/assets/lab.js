/* ==========================================================================
   المعمل الافتراضي — تجارب تفاعلية لمنهج البرمجة والذكاء الاصطناعي
   1) مختبر التشفير   2) مختبر الويب (عميل/خادم)   3) مختبر تجربة المستخدم
   4) مختبر البيانات  5) مختبر تعلّم الآلة
   ========================================================================== */
(function(){
  'use strict';
  var $ = function(id){ return document.getElementById(id); };
  var ESC = {'&':'&amp;','<':'&lt;','>':'&gt;'};
  var esc = function(s){ return String(s).replace(/[&<>]/g, function(c){ return ESC[c]; }); };
  var clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };

  /* ================= 1) مختبر التشفير ================= */
  (function(){
    var txt = $('ccText'), key = $('ccKey'), keyVal = $('ccKeyVal'), enc = $('ccEnc'), dec = $('ccDec');
    if(!txt || !key || !enc) return;
    var shift = function(s, k){
      return s.replace(/[A-Za-z]/g, function(ch){
        var base = ch <= 'Z' ? 65 : 97;
        return String.fromCharCode((ch.charCodeAt(0) - base + k + 26 * 10) % 26 + base);
      });
    };
    var update = function(){
      var k = parseInt(key.value, 10) || 0;
      if(keyVal) keyVal.textContent = k;
      var src = txt.value;
      var c = shift(src, k);
      enc.textContent = c || '—';
      if(dec) dec.textContent = shift(c, 26 - k) || '—';
    };
    $(txt) && txt.addEventListener('input', update);
    key.addEventListener('input', update);
    document.querySelectorAll('.cc-preset').forEach(function(b){
      b.addEventListener('click', function(){
        key.value = b.getAttribute('data-key');
        update();
      });
    });
    update();
  })();

  /* ================= 2) مختبر الويب: رحلة الطلب ================= */
  (function(){
    var runBtn = $('wsRun'), resetBtn = $('wsReset'), packet = $('wsPacket'), log = $('wsLog');
    if(!runBtn || !packet || !log) return;
    var steps = Array.prototype.slice.call(log.querySelectorAll('li'));
    var timers = [];
    var running = false;
    var STOP = { x: 130, y: 108 }, CLIENT = { x: 660, y: 108 };
    var setPos = function(x, y){ packet.setAttribute('cx', x); packet.setAttribute('cy', y); };
    var clear = function(){
      timers.forEach(clearTimeout); timers = [];
      steps.forEach(function(li){ li.classList.remove('show'); });
      packet.style.opacity = '0';
      setPos(CLIENT.x, CLIENT.y);
      running = false;
      runBtn.disabled = false;
      runBtn.textContent = 'اطلب الصفحة من الخادم';
    };
    var anim = function(to, dur, done){
      var from = { x: parseFloat(packet.getAttribute('cx')), y: parseFloat(packet.getAttribute('cy')) };
      var t0 = null;
      packet.style.opacity = '1';
      var tick = function(ts){
        if(!t0) t0 = ts;
        var p = clamp((ts - t0) / dur, 0, 1);
        var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        setPos(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e);
        if(p < 1) requestAnimationFrame(tick); else if(done) done();
      };
      requestAnimationFrame(tick);
    };
    var later = function(fn, ms){ timers.push(setTimeout(fn, ms)); };
    runBtn.addEventListener('click', function(){
      if(running) return;
      running = true;
      runBtn.disabled = true;
      runBtn.textContent = 'جارٍ إرسال الطلب…';
      setPos(CLIENT.x, CLIENT.y);
      steps[0] && steps[0].classList.add('show');
      anim(STOP, 900, function(){
        steps[1] && steps[1].classList.add('show');
        later(function(){
          anim(CLIENT, 900, function(){
            steps[2] && steps[2].classList.add('show');
            later(function(){
              anim(STOP, 700, function(){
                anim(CLIENT, 700, function(){
                  steps[3] && steps[3].classList.add('show');
                  running = false;
                  runBtn.disabled = false;
                  runBtn.textContent = 'أعد الطلب مرة أخرى';
                });
              });
            }, 350);
          });
        }, 550);
      });
    });
    if(resetBtn) resetBtn.addEventListener('click', clear);
    clear();
  })();

  /* ================= 3) مختبر تجربة المستخدم ================= */
  (function(){
    var stage = $('uxStage'), bad = $('uxBad'), good = $('uxGood'), mock = $('uxMock');
    if(!stage || !bad || !good) return;
    var apply = function(isGood){
      stage.classList.toggle('is-good', isGood);
      if(mock) mock.classList.toggle('good', isGood);
      if(mock) mock.classList.toggle('bad', !isGood);
      bad.setAttribute('aria-pressed', isGood ? 'false' : 'true');
      good.setAttribute('aria-pressed', isGood ? 'true' : 'false');
    };
    bad.addEventListener('click', function(){ apply(false); });
    good.addEventListener('click', function(){ apply(true); });
    apply(false);
  })();

  /* ================= 4) مختبر البيانات ================= */
  (function(){
    var inp = $('dataInput'), chart = $('dataChart'), note = $('dataNote');
    if(!inp || !chart) return;
    var DEFAULT = '12, 15, 14, 10, 18, 13';
    var parse = function(s){
      return (s || '').split(/[\s,،;]+/).map(function(x){ return parseFloat(x); })
        .filter(function(x){ return isFinite(x); }).slice(0, 16);
    };
    var fmt = function(n){ return (Math.round(n * 100) / 100).toLocaleString('en-US'); };
    var draw = function(vals, showOutlier){
      var W = 640, H = 250, L = 38, R = 14, T = 22, B = 34;
      var max = Math.max.apply(null, vals.concat([1]));
      var min = Math.min.apply(null, vals.concat([0]));
      if(min > 0) min = 0;
      var span = (max - min) || 1;
      var bw = (W - L - R) / vals.length;
      var out = ['<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" stroke="#0E3F73" stroke-width="2"/>'];
      out.push('<line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (H - B) + '" stroke="#0E3F73" stroke-width="2"/>');
      for(var g = 0; g <= 2; g++){
        var gv = Math.round((min + span * g / 2) * 100) / 100;
        var gy = H - B - (gv - min) / span * (H - T - B);
        out.push('<line x1="' + L + '" y1="' + gy + '" x2="' + (W - R) + '" y2="' + gy + '" stroke="#C3D8E6" stroke-dasharray="4 4"/>');
        out.push('<text x="' + (L - 7) + '" y="' + (gy + 4) + '" font-size="11" fill="#3F555C" text-anchor="end">' + gv + '</text>');
      }
      vals.forEach(function(v, i){
        var h = Math.max(2, (v - min) / span * (H - T - B));
        var x = L + i * bw + bw * 0.18;
        var w = bw * 0.64;
        var isOut = showOutlier && i === vals.length - 1;
        out.push('<rect x="' + x + '" y="' + (H - B - h) + '" width="' + w + '" height="' + h + '" rx="4" fill="' + (isOut ? '#D8661A' : '#0E3F73') + '"/>');
        out.push('<text x="' + (x + w / 2) + '" y="' + (H - B - h - 6) + '" font-size="12" font-weight="700" fill="' + (isOut ? '#B03A10' : '#0E3F73') + '" text-anchor="middle">' + v + '</text>');
        out.push('<text x="' + (x + w / 2) + '" y="' + (H - B + 17) + '" font-size="11" fill="#3F555C" text-anchor="middle">' + (showOutlier && i === vals.length - 1 ? 'شاذة' : ('#' + (i + 1))) + '</text>');
      });
      chart.innerHTML = out.join('');
    };
    var update = function(){
      var vals = parse(inp.value);
      if(!vals.length){ chart.innerHTML = ''; return; }
      var sorted = vals.slice().sort(function(a, b){ return a - b; });
      var n = vals.length;
      var mean = vals.reduce(function(a, b){ return a + b; }, 0) / n;
      var median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
      var range = sorted[n - 1] - sorted[0];
      var setTxt = function(id, v){ var el = $(id); if(el) el.textContent = v; };
      setTxt('stCount', n); setTxt('stMean', fmt(mean)); setTxt('stMedian', fmt(median)); setTxt('stRange', fmt(range));
      var isOut = vals.length > 6 && vals[vals.length - 1] === 45 && inp.getAttribute('data-outlier') === '1';
      draw(vals, isOut);
      if(note){
        if(isOut){
          note.style.display = '';
        } else {
          note.style.display = 'none';
        }
      }
    };
    inp.addEventListener('input', function(){ inp.removeAttribute('data-outlier'); update(); });
    var outBtn = $('dataOutlier'), rstBtn = $('dataReset');
    if(outBtn) outBtn.addEventListener('click', function(){
      var vals = parse(inp.value);
      if(vals.length < 8) vals.push(45);
      inp.value = vals.join(', ');
      inp.setAttribute('data-outlier', '1');
      update();
    });
    if(rstBtn) rstBtn.addEventListener('click', function(){
      inp.value = DEFAULT;
      inp.removeAttribute('data-outlier');
      update();
    });
    inp.value = DEFAULT;
    update();
  })();

  /* ================= 5) مختبر تعلّم الآلة ================= */
  (function(){
    var cv = $('mlCanvas');
    if(!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height, PAD = 44;
    var res = $('mlResult');
    var modeBtns = Array.prototype.slice.call(document.querySelectorAll('.ml-mode button'));
    var trainBtn = $('mlTrain'), clearBtn = $('mlClear');
    var DEFAULT = [
      { x: 0.72, y: 0.78, c: 0 }, { x: 0.82, y: 0.68, c: 0 }, { x: 0.66, y: 0.86, c: 0 },
      { x: 0.88, y: 0.8, c: 0 }, { x: 0.76, y: 0.6, c: 0 }, { x: 0.62, y: 0.74, c: 0 },
      { x: 0.18, y: 0.24, c: 1 }, { x: 0.28, y: 0.16, c: 1 }, { x: 0.34, y: 0.36, c: 1 },
      { x: 0.14, y: 0.44, c: 1 }, { x: 0.26, y: 0.52, c: 1 }, { x: 0.4, y: 0.2, c: 1 }
    ];
    var points = DEFAULT.map(function(p){ return { x: p.x, y: p.y, c: p.c }; });
    var model = null;
    var mode = 0;
    var COL = ['#0E3F73', '#D8661A'];

    var X = function(x){ return PAD + x * (W - PAD - 18); };
    var Y = function(y){ return H - PAD - y * (H - PAD - 22); };

    var drawBoundary = function(w0, w1, b){
      ctx.save();
      ctx.strokeStyle = '#C9A227';
      ctx.lineWidth = 3;
      ctx.beginPath();
      var started = false;
      for(var i = 0; i <= 120; i++){
        var x = i / 120;
        if(Math.abs(w1) < 1e-6) continue;
        var y = -(w0 * x + b) / w1;
        if(y < -0.2 || y > 1.2){ started = false; continue; }
        var px = X(x), py = Y(clamp(y, -0.2, 1.2));
        if(!started){ ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    };

    var draw = function(){
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      /* grid */
      ctx.strokeStyle = '#DCE8F1';
      ctx.lineWidth = 1;
      for(var g = 0; g <= 5; g++){
        var gx = X(g / 5), gy = Y(g / 5);
        ctx.beginPath(); ctx.moveTo(gx, Y(0)); ctx.lineTo(gx, Y(1)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(0), gy); ctx.lineTo(X(1), gy); ctx.stroke();
      }
      /* axes */
      ctx.strokeStyle = '#0E3F73'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(0), Y(1)); ctx.stroke();
      ctx.fillStyle = '#0E3F73';
      ctx.font = '700 13px Cairo, Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ساعات المذاكرة ←', X(0.5), H - 12);
      ctx.save();
      ctx.translate(15, Y(0.5));
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('نسبة الحضور ←', 0, 0);
      ctx.restore();
      if(model) drawBoundary(model.w0, model.w1, model.b);
      points.forEach(function(p){
        ctx.beginPath();
        ctx.arc(X(p.x), Y(p.y), 7, 0, Math.PI * 2);
        ctx.fillStyle = COL[p.c];
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      });
    };

    var say = function(html){ if(res) res.innerHTML = html; };

    var train = function(){
      var c0 = points.filter(function(p){ return p.c === 0; }).length;
      var c1 = points.length - c0;
      if(!c0 || !c1){ say('أضف نقاطًا من <b>الصنفين</b> أولًا (ناجح وراسب) ثم درّب النموذج.'); return; }
      var w0 = 0.2, w1 = 0.2, b = 0, lr = 0.25, updates = 0, epochs = 0, ok = false;
      /* ابدأ من قيم عشوائية صغيرة حتى تختلف النتيجة */
      w0 = (Math.random() - 0.5) * 0.6; w1 = (Math.random() - 0.5) * 0.6; b = (Math.random() - 0.5) * 0.4;
      for(epochs = 1; epochs <= 400 && !ok; epochs++){
        ok = true;
        for(var i = 0; i < points.length; i++){
          var p = points[i];
          var score = w0 * p.x + w1 * p.y + b;
          var pred = score >= 0 ? 0 : 1;
          if(pred !== p.c){
            var err = p.c === 0 ? 1 : -1;
            w0 += lr * err * p.x;
            w1 += lr * err * p.y;
            b += lr * err;
            updates++;
            ok = false;
          }
        }
      }
      epochs = epochs - 1;
      model = { w0: w0, w1: w1, b: b };
      var correct = points.filter(function(p){
        return (w0 * p.x + w1 * p.y + b >= 0 ? 0 : 1) === p.c;
      }).length;
      var acc = Math.round(correct / points.length * 100);
      draw();
      say('الدقة على النقاط الحالية: <b>' + acc + '%</b> (' + correct + ' من ' + points.length + ') · عدد التحديثات: <b>' + updates + '</b> · العصرات (Epochs): <b>' + epochs + '</b><br><span style="color:var(--muted)">الخط الذهبي هو <b>حدّ القرار</b> الذي تعلّمه النموذج من الأمثلة — جرّب إضافة نقطة جديدة وأعد التدريب.</span>');
    };

    var setMode = function(m){
      mode = m;
      modeBtns.forEach(function(b){ b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-cls')) === m)); });
    };
    modeBtns.forEach(function(b){
      b.addEventListener('click', function(){ setMode(Number(b.getAttribute('data-cls'))); });
    });
    cv.addEventListener('click', function(e){
      var r = cv.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      var y = 1 - (e.clientY - r.top) / r.height;
      if(x < 0 || x > 1 || y < 0 || y > 1) return;
      points.push({ x: x, y: y, c: mode });
      model = null;
      draw();
      say('أضفت نقطة (' + (mode === 0 ? 'ناجح' : 'راسب') + '). اضغط <b>درّب النموذج</b> ليرسم حدّ القرار من جديد.');
    });
    if(trainBtn) trainBtn.addEventListener('click', train);
    if(clearBtn) clearBtn.addEventListener('click', function(){
      points = [];
      model = null;
      draw();
      say('اللوحة فارغة. اختر الصنف واضغط على اللوحة لإضافة نقاط، ثم اضغط <b>درّب النموذج</b>.');
    });
    setMode(0);
    draw();
    say('هذه نقاط تدريب جاهزة: <span style="color:#0E3F73;font-weight:800">أزرق = ناجح</span> · <span style="color:#D8661A;font-weight:800">برتقالي = راسب</span>. اضغط <b>درّب النموذج</b> ليرسم حدّ القرار، أو أضف نقاطك بالضغط على اللوحة.');
  })();
})();
