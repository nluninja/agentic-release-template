# Agentic Release Template

Scheletro di repository per lavorare, anche con agent AI, con questo flusso:

**feature branch → deploy su Vercel di TEST → validazione dell'utente → merge →
tag di release → deploy su Vercel di PRODUZIONE**

Contiene già regole per gli agent ([`AGENTS.md`](AGENTS.md)), workflow GitHub
Actions, template per PR e issue e una piccola app Next.js con un test Vitest
per verificare che il flusso funzioni dall'inizio alla fine.

---

## Indice

1. [Il flusso](#il-flusso)
2. [Cosa c'è dentro](#cosa-cè-dentro)
3. [Creare un nuovo progetto dal template](#1-creare-un-nuovo-progetto-dal-template)
4. [Configurare i due progetti Vercel](#2-configurare-i-due-progetti-vercel)
5. [Secrets GitHub](#3-secrets-github)
6. [Environment GitHub (test e production)](#4-environment-github-test-e-production)
7. [Proteggere `main`](#5-proteggere-main)
8. [Il flusso passo per passo](#il-flusso-passo-per-passo)
9. [Sviluppo in locale](#sviluppo-in-locale)
10. [Domande frequenti](#domande-frequenti)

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

- cambia `name` in `package.json` e il titolo in `app/layout.tsx`;
- sostituisci l'app di esempio con la tua (mantieni gli script `lint`, `typecheck`, `test`, `build`).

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
vercel project add mio-progetto-test
vercel project add mio-progetto
```

(Se lavori in un team Vercel, aggiungi `--scope <nome-team>`.)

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
vercel link --yes --project mio-progetto-test && cat .vercel/project.json
vercel link --yes --project mio-progetto && cat .vercel/project.json
```

Ogni `project.json` contiene `orgId` (uguale per entrambi) e `projectId`. Poi
cancella la cartella `.vercel`.

Dalla dashboard: **Project → Settings → General → Project ID**; l'ID del team è
in **Team Settings → General → Team ID**.

### 2.4 Crea un token

**Account Settings → Tokens → Create Token**, con *scope* sul team/account dei
progetti e una scadenza. Il token si vede una sola volta: copialo direttamente
nel secret `VERCEL_TOKEN` (passo 3).

### 2.5 Variabili d'ambiente dell'app

Le variabili che servono all'app (URL di API, chiavi di servizi…) si impostano
in **Vercel → Project → Settings → Environment Variables**:

- progetto **TEST** → ambiente **Preview**;
- progetto **PROD** → ambiente **Production**.

Il workflow le scarica con `vercel pull` prima della build. Documentale in
[`.env.example`](.env.example) con valori finti.

### 2.6 Accesso ai deploy di TEST

Per impostazione predefinita Vercel protegge i deploy preview con **Vercel
Authentication**: possono aprirli solo i membri del team Vercel. Se chi valida
non è nel team, in **TEST → Settings → Deployment Protection** puoi usare un
link condivisibile o la protezione con password (sui piani che la prevedono),
oppure disattivare la protezione solo sul progetto TEST.

---

## 3. Secrets GitHub

In **Settings → Secrets and variables → Actions → New repository secret**,
oppure da terminale (il valore viene chiesto in modo interattivo e non resta
nella cronologia della shell):

| Secret | Valore |
|---|---|
| `VERCEL_TOKEN` | token creato al passo 2.4 |
| `VERCEL_ORG_ID` | `orgId` (account o team Vercel) |
| `VERCEL_PROJECT_ID_TEST` | `projectId` del progetto TEST |
| `VERCEL_PROJECT_ID_PROD` | `projectId` del progetto PROD |

```bash
gh secret set VERCEL_TOKEN
gh secret set VERCEL_ORG_ID
gh secret set VERCEL_PROJECT_ID_TEST
gh secret set VERCEL_PROJECT_ID_PROD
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
Sì: `AGENTS.md` gli dice cosa fare a ogni passo. Alla prima sessione l'agent
controlla se il repository è configurato e, se manca qualcosa, avvia un
*setup guidato*: fa ciò che i suoi strumenti permettono chiedendo conferma, e
per i segreti ti chiede di lanciare tu `gh secret set`, senza mai farteli
incollare in chat. Gli servono `git` e `gh` autenticati e accesso a internet;
per creare i progetti Vercel anche la Vercel CLI con `vercel login` già fatto.

**Perché `CLAUDE.md` contiene solo `@AGENTS.md`?**
Claude Code legge `CLAUDE.md` e la riga `@AGENTS.md` importa le regole
condivise, così c'è un'unica fonte per tutti gli agent.
