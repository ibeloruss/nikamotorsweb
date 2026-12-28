'use strict';
// Integration boundary. No undocumented API requests or assumed access rights.
// Implement this adapter only after a provider grants commercial catalog/photo access.
// Return normalized vehicle records matching seed.js, with stable provider IDs.
class EncarProvider {
 constructor({baseUrl,apiKey}){this.baseUrl=baseUrl;this.apiKey=apiKey;}
 async list(){throw new Error('Encar integration not enabled: configure an authorized provider and implement its documented API mapping.');}
}
module.exports={EncarProvider};
