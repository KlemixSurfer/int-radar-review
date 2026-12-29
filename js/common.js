'use strict';
const $=(s,node=document)=>node.querySelector(s);
const $$=(s,node=document)=>Array.from(node.querySelectorAll(s));
// Optional layout previews linked from the local review gallery.
const footerVariant=new URLSearchParams(location.search).get('footer');
if(footerVariant==='b'||footerVariant==='c') $('.site-footer').classList.add('footer-'+footerVariant);
function escHTML(value){return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\"','&quot;').replaceAll("'",'&#39;')}
const catalogById=new Map(products.map(p=>[p.id,p]));
const model=id=>catalogById.get(String(id));

// Always start with optional features off. The decision contains no visitor ID or form data.
const intCookies=(()=>{
 const key='int-cookie-choice-v1', day=86400000;
 const banner=$('.cookie-bar'), panel=$('#cookie-options');
 if($('.privacy'))banner.classList.add('in-page');
 const names=['selection','maps','analytics','recording'];
 const fields=Object.fromEntries(names.map(n=>[n,$('input[name="'+n+'"]',panel)]));
 const today=()=>Math.floor(Date.now()/day);
 function read(){
  try{
   const value=JSON.parse(localStorage.getItem(key));
   if(value && Number.isInteger(value.until) && value.until>today() && value.until<=today()+365 &&
      names.every(n=>typeof value[n]==='boolean') && (!value.recording||value.analytics))return value;
   if(value!==null)localStorage.removeItem(key);
  }catch{/* A private window can block storage. */}
  return null;
 }
 let decision=read(), temporary=false, timer;
 function allows(name){return !!decision && decision.until>today() && decision[name]===true}
 function space(){
  const height=banner.hidden||banner.classList.contains('in-page')?0:Math.ceil(innerHeight-banner.getBoundingClientRect().top)+12;
  document.documentElement.style.setProperty('--cookie-space',height+'px');
 }
 function render(){
  clearTimeout(timer);
  banner.hidden=!!decision;
  if(!allows('selection')){
   try{localStorage.removeItem('int-selection-v1')}catch{}
   for(const name of ['company','note'])try{sessionStorage.removeItem('int-draft-'+name)}catch{}
  }
  if(decision)timer=setTimeout(sync,Math.min(day,decision.until*day-Date.now()+20));
  space();
 }
 function apply(value,chosenHere=false){
  if(JSON.stringify(decision)===JSON.stringify(value))return;
  const previous=decision;
  if(panel.open)panel.close();
  decision=value;
  render();
  document.dispatchEvent(new CustomEvent('int-cookies-change',{detail:{previous,chosenHere}}));
 }
 function sync(){
  if(temporary && decision?.until>today())return;
  temporary=false;
  apply(read());
 }
 function choose(test){
  const value={until:today()+365};
  for(const name of names)value[name]=test(name);
  value.recording=value.analytics && value.recording;
  try{localStorage.setItem(key,JSON.stringify(value));temporary=false}
  catch{temporary=true}
  if(panel.open)panel.close();
  apply(value,true);
  if(temporary)notify('Браузер не разрешил сохранить выбор. Он действует на этой странице.');
 }
 function configure(){
  for(const name of names)fields[name].checked=allows(name);
  fields.recording.disabled=!fields.analytics.checked;
  panel.showModal();
  $('#cookie-options-title').focus({preventScroll:true});
  panel.scrollTop=0;
 }
 fields.analytics.addEventListener('change',()=>{
  fields.recording.disabled=!fields.analytics.checked;
  if(!fields.analytics.checked)fields.recording.checked=false;
 });
 for(const button of $$('[data-cookies-settings]')){
  button.hidden=false;
  button.addEventListener('click',configure);
 }
 for(const button of $$('[data-cookies-none]'))button.addEventListener('click',()=>choose(()=>false));
 $('[data-cookies-all]',banner).addEventListener('click',()=>choose(()=>true));
 $('[data-cookies-save]',panel).addEventListener('click',()=>choose(n=>fields[n].checked));
 window.addEventListener('storage',event=>{
  if(event.key===key||event.key===null){temporary=false;sync()}
 });
 window.addEventListener('pageshow',sync);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
 window.addEventListener('resize',space);
 if('ResizeObserver' in window)new ResizeObserver(space).observe(banner);
 render();
 return {allows};
})();

// Derived data is served by the same site, including from the offline ZIP.
const scriptsBase = new URL('.', document.currentScript.src);
const loadingData = new Map();
function loadData(filename) {
  if (loadingData.has(filename)) return loadingData.get(filename);
  const ready = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL(filename + '.js', scriptsBase).href;
    script.onload = resolve;
    script.onerror = () => {
      loadingData.delete(filename);
      script.remove();
      reject(new Error('Не удалось загрузить данные каталога.'));
    };
    document.head.append(script);
  });
  loadingData.set(filename, ready);
  return ready;
}

