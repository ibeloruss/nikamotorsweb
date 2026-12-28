'use strict';
const fields={export:'Экспортные расходы в Корее',shipping:'Доставка до РФ',customs:'Таможенные платежи',recycling:'Утильсбор',broker:'Услуги брокера',domestic:'Доставка по РФ',margin:'Маржа компании'};
const disclaimer='Цена ориентировочная. Финальный расчёт подтверждается после проверки автомобиля и актуальных таможенных платежей';
const defaults={rateUSD:90,rateKRW:6.5,rateMode:'auto',adjustUSD:0,adjustKRW:4,rateDate:'',rateSource:'Демонстрационные настройки',lastRateAttempt:0,expenses:{export:70000,shipping:180000,customs:400000,recycling:5200,broker:35000,domestic:160000,margin:120000},cities:[{name:'Москва',extra:0},{name:'Краснодар',extra:25000},{name:'Владивосток',extra:-120000},{name:'Санкт-Петербург',extra:20000}],phone:'+7 928 404-20-20',telegram:'https://t.me/nikamotors',whatsapp:'',headline:'Ваш автомобиль из Южной Кореи',intro:'Подбор, проверка и доставка до вашего города. Смотрите каталог и предварительную стоимость в рублях.',deliveryText:'Каждый этап — от подбора до получения автомобиля — согласовываем с вами.',demo:true};
function price(car,s,city='Москва'){
 const dest=s.cities.find(c=>c.name===city)||s.cities[0]||{name:'Москва',extra:0};
 const e=Object.fromEntries(Object.keys(fields).map(k=>[k,car.overrides?.[k]??s.expenses[k]]));
 e.domestic=Math.max(0,e.domestic+dest.extra);
 const raw=car.price==null?null:Math.round(car.price*(car.currency==='USD'?(s.rateUSD+s.adjustUSD):(s.rateKRW+s.adjustKRW)/100));
 const parts={car:raw,...Object.fromEntries(Object.entries(e).map(([k,v])=>[k,Math.round(v)]))};
 const base=raw===null?null:Object.values(parts).reduce((a,b)=>a+b,0);
 const total=car.fixedPrice!=null?Math.max(0,Math.round(car.fixedPrice+dest.extra)):base;
 const adjustment=total!==null&&base!==null?total-base:0;
 return {total,parts,adjustment,city:dest.name,fixed:car.fixedPrice!=null};
}
module.exports={fields,defaults,price,disclaimer};
