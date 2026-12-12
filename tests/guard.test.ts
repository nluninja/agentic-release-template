import { describe, expect, it } from "vitest";
import { checkCommand, splitCommands } from "../.claude/hooks/guard";

const decision = (cmd: string) => checkCommand(cmd)?.decision ?? "allow";

describe("guard: hook di Claude Code", () => {
  it.each([
    "npm run check",
    "git push -u origin feature/nuova-home",
    "git push origin fix/main-menu",
    "gh pr create --base main --fill",
    "gh secret set VERCEL_ORG_ID --body team_123",
    "npm install --global vercel",
    "vercel inspect https://app.vercel.app --scope team",
    "vercel project protection enable app --vercel-authentication --deployment-type preview",
  ])("consente: %s", (cmd) => {
    expect(decision(cmd)).toBe("allow");
  });

  it.each([
    "vercel deploy",
    "npx vercel deploy --prebuilt",
    "vercel --prod",
    "git push origin main",
    "git push -u origin HEAD:main",
    "git push --force origin feature/x",
    "git push -f",
    "git push origin +feature/x",
    "git tag -d v1.0.0",
    "git tag -f v1.0.0",
    "git push origin --delete v1.0.0",
    "git push origin :refs/tags/v1.0.0",
    "gh release delete v1.0.0",
    "gh secret set VERCEL_TOKEN",
    "gh secret set VERCEL_TOKEN --body abc",
    "npm run check && git push origin main",
  ])("blocca: %s", (cmd) => {
    expect(decision(cmd)).toBe("deny");
  });

  it.each([
    "gh pr merge 12 --squash --delete-branch",
    "gh release create v1.2.0 --target main",
    "git push origin v1.2.0",
  ])("chiede conferma: %s", (cmd) => {
    expect(decision(cmd)).toBe("ask");
  });

  it("deny vince su ask nella stessa riga", () => {
    expect(decision("gh pr merge 3 --squash; git push origin main")).toBe("deny");
  });

  it("divide la riga nei singoli comandi", () => {
    expect(splitCommands("a && b || c; d | e\nf")).toEqual(["a", "b", "c", "d", "e", "f"]);
  });
});