const normalize=s=>s.toLowerCase().replace(/ё/g,'е').replace(/4к/g,'4k').replace(/(\d)х(?=\d)/g,'x').replace(/×/g,'x').replace(/[\s‐‑–—\-_.\/]/g,'');
// Archive status always takes priority, even over an exact match.
function byEdition(a,b) {return Number(a.archive)-Number(b.archive)}
function byMatch(q){
 const needle=normalize(q);
 return (a,b)=>byEdition(a,b) || Number(normalize(b.title).includes(needle))-Number(normalize(a.title).includes(needle));
}
function matches(p,s){
  const related=p.related.map(id=>model(id).name).join(' ');
  const terms=[p.title,p.name,p.brand,categories[p.cat],...Object.values(p.specs),...p.compat,related];
  if(p.cat==='printer')terms.push('узи');
  if(p.cat==='paper')terms.push('бумага узи');
  if(['clinical','diagnostic','surgery'].includes(p.cat))terms.push('мониторы');
  const all=normalize(terms.join(' '));
  return s.trim().split(/\s+/).every(word=>all.includes(normalize(word))||(!/\d/.test(word)&&p.searchText?.includes(normalize(word))));
}
function searchHint(s){
 if(/^(sony)?(up[xх]?)?8999(md)?$/.test(normalize(s)))return {href:model(1003).file,label:'принтер Sony UP-X899MD'};
 if(/ubp/i.test(s)){
   const corrected=s.replace(/ubp/i,'UPP');
   if(products.some(p=>matches(p,corrected)))return {href:'/int-radar-review/catalog/?q='+encodeURIComponent(corrected),label:'бумагу Sony UPP'};
 }
 return null;
}
const search=$('.search'),field=search.elements.q,suggestions=$('.suggest');
function suggest(){
 const value=field.value.trim();
 suggestions.hidden=!value;
 if(!value)return;
 const found=products.filter(p=>matches(p,value)).sort(byMatch(value));
 suggestions.innerHTML=found.slice(0,5).map(p=>`<a href="${escHTML(p.file)}"><img src="/int-radar-review/img/${escHTML(p.pic)}.webp" alt=""><span>${escHTML(p.title)}${p.archive?' (архив)':''}</span></a>`).join('')||'<p>Нет совпадений. Попробуйте часть артикула.</p>';
 if(found.length)suggestions.insertAdjacentHTML('beforeend',`<a class="more" href="/int-radar-review/catalog/?q=${encodeURIComponent(value)}">Все результаты (${found.length})</a>`);
 const hint=found.length?null:searchHint(value);
 if(hint)suggestions.insertAdjacentHTML('beforeend',`<a class="more" href="${escHTML(hint.href)}">Возможно, вы ищете ${escHTML(hint.label)}</a>`);
}
field.addEventListener('input',suggest);
field.addEventListener('focus',()=>{
 suggest();
 if(typeof searchTextById!=='undefined')return;
 loadData('search-index').then(()=>{
   if(document.activeElement===field&&!suggestions.hidden)suggest();
 }).catch(()=>{ /* Model search remains available offline if the full index is unavailable. */ });
});
search.addEventListener('keydown',e=>{
 const items=$$('a',suggestions);
 if(e.key==='Escape'){field.focus({preventScroll:true});suggestions.hidden=true;return}
 if(['ArrowDown','ArrowUp'].includes(e.key)&&!suggestions.hidden){
   e.preventDefault();
   const next=items.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);
   (items[next]||field).focus();
 }
});
document.addEventListener('focusin',e=>{if(!search.contains(e.target))suggestions.hidden=true});
document.addEventListener('click',e=>{if(!search.contains(e.target))suggestions.hidden=true});

