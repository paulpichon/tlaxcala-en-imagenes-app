import { Suspense } from "react";
import Explorar from "../components/explorar/Explorar";

export default function PaginaExplorar() {
  // `useSearchParams` necesita un Suspense para que la página siga siendo estática
  return (
    <Suspense>
      <Explorar />
    </Suspense>
  );
}
