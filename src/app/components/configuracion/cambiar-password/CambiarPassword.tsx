"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FiCheckCircle } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";
import {
  apiPut,
  isApiErrorCode,
  isRateLimit,
  isValidationFailed,
  getValidationErrors,
  getUserMessage,
  isApiError,
  ApiErrorCode,
} from "@/lib/apiClient";
import {
  cambiarPasswordSchema,
  CambiarPasswordSchema,
} from "@/lib/validaciones";
import type { ApiResponse } from "@/types/types";
import CampoPassword from "../CampoPassword";
import PantallaConfiguracion from "../PantallaConfiguracion";
import PasswordRequisitos from "../editar-perfil/PasswordRequisitos";

export default function CambiarPassword() {
  const { fetchWithAuth } = useAuth();
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors },
  } = useForm<CambiarPasswordSchema>({
    resolver: zodResolver(cambiarPasswordSchema),
    defaultValues: { passwordActual: "", passwordNueva: "", confirmPassword: "" },
  });

  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [sesionesCerradas, setSesionesCerradas] = useState<number | null>(null);
  const [showRequisitos, setShowRequisitos] = useState(false);

  const passwordNueva = watch("passwordNueva");
  const exito = sesionesCerradas !== null;

  const onSubmit = async (data: CambiarPasswordSchema) => {
    setServerError("");
    setLoading(true);
    try {
      const resp = await apiPut<ApiResponse<{ sesionesCerradas?: number }>>(
        fetchWithAuth,
        "/api/usuarios/password",
        { passwordActual: data.passwordActual, passwordNueva: data.passwordNueva }
      );
      reset();
      setShowRequisitos(false);
      setSesionesCerradas(resp.data?.sesionesCerradas ?? 0);
    } catch (err) {
      // Se decide siempre por code, nunca por detail.
      if (isApiErrorCode(err, ApiErrorCode.INVALID_CURRENT_PASSWORD)) {
        setError("passwordActual", { message: "La contraseña actual es incorrecta." });
      } else if (isValidationFailed(err)) {
        const lista = getValidationErrors(err) ?? [];
        const codigos = isApiError(err) ? err.data.errors ?? [] : [];
        let asignado = false;
        for (const e of lista) {
          if (e.field === "passwordNueva" || e.field === "passwordActual") {
            const igual = codigos.some(
              (c) => c.field === e.field && c.code === "SAME_AS_CURRENT"
            );
            setError(e.field, {
              message: igual
                ? "La nueva contraseña no puede ser igual a la actual."
                : e.message,
            });
            asignado = true;
          }
        }
        if (!asignado) setServerError(getUserMessage(err, "cambiar_password"));
      } else if (isRateLimit(err)) {
        setServerError(
          isApiErrorCode(err, ApiErrorCode.PASSWORD_BLOCKED)
            ? "Demasiados intentos con contraseña incorrecta. Espera unos minutos e intenta de nuevo."
            : getUserMessage(err, "cambiar_password")
        );
      } else if (isApiErrorCode(err, ApiErrorCode.ACCOUNT_RESTRICTED)) {
        // El único 403 de este endpoint es la cuenta restringida (estatus 2 o 3);
        // no significa que la sesión haya dejado de ser válida.
        setServerError(
          "Tu cuenta está restringida y no puedes cambiar la contraseña por ahora. Contacta a soporte."
        );
      } else if (isApiErrorCode(err, ApiErrorCode.FORBIDDEN)) {
        // 403 FORBIDDEN = cuenta no activada (verificar correo), no sesión inválida.
        setServerError(
          "Tu cuenta no está activada. Verifica tu correo o contacta a soporte."
        );
      } else {
        setServerError(
          isApiError(err)
            ? getUserMessage(err, "cambiar_password")
            : "Ocurrió un error al cambiar tu contraseña."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <PantallaConfiguracion titulo="Cambiar contraseña">
      {exito && (
        <div className="alert alert-success d-flex align-items-start gap-2" role="status">
          <FiCheckCircle size={20} className="flex-shrink-0 mt-1" />
          <div>
            <strong>Contraseña actualizada.</strong>{" "}
            {sesionesCerradas > 0
              ? `Por seguridad, se cerraron ${sesionesCerradas} ${
                  sesionesCerradas === 1 ? "otra sesión" : "otras sesiones"
                } en tus demás dispositivos. Esta sesión sigue activa.`
              : "No había otras sesiones abiertas. Esta sesión sigue activa."}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CampoPassword
          id="passwordActual"
          label="Contraseña actual"
          error={errors.passwordActual?.message}
          disabled={loading || exito}
          {...register("passwordActual")}
        />
        <CampoPassword
          id="passwordNueva"
          label="Nueva contraseña"
          autoComplete="new-password"
          error={errors.passwordNueva?.message}
          disabled={loading || exito}
          {...register("passwordNueva", { onBlur: () => setShowRequisitos(false) })}
          onFocus={() => setShowRequisitos(true)}
        />
        <PasswordRequisitos password={passwordNueva ?? ""} visible={showRequisitos} />
        <CampoPassword
          id="confirmPassword"
          label="Confirmar nueva contraseña"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          disabled={loading || exito}
          {...register("confirmPassword")}
        />

        {serverError && (
          <p className="text-danger fw-semibold text-center">{serverError}</p>
        )}

        <button
          type="submit"
          className="btn btn-tlx w-100"
          disabled={loading || exito}
        >
          {loading ? "Guardando..." : "Cambiar contraseña"}
        </button>
      </form>
    </PantallaConfiguracion>
  );
}
