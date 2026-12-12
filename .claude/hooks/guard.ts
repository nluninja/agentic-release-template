// Hook PreToolUse di Claude Code: applica alcune regole di AGENTS.md ai comandi Bash.
// - "deny": il comando viene bloccato e il motivo torna all'agent;
// - "ask": Claude Code chiede sempre conferma all'utente, anche se il comando è già consentito.
// Gira con `node .claude/hooks/guard.ts` (Node 24 esegue TypeScript senza build).

export type Verdict = { decision: "deny" | "ask"; reason: string } | null;

type Rule = { test: RegExp; decision: "deny" | "ask"; reason: string };

const RULES: Rule[] = [
  {
    test: /\bvercel\b.*\s(deploy|redeploy|promote|rollback|--prod)\b/,
    decision: "deny",
    reason: "Niente deploy manuali su Vercel: il deploy lo fanno solo i workflow (AGENTS.md, Divieti).",
  },
  {
    test: /\bgit\s+push\b.*(\s(-f|--force)\b|\s\+\S)/,
    decision: "deny",
    reason: "Niente force push (AGENTS.md, Divieti). Se serve davvero, chiedi all'utente di farlo lui.",
  },
  {
    test: /\bgit\s+push\b(?!.*--dry-run).*(\s|:)(refs\/heads\/)?(main|master)(\s|$)/,
    decision: "deny",
    reason: "Niente push diretti su main: ogni modifica passa da branch + PR (AGENTS.md §2, §6).",
  },
  {
    test: /\bgit\s+tag\s+(.*\s)?(-d|--delete|-f|--force)\b|\bgit\s+push\b.*(\s--delete\b|\s-d\b|\s:\S)|\bgh\s+release\s+delete\b/,
    decision: "deny",
    reason:
      "Non cancellare né spostare tag o release già pubblicati (AGENTS.md, Divieti). Per cancellare un branch remoto usa `gh pr merge --delete-branch` o chiedi all'utente.",
  },
  {
    test: /\bgh\s+secret\s+set\b.*\bVERCEL_TOKEN\b/,
    decision: "deny",
    reason:
      "VERCEL_TOKEN lo salva l'utente, dalla pagina web dei secrets o con `gh secret set VERCEL_TOKEN` nel suo terminale (AGENTS.md §0).",
  },
  {
    test: /\bgh\s+pr\s+merge\b/,
    decision: "ask",
    reason: "Merge: serve l'ok esplicito dell'utente dopo la validazione sul deploy di TEST (AGENTS.md §7).",
  },
  {
    test: /\bgh\s+release\s+create\b|\bgit\s+push\b.*\s(--tags|v\d+\.\d+\.\d+)\b/,
    decision: "ask",
    reason: "Release e tag portano in produzione: serve l'ok esplicito dell'utente (AGENTS.md §8).",
  },
];

/** Divide una riga di shell nei singoli comandi (&&, ||, ;, |, a capo). */
export function splitCommands(command: string): string[] {
  return command
    .split(/&&|\|\||[;|\n]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Restituisce il verdetto più severo tra i comandi della riga ("deny" vince su "ask"). */
export function checkCommand(command: string): Verdict {
  let verdict: Verdict = null;
  for (const part of splitCommands(command)) {
    for (const rule of RULES) {
      if (!rule.test.test(part)) continue;
      if (rule.decision === "deny") return { decision: "deny", reason: rule.reason };
      verdict ??= { decision: "ask", reason: rule.reason };
    }
  }
  return verdict;
}

async function main(): Promise<void> {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  const input = JSON.parse(raw || "{}") as { tool_input?: { command?: unknown } };
  const command = input.tool_input?.command;
  if (typeof command !== "string") return;

  const verdict = checkCommand(command);
  if (!verdict) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: verdict.decision,
        permissionDecisionReason: verdict.reason,
      },
    }),
  );
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    // Un errore dell'hook non deve bloccare l'agent: lo segnala e lascia decidere ai permessi normali.
    process.stderr.write(`guard.ts: ${String(error)}\n`);
  });
}
