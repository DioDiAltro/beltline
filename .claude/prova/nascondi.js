#!/usr/bin/env node
'use strict';
// Prova del silenzio 2 (ramo temporaneo di Beltline), senza segno. Per ogni messaggio aspetta di vedere cosa succede
// dopo: se parte un comando lo nasconde; se il turno finisce senza lavori in sottofondo lo mostra; se finisce con
// lavori in sottofondo (un messaggio «aspetto…») lo nasconde. Funziona solo se Claude Code va avanti mentre questo
// hook aspetta: la prova serve a scoprirlo. Se nessun segnale arriva in tempo, mostra il messaggio.

const fs = require('fs');
const os = require('os');
const c = require('./comune');

const INVISIBILE = '​';
const ATTESA = Number(process.env.PROVA2_ATTESA || 15000);
const norma = (x) => String(x || '').replace(/\s+/g, ' ').trim();

function esci(scelta, testo) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'MessageDisplay', displayContent: scelta === 'mostrato' ? testo : INVISIBILE },
    })
  );
  process.exit(0);
}

// Nella cronologia della sessione: il messaggio con questo inizio fa parte di una risposta con un comando?
function cercaTrascrizione(tp, inizio) {
  try {
    const file = String(tp || '').replace(/^~(?=$|[\\/])/, os.homedir());
    const n = Math.min(fs.statSync(file).size, 300000);
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(n);
    fs.readSync(fd, buf, 0, n, fs.statSync(file).size - n);
    fs.closeSync(fd);
    let id = null;
    const conComando = new Set();
    for (const riga of buf.toString('utf8').split('\n')) {
      let o;
      try {
        o = JSON.parse(riga);
      } catch {
        continue;
      }
      if (o.type !== 'assistant' || !o.message) continue;
      for (const b of o.message.content || []) {
        if (b && b.type === 'tool_use') conComando.add(o.message.id);
        if (b && b.type === 'text' && norma(b.text).startsWith(inizio.slice(0, 40))) id = o.message.id;
      }
    }
    if (!id) return 'non trovato';
    return conComando.has(id) ? 'con comando' : 'senza comando';
  } catch {
    return 'non letta';
  }
}

try {
  const input = c.leggiInput();
  const s = input.session_id;
  const id = input.message_id;
  const delta = String(input.delta || '');
  const decisioni = c.leggiJson(s, 'decisioni.json', {});
  if (decisioni[id]) esci(decisioni[id].scelta, delta);
  const inizio = norma(delta).slice(0, 60);
  if (!inizio) esci('nascosto', delta);

  const t0 = Date.now();
  const attesa = c.leggiJson(s, 'in-attesa.json', {});
  attesa[id] = t0;
  c.scriviJson(s, 'in-attesa.json', attesa);

  let decisione = null;
  let trascrizione = 'non cercata';
  const primo = c.segmento(c.leggiEventi(s));
  let ultimaFine = -1;
  primo.forEach((e, i) => {
    if (e.tipo === 'fine-comando') ultimaFine = i;
  });
  if (primo.slice(ultimaFine + 1).some((e) => e.tipo === 'comando')) decisione = ['nascosto', 'comando già partito'];

  while (!decisione && Date.now() - t0 < ATTESA) {
    trascrizione = cercaTrascrizione(input.transcript_path, inizio);
    if (trascrizione === 'con comando') {
      decisione = ['nascosto', 'cronologia: comando'];
      break;
    }
    const ev = c.segmento(c.leggiEventi(s));
    if (ev.some((e) => e.tipo === 'comando' && e.t >= t0 - 50)) {
      decisione = ['nascosto', 'comando dopo'];
      break;
    }
    const ultimo = ev[ev.length - 1];
    if (ultimo && ultimo.tipo === 'stop') {
      decisione = ultimo.bg > 0 ? ['nascosto', `fine turno con ${ultimo.bg} in sottofondo`] : ['mostrato', 'fine turno'];
      break;
    }
    c.dorme(150);
  }
  if (!decisione) decisione = ['mostrato', 'tempo scaduto'];

  const fatte = c.leggiJson(s, 'decisioni.json', {});
  fatte[id] = {
    scelta: decisione[0],
    motivo: decisione[1],
    attesa: Date.now() - t0,
    inizio: inizio.slice(0, 28),
    cronologia: trascrizione,
    t: Date.now(),
  };
  c.scriviJson(s, 'decisioni.json', fatte);
  const ancora = c.leggiJson(s, 'in-attesa.json', {});
  delete ancora[id];
  c.scriviJson(s, 'in-attesa.json', ancora);
  esci(decisione[0], delta);
} catch {
  // la prova non deve mai rompere la sessione: senza risposta si vede il testo originale
}
