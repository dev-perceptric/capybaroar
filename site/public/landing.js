/* Landing pages: zigzag tour, live loops in mock cards, How it works, pricing switch and the live MCP demo.
   Markup comes from site/build/landing.py. Pages work without this file; it only arms and plays. */
(function(){
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IO = 'IntersectionObserver' in window;
  var $ = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); };
  function seen(el, onIn, onOut, th){
    if (!IO){ onIn(); return; }
    new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) onIn(); else if (onOut) onOut(); }); }, { threshold: th || 0.3 }).observe(el);
  }
  /* timers that can all be cleared at once */
  function Clock(){ var ts = []; return { at: function(fn, ms){ var t = setTimeout(fn, ms); ts.push(t); return t; }, stop: function(){ ts.forEach(clearTimeout); ts = []; } }; }

  /* ---------------- Pricing: monthly or yearly ---------------- */
  $$('.pr-sec').forEach(function(sec){
    var grid = $('.pr-grid', sec), bs = $$('.pr-seg button', sec);
    bs.forEach(function(b){ b.addEventListener('click', function(){
      bs.forEach(function(x){ var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      grid.setAttribute('data-per', b.getAttribute('data-per'));
      grid.classList.remove('pr-swap'); void grid.offsetWidth; grid.classList.add('pr-swap');
    }); });
  });

  if (RM) return;

  /* ---------------- Zigzag tour ---------------- */
  $$('.zt').forEach(function(zt){
    var rows = $$('.zt-row', zt), spine = $('.zt-spine', zt);
    zt.classList.add('armed');
    rows.forEach(function(r){
      if (r.getBoundingClientRect().top < innerHeight * 0.85) r.classList.add('in');
      else seen(r, function(){ r.classList.add('in'); }, null, 0.18);
    });
    var tick = false;
    function onScroll(){
      if (tick) return; tick = true;
      requestAnimationFrame(function(){
        tick = false;
        var mid = innerHeight * 0.55, b = spine.getBoundingClientRect();
        spine.style.setProperty('--zp', Math.max(0, Math.min(1, (mid - b.top) / (b.height || 1))).toFixed(3));
        rows.forEach(function(r){ var q = r.getBoundingClientRect(); r.classList.toggle('on', q.top < mid && q.bottom > mid - 40); });
      });
    }
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
    /* the picture leans toward the pointer */
    $$('.z-vis', zt).forEach(function(v){
      if (matchMedia('(hover: none)').matches) return;
      v.addEventListener('pointermove', function(e){
        var r = v.getBoundingClientRect();
        v.classList.add('lv-tilt');
        v.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        v.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      v.addEventListener('pointerleave', function(){ v.style.setProperty('--px', 0); v.style.setProperty('--py', 0); });
    });
  });

  /* ---------------- Live loops in mock cards ---------------- */
  var CUR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 7.2-6.3 1.6L9.9 18 5 3z" fill="#171717" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><i></i>';
  function Mock(v){
    var c = Clock(), cur = document.createElement('span');
    cur.className = 'lv-cur'; cur.innerHTML = CUR; v.appendChild(cur);
    function rel(el){ var a = v.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }; }
    function point(el, fx, fy){ var p = rel(el); cur.style.setProperty('--cx', Math.round(p.x + p.w * (fx == null ? 0.7 : fx)) + 'px'); cur.style.setProperty('--cy', Math.round(p.y + p.h * (fy == null ? 0.55 : fy)) + 'px'); cur.classList.add('on'); }
    function click(){ cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); c.at(function(){ cur.classList.remove('click'); }, 600); }
    function hot(el){ $$('.lv-hot', v).forEach(function(x){ x.classList.remove('lv-hot'); }); if (el) el.classList.add('lv-hot'); }
    function counts(){
      $$('.n-stat b', v).forEach(function(b){
        var m = b.textContent.match(/^([^\d]*)([\d,.]+)(.*)$/); if (!m) return;
        var raw = m[2], dec = raw.indexOf('.') >= 0 ? raw.split('.')[1].length : 0, n = parseFloat(raw.replace(/,/g, '')), t0 = performance.now();
        (function step(now){ var k = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - k, 3), val = n * e;
          b.textContent = m[1] + (dec ? val.toFixed(dec) : Math.round(val).toLocaleString('en-US')) + m[3];
          if (k < 1) requestAnimationFrame(step); else b.textContent = m[1] + raw + m[3]; })(t0);
      });
      $$('.tr i', v).forEach(function(i){ var w = i.style.width; i.style.transition = 'none'; i.style.width = '0'; void i.offsetWidth; i.style.transition = ''; c.at(function(){ i.style.width = w; }, 60); });
      $$('.sw', v).forEach(function(s){ s.classList.add('lv-offsw'); c.at(function(){ s.classList.remove('lv-offsw'); }, 900); });
    }
    var kind = $('.mgrid', v) ? 'month' : $('.qlist', v) ? 'queue' : ($('.mk-foot .pill.dark', v) && /Approve/.test($('.mk-foot .pill.dark', v).textContent)) ? 'approve'
      : v.getAttribute('data-anim') === 'drag' ? 'drag' : 'spot';
    var picks = $$('.weeks .pill', v);
    var items = $$('.rv', v).filter(function(x){ return !x.closest('.weeks') && !x.classList.contains('qfoot') && !x.classList.contains('when') && !x.classList.contains('row-end') && !x.classList.contains('rep-acts') && !x.classList.contains('win') && !x.classList.contains('n-stats') && !x.classList.contains('bub'); });
    var k = 0;

    function loopSpot(){
      if (!items.length && !picks.length) return;
      var steps = [];
      items.forEach(function(it){ steps.push(function(){ hot(it); point(it); }); });
      if (picks.length){
        var order = picks.map(function(_, i){ return i; }).sort(function(){ return Math.random() - 0.5; }).slice(0, 2);
        order.forEach(function(i){ steps.push(function(){ hot(null); point(picks[i], 0.5, 0.6); c.at(function(){ click(); picks.forEach(function(p){ p.classList.toggle('pick', p === picks[i]); }); }, 750); }); });
      }
      var i = 0;
      (function next(){
        if (i >= steps.length){ hot(null); cur.classList.remove('on'); c.at(function(){ counts(); i = 0; next(); }, 1600); return; }
        steps[i++](); c.at(next, 1500);
      })();
    }

    function loopQueue(){
      var slots = $$('.slot', v);
      var start = slots.map(function(s){ return s.className; }), html = slots.map(function(s){ return s.innerHTML; });
      var foot = $('.qfoot b', v), footStart = foot ? foot.textContent : '';
      function reset(){ slots.forEach(function(s, i){ s.className = start[i].replace(/\brv\b|\bpop\b|\bin\b/g, ''); s.innerHTML = html[i]; }); if (foot) foot.textContent = footStart; }
      function label(s){ var d = s.closest('.qrow').querySelector('.qd').textContent; return d + ', ' + s.querySelector('b').textContent; }
      (function next(){
        var nxt = $('.slot.next', v), empty = slots.filter(function(s){ return !s.classList.contains('full') && !s.classList.contains('next'); })[0];
        if (!nxt && !empty){ cur.classList.remove('on'); c.at(function(){ reset(); next(); }, 2200); return; }
        var add = $('.qfoot', v) || nxt;
        point(add, 0.85, 0.5);
        c.at(function(){
          click();
          if (nxt){ nxt.classList.remove('next'); nxt.classList.add('full'); nxt.querySelector('.badge').className = 'badge'; nxt.querySelector('.badge').textContent = 'Filled'; nxt.classList.add('lv-flash'); }
          if (empty){
            empty.classList.add('next'); empty.classList.remove('lv-flash'); void empty.offsetWidth; empty.classList.add('lv-flash');
            empty.insertAdjacentHTML('beforeend', '<span class="badge y">Next post</span>');
            if (foot) foot.textContent = label(empty);
            c.at(function(){ point(empty, 0.5, 0.5); }, 350);
          }
        }, 800);
        c.at(next, 2300);
      })();
    }

    function loopMonth(){
      var cells = $$('.mc:not(.off)', v);
      (function next(){
        var evs = $$('.mev', v); if (!evs.length) return;
        var ev = evs[Math.floor(Math.random() * evs.length)];
        var free = cells.filter(function(x){ return !x.querySelector('.mev') && x !== ev.parentNode; });
        var to = free[Math.floor(Math.random() * free.length)]; if (!to) return;
        point(ev, 0.4, 0.5);
        c.at(function(){ click(); ev.classList.add('lv-grab'); }, 800);
        c.at(function(){
          var a = ev.getBoundingClientRect(); to.appendChild(ev); var b = ev.getBoundingClientRect();
          ev.style.transition = 'none'; ev.style.transform = 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(1.04)';
          void ev.offsetWidth; ev.style.transition = 'transform .75s cubic-bezier(.65,0,.35,1)'; ev.style.transform = 'scale(1.04)';
          point(to, 0.45, 0.6);
        }, 1150);
        c.at(function(){ ev.classList.remove('lv-grab'); ev.style.transform = ''; ev.classList.add('lv-flash'); c.at(function(){ ev.classList.remove('lv-flash'); }, 1200); }, 2000);
        c.at(next, 3400);
      })();
    }

    function loopDrag(){
      var rows = $$('.crow', v);
      (function next(){
        var a = rows[k % rows.length], b = rows[(k + 1) % rows.length]; k++;
        point(a, 0.55, 0.5);
        c.at(function(){ click(); a.classList.add('lv-grab'); }, 800);
        c.at(function(){
          var dy = b.getBoundingClientRect().top - a.getBoundingClientRect().top;
          a.style.transition = b.style.transition = 'transform .7s cubic-bezier(.65,0,.35,1)';
          a.style.transform = 'translateY(' + dy + 'px) scale(1.02)'; b.style.transform = 'translateY(' + (-dy) + 'px)';
          point(b, 0.55, 0.5);
        }, 1150);
        c.at(function(){
          ['.cl', '.ct'].forEach(function(s){ var x = a.querySelector(s).innerHTML; a.querySelector(s).innerHTML = b.querySelector(s).innerHTML; b.querySelector(s).innerHTML = x; });
          a.style.transition = b.style.transition = 'none'; a.style.transform = b.style.transform = ''; a.classList.remove('lv-grab');
          b.classList.add('lv-hot'); c.at(function(){ b.classList.remove('lv-hot'); }, 900);
        }, 1900);
        c.at(next, 3300);
      })();
    }

    function loopApprove(){
      var rows = $$('.crow', v), btn = $('.mk-foot .pill.dark', v);
      (function next(){
        var todo = rows.filter(function(r){ return !r.classList.contains('lv-ok'); });
        if (!todo.length){ c.at(function(){ rows.forEach(function(r){ r.classList.remove('lv-ok'); var b = r.querySelector('.badge'); if (b) b.remove(); }); hot(null); next(); }, 1800); cur.classList.remove('on'); return; }
        var r = todo[0]; hot(r); point(r, 0.6, 0.5);
        c.at(function(){ point(btn, 0.5, 0.55); }, 900);
        c.at(function(){ click(); btn.classList.add('press'); c.at(function(){ btn.classList.remove('press'); }, 160);
          r.classList.add('lv-ok'); hot(null); r.querySelector('.ct').insertAdjacentHTML('beforeend', ' <span class="badge green">Approved</span>'); }, 1700);
        c.at(next, 2600);
      })();
    }

    var run = { spot: loopSpot, queue: loopQueue, month: loopMonth, drag: loopDrag, approve: loopApprove }[kind];
    var live = false;
    return {
      start: function(){ if (live) return; live = true; c.at(function(){ counts(); run(); }, 400 + items.length * 110); },
      stop: function(){ live = false; c.stop(); hot(null); cur.classList.remove('on'); }
    };
  }
  $$('.mk-vis').forEach(function(v){
    var m = Mock(v);
    seen(v, m.start, m.stop, 0.35);
  });

  /* ---------------- How it works ---------------- */
  $$('.hw').forEach(function(hw){
    var steps = $$('.hw-step', hw), line = $('.hw-line', hw), c = Clock(), n = steps.length;
    hw.classList.add('armed'); line.style.setProperty('--hp', 0);
    function go(){
      hw.classList.add('in'); c.stop(); var i = 0;
      (function next(){
        steps.forEach(function(s, j){ s.classList.toggle('cur', j === i); s.classList.toggle('done', j < i); });
        line.style.setProperty('--hp', n > 1 ? (i / (n - 1)).toFixed(3) : 1);
        i++;
        if (i < n) c.at(next, 1500);
        else c.at(function(){ steps.forEach(function(s){ s.classList.remove('cur', 'done'); }); line.style.setProperty('--hp', 0); c.at(function(){ i = 0; next(); }, 900); }, 2600);
      })();
    }
    seen(hw, function(){ if (!hw._on){ hw._on = true; c.at(go, 300); } }, function(){ hw._on = false; c.stop(); }, 0.4);
  });

  /* ---------------- Live MCP demo ---------------- */
  $$('[data-ml]').forEach(function(ml){
    var sec = ml.closest('.ml-sec'), tabs = $$('.ml-tab', sec), ai = $('.ml-ai', ml), whos = $$('.ml-who', ml);
    var me = $('.ml-me', ml), using = $('.ml-using', ml), say = $('.ml-say', ml), tools = $$('.ml-tool', ml), type = $('.ml-type', ml), send = $('.ml-send', ml);
    var p1 = $('.ml-pulse.p1', ml), p2 = $('.ml-pulse.p2', ml), side = $$('[data-r]', ml), body = $('.ml-body', ml);
    var mv = $('.ml-mv', ml), media = $('.ml-media', ml), prompt = me.textContent, c = Clock(), app = 0, running = false;
    /* reply streams in word by word */
    var words = say.textContent.split(' ');
    say.innerHTML = words.map(function(w){ return '<span class="w">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>'; }).join(' ');
    var ws = $$('.w', say);
    ml.classList.add('armed');

    function setApp(i){
      app = i;
      var id = tabs[i].getAttribute('data-app');
      tabs.forEach(function(t, j){ t.classList.toggle('on', j === i); t.setAttribute('aria-pressed', j === i); t.style.setProperty('--tp', 0); });
      ai.className = 'ml-ai ml-app-' + id;
      whos.forEach(function(w){ w.hidden = w.getAttribute('data-app') !== id; });
    }
    function pulse(el){ el.classList.remove('go-r', 'go-l'); void el.offsetWidth; el.classList.add(el === p1 ? 'go-r' : 'go-l'); }
    function reset(){
      $$('[data-c],[data-t],[data-r]', ml).forEach(function(x){ x.classList.remove('in', 'run', 'ml-ok', 'dev', 'lv-flash'); });
      $$('.ml-from', ml).forEach(function(x){ x.classList.remove('gone'); });
      ws.forEach(function(w){ w.classList.remove('on'); });
      using.classList.remove('done'); type.textContent = ''; type.classList.remove('caret');
      ml.classList.remove('busy'); ml.setAttribute('data-st', '0');
    }
    function fly(from, to){
      var a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), f = from.cloneNode(true);
      f.classList.add('ml-fly'); f.style.left = a.left + 'px'; f.style.top = a.top + 'px'; f.style.width = a.width + 'px';
      document.body.appendChild(f); from.classList.add('gone');
      void f.offsetWidth; f.style.transform = 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px)';
      c.at(function(){ f.remove(); to.classList.add('in', 'lv-flash'); }, 820);
    }
    function play(){
      reset(); var t = 400, total;
      /* 1. type the prompt */
      var cps = Math.max(38, prompt.length / 2.3), dur = prompt.length / cps * 1000;
      c.at(function(){ type.classList.add('caret'); var t0 = performance.now();
        (function step(now){ if (!running) return; var n = Math.min(prompt.length, Math.round((now - t0) / 1000 * cps)); type.textContent = prompt.slice(Math.max(0, n - 70), n);
          if (n < prompt.length) requestAnimationFrame(step); })(t0); }, t);
      t += dur + 350;
      /* 2. send */
      c.at(function(){ send.classList.add('press'); }, t);
      c.at(function(){ send.classList.remove('press'); type.textContent = ''; type.classList.remove('caret'); me.classList.add('in'); }, t + 150);
      t += 700;
      c.at(function(){ using.classList.add('in'); ml.setAttribute('data-st', '1'); ml.classList.add('busy'); }, t);
      t += 500;
      /* 3. tools, one by one, with the Capybaroar side answering */
      var upd = 0, froms = $$('.ml-from', ml), tos = $$('.ml-to', ml);
      tools.forEach(function(tl, i){
        var name = tl.querySelector('code').textContent, last = i === tools.length - 1;
        c.at(function(){ tl.classList.add('in', 'run'); pulse(p1); }, t);
        c.at(function(){
          tl.classList.remove('run'); tl.classList.add('ml-ok'); pulse(p2);
          if (mv && name === 'update_post'){ var k = upd++; if (froms[k] && tos[k]) fly(froms[k], tos[k]); }
          else if (media){
            if (name === 'generate_media') side[0].classList.add('in');
            else if (name === 'get_generation') side[0].classList.add('dev');
            else { side[1].classList.add('in', 'lv-flash'); if (!side[0].classList.contains('in')) side[0].classList.add('in', 'dev'); }
          } else if (last && !mv){
            var gap = side.length > 12 ? 55 : 170;
            side.forEach(function(s, j){ c.at(function(){ s.classList.add('in'); if (s.classList.contains('ml-new')){ s.classList.remove('lv-flash'); void s.offsetWidth; s.classList.add('lv-flash'); } countUp(s); }, j * gap); });
          }
        }, t + (name === 'get_generation' ? 1500 : 900));
        t += (name === 'get_generation' ? 1500 : 900) + 300;
      });
      if (!mv && !media) t += Math.min(side.length, 20) * (side.length > 12 ? 55 : 170);
      t += mv ? 600 : 200;
      /* 4. the reply */
      c.at(function(){ using.classList.add('done'); ml.classList.remove('busy'); ml.setAttribute('data-st', '2'); say.classList.add('in');
        ws.forEach(function(w, j){ c.at(function(){ w.classList.add('on'); }, j * 45); }); }, t);
      t += ws.length * 45 + 3600;
      total = t;
      /* tab progress */
      var tab = tabs[app], t0 = performance.now();
      (function bar(now){ if (!running || tabs[app] !== tab) return; var k = Math.min(1, (now - t0) / total); tab.style.setProperty('--tp', k.toFixed(3)); if (k < 1) requestAnimationFrame(bar); })(t0);
      c.at(function(){ setApp((app + 1) % tabs.length); play(); }, total);
    }
    function countUp(el){
      var b = el.querySelector && el.querySelector('b[data-n]'); if (!b) return;
      var raw = b.getAttribute('data-n'), m = raw.match(/^([^\d]*)([\d,.]+)(.*)$/); if (!m) return;
      var dec = m[2].indexOf('.') >= 0 ? m[2].split('.')[1].length : 0, n = parseFloat(m[2].replace(/,/g, '')), t0 = performance.now();
      (function step(now){ var k = Math.min(1, (now - t0) / 1000), val = n * (1 - Math.pow(1 - k, 3));
        b.textContent = m[1] + (dec ? val.toFixed(dec) : Math.round(val).toLocaleString('en-US')) + m[3];
        if (k < 1) requestAnimationFrame(step); else b.textContent = raw; })(t0);
    }
    function start(){ if (running) return; running = true; play(); }
    function stop(){ running = false; c.stop(); }
    tabs.forEach(function(tb, i){ tb.addEventListener('click', function(){ stop(); setApp(i); running = true; play(); }); });
    setApp(0); reset();
    /* until it plays, show the finished state */
    $$('[data-c],[data-t],[data-r]', ml).forEach(function(x){ x.classList.add('in'); });
    $$('[data-r]', ml).forEach(function(x){ x.classList.add('dev'); });
    $$('.ml-from', ml).forEach(function(x){ x.classList.add('gone'); });
    $$('.ml-tool', ml).forEach(function(x){ x.classList.add('ml-ok'); });
    ws.forEach(function(w){ w.classList.add('on'); }); using.classList.add('done'); ml.setAttribute('data-st', '2');
    seen(ml, start, null, 0.35);
    if (IO) new IntersectionObserver(function(es){ es.forEach(function(e){ if (!e.isIntersecting && running){ stop(); } }); }, { threshold: 0 }).observe(ml);
  });
})();
