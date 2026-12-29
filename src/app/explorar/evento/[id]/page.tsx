import type { Metadata } from "next";
import DetalleEvento from "@/app/components/explorar/DetalleEvento";
import { leerCuando } from "@/lib/eventos";

export const metadata: Metadata = { title: "Evento" };

export default async function PaginaEvento({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ cuando?: string | string[] }>;
}) {
  const { id } = await params;
  const { cuando } = await searchParams;
  // `key`: al pasar a otro día de la serie, la ficha empieza de cero
  return <DetalleEvento key={id} id={id} cuando={leerCuando(cuando)} />;
}
