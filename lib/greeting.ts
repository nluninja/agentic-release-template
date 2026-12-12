export type AppEnv = "development" | "test" | "production";

const KNOWN_ENVS: readonly AppEnv[] = ["development", "test", "production"];

/** Converte il valore di NEXT_PUBLIC_APP_ENV in un ambiente noto (default: development). */
export function normalizeEnv(value: string | undefined): AppEnv {
  const v = value?.trim().toLowerCase();
  return KNOWN_ENVS.includes(v as AppEnv) ? (v as AppEnv) : "development";
}

const LABELS: Record<AppEnv, string> = {
  development: "sviluppo locale",
  test: "ambiente di TEST",
  production: "PRODUZIONE",
};

/** Messaggio mostrato in home: dice in quale ambiente e con quale versione gira l'app. */
export function greeting(env: AppEnv, version: string | undefined): string {
  const v = version?.trim() || "dev";
  return `Ciao! Stai guardando ${LABELS[env]} (versione ${v}).`;
}
