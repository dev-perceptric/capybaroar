/* Plays the AI demos. Markup: site/build/acts.py. Every scene is written finished; this hides its parts and brings them back in order.
   With reduced motion nothing plays: the tabs still switch between finished scenes. */
(function(){
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window);
  var all=function(q,el){return [].slice.call((el||document).querySelectorAll(q))};
  all('[data-acts]').forEach(function(box){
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
      paused=on;if(pause){pause.setAttribute('aria-pressed',on);pause.setAttribute('aria-label',on?'Play the demo':'Pause the demo')}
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
})();
