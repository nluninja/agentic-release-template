import { greeting, normalizeEnv } from "@/lib/greeting";

export default function Home() {
  const env = normalizeEnv(process.env.NEXT_PUBLIC_APP_ENV);
  const version = process.env.NEXT_PUBLIC_APP_VERSION;

  return (
    <main style={{ maxWidth: 640, margin: "4rem auto", padding: "0 1.5rem", lineHeight: 1.6 }}>
      <h1>Agentic Release Template</h1>
      <p>{greeting(env, version)}</p>
      <p style={{ color: "#666" }}>
        Flusso: feature branch → deploy di TEST → validazione → merge → tag → PRODUZIONE.
      </p>
    </main>
  );
}
