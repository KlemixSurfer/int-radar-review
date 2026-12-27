'use strict';
(()=>{
const department=$('#department'),brands=$('#brands'),difference=$('#diff'),extended=$('#extended');
const groups=$('.groups');
const sheets=$$('.sheet').map(node=>{
 const rows=$$('tbody tr',node).map(row=>({
   label:row.cells[0].textContent,
   values:Array.from(row.cells).slice(1).map(cell=>cell.textContent),
   same:row.classList.contains('same'),
   detailed:row.parentElement.classList.contains('extended')
 }));
 return {node,...node.dataset,heads:$$('thead [data-model]',node),rows};
});
let current,limit,all=true;
function element(tag,text,style){
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 if(style)el.className=style;
 return el;
}
const countText=n=>n+' '+(n%10===1&&n%100!==11?'модель':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'модели':'моделей');
function capacity(){
 const w=document.documentElement.clientWidth;
 return w>=1120?6:w>=950?5:w>=720?4:3;
}
function partitions(heads){
 if(heads.length<=limit)return [heads];
 const batches=[];
 for(const head of heads){
   const prev=batches.at(-1);
   if(prev&&prev[0].dataset.family===head.dataset.family)prev.push(head);
   else batches.push([head]);
 }
 // Keep small adjacent sizes together. Avoid an isolated column on the last page.
 const sets=[];
 for(const batch of batches){
   const prev=sets.at(-1);
   if(prev&&(batch.length===1||prev.length===1||prev.length+batch.length<=limit))prev.push(...batch);
   else sets.push(batch);
 }
 return sets.flatMap(set=>{
   const parts=[];
   while(set.length){
     const n=Math.ceil(set.length/limit);
     parts.push(set.splice(0,Math.floor(set.length/n)));
   }
   return parts;
 });
}
function groupName(heads,from){
 const specs=heads.map(h=>model($('[data-add]',h).dataset.add).specs);
 const range=key=>{
   const a=specs[0][key],b=specs.at(-1)[key];
   if(!a||!b)return '';
   return a===b?a:a.replace(/(″| Мп| мм)$/,'')+'–'+b;
 };
 const diag=range('Диагональ');
 if(diag)return [diag,range('Мегапиксели')].filter(Boolean).join(' · ');
 if(current.category==='paper')return range('Ширина')||'Комплекты';
 return 'Модели '+(from+1)+'–'+(from+heads.length);
}
function jumpButton(title,target){
 const btn=element('button',title);
 btn.addEventListener('click',()=>{
   target.focus({preventScroll:true});
   target.scrollIntoView({block:'start'});
 });
 return btn;
}
function tableFor(heads,from,title){
 const table=element('table');
 table.style.setProperty('--models',heads.length);
 table.setAttribute('aria-label',categories[current.category]+' '+current.brand+' '+title);
 const header=table.createTHead().insertRow();
 const first=element('th');
 first.scope='col';
 first.append(element('strong',current.brand),element('span',categories[current.category]));
 header.append(first,...heads);
 const basic=table.createTBody(),details=table.createTBody();
 details.className='extended';
 const heading=element('th','Подробные характеристики');
 heading.scope='rowgroup';
 heading.colSpan=heads.length+1;
 details.insertRow().append(heading);
 for(const {label,values,same,detailed} of current.rows){
   const row=(detailed?details:basic).insertRow();
   const slice=values.slice(from,from+heads.length);
   if(same)row.classList.add('same');
   if(slice.every(v=>v==='—'))row.classList.add('blank');
   const th=element('th',label);
   th.scope='row';
   row.append(th);
   // The equality flag above covers the whole brand. Merge only neighbours here.
   for(let i=0;i<slice.length;){
     let j=i+1;
     while(j<slice.length&&slice[j]===slice[i])j++;
     const cell=element('td',slice[i]);
     if(j-i>1){
       cell.colSpan=j-i;
       cell.style.gridColumn='span '+cell.colSpan;
     }
     row.append(cell);
     i=j;
   }
 }
 return table;
}
function arrange(){
 limit=capacity();
 const chunks=partitions(current.heads);
 groups.replaceChildren();
 groups.hidden=chunks.length===1;
 const parts=chunks.map(()=>element('div',null,'matrix-part'));
 const titles=chunks.map(heads=>groupName(heads,current.heads.indexOf(heads[0])));
 const labels=titles.map((t,i)=>titles.indexOf(t)===titles.lastIndexOf(t)?t:t+' ('+(i-titles.indexOf(t)+1)+')');
 current.node.replaceChildren();
 parts.forEach((part,i)=>{
   const heads=chunks[i],from=current.heads.indexOf(heads[0]);
   if(parts.length>1){
     part.tabIndex=-1;
     const heading=element('div',null,'matrix-heading');
     heading.append(element('h3',labels[i]),element('span','Модели '+(from+1)+'–'+(from+heads.length)+' из '+current.heads.length));
     part.append(heading);
     groups.append(jumpButton(labels[i],part));
   }
   part.append(tableFor(heads,from,parts.length>1?labels[i]:''));
   if(parts.length>1){
     const links=element('div',null,'matrix-links');
     links.append(jumpButton('К выбору группы',groups.firstElementChild));
     if(i+1<parts.length)links.append(jumpButton('Далее · '+labels[i+1],parts[i+1]));
     part.append(links);
   }
   current.node.append(part);
 });
}
function updateOptions(){
 const n=current.heads.length;
 difference.disabled=n<2;
 if(difference.disabled)difference.checked=false;
 extended.checked=difference.checked||all;
 extended.disabled=difference.checked;
 const note=$('#diff-note');
 note.hidden=!difference.checked;
 note.textContent='Сравниваем все модели '+current.brand+' в этой категории'+(groups.hidden?'.':', включая другие группы.')+' Подробные характеристики включены автоматически.';
}
function syncUrl(push=false){
 const params=new URLSearchParams({cat:current.category,brand:current.brand});
 if(difference.checked)params.set('diff','1');
 if(!all)params.set('brief','1');
 // The hash also works when the prototype is opened directly from disk.
 history[push?'pushState':'replaceState'](null,'','#t='+params);
}
function selectSheet(sheet){
 const {category,brand,heads}=sheet;
 current=sheet;
 for(const option of sheets)option.node.hidden=option!==sheet;
 for(const btn of $$('button',department))btn.setAttribute('aria-pressed',String(btn.dataset.cat===category));
 const focused=brands.contains(document.activeElement);
 brands.replaceChildren();
 for(const candidate of sheets.filter(v=>v.category===category)){
   const button=element('button',candidate.brand);
   button.setAttribute('aria-pressed',String(candidate===sheet));
   button.onclick=()=>choose(candidate);
   brands.append(button);
   if(focused&&candidate===sheet)button.focus({preventScroll:true});
 }
 $('#sheet-count').textContent=countText(heads.length);
 $('#return').href='/int-radar-review/catalog/?'+new URLSearchParams({cat:category,brand});
 document.title=categories[category]+' '+brand+' — сводная таблица ИНТ';
 arrange();
 updateOptions();
}
function choose(sheet){
 if(current===sheet)return;
 selectSheet(sheet);
 syncUrl(true);
}
function restoreSheet(){
 const params=new URLSearchParams(location.hash.startsWith('#t=')?location.hash.slice(3):location.search);
 const cat=params.get('cat'),brand=params.get('brand');
 all=params.get('brief')!=='1';
 difference.checked=params.get('diff')==='1';
 selectSheet(sheets.find(v=>v.category===cat&&v.brand===brand)
   ||sheets.find(v=>v.category===cat)||sheets.find(v=>v.brand===brand)||sheets[0]);
}
for(const button of $$('button',department)){
 button.onclick=()=>{
   const choices=sheets.filter(v=>v.category===button.dataset.cat);
   choose(choices.find(v=>v.brand===current.brand)||choices[0]);
 };
}
difference.onchange=()=>{updateOptions();syncUrl()};
extended.onchange=()=>{all=extended.checked;syncUrl()};
window.addEventListener('popstate',restoreSheet);
window.addEventListener('resize',()=>{if(limit!==capacity()){arrange();updateOptions()}});
restoreSheet();

$('#download').onclick=()=>{
 const quoteCell=value=>{
   const safe=/^[=+@-]/.test(value)?"'"+value:value;
   return '"'+safe.replaceAll('"','""')+'"';
 };
 // Export unmerged values in a single rectangular table for the selected brand.
 const data=[['Характеристика',...current.heads.map(h=>h.dataset.model)]];
 for(const row of current.rows){
   if((difference.checked&&row.same)||(!extended.checked&&row.detailed))continue;
   data.push([row.label,...row.values]);
 }
 const csv=data.map(cells=>cells.map(quoteCell).join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');
 link.href=url;
 link.download='ИНТ '+categories[current.category]+' '+current.brand+'.csv';
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
};
})();
