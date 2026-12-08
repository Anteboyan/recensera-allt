// Gör ett namn till en slug för adresser: "Första måndagen" blir "forsta-mandagen".
// Regeln står i specs/sakregister.md. Databasen stoppar en slug som inte följer
// mönstret, så en tom slug betyder att namnet saknar bokstäver och siffror.
const ERSATT: Record<string, string> = { å: "a", ä: "a", ö: "o", é: "e" };

export function slugify(namn: string): string {
  return namn
    .trim()
    .toLowerCase()
    .replace(/[åäöé]/g, (tecken) => ERSATT[tecken])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
