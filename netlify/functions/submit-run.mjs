import {getStore} from '@netlify/blobs';
import {bad,json,parseBody,verifyTicket,validateResult} from './_common.mjs';
export default async function(req){
  if(req.method!=='POST')return bad('Metodo non consentito',405);
  let record,payload;
  try{const body=await parseBody(req);payload=verifyTicket(body.ticket);record=validateResult(body,payload)}catch(e){return bad(e.message)}
  try{
    const store=getStore({name:'lol-office-scores-v3',consistency:'strong'});
    const key='score-'+payload.id;
    // Conditional one-time write: duplicate ticket submissions cannot overwrite a result.
    const {modified}=await store.setJSON(key,record,{onlyIfNew:true});
    if(!modified)return bad('Questa partita è già stata registrata',409);
    return json({saved:true,record});
  }catch(e){
    if(e.status===412||e.statusCode===412||/precondition|already exists|conflict/i.test(e.message||''))return bad('Questa partita è già stata registrata',409);
    console.error('Score storage failure',e);return bad('Errore nel salvataggio, riprova più tardi',503);
  }
}
