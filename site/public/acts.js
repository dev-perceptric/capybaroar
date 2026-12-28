/* Everything that moves on the site: the AI demos, the app views, the rows that drift, and the cards that rise as you scroll. Markup: site/build/acts.py. Every scene is written finished; this hides its parts and brings them back in order.
   With reduced motion nothing plays: the tabs still switch between finished scenes. */
(function(){
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window);
  var all=function(q,el){return [].slice.call((el||document).querySelectorAll(q))};
  all('[data-acts]:not([data-acts=play])').forEach(function(box){
    var once=box.dataset.acts==='once',scenes=all('.ac-s',box),tabs=all('.ac-tabs button',box),pause=box.querySelector('.ac-pause');
    var now=0,timers=[],seen=false,paused=false,started=false;
    var at=function(ms,fn){timers.push(setTimeout(fn,ms))},stop=function(){timers.forEach(clearTimeout);timers=[]};
    function rest(s){s.classList.remove('ac-live');all('.on,.did',s).forEach(function(x){x.classList.remove('on','did')});all('[data-type]',s).forEach(function(x){x.textContent=''})}
    function show(i){
      now=i;scenes.forEach(function(s,k){s.classList.toggle('ac-off',k!==i)});
      tabs.forEach(function(t,k){t.setAttribute('aria-pressed',k===i)});
      if(tabs[i]&&row)row.scrollLeft=tabs[i].offsetLeft-row.offsetLeft-(row.clientWidth-tabs[i].offsetWidth)/2; // phones: keep the active tab in sight
    }
    function type(el,text){
      var n=0,step=Math.max(14,Math.min(38,1450/text.length));
      (function next(){el.textContent=text.slice(0,++n);if(n<text.length)at(step,next)})();
    }
    function play(i){
      stop();rest(scenes[now]);show(i);
      var s=scenes[i],end=0;rest(s);s.classList.add('ac-live','ac-cut');void s.offsetWidth;s.classList.remove('ac-cut'); // clear the stage at once, without fading the old ending out
      all('[data-at]',s).forEach(function(x){var t=+x.dataset.at;end=Math.max(end,t);at(t,function(){x.classList.add('on')})});
      all('[data-do]',s).forEach(function(x){var t=+x.dataset.do;end=Math.max(end,t);at(t,function(){x.classList.add('did')})});
      all('[data-type]',s).forEach(function(x){at(+x.dataset.type,function(){type(x,x._text)});at(1900,function(){x.textContent=''})});
      started=true;
      if(!once)at(end+2600,function(){play((i+1)%scenes.length)});
    }
    var row=box.querySelector('.ac-tabs');
    all('[data-type]',box).forEach(function(x){x._text=x.textContent;x.textContent=''});
    if(row)row.hidden=false;
    tabs.forEach(function(t,i){t.addEventListener('click',function(){if(still)show(i);else{setPaused(false);play(i)}})});
    function setPaused(on){
      paused=on;if(pause){pause.setAttribute('aria-pressed',on);pause.setAttribute('aria-label',(on?'Play ':'Pause ')+pause.dataset.what)}
    }
    if(still)return;
    if(pause){pause.hidden=false;pause.addEventListener('click',function(){
      setPaused(!paused);
      if(paused){stop();rest(scenes[now])}else play(now); // paused shows the finished scene
    })}
    scenes[0].classList.add('ac-live');
    new IntersectionObserver(function(es){
      seen=es[es.length-1].isIntersecting;
      if(once){if(seen&&!started)play(0)}
      else if(!paused){if(seen)play(now);else if(started)stop()}
    },{threshold:once?.45:.15}).observe(box);
  });

  /* Rows that drift: one step for each frame, in turns left and right. They stop when you point at them, focus a link or press pause. */
  all('[data-drift]').forEach(function(box){
    if(still){box.classList.add('dr-still');return}
    var rows=all('.dr-row',box).map(function(r,k){return{el:r,w:0,x:0,v:k%2?-1:1}}),pause=box.querySelector('.ac-pause'),hold=false,paused=false,seen=false,last=0,raf=0;
    function size(){rows.forEach(function(r){r.w=r.el.firstElementChild.offsetWidth})}
    function tick(t){
      var d=Math.min(50,t-last)*.036;last=t;
      if(!hold)rows.forEach(function(r){if(r.w){r.x=(r.x+d*r.v+r.w)%r.w;r.el.style.transform='translate3d('+-r.x+'px,0,0)'}});
      raf=requestAnimationFrame(tick);
    }
    function run(){cancelAnimationFrame(raf);if(seen&&!paused){last=performance.now();raf=requestAnimationFrame(tick)}}
    size();addEventListener('resize',size);addEventListener('load',size);
    box.addEventListener('pointerover',function(e){if(e.pointerType==='mouse')hold=true});box.addEventListener('pointerleave',function(){hold=false});
    box.addEventListener('focusin',function(e){if(e.target!==pause){hold=true;box.scrollLeft=0}});box.addEventListener('focusout',function(){hold=false});
    pause.hidden=false;pause.addEventListener('click',function(){paused=!paused;pause.setAttribute('aria-pressed',paused);pause.setAttribute('aria-label',(paused?'Play ':'Pause ')+pause.dataset.what);run()});
    new IntersectionObserver(function(es){seen=es[es.length-1].isIntersecting;run()}).observe(box);
  });
  if(still)return;

  /* App views: every part listed here comes in one after another, charts grow, numbers count up and the main button gets pressed. */
  var PARTS='.u-ev,.u-chips>i,.u-pics>*,.u-slot,.u-next,.u-list>span,.u-sug,.u-b,.v-me,.v-say,.v-steps>span,.u-log>span,.v-ev,.a-calls>span,.a-node,.a-card,.a-mini .on,.a-hook,.v-made>span,.v-ask,.v-menu>i,.v-ba>span,.v-slides>span,.v-kit>span,.v-flag,.v-tb>span:not(.h),.u-top>span,.v-send,.v-blocks>span,.v-themes>span,.v-stack>span,.v-camp>span,.v-line3>span,.u-post,.u-say>span,.v-mod>span,.u-media>span,.u-tab>span:not(.h),.u-each>.u-win,.v-slots i,.u-kv>span,.v-lim>span,.u-phone>i,.v-sec>span,.v-note,.v-ph,.pvx';
  function count(el){
    var m=/^([+$]?)([\d.,]+)(.*)$/.exec(el.textContent),end=m&&parseFloat(m[2].replace(/,/g,'')),dec=m&&(m[2].split('.')[1]||'').length,t0=0,text=el.textContent;
    if(!m||!end)return;
    (function step(t){t0=t0||t;var p=Math.min(1,(t-t0)/1100),v=end*(1-Math.pow(1-p,3));el.textContent=p<1?m[1]+v.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})+m[3]:text;if(p<1)requestAnimationFrame(step)})(performance.now());
  }
  all('[data-acts=play]').forEach(function(box){
    var parts=all(PARTS,box);parts.forEach(function(x){x.classList.add('pl')});box.classList.add('pl-w');
    var io=new IntersectionObserver(function(es){
      if(!es[es.length-1].isIntersecting)return;
      io.disconnect();
      var gap=Math.min(130,1900/Math.max(1,parts.length)),tap=box.querySelector('.u-tap');
      box.classList.add('pl-g');all('.u-stats b',box).forEach(count);
      parts.forEach(function(x,k){setTimeout(function(){x.classList.add('on')},150+k*gap)});
      var done=150+parts.length*gap+650;
      if(tap&&tap.offsetWidth){
        tap.insertAdjacentHTML('beforeend','<svg class="ac-cur" viewBox="0 0 24 24"><path d="M5 3l14 7.2-6.3 1.6L9.9 18 5 3z"/></svg>');
        var cur=tap.lastChild;tap.classList.add('ac-live');
        setTimeout(function(){cur.classList.add('on')},done);
        setTimeout(function(){tap.classList.add('hit')},done+750);
        setTimeout(function(){tap.classList.remove('hit')},done+1000);
        setTimeout(function(){cur.remove();tap.classList.remove('ac-live')},done+1900);
      }
      setTimeout(function(){box.classList.remove('pl-w');parts.forEach(function(x){x.classList.remove('pl','on')})},done);
    },{threshold:.25});
    io.observe(box);
  });

  /* A headline chip that turns through the AI apps. Three rounds, then it rests on the first one. It waits while you point at it. */
  if(!still)all('[data-rot]').forEach(function(box){
    var it=all('i',box),now=0,left=it.length*3,over=false;
    var fit=function(){var c=getComputedStyle(box);box.style.width=it[now].offsetWidth+parseFloat(c.paddingLeft)+parseFloat(c.paddingRight)+'px'};
    box.addEventListener('mouseenter',function(){over=true});box.addEventListener('mouseleave',function(){over=false});
    addEventListener('resize',function(){if(box.style.width)fit()});
    var t=setInterval(function(){
      if(over||document.hidden)return;
      var was=it[now];fit();box.offsetWidth;now=(now+1)%it.length;
      was.classList.replace('on','out');it[now].classList.add('on');fit();
      setTimeout(function(){was.classList.remove('out')},600);
      if(!--left)clearInterval(t);
    },2000);
  });

  /* Cards and headings below the first screen */
  var rises=all('.bt>*,.h4>li,.hli>li,.s3>li,.sp,.eg,.ep>li,.onets>li,.pcard,.ind>li,.ind-say>li,main .head,.faq details,.end').filter(function(x){return x.getBoundingClientRect().top>innerHeight});
  var ro=new IntersectionObserver(function(es){
    es.filter(function(e){return e.isIntersecting}).forEach(function(e,k){ro.unobserve(e.target);setTimeout(function(){
      e.target.classList.add('in');setTimeout(function(){e.target.classList.remove('rise','in')},900);
    },k*80)});
  },{rootMargin:'0px 0px -6% 0px'});
  rises.forEach(function(x){x.classList.add('rise');ro.observe(x)});
})();
