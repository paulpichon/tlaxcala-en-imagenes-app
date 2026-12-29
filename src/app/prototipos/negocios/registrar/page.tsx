import Encabezado from "../../explorar/_componentes/Encabezado";
import Marco from "../../explorar/_componentes/Marco";
import Registro from "../_componentes/Registro";

export default function PaginaRegistrar() {
  return (
    <Marco>
      <Encabezado titulo="Registrar negocio" volver="/prototipos/negocios" etiqueta="Volver a Negocios" />
      <Registro />
    </Marco>
  );
}
