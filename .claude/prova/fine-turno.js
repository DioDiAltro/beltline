#!/usr/bin/env node
'use strict';
// Prova del silenzio 2: alla fine di ogni turno segna l'evento (con i lavori in sottofondo), aspetta al massimo 4
// secondi le decisioni ancora aperte e scrive per l'utente una riga con cosa è stato nascosto o mostrato, perché e
// dopo quanto. Non blocca mai.

const c = require('./comune');

try {
  const input = c.leggiInput();
  const s = input.session_id;
  const lavori = Array.isArray(input.background_tasks)
    ? input.background_tasks.filter((t) => t && t.status === 'running').length
    : null;
  c.aggiungiEvento(s, { tipo: 'stop', bg: lavori || 0 });

  const limite = Date.now() + 4000;
  const aperte = () =>
    Object.values(c.leggiJson(s, 'in-attesa.json', {})).filter((t) => Date.now() - t < 20000).length;
  while (aperte() && Date.now() < limite) c.dorme(100);

  const fatte = c.leggiJson(s, 'decisioni.json', {});
  const riportate = c.leggiJson(s, 'riportate.json', {});
  const parti = [];
  for (const [id, m] of Object.entries(fatte)) {
    if (riportate[id]) continue;
    riportate[id] = true;
    parti.push(`«${m.inizio}…» ${m.scelta} (${m.motivo}, ${m.attesa} ms, cronologia: ${m.cronologia})`);
  }
  c.scriviJson(s, 'riportate.json', riportate);
  if (aperte()) parti.push(`${aperte()} ancora in attesa`);
  const riga = `Prova 2 · ${parti.join(' · ') || 'nessun messaggio'} · in sottofondo ${lavori === null ? 'campo assente' : lavori}`;
  process.stdout.write(JSON.stringify({ systemMessage: riga }));
} catch {
  // la prova non deve mai rompere la sessione
}
