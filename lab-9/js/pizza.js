"use strict";
// Все цены — целые рубли. Базовая цена включает соус и сыр.
const catalog = {
  sizes: [{id:1,name:"25 см",price:350},{id:2,name:"30 см",price:450},{id:3,name:"35 см",price:550}],
  bases: [{id:1,name:"Традиционная",price:0},{id:2,name:"Тонкая",price:0},{id:3,name:"Сырный борт",price:100}],
  ingredients: [{id:1,name:"Пепперони",price:90,color:"#a73e2b"},{id:2,name:"Шампиньоны",price:60,color:"#a99b86"},{id:3,name:"Томаты",price:50,color:"#d95b35"},{id:4,name:"Моцарелла",price:80,color:"#fff5d3"},{id:5,name:"Оливки",price:50,color:"#354634"},{id:6,name:"Базилик",price:30,color:"#438141"}]
};
const state = {sizeId:2,baseId:1,ingredientIds:new Set()};
const money = n => new Intl.NumberFormat("ru-RU",{style:"currency",currency:"RUB",maximumFractionDigits:0}).format(n);
function createOptions(key, type) {
  const host=document.querySelector(`#${key}`);
  for(const item of catalog[key]) {
    const label=document.createElement("label"); label.className="choice";
    const input=document.createElement("input"); input.type=type; input.name=key; input.value=item.id;
    input.checked=key==="sizes" ? item.id===state.sizeId : key==="bases" && item.id===state.baseId;
    const span=document.createElement("span"); span.textContent=item.name;
    const price=document.createElement("small"); price.textContent=key==="sizes" ? money(item.price) : item.price ? `+ ${money(item.price)}` : "Без доплаты";
    span.append(price); label.append(input,span); host.append(label);
  }
}
function render(message="") {
  const size=catalog.sizes.find(x=>x.id===state.sizeId), base=catalog.bases.find(x=>x.id===state.baseId);
  const selected=catalog.ingredients.filter(x=>state.ingredientIds.has(x.id));
  document.querySelector("#description").textContent=`${size.name}, ${base.name.toLowerCase()} основа`;
  document.querySelector("#total").textContent=money(size.price+base.price+selected.reduce((sum,x)=>sum+x.price,0));
  const list=document.querySelector("#composition"), preview=document.querySelector("#toppings");
  list.replaceChildren(); preview.replaceChildren();
  for(const item of selected) {
    const li=document.createElement("li"), title=document.createElement("span"), remove=document.createElement("button");
    title.textContent=`${item.name} — ${money(item.price)}`; remove.type="button";remove.textContent="×";
    remove.setAttribute("aria-label",`Убрать ${item.name}`);remove.dataset.remove=item.id;
    li.append(title,remove);list.append(li);
    for(let i=0;i<3;i++) {const dot=document.createElement("i");dot.className="topping";const angle=(item.id*57+i*119)*Math.PI/180;dot.style.setProperty("--x",`${42+30*Math.cos(angle)}%`);dot.style.setProperty("--y",`${40+30*Math.sin(angle)}%`);dot.style.setProperty("--color",item.color);preview.append(dot);}
  }
  document.querySelector("#empty").hidden=selected.length>0;
  document.querySelector("#pizza-preview").classList.toggle("large",size.id===3);
  document.querySelector("#pizza-preview").classList.toggle("thin",base.id===2);
  document.querySelector("#status").textContent=message;
}
createOptions("sizes","radio");createOptions("bases","radio");createOptions("ingredients","checkbox");
document.querySelector("#pizza-form").addEventListener("submit",e=>e.preventDefault());
document.querySelector("#pizza-form").addEventListener("change",e=>{
  const input=e.target, id=Number(input.value);
  if(!catalog[input.name]?.some(x=>x.id===id)) return render("Выберите значение из списка.");
  if(input.name==="sizes") state.sizeId=id;
  else if(input.name==="bases") state.baseId=id;
  else if(input.checked) state.ingredientIds.add(id); else state.ingredientIds.delete(id);
  render("Состав и стоимость обновлены.");
});
document.querySelector("#composition").addEventListener("click",e=>{
  const button=e.target.closest("button[data-remove]"); if(!button) return;
  const id=Number(button.dataset.remove);state.ingredientIds.delete(id);
  const input=document.querySelector(`input[name="ingredients"][value="${id}"]`);input.checked=false;input.focus();render("Ингредиент убран.");
});
document.querySelector("#pizza-form").addEventListener("reset",()=>{
  state.sizeId=2;state.baseId=1;state.ingredientIds.clear();render("Выбор сброшен.");
});
render();
