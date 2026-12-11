import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export const MAX_SCORE = 2200;
export const GAME_SECONDS = 60;
export const CLEAN_NAME = /^[\p{L}\p{N}][\p{L}\p{N} ._'-]{2,19}$/u;
export function normalizedName(value) {
  const name = String(value || '').trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 20 || !CLEAN_NAME.test(name)) throw new Error('Nickname: 3–20 caratteri (lettere, numeri, spazi, . _ e trattino).');
  return name;
}
export const json = (obj, status = 200) => Response.json(obj, {status, headers: {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function bad(message, status = 400) {return json({error:message}, status)}
export async function parseBody(req){
  if(Number(req.headers.get('content-length')||0)>2000)throw new Error('Richiesta troppo grande');
  const raw=await req.text();if(raw.length>2000)throw new Error('Richiesta troppo grande');return JSON.parse(raw);
}
export function secret(){const k=process.env.SCORE_SIGNING_SECRET;if(!k || k.length<32)throw new Error('SCORE_SIGNING_SECRET non configurato (minimo 32 caratteri)');return k;}
const sign = (body,key)=>createHmac('sha256',key).update(body).digest('hex');
export function makeTicket(nickname){const payload={id:randomUUID(),nickname,issued:Date.now(),version:3};const body=Buffer.from(JSON.stringify(payload)).toString('base64url');return `${body}.${sign(body,secret())}`;}
export function verifyTicket(ticket){
  if(typeof ticket!=='string'||ticket.length>1000)throw new Error('Partita non valida');
  const [body,mac,extra]=ticket.split('.');if(!body||!mac||extra||! /^[a-f0-9]{64}$/.test(mac))throw new Error('Partita non valida');
  const expected=sign(body,secret());if(!timingSafeEqual(Buffer.from(mac),Buffer.from(expected)))throw new Error('Firma della partita non valida');
  const payload=JSON.parse(Buffer.from(body,'base64url').toString('utf8'));
  if(payload.version!==3||! /^[a-f0-9-]{36}$/.test(payload.id)||Date.now()-payload.issued>15*60_000||payload.issued>Date.now()+30_000)throw new Error('Partita scaduta');
  normalizedName(payload.nickname);return payload;
}
export function validateResult(data,payload){
  const {score, mistakes, remaining, victory, cards}=data;
  if(!Number.isInteger(score)||score<0||score>MAX_SCORE||!Number.isInteger(mistakes)||mistakes<0||mistakes>6||typeof remaining!=='number'||!Number.isFinite(remaining)||remaining<0||remaining>60||typeof victory!=='boolean'||!Array.isArray(cards)||cards.length!==8||!cards.every(x=>Number.isInteger(x)&&x>=0&&x<=2))throw new Error('Risultato non valido');
  if(victory!==cards.every(x=>x===2))throw new Error('Vittoria incoerente');
  if(score>cards.reduce((sum,c)=>sum+(c>=1?100:0)+(c===2?175:0),0))throw new Error('Punteggio incoerente');
  if(Date.now()-payload.issued<3500)throw new Error('Partita troppo breve');
  return {name:payload.nickname,score,mistakes,remaining:Math.round(remaining*10)/10,victory,playedAt:new Date().toISOString()};
}
export function rankings(records,period='all'){
  const start=Date.now()-7*24*60*60*1000;
  const eligible=records.filter(r=>period!=='week'||new Date(r.playedAt).getTime()>=start);
  const best=new Map();
  for(const r of eligible){const key=r.name.toLocaleLowerCase('it-IT');const old=best.get(key);if(!old||r.score>old.score||(r.score===old.score&&r.remaining>old.remaining))best.set(key,r)}
  return [...best.values()].sort((a,b)=>b.score-a.score||b.remaining-a.remaining||a.playedAt.localeCompare(b.playedAt)).slice(0,20).map((r,i)=>({...r,rank:i+1}));
}
