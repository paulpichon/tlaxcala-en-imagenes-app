import { Suspense } from "react";
import { connection } from "next/server";
import Directorio from "./_componentes/Directorio";

export default async function PaginaNegocios() {
  // La hora sale del servidor: así «Abierto» no cambia entre el HTML y la hidratación
  await connection();
  return (
    <Suspense>
      <Directorio ahora={Date.now()} />
    </Suspense>
  );
}
