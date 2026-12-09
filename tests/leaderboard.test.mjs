import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizedName, makeTicket, verifyTicket, validateResult, rankings } from '../netlify/functions/_common.mjs';
process.env.SCORE_SIGNING_SECRET = '0123456789abcdef0123456789abcdef0123456789';
test('normalizzazione e validazione nickname', () => {
 assert.equal(normalizedName('  Federica   R. '),'Federica R.');
 assert.throws(()=>normalizedName('<script>'));
});
test('token firmato non alterabile',()=>{
 const t=makeTicket('Gabriele');assert.equal(verifyTicket(t).nickname,'Gabriele');
 assert.throws(()=>verifyTicket(t.slice(0,-1)+'0'));
});
test('risultato valido e controlli punteggio',()=>{
 const p={nickname:'Gabriele',issued:Date.now()-5000};
 const r={score:275,mistakes:1,remaining:30,victory:false,cards:[2,0,0,0,0,0,0,0]};
 assert.equal(validateResult(r,p).score,275);
 assert.throws(()=>validateResult({...r,score:400},p));
 assert.throws(()=>validateResult({...r,victory:true},p));
});
test('classifica tiene migliore risultato e separa settimana',()=>{
 const recent=new Date().toISOString();const old=new Date(Date.now()-10*86400000).toISOString();
 const records=[{name:'Gabriele',score:100,remaining:5,playedAt:recent},{name:'gabriele',score:300,remaining:1,playedAt:old},{name:'Simone',score:200,remaining:5,playedAt:recent}];
 assert.equal(rankings(records,'all')[0].score,300);
 assert.equal(rankings(records,'week')[0].name,'Simone');
});
