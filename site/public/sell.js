/* The pages that sell: the hero demo's ChatGPT and Claude tabs, and the cost calculator. Markup: site/build/sell.py */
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
