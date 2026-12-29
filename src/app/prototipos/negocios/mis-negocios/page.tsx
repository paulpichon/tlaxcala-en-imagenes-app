import Encabezado from "../../explorar/_componentes/Encabezado";
import Marco from "../../explorar/_componentes/Marco";
import MisNegocios from "../_componentes/MisNegocios";

export default function PaginaMisNegocios() {
  return (
    <Marco>
      <Encabezado titulo="Mis negocios" volver="/prototipos/negocios" etiqueta="Volver a Negocios" />
      <MisNegocios />
    </Marco>
  );
}
