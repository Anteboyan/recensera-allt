import Link from "next/link";

export default function LinkErrorPage() {
  return (
    <main>
      <h1>Länken fungerar inte</h1>
      <p>Länken är för gammal eller redan använd. Be om en ny.</p>
      <Link href="/kontrollrum/logga-in">Till inloggningen</Link>
    </main>
  );
}
