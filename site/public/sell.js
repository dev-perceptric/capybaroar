/* The plan cards: monthly or yearly, and credits to add. Markup: site/build/sell.py */
(function(){
  // How many a pack makes, rounded down. The same rule as makes() in sell.py.
  function makes(credits,cost){var k=Math.floor(credits/cost);return k>=100?Math.floor(k/10)*10:k}
  // The plan cards: one switch and one amount of credits for all three. What's picked goes to sign-up in the link.
  [].slice.call(document.querySelectorAll('[data-plans]')).forEach(function(box){
    var packs=JSON.parse(box.dataset.packs),free=box.dataset.free,pic=+box.dataset.pic,by='month',at=-1;
    var all=function(q,el){return [].slice.call((el||box).querySelectorAll(q))},n=function(x){return x.toLocaleString('en-US')};
    function show(){
      var p=packs[at];
      all('[data-bill-by]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.billBy===by)});
      all('[data-plan]').forEach(function(c){
        var q=function(s){return c.querySelector(s)};
        q('[data-price]').textContent=by==='year'?c.dataset.year/12:c.dataset.month;
        q('[data-bill]').textContent=by==='year'?'$'+c.dataset.year+' billed yearly after your trial':'Billed monthly after your trial';
        q('[data-cr]').textContent=p?n(p[0])+' + '+free+' free credits':free+' free AI credits';
        q('[data-cr-sub]').textContent=p?'$'+p[1]+' once, about '+n(makes(p[0],pic))+' pictures':'About '+makes(+free,pic)+' pictures, then from $'+packs[0][1];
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
  // What credits make: pick an amount and the numbers change.
  [].slice.call(document.querySelectorAll('[data-credits]')).forEach(function(box){
    var packs=JSON.parse(box.dataset.packs),btns=[].slice.call(box.querySelectorAll('[data-pack]')),n=function(x){return x.toLocaleString('en-US')};
    btns.forEach(function(b){b.addEventListener('click',function(){
      var p=packs[+b.dataset.pack];
      btns.forEach(function(x){x.setAttribute('aria-pressed',x===b)});
      box.querySelector('[data-sum]').textContent=n(p[0])+' credits for $'+p[1];
      [].slice.call(box.querySelectorAll('[data-cost]')).forEach(function(li){var k=makes(p[0],+li.dataset.cost);li.querySelector('[data-n]').textContent=k?n(k):'\u2013'});
    })});
    box.querySelector('.sp-sw').hidden=false;
  });
})();
