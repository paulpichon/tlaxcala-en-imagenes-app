import type { ReactNode } from "react";
import HeaderSuperior from "@/app/components/HeaderSuperior";
import MenuPrototipo from "./MenuPrototipo";
import estilos from "../_ui/explorar.module.css";

/** Ficha pública de un evento: se abre sin cuenta, así que no lleva menú. */
export function MarcoPublico({ children }: { children: ReactNode }) {
  return (
    <div className={estilos.publica}>
      <div className={`${estilos.publica_marca} border-bottom px-3 py-2`}>TlaxApp</div>
      <main>{children}</main>
    </div>
  );
}

/** Misma estructura de columnas que `/inicio`. */
export default function Marco({ children, fundador }: { children: ReactNode; fundador?: boolean }) {
  return (
    <div className="contenedor_principal">
      <div className="row g-0">
        <div className="col-md-2">
          <div className="contenedor_menu_lateral_inferior fixed-bottom">
            <MenuPrototipo fundador={fundador} />
          </div>
        </div>
        <div className="col-md-10 col-xl-6 contenedor_central_contenido min-vh-100">
          <div className="contenedor_menu_superior sticky-top">
            <HeaderSuperior />
          </div>
          <main>{children}</main>
        </div>
        <div className="col-xl-4 sugerencias" />
      </div>
    </div>
  );
}
