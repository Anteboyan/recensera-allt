// Antal tecken räknat som databasens char_length(): ett tecken per kodpunkt.
// "😀".length är 2 i JavaScript men 1 i Postgres, så längdregler räknas här.
export function antalTecken(text: string): number {
  return [...text].length;
}
