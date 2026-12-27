'use strict';
const snapshot = require('./snapshot.json');

const versions = new Map();
function version(make, model, trim, name, edition, cc, hp, body, source) {
  versions.set([make, model, trim].join('|'), {make, name, edition, cc, hp, body, source});
}
const kia = 'https://www.kia.com/';
const hyundai = 'https://www.hyundai.com/kr/ko/brand/brandstory/model/';
for (const model of ['K5 3세대', '더 뉴 K5 3세대']) {
  version('Kia',model,'2.0','K5','2.0',1999,160,'Седан',kia+'kr/vehicles/k5/specification/');
  version('Kia',model,'1.6 터보','K5','1.6 Turbo',1598,180,'Седан',kia+'kr/vehicles/k5/specification/');
}
version('Kia','스포티지 5세대','가솔린 1.6 터보 2WD','Sportage','1.6 Turbo 2WD',1598,180,'Кроссовер',kia+'content/dam/kwp/kr/ko/vehicles/pdf/catalog/catalog_sportageql.pdf#page=20');
version('Kia','더 뉴 셀토스','가솔린 1.6 터보 2WD','Seltos','1.6 Turbo 2WD',1598,198,'Кроссовер','https://cpo.kia.com/cxp/detail/?id=14819');
version('Kia','더 뉴 K3 2세대','1.6','K3','1.6',1598,123,'Седан',kia+'content/dam/kwp/kr/ko/vehicles/pdf/catalog/catalog_k3.pdf#page=13');
for (const [trim, title] of [['스탠다드','Standard'],['시그니처','Signature'],['프레스티지','Prestige']])
  version('Kia','더 뉴 기아 레이',trim,'Ray','1.0 '+title,998,76,'Минивэн','https://kwp1.kia.com/content/dam/kwp/kr/ko/vehicles/pdf/en_brochure/en-catalog_ray.pdf#page=14');
version('Hyundai','아반떼 (CN7)','1.6','Avante','1.6 CN7',1598,123,'Седан','https://www.hyundai.com/kr/ko/brand/heritage/model/avante-history/2020-avante-cn7');
version('Hyundai','더 뉴 아반떼 (CN7)','1.6','Avante','1.6 CN7',1598,123,'Седан',hyundai+'avante-history/2023-the-new-avante');
version('Hyundai','쏘나타 (DN8)','2.0','Sonata','2.0 DN8',1999,160,'Седан',hyundai+'sonata-history/2019-sonata');
version('Hyundai','쏘나타 디 엣지(DN8)','1.6 터보','Sonata','1.6 Turbo The Edge',1598,180,'Седан','https://www.hyundai.com/contents/repn-car/catalog/sonata-the-edge-catalog.pdf#page=27');
version('Hyundai','코나 (SX2)','가솔린 1.6 터보 2WD','Kona','1.6 Turbo 2WD',1598,198,'Кроссовер',hyundai+'kona-history/2023-the-all-new-kona');
for (const [trim,title,hp] of [['모던','1.0 Modern',76],['인스퍼레이션','1.0 Inspiration',76],['터보 인스퍼레이션','1.0 Turbo Inspiration',100]])
  version('Hyundai','캐스퍼',trim,'Casper',title,998,hp,'Кроссовер','https://casper.hyundai.com/wcontents/repn-car/catalog/AX01/AX_CASPER_catalog.pdf#page=11');
