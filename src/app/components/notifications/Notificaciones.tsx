"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { isToday, isThisWeek, isThisMonth } from "date-fns";
import { Notificacion } from "@/types/types";
import { useNotifications, FiltroNotificaciones } from "@/app/hooks/useNotifications";
import { useNotificaciones } from "@/context/NotificacionesContext";
import { FiBell, FiTrash2 } from "react-icons/fi";
import estilos from "@/app/ui/notificaciones/Notificaciones.module.css";
import Spinner from "../spinner";
import ToastGlobal from "../ToastGlobal";
import NotificacionItem from "./NotificacionItem";

// Los chips de la Fase 6 (`nueva_publicacion`, `seguridad`) se añaden cuando el
// backend con esa fase esté desplegado: antes, `?tipo=` con esos valores da `422`.
// Lo mismo vale para los avisos de Explorar (`evento_*`, `resumen_semanal`).
const FILTROS: { valor: FiltroNotificaciones; etiqueta: string }[] = [
  { valor: null, etiqueta: "Todas" },
  { valor: "follow", etiqueta: "Seguidores" },
  { valor: "comentario", etiqueta: "Comentarios" },
  { valor: "like", etiqueta: "Me gusta" },
  { valor: "posteo_eliminado_moderacion", etiqueta: "Moderación" },
];

/**
 * Ruta interna relativa del mismo formato que valida el backend
 * (`Notificacion.enlace`): empieza con una sola `/`, sin `//host`, `\`,
 * esquema ni espacios.
 */
const RUTA_INTERNA = /^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$/;

/** Devuelve `enlace` si es una ruta interna segura; si no, `null` (se ignora). */
function enlaceInternoSeguro(enlace: unknown): string | null {
  if (typeof enlace !== "string" || enlace.length > 200) return null;
  return RUTA_INTERNA.test(enlace) ? enlace : null;
}

