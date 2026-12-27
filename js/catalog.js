'use strict';
const inputs=$('#options'),items=$('#items'),modal=$('#filters'),more=$('#show-more'),sorting=$('#sort');
const cards=new Map($$('article.item',items).map(el=>[el.dataset.id,el]));
const keys=[...new Set(products.flatMap(p=>Object.keys(p.specs)))];
const facets={brand:'Бренд',status:'Поставка',compatible:'Для принтера',...Object.fromEntries(keys.map(k=>[k,k]))};
const original=new URLSearchParams(location.search);
// Preserve search terms from older WordPress links redirected to the catalog.
for(const alias of ['model','s','search','search_term']){
 if(!original.get('q')&&original.get(alias))original.set('q',original.get(alias));
 original.delete(alias);
}
let state=new URLSearchParams(location.hash.startsWith('#f=')?location.hash.slice(3):original);
let rows=12;
const safe=escHTML;
function edition(){
 return state.get('archive') || (state.get('q')?'all':'0');
}
$('.edition').addEventListener('change',e=>{
 state.set('archive',e.target.value);
 // A shipping status is specific to the current assortment.
 state.delete('status');
 rows=12;render();
});
function source(){
 const cat=state.get('cat')||'all',archive=edition(),q=state.get('q')||'';
 return products.filter(p=>
  (archive==='all'||p.archive===(archive==='1'))&&
  (cat==='all'||(Object.hasOwn(groups,cat)?groups[cat][1].includes(p.cat):p.cat===cat))&&
  (!q||matches(p,q)));
}
function values(p,k){
 if(k==='compatible')return p.compat;
 if(k==='Режим')return p.modes||[];
 const v=k==='brand'||k==='status'?p[k]:p.specs[k];
 return v?[v]:[];
}
function filter(list,params=state,except=''){
 const active=Object.keys(facets).filter(k=>k!==except&&params.has(k));
 return list.filter(p=>active.every(k=>values(p,k).some(v=>params.getAll(k).includes(v))));
}
// A draft order is available only in the offline and localhost admin preview.
const orderPreview=(()=>{
 if(location.protocol!=='file:'&&!(location.hostname==='127.0.0.1'&&document.querySelector('meta[name=int-preview]')))return;
 const ids=original.get('previewOrder')?.split(',');
 if(ids?.length===products.length&&new Set(ids).size===products.length&&ids.every(id=>cards.has(id)))
   return new Map(ids.map((id,i)=>[id,i]));
})();
function sortRows(list){
 const key=state.get('sort'),q=state.get('q'),group=state.get('cat');
 const diagonal=p=>parseFloat((p.specs['Диагональ']||'').replace(',','.'))||0;
 let compare;
 if(key==='name') compare=(a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true});
 else if(['large','small'].includes(key)) compare=(a,b)=>{
   const x=diagonal(a),y=diagonal(b);
   return (x&&y)?(key==='large'?-1:1)*(x-y):Number(!!y)-Number(!!x);
 };
 else if(q) compare=byMatch(q);
 else if(['ultrasound','radiology'].includes(group)){
   const order=groups[group][1];
   compare=(a,b)=>order.indexOf(a.cat)-order.indexOf(b.cat);
 }
 // An unfiltered list already has the sequence from the build. Stable sort keeps
 // that sequence on ties. In a local preview the proposed order breaks ties.
 return list.sort((a,b)=>byEdition(a,b) || compare?.(a,b) ||
   (orderPreview ? orderPreview.get(a.id)-orderPreview.get(b.id) : 0));
}
const quick=$('.quick');
let quickKey='',draft=null;
function choices(base,params){
 // Apply the other filters first. Choices inside one filter use OR.
 const entries=[];
 const withoutMode=new URLSearchParams(params);
 withoutMode.delete('Режим');
 for(const [key,label] of Object.entries(facets)){
   const subset=filter(base,params,key);
   const counts=new Map();
   for(const p of subset)for(const v of values(p,key))counts.set(v,(counts.get(v)||0)+1);
   const selected=params.getAll(key);
   // Keep the four monitor controls in place when stereo narrows the list to one brand and format.
   if(params.has('Режим')&&['brand','Диагональ','Формат','Разрешение'].includes(key)){
     for(const p of filter(base,withoutMode,key))for(const v of values(p,key))if(!counts.has(v))counts.set(v,0);
   }
   if(key==='Режим'&&(counts.size||selected.length)){
     for(const mode of ['2D','3D'])if(!counts.has(mode))counts.set(mode,0);
   }
   for(const value of selected)if(!counts.has(value))counts.set(value,0);
   if(!counts.size||(!selected.length&&counts.size===1&&[...counts.values()][0]===subset.length))continue;
   const opts=[...counts.keys()].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}));
   entries.push({key,label,selected,opts,counts});
 }
 const priority={
   diagnostic:['brand','Мегапиксели','Диагональ','Контрастность','Разрешение','Яркость'],
   paper:['compatible','Бумага','Ширина','Длина'],
   film:['compatible','Размеры листа','brand','В упаковке'],
   printer:['Цветность','Формат','Разрешение печати']
 }[Object.hasOwn(categories,params.get('cat'))?params.get('cat'):'']||['brand','Диагональ','Формат','Разрешение','Режим','Мегапиксели','Контрастность','Яркость','compatible','status'];
 const order=k=>priority.includes(k)?priority.indexOf(k):priority.length;
 return entries.sort((a,b)=>order(a.key)-order(b.key));
}
function checkboxes({key,selected,opts,counts}){
 const check=opts.map(v=>`<label><input type="checkbox" name="${safe(key)}" value="${safe(v)}" ${selected.includes(v)?'checked':counts.get(v)?'':'disabled'}><span>${safe(v)}</span><small aria-hidden="true">${counts.get(v)}</small></label>`).join('');
 return check;
}
function changeValue(params,input){
 const {name,value,checked}=input;
 if(checked)params.append(name,value);
 else params.delete(name,value);
}
function fillDrawer(focus=null){
 const opened=new Set($$('details[open]',inputs).map(d=>d.dataset.key));
 const position=inputs.scrollTop;
 const base=source(),n=filter(base,draft).length;
 inputs.innerHTML=choices(base,draft).map((item,i)=>{
   const open=focus?opened.has(item.key):i<3||item.selected.length;
   return `<details data-key="${safe(item.key)}" ${open?'open':''}><summary>${safe(item.label)}${item.selected.length?' ('+item.selected.length+')':''}</summary><div>${checkboxes(item)}</div></details>`;
 }).join('')||'<p>Нет дополнительных параметров.</p>';
 $('#apply').textContent=`Показать ${n} ${units(n)}`;
 if(focus){
  inputs.scrollTop=position;
  $$('input',inputs).find(i=>i.name===focus.name&&i.value===focus.value)?.focus({preventScroll:true});
 }else inputs.scrollTop=0;
}
// Keep the sticky header and the menu actions clear of the scrolling choices.
function popupSpace(button,panel,desired){
 const box=button.getBoundingClientRect();
 const mastBottom=$('.mast').getBoundingClientRect().bottom;
 const above=box.top-mastBottom-16;
 const below=innerHeight-box.bottom-16;
 const minimum=Math.min(desired,158); // Two choices plus the action bar.
 const up=below<desired&&above>below&&above+scrollY>=minimum;
 panel.classList.toggle('above',up);
 const room=up?above:below;
 // In landscape the trigger can be centred in a very short viewport.
 if(room<minimum&&box.top>=mastBottom&&box.bottom<=innerHeight){
   window.scrollBy({top:(up?-1:1)*Math.ceil(minimum-room),behavior:'instant'});
 }
 return Math.max(minimum,room);
}
function alignQuick(){
 const popup=$('.pop:not([hidden])',quick);
 if(!popup)return;
 popup.style.left='0px';
 const list=$('.choices',popup);
 list.style.maxHeight='';
 const {left,right}=popup.getBoundingClientRect();
 popup.style.left=Math.ceil(Math.max(9-left,Math.min(0,document.documentElement.clientWidth-10-right)))+'px';
 const height=popup.offsetHeight;
 const room=popupSpace(popup.previousElementSibling,popup,height);
 if(room<height)list.style.maxHeight=list.offsetHeight-(height-room)+'px';
}
function expandQuick(key){
 quickKey=key;
 for(const button of $$('[data-quick]',quick)){
   const actual=button.dataset.quick===key;
   button.setAttribute('aria-expanded',String(actual));
   button.nextElementSibling.hidden=!actual;
 }
 alignQuick();
}
function options(list){
 const entries=choices(list,state);
 const mode=entries.find(e=>e.key==='Режим');
 const visible=entries.filter(e=>e!==mode).slice(0,4);
 if(quickKey&&!visible.some(e=>e.key===quickKey)){
   const current=entries.find(e=>e.key===quickKey);
   if(!current)quickKey='';
   else if(current!==mode)visible.splice(3,1,current);
 }
 if(mode)visible.push(mode);
 quick.innerHTML=visible.map((e,i)=>`<div class="facet">
  <button data-quick="${safe(e.key)}" aria-expanded="false" aria-controls="pop-${i}" class="${e.selected.length?'chosen':''}">${safe(e.label)}${e.selected.length?'<b>'+e.selected.length+'</b>':''}</button>
  <div class="pop" id="pop-${i}" role="group" aria-label="${safe(e.label)}" hidden>
   <div class="choices">${checkboxes(e)}</div>
   <div class="pop-actions"><button data-clear="${safe(e.key)}" ${e.selected.length?'':'disabled'}>Сбросить</button><button data-done>Готово</button></div>
  </div></div>`).join('');
 expandQuick(quickKey);
}
quick.onclick=e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.dataset.quick)expandQuick(b.dataset.quick===quickKey?'':b.dataset.quick);
 if('done'in b.dataset){
  const opener=$('[aria-expanded=true]',quick);
  expandQuick('');opener.focus({preventScroll:true});
 }
 if(b.dataset.clear){
  state.delete(b.dataset.clear);rows=12;render();
  ($('[aria-expanded=true]',quick)||$('#open-filters')).focus({preventScroll:true});
 }
};
quick.onchange=e=>{
 const input=e.target;
 const y=input.closest('.choices').scrollTop;
 changeValue(state,input);
 rows=12;render();
 const same=$$('input',quick).find(el=>el.name===input.name&&el.value===input.value);
 if(same){same.closest('.choices').scrollTop=y;same.focus({preventScroll:true})}
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&quickKey){
   const opener=$('[aria-expanded=true]',quick);
   expandQuick('');opener?.focus({preventScroll:true});
 }
});
for(const type of ['pointerdown','focusin'])document.addEventListener(type,e=>{
 if(quickKey&&!quick.contains(e.target))expandQuick('');
});
window.addEventListener('resize',alignQuick);

