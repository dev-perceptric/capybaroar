/* Homepage pricing: billing switch, channel picker, best-fit card, add-on total and tooltips. Markup: site/build/home-pricing.html */
(function(){
var plans=[].slice.call(document.querySelectorAll('#pz-plans .plan'));
var ent=document.getElementById('pz-ent');
var radios=[].slice.call(document.querySelectorAll('.period [role=radio]'));
function setPeriod(p){
  radios.forEach(function(r){r.setAttribute('aria-checked', r.dataset.period===p)});
  plans.forEach(function(c){
    var s=c.querySelector('.price span'); if(s.textContent!==s.dataset[p]){s.textContent=s.dataset[p]; s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump');}
    var b=c.querySelector('.yearly'); b.textContent=b.dataset[p];
  });
}
radios.forEach(function(r){r.addEventListener('click',function(){setPeriod(r.dataset.period)})});
var ch=document.getElementById('pz-ch'), out=document.getElementById('pz-out'), pkn=document.getElementById('pk-n'), pku=document.getElementById('pk-u');
var period='y', fit=null;
function chans(){var v=+ch.value/1000;return Math.max(1,Math.min(150,Math.round(Math.exp(v*Math.log(150)))))}
function money(c){return c?+c.querySelector('.price span').dataset[period].replace('$',''):0}
function total(){
  var t=document.getElementById('bd-total'), pk=document.querySelector('.bd-pack[aria-checked="true"]'), extra=pk?+pk.dataset.price:0;
  if(!fit){t.innerHTML='<span>More than 100 channels</span><b>Email us</b>';return}
  var base=money(fit);
  t.innerHTML='<span>'+fit.querySelector('h3').textContent+' $'+base+' / month'+(extra?' + '+pk.dataset.n+' credits once':'')+'</span><b>$'+(base+extra)+'<small>'+(extra?' first month':' / month')+'</small></b>';
}
function setFit(){
  var n=chans(); fit=null;
  for(var i=0;i<plans.length;i++){ if(n<=+plans[i].dataset.max){fit=plans[i];break} }
  plans.forEach(function(c){c.classList.toggle('pz-hot', c===fit)});
  ent.classList.toggle('pz-hot', !fit);
  ch.style.setProperty('--p', (ch.value/10)+'%');
  pkn.textContent=n+(n>=150?'+':''); pku.textContent=n===1?'channel':'channels';
  if(fit){var nm=fit.querySelector('h3').textContent;
    out.innerHTML='<span class="tag solid">Best fit: '+nm+'</span><span>$'+money(fit)+' / month, up to '+fit.dataset.max+' channels</span><a href="#" data-go="1">See '+nm+' &darr;</a>';
  } else out.innerHTML='<span class="tag solid">Best fit: a custom plan</span><span>More than 100 channels</span><a href="#" data-go="1">Email us &darr;</a>';
  total();
}
out.addEventListener('click',function(e){var a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();(fit||ent).scrollIntoView({behavior:'smooth',block:'center'})});
ch.addEventListener('input',setFit);
document.querySelectorAll('.bd-pack').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.bd-pack').forEach(function(x){x.setAttribute('aria-checked',x===b)});total()})});
var _sp=setPeriod; setPeriod=function(p){period=p;_sp(p);if(fit!==undefined)setFit()};
radios.forEach(function(r){r.addEventListener('click',function(){period=r.dataset.period;setFit()})});
document.querySelectorAll('#pricing .tip').forEach(function(t){t.addEventListener('click',function(){t.closest('li').classList.toggle('tip-on')})});
period='y'; setPeriod('y'); setFit();
})();
