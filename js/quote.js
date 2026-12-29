'use strict';
const requestForm=$('#quote-request');
const contactFields=['company','name','email','comment'].map(k=>$('[name="'+k+'"]',requestForm));
const consent=$('#consent');
const loopback=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const localDemo=true;
$('.preview-note',quote).hidden=!localDemo;
const getContact=()=>Object.fromEntries(contactFields.map(input=>[input.name,input.value.trim()]));
function letter(){
 const {company,name,email,comment}=getContact();
 const items=Object.entries(basket).map(([id,n])=>`${model(id).title} — ${n} шт.`);
 return ['Добрый день!','Просим подготовить коммерческое предложение с ценами, наличием и сроками поставки.',
  [company,name,email].join('\n'),items.join('\n'),comment].filter(Boolean).join('\n\n');
}
function quoteMailUrl(){
 const ids=Object.keys(basket);
 const title='Запрос КП'+(ids.length===1?' — '+model(ids[0]).name:'');
 return 'mailto:sales@intmsk.ru?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(letter());
}
function showFeedback(message='',error=false){
 const status=$('#feedback');
 status.dataset.error=String(error);
 status.textContent=message;
 $('#fallback').hidden=true;
 if(message)status.scrollIntoView({block:'nearest'});
}
function clearError(input){
 input.removeAttribute('aria-invalid');
 input.removeAttribute('aria-describedby');
 document.getElementById(input.id+'-error')?.remove();
}
function fieldError(input,message){
 clearError(input);
 const error=document.createElement('span');
 error.textContent=message;
 error.id=input.id+'-error';
 error.className='field-error';
 input.setAttribute('aria-invalid','true');
 input.setAttribute('aria-describedby',error.id);
 if(input===consent)input.nextElementSibling.append(error);
 else input.after(error);
}
function quoteFieldIssue(field,value){
 if(field==='email'){
  if(/@(example\.(com|org|net)|[^@]+\.(test|invalid|example|localhost))$|^test\d*@test\.(ru|com|net|org)$/i.test(value))
   return 'Укажите рабочий адрес, на который можно отправить КП.';
  return '';
 }
 const links=value.match(/(?:https?:\/\/|www\.)\S+/giu)||[];
 const prose=field==='comment'?value.replace(/(?:https?:\/\/|www\.)\S+/giu,''):value;
 const compact=prose.replace(/[^\p{L}\p{N}]/gu,'');
 if(!/\p{L}/u.test(compact)||/^(?:test\d*|тест\d*|qwerty\d*|asdf|йцукен|фыва|(.)\1{3,})$/iu.test(compact)
   ||(field==='name'&&links.length)||(field==='comment'&&links.length>=3&&(prose.match(/\p{L}/gu)||[]).length<12)){
  return {company:'Укажите название организации или напишите «Частное лицо».',
   name:'Укажите, как к вам обращаться.',comment:'Коротко опишите запрос, например «Цена на 2 шт.».'
  }[field];
 }
 return '';
}
function checkForm(sending){
 const prompts={company:'Укажите компанию.',name:'Укажите имя.',email:'Укажите электронную почту.',comment:'Добавьте комментарий к запросу.',consent:'Для отправки нужно согласие.'};
 const errors=[];
 for(const input of [...contactFields,consent]){
  clearError(input);
  const value=input.value.trim();
  let message='';
  if(input===consent? sending&&!consent.checked:!/[^\s\p{Cf}]/u.test(value))message=prompts[input.name];
  else if(input.type==='email'&&(input.validity.typeMismatch||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)))message='Проверьте адрес, например name@company.ru.';
  else if(input.name==='name'&&!/\p{L}/u.test(value))message='Введите имя буквами.';
  else if(sending&&input!==consent)message=quoteFieldIssue(input.name,value);
  if(!message)continue;
  fieldError(input,message);
  errors.push(input);
 }
 if(errors.length){errors[0].focus();return false}
 return true;
}
function manualCopy(message){
 showFeedback(message);
 const box=$('#fallback');
 box.value=letter();box.hidden=false;box.select();
 box.scrollIntoView({block:'nearest'});
}
$('#copy').onclick=async()=>{
 if(!checkForm(false))return;
 try{await navigator.clipboard.writeText(letter());showFeedback('Текст запроса скопирован.')}
 catch{manualCopy('Скопируйте выделенный текст.')}
};
$('#email').hidden=true;
// Two existing tab-scoped draft fields survive a product visit. Never persist name, email or consent.
const drafts=[];
function draftKey(field){return 'int-draft-'+field.id}
for(const field of drafts){
 if(intCookies.allows('selection'))try{field.value=sessionStorage.getItem(draftKey(field))||''}catch{}
 field.addEventListener('input',()=>{if(intCookies.allows('selection'))try{sessionStorage.setItem(draftKey(field),field.value)}catch{}});
}
quote.addEventListener('input',e=>{
 if(e.target.id)clearError(e.target);
 showFeedback();
});
quote.addEventListener('quote-items-changed',()=>showFeedback());
requestForm.onsubmit=e=>e.preventDefault();
if(location.hash==='#request'){
 openPanel('quote');
 history.replaceState(history.state,'',location.pathname+location.search);
}
