# AGENTS.md: regole per gli agent AI

Queste regole valgono per **qualsiasi agent AI** che lavora su questo repository
(Claude Code, Codex, Cursor, Copilot…). Sono vincolanti: in caso di dubbio
**fermati e chiedi all'utente**. Non scegliere a caso tra due interpretazioni.

## Il flusso in breve

```
(0) repository configurato? → main aggiornato → branch feature/<nome> → commit
  → lint + test → push → deploy automatico su Vercel TEST → Pull Request
  → validazione dell'utente → (ok esplicito) merge squash su main
  → (ok esplicito) PR di release + tag vX.Y.Z + GitHub Release
  → deploy automatico su Vercel PRODUZIONE
```

Nei comandi, `{owner}/{repo}` va lasciato così: `gh api` lo sostituisce da
solo con il repository corrente.

## 0. Prima di iniziare: il repository è configurato?

Alla **prima sessione** su un repository, e ogni volta che un deploy fallisce
con `Secrets mancanti` o `Project not found`, controlla la configurazione.
Il modo più rapido è:

```bash
npm run doctor     # solo lettura: segnala cosa manca, non modifica nulla
```

Gli stessi controlli, uno per uno:

```bash
gh auth status                                                  # gh autenticato?
gh secret list                                                  # 4 secrets VERCEL_* presenti?
gh api repos/{owner}/{repo}/environments --jq '.environments[].name'   # test, production?
gh api repos/{owner}/{repo}/rulesets --jq '.[].name'            # protezione di main?
```

Secrets attesi: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_TEST`,
`VERCEL_PROJECT_ID_PROD`. Se `gh secret list` o `rulesets` rispondono con un
errore di permessi, non sei amministratore: chiedi all'utente di verificare lui.

Se la **creazione** del ruleset risponde `403` con *Upgrade to GitHub Pro*
(repository privato con piano gratuito: la lettura invece risponde solo con
una lista vuota), la protezione di `main` non si può attivare: spiega
all'utente le tre strade del README §5.3 e **lascia scegliere lui**. Se sceglie
di proseguire senza, prosegui: le regole di questo file restano vincolanti
anche senza protezione tecnica (niente push diretti su `main`).

Se manca qualcosa, **non andare avanti con il flusso e non aggirare il
problema**. Avvia il **setup guidato**, seguendo i passi 2-5 del `README.md`:

1. Spiega all'utente cosa manca e cosa serve, in una frase per punto.
2. **Chiedi dove devono stare i progetti Vercel** (account personale o team),
   se l'utente non l'ha già detto. Con un team, usa `--scope <slug-del-team>`
   in **ogni** comando `vercel` (`project create`, `link`, `inspect`,
   `project protection`); `vercel teams ls` elenca gli slug.
3. Fai tu ciò che i tuoi strumenti già autenticati permettono, **chiedendo
   conferma prima di ogni azione**:
   - progetti Vercel, solo se `vercel whoami` risponde (l'utente ha già fatto
     `vercel login`): `vercel project create <nome>-test` e
     `vercel project create <nome>`; gli ID si leggono con
     `vercel link --yes --project <nome>` in una cartella temporanea
     (`.vercel/project.json`), poi la cartella va cancellata;
   - Deployment Protection del progetto PROD (README §2.6): controlla con
     `vercel project protection status <nome>`; se protegge anche la
     produzione, chiedi all'utente se il sito deve essere pubblico e, solo
     con il suo ok, lancia il comando del README §2.6;
   - secrets non sensibili (`VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_*`):
     `gh secret set NOME --body "<valore>"`;
   - environment, ruleset e impostazioni di merge, con i comandi del README.
4. Per i **valori segreti** (es. `VERCEL_TOKEN`) **non chiedere mai di
   incollarli in chat** e non impostarli tu. Spiega all'utente:
   - come creare il token: **Account Settings → Tokens → Create Token**, con
     *Scope* sullo **stesso team (o account) dei progetti**: un token con lo
     scope sbagliato fa fallire il deploy con `Project not found`;
   - dove salvarlo: la pagina web
     `https://github.com/<owner>/<repo>/settings/secrets/actions` (scrivi
     l'URL completo del repository corrente). In alternativa può lanciare lui
     `gh secret set VERCEL_TOKEN` nel suo terminale: avvisalo che il comando
     aspetta l'input senza mostrarlo, quindi sembra bloccato.

   Quando l'utente dice di averlo fatto, **verifica la data** prima di
   rilanciare qualcosa:
   ```bash
   gh secret list --json name,updatedAt --jq '.[] | select(.name=="VERCEL_TOKEN") | .updatedAt'
   ```
   Se la data non è di pochi minuti fa, il secret non è stato salvato: dillo
   all'utente invece di rilanciare. Se l'utente incolla comunque un segreto in
   chat, non usarlo: digli di revocarlo e crearne uno nuovo.
