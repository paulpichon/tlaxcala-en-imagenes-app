import type { Metadata } from "next";
import type { ReactNode } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import AvisoSoloFundadores from "../components/explorar/AvisoSoloFundadores";
import FooterSugerencias from "../components/FooterSugerencias";
import SoloFundadores from "../components/fundadores/SoloFundadores";
import HeaderSuperior from "../components/HeaderSuperior";
import MenuPrincipal from "../components/MenuPrincipal";
import NuevosUsuariosRegistrados from "../components/NuevosUsuariosRegistrados";
import Publicidad from "../components/Publicidad";

export const metadata: Metadata = {
  title: "Explorar",
  description: "Agenda de eventos de Tlaxcala en TlaxApp.",
  robots: { index: false, follow: false }, // requiere sesión
};

/**
 * Armazón de `/explorar` y de la ficha de un evento. En prueba con Usuarios
 * Fundadores: sin la insignia no se monta nada de adentro, ni se llama a la API.
 */
export default function LayoutExplorar({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute regresar>
      <div className="contenedor_principal">
        <div className="row g-0">
          <div className="col-md-2">
            <div className="contenedor_menu_lateral_inferior fixed-bottom">
              <MenuPrincipal />
            </div>
          </div>

          <div className="col-md-10 col-xl-6 contenedor_central_contenido min-vh-100">
            <div className="contenedor_menu_superior sticky-top">
              <HeaderSuperior />
            </div>
            <main>
              <SoloFundadores fallback={<AvisoSoloFundadores />}>{children}</SoloFundadores>
            </main>
          </div>

          <div className="col-xl-4 sugerencias">
            <div className="contenedor_sugerencias sticky-top p-3">
              <div className="row d-flex justify-content-center contenedor_border_divs_sugerencias">
                <NuevosUsuariosRegistrados />
              </div>
              <div className="row d-flex justify-content-center contenedor_border_divs_sugerencias">
                <div className="col-8">
                  <Publicidad />
                </div>
              </div>
              <div className="text-center mt-4">
                <FooterSugerencias />
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
