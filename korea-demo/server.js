'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {openStore}=require('./store'),{fields,price}=require('./pricing'),{refreshRates}=require('./rates'),v=require('./views');
const secret=process.env.SESSION_SECRET||crypto.randomBytes(32).toString('hex');
const secure=process.env.RENDER==='true'||process.env.SECURE_COOKIES==='1';
const adminUser=process.env.ADMIN_USER||'admin',adminPassword=process.env.ADMIN_PASSWORD||'';
const cookieAttrs='; Path=/; HttpOnly; SameSite=Lax'+(secure?'; Secure':'');
const hmac=x=>crypto.createHmac('sha256',secret).update(x).digest('hex');
const eq=(a,b)=>{const x=crypto.createHash('sha256').update(String(a)).digest(),y=crypto.createHash('sha256').update(String(b)).digest();return crypto.timingSafeEqual(x,y)};
const cookies=req=>Object.fromEntries((req.headers.cookie||'').split(';').map(x=>x.trim().split(/=(.*)/s).slice(0,2)).filter(x=>x.length===2));
function appendCookie(res,value){const prior=res.getHeader('Set-Cookie');res.setHeader('Set-Cookie',[...(Array.isArray(prior)?prior:prior?[prior]:[]),value])}
function csrf(req,res){const c=cookies(req).csrf;if(c&&/^[a-f0-9]{64}$/.test(c))return c;const token=crypto.randomBytes(32).toString('hex');appendCookie(res,'csrf='+token+cookieAttrs);return token}
function logged(req){const value=cookies(req).admin;if(!value)return false;const [stamp,nonce,sig]=value.split('.');return +stamp>Date.now()&&+stamp<Date.now()+86400000&&!!nonce&&!!sig&&eq(sig,hmac(stamp+'.'+nonce))}
function session(res){const value=String(Date.now()+8*3600000)+'.'+crypto.randomBytes(16).toString('hex');appendCookie(res,'admin='+value+'.'+hmac(value)+cookieAttrs+'; Max-Age=28800')}
const limit=new Map();
function allowed(req,group,max,interval){const addr=req.socket.remoteAddress||'unknown';const key=group+':'+addr;const t=Date.now();let row=limit.get(key);if(!row||row.until<t)row={n:0,until:t+interval};row.n++;limit.set(key,row);if(limit.size>5000)for(const [k,r] of limit)if(r.until<t)limit.delete(k);return row.n<=max}
const html=(res,body,status=200)=>res.writeHead(status,{'Content-Type':'text/html; charset=utf-8'}).end(body);
const redirect=(res,url)=>res.writeHead(303,{Location:url}).end();
const json=(res,x,status=200)=>res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(x));
const bad=m=>Object.assign(new Error(m),{status:400});
function txt(x,max=150,required=false){let s=String(x??'').trim();if(s.length>max||required&&!s)throw bad('Проверьте обязательные поля и длину текста.');return s}
function num(x,{min=0,max=1e12,nullable=false,fallback=0,integer=false}={}){if(x==null||x===''){if(nullable)return null;return fallback}const y=Number(x);if(!Number.isFinite(y)||y<min||y>max||integer&&!Number.isInteger(y))throw bad('Недопустимое числовое значение.');return y}
function url(x){const value=txt(x,2048);if(!value)return '';let u;try{u=new URL(value)}catch{throw bad('Нужен корректный HTTPS-адрес.')}if(u.protocol!=='https:'||u.username||u.password)throw bad('Разрешены только HTTPS-адреса.');return u.href}
const slug=x=>String(x).toLowerCase().replace(/[^a-z0-9а-яё]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'car';
function vehicle(f,old={},imported=false){const year=num(f.year,{min:1900,max:2100,integer:true});if(!year)throw bad('Укажите год.');const make=txt(f.make,60,true),model=txt(f.model,80,true);if(!['KRW','USD'].includes(f.currency||'KRW'))throw bad('Валюта должна быть KRW или USD.');const photos=(f.photos||'').split(/\r?\n|\|/).filter(Boolean).map(url);if(photos.length>10)throw bad('Максимум 10 фото.');
 return {id:old.id||slug(make+'-'+model+'-'+year)+'-'+crypto.randomBytes(4).toString('hex'),make,model,year,price:num(f.price,{nullable:true}),currency:f.currency||'KRW',mileage:num(f.mileage,{integer:true,max:2000000}),fuel:txt(f.fuel,80),engine:num(f.engine,{nullable:true,max:30}),power:num(f.power,{nullable:true,max:3000,integer:true}),transmission:txt(f.transmission,60),drive:txt(f.drive,60),trim:txt(f.trim,150),availability:f.availability==='available'?'available':'order',published:imported?false:f.published==='1',notes:txt(f.notes,3000),photos,illustration:old.illustration,overrides:Object.fromEntries(Object.keys(fields).map(k=>[k,num(f['override_'+k],{nullable:true,integer:true})]).filter(([,n])=>n!==null)),fixedPrice:num(f.fixedPrice,{nullable:true,integer:true}),source:old.source||'manual'};
}
function parseCSV(input){let rows=[],row=[],field='',quoted=false,closed=false;input=input.replace(/^\uFEFF/,'');for(let i=0;i<input.length;i++){let c=input[i];if(quoted){if(c==='"'&&input[i+1]==='"'){field+='"';i++}else if(c==='"'){quoted=false;closed=true}else field+=c;continue}
 if(c==='"'&&!field&&!closed){quoted=true;continue}if(c===','||c==='\n'||c==='\r'){row.push(field);field='';closed=false;if(c!==','){if(row.some(x=>x.trim()))rows.push(row);row=[];if(c==='\r'&&input[i+1]==='\n')i++}continue}if(closed)throw bad('CSV: лишний символ после кавычек.');field+=c}
 if(quoted)throw bad('CSV: незакрытая кавычка.');row.push(field);if(row.some(x=>x.trim()))rows.push(row);if(rows.length<2||rows.length>501)throw bad('CSV должен содержать 1–500 записей.');const header=rows.shift().map(x=>x.trim());if(!['make','model','year'].every(x=>header.includes(x))||new Set(header).size!==header.length)throw bad('CSV: нужны заголовки make, model, year.');return rows.map(r=>{if(r.length!==header.length)throw bad('CSV: количество колонок отличается.');return Object.fromEntries(header.map((k,i)=>[k,r[i]]))})}
async function body(req){if(!String(req.headers['content-type']||'').startsWith('application/x-www-form-urlencoded'))throw bad('Неподдерживаемый тип формы.');const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>512000)throw Object.assign(Error('Слишком большая форма.'),{status:413});chunks.push(chunk)}return Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString('utf8')))}
function newSettings(f,s){const cities=txt(f.cities,10000,true).split(/\r?\n/).filter(Boolean).map(line=>{const [name,extra,...rest]=line.split(';');if(extra===undefined||rest.length)throw bad('Город: формат Город;сумма.');return {name:txt(name,80,true),extra:num(extra,{min:-10000000,max:10000000,integer:true})}});if(!cities.some(c=>c.name==='Москва'&&c.extra===0)||new Set(cities.map(c=>c.name)).size!==cities.length)throw bad('Добавьте Москву;0. Названия городов должны быть уникальными.');cities.sort((a,b)=>a.name==='Москва'?-1:b.name==='Москва'?1:0);
 const rateUSD=num(f.rateUSD,{min:.001,max:10000}),rateKRW=num(f.rateKRW,{min:.001,max:10000}),adjustUSD=num(f.adjustUSD,{min:-10000,max:10000}),adjustKRW=num(f.adjustKRW,{min:-10000,max:10000});if(rateUSD+adjustUSD<=0||rateKRW+adjustKRW<=0)throw bad('Итоговые курсы должны быть положительными.');
 return {...s,rateMode:f.rateMode==='auto'?'auto':'manual',rateUSD,rateKRW,adjustUSD,adjustKRW,rateSource:f.rateMode==='auto'?s.rateSource:'Ручной курс',lastRateAttempt:0,expenses:Object.fromEntries(Object.keys(fields).map(k=>[k,num(f[k],{integer:true})])),cities,phone:txt(f.phone,80,true),telegram:url(f.telegram),whatsapp:url(f.whatsapp),headline:txt(f.headline,160,true),intro:txt(f.intro,500,true),deliveryText:txt(f.deliveryText,1000,true)}
}
async function notify(l,s){const token=process.env.TELEGRAM_BOT_TOKEN,chat=process.env.TELEGRAM_CHAT_ID;if(!token||!chat)return 'не настроен';if(s.demo&&!process.env.TELEGRAM_TEST_NOTIFICATIONS)return 'деморежим';try{const r=await fetch('https://api.telegram.org/bot'+token+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chat,text:'Новая заявка NIKA MOTORS'+(s.demo?' (тест)':'')+'\nАвтомобиль: '+(l.carTitle||'Подбор')+'\nГород: '+l.city+'\nОткройте защищённую админку для контактов и комментария.'}),signal:AbortSignal.timeout(6000)});if(!r.ok||!(await r.json()).ok)throw Error();return 'отправлено'}catch{return 'ошибка отправки'}}
const staticFiles={'/style.css':'text/css; charset=utf-8','/app.js':'text/javascript; charset=utf-8','/mark.svg':'image/svg+xml','/seoul.jpg':'image/jpeg','/nika-motors.jpg':'image/jpeg'};
const csvExample='make,model,year,price,currency,mileage,fuel,engine,power,transmission,drive,trim,availability,photos,notes,fixedPrice\r\nHyundai,Avante,2023,18200000,KRW,28500,Бензин,1.6,123,Автомат,Передний,Modern,order,,Демо,\r\n';
async function start(){
 const db=await openStore();
 if(adminPassword&&adminPassword.length<12)throw Error('ADMIN_PASSWORD must be at least 12 characters');
 let updating=false;async function autoRates(){if(updating)return;updating=true;try{await refreshRates(db)}catch(e){console.error('Rate refresh failed')}finally{updating=false}}
 const timer=setInterval(autoRates,3600000);timer.unref();autoRates();
 const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' https:; style-src 'self'; script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'");res.setHeader('Cache-Control','no-store');
  let s,reqPath,csrfToken;
  try{
   const u=new URL(req.url,'http://localhost');reqPath=decodeURIComponent(u.pathname);const q=Object.fromEntries(u.searchParams);
   if(req.method==='GET'&&(staticFiles[reqPath]||/^\/photos\/car-[0-5]\.webp$/.test(reqPath))){const file=path.join(__dirname,reqPath);if(!fs.existsSync(file))return res.writeHead(404).end();res.writeHead(200,{'Content-Type':staticFiles[reqPath]||'image/webp','Cache-Control':'public,max-age=86400'});return fs.createReadStream(file).pipe(res)}
   if(reqPath==='/healthz')return json(res,{ok:true,db:db.kind});
   s=await db.settings();if(process.env.LIVE_MODE!=='1')s={...s,demo:true};else s={...s,demo:false};
   csrfToken=csrf(req,res);const admin=logged(req);
   if(req.method==='POST'){
    const f=await body(req);if(!cookies(req).csrf||!eq(f.csrf,cookies(req).csrf))throw Object.assign(Error('Сессия формы устарела. Обновите страницу.'),{status:403});
    if(reqPath==='/admin/login'){if(!allowed(req,'login',12,600000))return html(res,v.login(s,csrfToken,'Слишком много попыток. Попробуйте позже.'),429);if(!adminPassword)return html(res,v.login(s,csrfToken,'Вход отключён до настройки ADMIN_PASSWORD на сервере.'),503);if(!eq(f.username,adminUser)||!eq(f.password,adminPassword))return html(res,v.login(s,csrfToken,'Неверный логин или пароль.'),401);session(res);return redirect(res,'/admin')}
    if(reqPath==='/request'){
     if(!allowed(req,'lead',30,600000))throw Object.assign(Error('Слишком много заявок. Попробуйте позже.'),{status:429});
     if(f.consent!=='yes'||s.demo&&f.test!=='yes')throw bad('Для заявки требуется согласие и подтверждение тестового режима.');
     const car=f.carId?await db.car(f.carId):null;if(f.carId&&(!car||!car.published))throw bad('Автомобиль недоступен.');if(!['Телефон','Telegram','WhatsApp'].includes(f.channel))throw bad('Выберите способ связи.');
     const l={id:crypto.randomUUID(),createdAt:new Date().toISOString(),carId:car?.id||null,carTitle:car?[car.make,car.model].join(' '):null,name:txt(f.name,100,true),contact:txt(f.contact,100,true),channel:f.channel,comment:txt(f.comment,1000),city:s.cities.find(c=>c.name===f.city)?.name||'Москва',status:'Новая',consent:true,consentVersion:'mvp-2026-12',test:s.demo,notification:'ожидает отправки'};
     await db.saveLead(l);
     const notification=await notify(l,s);await db.setLeadNotification(l.id,notification);
     return redirect(res,(car?'/cars/'+encodeURIComponent(car.id)+'?city='+encodeURIComponent(l.city)+'&':'/contacts?')+'sent=1#request')
    }
    if(!admin||!reqPath.startsWith('/admin/'))return html(res,v.login(s,csrfToken,'Необходим вход.'),401);
    if(reqPath==='/admin/logout'){appendCookie(res,'admin=;'+cookieAttrs+'; Max-Age=0');return redirect(res,'/admin')}
    if(reqPath==='/admin/settings'){await db.updateSettings(newSettings(f,s));autoRates();return redirect(res,'/admin?tab=settings&msg='+encodeURIComponent('Настройки сохранены. Цены пересчитаны.'))}
    if(reqPath==='/admin/rates'){try{await refreshRates(db,true);return redirect(res,'/admin?tab=settings&msg='+encodeURIComponent('Курс обновлён.'))}catch{return redirect(res,'/admin?tab=settings&msg='+encodeURIComponent('ЦБ РФ недоступен: сохранён прежний курс.'))}}
    if(reqPath==='/admin/import'){const list=parseCSV(txt(f.csv,500000,true)).map(x=>vehicle(x,{},true));await db.importCars(list);return redirect(res,'/admin?tab=import&msg='+encodeURIComponent('Импортировано '+list.length+' скрытых автомобилей.'))}
    if(reqPath==='/admin/lead'){if(f.delete==='yes')await db.deleteLead(txt(f.id,100,true));else if(['Новая','В работе','Закрыта'].includes(f.status))await db.leadStatus(txt(f.id,100,true),f.status);return redirect(res,'/admin?tab=leads')}
    let m=reqPath.match(/^\/admin\/car\/([^/]+)(\/delete)?$/);if(m){const old=m[1]==='new'?{}:await db.car(m[1]);if(!old)throw Object.assign(Error('Автомобиль не найден.'),{status:404});if(m[2]){if(old.id)await db.deleteCar(old.id)}else await db.saveCar(vehicle(f,old));return redirect(res,'/admin?msg='+encodeURIComponent(m[2]?'Автомобиль удалён.':'Автомобиль сохранён.'))}
    return html(res,v.layout(s,'','<div class="wrap section"><h1>Страница не найдена</h1></div>'),404)
   }
   if(req.method!=='GET')return res.writeHead(405).end();
   if(reqPath==='/')return html(res,v.home(s,await db.cars(true),csrfToken));
   if(reqPath==='/catalog')return html(res,v.catalog(s,await db.cars(true),q));
   if(reqPath==='/delivery')return html(res,v.delivery(s));
   if(reqPath==='/contacts')return html(res,v.contacts(s,csrfToken,q.sent==='1'));
   if(reqPath==='/privacy')return html(res,v.privacy(s));
   if(reqPath==='/robots.txt')return res.writeHead(200,{'Content-Type':'text/plain'}).end(s.demo?'User-agent: *\nDisallow: /\n':'User-agent: *\nDisallow: /admin\nDisallow: /request\n');
   if(reqPath==='/api/catalog')return json(res,{demo:s.demo,cars:(await db.cars(true)).map(c=>({...c,calculation:price(c,s,q.city)}))});
   let m=reqPath.match(/^\/cars\/([^/]+)$/);if(m){const car=await db.car(m[1]);if(car?.published)return html(res,v.detail(s,car,q.city,csrfToken,q.sent==='1'))}
   if(reqPath==='/admin'||reqPath.startsWith('/admin/')){
    if(!admin)return html(res,v.login(s,csrfToken));
    if(reqPath==='/admin')return html(res,v.admin(s,await db.cars(),await db.leads(),csrfToken,q.tab||'cars',q.msg||'',db.kind));
    if(reqPath==='/admin/sample.csv')return res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="cars.csv"'}).end('\uFEFF'+csvExample);
    m=reqPath.match(/^\/admin\/car\/([^/]+)$/);if(m){const car=m[1]==='new'?{currency:'KRW',availability:'order',published:false}:await db.car(m[1]);if(car)return html(res,v.carForm(s,car,csrfToken))}
   }
   return html(res,v.layout(s,'','<section class="wrap section"><h1>Страница не найдена</h1><a class="btn" href="/catalog">В каталог</a></section>'),404)
  }catch(e){if(res.headersSent)return res.end();const status=e.status||500;if(status===500)console.error('Request error:',e.message);return html(res,v.layout(s||{demo:true,phone:'',telegram:''},'','<section class="wrap section narrow"><h1>'+ (status===500?'Временно недоступно':'Проверьте данные')+'</h1><p class="warning">'+v.esc(status===500?'Попробуйте позже.':e.message)+'</p><a class="btn outline" href="'+(reqPath?.startsWith('/admin')?'/admin':'/catalog')+'">Вернуться</a></section>'),status)}
 });
 server.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('NIKA MOTORS ready',db.kind));
 return {server,db};
}
if(require.main===module)start().catch(e=>{console.error(e.message);process.exit(1)});
module.exports={start,parseCSV,vehicle,newSettings};
