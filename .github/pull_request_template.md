## Cosa cambia

<!-- Descrizione breve della modifica e del perché. Collega la issue, es. "Closes #12". -->

## Tipo di modifica

- [ ] `feat`: nuova funzionalità
- [ ] `fix`: correzione di bug
- [ ] `docs` / `chore` / `refactor` / `test` / `ci`
- [ ] ⚠️ breaking change

## Come verificare

<!-- Passi per provare la modifica sul deploy di TEST. -->

1.
2.

## Deploy di TEST

🔗 Link: <!-- incolla l'URL del deploy (lo trovi anche nei commenti della PR o nel job "Deploy TEST") -->

## Checklist

- [ ] Branch creato da `main` aggiornato (`feature/<nome>` o `fix/<nome>`)
- [ ] Commit in formato Conventional Commits
- [ ] `npm run lint`, `npm run typecheck` e `npm test` passano in locale
- [ ] CI verde su questa PR
- [ ] Deploy di TEST completato e link inserito sopra
- [ ] Nessun segreto nel codice; nuove variabili documentate in `.env.example`
- [ ] `CHANGELOG.md` aggiornato nella sezione "Non rilasciato" (se la modifica è visibile all'utente)

## Validazione

- [ ] ✅ **Validato dall'utente sul deploy di TEST** <!-- la spunta SOLO l'utente: senza, niente merge -->
