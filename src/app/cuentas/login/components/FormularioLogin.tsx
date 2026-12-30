'use client';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import loginEstilos from "../../../ui/cuentas/login/login.module.css";
import { useState } from 'react';
import { z } from 'zod';
import { apiPost, isApiError, isRateLimit, ApiErrorCode, getUserMessage } from '@/lib/apiClient';
import { leerRegreso } from '@/lib/rutas';
import { UsuarioLogueado, ApiResponse, MotivoCierreSesion } from '@/types/types';

const schema = z.object({
    correo: z.string().email('Correo inválido'),
    password: z.string().min(1, 'La contraseña es obligatoria'),
});

/** Mensajes del cierre de sesión decidido por el backend (F8b / F5), por `code`. */
const MENSAJES_CIERRE_SESION: Record<MotivoCierreSesion, string> = {
    sesion_revocada:
        'Tu sesión terminó. Puede deberse a un cambio de contraseña, a que se cerró desde otro dispositivo o a una actualización de seguridad. Inicia sesión de nuevo.',
    cuenta_restringida:
        'Tu cuenta está restringida y no puedes usarla por ahora. Si crees que es un error, contacta a soporte.',
};

export default function FormularioLogin() {
    const { login, motivoCierreSesion } = useAuth();
    const router = useRouter();

    const [formData, setFormData] = useState({ correo: '', password: '' });
    const [errors, setErrors] = useState<{ correo?: string; password?: string }>({});
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);
  
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData({ ...formData, [e.target.id]: e.target.value });
      setErrors({ ...errors, [e.target.id]: '' });
    };
  
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setServerError('');
      
      const result = schema.safeParse(formData);
  
      if (!result.success) {
        const formErrors: typeof errors = {};
        result.error.issues.forEach((err) => {
          if (err.path[0]) {
            formErrors[err.path[0] as keyof typeof errors] = err.message;
          }
        });
        setErrors(formErrors);
        return;
      }
  
      try {
        setLoading(true);
        const data = await apiPost<ApiResponse<{ usuario: UsuarioLogueado }>>(
          fetch,
          '/api/auth/login',
          formData
        );
  
        login(data.data.usuario);
        const regreso = leerRegreso();
        if (regreso) router.replace(regreso);
        else router.push('/inicio');
      } catch (error) {
        if (isApiError(error)) {
          const code = error.data?.code;
          if (isRateLimit(error)) {
            setServerError(getUserMessage(error, 'registro'));
          } else if (code === ApiErrorCode.UNAUTHORIZED) {
            setServerError('Correo o contraseña incorrectos.');
          } else if (code === ApiErrorCode.FORBIDDEN) {
            // Los dos 403 del login («Cuenta no verificada» y «Cuenta no activada»)
            // comparten el code `FORBIDDEN`; no se distinguen por `detail`.
            setServerError(
              'No puedes iniciar sesión con esta cuenta. Si acabas de registrarte, revisa tu correo para verificarla; si el problema continúa, contacta a soporte.'
            );
          } else {
            setServerError(getUserMessage(error, 'registro'));
          }
        } else {
          setServerError('Error en el servidor');
        }
      } finally {
          setLoading(false);
      }
    };
    
    return (
      <form
        className={loginEstilos.formulario_login}
        onSubmit={handleSubmit}
        noValidate
      >
        {/* Aviso de sesión cerrada por el servidor */}
        {motivoCierreSesion && (
          <p className={loginEstilos.aviso_sesion} role="status">
            {MENSAJES_CIERRE_SESION[motivoCierreSesion]}
          </p>
        )}

        {/* Correo */}
        <div className={loginEstilos.contenedor_inputs_login}>
          <label htmlFor="correo" className={loginEstilos.label}>
            Correo electrónico
          </label>
          <input
            type="email"
            className={`form-control ${loginEstilos.inputs_crear_cuenta} ${
              errors.correo ? 'is-invalid' : ''
            }`}
            id="correo"
            placeholder="tucorreo@ejemplo.com"
            value={formData.correo}
            onChange={handleChange}
            autoComplete="email"
          />
          {errors.correo && (
            <div className="invalid-feedback">{errors.correo}</div>
          )}
        </div>
      
        {/* Password */}
        <div className={loginEstilos.contenedor_inputs_login}>
          <label htmlFor="password" className={loginEstilos.label}>
            Contraseña
          </label>
          <input
            type="password"
            className={`form-control ${loginEstilos.inputs_crear_cuenta} ${
              errors.password ? 'is-invalid' : ''
            }`}
            id="password"
            placeholder="••••••••"
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
          />
          {errors.password && (
            <div className="invalid-feedback">{errors.password}</div>
          )}
        </div>
      
        {/* Error servidor */}
        {serverError && (
          <p className={loginEstilos.error_servidor}>
            {serverError}
          </p>
        )}
      
        {/* Botón */}
        <button
          type="submit"
          className="btn btn-tlx rounded-pill w-100 mt-2"
          disabled={loading}
        >
          {loading ? 'Iniciando sesión…' : 'Iniciar sesión'}
        </button>
      </form>
    
    );
}