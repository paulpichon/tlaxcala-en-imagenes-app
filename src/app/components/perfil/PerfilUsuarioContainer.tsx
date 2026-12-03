'use client';

import { useEffect, useState } from "react";
import { notFound } from "next/navigation"; // 👈 importamos para usar la página not-found.tsx

import MenuPrincipal from "../../components/MenuPrincipal";
import HeaderSuperior from "../../components/HeaderSuperior";
import InformacionUsuarioPerfil from "../../components/perfil/InformacionUsuarioPerfil";
import PublicacionesUsuarioGrid from "../../components/perfil/PublicacionesUsuarioGrid";
import NuevosUsuariosRegistrados from "../NuevosUsuariosRegistrados";
import Publicidad from "../../components/Publicidad";
import FooterSugerencias from "../../components/FooterSugerencias";
import { useUsuarioPerfil } from "@/app/hooks/useUsuarioPerfil";
import Spinner from "../spinner";
import ToastGlobal from "../ToastGlobal";
import { MENSAJE_REPORTE_EXITOSO } from "@/lib/validaciones";

// Props de url de perfil
interface UrlProps {
  url: string;
}

export default function PerfilUsuarioContainer({ url }: UrlProps) {
  const { usuario, loading, error, isNotFoundError, redirectMessage, clearRedirectMessage } = useUsuarioPerfil(url);
  const [refreshPosteos, setRefreshPosteos] = useState(0);

  // 1️⃣ Inicializa con el valor del usuario si ya existe (lazy init)
  const [totalPosteos, setTotalPosteos] = useState<number | undefined>(
    usuario?.totalPosteos
  );

  // 2️⃣ Sincroniza cuando el usuario cambia (por navegación entre perfiles, etc.)
  useEffect(() => {
    if (usuario) setTotalPosteos(usuario.totalPosteos);
  }, [usuario]);

  // 🚩 Toast de confirmación de reporte persistido vía sessionStorage
  // (PosteoCard escribe "reporteExitoso" antes de navegar desde /posteo/[id]).
  const [toastReporte, setToastReporte] = useState<{ message: string; type: "success" } | null>(null);

  useEffect(() => {
    const flag = sessionStorage.getItem("reporteExitoso");
    if (flag) {
      sessionStorage.removeItem("reporteExitoso");
      setToastReporte({
        message: MENSAJE_REPORTE_EXITOSO,
        type: "success",
      });
    }
  }, []);

  const handlePostCreated = () => {
    setRefreshPosteos((prev) => prev + 1);
  };

  if (loading) return <div className="d-flex justify-content-center align-items-center vh-100"><Spinner /></div>;

  if (isNotFoundError) return notFound();
  if (error) return <p className="text-center mt-5 text-danger">{error}</p>;
  if (!usuario) return <p className="text-center mt-5">No se pudo cargar el perfil.</p>;

  return (
    <div className="contenedor_principal">
      {redirectMessage && (
        <ToastGlobal message={redirectMessage} type="warning" onClose={clearRedirectMessage} />
      )}
      {toastReporte && (
        <ToastGlobal message={toastReporte.message} type={toastReporte.type} onClose={() => setToastReporte(null)} />
      )}
      <div className="row g-0">
        {/* Menú lateral */}
        <div className="col-md-2 col-lg-2 col-xl-2">
          <div className="contenedor_menu_lateral_inferior fixed-bottom">
            <MenuPrincipal onPostCreated={handlePostCreated} />
          </div>
        </div>

        {/* Contenido principal */}
        <div className="col-md-10 col-lg-10 col-xl-6 contenedor_central_contenido" style={{ height:"100dvh"}}>
          <div className="contenedor_menu_superior sticky-top">
            <HeaderSuperior />
          </div>
          <div className="contenedor_contenido_principal">
            <div className="container-fluid">
              {/* ✅ Pasamos el total sincronizado */}
                <InformacionUsuarioPerfil
                  usuario={usuario}
                  totalPosteos={totalPosteos}
                  onPostCreated={handlePostCreated}
                />
            </div>
          </div>

          {/* Publicaciones */}
          <div className="publicaciones_usuario bg-light">
            <div className="container-fluid">
              <div className="row">
                <div className="col-12 ">
                  <div className="contenedor_publicacion_usuario mb-5">
                    <div className="mt-3">
                      <div className="titulo_contenedor text-center">
                      </div>
                        {/* ✅ Sincronizamos el total al eliminar/cargar posteos */}
                        <PublicacionesUsuarioGrid
                          usuarioId={usuario._id}
                          refreshTrigger={refreshPosteos}
                          onPostCountChange={setTotalPosteos}
                          insigniasAutor={usuario.insignias}
                        />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Columna sugerencias */}
        <div className="col-xl-4 sugerencias">
          <div className="contenedor_sugerencias sticky-top p-3">
            <div className="contenedor_sugerencias_seguir mt-4">
              <div className="row d-flex justify-content-center contenedor_border_divs_sugerencias">
                {/* Nuevos usuarios registrados */}
                <NuevosUsuariosRegistrados />
              </div>
              <div className="row d-flex justify-content-center contenedor_border_divs_sugerencias">
                <div className="col-8">
                  <Publicidad />
                </div>
              </div>
              <div className="row d-flex justify-content-center mt-4">
                <div className="col-12">
                  <div className="text-center mt-3">
                    <FooterSugerencias />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
