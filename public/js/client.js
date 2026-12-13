'use strict';
(function () {
 const BID='personal-navigation-trigger', MID='personal-navigation-modal', THEMES=['עיצובים','themes','theme'];
 let api=null, items=[], nativeNodes=[], saving=false, saveAgain=false, allowExternalLinks=false, selectedIcon='fa-link';
 const norm=v=>String(v||'').replace(/\s+/g,' ').trim().toLocaleLowerCase();
 const ICONS=['fa-link','fa-house','fa-user','fa-users','fa-comments','fa-comment','fa-envelope','fa-globe','fa-book','fa-bookmark','fa-star','fa-heart','fa-bell','fa-calendar','fa-clock','fa-image','fa-video','fa-music','fa-file','fa-folder','fa-download','fa-upload','fa-cloud','fa-search','fa-gear','fa-list','fa-list-ul','fa-tag','fa-tags','fa-chart-line','fa-chart-bar','fa-circle-info','fa-circle-question','fa-circle-check','fa-shield','fa-lock','fa-key','fa-wrench','fa-code','fa-terminal','fa-github','fa-youtube','fa-google','fa-whatsapp','fa-telegram','fa-phone','fa-location-dot','fa-map','fa-rss','fa-bolt','fa-lightbulb','fa-rocket','fa-gift','fa-cart-shopping','fa-store','fa-graduation-cap','fa-book-open','fa-newspaper','fa-paper-plane','fa-arrow-up-right-from-square'];
 const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
 const theme=e=>THEMES.includes(norm(e.textContent))||THEMES.includes(norm(e.getAttribute('aria-label')||e.title));
 const nodeOf=a=>a.closest('li')||a;
 const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(36);};
 function candidates(){
  let all=[];
  const main=document.querySelector('#main-nav');
  if(main){
   main.querySelectorAll(':scope > li.nav-item > a[href], :scope > li.nav-item > button').forEach(a=>{
    if(!a.closest('#'+MID)&&a.id!==BID&&!a.closest('[data-pn-trigger="1"]'))all.push(a);
   });
  }
  if(!all.length){
   const sels=['#header-menu .navbar-nav > li.nav-item > a[href], #header-menu .navbar-nav > li.nav-item > button','#header .navbar-nav > li.nav-item > a[href], #header .navbar-nav > li.nav-item > button','nav .navbar-nav > li.nav-item > a[href], nav .navbar-nav > li.nav-item > button'];
   sels.forEach(s=>document.querySelectorAll(s).forEach(a=>{
    if(!a.closest('#logged-in-menu')&&!a.closest('#logged-out-menu')&&!a.closest('.dropdown-menu')&&!a.closest('#'+MID)&&!a.closest('[data-pn-custom="1"]')&&a.id!==BID&&!a.closest('[data-pn-trigger="1"]'))all.push(a);
   }));
  }
  const seen=new Set();
  return all.filter(a=>{const n=nodeOf(a);if(seen.has(n))return false;seen.add(n);return true;});
 }
 function discover(){
  nativeNodes=[];return candidates().map(a=>{const label=String(a.getAttribute('aria-label')||a.querySelector('.nav-text')?.textContent||a.textContent||'').replace(/\s+/g,' ').trim(),href=a.getAttribute('href')||'';if(!label)return null;let url=href||'#';
   if(href&&href!=='#'){try{const p=new URL(href,location.origin);if(!['http:','https:'].includes(p.protocol))return null;url=p.origin===location.origin?p.pathname+p.search+p.hash:p.href;}catch(e){return null;}}
   const key=hash(label.toLocaleLowerCase()+'|'+url),item={id:'native-'+key,kind:'native',key,label:label.slice(0,60),url,enabled:true};
   nativeNodes.push({item,anchor:a,node:nodeOf(a),parent:nodeOf(a).parentElement});return item;
  }).filter(Boolean);
 }
 function request(method,data,cb){
  let finished=false;
  const timer=setTimeout(()=>{if(!finished){finished=true;cb(new Error('Request timed out'));}},12000);
  const done=(err,res)=>{if(finished)return;finished=true;clearTimeout(timer);cb(err,res);};
  const cfg=window.config||{};
  const url=(cfg.relative_path||'')+'/api/v3/plugins/personal-navigation';
  const options={method:method.toUpperCase(),credentials:'same-origin',headers:{Accept:'application/json'}};
  if(method==='post'){
   if(!cfg.csrf_token)return done(new Error('CSRF token unavailable'));
   options.headers['Content-Type']='application/json';
   options.headers['x-csrf-token']=cfg.csrf_token;
   options.body=JSON.stringify(data||{});
  }
  fetch(url,options).then(async response=>{
   let payload;
   try{payload=await response.json();}catch(e){throw new Error('תגובת השרת אינה JSON תקין (HTTP '+response.status+')');}
   if(!response.ok)throw new Error(payload?.status?.message||payload?.error||('HTTP '+response.status));
   return payload&&payload.response?payload.response:payload;
  }).then(result=>done(null,result),done);
 }
 function status(msg,err){const e=document.getElementById('pn-status');if(e){e.textContent=msg||'';e.classList.toggle('is-error',!!err);}}
 function save(){if(saving){saveAgain=true;return;}saving=true;status('שומר…');request('post',{items},err=>{saving=false;if(err){status('השמירה נכשלה. נסה שוב.',true);return;}if(saveAgain){saveAgain=false;save();}else status('השינויים נשמרו בחשבון שלך');});}
 function merge(stored){
  const old=new Map((stored||[]).map(x=>[x.id,x])),found=discover();
  const native=found.map(x=>old.has(x.id)?Object.assign({},x,{enabled:old.get(x.id).enabled!==false}):x);
  const order=(stored||[]).filter(x=>x.kind==='native').map(x=>x.id),rank=new Map(order.map((id,i)=>[id,i]));
  native.sort((a,b)=>(rank.has(a.id)?rank.get(a.id):999999)-(rank.has(b.id)?rank.get(b.id):999999));
  const custom=(stored||[]).filter(x=>x.kind!=='native').map(x=>Object.assign({kind:'custom',enabled:true,icon:'fa-link'},x));
  items=native.concat(custom);
 }
 function apply(){
  document.querySelectorAll('[data-pn-custom="1"]').forEach(n=>n.remove());
  discover();const map=new Map(nativeNodes.map(n=>[n.item.id,n]));
  const groups=new Map();
  items.filter(x=>x.kind==='native'&&map.has(x.id)).forEach(x=>{
   const e=map.get(x.id);e.node.style.display=x.enabled===false?'none':'';
   if(!groups.has(e.parent))groups.set(e.parent,[]);
   groups.get(e.parent).push(e.node);
  });
  const themeControl=findTheme();
  const themeNode=themeControl&&nodeOf(themeControl);
  const mainParent=groups.keys().next().value||(themeNode&&themeNode.parentElement);
  if(mainParent&&!groups.has(mainParent))groups.set(mainParent,[]);
  groups.forEach((nodes,parent)=>{
   if(parent===mainParent){
    const sequence=[];
    items.forEach(x=>{
     if(x.kind==='native'&&map.has(x.id)&&map.get(x.id).parent===parent)sequence.push(map.get(x.id).node);
     else if(x.kind!=='native'&&x.enabled!==false){
      const li=make('li','nav-item mx-2 pn-native-custom');li.dataset.pnCustom='1';
      const a=make('a','nav-link navigation-link d-flex gap-2 justify-content-between align-items-center',undefined);a.href=x.url;a.title=x.label;
      const inner=make('span','d-flex gap-2 align-items-center text-nowrap truncate-open');
      const iconWrap=make('span','');const icon=make('i','fa fa-fw '+(x.icon&&/^fa-[a-z0-9-]+$/.test(x.icon)?x.icon:'fa-link'));icon.setAttribute('aria-hidden','true');iconWrap.append(icon);
      const label=make('span','nav-text small visible-open fw-semibold text-truncate',x.label);inner.append(iconWrap,label);a.append(inner);
      if(/^https?:\/\//i.test(x.url)){a.target='_blank';a.rel='noopener noreferrer';}
      li.appendChild(a);sequence.push(li);
     }
    });
    sequence.forEach(n=>parent.appendChild(n));
   } else nodes.forEach(n=>parent.appendChild(n));
  });
 }
 function render(){
  const list=document.getElementById('pn-items');if(!list)return;list.replaceChildren();
  if(!items.length)list.appendChild(make('div','pn-empty','לא נמצאו פריטים בתפריט.'));
  items.forEach((x,i)=>{const row=make('div','pn-item'),details=make('div','pn-item__details'),actions=make('div','pn-item__actions');
   details.append(make('strong','pn-item__title',x.label),make('span','pn-item__url',x.kind==='native'?'פריט מקורי בתפריט':x.url));
   const check=make('input','pn-item__enabled');check.type='checkbox';check.checked=x.enabled!==false;check.setAttribute('aria-label','הצג פריט');check.addEventListener('change',()=>{items[i].enabled=check.checked;apply();render();save();});
   const up=make('button','pn-small-button','↑'),down=make('button','pn-small-button','↓');up.type=down.type='button';up.disabled=i===0;down.disabled=i===items.length-1;up.title='העבר למעלה';down.title='העבר למטה';
   up.addEventListener('click',()=>move(i,-1));down.addEventListener('click',()=>move(i,1));actions.append(check,up,down);
   if(x.kind!=='native'){const del=make('button','pn-small-button pn-remove','הסר');del.type='button';del.addEventListener('click',()=>{items.splice(i,1);apply();render();save();});actions.append(del);}
   row.append(details,actions);list.append(row);
  });
 }
 function move(i,d){const j=i+d;if(j<0||j>=items.length)return;[items[i],items[j]]=[items[j],items[i]];apply();render();save();}
 function add(label,url,icon){
  label=String(label||'').trim().slice(0,60);url=String(url||'').trim().slice(0,2048);if(!label||!url)return status('יש למלא גם שם וגם כתובת.',true);
  if(url.startsWith('//')||url.startsWith('\\\\'))return status('כתובת הקישור אינה תקינה.',true);
  if(!url.startsWith('/')){try{const p=new URL(url,location.origin);if(!['http:','https:'].includes(p.protocol))throw Error();if(p.origin!==location.origin&&!allowExternalLinks)return status('מנהל הפורום מאפשר קישורים פנימיים בלבד.',true);}catch(e){return status('יש להזין קישור http:// או https://',true);}}
  if(items.filter(x=>x.kind!=='native').length>=50)return status('אפשר להוסיף עד 50 קישורים אישיים.',true);
  items.push({id:'custom-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),kind:'custom',label,url,icon:icon||'fa-link',enabled:true});
  document.getElementById('pn-new-label').value='';document.getElementById('pn-new-url').value='';apply();render();save();
 }
 function updateIconButton(){const b=document.getElementById('pn-icon-choice');if(b)b.innerHTML='<i class="fa '+selectedIcon+'" aria-hidden="true"></i><span>בחירת אייקון</span>';}
 function openIconPicker(){
  let modal=document.getElementById('pn-icon-picker');if(modal)modal.remove();
  modal=make('div','pn-icon-picker');modal.id='pn-icon-picker';
  const panel=make('section','pn-icon-picker__panel');
  const header=make('header','pn-icon-picker__header');header.append(make('strong','','בחירת אייקון'));
  const close=make('button','pn-icon-picker__close','×');close.type='button';close.addEventListener('click',()=>modal.remove());header.append(close);
  const search=make('input','pn-icon-picker__search');search.type='search';search.placeholder='חיפוש אייקון…';
  const grid=make('div','pn-icon-picker__grid');
  function draw(filter){grid.replaceChildren();ICONS.filter(name=>!filter||name.includes(String(filter).toLowerCase().replace(/\\s+/g,'-'))).forEach(name=>{const b=make('button','pn-icon-option');b.type='button';b.title=name;b.setAttribute('aria-label',name);b.innerHTML='<i class="fa '+name+'"></i>';if(name===selectedIcon)b.classList.add('selected');b.addEventListener('click',()=>{selectedIcon=name;updateIconButton();modal.remove();});grid.append(b);});}
  search.addEventListener('input',()=>draw(search.value));draw('');
  panel.append(header,search,grid);modal.append(panel);modal.addEventListener('click',e=>{if(e.target===modal)modal.remove();});document.body.append(modal);search.focus();
 }
 function createModal(){
  if(document.getElementById(MID))return;const m=make('div','pn-modal');m.id=MID;m.setAttribute('aria-hidden','true');
  m.innerHTML='<div class="pn-modal__backdrop" data-pn-close></div><section class="pn-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="pn-modal-title" dir="rtl"><header class="pn-modal__header"><div><h2 id="pn-modal-title">התפריט שלי</h2><p>התאמה אישית של תפריט הפורום</p></div><button type="button" class="pn-modal__close" aria-label="סגירה" data-pn-close>&times;</button></header><div class="pn-modal__body"><div id="pn-items" class="pn-items"></div><div class="pn-add-panel"><div class="pn-section-title">הוספת קישור אישי לתפריט</div><label for="pn-new-label">שם שיוצג</label><input id="pn-new-label" type="text" maxlength="60" placeholder="לדוגמה: האתר שלי"><label for="pn-new-url">כתובת הקישור</label><input id="pn-new-url" type="url" maxlength="2048" placeholder="https://example.com או /recent"><label>אייקון</label><button type="button" id="pn-icon-choice" class="pn-icon-choice"><i class="fa fa-link"></i><span>בחירת אייקון</span></button><button type="button" id="pn-add-custom" class="pn-primary">הוסף לתפריט</button></div><div id="pn-status" class="pn-status" role="status" aria-live="polite"></div></div><footer class="pn-modal__footer"><button type="button" class="pn-secondary" data-pn-close>סיום</button></footer></section>';
  document.body.append(m);m.addEventListener('click',e=>{if(e.target.closest('[data-pn-close]'))close();});
  m.querySelector('#pn-add-custom').addEventListener('click',()=>add(m.querySelector('#pn-new-label').value,m.querySelector('#pn-new-url').value,selectedIcon));m.querySelector('#pn-icon-choice').addEventListener('click',openIconPicker);
  m.querySelector('#pn-new-url').addEventListener('keydown',e=>{if(e.key==='Enter')m.querySelector('#pn-add-custom').click();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.classList.contains('is-open'))close();});
 }
 function open(){createModal();const m=document.getElementById(MID);m.classList.add('is-open');m.setAttribute('aria-hidden','false');document.body.classList.add('pn-modal-open');status('טוען את ההגדרות…');
  request('get',{},(err,res)=>{if(err){console.error('[personal-navigation] settings load failed',err);return status('טעינת ההגדרות נכשלה: '+err.message,true);}try{allowExternalLinks=res.allowExternalLinks===true;merge(Array.isArray(res.items)?res.items:[]);apply();render();status('ההגדרות נטענו מהחשבון שלך.');}catch(e){console.error('[personal-navigation] render failed',e);status('הטעינה נכשלה בזמן בניית הרשימה: '+(e&&e.message||e),true);}});m.querySelector('.pn-modal__close').focus();}
 function close(){const m=document.getElementById(MID);if(m){m.classList.remove('is-open');m.setAttribute('aria-hidden','true');document.body.classList.remove('pn-modal-open');}}
 function findTheme(){return Array.from(document.querySelectorAll('#header a,#header button,nav a,nav button')).find(e=>!e.closest('#'+MID)&&theme(e));}
 function insertButton(){
  if(document.getElementById(BID))return true;
  const container=document.querySelector('nav[component="sidebar/left"] .sidebar-toggle-container');
  if(!container)return false;
  const li=make('div','dropend m-2 pn-personal-navigation-trigger');li.dataset.pnTrigger='1';li.title='התפריט שלי';
  const b=make('button','nav-link d-flex gap-2 align-items-center p-2 pointer w-100 text-nowrap');b.type='button';b.id=BID;b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls',MID);
  b.innerHTML='<span class="d-flex gap-2 align-items-center text-nowrap truncate-open"><span><i class="fa fa-fw fa-list-ul" aria-hidden="true"></i></span><span class="nav-text visible-open fw-semibold small pn-trigger-label">התפריט שלי</span></span>';
  b.addEventListener('click',open);
  const skin=container.querySelector('[component="skinSwitcher"]');
  container.insertBefore(li,skin||container.firstChild);li.append(b);createModal();return true;
 }
 function start(){request('get',{},(err,res)=>{if(err){console.error('[personal-navigation] initial load failed',err);return;}try{merge(Array.isArray(res.items)?res.items:[]);apply();}catch(e){console.error('[personal-navigation] initial discovery failed',e);}});insertButton();new MutationObserver(()=>{if(!document.getElementById(BID))insertButton();}).observe(document.body,{childList:true,subtree:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}());