const regions = {경기:'Кёнгидо',부산:'Пусан',대전:'Тэджон',인천:'Инчхон',서울:'Сеул',전남광주:'Кванджу',대구:'Тэгу',충남:'Чхунчхон-Намдо',경남:'Кёнсан-Намдо',광주:'Кванджу',제주:'Чеджу',울산:'Ульсан',경북:'Кёнсан-Пукто',전북:'Чолла-Пукто',전남:'Чолла-Намдо',충북:'Чхунчхон-Пукто',강원:'Канвондо',세종:'Седжон'};
function monthNum(s) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) return NaN;
  return Number(s.slice(0,4))*12+Number(s.slice(5))-1;
}
const moscowDate = () => new Date(Date.now()+10800000).toISOString().slice(0,10);
const currentMonth = () => monthNum(moscowDate().slice(0,7));
function normalize(rows) {
  const seen = new Set(), cars = [];
  for (const r of rows) {
    if (!r || r.fuel_type !== '가솔린') continue;
    const spec = versions.get([r.make_en,r.model,r.trim].join('|'));
    const id = String(r.id);
    const age = currentMonth()-monthNum(r.year_month);
    const krw = Number(r.price_krw || Number(r.price_manwon)*10000);
    if (!spec || !/^\d{6,12}$/.test(id) || !(age>36 && age<=60) || !(krw>0 && krw<1e9) ||
        r.mileage_km == null || !Number.isSafeInteger(+r.mileage_km) || +r.mileage_km<0) continue;
    const photos = [...new Set([...(Array.isArray(r.photos)?r.photos:[]),r.thumbnail]
      .filter(s=>typeof s==='string' && /^https:\/\/ci\.encar\.com\/carpicture\d+\/pic\d+\/\d+_\d+\.jpg$/i.test(s)))].slice(0,12);
    if (!photos.length) continue;
    const photoKey = photos[0].split('_')[0];
    if (seen.has(id)||seen.has(photoKey)) continue;
    seen.add(id); seen.add(photoKey);
    cars.push({...spec, id, krw, km:+r.mileage_km, photos, registration:r.year_month,
      modelYear:/^20\d\d$/.test(r.form_year)?Number(r.form_year):null,
      region:regions[r.region]||null, gearbox:({오토:'Автомат',수동:'Механика',CVT:'Вариатор'})[r.transmission]||null,
      original:'https://www.encar.com/dc/dc_cardetailview.do?carid='+id});
  }
  return cars;
}
async function search() {
  const dateCode = n => Math.floor(n/12)*100+n%12+1;
  const month=currentMonth();
  const response = await fetch('https://api.reefapi.com/encar/v1/search',{
    method:'POST', headers:{'Content-Type':'application/json',Accept:'application/json','x-api-key':process.env.REEFAPI_KEY},
    body:JSON.stringify({year_min:dateCode(month-60),year_max:dateCode(month-37),price_min:850,
      price_max:3400,mileage_max:105000,fuel:'gasoline',sort:'newest',size:50,page:1,car_type:'domestic'}),
    signal:AbortSignal.timeout(12000)
  });
  if (!response.ok) throw Error('Encar '+response.status);
  const result=await response.json();
  if (!Array.isArray(result.data?.cars) || !normalize(result.data.cars).length) throw Error('No matches');
  return {date:moscowDate(),cars:result.data.cars};
}
async function centralBank() {
  const res=await fetch('https://www.cbr.ru/scripts/XML_daily.asp',{signal:AbortSignal.timeout(6500)});
  if (!res.ok) throw Error('CBR unavailable');
  const xml=await res.text();
  const blocks=xml.match(/<Valute [^>]+>[\s\S]*?<\/Valute>/g)||[];
  function rate(code) {
    const row=blocks.find(b=>b.includes('<CharCode>'+code+'</CharCode>'))||'';
    const value=Number(row.match(/<Value>([\d,]+)<\/Value>/)?.[1]?.replace(',','.'));
    const nominal=Number(row.match(/<Nominal>(\d+)<\/Nominal>/)?.[1]);
    return value/nominal;
  }
  const date=xml.match(/<ValCurs[^>]*Date="(\d\d\.\d\d\.\d{4})"/)?.[1]?.split('.').reverse().join('-');
  const krw=rate('KRW')*1000, eur=rate('EUR');
  if (!Date.parse(date)|| !(krw>0 && krw<1000 && eur>0 && eur<1000)) throw Error('Invalid rates');
  return {date,krw:+krw.toFixed(4),eur};
}
// One shared request per refresh, even if several visitors arrive simultaneously.
function cached(initial, load, hours, retryMinutes) {
  let value=initial, until=0, pending, saved=true;
  return async () => {
    if (Date.now()>=until && !pending) {
      pending=load().then(result=>{
        value=result; saved=false; until=Date.now()+hours*3600000;
      }).catch(()=>{
        saved=true; until=Date.now()+retryMinutes*60000;
      }).finally(()=>{pending=null;});
    }
    await pending;
    return {value, saved};
  };
}
const listings=cached(snapshot,search,12,120);
const rates=cached({date:'2026-12-26',krw:61.2046,eur:87.5963},centralBank,4,30);
function quote(car,fx) {
  const rubPerWon=(fx.krw+4)/1000;
  const rub=Math.round(car.krw*rubPerWon);
  const tariff=car.cc<=1000?1.5:car.cc<=1500?1.7:car.cc<=1800?2.5:2.7;
  const duty=Math.round(car.cc*tariff*fx.eur);
  const recycle=car.hp<=160?5200:null;
  const korea=Math.round(1740000*rubPerWon), russia=450000;
  const raw=(car.krw+1740000)*rubPerWon+duty+russia+(recycle||0);
  const total=recycle===null || fx.stale ? null : Math.ceil(raw/10000)*10000;
  return {rub,duty,tariff,recycle,korea,russia,total};
}
async function catalog() {
  const [inventory,exchange]=await Promise.all([
    process.env.REEFAPI_KEY?listings():{value:snapshot,saved:true}, rates()
  ]);
  const fx={...exchange.value,saved:exchange.saved,stale:Date.parse(moscowDate())-Date.parse(exchange.value.date)>7*86400000};
  const cars=normalize(inventory.value.cars).map(car=>({...car,...quote(car,fx)}));
  return {cars, date:inventory.value.date, saved:inventory.saved, fx};
}
module.exports={catalog,normalize,quote};