export default function ListaNotificaciones() {
  const router = useRouter();
  const {
    notificaciones,
    page,
    totalPages,
    loading,
    loadingMore,
    error,
    clearError,
    cargarNotificaciones,
    recargar,
    marcarComoLeida,
    eliminarNotificacion,
    setLoadingMore,
    filtro,
    procesandoMasivo,
    cambiarFiltro,
    marcarTodasLeidas,
    eliminarTodas,
  } = useNotifications();
  const { totalNoLeidas } = useNotificaciones();

  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);

  // Aquí y no en la tarjeta: al eliminarla se desmonta y el aviso no llegaría a verse
  const [toast, setToast] = useState<{ message: string; type: "success" | "danger" } | null>(null);
  const cerrarToast = useCallback(() => setToast(null), []);

  const onEliminar = async (id: string) => {
    const errorEliminar = await eliminarNotificacion(id);
    setToast(
      errorEliminar
        ? { message: errorEliminar, type: "danger" }
        : { message: "Notificación eliminada", type: "success" }
    );
  };

  const onEliminarTodas = async () => {
    await eliminarTodas();
    setConfirmandoBorrado(false);
  };

  const agruparPorFecha = (notificaciones: Notificacion[]) => {
    const grupos: Record<string, Notificacion[]> = {
      Hoy: [],
      "Esta semana": [],
      "Este mes": [],
      Anteriores: [],
    };
    notificaciones.forEach((notif) => {
      const fecha = new Date(notif.createdAt);
      if (isToday(fecha)) grupos["Hoy"].push(notif);
      else if (isThisWeek(fecha, { weekStartsOn: 1 })) grupos["Esta semana"].push(notif);
      else if (isThisMonth(fecha)) grupos["Este mes"].push(notif);
      else grupos["Anteriores"].push(notif);
    });
    return grupos;
  };

  const grupos = agruparPorFecha(notificaciones);

  const vacia = notificaciones.length === 0;
  // La lista solo trae las páginas cargadas: puede haber más sin leer en las siguientes
  const todasLeidas = totalNoLeidas === 0 && notificaciones.every((n) => n.notificacion_leida);

  // Sin contenedor con altura fija ni `overflow` propio: el scroll es siempre el de la
  // página (una sola barra). El encabezado queda «pegado» bajo el HeaderSuperior (56 px,
  // z-index 1020 de `sticky-top`); `pb-5` evita que el menú inferior fijo tape el final
  // de la lista en móvil.
  return (
    <div className="bg-light flex-grow-1 pb-5 pb-md-0">
      <main>
        <header
          className="bg-white border-bottom shadow-sm"
          style={{ position: "sticky", top: 56, zIndex: 1010 }}
        >
          <h1 className="h5 mb-0 fw-bold text-center py-2">Notificaciones</h1>
          <div
            className="d-flex flex-wrap justify-content-center column-gap-2 px-3 pb-3"
            style={{ rowGap: 10 }}
            role="group"
            aria-label="Filtrar por tipo"
          >
            {FILTROS.map((f) => (
              <button
                key={f.etiqueta}
                type="button"
                className={`${estilos.chip} ${filtro === f.valor ? estilos.chip_activo : ""}`}
                aria-pressed={filtro === f.valor}
                disabled={procesandoMasivo}
                onClick={() => cambiarFiltro(f.valor)}
              >
                {f.etiqueta}
              </button>
            ))}
          </div>
        </header>

        {/* Actúan sobre todas, no solo sobre el filtro: se ocultan si no hay ninguna */}
        {!(vacia && filtro === null) && (
          <div className="container-fluid pt-3">
            {confirmandoBorrado ? (
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="small w-100">
                  ¿Eliminar <strong>todas</strong> tus notificaciones? No se puede deshacer.
                </span>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ minHeight: 44 }}
                  disabled={procesandoMasivo}
                  onClick={onEliminarTodas}
                >
                  {procesandoMasivo ? "Eliminando..." : "Sí, eliminar"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  style={{ minHeight: 44 }}
                  disabled={procesandoMasivo}
                  onClick={() => setConfirmandoBorrado(false)}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <div className="d-flex flex-wrap align-items-center justify-content-between column-gap-3">
                <button
                  type="button"
                  className={estilos.accion}
                  disabled={procesandoMasivo || todasLeidas}
                  onClick={marcarTodasLeidas}
                >
                  Marcar todas como leídas
                </button>
                <button
                  type="button"
                  className={`${estilos.accion} ${estilos.accion_secundaria}`}
                  disabled={procesandoMasivo}
                  onClick={() => setConfirmandoBorrado(true)}
                >
                  <FiTrash2 size={14} aria-hidden="true" />
                  Eliminar todas
                </button>
              </div>
            )}
          </div>
        )}

        {error && !vacia && (
          <div className="alert alert-danger mx-3 mt-3" role="alert">
            {error}
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary ms-3"
              onClick={clearError}
            >
              Cerrar
            </button>
          </div>
        )}

        <div className="container-fluid py-4">
          <div className="d-flex flex-column gap-3">
          {loading ? (
            <div className="d-flex justify-content-center py-4">
              <Spinner />
            </div>
          ) : error && vacia ? (
            <div className="text-center py-5" role="alert">
              <p className="text-danger fw-semibold">{error}</p>
              <button type="button" className="btn btn-outline-secondary" style={{ minHeight: 44 }} onClick={recargar}>
                Reintentar
              </button>
            </div>
          ) : vacia ? (
            <div className="text-center text-secondary py-5">
              <FiBell size={40} className="mb-3" aria-hidden="true" />
              <p className="mb-0">
                {filtro === null
                  ? "Aún no tienes notificaciones."
                  : "No tienes notificaciones de este tipo."}
              </p>
            </div>
          ) : (
            <>
              {Object.entries(grupos).map(([titulo, notifs]) =>
                notifs.length > 0 ? (
                  <div key={titulo} className="mb-4">
                    <h2 className="h6 fw-bold text-secondary mb-2">{titulo}</h2>
                    <div className="list-group shadow-sm">
                      {notifs.map((notif) => (
                        <NotificacionItem
                          key={notif._id}
                          notif={notif}
                          onClick={(id, urlUsuario) => {
                            marcarComoLeida(id);
                            // `enlace` (2026-12-01): si viene, manda sobre la
                            // navegación por tipo (bienvenida, inicio de sesión
                            // nuevo, avisos de Usuarios Fundadores).
                            const enlace = enlaceInternoSeguro(notif.enlace);
                            if (enlace) {
                              router.push(enlace);
                              return;
                            }
                            // Comentario, like y nueva publicación: abren el posteo
                            // (no el perfil del emisor, que en `like` es solo la
                            // última persona). Si el posteo ya no existe
                            // (referencia null), no navega.
                            if (
                              notif.tipo === "comentario" ||
                              notif.tipo === "like" ||
                              notif.tipo === "nueva_publicacion"
                            ) {
                              const posteoId = notif.referencia?._id;
                              if (posteoId) router.push(`/posteo/${posteoId}`);
                              return;
                            }
                            // Seguridad sin `enlace` (anteriores al 2026-12-01): el
                            // aviso de inicio de sesión nuevo se reconoce por el
                            // `mensaje` y abre las sesiones; el de contraseña no navega.
                            if (notif.tipo === "seguridad") {
                              if (notif.mensaje.startsWith("Nuevo inicio de sesión")) {
                                router.push("/configuracion/sesiones");
                              }
                              return;
                            }
                            // Resto de avisos de sistema sin `enlace` (moderación,
                            // reportes, bienvenidas antiguas) y avisos de Explorar que
                            // llegaran sin un `enlace` válido: no navegan. Anonimato
                            // de reportes: nunca abrir el posteo reportado.
                            if (
                              notif.tipo === "posteo_eliminado_moderacion" ||
                              notif.tipo === "reporte_resuelto" ||
                              notif.tipo === "reporte_descartado" ||
                              notif.tipo === "sistema" ||
                              notif.tipo === "evento_recordatorio" ||
                              notif.tipo === "evento_cambio" ||
                              notif.tipo === "resumen_semanal"
                            ) {
                              return;
                            }
                            if (urlUsuario) router.push(`/${urlUsuario}`);
                          }}
                          onEliminar={onEliminar}
                        />
                      ))}
                    </div>
                  </div>
                ) : null
              )}

              {page < totalPages && (
                <div className="text-center mt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={loadingMore}
                    onClick={() => {
                      setLoadingMore(true);
                      cargarNotificaciones(page + 1);
                    }}
                  >
                    {loadingMore ? "Cargando..." : "Ver más"}
                  </button>
                </div>
              )}
            </>
          )}
          </div>
        </div>
      </main>

      {toast && (
        <ToastGlobal message={toast.message} type={toast.type} onClose={cerrarToast} />
      )}
    </div>
  );
}
