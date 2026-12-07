import { Suspense } from "react";

import { sendLoginLink } from "./actions";

const MESSAGES: Record<string, string> = {
  okant: "Något gick fel. Försök igen om en stund.",
  "ingen-tillgang": "Du har inte tillgång hit",
};

async function Status({ searchParams }: PageProps<"/kontrollrum/logga-in">) {
  const { skickat, fel } = await searchParams;
  if (skickat) return <p role="status">Kolla din e-post</p>;
  if (typeof fel === "string" && MESSAGES[fel]) return <p role="alert">{MESSAGES[fel]}</p>;
  return null;
}

export default function LoginPage(props: PageProps<"/kontrollrum/logga-in">) {
  return (
    <main>
      <h1>Logga in</h1>
      <Suspense>
        <Status {...props} />
      </Suspense>
      <form action={sendLoginLink}>
        <label htmlFor="email">E-post</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <button type="submit">Skicka inloggningslänk</button>
      </form>
    </main>
  );
}
