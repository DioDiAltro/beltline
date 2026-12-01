#!/usr/bin/env node
'use strict';
// Prova del silenzio 2: segna quando comincia un turno, quando parte un comando e quando finisce. Solo la sessione
// principale. Non scrive niente su stdout, quindi non cambia nulla del comando.

const c = require('./comune');

try {
  const input = c.leggiInput();
  if (!input.agent_id && !input.agent_type) {
    const tipo = { UserPromptSubmit: 'turno', PreToolUse: 'comando', PostToolUse: 'fine-comando' }[input.hook_event_name];
    if (tipo) c.aggiungiEvento(input.session_id, { tipo, strumento: input.tool_name });
  }
} catch {
  // la prova non deve mai rompere la sessione
}
