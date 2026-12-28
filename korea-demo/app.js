'use strict';
const $=s=>document.querySelector(s);
const glyphs={
  heart:'<path d="M20.8 5.9a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2"/>',
  power:'<path d="M3 18a10 10 0 1 1 18 0H3ZM12 14l5-5M6 13h1m1-5 .7.7M12 6v1"/><circle cx="12" cy="14" r="1"/>',
  phone:'<path d="M7.5 3H4a2 2 0 0 0-2 2c1 9 8 16 17 17a2 2 0 0 0 2-2v-3.5l-5-2-2.2 2.2a17 17 0 0 1-6.5-6.5L9.5 8Z"/>',
  filter:'<path d="M3 7h3m4 0h11M3 17h11m4 0h3"/><circle cx="8" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
  sort:'<path d="M7 4v16m-4-4 4 4 4-4m6 4V4m-4 4 4-4 4 4"/>',
  down:'<path d="m6 9 6 6 6-6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
  right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
  up:'<path d="M5 19 19 5M6 5h13v13"/>',
  km:'<path d="M8 3 3 21M16 3l5 18M12 4v2m0 4v3m0 4v4"/>',
  fuel:'<path d="M3 21h12M5 21V5q0-2 2-2h5q2 0 2 2v16M5 10h9m0 3h2q2 0 2 2v2a2 2 0 0 0 4 0V9l-4-4m2 2-1 1 3 3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  share:'<path d="M12 15V2m-5 5 5-5 5 5M7 11H4v10h16V11h-3"/>',
  camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+glyphs[k]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:4});
