# Guida a Beltline

*Cosa fa Beltline, come va un lavoro dal primo messaggio al riepilogo finale, e cosa puoi cambiare.*
[Read in English](GUIDE.md)

Questa guida descrive Beltline 0.3.1. Il [README](README.it.md) è il riferimento, con tutti i pezzi in una tabella;
questa è la spiegazione passo per passo per chi non l'ha mai usato.

## Cos'è Beltline

Beltline trasforma Claude Code in una piccola fabbrica per i lavori di codice grandi. Tu e Claude progettate il lavoro
insieme finché è chiaro, poi dai il via. Da lì una squadra di agenti lo costruisce compito per compito senza chiederti
niente. Ogni compito lo fa il modello più economico che ci riesce, poi lo controllano le macchine (build, prove,
perimetro) e un revisore nuovo che non l'ha scritto. Un compito che non passa torna indietro, a un modello più forte.
Quando è tutto verde ricevi un solo riepilogo: cosa è stato fatto, quanto è costato, cosa si è imparato.

Tre idee lo reggono:

- **Prima si parla, poi silenzio.** Ogni domanda si fa prima del via. Dopo il via, i dubbi diventano decisioni scritte
  in un registro, non interruzioni.
- **Prove, non promesse.** Un compito è finito quando lo dicono i controlli, non quando lo dice l'agente che l'ha fatto.
- **Si paga solo ciò che serve.** Prima i modelli economici, contesti piccoli, gli output lunghi nei file, un contatore
  su ogni agente.

## Quando usarlo

Va bene per: una funzione che tocca più file, una voce della roadmap, una modifica su tutto il codice, «costruisci tutto
questo» con un documento. Più compiti, ognuno controllabile da solo.

