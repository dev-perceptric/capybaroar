/* The pages that sell: the hero demo's ChatGPT and Claude tabs, the plan cards (monthly or yearly, and credits to add),
   and the cost calculator. Markup: site/build/sell.py */
(function(){
  var demo=document.getElementById('demo');
  if(demo){
    var tabs=[].slice.call(demo.querySelectorAll('[data-pick]'));
    tabs.forEach(function(b){b.addEventListener('click',function(){
      tabs.forEach(function(x){x.setAttribute('aria-pressed',x===b)});
      demo.dataset.app=b.dataset.pick;
      // play the chat again
      var c=demo.querySelector('.sd-cols');c.classList.remove('sd-go');void c.offsetWidth;c.classList.add('sd-go');
    })});
  }
  // The plan cards: one switch and one amount of credits for all three. What's picked goes to sign-up in the link.
  [].slice.call(document.querySelectorAll('[data-plans]')).forEach(function(box){
    var packs=JSON.parse(box.dataset.packs),free=box.dataset.free,by='month',at=-1;
    var all=function(q,el){return [].slice.call((el||box).querySelectorAll(q))},n=function(x){return x.toLocaleString('en-US')};
    function show(){
      var p=packs[at];
      all('[data-bill-by]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.billBy===by)});
      all('[data-plan]').forEach(function(c){
        var q=function(s){return c.querySelector(s)};
        q('[data-price]').textContent=by==='year'?c.dataset.year/12:c.dataset.month;
        q('[data-bill]').textContent=by==='year'?'$'+c.dataset.year+' billed yearly after your trial':'Billed monthly after your trial';
        q('[data-cr]').textContent=p?n(p[0])+' + '+free+' free credits':free+' free AI credits';
        q('[data-cr-sub]').textContent=p?'$'+p[1]+' once, rolls over':'Pay as you go from $'+packs[0][1];
        q('[data-step="-1"]').disabled=at<0;q('[data-step="1"]').disabled=at>=packs.length-1;
        var a=q('a.btn'),u=a.href.split('?')[0]+'?plan='+c.dataset.plan;
        a.href=u+(by==='year'?'&billing=year':'')+(p?'&credits='+p[0]:'');
      });
    }
    all('.sp-sw,.sp-step').forEach(function(x){x.hidden=false});
    all('[data-bill-by]').forEach(function(b){b.addEventListener('click',function(){by=b.dataset.billBy;show()})});
    all('[data-step]').forEach(function(b){b.addEventListener('click',function(){at=Math.max(-1,Math.min(packs.length-1,at+ +b.dataset.step));show()})});
    all('[data-cr]').forEach(function(x){x.parentNode.setAttribute('aria-live','polite')});
    show();
  });
  [].slice.call(document.querySelectorAll('[data-cost]')).forEach(function(card){
    var h=card.querySelector('[name=hours]'),r=card.querySelector('[name=rate]'),price=+card.dataset.price;
    function fill(i){i.style.setProperty('--p',(i.value-i.min)/(i.max-i.min)*100+'%')}
    function show(){
      var min=Math.ceil(price/r.value*60),text=min+' minutes';
      if(min>=120){var hrs=Math.ceil(min/30)/2;text=hrs+' hours'}
      card.querySelector('[data-h]').textContent=h.value;
      card.querySelector('[data-r]').textContent='$'+r.value;
      card.querySelector('[data-now]').textContent='$'+Math.round(h.value*r.value*52/12).toLocaleString('en-US');
      card.querySelector('[data-min]').textContent=text;
      fill(h);fill(r);
    }
    h.addEventListener('input',show);r.addEventListener('input',show);show();
  });
})();
