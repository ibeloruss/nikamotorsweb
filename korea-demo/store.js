'use strict';
const fs=require('node:fs'),path=require('node:path');
const {defaults,price}=require('./pricing'),seed=require('./seed');
async function openStore(){
 let db,run,all,transaction,close;
 if(process.env.DATABASE_URL){
  const {Pool}=require('pg');db=new Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:10000});
  const convert=s=>{let i=0;return s.replace(/\?/g,()=>'$'+(++i))};
  run=async(s,p=[])=>db.query(convert(s),p);all=async(s,p=[])=>(await run(s,p)).rows;
  transaction=async(fn)=>{const client=await db.connect();try{await client.query('BEGIN');const result=await fn((s,p=[])=>client.query(convert(s),p),async(s,p=[])=>(await client.query(convert(s),p)).rows);await client.query('COMMIT');return result}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}};
  close=()=>db.end();
 }else{
  if(process.env.REQUIRE_DATABASE==='1')throw Error('DATABASE_URL required');
  const {DatabaseSync}=require('node:sqlite');const file=process.env.SQLITE_PATH||path.join(__dirname,'data','nika.sqlite');
  if(file!==':memory:')fs.mkdirSync(path.dirname(file),{recursive:true});db=new DatabaseSync(file);db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
  run=async(s,p=[])=>db.prepare(s).run(...p);all=async(s,p=[])=>db.prepare(s).all(...p);
  let queue=Promise.resolve();transaction=async(fn)=>{const task=queue.then(async()=>{db.exec('BEGIN IMMEDIATE');try{const result=await fn(run,all);db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}});queue=task.catch(()=>{});return task};close=()=>db.close();
 }
 for(const s of fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8').split(';').map(x=>x.trim()).filter(Boolean))await run(s);
 const put=async(exec,c,s)=>exec('INSERT INTO vehicles(id,make,model,year,published,availability,total_rub,payload) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET make=excluded.make,model=excluded.model,year=excluded.year,published=excluded.published,availability=excluded.availability,total_rub=excluded.total_rub,payload=excluded.payload',[c.id,c.make,c.model,c.year,Number(c.published),c.availability,price(c,s).total,JSON.stringify(c)]);
 await transaction(async(exec,query)=>{const rows=await query('SELECT payload FROM settings WHERE id=1');if(!rows.length){await exec('INSERT INTO settings(id,payload) VALUES(1,?)',[JSON.stringify(defaults)]);for(const c of seed)await put(exec,c,defaults)}});
 const settings=async()=>JSON.parse((await all('SELECT payload FROM settings WHERE id=1'))[0].payload);
 const cars=async(pub=false)=>(await all('SELECT payload FROM vehicles'+(pub?' WHERE published=1':'')+' ORDER BY year DESC,make,model')).map(r=>JSON.parse(r.payload));
 return {kind:process.env.DATABASE_URL?'postgres':'sqlite',settings,cars,car:async(id)=>{const r=(await all('SELECT payload FROM vehicles WHERE id=?',[id]))[0];return r?JSON.parse(r.payload):null},saveCar:async(c)=>transaction(async(exec,query)=>{const s=JSON.parse((await query('SELECT payload FROM settings WHERE id=1'))[0].payload);await put(exec,c,s)}),importCars:async(list)=>transaction(async(exec,query)=>{const s=JSON.parse((await query('SELECT payload FROM settings WHERE id=1'))[0].payload);for(const c of list)await put(exec,c,s)}),deleteCar:async(id)=>transaction(exec=>exec('DELETE FROM vehicles WHERE id=?',[id])),updateSettings:async(s)=>transaction(async(exec,query)=>{await exec('UPDATE settings SET payload=? WHERE id=1',[JSON.stringify(s)]);for(const r of await query('SELECT payload FROM vehicles'))await put(exec,JSON.parse(r.payload),s)}),saveLead:async(l)=>transaction(exec=>exec('INSERT INTO leads(id,created_at,car_id,status,payload) VALUES(?,?,?,?,?)',[l.id,l.createdAt,l.carId,l.status,JSON.stringify(l)])),setLeadNotification:async(id,notification)=>transaction(async(exec,query)=>{const rows=await query('SELECT payload FROM leads WHERE id=?',[id]);if(rows.length){const l=JSON.parse(rows[0].payload);await exec('UPDATE leads SET payload=? WHERE id=?',[JSON.stringify({...l,notification}),id])}}),leads:async()=>(await all('SELECT payload,status FROM leads ORDER BY created_at DESC')).map(r=>({...JSON.parse(r.payload),status:r.status})),leadStatus:async(id,status)=>transaction(exec=>exec('UPDATE leads SET status=? WHERE id=?',[status,id])),deleteLead:async(id)=>transaction(exec=>exec('DELETE FROM leads WHERE id=?',[id])),close};
}
module.exports={openStore};
