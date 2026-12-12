# Agentic Release Template

Scheletro di repository per lavorare, anche con agent AI, con questo flusso:

**feature branch → deploy su Vercel di TEST → validazione dell'utente → merge →
tag di release → deploy su Vercel di PRODUZIONE**

Contiene già regole per gli agent ([`AGENTS.md`](AGENTS.md)), workflow GitHub
Actions, template per PR e issue e una piccola app Next.js con un test Vitest
per verificare che il flusso funzioni dall'inizio alla fine.

> **Usi un coding agent (Claude Code, Codex, Cursor…)?** Parti da
> [Partire con un coding agent](#partire-con-un-coding-agent): prerequisiti,
> prompt da incollare e l'unico passo che devi fare tu a mano.

---

## Indice

1. [Partire con un coding agent](#partire-con-un-coding-agent)
2. [Il flusso](#il-flusso)
3. [Cosa c'è dentro](#cosa-cè-dentro)
4. [Creare un nuovo progetto dal template](#1-creare-un-nuovo-progetto-dal-template)
5. [Configurare i due progetti Vercel](#2-configurare-i-due-progetti-vercel)
6. [Secrets GitHub](#3-secrets-github)
7. [Environment GitHub (test e production)](#4-environment-github-test-e-production)
8. [Proteggere `main`](#5-proteggere-main)
9. [Il flusso passo per passo](#il-flusso-passo-per-passo)
10. [Sviluppo in locale](#sviluppo-in-locale)
11. [Problemi frequenti al primo setup](#problemi-frequenti-al-primo-setup)
12. [Domande frequenti](#domande-frequenti)

---

## Partire con un coding agent

Con un coding agent quasi tutto il setup lo fa l'agent, seguendo
[`AGENTS.md`](AGENTS.md) e chiedendoti conferma a ogni passo. Tu prepari gli
strumenti, crei il token Vercel e validi le modifiche.

### Prerequisiti (una volta per computer)

| Cosa | Come verificarlo | Se manca |
|---|---|---|
| Account GitHub | `gh auth status` | [github.com/signup](https://github.com/signup) |
| GitHub CLI autenticata | `gh auth status` | `brew install gh` (o [cli.github.com](https://cli.github.com)), poi `gh auth login` |
| Account Vercel | `vercel whoami` | [vercel.com/signup](https://vercel.com/signup) |
| Vercel CLI autenticata | `vercel whoami` | `npm install --global vercel`, poi `vercel login` |
| Node 24 o successivo | `node --version` | `nvm install 24` (il repository ha `.nvmrc`) |
| Un coding agent | — | Claude Code legge `CLAUDE.md`; gli altri leggono `AGENTS.md` |

Decidi anche **dove staranno i progetti Vercel**: nell'account personale o in
un team. Ti servirà per il token (vedi sotto) e per il prompt.

### 1. Crea il repository e aprilo con l'agent

```bash
gh repo create mio-progetto --template nluninja/agentic-release-template --private --clone
cd mio-progetto
npm install
```

Poi avvia l'agent nella cartella del progetto.

### 2. Incolla questo prompt

Sostituisci i valori tra `< >`:

```text
Leggi AGENTS.md. Questo repository è stato appena creato dal template.
Esegui `npm run doctor` e poi il setup guidato del §0, chiedendomi conferma
prima di ogni azione.
- Nome del progetto: <mio-progetto>
- Progetti Vercel nel team: <slug-del-team> (oppure: nel mio account personale)
- Il repository è <privato | pubblico>
Per VERCEL_TOKEN dimmi tu come crearlo e dove salvarlo: non te lo incollo in chat.
Finito il setup, personalizza il template (checklist "Personalizzare il
template" del README) in un branch fix/personalizza-template e apri la PR.
```

### 3. L'unico passo che fai tu a mano: il token Vercel

L'agent non deve mai vedere il token, quindi lo crei e lo salvi tu:

1. Su Vercel: **Account Settings → Tokens → Create Token**. In **Scope**
   scegli **lo stesso team dei progetti** (o il tuo account, se i progetti
   sono lì). Lo scope non si può cambiare dopo: se sbagli, crea un token nuovo.
2. Salvalo nel secret `VERCEL_TOKEN` dalla pagina web del repository:
   `https://github.com/<owner>/<repo>/settings/secrets/actions` → **New
   repository secret** (o la matita accanto, se esiste già).
3. Scrivi all'agent "fatto": controllerà la data di aggiornamento del secret
   e rilancerà il deploy.

Se il token finisce per sbaglio in chat, in un file o in un log, **revocalo
subito** su Vercel e creane uno nuovo.

### 4. Cosa aspettarti poi

- L'agent crea i due progetti Vercel, imposta gli altri secrets, gli
  environment e la protezione di `main`, chiedendoti conferma ogni volta.
- A ogni modifica ti dà un **link al deploy di TEST**: aprilo e provalo.
  Quando va bene, scrivi esplicitamente "ok, mergia".
- Per andare in produzione scrivi "ok, rilascia": l'agent propone la versione,
  aspetta il tuo ok, crea la release e il workflow pubblica in produzione.
- Il primo deploy di produzione può avere un URL diverso da
  `<nome>.vercel.app` (vedi [2.7](#27-url-di-produzione)).

Se qualcosa si blocca, guarda [Problemi frequenti al primo setup](#problemi-frequenti-al-primo-setup).

### Rendere le regole obbligatorie per Claude Code

Il template include [`.claude/settings.json`](.claude/settings.json) e
l'hook [`.claude/hooks/guard.ts`](.claude/hooks/guard.ts). Le regole di
`AGENTS.md` non restano solo scritte, le applica Claude Code:

- **blocca** `vercel deploy`/`--prod`, i push su `main`, i force push, la
  cancellazione o lo spostamento dei tag e `gh secret set VERCEL_TOKEN`;
- **chiede sempre la tua conferma** prima di `gh pr merge` e `gh release create`;
- consente senza chiedere i comandi di routine (`npm run check`, `gh run …`,
  `gh pr view` …).

Gli altri agent ignorano questi file: per loro valgono le regole di `AGENTS.md`.
Le preferenze personali vanno in `.claude/settings.local.json`, che non viene
versionato.

### Personalizzare il template

Una volta per progetto, in un branch `fix/personalizza-template`:

- [ ] `name` in `package.json` e `package-lock.json`: `npm pkg set name=<mio-progetto> && npm install --package-lock-only`
- [ ] titolo e descrizione in `app/layout.tsx`
- [ ] intro di `README.md`: cosa fa il progetto (le sezioni di setup si possono tenere)
- [ ] `CHANGELOG.md`: togli le voci del template sotto `[Non rilasciato]` e
      metti `<owner>/<repo>` nei link di confronto
- [ ] l'app di esempio (`app/`, `lib/greeting.ts`, `tests/greeting.test.ts`):
      sostituiscila con la tua, mantenendo gli script `lint`, `typecheck`, `test` e `build`
- [ ] `framework` in `vercel.json`, se non usi Next.js
- [ ] `.env.example` con le variabili del tuo progetto (valori finti)

`npm run doctor` segnala se `package.json` ha ancora il nome del template.

---

## Il flusso

```mermaid
flowchart TD
    A[main aggiornato] -->|git switch -c feature/nome| B[Branch feature/* o fix/*]
    B --> C[Commit Conventional Commits]
    C --> D{lint + typecheck + test<br/>in locale}
    D -->|falliscono| C
    D -->|ok| E[git push]
    E --> F[[GitHub Actions: CI]]
    F -->|verde| G[[Deploy su Vercel TEST]]
    G --> H[Pull Request verso main<br/>con link al deploy di TEST]
    H --> I{L'utente valida<br/>sul deploy di TEST?}
    I -->|no: correzioni| C
    I -->|sì, ok esplicito| J[Merge squash su main]
    J --> K{Ok esplicito<br/>alla release?}
    K -->|sì| L[Tag vX.Y.Z + GitHub Release]
    L --> M[[CI + controlli sul tag]]
    M --> N{Approvazione<br/>environment production}
    N -->|approvato| O[[Deploy su Vercel PRODUZIONE]]
```

| Evento | Workflow | Cosa succede |
|---|---|---|
| Push su `feature/**` o `fix/**` | `deploy-test.yml` | CI, poi deploy preview sul progetto Vercel **TEST** |
| PR verso `main` | `ci.yml` | CI (check `verify`, obbligatorio per il merge) |
| Push di un tag `v*` | `deploy-prod.yml` | verifica tag SemVer e commit su `main`, CI, approvazione, deploy sul progetto Vercel **PROD** |

---

## Cosa c'è dentro

```
.
├── AGENTS.md                      # regole per gli agent AI
├── CLAUDE.md                      # importa AGENTS.md (per Claude Code)
├── CHANGELOG.md                   # Keep a Changelog + SemVer
├── .env.example                   # variabili d'ambiente documentate (valori finti)
├── vercel.json                    # disattiva l'auto-deploy Git di Vercel
├── scripts/doctor.ts              # npm run doctor: controlla la configurazione
├── .claude/                       # permessi e hook per Claude Code (facoltativo)
├── app/                           # app Next.js di esempio (App Router)
├── lib/greeting.ts                # logica di esempio
├── tests/greeting.test.ts         # test Vitest
└── .github/
    ├── workflows/
    │   ├── ci.yml                 # lint + typecheck + test + build
    │   ├── deploy-test.yml        # feature/** e fix/** → Vercel TEST
    │   └── deploy-prod.yml        # tag v* → Vercel PROD
    ├── pull_request_template.md
    └── ISSUE_TEMPLATE/            # feature e bug
```

Stack: Node 24, npm, Next.js (App Router, TypeScript), ESLint, Vitest, Vercel CLI.

---

## 1. Creare un nuovo progetto dal template

Dalla pagina GitHub del template: **Use this template → Create a new repository**.
Oppure da terminale:

```bash
gh repo create mio-progetto --template nluninja/agentic-release-template --private --clone
cd mio-progetto
npm install
```

Poi:

- segui la checklist [Personalizzare il template](#personalizzare-il-template);
- quando hai finito i passi 2-5, lancia `npm run doctor` per verificare la configurazione.

> Le impostazioni del repository (secrets, environment, protezione dei branch)
> **non** vengono copiate dal template: vanno configurate per ogni nuovo
> progetto seguendo i passi 2-5.

---

## 2. Configurare i due progetti Vercel

Servono **due progetti Vercel distinti**, così test e produzione hanno URL,
variabili d'ambiente e accessi separati:

| Progetto | Esempio di nome | Usato da |
|---|---|---|
| TEST | `mio-progetto-test` | push su `feature/**` e `fix/**` (deploy *preview*) |
| PROD | `mio-progetto` | tag `v*` (deploy *production*) |

### 2.1 Crea i progetti senza collegarli a Git

Il deploy lo fa **solo GitHub Actions** tramite la Vercel CLI, quindi i progetti
non vanno collegati al repository (altrimenti Vercel deploierebbe da solo ogni
push, saltando CI e validazione).

```bash
npm install --global vercel
vercel login
vercel project create mio-progetto-test
vercel project create mio-progetto
```

Se lavori in un team Vercel, aggiungi `--scope <slug-del-team>` a **tutti** i
comandi `vercel` (anche `link`, `inspect` e `project protection`); lo slug è
quello nell'URL della dashboard, `vercel.com/<slug-del-team>`. Senza
`--scope` la CLI usa il tuo account personale e non trova i progetti del team.

> Il nome `mio-progetto` diventa anche il sottodominio `mio-progetto.vercel.app`
> solo se è libero: vedi [2.7](#27-url-di-produzione).

In alternativa, dalla dashboard: **Add New… → Project**, ma **non** importare
il repository Git.

### 2.2 Disattiva l'auto-deploy Git

Se un progetto è già collegato al repository (per esempio perché l'hai creato
importandolo):

- **Settings → Git → Disconnect** per scollegarlo, oppure
- lascia attivo il file [`vercel.json`](vercel.json) del template, che contiene
  `"git": { "deploymentEnabled": false }` e blocca i deploy automatici da Git.

Così l'unica strada verso Vercel resta GitHub Actions.

### 2.3 Recupera gli ID

Ti servono l'ID dell'organizzazione (account o team) e l'ID di ciascun progetto.

Da terminale, in una cartella vuota:

```bash
vercel link --yes --project mio-progetto-test --scope <slug-del-team> && cat .vercel/project.json
vercel link --yes --project mio-progetto --scope <slug-del-team> && cat .vercel/project.json
```

Ogni `project.json` contiene `orgId` (uguale per entrambi) e `projectId`. Poi
cancella la cartella `.vercel`.

Dalla dashboard: **Project → Settings → General → Project ID**; l'ID del team è
in **Team Settings → General → Team ID**.

### 2.4 Crea un token

**Account Settings → Tokens → Create Token**, con una scadenza e con *Scope*
sullo **stesso team (o account) in cui hai creato i progetti**. Il token si
vede una sola volta: copialo direttamente nel secret `VERCEL_TOKEN` (passo 3).

> ⚠️ **Lo scope conta.** Un token con scope sull'account personale non vede i
> progetti di un team: il deploy fallisce con `Error: Project not found`, anche
> se `VERCEL_ORG_ID` e gli ID dei progetti sono giusti. Lo scope non si può
> cambiare dopo la creazione: crea un nuovo token con lo scope giusto e
> aggiorna il secret.

### 2.5 Variabili d'ambiente dell'app

Le variabili che servono all'app (URL di API, chiavi di servizi…) si impostano
in **Vercel → Project → Settings → Environment Variables**:

- progetto **TEST** → ambiente **Preview**;
- progetto **PROD** → ambiente **Production**.

Il workflow le scarica con `vercel pull` prima della build. Documentale in
[`.env.example`](.env.example) con valori finti.

### 2.6 Chi può aprire i deploy (Deployment Protection)

Vercel protegge i deploy con **Vercel Authentication**: possono aprirli solo i
membri del team Vercel. Controlla la protezione di entrambi i progetti:

```bash
vercel project protection status mio-progetto-test --scope <slug-del-team>
vercel project protection status mio-progetto --scope <slug-del-team>
```

**Progetto PROD.** I progetti creati dalla CLI possono proteggere anche gli
URL di produzione `*.vercel.app` (*Standard Protection*): il sito risulta
online, ma chi non è nel team vede la pagina di login di Vercel. Per rendere
pubblica la produzione e lasciare protetti solo i deploy preview:

```bash
vercel project protection enable mio-progetto --vercel-authentication \
  --deployment-type preview --scope <slug-del-team>
```

Dalla dashboard: **PROD → Settings → Deployment Protection → Vercel
Authentication → Only Preview Deployments**.

**Progetto TEST.** Se chi valida non è nel team, in **TEST → Settings →
Deployment Protection** puoi usare un link condivisibile o la protezione con
password (sui piani che la prevedono), oppure disattivare la protezione solo
sul progetto TEST.

### 2.7 URL di produzione

Il dominio `<nome>.vercel.app` è unico su tutta Vercel: se è già preso, Vercel
assegna al progetto un alias diverso (per esempio `<nome>-abc.vercel.app`).
Non darlo per scontato: dopo il primo deploy di produzione leggi gli alias reali.

```bash
dep=$(gh api "repos/{owner}/{repo}/deployments?environment=production&per_page=1" --jq '.[0].id')
url=$(gh api "repos/{owner}/{repo}/deployments/$dep/statuses" --jq '.[0].environment_url')
vercel inspect "$url" --scope <slug-del-team>     # sezione "Aliases"
```

Il primo alias della lista è l'URL stabile da comunicare. Per un indirizzo tuo,
aggiungi un dominio in **PROD → Settings → Domains**.

---

## 3. Secrets GitHub

Il modo più semplice è la pagina web del repository:
`https://github.com/<owner>/<repo>/settings/secrets/actions` (**Settings →
Secrets and variables → Actions → New repository secret**; per aggiornarne uno
esistente, la matita accanto al nome). Usala sempre per `VERCEL_TOKEN`.

| Secret | Valore |
|---|---|
| `VERCEL_TOKEN` | token creato al passo 2.4 |
| `VERCEL_ORG_ID` | `orgId` (account o team Vercel) |
| `VERCEL_PROJECT_ID_TEST` | `projectId` del progetto TEST |
| `VERCEL_PROJECT_ID_PROD` | `projectId` del progetto PROD |

Da terminale, gli ID non sono segreti e un agent può impostarli da solo:

```bash
gh secret set VERCEL_ORG_ID --body "<orgId>"
gh secret set VERCEL_PROJECT_ID_TEST --body "<projectId TEST>"
gh secret set VERCEL_PROJECT_ID_PROD --body "<projectId PROD>"
```

Per il token, se preferisci il terminale, lancia **tu** (non l'agent):

```bash
gh secret set VERCEL_TOKEN
```

Il comando mostra `? Paste your secret` e aspetta: incolla il token e premi
Invio. Non mostra nulla mentre incolli, quindi sembra bloccato ma non lo è.
Il valore non resta nella cronologia della shell.

Per controllare che un secret sia stato davvero salvato o aggiornato, guarda
la data (i valori non si possono leggere):

```bash
gh secret list                     # nome e data di aggiornamento
```

Se manca un secret, i workflow di deploy si fermano con un errore che dice
quale.

---

## 4. Environment GitHub (test e production)

I job di deploy usano due *environment* GitHub, `test` e `production`, che
vengono creati automaticamente al primo deploy. Conviene configurarli prima, in
**Settings → Environments**:

**`production`** (consigliato):

- **Required reviewers**: aggiungi te stesso o chi deve approvare i rilasci.
  Anche con il tag già creato, il deploy in produzione aspetta un clic di
  approvazione. È una seconda barriera contro tag creati per errore.
- **Deployment branches and tags → Selected branches and tags → Add rule**:
  tag `v*`.

**`test`**: nessuna regola obbligatoria. Puoi limitarlo ai branch `feature/*`
e `fix/*`.

> Gli environment con revisori obbligatori sono gratuiti sui repository
> pubblici; sui privati richiedono un piano GitHub a pagamento (Team o
> Enterprise).

Da terminale (creazione con limite ai soli tag `v*`):

```bash
gh api -X PUT repos/{owner}/{repo}/environments/production \
  -F "deployment_branch_policy[protected_branches]=false" \
  -F "deployment_branch_policy[custom_branch_policies]=true"
gh api -X POST repos/{owner}/{repo}/environments/production/deployment-branch-policies \
  -f name='v*' -f type=tag
```

I revisori si aggiungono più comodamente dall'interfaccia web.

---

## 5. Proteggere `main`

Obiettivo: nessun push diretto, merge solo via PR con CI verde, solo squash.

### 5.1 Solo squash merge

```bash
gh repo edit --enable-squash-merge --enable-merge-commit=false \
  --enable-rebase-merge=false --delete-branch-on-merge
```

### 5.2 Ruleset su `main`

**Settings → Rules → Rulesets → New branch ruleset**:

- *Target*: default branch;
- ✅ Restrict deletions;
- ✅ Block force pushes;
- ✅ Require a pull request before merging (metodo consentito: *Squash*);
- ✅ Require status checks to pass → aggiungi **`verify`** (il job della CI;
  compare nella lista dopo la prima PR) e spunta *Require branches to be up
  to date*.

Oppure, da terminale:

```bash
gh api repos/{owner}/{repo}/rulesets --method POST --input - <<'EOF'
{
  "name": "Proteggi main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false,
        "allowed_merge_methods": ["squash"]
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [{ "context": "verify" }]
      }
    }
  ]
}
EOF
```

> Se in futuro lavorerete in più persone, porta `required_approving_review_count`
> a `1`. I ruleset sono gratuiti sui repository pubblici; sui privati richiedono
> GitHub Pro, Team o Enterprise.

### 5.3 Repository privato con piano gratuito

Su un repository privato con il piano GitHub Free la creazione del ruleset
risponde con un errore `403` (*Upgrade to GitHub Pro…*), e lo stesso vale per i
revisori obbligatori dell'environment `production`. Hai tre strade:

1. **rendere pubblico il repository**, se il codice può esserlo;
2. **passare a GitHub Pro/Team**;
3. **proseguire senza protezione tecnica**: GitHub non impedisce push diretti
   su `main`, quindi valgono solo le regole di `AGENTS.md` e, con Claude Code,
   l'hook di `.claude/` che blocca i push su `main`. Configura comunque solo lo
   squash merge (5.1) e l'environment `production` limitato ai tag `v*` (passo 4).

Su un repository privato `npm run doctor` segnala l'assenza del ruleset come
avviso, non come errore (su uno pubblico è un errore).

Facoltativo: un *tag ruleset* sul pattern `v*` che limita la creazione dei tag
di release ai maintainer.

---

## Il flusso passo per passo

Le stesse regole, scritte per gli agent, sono in [`AGENTS.md`](AGENTS.md).

**1. Parti da `main` aggiornato e crea un branch**

```bash
git switch main && git pull --ff-only origin main
git switch -c feature/nuova-home      # oppure fix/<nome> per un bug
```

**2. Sviluppa e committa** con [Conventional Commits](https://www.conventionalcommits.org/it/):

```bash
git commit -m "feat: aggiungi la nuova home"
```

**3. Verifica in locale**

```bash
npm run check      # lint + typecheck + test
```

**4. Pusha: parte il deploy di TEST**

```bash
git push -u origin feature/nuova-home
```

GitHub Actions esegue la CI e, se è verde, fa il deploy sul progetto Vercel
TEST. L'URL compare nel riepilogo del job, nell'environment `test` e, se la PR
esiste, come commento della PR. Ogni nuovo push aggiorna il deploy e il
commento.

**5. Apri la Pull Request**

```bash
gh pr create --base main --fill
```

Compila il template: descrizione, come verificare, link al deploy di TEST.

**6. Validazione dell'utente**

L'utente prova la modifica sul deploy di TEST. Se va bene, spunta "Validato
dall'utente" nella PR e dà l'ok esplicito. Altrimenti si torna al passo 2
sullo stesso branch.

**7. Merge squash**

```bash
gh pr merge --squash --delete-branch
```

**8. Release: PR di release, tag SemVer e GitHub Release** (dopo un ok esplicito)

Scelta della versione: `fix` → PATCH, `feat` → MINOR, breaking change → MAJOR;
se non esiste ancora nessun tag, si parte da `v0.1.0`.

Le voci del CHANGELOG si scrivono nella PR di ogni modifica, sotto
`[Non rilasciato]`. Al momento del rilascio si apre una piccola PR che le
sposta sotto la nuova versione:

```bash
git switch main && git pull --ff-only origin main
git switch -c release/v1.3.0
# in CHANGELOG.md: [Non rilasciato] → [1.3.0] - AAAA-MM-GG
git commit -am "chore(release): v1.3.0"
git push -u origin release/v1.3.0
gh pr create --base main --fill && gh pr merge --squash --delete-branch
```

Poi tag e Release sul commit di `main`:

```bash
git switch main && git pull --ff-only origin main
gh release create v1.3.0 --target main --title "v1.3.0" --generate-notes
```

**9. Deploy di PRODUZIONE**

Il tag avvia `deploy-prod.yml`: controlla il tag e che il commit sia su `main`,
riesegue la CI, aspetta l'approvazione dell'environment `production` (se
configurata) e fa il deploy sul progetto Vercel PROD. La home dell'app di
esempio mostra ambiente e versione, così vedi subito cosa è in produzione.

---

## Sviluppo in locale

```bash
nvm use            # Node 24, da .nvmrc
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

| Script | Cosa fa |
|---|---|
| `npm run dev` | server di sviluppo |
| `npm run lint` | ESLint |
| `npm run typecheck` | controllo dei tipi TypeScript |
| `npm test` | test Vitest (una volta) |
| `npm run test:watch` | test Vitest in watch mode |
| `npm run check` | lint + typecheck + test |
| `npm run build` | build di produzione |
| `npm run doctor` | controlla strumenti, secrets, environment e protezione di `main` (non modifica nulla) |

---

## Problemi frequenti al primo setup

| Sintomo | Causa | Cosa fare |
|---|---|---|
| Deploy fallito con `Secrets mancanti: …` | uno dei 4 secrets non è impostato | passo 3; poi `gh run rerun <id> --failed` |
| Deploy fallito con `Error: Project not found` | il token ha lo scope sbagliato (account invece del team), oppure gli ID non sono dello stesso team | crea un token con lo scope del team (2.4), aggiorna il secret, rilancia |
| Deploy fallito con `The specified token is not valid` | token scaduto, revocato o copiato male | crea un nuovo token e aggiorna il secret |
| `gh secret set VERCEL_TOKEN` sembra bloccato | aspetta il valore, con input nascosto | incolla il token e premi Invio, oppure usa la pagina web (passo 3) |
| Ho aggiornato il secret ma il deploy fallisce uguale | il secret non è stato salvato, oppure stai rilanciando un'esecuzione vecchia | `gh secret list`: la data deve essere di adesso |
| La produzione chiede il login di Vercel | Deployment Protection attiva anche sulla produzione | 2.6, progetto PROD |
| `<nome>.vercel.app` mostra un altro sito | il sottodominio era già preso | 2.7: leggi gli alias reali |
| Creazione del ruleset: `403 Upgrade to GitHub Pro` | repository privato con piano gratuito | 5.3 |
| `vercel link`/`inspect`: progetto non trovato | manca `--scope <slug-del-team>` | aggiungilo a tutti i comandi `vercel` |

---

## Domande frequenti

**Perché la CI gira due volte quando pusho su un branch con una PR aperta?**
Una volta come parte di *Deploy TEST* (il deploy parte solo se è verde) e una
volta come check `verify` della PR (quello richiesto per il merge). È voluto.

**Come faccio un rollback della produzione?**
La via più rapida è **Vercel → progetto PROD → Deployments → Instant
Rollback** sul deploy precedente. Poi correggi con un `fix/…` e rilascia una
nuova PATCH.

**Posso rifare il deploy di produzione di un tag?**
Sì: su GitHub Actions apri l'esecuzione di *Deploy PROD* del tag e usa
**Re-run all jobs**.

**Il template usa Next.js: posso cambiare framework?**
Sì. I workflow chiedono solo che esistano gli script `lint`, `typecheck`,
`test` e `build` e che Vercel sappia costruire il progetto (`vercel build`).
Aggiorna `framework` in `vercel.json`.

**Posso affidare il progetto a un coding agent?**
Sì: vedi [Partire con un coding agent](#partire-con-un-coding-agent).
`AGENTS.md` gli dice cosa fare a ogni passo. Alla prima sessione l'agent
lancia `npm run doctor` e, se manca qualcosa, avvia un *setup guidato*: fa ciò
che i suoi strumenti permettono chiedendo conferma, e il token Vercel lo salvi
tu, senza mai incollarlo in chat. Gli servono `git` e `gh` autenticati e
accesso a internet; per creare i progetti Vercel anche la Vercel CLI con
`vercel login` già fatto.

**Perché `CLAUDE.md` contiene solo `@AGENTS.md`?**
Claude Code legge `CLAUDE.md` e la riga `@AGENTS.md` importa le regole
condivise, così c'è un'unica fonte per tutti gli agent.
