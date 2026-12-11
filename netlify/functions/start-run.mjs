import {makeTicket,normalizedName,parseBody,json,bad} from './_common.mjs';
export default async function(req){
  if(req.method!=='POST')return bad('Metodo non consentito',405);
  try{const {nickname}=await parseBody(req);return json({ticket:makeTicket(normalizedName(nickname))});}
  catch(e){if(e.message.includes('SCORE_SIGNING_SECRET')){console.error(e);return bad('Configurazione server incompleta',503)}return bad(e.message)}
}
