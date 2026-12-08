// Vart länken i inloggningsbrevet ska gå. Ren funktion så att den går att testa.
//
// Mallen i Supabase bygger länken av {{ .RedirectTo }}, så adressen måste
// skickas med när länken beställs. Supabase godtar den bara om den står i
// projektets lista över tillåtna omdirigeringar, annars används Site URL.
//
// - Förhandsadress: grenens fasta adress, som inte byts vid nya commits.
// - Skarpt: den skarpa adressen.
// - Lokalt (och om Vercels variabler saknas): adressen i anropet.

const CONFIRM_PATH = "/kontrollrum/auth/bekrafta";

type VercelEnv = {
  VERCEL_ENV?: string;
  VERCEL_BRANCH_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
};

function vercelHost(env: VercelEnv): string | undefined {
  if (env.VERCEL_ENV === "preview") return env.VERCEL_BRANCH_URL;
  if (env.VERCEL_ENV === "production") return env.VERCEL_PROJECT_PRODUCTION_URL;
  return undefined;
}

export function loginLinkTarget(env: VercelEnv, requestOrigin: string): string {
  const host = vercelHost(env);
  const base = host ? `https://${host}` : requestOrigin.replace(/\/+$/, "");
  return `${base}${CONFIRM_PATH}`;
}
