(()=>{
 const get=id=>document.getElementById(id),api='/.netlify/functions/';
 let ticket=null,nickname='';
 async function request(path,body){const response=await fetch(api+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});let data;try{data=await response.json()}catch{throw new Error('Risposta API non valida')}if(!response.ok)throw new Error(data.error||'Errore del server');return data;}
 async function refresh(period = 'all') {
  const table = get('leaderboard-rows');
  table.textContent = 'Caricamento classifica…';

  try {
    const { rows } = await request('leaderboard?period=' + period);
    table.replaceChildren();

    if (!rows.length) {
      table.textContent = 'Nessun punteggio registrato: puoi essere il primo!';
      return;
    }

    for (const r of rows) {
      const div = document.createElement('div');
      div.className = 'leaderboard-row';

      // Posizione e nickname
      const label = document.createElement('span');
      label.textContent =
        (r.rank <= 3
          ? ['🥇', '🥈', '🥉'][r.rank - 1]
          : r.rank + '°') + ' ' + r.name;

      // Contenitore punteggio e tempo
      const result = document.createElement('div');
      result.className = 'ranking-result';

      const score = document.createElement('strong');
      score.textContent = r.score.toLocaleString('it-IT') + ' pt';

      const detail = document.createElement('small');

      if (r.victory) {
        const seconds = Number(r.remaining || 0);
        detail.textContent =
          '🏆 Vittoria · ' +
          seconds.toLocaleString('it-IT', {
            maximumFractionDigits: 1
          }) +
          ' s rimasti';
      } else {
        detail.textContent = 'Partita non completata';
      }

      result.append(score, detail);
      div.append(label, result);
      table.append(div);
    }
  } catch (e) {
    table.textContent = e.message;
  }
}
 window.LOLLeaderboard={
  async begin(){
    const name=get('nickname').value.trim().replace(/\s+/g,' ');
    if(name.length<3||name.length>20){alert('Inserisci un nickname di 3–20 caratteri');return false}
    try{const result=await request('start-run',{nickname:name});ticket=result.ticket;nickname=name;localStorage.setItem('lol-office-nickname',name);get('online-status').textContent='Partita online: '+name;return true}
    catch(e){alert('Impossibile iniziare: '+e.message);return false}
  },
  async finish(result){if(!ticket)return;const current=ticket;ticket=null;get('online-status').textContent='Salvataggio risultato…';
   try{await request('submit-run',{ticket:current,...result});get('online-status').textContent='✅ Risultato registrato per '+nickname;}
   catch(e){get('online-status').textContent='⚠️ Risultato non registrato: '+e.message}
  },
  open(){get('leaderboard-panel').classList.remove('hidden');refresh(get('period-week').checked?'week':'all')},
  close(){get('leaderboard-panel').classList.add('hidden')}
 };
 document.addEventListener('DOMContentLoaded',()=>{
  get('nickname').value=localStorage.getItem('lol-office-nickname')||'';
  get('show-leaderboard').addEventListener('click',()=>window.LOLLeaderboard.open());
  get('close-leaderboard').addEventListener('click',()=>window.LOLLeaderboard.close());
  get('period-all').addEventListener('change',()=>refresh('all'));
  get('period-week').addEventListener('change',()=>refresh('week'));
 });
})();
