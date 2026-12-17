"use client";

import { useState, type SubmitEvent } from "react";
import { FiAlertTriangle } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  apiDelete,
  isApiError,
  isApiErrorCode,
  isRateLimit,
  isValidationFailed,
  getValidationErrors,
  getUserMessage,
  ApiErrorCode,
} from "@/lib/apiClient";
import CampoPassword from "../CampoPassword";
import PantallaConfiguracion from "../PantallaConfiguracion";
import pantalla from "@/app/ui/configuracion/pantalla.module.css";

export default function EliminarCuenta() {
  const router = useRouter();
  const { fetchWithAuth, logout } = useAuth();
  const [confirmacion, setConfirmacion] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [eliminada, setEliminada] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [errorPassword, setErrorPassword] = useState("");

  const puedeEliminar =
    confirmacion === "ELIMINAR" && password.length > 0 && !loading && !eliminada;

  const eliminarCuenta = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!puedeEliminar) return;

    setLoading(true);
    setMensaje("");
    setErrorPassword("");

    try {
      const data = await apiDelete<{ msg: string }>(
        fetchWithAuth,
        '/api/usuarios/delete',
        { passwordActual: password }
      );

      setEliminada(true);
      setPassword("");
      setMensaje(data.msg);

      // Esperar un momento y cerrar sesión
      setTimeout(async () => {
        await logout(); // limpia cookies + estado
        router.push("/cuentas/login");
      }, 2000);

    } catch (error) {
      // Se decide siempre por code, nunca por detail.
      if (isApiErrorCode(error, ApiErrorCode.INVALID_CURRENT_PASSWORD)) {
        setErrorPassword("La contraseña es incorrecta.");
      } else if (isValidationFailed(error)) {
        const campo = getValidationErrors(error)?.find(
          (e) => e.field === "passwordActual"
        );
        if (campo) setErrorPassword(campo.message);
        else setMensaje(getUserMessage(error, 'eliminar_cuenta'));
      } else if (isRateLimit(error)) {
        setMensaje(
          isApiErrorCode(error, ApiErrorCode.PASSWORD_BLOCKED)
            ? "Demasiados intentos con contraseña incorrecta. Espera unos minutos e intenta de nuevo."
            : getUserMessage(error, 'eliminar_cuenta')
        );
      } else if (isApiErrorCode(error, ApiErrorCode.ACCOUNT_RESTRICTED)) {
        // El único 403 «de sesión» aquí es la cuenta restringida (estatus 2 o 3);
        // no significa que la sesión haya dejado de ser válida.
        setMensaje(
          "Tu cuenta está restringida y no puedes eliminarla por ahora. Contacta a soporte."
        );
      } else if (isApiErrorCode(error, ApiErrorCode.FORBIDDEN)) {
        // 403 FORBIDDEN = cuenta no activada (verificar correo), no sesión inválida.
        setMensaje(
          "Tu cuenta no está activada. Verifica tu correo o contacta a soporte."
        );
      } else {
        setMensaje(
          isApiError(error)
            ? getUserMessage(error, 'eliminar_cuenta')
            : "Ocurrió un error al eliminar tu cuenta."
        );
      }
    }
     finally {
      setLoading(false);
    }
  };

  return (
    <PantallaConfiguracion titulo="Eliminar cuenta">
      <div className="text-center">

        <FiAlertTriangle size={40} className="text-danger mb-3" aria-hidden="true" />

        <h5 className="fw-bold mb-3 text-danger">
          Esta acción es irreversible
        </h5>

        <p className="text-secondary mb-4">
          Al eliminar tu cuenta, se borrarán permanentemente tus publicaciones,
          comentarios, me gusta, seguidores y toda tu información asociada.
        </p>
      </div>

      <form onSubmit={eliminarCuenta} noValidate>
        <div className="mb-3">
          <label className="form-label fw-medium" htmlFor="confirmacion">
            Para confirmar, escribe <span className="text-danger fw-bold">ELIMINAR</span>
          </label>
          <input
            id="confirmacion"
            type="text"
            className={`form-control ${pantalla.campo}`}
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            disabled={loading || eliminada}
          />
        </div>

        <CampoPassword
          id="passwordActual"
          label="Contraseña actual"
          error={errorPassword}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errorPassword) setErrorPassword("");
          }}
          disabled={loading || eliminada}
        />

        <button
          type="submit"
          disabled={!puedeEliminar}
          className={`btn btn-danger w-100 fw-semibold mt-2 ${pantalla.boton}`}
        >
          {loading ? "Eliminando..." : "Eliminar definitivamente"}
        </button>

        {mensaje && (
          <p
            role="status"
            className={`mt-3 text-center fw-semibold ${
              eliminada ? "text-success" : "text-danger"
            }`}
          >
            {mensaje}
          </p>
        )}
      </form>
    </PantallaConfiguracion>
  );
}
