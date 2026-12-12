// npm run doctor: controlla che strumenti e repository siano pronti per il flusso di AGENTS.md.
// Solo lettura: non modifica nulla. Esce con codice 1 se c'è almeno un errore (❌).
// Gira con `node scripts/doctor.ts` (Node 24 esegue TypeScript senza build).

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

type Status = "ok" | "warn" | "fail";
type Result = { status: Status; label: string; hint?: string };

const REQUIRED_SECRETS = ["VERCEL_TOKEN", "VERCEL_ORG_ID", "VERCEL_PROJECT_ID_TEST", "VERCEL_PROJECT_ID_PROD"];
const TEMPLATE_NAME = "agentic-release-template";

function run(cmd: string, args: string[]): { ok: boolean; out: string; err: string } {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() || String(r.error ?? "") };
}

const ok = (label: string): Result => ({ status: "ok", label });
const warn = (label: string, hint: string): Result => ({ status: "warn", label, hint });
const fail = (label: string, hint: string): Result => ({ status: "fail", label, hint });

function checkNode(): Result {
  const major = Number(process.versions.node.split(".")[0]);
  return major >= 24 ? ok(`Node ${process.versions.node}`) : fail(`Node ${process.versions.node}`, "serve Node 24 o successivo: nvm use");
}

function checkPackageName(): Result {
  const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { name?: string };
  return pkg.name === TEMPLATE_NAME
    ? warn(`package.json ha ancora il nome del template`, "README → Personalizzare il template")
    : ok(`package.json: ${pkg.name}`);
}

function checkGitHub(): Result[] {
  if (!run("gh", ["--version"]).ok) return [fail("GitHub CLI non installata", "README → Partire con un coding agent → Prerequisiti")];
  if (!run("gh", ["auth", "status"]).ok) return [fail("GitHub CLI non autenticata", "gh auth login")];

  const repo = run("gh", ["repo", "view", "--json", "nameWithOwner,visibility,squashMergeAllowed,mergeCommitAllowed,rebaseMergeAllowed"]);
  if (!repo.ok) return [ok("GitHub CLI autenticata"), fail("Repository GitHub non trovato", "serve un remote 'origin' su GitHub")];
  const info = JSON.parse(repo.out) as {
    nameWithOwner: string;
    visibility: string;
    squashMergeAllowed: boolean;
    mergeCommitAllowed: boolean;
    rebaseMergeAllowed: boolean;
  };
  const results: Result[] = [ok(`GitHub: ${info.nameWithOwner} (${info.visibility.toLowerCase()})`)];

  const secrets = run("gh", ["secret", "list", "--json", "name,updatedAt"]);
  if (!secrets.ok) {
    results.push(warn("Secrets non leggibili", "non sei amministratore del repository: chiedi a chi lo è"));
  } else {
    const list = JSON.parse(secrets.out) as { name: string; updatedAt: string }[];
    for (const name of REQUIRED_SECRETS) {
      const found = list.find((s) => s.name === name);
      results.push(found ? ok(`Secret ${name} (aggiornato ${found.updatedAt})`) : fail(`Secret ${name} mancante`, "README §3"));
    }
  }

  const envs = run("gh", ["api", "repos/{owner}/{repo}/environments", "--jq", ".environments[].name"]);
  const envNames = envs.ok ? envs.out.split("\n") : [];
  for (const env of ["test", "production"]) {
    results.push(envNames.includes(env) ? ok(`Environment ${env}`) : warn(`Environment ${env} non configurato`, "README §4"));
  }

  const rulesets = run("gh", ["api", "repos/{owner}/{repo}/rulesets", "--jq", ".[].name"]);
  if (rulesets.ok && rulesets.out) results.push(ok(`Protezione di main: ${rulesets.out.split("\n").join(", ")}`));
  else if (rulesets.ok && info.visibility === "PUBLIC") results.push(fail("Nessun ruleset su main", "README §5.2"));
  else if (rulesets.ok)
    results.push(warn("Nessun ruleset su main", "README §5.2; se la creazione risponde 403 (privato, piano gratuito) → §5.3"));
  else results.push(warn("Ruleset non leggibili", rulesets.err.split("\n")[0] ?? ""));

  const squashOnly = info.squashMergeAllowed && !info.mergeCommitAllowed && !info.rebaseMergeAllowed;
  results.push(squashOnly ? ok("Solo squash merge") : warn("Sono consentiti merge diversi dallo squash", "README §5.1"));
  return results;
}

function checkVercel(): Result[] {
  if (!run("vercel", ["--version"]).ok)
    return [warn("Vercel CLI non installata", "serve solo per creare i progetti: npm install --global vercel")];
  const who = run("vercel", ["whoami"]);
  return who.ok
    ? [ok(`Vercel CLI: ${who.out.split("\n").pop()}`)]
    : [warn("Vercel CLI non autenticata", "serve solo per creare i progetti: vercel login")];
}

const ICON: Record<Status, string> = { ok: "✅", warn: "⚠️ ", fail: "❌" };
const sections: [string, Result[]][] = [
  ["Strumenti", [checkNode(), ...checkVercel()]],
  ["GitHub", checkGitHub()],
  ["Progetto", [checkPackageName()]],
];

let failures = 0;
for (const [title, results] of sections) {
  console.log(`\n${title}`);
  for (const r of results) {
    if (r.status === "fail") failures++;
    console.log(`  ${ICON[r.status]} ${r.label}${r.hint ? `  → ${r.hint}` : ""}`);
  }
}
console.log(
  failures
    ? `\n${failures === 1 ? "1 problema" : `${failures} problemi`} da risolvere prima del flusso (AGENTS.md §0).`
    : "\nPronto per il flusso. Gli avvisi (⚠️) non bloccano.",
);
process.exitCode = failures ? 1 : 0;