// The sort list keeps focus on the active option. Table links also support normal Tab navigation.
function catalogMenu(button){
 const panel=document.getElementById(button.getAttribute('aria-controls'));
 const listbox=panel.getAttribute('role')==='listbox';
 const controls=()=>$$('a,[role=option]:not([hidden])',panel);
 function place(){
   if(panel.hidden)return;
   const room=popupSpace(button,panel,Math.min(panel.scrollHeight,260));
   panel.style.maxHeight=Math.min(430,room)+'px';
 }
 function close(restore=false){
   panel.hidden=true;
   button.setAttribute('aria-expanded','false');
   if(restore)button.focus({preventScroll:true});
 }
 function open(last=false){
   button.setAttribute('aria-expanded','true');
   panel.hidden=false;
   panel.scrollTop=0;
   place();
   const options=controls();
   const initial=last?options.at(-1):$('[aria-selected=true]',panel)||options[0];
   initial.focus({preventScroll:true});
   if(last)panel.scrollTop=panel.scrollHeight;
   else if(listbox)panel.scrollTop=Math.max(0,initial.offsetTop+initial.offsetHeight+6-panel.clientHeight);
 }
 button.onclick=()=>panel.hidden?open():close();
 button.onkeydown=e=>{
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault();
     open(e.key==='ArrowUp');
   }
 };
 panel.onkeydown=e=>{
   if(e.key==='Escape'){e.preventDefault();close(true);return}
   if(e.key==='Tab'&&listbox){close(true);return}
   if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
   e.preventDefault();
   const list=controls();
   const next=list.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);
   const index=e.key==='Home'?0:e.key==='End'?list.length-1:(next+list.length)%list.length;
   list[index].focus();
 };
 for(const type of ['pointerdown','focusin'])document.addEventListener(type,e=>{
   if(!panel.hidden&&!button.contains(e.target)&&!panel.contains(e.target))close();
 });
 window.addEventListener('resize',place);
 return close;
}
catalogMenu($('#table-toggle'));
const closeSort=catalogMenu(sorting);
const sortOptions=$$('[data-sort]');
for(const option of sortOptions)option.onclick=()=>{
 const order=option.dataset.sort;
 if(order)state.set('sort',order);
 else state.delete('sort');
 closeSort(true);
 render();
};
function sortLabel(hasSize){
 for(const option of sortOptions)option.hidden=!hasSize&&['small','large'].includes(option.dataset.sort);
 const selected=sortOptions.find(o=>!o.hidden&&o.dataset.sort===state.get('sort'))||sortOptions[0];
 for(const option of sortOptions)option.setAttribute('aria-selected',String(option===selected));
 $('span',sorting).textContent=selected.textContent;
 const short=selected.dataset.short||selected.textContent;
 sorting.setAttribute('aria-label','Сортировка, '+selected.textContent+(selected.dataset.short?' ('+short+')':''));
 $('span',sorting).dataset.short=short;
}
const units=n=>n%10===1&&n%100!==11?'модель':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'модели':'моделей';
function urlState(){
 if(rows===12)state.delete('rows');
 const params=new URLSearchParams(state);
 history.replaceState(null,'',location.pathname+location.search+'#f='+params.toString());
}
const tables=Object.keys(categories).map(cat=>({
 cat,brands:[...new Set(products.filter(p=>!p.archive&&p.cat===cat).map(p=>p.brand))]
})).filter(t=>t.brands.length);
function tableLinks(cat){
 const ids=Object.hasOwn(groups,cat)?groups[cat][1]:Object.hasOwn(categories,cat)?[cat]:null;
 const sections=ids?tables.filter(t=>ids.includes(t.cat)):tables;
 const link=$('.summary'),brands=state.getAll('brand');
 const url=(cat,brand)=>'/int-radar-review/catalog/summary/?'+new URLSearchParams({cat,brand});
 // A brand such as KTC can have several tables. Only shortcut an unambiguous match.
 const matches=brands.length===1?sections.filter(t=>t.brands.includes(brands[0])):[];
 const direct=matches.length===1?matches[0]:sections.length===1?sections[0]:null;
 const brand=matches.length===1?brands[0]:direct?.brands.length===1?direct.brands[0]:'';
 link.href=brand?url(direct.cat,brand):direct?'/int-radar-review/catalog/summary/?cat='+direct.cat:'/int-radar-review/catalog/summary/';
 $('span',link).textContent=brand?'Таблица '+brand:'Сводные таблицы';
 $('.table-groups').innerHTML=sections.map(t=>`<div>
  <strong>${safe(categories[t.cat])}</strong>
  ${t.brands.map(b=>`<a href="${url(t.cat,b)}" data-brand="${safe(b)}" aria-label="Таблица ${safe(b)}, ${safe(categories[t.cat])}">Таблица ${safe(b)}</a>`).join('')}
 </div>`).join('');
}
// Collapse the directory only after JS has initialized, so all links work offline.
const directory=$('.categories');
const categoryButton=document.createElement('button');
categoryButton.id='category-toggle';
categoryButton.type='button';
directory.id='catalog-directory';
categoryButton.setAttribute('aria-controls',directory.id);
function toggleDirectory(open){
 categoryButton.setAttribute('aria-expanded',String(open));
}
toggleDirectory(false);
$('.tables-menu').before(categoryButton);
categoryButton.addEventListener('click',()=>toggleDirectory(categoryButton.getAttribute('aria-expanded')!=='true'));
directory.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&categoryButton.offsetWidth){toggleDirectory(false);categoryButton.focus()}
});
function render(update=true){
 const base=source(),result=sortRows(filter(base)),n=result.length;
 const cat=state.get('cat')||'all';
 for(const input of $$('.edition input'))input.checked=input.value===edition();
 tableLinks(cat);
 field.value=state.get('q')||'';

 sortLabel(result.some(p=>p.specs['Диагональ']));
 const active=Array.from(state).filter(([k,v])=>v&&(Object.hasOwn(facets,k)||k==='q'));
 for(const a of $$('[data-cat]')) {
   if(a.dataset.cat===cat)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
 }
 for(const g of $$('.cat-groups>div'))g.classList.toggle('current-group',!!$('[aria-current]',g));
 categoryButton.textContent=cat==='all'?'Категории':$('a[aria-current]',directory)?.textContent||'Категории';
 const table=state.get('view')==='table';
 items.classList.toggle('list',table);
 for(const b of $$('[data-view]'))b.setAttribute('aria-pressed',String((b.dataset.view==='table')===table));
 $('#result').textContent=`${n} ${units(n)}`;
 $('#empty').hidden=!!n;
 const hint=searchHint(field.value);
 $('#empty a')?.remove();
 if(!n&&hint){
   $('#empty').insertAdjacentHTML('beforeend',`<a class="more" href="${safe(hint.href)}">Показать ${safe(hint.label)}</a>`);

 }
 $('#filter-n').textContent=active.length||'';
 $('.tags').innerHTML=active.map(([k,v],i)=>`<button data-untag="${i}" aria-label="Убрать ${safe(v)}">${safe(v)} ${closeSvg}</button>`).join('')+(active.length?'<button data-reset>Сбросить всё</button>':'');
 for(const btn of $$('[data-untag]'))btn.onclick=e=>{
   const index=Number(btn.dataset.untag);
   const [key,v]=active[index];state.delete(key,v);rows=12;render();
   if(!e.detail){
     const tags=$$('[data-untag]');
     (tags[index]||tags.at(-1)||$('#open-filters')).focus();
   }
 };
 const visible=new Set(result.slice(0,rows).map(p=>p.id));
 for(const [id,node] of cards)node.hidden=!visible.has(id);
 for(const p of result.slice(0,rows))items.append(cards.get(p.id));
 more.hidden=rows>=n;
 if(!more.hidden)more.textContent=`Показать ещё ${Math.min(12,n-rows)} из ${n-rows}`;
 options(base);
 $('#apply').textContent=`Показать ${n} ${units(n)}`;
 if(update)urlState();
}
$('.categories').addEventListener('click',e=>{
 const a=e.target.closest('a[data-cat]');
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();
 const listMode=state.get('view');
 const view=state.get('archive');
 state=new URLSearchParams({cat:a.dataset.cat});
 if(view)state.set('archive',view);
 if(listMode)state.set('view',listMode);
 if(categoryButton.offsetWidth){
   toggleDirectory(false);
   categoryButton.focus({preventScroll:true});
   if(categoryButton.getBoundingClientRect().top<$('.mast').getBoundingClientRect().bottom)categoryButton.scrollIntoView({block:'start'});
 }
 rows=12;render();
});
$('#open-filters').onclick=()=>{draft=new URLSearchParams(state);fillDrawer();openPanel('filters')};
inputs.onchange=e=>{changeValue(draft,e.target);fillDrawer(e.target)};
$('#apply').addEventListener('click',()=>{state=draft;rows=12;render()});
modal.addEventListener('close',()=>{draft=null});
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 if('reset'in btn.dataset){
   if(modal.open){for(const k of Object.keys(facets))draft.delete(k);fillDrawer();return}
   const cat=state.get('cat');
   state=new URLSearchParams(cat&&source().length?{cat}:{});
   rows=12;render();
   if(!e.detail)$('#open-filters').focus();
 }
 if(btn.dataset.view){state.set('view',btn.dataset.view);render()}
});
more.onclick=e=>{
 const previous=$$('.item:not([hidden])',items).length;
 rows+=12;state.set('rows',String(rows));render();
 if(!e.detail)$$('.item:not([hidden]) .photo',items)[previous]?.focus();
};
rows=Math.min(products.length,Math.max(12,Number(state.get('rows'))||12));
render(false);

