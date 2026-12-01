'use strict';
// Prova del silenzio 2 (ramo temporaneo di Beltline): parti in comune agli hook. Gli eventi della sessione principale
// (turno, comando, fine comando, fine turno) e le decisioni su ogni messaggio stanno in file nella cartella temporanea.

const fs = require('fs');
const os = require('os');
const path = require('path');

function leggiInput() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function percorso(sessione, nome) {
  const s = String(sessione || 'sessione').replace(/[^\w-]/g, '');
  return path.join(os.tmpdir(), `prova2-${s}-${nome}`);
}

function aggiungiEvento(sessione, evento) {
  fs.appendFileSync(percorso(sessione, 'eventi.jsonl'), JSON.stringify({ t: Date.now(), ...evento }) + '\n');
}

function leggiEventi(sessione) {
  try {
    return fs
      .readFileSync(percorso(sessione, 'eventi.jsonl'), 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((r) => JSON.parse(r));
  } catch {
    return [];
  }
}

// Gli eventi del turno in corso: dopo l'ultimo «turno», o dopo una fine turno seguita da altro (un turno nuovo).
function segmento(eventi) {
  let k = -1;
  eventi.forEach((e, i) => {
    if (e.tipo === 'turno' || (e.tipo === 'stop' && i < eventi.length - 1)) k = i;
  });
  return eventi.slice(k + 1);
}

function leggiJson(sessione, nome, vuoto) {
  try {
    return JSON.parse(fs.readFileSync(percorso(sessione, nome), 'utf8'));
  } catch {
    return vuoto;
  }
}

function scriviJson(sessione, nome, dati) {
  const f = percorso(sessione, nome);
  fs.writeFileSync(f + '.tmp', JSON.stringify(dati));
  fs.renameSync(f + '.tmp', f);
}

function dorme(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

module.exports = { leggiInput, aggiungiEvento, leggiEventi, segmento, leggiJson, scriviJson, dorme };
