'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
process.env.ADMIN_PASSWORD='test-login-password-only';process.env.SESSION_SECRET='test-session-secret';
const {start}=require('../server');
test('HTTP public filters, lead, authenticated admin CRUD and pricing',async()=>{
 process.env.PORT='3199';process.env.SQLITE_PATH=':memory:';
 const {server,db}=await start();
 const base='http://127.0.0.1:3199';let cookie='';
 async function get(url){const r=await fetch(base+url,{headers:{cookie},redirect:'manual'});const c=r.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');if(c)cookie=[cookie,c].filter(Boolean).join('; ');return r}
 async function post(url,data){return fetch(base+url,{method:'POST',headers:{cookie,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(data),redirect:'manual'})}
 try{const home=await get('/');assert.equal(home.status,200);assert.match(await home.text(),/NIKA MOTORS/);const cat=await get('/catalog?make=Kia&model=K5&year=2023&city=Краснодар');const html=await cat.text();assert.equal((html.match(/class="car-card"/g)||[]).length,1);const detail=await get('/cars/kia-k5-2023?city=Краснодар');assert.equal(detail.status,200);assert.match(await detail.text(),/Краснодар/);const csrf=cookie.split('=')[1];const invalid=await post('/request',{name:'Демо',contact:'demo',consent:'yes',test:'yes'});assert.equal(invalid.status,403);const lead=await post('/request',{csrf,name:'Демо',contact:'@test_only',channel:'Telegram',consent:'yes',test:'yes',city:'Краснодар',carId:'kia-k5-2023'});assert.equal(lead.status,303);assert.equal((await db.leads())[0].contact,'@test_only');const admin=await get('/admin');assert.match(await admin.text(),/Пароль/);const unauthorized=await post('/admin/car/new',{csrf});assert.equal(unauthorized.status,401);
 const login=await post('/admin/login',{csrf,username:'admin',password:'test-login-password-only'});assert.equal(login.status,303);cookie+='; '+login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');const adminPage=await get('/admin?tab=leads');assert.match(await adminPage.text(),/@test_only/);
 const saved=await post('/admin/car/new',{csrf,make:'Test',model:'Car',year:'2024',price:'9000',currency:'USD',published:'1',availability:'available',mileage:'1000'});assert.equal(saved.status,303);assert.equal((await db.cars(true)).filter(c=>c.make==='Test').length,1);const created=(await db.cars(true)).find(c=>c.make==='Test');const changed=await post('/admin/car/'+created.id,{csrf,make:'Test',model:'Car',year:'2024',price:'9000',currency:'USD',published:'1',availability:'available',fixedPrice:'1234567'});assert.equal(changed.status,303);const page=await get('/cars/'+created.id);assert.match((await page.text()).replace(/\s/g,''),/1234567₽/);
 const del=await post('/admin/car/'+created.id+'/delete',{csrf});assert.equal(del.status,303);assert.equal(await db.car(created.id),null);
 
 }finally{await new Promise(r=>server.close(r));await db.close()}
});