5. Alla fine ripeti i controlli (`npm run doctor`) e riassumi cosa è
   configurato e cosa no.

Il setup guidato non autorizza deploy manuali: anche a setup incompleto, il
deploy lo fanno solo i workflow.

## 1. Si parte sempre da `main` aggiornato

```bash
git switch main
git pull --ff-only origin main
```

Se `git status` mostra modifiche non committate che non hai fatto tu, **non
toccarle**: chiedi all'utente cosa farne.

## 2. Un branch per ogni modifica

| Tipo di lavoro | Nome del branch |
|---|---|
| Nuova funzionalità | `feature/<nome-breve>` |
| Correzione di un bug | `fix/<nome-breve>` |
| Preparazione di una release (solo `CHANGELOG.md`, vedi §8) | `release/vX.Y.Z` |

- `<nome-breve>`: minuscole, parole separate da `-` (es. `feature/login-google`).
- Un branch = un argomento. Non mescolare modifiche non collegate.
- Documentazione, manutenzione e CI usano `fix/<nome-breve>` (il tipo vero sta
  nel commit: `docs:`, `chore:`, `ci:`).

```bash
git switch -c feature/<nome-breve>
```

## 3. Commit: Conventional Commits

Formato: `<tipo>(<ambito opzionale>): <descrizione all'imperativo>`

| Tipo | Quando |
|---|---|
| `feat:` | nuova funzionalità (→ versione MINOR) |
| `fix:` | correzione di bug (→ versione PATCH) |
| `docs:` | solo documentazione |
| `refactor:` | modifica del codice senza cambiare il comportamento |
| `test:` | aggiunta o modifica di test |
| `chore:` | manutenzione, dipendenze, configurazione |
| `ci:` | workflow GitHub Actions |
| `perf:` / `style:` / `build:` | prestazioni / formattazione / build |

Una modifica incompatibile si segnala con `!` (`feat!: …`) o con un footer
`BREAKING CHANGE: …` (→ versione MAJOR).

Esempi: `feat(auth): aggiungi login con Google`, `fix: correggi il totale del carrello`.

## 4. Prima di ogni push: lint, test e CHANGELOG

```bash
npm run check      # lint + typecheck + test
```

- Se qualcosa fallisce **non pushare**: correggi.
- Per ogni modifica di comportamento aggiungi o aggiorna un test.
- Se la modifica è visibile all'utente (`feat`, `fix`, breaking change),
  aggiungi una riga in `CHANGELOG.md` sotto **`## [Non rilasciato]`**, nella
  sottosezione giusta (Aggiunto, Modificato, Corretto, Rimosso, Sicurezza…).
  Il CHANGELOG si aggiorna **sempre nella stessa PR della modifica**, mai con
  un push su `main`.

## 5. Push → deploy automatico su Vercel TEST

```bash
git push -u origin feature/<nome-breve>
```

Il push su `feature/**` o `fix/**` avvia il workflow **Deploy TEST**: prima la
CI, poi il deploy sul progetto Vercel di **TEST**. Segui l'esecuzione:

```bash
gh run list --branch "$(git branch --show-current)" --limit 3
gh run watch <id-run> --exit-status
```

Quando il deploy è finito, **recupera l'URL del deploy di TEST** per l'ultimo commit:

