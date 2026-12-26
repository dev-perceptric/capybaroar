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

/* Menus: each dropdown becomes a wide sheet with grouped items and a live preview of the one you point at. */
(function(){
var nav=document.querySelector('.nav-links'); if(!nav) return;
var ARROW='<svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg>';
var DESC={
 'Scheduler':'Write once and post to 14 networks, with a live preview of how it looks on each one.',
 'Content calendar':'See your whole month at a glance and drag posts to a new day.',
 'Posting queue':'Pick your posting times once. New posts slot in on their own.',
 'Bulk scheduling':'Upload a spreadsheet or a folder of photos and videos and plan weeks in minutes.',
 'Media library':'Crop, trim and add alt text once, then reuse your files in any post.',
 'Automation':'New blog articles turn into posts, and your best posts go out again every few weeks.',
 'Inbox':'Reply to comments and mentions from every channel without switching apps.',
 'Analytics':'See what works and when your audience is most active.',
 'Client reports':'Send results as a link, a PDF or an automatic monthly email.',
 'Brands and teams':'Keep each brand’s channels, calendar and inbox apart, with a role for each person.',
 'Approvals':'Posts wait for a yes. Clients approve from a link, with no account needed.',
 'Link in bio':'One link for your profile, with 17 themes and click counts.',
 'AI Studio':'Rewrite posts, make AI images and videos, and add voiceovers and music.',
 'Agents':'Tell it what’s coming up. It writes the posts and fills your calendar with drafts.',
 'MCP':'Plan and schedule posts from Claude, ChatGPT, Cursor and other AI apps.'
};
var KIND={'Scheduler':'multi','Content calendar':'cal','Posting queue':'queue','Bulk scheduling':'bulk','Media library':'media','Automation':'loop','Inbox':'inbox','Analytics':'chart','Client reports':'doc','Brands and teams':'team','Approvals':'ok','Link in bio':'bio','AI Studio':'studio','Agents':'chat','MCP':'term'};
var GROUPS={platform:[['Plan and post',['Scheduler','Content calendar','Posting queue','Bulk scheduling','Media library','Automation']],['Engage and measure',['Inbox','Analytics','Client reports','Link in bio']],['Teams and AI',['Brands and teams','Approvals','AI Studio','Agents','MCP']]]};
var BRAND={Instagram:'#E1306C',Facebook:'#1877F2',TikTok:'#25F4EE',LinkedIn:'#0A66C2',YouTube:'#FF0033',X:'#9a9a9a',Threads:'#9a9a9a',Pinterest:'#E60023',Bluesky:'#1185FE',Mastodon:'#6364FF',Discord:'#5865F2'};
function ln(w,d){return '<div class="ln'+(d?' d':'')+'" style="width:'+w+'%"></div>'}
function use(id){return '<svg aria-hidden="true"><use href="#'+id+'"/></svg>'}
var MK={
 cal:function(){var s='',c=['','','v','','','g','','','','','','','g','','v','','','','',''],k=0;for(var i=0;i<21;i++){var b=(i%3===0&&i!==12)?'<b'+(c[i]?' class="'+c[i]+'"':'')+'></b>':'';s+='<i'+(i===3?' class="drag"':'')+'>'+(i===3?'<b></b>':b)+'</i>'}return '<div class="mk mk-cal">'+s+'</div>'},
 queue:function(){return '<div class="mk mk-q"><div>09:00<span></span></div><div>12:30<span></span></div><div>17:00<span></span></div><div>20:15<span class="e"></span></div></div>'},
 bulk:function(){var f='<div class="f">'+ln(70,1)+ln(90)+ln(80)+ln(60)+ln(85)+'</div>';return '<div class="mk mk-bulk">'+f+f+'<div class="f"><em>posts.csv</em>'+ln(90)+ln(75)+ln(85)+ln(60)+'</div></div>'},
 media:function(){return '<div class="mk mk-media"><i></i><i></i><i></i><i></i><i></i><i></i></div>'},
 loop:function(){var c='<div class="mk-card"><div class="im"></div>'+ln(90)+ln(60)+'</div>';return '<div class="mk mk-loop">'+c+'<div class="ring"><svg class="ico" aria-hidden="true"><use href="#i-repeat"/></svg></div>'+c+'</div>'},
 inbox:function(){function r(c,cls,rp){return '<div class="r'+(cls?' '+cls:'')+'"><span class="av" style="background:'+c+'"></span><div>'+ln(45,1)+ln(80)+'</div>'+(rp?'<span class="rp">Reply</span>':'')+'</div>'}return '<div class="mk mk-inbox">'+r('linear-gradient(135deg,#ffe27a,#ffb84d)','new',1)+r('linear-gradient(135deg,#d9cdfd,#9e85f2)')+r('linear-gradient(135deg,#bfe9d5,#5cbf93)')+r('linear-gradient(135deg,#ffd6c9,#f08d6e)')+'</div>'},
 chart:function(){var h=[38,52,44,70,58,92,66],s='';h.forEach(function(v,i){s+='<i style="--h:'+v+'%;--n:'+i+'"'+(i===5?' class="hi"':'')+'></i>'});return '<div class="mk mk-chart">'+s+'<small><span>Mon</span><span>Wed</span><span>Fri</span><span>Sun</span></small></div>'},
 doc:function(){return '<div class="mk mk-doc"><div class="pg"><div class="hd"><span class="lg"></span><em>PDF</em></div>'+ln(80,1)+ln(60)+'<div class="bars"><i style="height:40%"></i><i style="height:65%"></i><i style="height:50%"></i><i style="height:90%;background:var(--y)"></i><i style="height:70%"></i></div>'+ln(90)+ln(70)+'</div></div>'},
 team:function(){return '<div class="mk mk-team"><div class="avs"><i style="background:#ffe27a">A</i><i style="background:#d9cdfd">J</i><i style="background:#bfe9d5">M</i><i style="background:#ffd6c9">S</i><i style="background:var(--shell)">+4</i></div><div class="rl"><span>Writer</span><span class="on">Approver</span><span>Admin</span></div></div>'},
 ok:function(){return '<div class="mk mk-ok"><div class="mk-card"><div class="im"></div>'+ln(90)+ln(70)+ln(50)+'</div><span class="st"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg>Approved</span></div>'},
 bio:function(){return '<div class="mk mk-bio"><div class="ph"><span class="av" style="width:26px;height:26px;border-radius:50%;box-shadow:none"></span><span></span><span></span><span></span><span></span></div></div>'},
 studio:function(){return '<div class="mk mk-studio">'+ln(92)+ln(80)+'<div class="sel" style="width:70%"></div>'+ln(55)+'<div class="tools"><span class="on"><svg class="ico" aria-hidden="true"><use href="#i-spark"/></svg>Shorter</span><span>Punchier</span><span>Add hashtags</span></div></div>'},
 chat:function(logo,name){logo=logo||'<svg aria-hidden="true"><use href="#i-spark"/></svg>';return '<div class="mk mk-chat"><div class="b u">Plan 5 posts for our spring sale next week</div><div class="b a">'+logo+'<span>Done. 5 drafts are on your Capybaroar calendar.<span class="dr"><i></i><i></i><i></i><i></i><i></i></span></span></div></div>'},
 term:function(){return '<div class="mk mk-term"><div><span class="p">&gt;</span> list_channels</div><div class="tok">✓ 6 channels</div><div><span class="p">&gt;</span> create_posts --draft 5</div><div class="tok">✓ 5 drafts saved</div><div><span class="p">&gt;</span> <span class="cur"></span></div></div>'},
 multi:function(){var o=[['n-instagram','12%','18%','0s'],['n-linkedin','76%','14%','.4s'],['n-tiktok','8%','62%','.8s'],['n-youtube','80%','60%','1.2s'],['n-threads','44%','4%','1.6s']],s='';o.forEach(function(x){s+='<span class="orb" style="left:'+x[1]+';top:'+x[2]+';animation-delay:'+x[3]+'">'+use(x[0])+'</span>'});return '<div class="mk mk-multi">'+s+'<div class="mk-card"><div class="im"></div>'+ln(90)+ln(60)+'</div></div>'},
 post:function(sym,color){return '<div class="mk mk-post" style="--brand-c:'+color+'33"><span class="big">'+sym+'</span><div class="mk-card"><div class="im"></div>'+ln(90)+ln(70)+ln(40)+'</div></div>'},
 tool:function(){return '<div class="mk mk-tool"><div class="in">Type or paste your text<span class="cur"></span></div><div class="out">'+ln(85)+ln(60)+ln(75)+'</div></div>'}
};

function preview(it, kind){
 var t=it.title, mock='', desc=it.desc, chips='', go='Open '+t, at='';
 if(kind==='channels'){
  var col=BRAND[t]||'#999';
  mock=MK.post(it.icon,col);
  desc='Plan, preview and auto-post to '+t+' from one calendar.';
  chips='<div class="mx-chips">'+it.small.split(/, | and /).map(function(x){return '<span>'+x.charAt(0).toUpperCase()+x.slice(1)+'</span>'}).join('')+'</div>';
  go='See '+t+' scheduling';
 } else if(kind==='agents'){
  mock=MK.chat(it.icon,t);
  desc='Connect '+t+' to Capybaroar and plan, write and schedule posts in plain words.';
  go='Set up '+t; at=' data-connect="'+it.href.slice(1)+'"';
 } else if(kind==='platform'){
  mock=(MK[KIND[t]]||MK.doc)();
  desc=DESC[t]||it.small;
 } else {
  mock=(kind==='utilities'?MK.tool:MK.doc)();
 }
 return '<div class="mx-pv">'+mock+'<h4>'+t+'</h4><p>'+desc+'</p>'+chips+'<a class="mx-go" href="'+it.href+'"'+at+'>'+go+ARROW+'</a></div>';
}

[].slice.call(nav.querySelectorAll('.dd')).forEach(function(dd){
 var kind=dd.dataset.dd, box=dd.querySelector('.dd-box'); if(!box) return;
 var items=[].slice.call(box.querySelectorAll('.dd-item')).map(function(a){
  var ic=a.querySelector('.dd-ic');
  return {href:a.getAttribute('href'),title:a.querySelector('b').textContent,small:(a.querySelector('small')||{}).textContent||'',icon:ic.innerHTML,logo:ic.classList.contains('logo'),desc:''};
 });
 items.forEach(function(it){it.desc=DESC[it.title]||it.small});
 var all=box.querySelector('.dd-all');
 var groups, cols;
 if(GROUPS[kind]){groups=GROUPS[kind].map(function(g){return [g[0],g[1].map(function(n){return items.filter(function(i){return i.title===n})[0]}).filter(Boolean)]});cols='repeat(3,minmax(0,1fr))'}
 else if(kind==='agents'){
  var code=items.filter(function(i){return /terminal|editor|VS Code/.test(i.small)}), auto=items.filter(function(i){return /Automation/.test(i.small)});
  var chat=items.filter(function(i){return code.indexOf(i)<0&&auto.indexOf(i)<0});
  groups=[['Chat and desktop apps',chat],['Coding tools',code],['Automations',auto]];cols='repeat(3,minmax(0,1fr))';
 }
 else if(kind==='channels'){groups=[['Post to every network',items]];cols='minmax(0,1fr)'}
 else {groups=[[kind==='utilities'?'Free tools, no account needed':'Learn and build',items]];cols='minmax(0,1fr)'}
 var n=0, html='<div class="mx"><div class="mx-main"><div class="mx-groups" style="grid-template-columns:'+cols+'"><span class="mx-hl"></span>';
 groups.forEach(function(g){
  var listCols=(groups.length===1)?(kind==='channels'?'repeat(3,minmax(0,1fr))':'repeat(2,minmax(0,1fr))'):'minmax(0,1fr)';
  html+='<div class="mx-group"><p class="mx-eb">'+g[0]+'</p><div class="mx-list" style="grid-template-columns:'+listCols+'">';
  g[1].forEach(function(it){html+='<a class="mx-item" style="--i:'+(n)+'" data-k="'+(n++)+'" href="'+it.href+'"><span class="mx-ic'+(it.logo?' logo':'')+'">'+it.icon+'</span><span class="mx-tx"><b>'+it.title+'</b><small>'+it.small+'</small></span></a>'});
  html+='</div></div>';
 });
 html+='</div>';
 if(all) html+='<a class="mx-foot" href="'+all.getAttribute('href')+'">'+all.textContent+ARROW+'</a>';
 html+='</div><aside class="mx-prev" aria-live="polite"></aside></div>';
 dd.querySelector('.dd-panel').innerHTML=html;
 var flat=[]; groups.forEach(function(g){flat=flat.concat(g[1])});
 var prev=dd.querySelector('.mx-prev'), hl=dd.querySelector('.mx-hl'), wrap=dd.querySelector('.mx-groups'), links=[].slice.call(dd.querySelectorAll('.mx-item')), cur=-1;
 function show(k){
  if(k===cur) return; cur=k;
  links.forEach(function(l){l.classList.toggle('act', +l.dataset.k===k)});
  prev.innerHTML=preview(flat[k], kind);
  // Items slide in as the menu opens, so take that offset out: the box goes where the item will rest.
  var el=links[k], w=wrap.getBoundingClientRect(), r=el.getBoundingClientRect(), m=new DOMMatrix(getComputedStyle(el).transform);
  if(r.width){hl.style.width=r.width+'px';hl.style.height=r.height+'px';hl.style.transform='translate('+(r.left-w.left-m.m41)+'px,'+(r.top-w.top-m.m42)+'px)';hl.classList.add('on')}
 }
 links.forEach(function(l){l.addEventListener('mouseenter',function(){show(+l.dataset.k)});l.addEventListener('focus',function(){show(+l.dataset.k)})});
 dd.addEventListener('mouseenter',function(){requestAnimationFrame(function(){cur=-1;show(0)})});
 dd.querySelector('.dd-btn').addEventListener('focus',function(){requestAnimationFrame(function(){cur=-1;show(0)})});
 prev.innerHTML=preview(flat[0], kind);
});

// Sliding pill behind the top-level links
var bar=nav.closest('.nav-in'); var pill=document.createElement('span'); pill.className='nl-pill'; bar.insertBefore(pill, bar.firstChild);
[].slice.call(nav.querySelectorAll(':scope > a, .dd-btn')).forEach(function(b){
 b.addEventListener('mouseenter',function(){var n=bar.getBoundingClientRect(), r=b.getBoundingClientRect(); pill.style.left=(r.left-n.left)+'px'; pill.style.width=r.width+'px'; pill.classList.add('on')});
});
nav.addEventListener('mouseleave',function(){pill.classList.remove('on')});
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
