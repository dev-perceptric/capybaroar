/* A link with data-connect="<app>" opens the "Connect your AI" pop-up (connect.js, loaded the first time it's needed).
   With a new-tab click, or if the files don't load, it stays a normal link to the setup page. */
(function(){
var V='1', loading;
function load(){
 return loading||(loading=Promise.all([
  new Promise(function(ok,no){var l=document.createElement('link');l.rel='stylesheet';l.href='/connect.css?v='+V;l.onload=ok;l.onerror=no;document.head.appendChild(l)}),
  new Promise(function(ok,no){var s=document.createElement('script');s.src='/connect.js?v='+V;s.onload=ok;s.onerror=no;document.head.appendChild(s)})
 ]));
}
function link(e){return e.target.closest&&e.target.closest('a[data-connect]')}
document.addEventListener('pointerover',function(e){if(link(e)) load().catch(function(){})});
document.addEventListener('click',function(e){
 var a=link(e); if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button||!window.HTMLDialogElement) return;
 e.preventDefault();
 load().then(function(){window.capyConnect(a.dataset.connect,a)}).catch(function(){location.href=a.href});
});
})();

/* Nav menus: hover and focus open them in CSS; this adds click and tap, closes on Escape or a click outside, and keeps
   aria-expanded in step. Shared by every page. */
(function(){
  var dds = [].slice.call(document.querySelectorAll('.dd'));
  if (!dds.length) return;
  function set(d, open){ d.classList.toggle('open', open); d.querySelector('.dd-btn').setAttribute('aria-expanded', open ? 'true' : 'false'); }
  function closeAll(except){ dds.forEach(function(d){ if (d !== except) set(d, false); }); }
  dds.forEach(function(d){
    var btn = d.querySelector('.dd-btn');
    btn.addEventListener('click', function(){
      var open = !d.classList.contains('open');
      closeAll(d); set(d, open);
      // Closing by click must win over :hover and :focus-within until the pointer leaves.
      if (!open) { btn.blur(); d.classList.add('shut'); }
    });
    // A fresh hover or focus coming from outside opens it again.
    d.addEventListener('mouseenter', function(){ d.classList.remove('shut'); });
    d.addEventListener('focusout', function(e){ if (!d.contains(e.relatedTarget)) { d.classList.remove('shut'); set(d, false); } });
  });
  document.addEventListener('click', function(e){ if (!e.target.closest('.dd')) closeAll(); });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape') return;
    var d = document.activeElement && document.activeElement.closest && document.activeElement.closest('.dd');
    closeAll(); dds.forEach(function(x){ x.classList.add('shut'); });
    if (d) d.querySelector('.dd-btn').focus();
  });
})();

/* Phone menu: Escape or a tap outside closes it; Escape puts focus back on the menu button. */
(function(){
  var m = document.querySelector('.nav-menu'); if (!m) return;
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && m.open){ m.open = false; m.querySelector('summary').focus(); }
  });
  document.addEventListener('click', function(e){ if (m.open && !m.contains(e.target)) m.open = false; });
})();
