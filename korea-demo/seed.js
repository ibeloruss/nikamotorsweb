'use strict';
// Fictional sample offers; no Encar listing IDs or third-party listing photos.
module.exports=[
 ['hyundai-avante-2023','Hyundai','Avante',2023,18200000,'KRW',28500,'Бензин',1.6,123,'Автомат','Передний','Modern','available'],
 ['kia-k5-2023','Kia','K5',2023,21900000,'KRW',35000,'Бензин',2.0,160,'Автомат','Передний','Prestige','available'],
 ['kia-sportage-2024','Kia','Sportage',2024,25500000,'KRW',16500,'Бензин',1.6,180,'Робот','Передний','Signature','available'],
 ['bmw-520i-2023','BMW','520i',2023,28900,'USD',31000,'Бензин',2.0,184,'Автомат','Задний','Luxury','order'],
 ['hyundai-sonata-2024','Hyundai','Sonata',2024,23200000,'KRW',19000,'Гибрид',2.0,152,'Автомат','Передний','Premium','available'],
 ['kia-seltos-2024','Kia','Seltos',2024,null,'KRW',12500,'Бензин',1.6,198,'Автомат','Передний','Prestige','order']
].map((r,i)=>{const [id,make,model,year,price,currency,mileage,fuel,engine,power,transmission,drive,trim,availability]=r;return {id,make,model,year,price,currency,mileage,fuel,engine,power,transmission,drive,trim,availability,published:true,notes:'Демонстрационный автомобиль. Характеристики и расходы условные; не является предложением о продаже.',photos:[],illustration:i,overrides:{},fixedPrice:null,source:'demo'}});
