import Marco from "../../explorar/_componentes/Marco";
import FeedEjemplo from "../_componentes/FeedEjemplo";
import { buscarNegocio } from "../_datos/negocios";

export default async function PaginaPublicar({ searchParams }: { searchParams: Promise<{ negocio?: string | string[] }> }) {
  const { negocio } = await searchParams;
  const inicial = typeof negocio === "string" && buscarNegocio(negocio) ? negocio : null;
  return <Marco><FeedEjemplo key={inicial} inicial={inicial} /></Marco>;
}