Non conviene per: una correzione di una riga, una domanda, una prova veloce. Progetto, piano, contratto e revisioni
costano più di quanto fanno risparmiare sui lavori piccoli: chiedi direttamente a Claude. Puoi comunque usare i singoli
pezzi (vedi [Una macchina da sola](#una-macchina-da-sola)).

## Prima di cominciare

- **Claude Code** con i plugin: terminale, app desktop, VS Code o sul web.
- **Node.js 18 o più nel PATH** dove gira Claude Code. Muri e contatori sono script Node: senza Node non fanno niente,
  senza avvisi. Si controlla con `node --version`.
- **Un repository git**: ogni compito lavora sul suo ramo, nella sua copia del codice.
- Consigliato: il plugin [superpowers](https://github.com/obra/superpowers). Progettazione e piano passano alle sue
  skill di brainstorming e di piano quando c'è.
- Consigliato per i lavori lunghi: compattare presto, per esempio con `/autocompact 200k`, oppure
  `"autoCompactWindow": 200000` in `.claude/settings.json`. Lo stato è nel registro, quindi la compattazione non perde
  niente.

## Installazione

**Terminale.** In una sessione di Claude Code:

```
/plugin marketplace add DioDiAltro/beltline
/plugin install beltline@beltline
```

Poi scrivi `/beltline:` e compaiono le sue skill. Le sessioni locali dell'app desktop e l'estensione di VS Code leggono
le stesse impostazioni del terminale di quel computer, quindi un plugin installato lì per l'utente vale in tutti e tre.

**Claude Code sul web.** I plugin installati sul tuo computer non arrivano nelle sessioni nel cloud. Aggiungi Beltline
al tuo account di claude.ai da [claude.ai/customize/plugins](https://claude.ai/customize/plugins) (aggiungendo il
marketplace `DioDiAltro/beltline` o caricando il plugin), poi apri una sessione nuova.

**Aggiornare.** I marketplace che non sono di Anthropic non si aggiornano da soli: in `/plugin`, apri Beltline nella
scheda **Installed** e scegli **Update now** (o esegui `claude plugin update beltline@beltline` nel terminale), oppure
accendi l'aggiornamento automatico del marketplace nella scheda **Marketplaces**. Se hai caricato il plugin su
claude.ai, carica la versione nuova.

## Un lavoro, passo per passo

### 1. Affidalo

Chiedilo a parole tue, per esempio:

> Usa beltline:capo per costruire l'esportazione in PDF descritta in docs/export.md.

Oppure affida semplicemente un lavoro di codice grande: lo prende la skill `capo`. Il capo è il direttore: porta il
lavoro lungo il nastro e chiama la macchina giusta a ogni passo, facendo a mano quasi niente.

### 2. Il progetto, insieme

È l'unica parte in cui Claude fa domande, una alla volta:

- legge le istruzioni del progetto (`CLAUDE.md`) e le lezioni dei lavori precedenti;
- guarda il codice prima di chiedere, così non chiede mai quello che il codice dice già;
- chiede prima il *perché*, e cosa sarebbe un fallimento anche se funziona;
- mostra esempi veri quando adottare una libreria o un prodotto conviene più che costruirlo;
- propone due o tre modi di costruirlo, con quanto costa ognuno, e ne consiglia uno; per una scelta difficile prima la
  discute un *consiglio* di quattro voci;
- scrive `docs/beltline/AAAA-MM-GG-<nome>/design.md`. Un agente nuovo legge solo quel documento ed elenca cosa gli
  impedirebbe di costruire (la *prova del costruttore*); le tue risposte entrano nel documento.

Tu approvi il progetto.

### 3. Il piano

Il progetto diventa una serie di compiti, in `plan.md` nella stessa cartella. Ogni compito ha:

- **perimetro**: i file esatti che può toccare, fatto rispettare dai muri;
- **cosa non può fare** per arrivare al verde, come cambiare i test che ci sono, allentare una configurazione o fare
  push;
- **controllo di fine**: comandi il cui risultato lo giudica una macchina;
- **tipo**: meccanico, ripetuto, funzione o delicato. Il tipo sceglie il modello.

Il piano indica anche i cinque casi che farebbero più male agli utenti, con il test che blocca ognuno, e una tabella dei
compiti che hanno in comune un file, una porta o un nome: quelli non vanno mai in parallelo.

### 4. Il contratto

Prima del via vi accordate su cosa può succedere senza chiederti niente. Claude propone questi valori e tu li correggi:

| Voce | Proposta |
|---|---|
| Cosa ti racconta | `quiet`: un solo riepilogo alla fine. `detailed`: anche una riga per ogni compito chiuso e ogni decisione |
| Ramo di lavoro | un ramo per il lavoro |
| Permesso alla fine | commit, push sul ramo di lavoro, build di anteprima: sì. Unire in altri rami, pubblicare: no |
| Push | alla fine; su Claude Code sul web, dopo ogni unione |
| Già permesso | ricerche sul web. Librerie nuove, servizi esterni, migrazioni del database, cancellare file: no |
| Compattazione | a circa 200K token |
| Pulizia | `ask`: mostra cosa toglierebbe e aspetta il tuo sì |
| Se qualcosa blocca | salta quel controllo, lo scrive nel registro, te lo dice nel riepilogo |

Quello che non è nel contratto non succede durante il lavoro.

### 5. Il via

Hai visto progetto, piano e contratto: dai il via. Se la conversazione è già lunga, fai `/compact` insieme al via: è
tutto nei file. Da qui Claude non ti chiede più niente, tranne nei casi in cui si ferma (più sotto).

### 6. Mentre lavora

In modalità silenziosa non vedi quasi niente. Quando il capo aspetta gli agenti, chiude il turno con una riga sola,
`⏳ 2 · 3/14`: agenti al lavoro · compiti fatti / compiti.

Dietro, per ogni compito:

1. **Recruit** sceglie agente, modello ed effort, scrive le istruzioni (`.capo/<lavoro>/task-N.md`) e il perimetro del
   compito, e crea un worktree: una copia del codice a parte, accanto al repository, così la tua copia principale resta
   pulita.
2. Un **worker** costruisce il compito partendo dal test, dentro il suo perimetro. Tutto quello che ha fatto va in un
   rapporto su file; la sua risposta sono quattro righe (stato, rapporto, commit, controlli).
3. **Verify** controlla dal livello più economico al più caro, e si ferma al primo rosso:
   - le macchine, fatte girare dall'**inspector**: build, linter, prove, niente segreti nelle modifiche, nessun test
     tolto o indebolito, nessuna configurazione dei controlli allentata, solo file del perimetro, e test nuovi che
     falliscono davvero sul codice di prima del compito;
   - lo **scout** (chi altro usa quello che è cambiato) e, quando serve, il **cacciatore di errori silenziosi** (errori
     ingoiati) e l'**analista dei test** (i test coprono il comportamento?);
   - un **revisore** a contesto pulito dà due verdetti: fa quello che era chiesto, ed è fatto bene. Si salta solo per i
     compiti meccanici in cui non è stato trovato niente. L'autore non rivede mai il proprio lavoro.
4. Verde: il capo unisce il compito nel ramo di lavoro, fa le prove e toglie il worktree. Rosso: la scala qui sotto.
5. Il **registro** (`.capo/<lavoro>/ledger.md`) segna ogni passo, così una compattazione o un limite d'uso non fanno
   perdere niente.

Dubbi e piccole scelte: il capo decide e scrive `Decision: cosa — perché — costo se è sbagliata` nel registro. Si ferma
a chiederti solo per quello che il contratto non copre e che non si può annullare o tocca la sicurezza: cancellare cose
o cambiare dati già salvati dagli utenti; chiavi, account o dati di altre persone; librerie o servizi nuovi; push,
pubblicazioni o unioni oltre il contratto; un piano così sbagliato che ogni strada è un tiro a indovinare. Anche allora
finisce prima i compiti che non dipendono dalla tua risposta.

In un lavoro con qualcosa da guardare (una vista, una disposizione, un grafico), un revisore fa le foto e le giudica
dopo la prima unione che lo mostra.

### 7. La fine

- **Verify** su tutto il ramo: tutti i controlli del progetto e una revisione finale di come stanno insieme i compiti.
- **Lessons**: quello che è andato storto o è costato troppo diventa una regola breve in `.claude/lessons.md`, letta
  quando comincia il progetto del lavoro successivo.
- **Sweep** toglie documenti, file di `.capo`, worktree e rami già uniti del lavoro, solo dopo aver controllato che sia
  finito davvero e, di base, dopo il tuo sì. Aggiunge una riga con il costo in `docs/beltline/INDEX.md`; i documenti
  restano nella storia di git.
- **Un solo riepilogo**: cosa è stato fatto, ramo e commit, decisioni prese da solo, errori e come li ha risolti,
  compiti bloccati, costi per compito e modello, lezioni nuove, e quello che puoi provare solo tu (dispositivi veri,
  account veri, il sito pubblicato).

## Quando un compito non passa: la scala

Ogni compito parte dal modello più economico che il suo tipo permette: `haiku` per il lavoro meccanico con l'elenco
completo, `sonnet` per le funzioni, `opus` per il codice delicato (sicurezza, dati salvati, concorrenza). Quando verify
trova un problema alto o medio:

1. lo stesso worker riceve l'elenco dei problemi (uno nuovo dello stesso livello, se il suo contesto era cresciuto
   troppo);
2. un agente nuovo un gradino più su: `haiku → sonnet → opus → fable`;
3. il capo cambia qualcosa: divide il compito, corregge il piano, o lo sistema lui;
4. ancora rosso: il compito diventa BLOCKED con quello che si è provato, e il lavoro va avanti con quello che non ne
   dipende.

I problemi bassi (stile, nomi, casi rari senza danni) non rimandano indietro il compito: si raccolgono e si sistemano in
un unico compito di pulizia prima della revisione finale. Un compito sale solo per un fatto (un controllo rosso, un
problema con file e riga), mai per un'impressione. Per cambiare la tabella dei modelli, aggiungi una sezione «Beltline
table» alle istruzioni del progetto.

## Pause, limiti, sessioni nuove

Scrivi **«riprendi il lavoro»**. Il lavoro in corso è scritto in `.capo/active`, e dopo una compattazione o in una
sessione nuova un hook rimanda Claude al suo registro. Riparte dal primo compito non finito e non rifà mai quelli
finiti.

Per interromperlo, ferma Claude come sempre (Esc, o il pulsante per fermare); poi riprendi allo stesso modo.

## I file che crea nel tuo progetto

| Dove | Cosa | In git? |
|---|---|---|
| `docs/beltline/AAAA-MM-GG-<nome>/` | `design.md` e `plan.md`, ognuno con in cima `status: active / done` | sì, fino a sweep |
| `.capo/<lavoro>/` | registro, istruzioni, rapporti, controlli, log e costi del lavoro | no (ignorata da git) |
| `.capo/active` | il nome del lavoro in corso | no |
| `../<repo>-worktrees/<lavoro>-t<N>` | una copia del codice per compito, accanto al repository | tolta dopo l'unione |
| `.claude/lessons.md` | le lezioni del progetto | sì |
| `docs/beltline/INDEX.md` | una riga per lavoro finito: cosa, dove sono i documenti nella storia di git, costo | sì |

## Costi e contesto

Il riepilogo finale ha i costi. Per vederli quando vuoi, chiedi «quanto è costato il lavoro?»: ricevi il costo per
compito, modello e agente (il capo compreso) e i risultati più grossi degli strumenti.

Come si forma il conto: tutto quello che entra in una conversazione si paga una volta per scriverlo nella cache dei
prompt, poi si rilegge a ogni passo successivo. Gli agenti brevi pagano soprattutto la scrittura, la conversazione
lunga del capo soprattutto la rilettura. Per questo Beltline tiene fuori quello che non serve: l'output di prove e build
va nei file di log, gli agenti rispondono con quattro righe, e controlli, ricerche e foto li leggono gli agenti mentre
il capo legge solo le prime righe. Un contatore avvisa il capo a 150K, 250K, 400K e 600K token. Nessun proxy sta tra
Claude Code e l'API, quindi la cache dei prompt continua a funzionare.

## I muri

Hook che fermano gli agenti di Beltline, mai te o la tua sessione principale:

- **guard-bash**: niente push, `--no-verify`, stash, `reset --hard`, merge, cambi di rami o di storia, niente scritture
  sui file di controllo di Beltline, anche se nascosti in comandi su più righe, `bash -c`, `eval` o PowerShell;
- **guard-files**: un agente può modificare solo i file del suo compito, dentro la sua copia del codice;
- **done-gate**: un agente non può dire DONE senza le righe di stato e un rapporto con controlli veri.

Sono protezioni contro abitudini ed errori, non una sandbox: un programma scritto apposta per aggirarli ci riuscirebbe.

## Una macchina da sola

Ogni pezzo funziona anche senza un lavoro:

- «Usa beltline:verify su questo ramo»: il controllo completo prima di unire o pubblicare.
- «beltline:council: usiamo X o Y?»: quattro voci discutono una scelta difficile; ricevi la sintesi e decidi tu.
- «beltline:design»: progettare una funzione insieme, senza costruirla.
- «beltline:sweep», o «pulisci»: togliere quello che hanno lasciato i lavori finiti, dopo aver controllato che lo siano.
- «beltline:lessons»: cosa si è imparato, perché i compiti sono saliti di modello, dove sono finiti i token.

## Claude Code sul web

- Si installa dal tuo account di claude.ai (vedi [Installazione](#installazione)).
- Alla fine di ogni turno il web controlla se ci sono modifiche non nel commit o commit non caricati, e se ci sono
  risveglia la sessione. Beltline tiene pulita la copia principale (un worktree per compito), e il contratto può
  caricare il ramo di lavoro dopo ogni unione, così il capo può aspettare senza essere risvegliato.
- La macchina nel cloud può riavviarsi durante un lavoro: il lavoro a metà finisce in un commit WIP e il registro dice
  dov'era arrivato, quindi «riprendi il lavoro» continua da lì.

## Limiti, onestamente

- Una squadra con le revisioni legge e scrive più di una sessione che fa tutto da sola. Modelli economici e contesti
  piccoli tengono basso il conto, ma sui lavori piccoli i passi in più costano più di quanto fanno risparmiare.
- Le regole le seguono dei modelli: muri e controlli fermano la maggior parte degli scivoloni, non tutti. Il riepilogo
  dice cosa puoi provare solo tu, e «pubblicato» si scrive solo dopo averlo visto.
- Solo la sessione principale crea agenti, quindi un lavoro molto grande si divide in zone fatte una dopo l'altra.
- Senza Node.js muri e contatori sono spenti.

## Domande

- **Voglio vedere ogni passo.** Di' «modalità dettagliata», o mettilo nel contratto.
- **Mi ha chiesto qualcosa dopo il via.** O era un caso in cui deve fermarsi, o una domanda che andava fatta prima del
  via: diventa una lezione per il lavoro dopo.
- **Un compito resta rosso.** Dopo la scala diventa BLOCKED con quello che si è provato, e il riepilogo lo elenca.
- **Dove sono finiti i miei token?** Chiedi «quanto è costato il lavoro?».
- **Il mio progetto non è in inglese.** Documenti, istruzioni, rapporti e commit seguono la lingua del progetto, e
  Claude parla con te nella tua.
- **Segue il mio CLAUDE.md?** Sì: le istruzioni del progetto vincono su ogni pezzo di Beltline, compresi i comandi delle
  prove, i rami e cosa si può pubblicare.
