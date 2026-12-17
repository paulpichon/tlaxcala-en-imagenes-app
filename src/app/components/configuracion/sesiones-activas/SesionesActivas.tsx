"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  FiCheckCircle,
  FiMonitor,
  FiSmartphone,
} from "react-icons/fi";
import {
  ApiErrorCode,
  getUserMessage,
  getValidationErrors,
  isApiError,
  isApiErrorCode,
  isRateLimit,
  isValidationFailed,
} from "@/lib/apiClient";
import {
  cerrarOtrasSesionesSchema,
  CerrarOtrasSesionesSchema,
} from "@/lib/validaciones";
import { useSesionesActivas } from "@/app/hooks/useSesionesActivas";
import type { SesionActiva } from "@/types/types";
import CampoPassword from "../CampoPassword";
import PantallaConfiguracion from "../PantallaConfiguracion";
import pantalla from "@/app/ui/configuracion/pantalla.module.css";

const MOVIL = /android|ios|iphone|ipad/i;
// El backend enmascara la IP: `::1` llega como «0:0:x:x:x:x:x:x» y `127.0.0.1` como «127.0.x.x».
const IP_LOCAL = /^(::1$|0:0:|127\.)/;

function ultimaActividad(sesion: SesionActiva): string {
  if (sesion.esActual) return "Activa ahora";
  if (!sesion.lastUsed) return "Sin actividad registrada";
  const fecha = new Date(sesion.lastUsed);
  if (Number.isNaN(fecha.getTime())) return "Sin actividad registrada";
  return `Última actividad ${formatDistanceToNow(fecha, { addSuffix: true, locale: es })}`;
}