```bash
dep=$(gh api "repos/{owner}/{repo}/deployments?environment=test&sha=$(git rev-parse HEAD)&per_page=1" --jq '.[0].id')
gh api "repos/{owner}/{repo}/deployments/$dep/statuses" --jq '.[0].environment_url'
```

Se la PR è già aperta, il workflow pubblica lo stesso URL anche come commento
(`gh pr view --comments`).

Se il deploy fallisce:

- con `Secrets mancanti` → torna al §0 (setup guidato);
- con `Project not found` → quasi sempre il token ha lo scope sbagliato
  (account invece del team): §0 punto 4, poi `gh run rerun <id-run> --failed`;
- per un errore di build o di test → correggi e ripusha;
- per un errore che non capisci → fermati, mostra all'utente l'errore
  (`gh run view <id-run> --log-failed`) e chiedi.

## 6. Pull Request verso `main`

```bash
gh pr create --base main --fill
```

- Compila il template della PR: cosa cambia, come testare, **link al deploy di
  TEST** (l'URL del §5).
- Lascia **non spuntata** la casella "Validato dall'utente": la spunta l'utente.
- Comunica all'utente il link al deploy di TEST e chiedigli di verificarlo.
- A ogni nuovo push il workflow aggiorna lo stesso commento con il nuovo URL.

## 7. Merge: solo dopo la validazione esplicita dell'utente

Il merge si fa **solo** quando l'utente ha scritto chiaramente che la modifica
va bene (es. "ok, mergia"). Prima di farlo **fermati e chiedi conferma**.

Dopo l'ok:

```bash
gh pr checks <numero> --watch                    # CI verde?
gh pr merge <numero> --squash --delete-branch
```

Se il merge viene rifiutato perché il branch non è aggiornato rispetto a `main`
(la protezione lo richiede):

```bash
gh pr update-branch <numero>
gh pr checks <numero> --watch
gh pr merge <numero> --squash --delete-branch
```

Se l'aggiornamento crea **conflitti**, risolvili in locale (`git merge
origin/main` sul branch), riesegui `npm run check`, ripusha e **richiedi la
validazione all'utente**: il deploy di TEST è cambiato.

Il messaggio dello squash deve essere un Conventional Commit (di solito il titolo della PR).

## 8. Release: versione, PR di release, tag e GitHub Release

Una release si fa solo su richiesta o con l'ok esplicito dell'utente.

**8.1 Calcola la versione e chiedi conferma.**

```bash
gh release list --limit 1                         # ultima release
git fetch --tags && git describe --tags --abbrev=0   # ultimo tag
```

- Nessun tag esistente → la prima versione è **`v0.1.0`**.
- Altrimenti, guardando le voci sotto `[Non rilasciato]` e i commit dall'ultimo tag:
  - solo `fix:` → PATCH (v1.2.3 → v1.2.4)
  - almeno un `feat:` → MINOR (v1.2.3 → v1.3.0)
  - almeno un breaking change → MAJOR (v1.2.3 → v2.0.0);
    finché la versione è `0.x`, un breaking change aumenta la MINOR (v0.4.1 → v0.5.0).

Proponi all'utente la versione e il riepilogo delle modifiche, e **aspetta l'ok**.

**8.2 PR di release** (solo `CHANGELOG.md`):

```bash
git switch main && git pull --ff-only origin main
git switch -c release/vX.Y.Z
```

In `CHANGELOG.md` rinomina `## [Non rilasciato]` in `## [X.Y.Z] - AAAA-MM-GG`
(data di oggi), aggiungi sopra una nuova `## [Non rilasciato]` vuota e aggiorna
i link di confronto in fondo al file. Poi:

```bash
git commit -am "chore(release): vX.Y.Z"
git push -u origin release/vX.Y.Z
gh pr create --base main --fill
gh pr checks --watch
gh pr merge --squash --delete-branch
```

L'ok alla release dell'utente **copre il merge di questa PR**, perché cambia
solo `CHANGELOG.md`. Se nella PR serve altro, fermati e chiedi. I branch
`release/*` non fanno deploy di TEST.

**8.3 Tag e GitHub Release sul commit di `main`:**

```bash
git switch main && git pull --ff-only origin main
gh release create vX.Y.Z --target main --title "vX.Y.Z" --notes-file <(awk '/^## \[X.Y.Z\]/{f=1;next} /^## \[/{f=0} f' CHANGELOG.md)
```

`gh release create` crea sia il tag sia la Release, usando come note la sezione
della versione nel CHANGELOG. Controlla che le note non siano vuote; se lo
sono, usa `--generate-notes`.

## 9. Il tag avvia il deploy su Vercel PRODUZIONE

Il push del tag `v*` avvia il workflow **Deploy PROD**, che:

1. verifica che il tag sia SemVer e che il commit sia su `main`;
2. riesegue la CI;
3. aspetta l'eventuale approvazione dell'environment `production`: in quel
   caso **avvisa l'utente** che deve approvare il deploy su GitHub (Actions →
   esecuzione → *Review deployments*). Non puoi approvarlo tu;
