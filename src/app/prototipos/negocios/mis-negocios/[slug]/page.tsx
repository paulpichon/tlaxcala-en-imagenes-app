import { notFound } from "next/navigation";
import Encabezado from "../../../explorar/_componentes/Encabezado";
import Marco from "../../../explorar/_componentes/Marco";
import EditarNegocio from "../../_componentes/EditarNegocio";
import { MI_NEGOCIO } from "../../_datos/memoria";
import { buscarNegocio } from "../../_datos/negocios";

export default async function PaginaEditar({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const negocio = buscarNegocio(slug);
  // Un negocio ajeno responde igual que uno que no existe
  if (!negocio || slug !== MI_NEGOCIO) notFound();
  return (
    <Marco>
      <Encabezado titulo="Editar negocio" volver="/prototipos/negocios/mis-negocios" etiqueta="Volver a Mis negocios" />
      <EditarNegocio negocio={negocio} />
    </Marco>
  );
}
