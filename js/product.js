'use strict';
const thumbs=$$('.thumbs button');
let active=0;
function showImage(i){
 if(!thumbs.length)return;
 active=(i+thumbs.length)%thumbs.length;
 for(const [j,b] of thumbs.entries())b.setAttribute('aria-pressed',String(j===active));
 $('.main-image img').src=$('#zoom img').src=$('img',thumbs[active]).src;
}
thumbs.forEach((b,i)=>b.onclick=()=>showImage(i));
for(const area of [$('.gallery'),$('#zoom')]){
 let start;
 area.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  showImage(active+(e.key==='ArrowRight'?1:-1));
  if(e.target.closest('.thumbs'))thumbs[active].focus();
 });
 area.addEventListener('touchstart',e=>start=e.touches[0],{passive:true});
 area.addEventListener('touchend',e=>{
  if(!start)return;
  const t=e.changedTouches[0],dx=t.clientX-start.clientX;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(t.clientY-start.clientY)*2)showImage(active+(dx>0?-1:1));
 },{passive:true});
}


// All links are in the original HTML. Show another two rows at a time.
function setupAlternatives(list){
 const cards=Array.from(list.children);
 const more=$('[data-more-models]');
 const count=$('[data-models-count]');
 let requested=history.state?.moreModels||0;
 let shown=0,columns=0;
 function render(){
  columns=Number(getComputedStyle(list).getPropertyValue('--columns'));
  shown=Math.min(cards.length,columns*Math.max(2,Math.ceil(requested/columns)));
  cards.forEach((card,i)=>card.hidden=i>=shown);
  count.textContent=`Показано ${shown} из ${cards.length}`;
  more.hidden=shown===cards.length;
 }
 more.addEventListener('click',event=>{
  const first=cards[shown];
  requested=shown+columns*2;
  render();
  history.replaceState({...history.state,moreModels:shown},'');
  if(!event.detail)$('.photo',first).focus({preventScroll:true});
  if(first.getBoundingClientRect().top>innerHeight*.55)first.scrollIntoView({block:'start'});
 });
 render();
 const observer=new ResizeObserver(()=>{
  if(columns!==Number(getComputedStyle(list).getPropertyValue('--columns')))render();
 });
 observer.observe(list);
}
const otherModels=$('#model-list');
if(otherModels)setupAlternatives(otherModels);
