'use strict';
function parseRates(xml){
 const find=code=>{
 const block=[...xml.matchAll(/<Valute\b[^>]*>[\s\S]*?<\/Valute>/g)].map(x=>x[0]).find(x=>x.includes('<CharCode>'+code+'</CharCode>'));
 if(!block)throw Error('Currency missing '+code);
 const nominal=Number(block.match(/<Nominal>([^<]+)<\/Nominal>/)?.[1]),value=Number(block.match(/<Value>([^<]+)<\/Value>/)?.[1].replace(',','.'));
 if(!(nominal>0&&value>0))throw Error('Bad currency value');return value/nominal;};
 return {rateUSD:find('USD'),rateKRW:find('KRW')*100,rateDate:xml.match(/<ValCurs[^>]*Date="([^"]+)"/)?.[1]||new Date().toISOString().slice(0,10),rateSource:'ЦБ РФ'};
}
async function refreshRates(db,force=false){
 const s=await db.settings();if(!force&&(s.rateMode!=='auto'||Date.now()-s.lastRateAttempt<3600000))return s;
 try{const response=await fetch('https://www.cbr.ru/scripts/XML_daily.asp',{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('CBR unavailable');const xml=new TextDecoder('windows-1251').decode(await response.arrayBuffer());const latest=await db.settings();if(latest.rateMode!=='auto'&&!force)return latest;const next={...latest,...parseRates(xml),lastRateAttempt:Date.now(),rateError:''};await db.updateSettings(next);return next}
 catch(e){const latest=await db.settings();const next={...latest,lastRateAttempt:Date.now(),rateError:'ЦБ РФ недоступен. Использован последний сохранённый курс.'};await db.updateSettings(next);if(force)throw Error(next.rateError);return next}
}
module.exports={parseRates,refreshRates};
