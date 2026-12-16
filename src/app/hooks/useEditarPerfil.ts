'use client';

import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useAuth } from '@/context/AuthContext';
import { obtenerImagenPerfilUsuario } from '@/lib/cloudinary/obtenerImagenPerfilUsuario';
import { Municipio, UsuarioLogueado, ApiResponse } from '@/types/types';
import { apiGet, apiPut, getUserMessage, isApiError, getApiErrorMessage, ApiErrorCode } from '@/lib/apiClient';
import {
  validarNombre,
  REGEX_NOMBRE,
  EDAD_MINIMA,
  FECHA_NACIMIENTO_MIN,
  fechaNacimientoMax,
} from '@/lib/validaciones';

export const perfilSchema = z.object({
    nombre: z
      .string()
      .trim()
      .min(1, 'El nombre es requerido')
      .max(60, 'El nombre no puede exceder 60 caracteres')
      .regex(REGEX_NOMBRE, {
        message: 'El nombre contiene caracteres no permitidos',
      }),
    apellido: z
      .string()
      .trim()
      .min(1, 'El apellido es requerido')
      .max(60, 'El apellido no puede exceder 60 caracteres')
      .regex(REGEX_NOMBRE, {
        message: 'El apellido contiene caracteres no permitidos',
      }),
    fecha_nacimiento: z
      .string()
      .min(1, 'La fecha de nacimiento es obligatoria')
      .refine((date) => !isNaN(Date.parse(date)), 'Debe ingresar una fecha válida')
      // AAAA-MM-DD: el orden alfabético es el cronológico
      .refine((date) => date >= FECHA_NACIMIENTO_MIN, 'Debe ingresar una fecha válida')
      .refine((date) => date <= fechaNacimientoMax(), `Debes tener al menos ${EDAD_MINIMA} años`),
    claveMunicipio: z.string().min(1, 'Debe seleccionar un municipio'),
    genero: z.enum(['MASCULINO', 'FEMENINO', 'PREFIERO NO DECIR'], {
      error: () => ({ message: 'Debe seleccionar un género' }),
    }),
  });

