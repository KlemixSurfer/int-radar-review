'use strict';
const lotPanel=$('#stock-request'),lotName=$('#lot-name'),lotTerm=$('#stock-term');
const lots=$$('.sale-group li');
function filterLots(){
 const words=lotTerm.value.trim().split(/\s+/).map(normalize);
 let count=0;
 for(const lot of lots){
   const phrase=normalize($('.lot',lot).textContent);
   lot.hidden=!words.every(w=>phrase.includes(w));
   if(!lot.hidden)count++;
 }
 for(const group of $$('.sale-group')){
   group.hidden=!$('li:not([hidden])',group);
   const a=$('.stock-body a[href="#'+group.id+'"]');
   a.hidden=group.hidden;
   $('b',a).textContent=$$('li:not([hidden])',group).length;
 }
 $('#lot-count').textContent=`Показано ${count} из ${lots.length}`;
 $('#no-lots').hidden=!!count;
}
lotTerm.addEventListener('input',filterLots);
$('#no-lots button').onclick=()=>{lotTerm.value='';filterLots();lotTerm.focus()};
for(const btn of $$('[data-lot]'))btn.onclick=()=>{
 lotName.textContent=btn.dataset.lot;
 $('output',lotPanel).textContent='';
 $('#stock-email').href='mailto:sales@intmsk.ru?subject='+encodeURIComponent('Уценённое оборудование — '+btn.dataset.lot);
 lotPanel.showModal();
};
for(const btn of $$('[data-save]'))btn.onclick=async()=>{
 const output=$('output',lotPanel);
 try{await navigator.clipboard.writeText(btn.dataset.save);output.textContent='Скопировано'}
 catch{output.textContent='Скопируйте вручную '+btn.dataset.save}
};
$('#stock-quote').onclick=()=>{
 const note=$('#note');
 const line='Уценённое оборудование — '+lotName.textContent+'. Прошу уточнить комплектность, наличие и стоимость.';
 if(!note.value.includes(line)){
   const next=[note.value,line].filter(Boolean).join('\n');
   if(next.length>note.maxLength){$('output',lotPanel).textContent='Сократите комментарий в запросе КП.';return}
   note.value=next;note.dispatchEvent(new Event('input',{bubbles:true}));
 }
 lotPanel.close();openPanel('quote');
};
