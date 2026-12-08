// Vilka vägar som kräver inloggning. Ren funktion så att den går att testa
// och används av proxyn. Den riktiga behörighetskontrollen är requireAdmin().

const ROOT = "/kontrollrum";
const PUBLIC_UNDER_ROOT = ["/kontrollrum/logga-in", "/kontrollrum/auth"];

function isAtOrUnder(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

export function isProtectedPath(pathname: string): boolean {
  if (!isAtOrUnder(pathname, ROOT)) return false;
  return !PUBLIC_UNDER_ROOT.some((base) => isAtOrUnder(pathname, base));
}
