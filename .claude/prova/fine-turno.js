#!/usr/bin/env node
'use strict';
// Prova del silenzio (ramo temporaneo di Beltline). Hook Stop: alla fine di ogni turno una riga per l'utente con
// quanti messaggi sono stati nascosti e quanti lavori sono ancora in sottofondo. Se l'ultimo messaggio non iniziava
// con «»» (quindi è rimasto nascosto), lo mostra in quella riga. Non blocca mai.

const fs = require('fs');
const os = require('os');
const path = require('path');

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  const file = path.join(os.tmpdir(), `prova-silenzio-${input.session_id || 'sessione'}.json`);
  let stato = {};
  try {
    stato = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    stato = {};
  }

  const lavori = Array.isArray(input.background_tasks)
    ? input.background_tasks.filter((t) => t && t.status === 'running').length
    : 'campo assente';
  const ultimo = String(input.last_assistant_message || '').replace(/^\s+/, '');
  let riga = `Prova silenzio · nascosti ${stato.nascosti || 0} · mostrati ${stato.mostrati || 0} · in sottofondo ${lavori}`;
  if (ultimo && !ultimo.startsWith('»')) {
    riga += ` · l'ultimo messaggio era nascosto: «${ultimo.slice(0, 300)}${ultimo.length > 300 ? '…' : ''}»`;
  }

  fs.appendFileSync(
    path.join(os.tmpdir(), 'prova-silenzio.jsonl'),
    JSON.stringify({
      ora: new Date().toISOString(),
      evento: 'Stop',
      chiavi: Object.keys(input),
      stop_hook_active: input.stop_hook_active,
      background_tasks: input.background_tasks,
    }) + '\n'
  );
  fs.writeFileSync(file, JSON.stringify({ messaggi: stato.messaggi || {} })); // i conti ripartono a ogni turno
  process.stdout.write(JSON.stringify({ systemMessage: riga }));
} catch {
  // la prova non deve mai rompere la sessione
}
