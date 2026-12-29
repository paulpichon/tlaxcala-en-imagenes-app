import { notFound } from "next/navigation";
import { connection } from "next/server";
import Encabezado from "../../explorar/_componentes/Encabezado";
import Marco, { MarcoPublico } from "../../explorar/_componentes/Marco";
import FichaNegocio from "../_componentes/FichaNegocio";
import { buscarNegocio } from "../_datos/negocios";

export default async function PaginaNegocio({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ vista?: string | string[] }>;
}) {
  const negocio = buscarNegocio((await params).slug);
  if (!negocio) notFound();
  await connection();

  // Quien recibe el enlace sin tener cuenta ve la ficha, sin el menú de la app
  const publica = (await searchParams).vista === "publica";
  const ficha = <FichaNegocio key={`${negocio.slug}-${publica}`} negocio={negocio} ahora={Date.now()} publica={publica} />;
  if (publica) return <MarcoPublico>{ficha}</MarcoPublico>;
  return (
    <Marco>
      <Encabezado titulo="Negocio" volver="/prototipos/negocios" etiqueta="Volver a Negocios" />
      {ficha}
    </Marco>
  );
}
