import { Suspense } from "react";
import Explorar from "./_componentes/Explorar";

export default function PaginaExplorar() {
  return (
    <Suspense>
      <Explorar />
    </Suspense>
  );
}