const notice=$('.notice');
let noticeTimer;
function notify(message,panel){
 clearTimeout(noticeTimer);
 notice.textContent=message;
 if(panel)notice.insertAdjacentHTML('beforeend',`<button data-open="${panel}">Открыть</button>`);
 noticeTimer=setTimeout(()=>notice.replaceChildren(),4000);
}
const quote=$('#quote'),comparison=$('#comparison');
let basket={},pairs=[];
function restore(){
 if(!intCookies.allows('selection')){mark();return}
 try{
  const saved=JSON.parse(localStorage.getItem('int-selection-v1')||'{}');
  basket=Object.fromEntries(Object.entries(saved.basket||{}).filter(([id,n])=>model(id)&&!model(id).archive&&Number.isInteger(n)&&n>0&&n<=9999));
  pairs=Array.isArray(saved.pairs)?[...new Set(saved.pairs)].filter(id=>typeof id==='string'&&model(id)).slice(0,4):[];
 }catch{/* Local files may have no storage. The current page remains usable. */}
 mark();
}
function save(){
 if(intCookies.allows('selection'))try{
  if(pairs.length||Object.keys(basket).length)localStorage.setItem('int-selection-v1',JSON.stringify({basket,pairs}));
  else localStorage.removeItem('int-selection-v1');
 }catch{}
 mark();
}
function mark(){
 for(const node of $$('[data-count]')){
  const n=node.dataset.count==='quote'?Object.keys(basket).length:pairs.length;
  node.textContent=n;node.hidden=!n;
 }
 for(const btn of $$('[data-pair]')){
  const active=pairs.includes(btn.dataset.pair);
  btn.setAttribute('aria-pressed',String(active));
  if($('span',btn))$('span',btn).textContent=active?'В сравнении':'Сравнить';
 }
 for(const btn of $$('button.mini[data-add]')){
  const active=!!basket[btn.dataset.add];
  btn.classList.toggle('selected',active);
  $('svg',btn).innerHTML=active?'<path d="m4 12 5 5L20 6"/>':'<path d="M4 12h16M12 4v16"/>';
  btn.setAttribute('aria-label',(active?'В запросе КП, открыть ':'Добавить в запрос КП ')+model(btn.dataset.add).name);
 }
}
restore();
window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
window.addEventListener('storage',e=>{if(e.key==='int-selection-v1'||e.key===null)restore()});
document.addEventListener('int-cookies-change',({detail})=>{
 if(intCookies.allows('selection')&&!detail.previous?.selection){
  if(detail.chosenHere)save();
  else restore();
 }
});
const closeSvg=$('#quote [data-close]').innerHTML;