export default function SesionesActivas() {
  const { sesiones, loading, error, clearError, recargar, cerrarSesion, cerrarOtras } =
    useSesionesActivas();

  const [confirmandoId, setConfirmandoId] = useState<string | null>(null);
  const [cerrandoId, setCerrandoId] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const [mostrarFormOtras, setMostrarFormOtras] = useState(false);
  const [enviandoOtras, setEnviandoOtras] = useState(false);
  const [errorOtras, setErrorOtras] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CerrarOtrasSesionesSchema>({
    resolver: zodResolver(cerrarOtrasSesionesSchema),
    defaultValues: { passwordActual: "" },
  });

  const hayOtras = sesiones.some((s) => !s.esActual);

  const onCerrarUna = async (sessionId: string) => {
    setAviso(null);
    setCerrandoId(sessionId);
    const ok = await cerrarSesion(sessionId);
    setCerrandoId(null);
    setConfirmandoId(null);
    if (ok) setAviso("Sesión cerrada. Ese dispositivo deberá iniciar sesión de nuevo.");
  };

  const cancelarFormOtras = () => {
    setMostrarFormOtras(false);
    setErrorOtras("");
    reset();
  };

  const onCerrarOtras = async (data: CerrarOtrasSesionesSchema) => {
    setErrorOtras("");
    setAviso(null);
    clearError();
    setEnviandoOtras(true);
    try {
      const cerradas = await cerrarOtras(data.passwordActual);
      cancelarFormOtras();
      setAviso(
        cerradas > 0
          ? `Se ${cerradas === 1 ? "cerró 1 sesión" : `cerraron ${cerradas} sesiones`}. Esta sesión sigue activa.`
          : "No había otras sesiones abiertas. Esta sesión sigue activa."
      );
    } catch (err) {
      // Se decide siempre por code, nunca por detail.
      if (isApiErrorCode(err, ApiErrorCode.INVALID_CURRENT_PASSWORD)) {
        setError("passwordActual", { message: "La contraseña actual es incorrecta." });
      } else if (isValidationFailed(err)) {
        const campo = (getValidationErrors(err) ?? []).find(
          (e) => e.field === "passwordActual"
        );
        if (campo) setError("passwordActual", { message: campo.message });
        else setErrorOtras(getUserMessage(err, "cerrar_otras_sesiones"));
      } else if (isRateLimit(err)) {
        setErrorOtras(
          isApiErrorCode(err, ApiErrorCode.PASSWORD_BLOCKED)
            ? "Demasiados intentos con contraseña incorrecta. Espera unos minutos e intenta de nuevo."
            : getUserMessage(err, "cerrar_otras_sesiones")
        );
      } else {
        setErrorOtras(
          isApiError(err)
            ? getUserMessage(err, "cerrar_otras_sesiones")
            : "Ocurrió un error al cerrar las demás sesiones."
        );
      }
    } finally {
      setEnviandoOtras(false);
    }
  };

  const renderSesion = (sesion: SesionActiva) => {
    const nombre = sesion.deviceName ?? "Dispositivo desconocido";
    const Icono = MOVIL.test(nombre) ? FiSmartphone : FiMonitor;
    const confirmando = confirmandoId === sesion.sessionId;
    const cerrando = cerrandoId === sesion.sessionId;

    return (
      <li key={sesion.sessionId} className="list-group-item py-3">
        <div className="d-flex align-items-start gap-3">
          <Icono size={24} className="text-secondary flex-shrink-0 mt-1" aria-hidden />
          {/* En móvil, «Cerrar sesión» va debajo del texto para no estrecharlo */}
          <div className="flex-grow-1 d-flex flex-column flex-sm-row align-items-start gap-2 text-start">
            <div className="flex-grow-1">
              <div className="d-flex align-items-center flex-wrap gap-2">
                <span className="fw-semibold">{nombre}</span>
                {sesion.esActual && (
                  <span className="badge text-bg-success">Este dispositivo</span>
                )}
              </div>
              {sesion.ipUltima && (
                <div className="small text-secondary">
                  {IP_LOCAL.test(sesion.ipUltima) ? "Red local" : `IP ${sesion.ipUltima}`}
                </div>
              )}
              <div className="small text-secondary">{ultimaActividad(sesion)}</div>

              {!sesion.esActual && confirmando && (
                <div className="d-flex align-items-center flex-wrap gap-2 mt-2">
                  <span className="small">¿Cerrar esta sesión?</span>
                  <button
                    type="button"
                    className={`btn btn-sm btn-danger ${pantalla.boton_compacto}`}
                    disabled={cerrando}
                    onClick={() => onCerrarUna(sesion.sessionId)}
                  >
                    {cerrando ? "Cerrando..." : "Sí, cerrar"}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm btn-outline-secondary ${pantalla.boton_compacto}`}
                    disabled={cerrando}
                    onClick={() => setConfirmandoId(null)}
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
            {!sesion.esActual && !confirmando && (
              <button
                type="button"
                className={`btn btn-sm btn-outline-danger flex-shrink-0 ${pantalla.boton_compacto}`}
                disabled={cerrandoId !== null || enviandoOtras}
                onClick={() => {
                  setAviso(null);
                  setConfirmandoId(sesion.sessionId);
                }}
              >
                Cerrar sesión
              </button>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <PantallaConfiguracion titulo="Sesiones activas">
      <p className="text-secondary small text-start">
        Estos son los dispositivos donde tu cuenta tiene una sesión abierta. Si no
        reconoces alguno, ciérralo y cambia tu contraseña.
      </p>

      {aviso && (
        <div className="alert alert-success d-flex align-items-start gap-2" role="status">
          <FiCheckCircle size={20} className="flex-shrink-0 mt-1" />
          <div>{aviso}</div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-4">
          <div className="spinner-border text-secondary" role="status">
            <span className="visually-hidden">Cargando sesiones...</span>
          </div>
        </div>
      ) : error && sesiones.length === 0 ? (
        <div className="text-center py-3">
          <p className="text-danger fw-semibold">{error}</p>
          <button type="button" className="btn btn-outline-secondary" onClick={recargar}>
            Reintentar
          </button>
        </div>
      ) : (
        <>
          {error && (
            <p className="text-danger fw-semibold text-center" role="alert">
              {error}
            </p>
          )}
          {sesiones.length === 0 ? (
            <div className="text-center py-3">
              <p className="text-secondary">No hay sesiones activas para mostrar.</p>
              <button type="button" className="btn btn-outline-secondary" onClick={recargar}>
                Reintentar
              </button>
            </div>
          ) : (
            <ul className="list-group mb-3">{sesiones.map(renderSesion)}</ul>
          )}

          {hayOtras && !mostrarFormOtras && (
            <button
              type="button"
              className={`btn btn-outline-danger w-100 fw-semibold ${pantalla.boton}`}
              disabled={cerrandoId !== null}
              onClick={() => {
                setAviso(null);
                setConfirmandoId(null);
                setMostrarFormOtras(true);
              }}
            >
              Cerrar todas las demás sesiones
            </button>
          )}

          {mostrarFormOtras && (
            <form onSubmit={handleSubmit(onCerrarOtras)} noValidate className="border rounded-3 p-3">
              <p className="small text-start mb-2">
                Por seguridad, confirma tu contraseña actual. Esta sesión seguirá
                abierta.
              </p>
              <CampoPassword
                id="passwordActual"
                label="Contraseña actual"
                error={errors.passwordActual?.message}
                disabled={enviandoOtras}
                {...register("passwordActual")}
              />

              {errorOtras && (
                <p className="text-danger fw-semibold text-center">{errorOtras}</p>
              )}

              <div className="d-flex gap-2">
                <button
                  type="button"
                  className={`btn btn-outline-secondary flex-fill ${pantalla.boton}`}
                  disabled={enviandoOtras}
                  onClick={cancelarFormOtras}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`btn btn-danger flex-fill fw-semibold text-nowrap ${pantalla.boton}`}
                  disabled={enviandoOtras}
                >
                  {enviandoOtras ? "Cerrando..." : "Cerrar las demás"}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </PantallaConfiguracion>
  );
}
