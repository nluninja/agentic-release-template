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

<!--
Sezioni da usare per ogni versione: Aggiunto, Modificato, Deprecato, Rimosso, Corretto, Sicurezza.

## [1.0.0] - AAAA-MM-GG

### Aggiunto
- ...

[Non rilasciato]: https://github.com/<owner>/<repo>/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/<owner>/<repo>/releases/tag/v1.0.0
-->