export function useEditarPerfil() {
  const { user, fetchWithAuth, updateUser } = useAuth();
  
  const [formData, setFormData] = useState({
    nombre: user?.nombre_completo?.nombre || '',
    apellido: user?.nombre_completo?.apellido || '',
    correo: user?.correo || '',
    claveMunicipio: String(user?.lugar_radicacion?.claveMunicipio || ''), // 👈 fuerza a string
    nombreMunicipio: user?.lugar_radicacion?.nombreMunicipio || '',
    genero: user?.genero || '',
    url: user?.url || '',
    fecha_nacimiento: user?.fecha_nacimiento?.split('T')[0] || '',
    nombreEntidad: user?.lugar_radicacion?.nombreEntidad || 'Tlaxcala',
    claveEntidad: user?.lugar_radicacion?.claveEntidad || 29,
  });
  

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [imagenPerfil, setImagenPerfil] = useState(obtenerImagenPerfilUsuario(user!));
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type?: 'success' | 'danger' | 'creacion'; duration?: number; actions?: Array<{ label: string; onClick: () => void; variant?: 'primary' | 'outline' }> }>({ message: '' });
  const [loading, setLoading] = useState(false);

  const changedAt = user?.nombre_completo_changed_at ?? null;
  const estadoCooldown = changedAt === null
    ? { tipo: 'libre' as const }
    : (() => {
        const TREINTA_DIAS = 30 * 24 * 60 * 60 * 1000;
        const diff = Date.now() - new Date(changedAt).getTime();
        return diff >= TREINTA_DIAS
          ? { tipo: 'disponible' as const }
          : { tipo: 'cooldown' as const, diasRestantes: Math.ceil((TREINTA_DIAS - diff) / (24 * 60 * 60 * 1000)), fechaLiberacion: new Date(Date.now() + TREINTA_DIAS - diff).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }) };
      })();

  // Sin espacios al inicio ni al final, igual que se envía
  const nombreCambio =
    formData.nombre.trim() !== (user?.nombre_completo?.nombre || '') ||
    formData.apellido.trim() !== (user?.nombre_completo?.apellido || '');

  const hayCambios =
    nombreCambio ||
    formData.fecha_nacimiento !== (user?.fecha_nacimiento?.split('T')[0] || '') ||
    formData.claveMunicipio !== String(user?.lugar_radicacion?.claveMunicipio || '') ||
    formData.genero !== (user?.genero || '');

  const submitDeshabilitado = estadoCooldown.tipo === 'cooldown' && nombreCambio;

  // 🌐 Obtener municipios
  useEffect(() => {
    (async () => {
      try {
        const data = await apiGet<ApiResponse<{ municipios: Municipio[] }>>(
          fetchWithAuth,
          '/api/municipios/'
        );
        setMunicipios(data.data.municipios || []);
      } catch (err) {
        const msg = getUserMessage(err, 'actualizar_perfil');
        console.error(msg, err);
        setToast({ message: msg, type: 'danger' });
      }
    })();
  }, [fetchWithAuth]);

  // 🖊️ Manejo de inputs
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'claveMunicipio') {
      const municipio = municipios.find((m) => String(m.claveMunicipio) === String(value));
      setFormData((prev) => ({
        ...prev,
        claveMunicipio: value,
        nombreMunicipio: municipio?.nombreMunicipio ?? '',
      }));
      return setErrors((prev) => ({ ...prev, claveMunicipio: '' }));
    }

    if (name === 'nombre' || name === 'apellido') {
      setFormData((prev) => ({ ...prev, [name]: value }));
      const errorMsg = validarNombre(value);
      setErrors((prev) => ({ ...prev, [name]: errorMsg || '' }));
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  // 💾 Guardar perfil
  // El backend nunca responde 409 en este endpoint: si la `url` regenerada
  // colisiona, reintenta internamente 3 veces y termina en 500 `INTERNAL_ERROR`
  // (`docs/api/usuarios.md` § PUT /api/usuarios/update). No hay nada que
  // reintentar desde el cliente.
  const actualizarPerfil = (body: Record<string, unknown>) =>
    apiPut<ApiResponse<{ usuario: UsuarioLogueado }>>(
      fetchWithAuth,
      '/api/usuarios/update',
      body
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { nombre, apellido } = perfilSchema.parse(formData);
      setErrors({});
      setToast({ message: 'Guardando cambios...', type: 'creacion' });
      setLoading(true);

      const body = {
        nombre_completo: { nombre, apellido },
        lugar_radicacion: {
          claveEntidad: 29,
          nombreEntidad: 'Tlaxcala',
          claveMunicipio: formData.claveMunicipio,
          nombreMunicipio: formData.nombreMunicipio,
          codigoPostal: undefined,
        },
        genero: formData.genero,
        fecha_nacimiento: formData.fecha_nacimiento || null,
      };

      const data = await actualizarPerfil(body);

      const nuevaUrl = data.data.usuario.url;
      const urlAnterior = formData.url;

      updateUser(data.data.usuario);

      if (nuevaUrl !== urlAnterior) {
        setFormData((prev) => ({
          ...prev,
          url: nuevaUrl,
          nombre: data.data.usuario.nombre_completo.nombre,
          apellido: data.data.usuario.nombre_completo.apellido,
        }));
        setToast({
          message: `Tu URL de perfil cambió de @${urlAnterior} a @${nuevaUrl}. La URL anterior (@${urlAnterior}) redirige automáticamente, pero te recomendamos actualizar tus enlaces compartidos.`,
          type: 'success',
          duration: 8000,
          actions: [{
            label: 'Copiar URL nueva',
            onClick: () => navigator.clipboard.writeText(`${process.env.NEXT_PUBLIC_BASE_URL || ''}/${nuevaUrl}`),
            variant: 'primary',
          }],
        });
      } else {
        setToast({ message: 'Perfil actualizado correctamente', type: 'success' });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        // El primer error de cada campo es el más preciso
        error.issues.forEach((err) => (fieldErrors[err.path[0] as string] ??= err.message));
        setErrors(fieldErrors);
        setToast({ message: 'Por favor corrige los campos en rojo', type: 'danger' });
      } else if (isApiError(error) && error.data?.code === ApiErrorCode.RATE_LIMIT_EXCEEDED) {
        const segundos = (error.data.retry_after as number) || 2592000;
        const dias = Math.ceil(segundos / 86400);
        setToast({
          message: `Solo puedes cambiar tu nombre cada 30 días. Vuelve a intentarlo en ${dias} día(s).`,
          type: 'danger',
        });
      } else {
        const msg = getApiErrorMessage(error, getUserMessage(error, 'actualizar_perfil'));
        console.error(msg, error);
        setToast({ message: msg, type: 'danger' });
      }
    } finally {
      setLoading(false);
    }
  };

  return {
    user,
    formData,
    errors,
    municipios,
    imagenPerfil,
    showModal,
    loading,
    toast,
    setToast,
    setShowModal,
    setImagenPerfil,
    handleChange,
    handleSubmit,
    estadoCooldown,
    submitDeshabilitado,
    nombreCambio,
    hayCambios,
  };
}
