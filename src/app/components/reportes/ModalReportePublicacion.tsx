"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FiFlag, FiX } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";
import { CATEGORIAS_REPORTE, reporteSchema, ReporteFormData } from "@/lib/validaciones";
import {
  apiPost,
  ApiErrorCode,
  getApiErrorCode,
  getUserMessage,
} from "@/lib/apiClient";
import { ReporteResponse } from "@/types/types";
import { useModal } from "@/app/hooks/useModal";
import estilos from "@/app/ui/reportes/reporte.module.css";
import formulario from "@/app/ui/posteos/CrearPosteoModal.module.css";
import perfil from "@/app/ui/perfil/perfil.module.css";

interface ModalReportePublicacionProps {
  isOpen: boolean;
  posteoId: string;
  /** reported: true si el reporte se guardó; conflict: true si el backend rechazó con 409 (ya reportado). */
  onFinish: (reported: boolean, conflict?: boolean) => void;
}

const MAX_DESCRIPCION = 200;

export default function ModalReportePublicacion({
  isOpen,
  posteoId,
  onFinish,
}: ModalReportePublicacionProps) {
  const { fetchWithAuth } = useAuth();

  const [serverError, setServerError] = useState<string | null>(null);

  // Defensa anti-race: si el modal se desmonta mientras el POST viaja
  // (cierre por otra vía), se ignora el resultado tardío.
  // Se resetea a true al montar porque Next.js (StrictMode) desmonta y
  // remontaa el componente en desarrollo; sin el reset el flag quedaría
  // en false y bloquearía onFinish(true) tras un reporte exitoso.
  const activoRef = useRef(true);

  useEffect(() => {
    activoRef.current = true;
    return () => {
      activoRef.current = false;
    };
  }, []);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ReporteFormData>({
    resolver: zodResolver(reporteSchema),
    defaultValues: { categoria: undefined, descripcion: "" },
  });

  const cerrar = () => {
    if (!isSubmitting) onFinish(false);
  };
  useModal({ abierto: isOpen, onClose: cerrar });

  // Autofocus en el primer radio al abrir (mejora la navegación por teclado).
  useEffect(() => {
    if (isOpen) {
      const firstRadio = document.querySelector<HTMLInputElement>(
        'input[name="categoria"]'
      );
      firstRadio?.focus();
    }
  }, [isOpen]);

  const categoria = watch("categoria");
  const descripcion = watch("descripcion") ?? "";
  const mostrarDescripcion = categoria === "otro";

  const onSubmit = async (data: ReporteFormData) => {
    setServerError(null);

    const body: Record<string, string | null> = {
      categoria: data.categoria,
      descripcion: data.categoria === "otro" ? (data.descripcion ?? null) : null,
    };

    try {
      await apiPost<ReporteResponse>(
        fetchWithAuth,
        `/api/reportes/${posteoId}`,
        body
      );

      if (!activoRef.current) return;
      onFinish(true);
    } catch (err) {
      if (!activoRef.current) return;
      const code = getApiErrorCode(err);
      if (code === ApiErrorCode.CONFLICT) {
        // Ya reportado: cierra el sub-modal y avisa al padre para deshabilitar el botón.
        onFinish(false, true);
        return;
      }
      const msg = getUserMessage(err, "reportar");
      console.error(msg, err);
      setServerError(msg);
    }
  };

  if (!isOpen) return null;

  return (
        <div
          className={`${perfil.lista_fondo} ${perfil.opciones_fondo}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) cerrar();
          }}
        >
          <div
            className={`${perfil.lista_modal} ${formulario.modal} shadow-lg`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reporte-titulo"
          >
            <div className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}>
              <h2 id="reporte-titulo" className={`${perfil.modal_titulo} d-flex align-items-center gap-2 mb-0`}>
                <FiFlag size={18} className="text-danger" aria-hidden="true" />
                Reportar publicación
              </h2>
              <button
                type="button"
                className={perfil.modal_cerrar}
                onClick={cerrar}
                disabled={isSubmitting}
                aria-label="Cerrar"
              >
                <FiX size={20} aria-hidden="true" />
              </button>
            </div>

            <div className={`${perfil.lista_cuerpo} p-3`}>
              <p className="text-muted small mb-3">
                Tu reporte es anónimo. La publicación se ocultará para ti.
              </p>

              <form id="form-reporte" onSubmit={handleSubmit(onSubmit)} noValidate>
                {/* Categorías */}
                <fieldset disabled={isSubmitting}>
                  <legend className="visually-hidden">Motivo del reporte</legend>
                  <div className="d-flex flex-column gap-2 mb-3">
                    {CATEGORIAS_REPORTE.map((cat) => (
                      <label
                        key={cat.slug}
                        className={`${estilos.opcion_categoria} ${
                          categoria === cat.slug ? estilos.opcion_categoria_seleccionada : ""
                        }`}
                      >
                        <input
                          type="radio"
                          value={cat.slug}
                          {...register("categoria")}
                        />
                        <span className={estilos.texto_categoria}>{cat.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {errors.categoria && (
                  <p className="text-danger small mt-1">{errors.categoria.message}</p>
                )}

                {/* Descripción condicional para "otro" */}
                {mostrarDescripcion && (
                  <div className="mb-3">
                    <label htmlFor="reporte-descripcion" className="form-label fw-bold small">
                      Describe brevemente el motivo
                    </label>
                    <textarea
                      id="reporte-descripcion"
                      className="form-control"
                      rows={3}
                      maxLength={MAX_DESCRIPCION}
                      placeholder="Escribe el motivo del reporte..."
                      disabled={isSubmitting}
                      {...register("descripcion")}
                    />
                    <div className="d-flex justify-content-between align-items-center mt-1">
                      {errors.descripcion && (
                        <span className="text-danger small">{errors.descripcion.message}</span>
                      )}
                      <span className={estilos.contador_descripcion}>
                        {descripcion.length}/{MAX_DESCRIPCION}
                      </span>
                    </div>
                  </div>
                )}

                {serverError && (
                  <div className="alert alert-danger py-2 px-3 mb-3" role="alert">
                    {serverError}
                  </div>
                )}
              </form>
            </div>

            {/* Fuera del formulario para que quede fijo al desplazar el cuerpo */}
            <div className={`${formulario.pie} d-flex justify-content-end gap-2 p-3`}>
              <button
                type="button"
                className={`btn btn-outline-secondary ${perfil.boton_confirmar}`}
                onClick={cerrar}
                disabled={isSubmitting}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="form-reporte"
                className={`btn btn-danger ${perfil.boton_confirmar}`}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Enviando..." : "Enviar reporte"}
              </button>
            </div>
          </div>
        </div>
  );
}