const rub=n=>fmt(n)+' ₽', won=n=>fmt(n)+' ₩', date=s=>s.split('-').reverse().join('.');
const title=c=>c.make+' '+c.name;
const yr=c=>c.registration.slice(0,4);
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const forms=$('#extended'), fields=forms.elements, detail=$('#detail'), panel=$('#filters');
let cars=[], state={}, favoritesOnly=false, feed=null, current=null, photo=0, noticeTimer;
let saved=new Set();
try {saved=new Set(JSON.parse(localStorage.getItem('nika.favorites')||'[]'));}catch{}
function notice(s) {
  $('#notice').textContent=s; $('#notice').hidden=false;
  clearTimeout(noticeTimer); noticeTimer=setTimeout(()=>$('#notice').hidden=true,2600);
}
function options(select,values,first) {
  select.replaceChildren(new Option(first,''));
  for (const v of [...new Set(values)].sort()) select.add(new Option(v,v));
}
function models() {
  options(fields.model,cars.filter(c=>!fields.make.value||c.make===fields.make.value).map(c=>c.name),'Любая');
}
function matchesText(c,text) {
  const aliases={BMW:'бмв',Audi:'ауди','Mercedes-Benz':'мерседес',Jaguar:'ягуар',Porsche:'порше',MINI:'мини','Land Rover':'ленд ровер',Kia:'киа кия', Hyundai:'хендай хёндай хенде хендэ', K5:'к5',K3:'к3',Avante:'аванте элантра elantra',Kona:'кона',Sportage:'спортадж спортейдж',Seltos:'селтос',Ray:'рей рэй',Sonata:'соната',Casper:'каспер',Morning:'морнинг пиканто picanto',Tucson:'туссан туксон',Chevrolet:'шевроле',Daewoo:'дэу',Sorento:'соренто',Spark:'спарк','Renault Samsung':'рено самсунг',Soul:'соул',Pride:'прайд'};
  const index=[title(c),c.edition,c.id,aliases[c.make],aliases[c.name]].join(' ').toLowerCase();
  return text.toLowerCase().split(/\s+/).every(t=>index.includes(t));
}
const picker=$('#makes');
function showChoices(){
  const q=$('#q').value.trim();
  const available=cars.filter(c=>!favoritesOnly||saved.has(c.id));
  const rows=available.filter(c=>matchesText(c,q));
  const option=(make,model,label,count,group=false)=>
    '<button type="button" class="choice'+(group?' group':'')+'" data-brand="'+esc(make)+'" data-model="'+esc(model)+
    '" aria-pressed="'+((state.make||'')===make&&(state.model||'')===model)+'"><span>'+esc(label)+'</span><b>'+count+'</b></button>';
  let html=option('','','Все марки и модели',available.length,true);
  if(!feed)html+='<p>Загружаем автомобили…</p>';
  else if(!rows.length)html+='<p>Подходящих машин нет. Попробуйте другую марку или модель.</p>';
  else if(/^\d{4,}$/.test(q)) {
    for(const c of rows)html+='<button type="button" class="choice" data-car="'+c.id+'"><span>'+title(c)+' · '+yr(c)+'</span><b>№ '+c.id+'</b></button>';
  } else {
    for(const make of [...new Set(rows.map(c=>c.make))].sort()){
      const branded=available.filter(c=>c.make===make);
      html+=option(make,'',make,branded.length,true);
      for(const name of [...new Set(rows.filter(c=>c.make===make).map(c=>c.name))].sort()){
        html+=option(make,name,name,branded.filter(c=>c.name===name).length);
      }
    }
  }
  $('#choices').innerHTML=html;picker.scrollTop=0;
}
function years(){
  const select=$('#year'),counts=new Map();
  for(const c of cars)counts.set(yr(c),(counts.get(yr(c))||0)+1);
  select.replaceChildren(new Option('Любой год',''));
  const currentYear=Math.max(new Date().getFullYear(),Number(feed.date.slice(0,4)));
  for(let n=currentYear;n>=1980;n--){
    const year=String(n);
    select.add(new Option(year+' ('+(counts.get(year)||0)+')',year));
  }
  fields.year.innerHTML=select.innerHTML;
}
function query(c,f) {
  return (!favoritesOnly||saved.has(c.id)) &&
    (!f.make||c.make===f.make)&&(!f.model||c.name===f.model)&&(!f.year||yr(c)===f.year)&&
    (!f.body||c.body===f.body)&&(!f.power||(c.hp!=null&&(f.power==='low'?c.hp<=160:c.hp>160)))&&
    (!f.mileage||c.km<=+f.mileage)&&(!f.min||c.rub>=+f.min)&&(!f.max||c.rub<=+f.max);
}
function heart(c) {
  return '<button class="round favorite" data-save="'+c.id+'" aria-pressed="'+saved.has(c.id)+'" aria-label="'+
    (saved.has(c.id)?'Удалить из избранного':'В избранное')+' '+title(c)+'">'+icon('heart')+'</button>';
}
const image=(c,n,lazy)=>'<img src="'+c.photos[n]+'" alt="'+title(c)+' — фото '+(n+1)+'" referrerpolicy="no-referrer" '+(lazy?'loading="lazy"':'')+'>';
const missing='<span class="missing">'+icon('camera')+'Снимок недоступен</span>';
function card(c,i) {
  return '<article><a class="car" data-open="'+c.id+'" href="?car='+c.id+'"><div class="picture">'+image(c,0,i>=6)+
    '<span class="counter">'+icon('camera')+c.photos.length+'</span></div><div class="body">'+
    '<div class="name"><h3>'+title(c)+'</h3><span>'+yr(c)+'</span></div><p class="edition">'+c.edition+' · Бензин'+(c.gearbox?' · '+c.gearbox:'')+'</p>'+
    '<div class="stats"><span>'+icon('km')+fmt(c.km)+' км</span>'+(c.hp?'<span>'+icon('power')+c.hp+' л.с.</span>':'')+
    (c.cc?'<span>'+icon('fuel')+fmt(c.cc)+' см³</span>':'<span>'+c.body+'</span>')+'</div>'+
    '<div class="cost"><small>Цена в Корее'+(feed.fx.stale?' · курс на '+date(feed.fx.date):'')+'</small><div><strong>'+rub(c.rub)+'</strong><span>'+won(c.krw)+'</span></div></div>'+
    '<div class="delivery"><span>До Москвы</span><b>'+(c.total?'≈ '+rub(c.total):'По запросу')+'</b>'+icon('right')+'</div></div></a>'+heart(c)+'</article>';
}
function render() {
  $('#saved-count').textContent=saved.size;
  $('#all').setAttribute('aria-pressed',!favoritesOnly);
  $('#saved').setAttribute('aria-pressed',favoritesOnly);
  if (!feed) return;
  const list=cars.filter(c=>query(c,state));
  const order={cheap:(a,b)=>a.rub-b.rub,expensive:(a,b)=>b.rub-a.rub,recent:(a,b)=>b.registration.localeCompare(a.registration),km:(a,b)=>a.km-b.km,hp:(a,b)=>(b.hp||0)-(a.hp||0)};
  const sort=order[$('#sort').value];
  if(sort)list.sort(sort);
  $('#heading').innerHTML=(favoritesOnly?'Избранное':'Каталог')+' <span id="amount">'+list.length+'</span>';
  $('#fresh').textContent=(feed.saved?'Сохранённая подборка от ':'Подборка от ')+date(feed.date)+' · Наличие уточняется';
  const tags={make:state.make,model:state.model,body:state.body,year:state.year?'Регистрация '+state.year:'',power:state.power==='low'?'До 160 л.с. включительно':state.power?'Свыше 160 л.с.':'',
    mileage:state.mileage?'До '+fmt(+state.mileage)+' км':'',min:state.min?'От '+rub(+state.min):'',max:state.max?'До '+rub(+state.max):''};
  const active=Object.keys(tags).filter(k=>tags[k]);
  $('#filter-count').hidden=!active.length; $('#filter-count').textContent=active.length;
  $('#chips').innerHTML=active.map(k=>'<button data-clear="'+k+'">'+esc(tags[k])+icon('close')+'</button>').join('')+
    (active.length?'<button class="reset">Сбросить всё</button>':'');
  $('#cars').ariaBusy='false';
  const noSaved=favoritesOnly&&!saved.size;
  $('#cars').innerHTML=list.map(card).join('')||'<section class="empty"><h3>'+
    (noSaved?'Здесь будут избранные автомобили':!cars.length?'Свежих предложений пока нет':'Автомобили не найдены')+'</h3><p>'+
    (noSaved?'Нажмите на сердце рядом с фото, чтобы сохранить машину в этом браузере.':favoritesOnly?'Сохранённые авто могут выйти из подборки. Попробуйте изменить фильтры.':state.year&&!cars.some(c=>yr(c)===state.year)?'За '+state.year+' год в этой подборке нет автомобилей. Выберите другой год.':cars.length?'Попробуйте изменить условия поиска.':'Попробуйте открыть каталог позже.')+'</p>'+
    (cars.length?'<button class="primary reset" data-home="yes">Вернуться в каталог</button>':'')+'</section>';
}
function apply(next) {
  state=next;
  $('#picked').textContent=[state.make,state.model].filter(Boolean).join(' ')||'Марка и модель';
  $('#year').value=next.year||''; $('#power').value=next.power||''; render();
}
function reset() {$('#q').value='';apply({});}
function toggle(id) {
  if(saved.has(id))saved.delete(id);else saved.add(id);
  try {localStorage.setItem('nika.favorites',JSON.stringify([...saved]));}
  catch {notice('Избранное доступно до закрытия страницы');}
  render();
  if (detail.open) detail.querySelector('.favorite').outerHTML=heart(current);
}
function show(dialog,html) {
  if(html)dialog.innerHTML=html;
  dialog.showModal();dialog.scrollTop=0;
}
function closeButton() {return '<button class="round close" aria-label="Закрыть">'+icon('close')+'</button>';}
const row=(a,b)=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>';
const link=(url,caption)=>'<a class="out" target="_blank" rel="noopener noreferrer" href="'+url+'">'+caption+icon('up')+'</a>';
function slide(n) {
  photo=(n+current.photos.length)%current.photos.length;
  $('#frame').innerHTML=image(current,photo,false);
  $('#slide-count').textContent=(photo+1)+' / '+current.photos.length;
}
function showCar(id,push=false) {
  const c=cars.find(item=>item.id===id);
  if(!c) {
    if(/^\d{6,12}$/.test(id)) show(detail,'<div class="modal-head"><h2>Авто вышло из подборки</h2>'+closeButton()+'</div><div class="copy">'+link('https://www.encar.com/dc/dc_cardetailview.do?carid='+id,'Открыть оригинал')+'</div>');
    return;
  }
  current=c;
  if(push) history.pushState({opened:true},'','?car='+id);
  const fx=feed.fx;
  const breakdown=c.duty==null?'':'<dl>'+row('Машина в Корее',rub(c.rub))+row('Расходы в Корее',rub(c.korea))+
    row('Пошлина · '+fmt(c.tariff)+' €/см³',rub(c.duty))+row('Утильсбор',c.recycle?rub(c.recycle):'Уточняется')+
    row('Расходы в России',rub(c.russia))+'</dl>';
  const explanation=c.reason==='age'?'Для этого года нужна другая ставка пошлины. Уточним стоимость по дате производства.':
    c.reason==='spec'?'Для расчёта уточним мощность и объём двигателя по документам.':
    c.recycle?'Оценка для личного ввоза при праве на льготный утильсбор. Итог округлён вверх до 10 000 ₽.':
    'Свыше 160 л.с. размер утильсбора уточняется индивидуально.';
  show(detail,'<div class="gallery"><div id="frame"></div><div class="tools">'+heart(c)+'<button class="round" id="share" aria-label="Поделиться">'+icon('share')+'</button>'+closeButton()+'</div>'+
    (c.photos.length>1?'<button class="round prev" aria-label="Предыдущее фото">'+icon('left')+'</button><button class="round next" aria-label="Следующее фото">'+icon('right')+'</button>':'')+
    '<span id="slide-count"></span></div><div class="details"><h2>'+title(c)+' '+c.edition+'</h2><p class="note">№ '+id+' · '+date(feed.date)+(c.region?' · '+c.region:'')+'</p>'+
    '<div class="cost"><small>Цена в Корее</small><div><strong>'+rub(c.rub)+'</strong><span>'+won(c.krw)+'</span></div></div>'+
    '<p class="note">'+(fx.saved?'Сохранённый курс':'Курс NIKA MOTORS')+' на '+date(fx.date)+' · 1 000 ₩ = '+rub(fx.krw+4)+'</p>'+
    '<details open><summary>До Москвы <b>'+(c.total?'≈ '+rub(c.total):'по запросу')+'</b>'+icon('down')+'</summary>'+
    (fx.stale?'<p>Курс устарел. Уточните стоимость перед заказом.</p>':breakdown)+
    '<p class="note">'+explanation+' Перед покупкой проверим дату выпуска и возможность вывоза.</p></details>'+
    '<h3>Характеристики</h3><dl>'+row('Первая регистрация',date(c.registration))+(c.modelYear?row('Модельный год',c.modelYear):'')+
    row('Пробег',fmt(c.km)+' км')+row('Кузов',c.body)+row('Топливо','Бензин')+(c.cc?row('Объём двигателя',fmt(c.cc)+' см³'):'')+row('Мощность',c.hp?c.hp+' л.с.':'Уточняется')+
    (c.gearbox?row('Коробка передач',c.gearbox):'')+(c.edition.includes('2WD')?row('Привод','2WD'):c.edition.includes('4WD')?row('Привод','4WD'):'')+'</dl>'+
    (c.source?'<p class="note">Объём и мощность указаны по спецификации модификации. Для этой машины сверим их по документам.</p>'+link(c.source,'Данные производителя'):'')+
    '<div class="actions">'+link(c.original,'Оригинал')+'<a class="primary" href="tel:+79284042020">'+icon('phone')+'Позвонить</a></div></div>');
  slide(0);
}
function showTab(fav) {
  favoritesOnly=fav;reset();
  $('#inventory').scrollIntoView({block:'start'});
}
function readForm(){return Object.fromEntries(new FormData(forms));}
function preview(){
  const f=readForm();
  fields.max.setCustomValidity(f.max&&f.min&&+f.max<+f.min?'Цена до должна быть не меньше начальной цены':'');
  $('#apply').textContent='Показать · '+cars.filter(c=>query(c,f)).length;
}
$('#quick').onsubmit=e=>e.preventDefault();
$('#pick').onclick=()=>{$('#q').value='';showChoices();show(picker);};
$('#choices').onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  picker.close();
  if(button.dataset.car)showCar(button.dataset.car,true);
  else apply({...state,make:button.dataset.brand,model:button.dataset.model});
};
$('#q').oninput=showChoices;
$('#sort').onchange=render;
$('#year').onchange=()=>apply({...state,year:$('#year').value});
$('#power').onchange=()=>apply({...state,power:$('#power').value});
$('#saved').onclick=()=>showTab(!favoritesOnly); $('#all').onclick=()=>showTab(false);
$('#extra').onclick=()=>{
  forms.reset();fields.make.value=state.make||'';models();
  for(const [k,v] of Object.entries(state))fields[k].value=v;
  preview();show(panel);
};
fields.make.onchange=()=>{models();preview();};
forms.oninput=preview;
forms.onsubmit=e=>{e.preventDefault();apply(readForm());panel.close();};
$('#clear-filters').onclick=()=>{reset();panel.close();};
document.addEventListener('click',async e=>{
  const b=e.target.closest('button,a,dialog');
  if(!b)return;
  if (b.tagName==='DIALOG') {
    const rect=b.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)b.close();
  } else if (b.classList.contains('close')) b.closest('dialog').close();
  else if(b.dataset.open&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();showCar(b.dataset.open,true);}
  else if(b.dataset.save)toggle(b.dataset.save);
  else if(b.dataset.clear){
    const next={...state,[b.dataset.clear]:''}; if(b.dataset.clear==='make')next.model='';apply(next);
  } else if (b.classList.contains('reset')) {if(b.dataset.home)favoritesOnly=false;reset();}
  else if(b.classList.contains('prev'))slide(photo-1);
  else if(b.classList.contains('next'))slide(photo+1);
  else if(b.id==='share') {
    try {
      if(navigator.share)await navigator.share({title:title(current),url:location.href});
      else {await navigator.clipboard.writeText(location.href);b.setAttribute('aria-label','Ссылка скопирована');b.textContent='✓';}
    } catch(err){ if(err.name!=='AbortError')window.prompt('Ссылка на автомобиль',location.href); }
  }
});
document.addEventListener('error',e=>{
  const img=e.target;
  if(img.tagName!=='IMG'||!img.closest('.picture,#frame'))return;
  const id=img.closest('[data-open]')?.dataset.open;
  const item=cars.find(c=>c.id===id);
  const n=item?.photos.indexOf(img.src);
  if(item&&n>=0&&item.photos[n+1])img.src=item.photos[n+1];
  else img.outerHTML=missing;
},true);
let touch;
detail.addEventListener('touchstart',e=>{touch=e.target.closest('.gallery')?e.touches[0]:null;},{passive:true});
detail.addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))slide(photo-Math.sign(dx));
  touch=null;
},{passive:true});
detail.onkeydown=e=>{
  if(!current)return;
  if(e.key==='ArrowRight')slide(photo+1);
  if(e.key==='ArrowLeft')slide(photo-1);
};
const carParam=()=>new URLSearchParams(location.search).get('car');
detail.onclose=()=>{
  current=null;
  if(!carParam())return;
  if(history.state?.opened)history.back();else history.replaceState(null,'','/');
};
window.onpopstate=()=>{if(carParam())showCar(carParam());else if(detail.open)detail.close();};
async function init(){
  render();
  try {
    const response=await fetch('/api/catalog');
    if(!response.ok)throw Error();
    feed=await response.json();cars=feed.cars;
    years();
    if(picker.open)showChoices();
    fields.power.innerHTML=$('#power').innerHTML;
    fields.power.options[0].text='Любая';
    options(fields.make,cars.map(c=>c.make),'Любая');
    options(fields.body,cars.map(c=>c.body),'Любой');
    if(feed.fx.saved || feed.fx.stale){
      $('#rate-warning').hidden=false;
      $('#rate-warning').textContent='Цены рассчитаны по сохранённому курсу на '+date(feed.fx.date)+'.'+(feed.fx.stale?' Курс устарел, уточните стоимость перед заказом.':'');
    }
    render();if(carParam())showCar(carParam());
  }catch{
    $('#cars').ariaBusy='false'; $('#fresh').textContent='';
    $('#cars').innerHTML='<div class="empty"><h3>Каталог не загрузился</h3><button class="primary" id="reload">Попробовать снова</button></div>';
    $('#reload').onclick=()=>location.reload();
  }
}
init();
