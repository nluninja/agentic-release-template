# Changelog

Tutte le modifiche rilevanti di questo progetto sono documentate in questo file.

Il formato segue [Keep a Changelog](https://keepachangelog.com/it-IT/1.1.0/) e il
progetto usa il [Versionamento Semantico](https://semver.org/lang/it/).
Ogni versione corrisponde a un tag `vX.Y.Z` e a una GitHub Release.

## [Non rilasciato]

### Aggiunto

- Scheletro iniziale: regole per gli agent (`AGENTS.md`), CI, deploy su Vercel
  TEST e PROD, template di PR e issue, app Next.js di esempio con test Vitest.
- `AGENTS.md`: setup guidato quando il repository non è configurato, senza
  segreti in chat; comando per recuperare l'URL del deploy di TEST; gestione
  di `gh pr update-branch` e dei conflitti; regola per la prima versione
  (`v0.1.0`); PR di release `release/vX.Y.Z` con un unico modo di aggiornare
  il CHANGELOG.
- README: sezione "Partire con un coding agent" (prerequisiti, prompt da
  incollare, creazione e salvataggio del token Vercel), checklist per
  personalizzare il template e tabella dei problemi frequenti al primo setup.
- `npm run doctor`: controlla in sola lettura strumenti, secrets, environment,
  protezione di `main` e nome del pacchetto.
- `.claude/settings.json` con un hook per Claude Code che blocca deploy
  manuali su Vercel, push su `main`, force push, cancellazione dei tag e
  `gh secret set VERCEL_TOKEN`, e chiede conferma prima di merge e release.

### Modificato

- Setup Vercel: `vercel project create` al posto di `vercel project add`,
  `--scope` in tutti i comandi, scope del token spiegato (errore `Project not
  found`), Deployment Protection anche per la produzione e lettura dell'URL di
  produzione reale dagli alias.
- `AGENTS.md` §0: `npm run doctor`, token salvato dall'utente dalla pagina web
  con verifica della data di aggiornamento, caso del repository privato con
  piano gratuito senza ruleset.

<!--
Sezioni da usare per ogni versione: Aggiunto, Modificato, Deprecato, Rimosso, Corretto, Sicurezza.

## [1.0.0] - AAAA-MM-GG

### Aggiunto
- ...

[Non rilasciato]: https://github.com/<owner>/<repo>/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/<owner>/<repo>/releases/tag/v1.0.0
-->
