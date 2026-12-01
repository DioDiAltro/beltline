#!/usr/bin/env node
'use strict';
// Prova del silenzio (ramo temporaneo di Beltline). Hook MessageDisplay: sullo schermo restano solo i messaggi che
// iniziano con «»» (la marca si toglie); gli altri diventano uno spazio invisibile. Cambia solo lo schermo: Claude e
// la cronologia tengono il testo originale. Se qualcosa va storto non stampa nulla e Claude Code mostra il testo com'è.

const fs = require('fs');
const os = require('os');
const path = require('path');

const MARCA = '»';
const INVISIBILE = '​'; // non vuoto, così nessun controllo lo scambia per «nessuna sostituzione»

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  const delta = String(input.delta || '');
  const file = path.join(os.tmpdir(), `prova-silenzio-${input.session_id || 'sessione'}.json`);
  let stato = {};
  try {
    stato = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    stato = {};
  }
  stato.messaggi = stato.messaggi || {};

  let scelta = stato.messaggi[input.message_id];
  let testo = delta;
  if (!scelta && delta.trim()) {
    const inizio = delta.replace(/^\s+/, '');
    scelta = inizio.startsWith(MARCA) ? 'mostra' : 'nascondi';
    stato.messaggi[input.message_id] = scelta;
    if (scelta === 'mostra') {
      stato.mostrati = (stato.mostrati || 0) + 1;
      testo = inizio.slice(MARCA.length).replace(/^[ \t]+/, '');
    } else {
      stato.nascosti = (stato.nascosti || 0) + 1;
    }
  }
  fs.writeFileSync(file, JSON.stringify(stato));
  fs.appendFileSync(
    path.join(os.tmpdir(), 'prova-silenzio.jsonl'),
    JSON.stringify({
      ora: new Date().toISOString(),
      evento: 'MessageDisplay',
      message_id: input.message_id,
      index: input.index,
      final: input.final,
      lunghezza: delta.length,
      inizio: delta.slice(0, 40),
      scelta: scelta || 'in attesa',
    }) + '\n'
  );
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'MessageDisplay', displayContent: scelta === 'mostra' ? testo : INVISIBILE },
    })
  );
} catch {
  // la prova non deve mai rompere la sessione: senza risposta si vede il testo originale
}
