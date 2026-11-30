"use strict";
const form=document.querySelector('#order-form'),status=document.querySelector('#status'),save=document.querySelector('#save');let editing=null,sequence=0,quoteValid=false,detailId=null;
const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n);
async function api(path,method='GET',data){const response=await fetch('/api'+path,{method,headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});const result=response.status===204?null:await response.json();if(!response.ok)throw Error(result?.error||`Ошибка ${response.status}`);return result}
function confirmRemoval(id){const dialog=document.querySelector('#delete-dialog');document.querySelector('#delete-description').textContent=`Заказ № ${id} и его состав будут удалены.`;dialog.returnValue='cancel';return new Promise(resolve=>{dialog.addEventListener('close',()=>resolve(dialog.returnValue==='delete'),{once:true});dialog.showModal()})}
function message(text,error=false){status.textContent=text;status.classList.toggle('error',error)}
function payload(){return {customer:form.elements.customer.value.trim(),pizza_id:Number(form.elements.pizza_id.value),size_id:Number(form.elements.size_id.value),base_id:Number(form.elements.base_id.value),ingredient_ids:[...form.querySelectorAll('input[name=ingredient]:checked')].map(x=>Number(x.value)),status:form.elements.status.value}}
const statusNames={draft:'Черновик',confirmed:'Подтверждён',cancelled:'Отменён'};
function show(order){
 const host=document.querySelector('#order-detail');host.replaceChildren();
 if(!order||!Number.isInteger(order.id)){host.hidden=true;detailId=null;return}
 detailId=order.id;host.hidden=false;
 const heading=document.createElement('h3');heading.id='detail-title';heading.textContent=`Заказ № ${order.id}`;
 const info=document.createElement('dl');info.className='order-facts';
 const add=(name,value)=>{const term=document.createElement('dt'),description=document.createElement('dd');term.textContent=name;description.textContent=value;info.append(term,description)};
 add('Заказчик',order.customer);add('Статус',statusNames[order.status]);
 add('Пицца',order.pizza.name);add('Размер',`${order.size.diameter} см`);add('Основа',order.base.name);
 add('Создан',new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short'}).format(new Date(order.created_at)));
 const subtitle=document.createElement('h4');subtitle.textContent='Дополнительные ингредиенты';
 const ingredients=document.createElement('ul');ingredients.className='order-items';
 for(const item of order.ingredients){const row=document.createElement('li');row.textContent=`${item.name} — ${money(item.price)}`;ingredients.append(row)}
 if(!order.ingredients.length){const empty=document.createElement('li');empty.textContent='Без дополнительных ингредиентов';ingredients.append(empty)}
 const total=document.createElement('p');total.className='order-detail-total';total.textContent=`Итого: ${money(order.total)}`;
 host.append(heading,info,subtitle,ingredients,total);
}
async function quote(){const current=++sequence;quoteValid=false;save.disabled=true;document.querySelector('#total').textContent='…';try{const result=await api('/quote','POST',payload());if(current!==sequence)return;document.querySelector('#total').textContent=money(result.total);quoteValid=true;save.disabled=false;message('Стоимость обновлена.')}catch(error){if(current!==sequence)return;document.querySelector('#total').textContent='—';message(error.message,true)}}
async function refresh(){const rows=await api('/orders'),host=document.querySelector('#orders');if(detailId!==null&&!rows.some(order=>order.id===detailId))show(null);host.replaceChildren();if(!rows.length){host.textContent='Заказов пока нет.';return}for(const item of rows){const article=document.createElement('article');article.className='order';const title=document.createElement('strong');title.textContent=`Заказ № ${item.id}: ${item.customer}`;const info=document.createElement('p');info.textContent=`${{draft:'Черновик',confirmed:'Подтверждён',cancelled:'Отменён'}[item.status]}, ${money(item.total)}`;article.append(title,info);for(const [action,label]of [['view','Состав'],['edit','Изменить'],['cancel','Отменить'],['delete','Удалить']]){const button=document.createElement('button');button.textContent=label;button.dataset.action=action;button.dataset.id=item.id;button.disabled=item.status==='cancelled'&&['edit','cancel'].includes(action);article.append(button)}host.append(article)}}
function reset(){editing=null;form.reset();form.elements.customer.removeAttribute('aria-invalid');document.querySelector('#form-title').textContent='Новый заказ';save.textContent='Сохранить заказ';quote()}
form.elements.customer.addEventListener('input',()=>form.elements.customer.removeAttribute('aria-invalid'));
form.addEventListener('change',()=>quote());
form.addEventListener('submit',async e=>{e.preventDefault();if(!form.elements.customer.value.trim()){form.elements.customer.setAttribute('aria-invalid','true');form.elements.customer.focus();message('Укажите имя заказчика.',true);return}if(!quoteValid)return;save.disabled=true;try{const result=await api(editing?`/orders/${editing}`:'/orders',editing?'PUT':'POST',payload());show(result);await refresh();reset();message(`Заказ № ${result.id} сохранён.`)}catch(error){message(error.message,true)}finally{save.disabled=!quoteValid}});
document.querySelector('#new-order').addEventListener('click',()=>{reset();show(null)});
document.querySelector('#refresh').addEventListener('click',()=>refresh().then(()=>message('Список обновлён.')).catch(e=>message(e.message,true)));
document.querySelector('#orders').addEventListener('click',async e=>{const button=e.target.closest('button[data-action]');if(!button)return;const id=button.dataset.id,action=button.dataset.action;button.disabled=true;try{
if(action==='delete'){if(!await confirmRemoval(id))return;await api(`/orders/${id}`,'DELETE');if(editing===Number(id))reset();if(detailId===Number(id))show(null);await refresh();message('Заказ удалён.');return}
const order=await api(`/orders/${id}`);show(order);
if(action==='edit'){editing=order.id;for(const key of ['customer','pizza_id','size_id','base_id','status'])form.elements[key].value=order[key];for(const input of form.querySelectorAll('input[name=ingredient]'))input.checked=order.ingredient_ids.includes(Number(input.value));document.querySelector('#form-title').textContent=`Заказ № ${id}`;save.textContent='Сохранить изменения';await quote();form.elements.customer.focus()}
if(action==='cancel'){const result=await api(`/orders/${id}`,'PUT',{...order,status:'cancelled'});show(result);if(editing===Number(id))reset();await refresh();message('Заказ отменён.')}
}catch(error){message(error.message,true)}finally{if(button.isConnected)button.disabled=false}});
async function init(){try{const health=await api('/health');document.querySelector('#health').textContent='Сервис доступен';const [pizzas,sizes,bases,ingredients]=await Promise.all(['pizzas','sizes','bases','ingredients'].map(x=>api('/'+x)));
for(const [key,items]of [['pizza_id',pizzas],['size_id',sizes],['base_id',bases]])for(const item of items){const option=document.createElement('option');option.value=item.id;option.textContent=key==='size_id'?`${item.diameter} см (+${money(item.price)})`:`${item.name} (${money(item.base_price??item.price)})`;form.elements[key].append(option)}
for(const item of ingredients){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.name='ingredient';input.value=item.id;label.append(input,document.createTextNode(`${item.name} +${money(item.price)}`));document.querySelector('#ingredients').append(label)}await quote();await refresh();}catch(error){document.querySelector('#health').textContent='Сервис недоступен';message(error.message,true)}}init();