4. fa il deploy sul progetto Vercel di **PRODUZIONE**.

```bash
gh run list --workflow deploy-prod.yml --limit 1
gh run watch <id-run> --exit-status
```

Riporta all'utente l'esito e l'URL (nel riepilogo del job o con il comando
del §5, usando `environment=production`). Quello è l'URL del singolo deploy:
per l'**URL stabile** leggi gli alias, senza dare per scontato
`<nome>.vercel.app` (può appartenere a un altro progetto):

```bash
vercel inspect <url-del-deploy> --scope <slug-del-team>    # sezione "Aliases"
```

Al primo deploy di produzione apri l'URL stabile (es. `curl -sI <url>`): se
risponde con un redirect al login di Vercel, la produzione è protetta (§0,
Deployment Protection) e va detto all'utente.

Se il deploy fallisce **non ritentare e non cancellare il tag**: mostra
l'errore e chiedi.

## Divieti

- ❌ **Niente push diretti su `main`**: ogni modifica passa da branch + PR.
- ❌ **Niente merge senza la validazione esplicita** dell'utente (eccezione: la
  PR di release del §8.2, coperta dall'ok alla release).
- ❌ **Niente tag né deploy in produzione senza un "ok" esplicito** dell'utente.
- ❌ **Niente deploy manuali** con `vercel deploy`, `vercel --prod` o dalla
  dashboard: il deploy lo fanno solo i workflow, anche durante il setup.
- ❌ **Niente segreti nel codice, nei commit, nei log o in chat**: token,
  password e chiavi vanno in GitHub Secrets o nelle variabili d'ambiente di
  Vercel. Non chiedere mai all'utente di incollare un segreto. Nuove variabili
  si documentano in `.env.example` con valori finti.
- ❌ Niente `git push --force` su branch condivisi, niente riscrittura della storia di `main`.
- ❌ Non cancellare né spostare tag già pubblicati.
- ❌ Non disattivare test, lint o controlli della CI per far passare una build.
- ❌ Non modificare i workflow in `.github/workflows/`, la protezione dei
  branch o gli environment senza richiesta esplicita (eccezione: il setup
  guidato del §0, con conferma per ogni azione).

## Quando fermarsi e chiedere

L'agent **si ferma e chiede conferma** all'utente:

1. **prima di ogni azione del setup guidato** (§0);
2. **prima del merge** della PR;
3. **prima di avviare una release**, proponendo la versione (§8.1);
4. **prima di qualsiasi azione che porti in produzione**;
5. quando la CI o il deploy falliscono per motivi non chiari;
6. quando una richiesta è in conflitto con queste regole, o quando una regola
   si può leggere in due modi.

Una conferma vale per l'azione per cui è stata data: un "ok" al merge non è un
"ok" alla release.

## Comandi utili

| Cosa | Comando |
|---|---|
| Avvio in locale | `npm run dev` |
| Tutti i controlli | `npm run check` |
| Configurazione del repository | `npm run doctor` |
| Build di produzione locale | `npm run build` |
| Stato dei workflow | `gh run list` / `gh run watch <id> --exit-status` |
| Log di un job fallito | `gh run view <id> --log-failed` |
| PR del branch corrente | `gh pr view` / `gh pr checks --watch` |
| Ultima versione | `gh release list --limit 1` |
