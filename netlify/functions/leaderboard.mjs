import {getStore} from '@netlify/blobs';
import {json,bad,rankings} from './_common.mjs';
export default async function(req){
 if(req.method!=='GET')return bad('Metodo non consentito',405);
 const period=new URL(req.url).searchParams.get('period')==='week'?'week':'all';
 try{
  const store=getStore({name:'lol-office-scores-v3',consistency:'strong'});
  const {blobs}=await store.list({prefix:'score-'});
  // Suitable for a small office contest. Move to PostgreSQL for large volumes.
  if(blobs.length>3000)return bad('Archivio troppo grande: passare a un database',503);
  const rows=await Promise.all(blobs.map(({key})=>store.get(key,{type:'json',consistency:'strong'})));
  return json({period,rows:rankings(rows.filter(Boolean),period),totalGames:blobs.length});
 }catch(e){console.error('Leaderboard failure',e);return bad('Classifica temporaneamente non disponibile',503)}
}
