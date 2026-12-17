// Página de Ayuda y Soporte
// Esta página permite a un usuario autenticado enviar una solicitud de ayuda.
// Incluye validación con Zod, manejo de errores, contador de caracteres,
// prevención de doble envío y notificaciones globales.

// Indicamos que es un componente cliente (Client Component)
'use client';

// =============================
// 📦 IMPORTACIONES
// =============================

// React hooks
import { useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import ToastGlobal from '@/app/components/ToastGlobal';
import { z } from 'zod';
import { schemaAyudaSoporte } from '@/lib/validaciones';
import Link from 'next/link';
import { apiPost, isApiError, isRateLimit, getUserMessage } from '@/lib/apiClient';
import { ApiResponse } from '@/types/types';
import PantallaConfiguracion from "../PantallaConfiguracion";
import pantalla from "@/app/ui/configuracion/pantalla.module.css";

export default function AyudaSoporte() {

  // =============================
  // 🔹 Hooks y estados
  // =============================

  const { fetchWithAuth } = useAuth();

  // Tipo de problema seleccionado
  const [tipoAyuda, setTipoAyuda] = useState('');

  // Mensaje escrito por el usuario
  const [mensaje, setMensaje] = useState('');

  // Estado de carga para prevenir doble envío
  const [loading, setLoading] = useState(false);

  // Errores del formulario (controlados manualmente)
  const [formErrors, setFormErrors] = useState<{
    tipo_problema?: string;
    descripcion_problema_usuario?: string;
  }>({});

  // Toast
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'danger' | 'creacion'>('creacion');

  // =============================
  // 🚀 Envío del formulario
  // =============================

  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();

    // Previene doble envío si ya está cargando
    if (loading) return;

    try {

      // Validación con Zod
      const parsed = schemaAyudaSoporte.parse({
        tipo_problema: tipoAyuda,
        descripcion_problema_usuario: mensaje
      });

      // Limpiamos errores previos
      setFormErrors({});
      setLoading(true);

      const data = await apiPost<ApiResponse<{ ticketId: string }>>(
        fetchWithAuth,
        '/api/ayuda-soporte/envio-correo',
        parsed
      );

      setToastType('success');
      setToastMessage(
        `Solicitud enviada correctamente 🎟 Ticket: ${data.data.ticketId}`
      );

      setTipoAyuda('');
      setMensaje('');

    } catch (error: any) {

      if (error instanceof z.ZodError) {
        const errors: any = {};
        error.issues.forEach((err) => {
          errors[err.path[0]] = err.message;
        });
        setFormErrors(errors);
      } else if (isApiError(error)) {
        setToastType('danger');
        setToastMessage(
          isRateLimit(error)
            ? getUserMessage(error, 'soporte')
            : getUserMessage(error, 'soporte')
        );
      } else {
        setToastType('danger');
        setToastMessage("Error inesperado.");
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PantallaConfiguracion titulo="Ayuda y soporte">
        <h6 className="fw-bold mb-3">
          ¿En qué podemos ayudarte?
        </h6>

        <form onSubmit={handleSubmit} noValidate>

          {/* =============================
              🔹 SELECT TIPO PROBLEMA
          ============================== */}
          <div className="mb-3">
            <label className="form-label fw-medium" htmlFor="tipoAyuda">
              Tipo de ayuda
            </label>

            <select
              id="tipoAyuda"
              className={`form-select ${pantalla.campo} ${formErrors.tipo_problema ? 'is-invalid' : ''}`}
              value={tipoAyuda}
              onChange={(e) => {
                setTipoAyuda(e.target.value);
                setFormErrors(prev => ({ ...prev, tipo_problema: undefined }));
              }}
              disabled={loading}
            >
              <option value="">Selecciona una opción</option>
              <option value="cuenta">Problemas con mi cuenta</option>
              <option value="publicacion">Problemas con una publicación</option>
              <option value="seguridad">Seguridad o acceso</option>
              <option value="reporte">Reportar usuario</option>
              <option value="otro">Otro</option>
            </select>

            {formErrors.tipo_problema && (
              <div className="invalid-feedback">
                {formErrors.tipo_problema}
              </div>
            )}
          </div>

          {/* =============================
              🔹 TEXTAREA MENSAJE
          ============================== */}
          <div className="mb-2">
            <label className="form-label fw-medium" htmlFor="descripcionProblema">
              Describe tu problema
            </label>

            <textarea
              id="descripcionProblema"
              className={`form-control ${formErrors.descripcion_problema_usuario ? 'is-invalid' : ''}`}
              rows={4}
              maxLength={1000}
              placeholder="Explícanos con el mayor detalle posible..."
              value={mensaje}
              onChange={(e) => {
                setMensaje(e.target.value);
                setFormErrors(prev => ({ ...prev, descripcion_problema_usuario: undefined }));
              }}
              disabled={loading}
            />

            {formErrors.descripcion_problema_usuario && (
              <div className="invalid-feedback">
                {formErrors.descripcion_problema_usuario}
              </div>
            )}
          </div>

          {/* =============================
              🔹 CONTADOR CARACTERES
          ============================== */}
          <div className={`text-end small mb-3 ${
            mensaje.length > 900 ? 'text-danger' : 'text-muted'
          }`}>
            {mensaje.length}/1000 caracteres
          </div>

          {/* =============================
              🔹 BOTÓN ENVÍO
          ============================== */}
          <div className="d-grid">
            <button
              type="submit"
              className={`btn btn-tlx ${pantalla.boton}`}
              disabled={loading}
            >
              {loading ? 'Enviando...' : 'Enviar solicitud'}
            </button>
          </div>

        </form>

        {/* =============================
            🔹 SECCIÓN LEGAL
        ============================== */}
        <div className="mt-4 pt-3 border-top text-center small text-muted">
          <p className="mb-2">
            Al enviar esta solicitud aceptas nuestras políticas.
          </p>

          <div className="d-flex justify-content-center align-items-center flex-wrap column-gap-2">

            <Link 
              href="/legal/politica-de-privacidad"
              className={`d-inline-flex align-items-center text-decoration-none fw-semibold ${pantalla.boton}`}
              target="_blank"
            >
              Política de privacidad
            </Link>

            <span>·</span>

            <Link 
              href="/legal/terminos-y-condiciones"
              className={`d-inline-flex align-items-center text-decoration-none fw-semibold ${pantalla.boton}`}
              target="_blank"
            >
              Términos y condiciones
            </Link>

            <span>·</span>

            <Link 
              href="/contacto"
              className={`d-inline-flex align-items-center text-decoration-none fw-semibold ${pantalla.boton}`}
              target="_blank"
            >
              Contacto
            </Link>

          </div>
        </div>
      </PantallaConfiguracion>

      {/* =============================
          🔹 TOAST GLOBAL
      ============================== */}
      <ToastGlobal
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage('')}
      />
    </>
  );
}
