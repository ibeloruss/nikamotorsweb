'use strict';
const http = require('node:http');
const fs = require('node:fs');
const {catalog} = require('./catalog');
const files=new Map([['/','text/html; charset=utf-8'],['/index.html','text/html; charset=utf-8'],
  ['/app.js','text/javascript; charset=utf-8'],['/style.css','text/css; charset=utf-8'],
  ['/seoul.jpg','image/jpeg'],['/mark.svg','image/svg+xml'],['/nika-motors.jpg','image/jpeg']]);
const assets=new Map([...files.keys()].map(p=>[p,fs.readFileSync(__dirname+(p==='/'?'/index.html':p))]));
http.createServer(async (req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' https://ci.encar.com; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'");
  res.setHeader('Cache-Control','no-cache');
  const path=req.url.split('?')[0];
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  if (path==='/api/catalog') {
    try {
      const body=JSON.stringify(await catalog());
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=120'}).end(body);
    } catch { res.writeHead(503).end(); }
    return;
  }
  if (!files.has(path)) return res.writeHead(404).end();
  if (path==='/seoul.jpg') res.setHeader('Cache-Control','public, max-age=86400');
  res.writeHead(200,{'Content-Type':files.get(path)}).end(assets.get(path));
}).listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('NIKA Korea catalog ready'));
