/* The "Connect your AI" pop-up: pick an AI app, follow three steps. Any link with data-connect="<app>" opens it (nav.js
   loads this file and connect.css on the first click; without them the link goes to its page). Built by
   site/build/build_agents.py, which puts CONNECT in front of this file: the same steps as each app's own page. */
(function(){
var C=CONNECT, dlg, current, from;
var ICO={
  search:'<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/>',
  close:'<path d="m4 4 8 8M12 4l-8 8"/>',
  back:'<path d="M9.5 3.5 5 8l4.5 4.5"/>',
  out:'<path d="M5.5 10.5l5-5M6 5.5h4.5V10"/>',
  copy:'<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/>'
};
function ico(n){return '<svg class="cx-i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICO[n]+'</svg>'}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var n=0;
/* gradient ids get a number, so the logo in the list and the one in the panel both keep their colors */
function logo(a){n++;return '<span class="cx-lg"'+(a.ink==='ink'?'':' style="color:'+a.ink+'"')+' aria-hidden="true">'+C.logos[a.logo].replace(/(lobe-icons-[\w-]+)/g,'$1-cx'+n)+'</span>'}
function code(where,text){return '<div class="cx-code"><div><span>'+esc(where)+'</span><button type="button" class="btn ghost sm" data-cx-copy>'+ico('copy')+'<span>Copy</span></button></div><pre tabindex="0">'+esc(text)+'</pre></div>'}
function out(l,cls){return '<a class="btn sm'+(cls||'')+'" href="'+esc(l[1])+'" target="_blank" rel="noopener">'+esc(l[0])+ico('out')+'</a>'}

function steps(a){
  /* copy the address first, then open the app; a one-click "Add to ..." button goes first */
  var go=a.go?out(a.go,a.auth==='key'?' ghost':''):'', box=a.code?code(a.where,a.code):'';
  var add='<p>'+a.body+'</p>'+(a.go&&/^Add to/.test(a.go[0])?go+box:box+go);
  var s=a.auth==='key'
    ?[['Get your private link','<p>In Capybaroar’s Settings, under <b>API and MCP</b>, press <b>Add</b>, then <b>API key</b>. Copy the <b>MCP link</b> and keep it private, because it can post as you.</p>'+out(['Get my link',C.keys])],[a.title,add]]
    :[[a.title,add],['Sign in and press Allow','<p>'+a.signin+'</p>']];
  s.push(['Ask for something','<p>It saves drafts unless you ask it to schedule.</p>'+code('Try this',a.ask).replace('cx-code','cx-code say')]);
  return s.map(function(x,i){return '<li><span class="cx-n">'+(i+1)+'</span><div><h3>'+esc(x[0])+'</h3>'+x[1]+'</div></li>'}).join('');
}

function build(){
  dlg=document.createElement('dialog');
  dlg.className='cx'; dlg.setAttribute('aria-labelledby','cx-title');
  dlg.innerHTML='<div class="cx-in"><nav class="cx-side" aria-label="AI apps"><h2>Connect your AI</h2>'
    +'<label class="cx-find">'+ico('search')+'<input type="search" placeholder="Search '+Object.keys(C.apps).length+' apps" aria-label="Search AI apps" autocomplete="off"></label>'
    +'<div class="cx-list">'+C.groups.map(function(g){return '<section><h3>'+g[0]+'</h3>'+g[1].map(function(k){return '<button type="button" data-k="'+k+'">'+logo(C.apps[k])+'<span>'+esc(C.apps[k].name)+'</span></button>'}).join('')+'</section>'}).join('')
    +'<p class="cx-none" hidden>No match. Pick <b>Any MCP client</b>.</p></div></nav>'
    +'<div class="cx-main"></div>'
    +'<button type="button" class="cx-x" aria-label="Close">'+ico('close')+'</button>'
    +'<div class="cx-foot"><p>Using another AI? Copy a prompt that explains Capybaroar to it.</p><button type="button" class="btn ghost sm" data-cx-prompt>'+ico('copy')+'<span>Copy prompt</span></button></div></div>';
  document.body.appendChild(dlg);
  dlg.addEventListener('click',function(e){
    if(e.target===dlg||e.target.closest('.cx-x')){dlg.close();return}
    var b=e.target.closest('[data-k]'); if(b){show(b.dataset.k,true);return}
    if(e.target.closest('.cx-back')){dlg.dataset.view='list';dlg.querySelector('[data-k="'+current+'"]').focus();return}
    var c=e.target.closest('[data-cx-copy]'); if(c){copy(c,c.closest('.cx-code').querySelector('pre').textContent,c.closest('.cx-code').querySelector('pre'));return}
    var p=e.target.closest('[data-cx-prompt]'); if(p) copy(p,C.prompt);
  });
  var find=dlg.querySelector('input');
  find.addEventListener('input',function(){filter(find.value)});
  dlg.querySelector('.cx-side').addEventListener('keydown',function(e){
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp'&&!(e.key==='Enter'&&e.target===find)) return;
    var bs=[].slice.call(dlg.querySelectorAll('[data-k]:not([hidden])')), i=bs.indexOf(document.activeElement); if(!bs.length) return;
    e.preventDefault();
    if(e.key==='Enter'){show(bs[0].dataset.k,true);return}
    var to=i+(e.key==='ArrowDown'?1:-1); if(to<0) find.focus(); else if(bs[to]) bs[to].focus();
  });
  dlg.addEventListener('close',function(){document.documentElement.classList.remove('cx-open');if(from&&from.isConnected) from.focus({preventScroll:true})});
}

function filter(q){
  q=q.trim().toLowerCase(); var any=false;
  [].forEach.call(dlg.querySelectorAll('.cx-list section'),function(s){
    var here=false;
    [].forEach.call(s.querySelectorAll('[data-k]'),function(b){var hit=!q||b.textContent.toLowerCase().indexOf(q)>-1; b.hidden=!hit; here=here||hit});
    s.hidden=!here; any=any||here;
  });
  dlg.querySelector('.cx-none').hidden=any;
}

function copy(b,text,src){
  var l=b.querySelector('span'), was=b.dataset.was||(b.dataset.was=l.textContent);
  function say(t){l.textContent=t;clearTimeout(b._t);b._t=setTimeout(function(){l.textContent=was},1600)}
  function pick(){if(src){var r=document.createRange();r.selectNodeContents(src);var s=getSelection();s.removeAllRanges();s.addRange(r);say('Selected')}else say('Couldn’t copy')}
  try{navigator.clipboard.writeText(text).then(function(){say('Copied')},pick)}catch(e){pick()}
}

function show(k,focus){
  var a=C.apps[k]; current=k; dlg.dataset.view='one';
  [].forEach.call(dlg.querySelectorAll('[data-k]'),function(b){if(b.dataset.k===k) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current')});
  var m=dlg.querySelector('.cx-main');
  m.innerHTML='<button type="button" class="cx-back">'+ico('back')+'All apps</button>'
    +'<header>'+logo(a)+'<div><h2 id="cx-title" tabindex="-1">'+esc(a.name)+'</h2><p>'+esc(a.note)+'</p></div></header>'
    +'<ol>'+steps(a)+'</ol><p class="cx-more"><a href="'+a.page+'">'+(k==='mcp'?'See the full guide':'See what '+esc(a.name)+' can do')+'</a></p>';
  m.scrollTop=0;
  if(focus&&matchMedia('(max-width:760px)').matches) m.querySelector('h2').focus({preventScroll:true});
}

window.capyConnect=function(k,el){
  if(!dlg) build();
  from=el; var f=dlg.querySelector('input'); f.value=''; filter('');
  show(C.apps[k]?k:'claude');
  /* a button that names no app opens on the list on a phone, where the list and the steps take turns */
  if(!C.apps[k]) dlg.dataset.view='list';
  document.documentElement.classList.add('cx-open');
  dlg.showModal();
  var b=dlg.querySelector('[aria-current]');
  if(b.offsetParent){b.scrollIntoView({block:'nearest'});b.focus({preventScroll:true})} else dlg.querySelector('h2[id]').focus({preventScroll:true});
};
})();
