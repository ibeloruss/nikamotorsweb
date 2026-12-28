'use strict';
document.addEventListener('DOMContentLoaded',()=>{
 const menu=document.querySelector('.menu-toggle');menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));document.querySelector('header nav').classList.toggle('open',!open)});
 document.querySelectorAll('[data-cascade]').forEach(x=>x.addEventListener('change',()=>{if(x.name==='make'){x.form.elements.model.value='';x.form.elements.year.value=''}if(x.name==='model')x.form.elements.year.value='';x.form.requestSubmit()}));
 document.querySelectorAll('[data-auto],[data-submit]').forEach(x=>x.addEventListener('change',()=>x.form.requestSubmit()));
 document.querySelector('#sort')?.addEventListener('change',e=>{const f=document.querySelector('#catalog-filter');f.elements.sort.value=e.target.value;f.requestSubmit()});
 document.querySelectorAll('[data-photo]').forEach(b=>b.addEventListener('click',()=>{const img=document.querySelector('.gallery-main');if(img)img.src=b.dataset.photo}));
 document.querySelectorAll('[data-confirm]').forEach(b=>b.addEventListener('click',e=>{if(!confirm('Подтвердите удаление.'))e.preventDefault()}));
 document.querySelector('#csv-file')?.addEventListener('change',async e=>{const file=e.target.files[0];if(file&&file.size<=500000)document.querySelector('[name=csv]').value=await file.text();else alert('Максимум 500 КБ.')});
});
