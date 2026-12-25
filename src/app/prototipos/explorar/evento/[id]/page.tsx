import { notFound } from "next/navigation";
import DetalleEvento from "../../_componentes/DetalleEvento";
import Encabezado from "../../_componentes/Encabezado";
import Marco, { MarcoPublico } from "../../_componentes/Marco";
import { buscarEvento, cuandoDesde, otrosDias } from "../../_datos/eventos";

export default async function PaginaEvento({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ cuando?: string | string[]; vista?: string | string[] }>;
}) {
  const evento = buscarEvento((await params).id);
  if (!evento) notFound();
  const { cuando: valor, vista } = await searchParams;
  const cuando = cuandoDesde(typeof valor === "string" ? valor : null);

  // Quien recibe el enlace sin tener cuenta ve la ficha, sin el menú de la app
  const publica = vista === "publica";
  const ficha = <DetalleEvento key={evento.id} evento={evento} dias={otrosDias(evento)} cuando={cuando} publica={publica} />;
  if (publica) return <MarcoPublico>{ficha}</MarcoPublico>;

  return (
    <Marco>
      <Encabezado titulo="Evento" volver={`/prototipos/explorar?cuando=${cuando}`} etiqueta="Volver a Eventos" />
      {ficha}
    </Marco>
  );
}
