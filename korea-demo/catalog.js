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
// A trim from a different generation must not inherit newer engine specifications.
function listing(make,name,body,models,trims) {
  for(const model of models) for(const [trim,edition] of Object.entries(trims))
    version(make,model,trim,name,edition,null,null,body,null);
}
const gm='Chevrolet (GM Daewoo)', renault='Renault Korea (Samsung)', kg='KG Mobility (SsangYong)';
const compact='Хэтчбек', sedan='Седан', suv='Кроссовер';
listing('Kia','Morning',compact,['뉴모닝','올 뉴 모닝','더 뉴 모닝','올 뉴 모닝 (JA)','더 뉴 모닝 (JA)'],{
  SLX:'SLX',LX:'LX','디럭스 트렌디':'Deluxe Trendy','디럭스':'Deluxe','디럭스 스페셜':'Deluxe Special',
  '스마트':'Smart','럭셔리':'Luxury','프레스티지':'Prestige','시그니처':'Signature'
});
listing('Kia','Pride',compact,['프라이드','올 뉴 프라이드'],{'5DR 1.3 영':'1.3 Young 5D','1.4 MPI 해치백':'1.4 MPI','1.6 GDI 해치백':'1.6 GDI'});
listing('Kia','Pride',sedan,['프라이드(신형)'],{'4DR 1.6 CVVT 골드 프리미엄':'1.6 CVVT Gold Premium'});
listing('Kia','Capital',sedan,['캐피탈'],{'1.5 DOHC':'1.5 DOHC'});
listing('Kia','Soul',compact,['쏘울'],{'1.6 2U':'1.6 2U','1.6 스마트':'1.6 Smart'});
listing('Kia','K5',sedan,['K5'],{'2.0 프레스티지':'2.0 Prestige','2.0 터보 GDI 프레스티지':'2.0 Turbo GDI Prestige'});
listing('Kia','K3',sedan,['K3','더 뉴 K3'],{'디럭스':'Deluxe','럭셔리':'Luxury'});
listing('Kia','Ray','Минивэн',['레이','더 뉴 레이'],{'디럭스 스페셜':'Deluxe Special','프레스티지':'Prestige','시그니처':'Signature'});
listing('Kia','Sportage',suv,['스포티지 더 볼드'],{'가솔린 2.0 2WD':'2.0 2WD'});
listing('Kia','Seltos',suv,['셀토스','셀토스 2세대'],{'가솔린 1.6 터보 2WD':'1.6 Turbo 2WD','가솔린 1.6T 2WD':'1.6T 2WD'});
listing('Kia','Sorento',suv,['더 뉴 쏘렌토'],{'가솔린 2.0 터보 4WD':'2.0 Turbo 4WD'});
listing('Hyundai','Avante',sedan,['아반떼 HD','아반떼 MD','더 뉴 아반떼','아반떼 AD','더 뉴 아반떼 AD','더 뉴 아반떼 (CN7)','아반떼 (CN8)'],{
  '1.6 VVT S16':'1.6 VVT S16','1.6 VVT X16':'1.6 VVT X16','M16 GDI 프리미어':'M16 GDI Premier','1.6 GDi 모던':'1.6 GDi Modern',
  '1.6 GDi 스타일':'1.6 GDi Style','1.6 GDI 스마트':'1.6 GDI Smart','2.0 N':'2.0 N','2.0':'2.0'
});
listing('Hyundai','Avante',sedan,['더 뉴 아반떼 AD'],{'1.6':'1.6 AD'});
listing('Hyundai','Verna',sedan,['베르나 트랜스폼'],{'1.4 DOHC 프리미어':'1.4 DOHC Premier'});
listing('Hyundai','Verna',compact,['베르나(신형)'],{'스포티 1.6 VVT 엘레강스':'Sporty 1.6 VVT Elegance'});
listing('Hyundai','Sonata',sedan,['쏘나타 III','쏘나타 더 브릴리언트','쏘나타 (DN8)'],{'1.8 DOHC':'1.8 DOHC','CVVL 프리미엄':'CVVL Premium','1.6 터보':'1.6 Turbo'});
listing('Hyundai','i30',compact,['i30(신형)'],{'1.6 GDI 익스트림':'1.6 GDI Extreme'});
listing('Hyundai','Kona',suv,['코나'],{'1.6 터보 2WD':'1.6 Turbo 2WD'});
listing('Hyundai','Tucson',suv,['더 뉴 투싼 (NX4)'],{'가솔린 1.6 터보 2WD':'1.6 Turbo 2WD'});
listing('Hyundai','Venue',suv,['베뉴'],{'1.6 플럭스':'1.6 Flux'});
listing('Hyundai','Casper',suv,['캐스퍼','더 뉴 캐스퍼'],{'디 에센셜':'The Essential','터보 디 에센셜':'Turbo The Essential'});
listing(kg,'Tivoli',suv,['베리 뉴 티볼리'],{'가솔린 1.5 2WD':'1.5 2WD'});
listing(kg,'Actyon',suv,['액티언 2세대'],{'가솔린 1.5 2WD':'1.5 2WD'});
listing(renault,'SM3',sedan,['뉴SM3','SM3 네오'],{'SE 블랙':'SE Black',RE:'RE'});
listing(renault,'SM5',sedan,['SM5'],{'SM520V 플러스':'SM520V Plus'});
listing(renault,'QM6',suv,['더 뉴 QM6'],{'2.0 GDe LE 2WD':'2.0 GDe LE 2WD'});
listing(renault,'XM3',suv,['XM3'],{'1.3 TCe RE 시그니처':'1.3 TCe RE Signature'});
listing(gm,'Spark',compact,['스파크','더 뉴 스파크'],{LT:'LT','프리미어':'Premier'});
listing(gm,'Prince',sedan,['프린스'],{'1.8 MPFi':'1.8 MPFi'});
listing(gm,'Matiz',compact,['마티즈 크리에이티브'],{'재즈':'Jazz'});
listing(gm,'Gentra X',compact,['젠트라 X'],{'1.2 SX':'1.2 SX'});
listing(gm,'Malibu',sedan,['더 뉴 말리부','올 뉴 말리부'],{'2.0 터보 퍼펙트 블랙':'2.0 Turbo Perfect Black','2.0 터보 LTZ':'2.0 Turbo LTZ'});
listing(gm,'Trax',suv,['트랙스 크로스오버'],{'1.2 RS':'1.2 RS'});
listing(gm,'Trailblazer',suv,['트레일블레이저','더 뉴 트레일블레이저'],{'1.3 터보 4WD':'1.3 Turbo 4WD','1.3 터보 2WD':'1.3 Turbo 2WD'});
function brand(spec) {
  if(spec.make===gm)return ['Prince','Matiz','Gentra X'].includes(spec.name)?'Daewoo':'Chevrolet';
  if(spec.make===kg)return spec.name==='Tivoli'?'SsangYong':'KGM';
  if(spec.make===renault)return 'Renault Samsung';
  return spec.make;
}
listing("BMW","5 Series (G30)","Седан",["5시리즈 (G30)"],{"530i 럭셔리":"530i Luxury"});
listing("Mercedes-Benz","CLE","Купе",["CLE-클래스 C236"],{"CLE200 쿠페":"200 Coupé"});
listing("Land Rover","Range Rover Sport","Кроссовер",["레인지로버 스포츠 2세대"],{"P360 HSE 다이나믹":"P360 HSE Dynamic"});
listing("MINI","Cooper","Хэтчбек",["쿠퍼"],{"5도어 클래식 플러스":"5 Door Classic Plus"});
listing("Porsche","Panamera","Лифтбек",["파나메라"],{"3.6 AWD 에디션":"3.6 AWD Edition"});
listing("Audi","Q5 Sportback","Кроссовер",["Q5 (FY)"],{"45 TFSI 콰트로 스포트백":"45 TFSI quattro"});
listing("Jaguar","F-PACE","Кроссовер",["F-PACE"],{"P 250 SE":"P250 SE"});
function normalize(rows) {
  const seen = new Set(), cars = [];
  for (const r of rows) {
    if (!r || r.fuel_type !== '가솔린') continue;
    const spec = versions.get([r.make_en,r.model,r.trim].join('|'));
    const id = String(r.id);
    const age = currentMonth()-monthNum(r.year_month);
    const krw = Number(r.price_krw || Number(r.price_manwon)*10000);
    if (!spec || !/^\d{6,12}$/.test(id) || !(age>=0 && monthNum(r.year_month)>=1980*12) || !(krw>0 && krw<1e9) ||
        r.mileage_km == null || !Number.isSafeInteger(+r.mileage_km) || +r.mileage_km<0) continue;
    const photos = [...new Set([...(Array.isArray(r.photos)?r.photos:[]),r.thumbnail]
      .filter(s=>typeof s==='string' && /^https:\/\/ci\.encar\.com\/carpicture\d+\/pic\d+\/\d+_\d+\.jpg$/i.test(s)))].slice(0,12);
    if (!photos.length) continue;
    const photoKey = photos[0].split('_')[0];
    if (seen.has(id)||seen.has(photoKey)) continue;
    seen.add(id); seen.add(photoKey);
    cars.push({...spec,make:brand(spec),id,krw,km:+r.mileage_km,photos,registration:r.year_month,
      modelYear:/^(19|20)\d\d$/.test(r.form_year)?Number(r.form_year):null,
      region:regions[r.region]||null, gearbox:({오토:'Автомат',수동:'Механика',CVT:'Вариатор'})[r.transmission]||null,
      original:'https://www.encar.com/dc/dc_cardetailview.do?carid='+id});
  }
  return cars;
}
async function search() {
  const response = await fetch('https://api.reefapi.com/encar/v1/search',{
    method:'POST', headers:{'Content-Type':'application/json',Accept:'application/json','x-api-key':process.env.REEFAPI_KEY},
    body:JSON.stringify({fuel:'gasoline',sort:'newest',size:50,page:1}),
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
  const age=currentMonth()-monthNum(car.registration);
  if (!(age>36 && age<=60) || !car.cc || !car.hp) {
    return {rub,total:null,duty:null,reason:!(age>36 && age<=60)?'age':'spec'};
  }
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