// Only used to decide whether to highlight a row. Display text, stored
// attributes and CSV cells always retain the manufacturer's original spelling.
function specEquivalent(value) {
  return value.trim().replace(/["«»“”]/g,'"')
    .replace(/(\d)\s*[xх×]\s*(?=\d)/g,'$1×')
    .replace(/(\d)\s*:\s*(?=\d)/g,'$1:')
    .replace(/(\d)\s*(?:–|…|-)\s*(?=[+]?\d)/g,'$1–')
    .replace(/(\d)[.](\d+)(?=\s*(?:мм|кг|кд|мс|млн|млрд|Вт|″))/g,'$1,$2')
    .replace(/(\d)\s*(?:℃|°[CС]|градусов [CС])/g,'$1°C')
    .replace(/(\d)\s*(Вт|В|мм|кг|мс)(?=\s|$|[.,)])/g,'$1 $2')
    .replace(/(\d)\s+%/g,'$1%').replace(/без конденсата/g,'без конденсации')
    .replace(/^относительная влажность /i,'').replace(/ \(без конденсации\)/g,', без конденсации')
    .replace(/\s+/g,' ');
}
if (typeof module !== 'undefined' && module.exports) module.exports=specEquivalent;

function renderComparison(){
 const list=pairs.map(model);
 const box=$('.contents',comparison);
 if(!list.length){
  box.innerHTML='<p>Выберите модели для сравнения с помощью значка со столбиками на карточках товаров.</p><a class="more" href="/int-radar-review/catalog/">В каталог</a>';
 }else{
  let differences=0;
  const plain=escHTML;
  const row=(title,values)=>{
    const different=new Set(values.map(specEquivalent)).size>1;
    if(different)differences++;
    return `<tr class="${different?'different':''}"><th scope="row">${plain(title)}</th>${values.map(v=>`<td>${plain(v||'—')}</td>`).join('')}</tr>`;
  };
  let body='',extra='';
  for(const {key,name,main} of compareFields){
    const values=list.map(p=>p.moreSpecs[key]??'—');
    if(values.every(value=>value==='—'))continue;
    const html=row(name,values);
    if(main)body+=html;
    else extra+=html;
  }
  body+=row('Поставка',list.map(p=>p.status));
  const only=$('.only-diff input',box)?.checked;
  const expanded=$('[data-details]',box)?.dataset.full==='true';
  box.innerHTML=`<div class="compare-tools">
   ${differences?'<label class="only-diff"><input type="checkbox" '+(only?'checked':'')+'>Только различия</label>':''}
  </div>
  <p class="compare-hint">${list.length===1?'Можно добавить ещё три модели.':differences?'Различия выделены голубым.':'Характеристики и статус поставки совпадают.'}</p>
  <div class="compare-scroll"><table style="--cols:${list.length}"><thead><tr><th scope="col">Модели</th>${list.map(p=>`<th scope="col">
   <div class="compare-model">
    <button class="square" data-pair="${escHTML(p.id)}" aria-label="Убрать ${escHTML(p.name)}">${closeSvg}</button>
    <a href="${escHTML(p.file)}"><img src="/int-radar-review/img/${escHTML(p.pic)}.webp" alt="">${escHTML(p.name)}</a>
   </div>
  </th>`).join('')}</tr></thead>
  <tbody>${body}</tbody><tbody class="full-diff" id="compare-extra">${extra}</tbody></table></div>
  ${extra?'<button type="button" data-details aria-controls="compare-extra">Подробнее</button>':''}
  <div class="actions"><a class="button pale" href="/int-radar-review/catalog/">В каталог</a>${list.some(p=>!p.archive)?'<button class="button" data-collect>Добавить в запрос КП</button>':''}</div>`;
  const detail=$('[data-details]',box),toggle=$('.only-diff input',box),hint=$('.compare-hint',box);
  const normalHint=hint.textContent;
  let showAll=expanded;
  function update(){
    const diff=!!toggle?.checked;
    if(detail){
      detail.disabled=diff;
      detail.dataset.full=String(showAll);
      detail.setAttribute('aria-expanded',String(diff||showAll));
      detail.textContent=diff?'Все параметры':showAll?'Свернуть':'Подробнее';
      $('#compare-extra',box).hidden=!(diff||showAll);
    }
    hint.textContent=diff?'Показаны различия по всем характеристикам.':normalHint;
  }
  if(detail)detail.onclick=()=>{showAll=!showAll;update()};
  if(toggle)toggle.onchange=()=>{update();$('.compare-scroll',box).scrollTop=0};
  update();
 }
}

function renderQuote(){
 $('.lines',quote).innerHTML=Object.entries(basket).map(([id,n])=>{
  const p=model(id);
  return `<div class="line"><img src="/int-radar-review/img/${escHTML(p.pic)}.webp" alt=""><a href="${escHTML(p.file)}">${escHTML(p.name)}</a>
   <div class="amount"><button class="square" data-dec="${id}" aria-label="Уменьшить количество ${escHTML(p.name)}">−</button>
    <input type="number" data-qty="${id}" min="1" max="9999" value="${n}" aria-label="Количество ${escHTML(p.name)}">
    <button class="square" data-inc="${id}" aria-label="Увеличить количество ${escHTML(p.name)}">+</button></div>
    <button class="square" data-delete="${id}" aria-label="Убрать ${escHTML(p.name)}">${closeSvg}</button></div>`;
 }).join('');
}
quote.addEventListener('input',e=>{
 const id=e.target.dataset.qty;
 if(id&&e.target.validity.valid&&e.target.value){basket[id]=Number(e.target.value);save()}

});
quote.addEventListener('change',e=>{
 const id=e.target.dataset.qty;
 if(id)e.target.value=basket[id];
});

function openPanel(id){
 const dialog=document.getElementById(id);
 if(id==='comparison'&&pairs.length&&typeof moreSpecsById==='undefined'){
   const box=$('.contents',dialog);
   box.innerHTML='<p role="status">Загружаем характеристики…</p>';
   loadData('details-data').then(()=>{if(dialog.open)renderComparison()}).catch(()=>{
     box.innerHTML='<p role="status">Характеристики не загрузились.</p><button class="button pale" type="button" data-open="comparison">Повторить</button>';
   });
 }else if(id==='comparison')renderComparison();
 if(id==='quote')renderQuote();
 const fromNotice=notice.contains(document.activeElement);
 if(fromNotice)$(id==='quote'?'.request':'.compare-link').focus();
 notice.replaceChildren();
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');
 if(!btn){
  if(e.target instanceof HTMLDialogElement){
    const r=e.target.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
  }
  if(e.target.closest('#navigation a'))$('#navigation').close();
  return;
 }
 const d=btn.dataset;
 if(d.open)openPanel(d.open);
 if('close' in d)btn.closest('dialog').close();
 if(d.add&&model(d.add)&&!model(d.add).archive){
   const exists=basket[d.add];
   basket[d.add]??=1;save();
   if(exists||'detail' in d)openPanel('quote');else notify('Добавлено в запрос КП','quote');
 }
 if(d.pair&&model(d.pair)){
   const active=pairs.includes(d.pair);
   if(active)pairs=pairs.filter(id=>id!==d.pair);
   else if(pairs.length<4)pairs.push(d.pair);
   else {notify('Уже выбраны 4 модели','comparison');return}
   save();
   if(comparison.open){
    renderComparison();
    ($('[data-pair]',comparison)||$('[data-close]',comparison)).focus();
   }
   else notify(active?'Убрано из сравнения':'Добавлено в сравнение','comparison');
 }
 if('collect' in d){
  for(const id of pairs)if(!model(id).archive)basket[id]??=1;
  save();comparison.close();openPanel('quote');
 }
 const id=d.inc||d.dec||d.delete;
 if(id){
  if(d.delete)delete basket[id];
  else basket[id]=Math.min(9999,Math.max(1,basket[id]+(d.inc?1:-1)));
  save();renderQuote();quote.dispatchEvent(new Event('quote-items-changed'));
  const focus=d.inc?'inc':'dec';
  ($(`[data-${focus}="${id}"]`,quote)||$('[data-delete]',quote)||$('.more',quote)).focus();
 }
});

