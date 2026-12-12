# AGENTS.md: regole per gli agent AI

Queste regole valgono per **qualsiasi agent AI** che lavora su questo repository
(Claude Code, Codex, Cursor, Copilot…). Sono vincolanti: in caso di dubbio
**fermati e chiedi all'utente**.

## Il flusso in breve

```
main aggiornato → branch feature/<nome> → commit → lint + test → push
  → deploy automatico su Vercel TEST → Pull Request → validazione dell'utente
  → (ok esplicito) merge squash su main → (ok esplicito) tag vX.Y.Z + GitHub Release
  → deploy automatico su Vercel PRODUZIONE
```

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

- `<nome-breve>`: minuscole, parole separate da `-` (es. `feature/login-google`).
- Un branch = un argomento. Non mescolare modifiche non collegate.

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

## 4. Prima di ogni push: lint e test

```bash
npm run lint
npm run typecheck
npm test
```

(oppure `npm run check`, che li esegue tutti). Se qualcosa fallisce **non
pushare**: correggi. Per ogni modifica di comportamento aggiungi o aggiorna un
test.

## 5. Push → deploy automatico su Vercel TEST

```bash
git push -u origin feature/<nome-breve>
```

Il push su `feature/**` o `fix/**` avvia il workflow **Deploy TEST**: prima la
CI, poi il deploy sul progetto Vercel di **TEST**. L'URL del deploy compare:

- nel riepilogo del job su GitHub Actions;
- come commento sulla Pull Request, se è già aperta.

Controlla l'esito con `gh run list --branch feature/<nome-breve>` / `gh run watch`.

## 6. Pull Request verso `main`

```bash
gh pr create --base main --fill
```

- Compila il template della PR: cosa cambia, come testare, **link al deploy di TEST**.
- Lascia **non spuntata** la casella "Validato dall'utente": la spunta l'utente.
- Comunica all'utente il link al deploy di TEST e chiedigli di verificarlo.

## 7. Merge: solo dopo la validazione esplicita dell'utente

Il merge si fa **solo** quando l'utente ha scritto chiaramente che la modifica
va bene (es. "ok, mergia"). Prima di farlo **fermati e chiedi conferma**.

```bash
gh pr merge <numero> --squash --delete-branch
```

Il messaggio dello squash deve essere un Conventional Commit (di solito il titolo della PR).

## 8. Dopo il merge: tag SemVer e GitHub Release

Anche qui **fermati e chiedi conferma** all'utente, proponendo il numero di
versione. Regole SemVer (`vMAJOR.MINOR.PATCH`):

- `fix:` → PATCH (v1.2.3 → v1.2.4)
- `feat:` → MINOR (v1.2.3 → v1.3.0)
- breaking change → MAJOR (v1.2.3 → v2.0.0)

Dopo l'ok:

1. aggiorna `CHANGELOG.md` (sposta le voci da "Non rilasciato" alla nuova
   versione) con una PR `chore(release): vX.Y.Z` e falla mergiare con lo stesso
   flusso (oppure includi l'aggiornamento del CHANGELOG nella PR della feature);
2. crea tag e release **sul commit di `main`**:

```bash
git switch main && git pull --ff-only origin main
gh release create vX.Y.Z --target main --title "vX.Y.Z" --generate-notes
```

`gh release create` crea sia il tag sia la Release. Rileggi le note generate e,
se serve, integrale con un riepilogo comprensibile per l'utente.

## 9. Il tag avvia il deploy su Vercel PRODUZIONE

Il push del tag `v*` avvia il workflow **Deploy PROD**, che:

1. verifica che il tag sia SemVer e che il commit sia su `main`;
2. riesegue la CI;
3. aspetta l'eventuale approvazione dell'environment `production`;
4. fa il deploy sul progetto Vercel di **PRODUZIONE**.

Segui l'esecuzione (`gh run watch`) e riporta all'utente l'esito e l'URL.

## Divieti

- ❌ **Niente push diretti su `main`**: ogni modifica passa da branch + PR.
- ❌ **Niente merge senza la validazione esplicita** dell'utente.
- ❌ **Niente tag né deploy in produzione senza un "ok" esplicito** dell'utente.
- ❌ **Niente deploy manuali** con `vercel --prod` o dalla dashboard: il deploy lo fanno solo i workflow.
- ❌ **Niente segreti nel codice**: token, password e chiavi vanno in GitHub
  Secrets o nelle variabili d'ambiente di Vercel, mai nel repository né nei log.
  Nuove variabili si documentano in `.env.example` con valori finti.
- ❌ Niente `git push --force` su branch condivisi, niente riscrittura della storia di `main`.
- ❌ Non disattivare test, lint o controlli della CI per far passare una build.
- ❌ Non modificare i workflow in `.github/workflows/` né la protezione dei branch senza richiesta esplicita.

## Quando fermarsi e chiedere

L'agent **si ferma e chiede conferma** all'utente:

1. **prima del merge** della PR;
2. **prima di creare il tag** / la GitHub Release (proponendo la versione);
3. **prima di qualsiasi azione che porti in produzione**;
4. quando la CI o il deploy falliscono per motivi non chiari;
5. quando una richiesta è in conflitto con queste regole.

Una conferma vale per l'azione per cui è stata data: un "ok" al merge non è un
"ok" al tag.

## Comandi utili

| Cosa | Comando |
|---|---|
| Avvio in locale | `npm run dev` |
| Tutti i controlli | `npm run check` |
| Build di produzione locale | `npm run build` |
| Stato dei workflow | `gh run list` / `gh run watch` |
| PR del branch corrente | `gh pr view --web` |
