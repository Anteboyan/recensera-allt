import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { saveOmdome, setOmdomeSynligt } from "@/lib/omdomen/actions";
import { formatSnitt, formatSpridning } from "@/lib/omdomen/format";
import { hideSak, updateSak } from "@/lib/saker/actions";
import { addAlias, addTagg, removeAlias, removeTagg } from "@/lib/saker/alias-taggar";
import { addForalder, bytPrimar, removeForalder } from "@/lib/saker/tradet";
import { createClient } from "@/lib/supabase/server";

import { SakFormular } from "../sak-formular";
import { ForalderFormular } from "./foralder-formular";
import { ForalderKnappar } from "./foralder-knappar";
import { LaggTillFormular } from "./lagg-till-formular";
import { OmdomeFormular } from "./omdome-formular";

const svenska = new Intl.Collator("sv");

const TYP_NAMN = { underart: "Underart", variant: "Variant" } as const;

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function SakPage({ params }: PageProps<"/kontrollrum/saker/[id]">) {
  const claims = await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data: sak, error } = await supabase
    .from("saker")
    .select("id, namn, slug, beskrivning, status, toppkategori")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Kunde inte hämta saken: ${error.message}`);
  if (!sak) notFound();

  // Kolumnerna namn har svensk sortering i databasen (sv-x-icu).
  const [
    aliasSvar,
    sakTaggarSvar,
    taggarSvar,
    smulSvar,
    foraldrarSvar,
    barnSvar,
    sakerSvar,
    profilSvar,
    omdomeSvar,
    siffrorSvar,
  ] = await Promise.all([
    supabase.from("alias").select("id, namn").eq("sak_id", sak.id).order("namn"),
    supabase.from("sak_taggar").select("taggar(id, namn)").eq("sak_id", sak.id),
    supabase.from("taggar").select("namn").order("namn"),
    supabase.rpc("brodsmulor", { sak: sak.id }),
    supabase
      .from("sak_relationer")
      .select("id, typ, primar, foralder:saker!sak_relationer_foralder_id_fkey(id, namn)")
      .eq("barn_id", sak.id),
    supabase
      .from("sak_relationer")
      .select("id, typ, barn:saker!sak_relationer_barn_id_fkey(id, namn)")
      .eq("foralder_id", sak.id),
    supabase.from("saker").select("id, namn, status").order("namn"),
    supabase.from("profiler").select("id").eq("id", claims.sub).maybeSingle(),
    supabase
      .from("recensioner")
      .select("id, betyg, rubrik, text, status")
      .eq("sak_id", sak.id)
      .eq("profil_id", claims.sub)
      .maybeSingle(),
    // Det viktade betyget hämtas inte: det visas aldrig som siffra.
    supabase
      .from("saksiffror")
      .select("antal, snitt, spridning")
      .eq("sak_id", sak.id)
      .maybeSingle(),
  ]);
  for (const svar of [
    aliasSvar,
    sakTaggarSvar,
    taggarSvar,
    smulSvar,
    foraldrarSvar,
    barnSvar,
    sakerSvar,
    profilSvar,
    omdomeSvar,
    siffrorSvar,
  ]) {
    if (svar.error) throw new Error(`Kunde inte hämta saken: ${svar.error.message}`);
  }
  const alias = aliasSvar.data ?? [];
  const sakensTaggar = (sakTaggarSvar.data ?? [])
    .flatMap((rad) => (rad.taggar ? [rad.taggar] : []))
    .sort((a, b) => svenska.compare(a.namn, b.namn));
  const allaTaggar = (taggarSvar.data ?? []).map((tagg) => tagg.namn);

  // Trädet. Admin ser även dolda saker, de märks "(dold)".
  const allaSaker = sakerSvar.data ?? [];
  const dolda = new Set(allaSaker.filter((s) => s.status === "dold").map((s) => s.id));
  const smulor = smulSvar.data ?? [];
  const foraldrar = (foraldrarSvar.data ?? [])
    .flatMap((rad) => (rad.foralder ? [{ ...rad, foralder: rad.foralder }] : []))
    .sort((a, b) => svenska.compare(a.foralder.namn, b.foralder.namn));
  const barn = (barnSvar.data ?? [])
    .flatMap((rad) => (rad.barn ? [{ ...rad, barn: rad.barn }] : []))
    .sort((a, b) => svenska.compare(a.barn.namn, b.barn.namn));
  const upptagna = new Set([sak.id, ...foraldrar.map((rad) => rad.foralder.id)]);
  const foralderForslag = allaSaker
    .filter((s) => s.status !== "dold" && !upptagna.has(s.id))
    .map((s) => s.namn);
  const dold = (id: string) => (dolda.has(id) ? " (dold)" : "");
  const omdome = omdomeSvar.data;
  const siffror = siffrorSvar.data;

  return (
    <main>
      <p>
        <Link href="/kontrollrum/saker">Alla saker</Link>
      </p>
      {smulor.length > 1 && (
        <nav aria-label="Brödsmulor">
          {smulor.map((smula, i) => (
            <span key={smula.id}>
              {i > 0 && " › "}
              {smula.id === sak.id ? (
                <span aria-current="page">{smula.namn}</span>
              ) : (
                <Link href={`/kontrollrum/saker/${smula.id}`}>{smula.namn}</Link>
              )}
              {dold(smula.id)}
            </span>
          ))}
        </nav>
      )}
      <h1>{sak.namn}</h1>
      <p>Adress: {sak.slug}</p>
      <SakFormular action={updateSak.bind(null, sak.id)} defaults={sak} />
      {sak.status !== "dold" && (
        <form action={hideSak.bind(null, sak.id)}>
          <button type="submit">Dölj</button>
        </form>
      )}

      <h2 id="saksiffror-rubrik">Saksiffror</h2>
      {siffror ? (
        <ul aria-labelledby="saksiffror-rubrik">
          <li>Antal: {siffror.antal}</li>
          <li>Snitt: {formatSnitt(siffror.snitt)}</li>
          <li>Spridning: {formatSpridning(siffror.spridning)}</li>
        </ul>
      ) : (
        <p>Inga omdömen än.</p>
      )}

      <h2>Ditt omdöme</h2>
      {!profilSvar.data ? (
        <p>
          Välj ett smeknamn i <Link href="/kontrollrum/profil">Min profil</Link> innan du skriver
          ett omdöme.
        </p>
      ) : (
        <>
          {omdome?.status === "dold" && <p>Omdömet är dolt.</p>}
          <OmdomeFormular
            action={saveOmdome.bind(null, { id: sak.id, namn: sak.namn })}
            omdome={omdome}
          />
          {omdome && (
            <form action={setOmdomeSynligt.bind(null, sak.id, omdome.id, omdome.status === "dold")}>
              <button type="submit">
                {omdome.status === "dold" ? "Visa igen" : "Dölj omdömet"}
              </button>
            </form>
          )}
        </>
      )}

      <h2 id="foraldrar-rubrik">Föräldrar</h2>
      {sak.toppkategori ? (
        <p>Toppkategorier har ingen förälder.</p>
      ) : (
        <>
          <ul aria-labelledby="foraldrar-rubrik">
            {foraldrar.map((rad) => {
              const namn = { barn: sak.namn, foralder: rad.foralder.namn };
              return (
                <li key={rad.id}>
                  <Link href={`/kontrollrum/saker/${rad.foralder.id}`}>{rad.foralder.namn}</Link>
                  {dold(rad.foralder.id)} ({TYP_NAMN[rad.typ]}){rad.primar && ", primär"}{" "}
                  <ForalderKnappar
                    foralder={rad.foralder.namn}
                    primar={rad.primar}
                    bytPrimar={bytPrimar.bind(null, sak.id, rad.foralder.id, namn)}
                    taBort={removeForalder.bind(null, sak.id, rad.id, rad.foralder.id, namn)}
                  />
                </li>
              );
            })}
          </ul>
          <ForalderFormular
            action={addForalder.bind(null, sak.id)}
            forslag={foralderForslag}
            harForaldrar={foraldrar.length > 0}
          />
        </>
      )}

      <h2 id="barn-rubrik">Barn</h2>
      {barn.length === 0 ? (
        <p>Inga barn än.</p>
      ) : (
        <ul aria-labelledby="barn-rubrik">
          {barn.map((rad) => (
            <li key={rad.id}>
              <Link href={`/kontrollrum/saker/${rad.barn.id}`}>{rad.barn.namn}</Link>
              {dold(rad.barn.id)} ({TYP_NAMN[rad.typ]})
            </li>
          ))}
        </ul>
      )}

      <h2 id="alias-rubrik">Alias</h2>
      <ul aria-labelledby="alias-rubrik">
        {alias.map((rad) => (
          <li key={rad.id}>
            {rad.namn}{" "}
            <form action={removeAlias.bind(null, sak.id, rad.id)} style={{ display: "inline" }}>
              <button type="submit" aria-label={`Ta bort aliaset ${rad.namn}`}>
                Ta bort
              </button>
            </form>
          </li>
        ))}
      </ul>
      <LaggTillFormular
        action={addAlias.bind(null, sak.id)}
        name="alias"
        label="Nytt alias"
        knapp="Lägg till alias"
      />

      <h2 id="taggar-rubrik">Taggar</h2>
      <ul aria-labelledby="taggar-rubrik">
        {sakensTaggar.map((tagg) => (
          <li key={tagg.id}>
            {tagg.namn}{" "}
            <form action={removeTagg.bind(null, sak.id, tagg.id)} style={{ display: "inline" }}>
              <button type="submit" aria-label={`Ta bort taggen ${tagg.namn}`}>
                Ta bort
              </button>
            </form>
          </li>
        ))}
      </ul>
      <LaggTillFormular
        action={addTagg.bind(null, sak.id)}
        name="tagg"
        label="Tagg"
        knapp="Lägg till tagg"
        forslag={allaTaggar}
      />
    </main>
  );
}
