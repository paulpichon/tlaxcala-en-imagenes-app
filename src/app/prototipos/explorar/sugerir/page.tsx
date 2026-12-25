import Encabezado from "../_componentes/Encabezado";
import FormularioSugerir from "../_componentes/FormularioSugerir";
import Marco from "../_componentes/Marco";

export default function PaginaSugerir() {
  return (
    <Marco>
      <Encabezado titulo="Sugerir un evento" volver="/prototipos/explorar" etiqueta="Volver a Eventos" />
      <FormularioSugerir />
    </Marco>
  );
}