// Keep the search and selection available without covering content on scroll.
const header=$('.header'),mobileSearch=$('.mobile-search');
function hideMobileSearch(){
 mobileSearch.setAttribute('aria-expanded','false');
}
function compactBar(){
 const compact=scrollY>(header.classList.contains('compact')?62:145);
 if(compact===header.classList.contains('compact'))return;
 header.classList.toggle('compact',compact);
}
window.addEventListener('scroll',compactBar,{passive:true});
window.addEventListener('pageshow',compactBar);
mobileSearch.onclick=()=>{
 if(mobileSearch.getAttribute('aria-expanded')==='true')hideMobileSearch();
 else{mobileSearch.setAttribute('aria-expanded','true');field.focus({preventScroll:true})}
};
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
 if(!mobileSearch.contains(e.target)&&!search.contains(e.target))hideMobileSearch();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&mobileSearch.getAttribute('aria-expanded')==='true'){mobileSearch.focus({preventScroll:true});hideMobileSearch()}
});
compactBar();

// One production counter. Never load it on GitHub, local copies, errors or private pages.
(()=>{
 const id=101179068;
 if(!['https://intmsk.ru','https://www.intmsk.ru'].includes(location.origin)||
    $('meta[name="int-preview"],link[href$="/errors.css"]'))return;
 const query=new URLSearchParams(location.search);
 const filter=new URLSearchParams(location.hash.startsWith('#f=')?location.hash.slice(3):'');
 const searching=['q','s','model','search','search_term'].some(k=>query.has(k)||filter.has(k));
 const optOut='disableYaCounter'+id;
 let mode='off', tag;
 function purge(){
  // Remove only first-party Metrica keys. Third-party storage belongs to its own origin.
  const owned=name=>/^_+ym(?:_|$)/.test(name)||name.startsWith('_ym'+id+'_');
  for(const area of ['localStorage','sessionStorage']){
   try{for(const k of Object.keys(window[area]))if(owned(k))window[area].removeItem(k)}catch{}
  }
  try{
   for(const cookie of document.cookie.split(';')){
    const name=cookie.trim().split('=')[0];
    if(!owned(name))continue;
    for(const domain of ['','; Domain=intmsk.ru','; Domain='+location.hostname]){
     document.cookie=name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'+domain;
    }
   }
  }catch{}
 }
 function stop(){
  window[optOut]=true;
  if(mode!=='off'){
   if(Array.isArray(window.ym?.a))window.ym.a=window.ym.a.filter(args=>args[0]!==id);
   try{window.ym?.(id,'destruct')}catch{}
  }
  mode='off';
  purge();
 }
 function refresh(){
  const desired=!intCookies.allows('analytics')?'off':intCookies.allows('recording')?'record':'stats';
  if(desired==='off'){stop();return}
  if(searching||mode===desired)return;
  if(mode!=='off')stop();
  window[optOut]=false;
  // Exclude all user input, search suggestions, quote summaries and error text.
  for(const node of $$('#quote,.search,.suggest,[data-contact-map]'))node.classList.add('ym-hide-content');
  for(const input of $$('input,textarea'))input.classList.add('ym-disable-keys');
  if(!window.ym){
   const queue=function(){(queue.a=queue.a||[]).push(arguments)};
   queue.l=Date.now();
   window.ym=queue;
  }
  mode=desired;
  // Only known page paths. Query strings, fragments and referrer paths may contain user data.
  let referrer='';
  try{referrer=new URL(document.referrer).origin+'/'}catch{}
  window.ym(id,'init',{webvisor:mode==='record',clickmap:false,trackLinks:false,trackHash:false,
   accurateTrackBounce:true,ecommerce:false,url:location.origin+location.pathname,referrer});
  if(!tag){
   tag=document.createElement('script');
   tag.async=true;
   tag.referrerPolicy='no-referrer';
   tag.src='https://mc.yandex.ru/metrika/tag.js';
   tag.onerror=()=>{stop();tag.remove();tag=null};
   document.head.append(tag);
  }
  if($('.detail [data-pair]'))goal('product_view');
 }
 function goal(name){
  if(mode!=='off'&&intCookies.allows('analytics'))window.ym?.(id,'reachGoal',name);
 }
 document.addEventListener('int-quote-success',()=>goal('quote_sent'));
 document.addEventListener('int-cookies-change',refresh);
 refresh();
})();

// Enhance existing footer links on phones only. Without JS all links remain visible.
(()=>{
 const media=matchMedia('(max-width:759px)');
 const sections=[...document.querySelectorAll('.foot-nav > div')];
 const toggleSections=()=>{
   sections.forEach((group,i)=>{
     if(!media.matches){
       group.previousElementSibling?.matches('.foot-toggle') && group.previousElementSibling.remove();
       group.removeAttribute('id');
       return;
     }
     const button=document.createElement('button');
     button.className='foot-toggle';
     button.type='button';
     group.id='footer-links-'+i;
     button.setAttribute('aria-controls',group.id);
     button.setAttribute('aria-expanded','false');
     button.textContent=i?'Каталог оборудования':'Компания и сервис';
     button.addEventListener('click',()=>button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded')!=='true')));
     group.before(button);
   });
 };
 toggleSections();
 media.addEventListener('change',toggleSections);
})();
