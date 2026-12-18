// Funcion para validar formulario de registro
// Zod
import { z } from "zod";
import { tieneUrlsNoPermitidas, MENSAJE_URL_NO_PERMITIDA } from "./enlaces";

// ======================================
// 📦 Constantes de subida de imágenes (compartidas con el backend)
// ======================================
export const MAX_IMAGEN_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_IMAGEN_MB = 8;
export const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

// ======================================
// 📝 Constantes de texto de posteos y comentarios
// ======================================
export const MAX_TEXTO_POSTEO = 500;
export const MAX_TEXTO_COMENTARIO = 250;

//* Esquema de validación para el formulario de registro
export const usuarioSchema = z.object({
    nombre: z
      .string()
      .trim()
      .min(1, { message: "El nombre es requerido" })
      .max(60, { message: "El nombre no puede exceder 60 caracteres" })
      .regex(/^[a-zA-Z0-9áéíóúñÁÉÍÓÚÑ .'\-]+$/, {
        message: "El nombre contiene caracteres no permitidos",
      }),
    apellido: z
      .string()
      .trim()
      .min(1, { message: "El apellido es requerido" })
      .max(60, { message: "El apellido no puede exceder 60 caracteres" })
      .regex(/^[a-zA-Z0-9áéíóúñÁÉÍÓÚÑ .'\-]+$/, {
        message: "El apellido contiene caracteres no permitidos",
      }),
    correo: z.email({ message: "Ingresa un correo válido" }),
    password: z
        .string()
        .min(8, { message: "La contraseña debe tener al menos 8 caracteres" })
        .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
        .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
        .regex(/[0-9]/, { message: "Debe contener al menos un número" })
        .regex(/[^A-Za-z0-9]/, { message: "Debe contener al menos un carácter especial" })
});
// Tipo derivado del esquema
export type UsuarioSchema = z.infer<typeof usuarioSchema>;

// Validar el input para envio de correo para restablecer la contraseña 
// extencion del esquema de usuarioSchema
export const correoSchema = usuarioSchema.pick({ correo: true });
// Validar la contraseña de la pagina para restablecer contraseña
// extension del esquema de usuarioSchema
export const passwordSchema = usuarioSchema.pick({ password: true });
//* Confirmar la contraseña
// extension del esquema de usuarioSchema
export const resetPasswordSchema = passwordSchema.extend({
	confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
	message: "Las contraseñas no coinciden",
	path: ["confirmPassword"],
});
// tipo de resetPasswordSchema
// Restablecer contraseña
export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>;

// Cambio de contraseña (PUT /api/usuarios/password). Misma complejidad que el
// registro para la nueva; la actual solo debe existir (no se valida su formato).
export const MAX_PASSWORD = 128;
export const cambiarPasswordSchema = z
	.object({
		passwordActual: z
			.string()
			.min(1, { message: "Ingresa tu contraseña actual" })
			.max(MAX_PASSWORD, { message: `Máximo ${MAX_PASSWORD} caracteres` }),
		passwordNueva: usuarioSchema.shape.password.max(MAX_PASSWORD, {
			message: `Máximo ${MAX_PASSWORD} caracteres`,
		}),
		confirmPassword: z.string().min(1, { message: "Confirma tu nueva contraseña" }),
	})
	.refine((data) => data.passwordNueva === data.confirmPassword, {
		message: "Las contraseñas no coinciden",
		path: ["confirmPassword"],
	});
export type CambiarPasswordSchema = z.infer<typeof cambiarPasswordSchema>;

// Cerrar todas las demás sesiones (DELETE /api/auth/sesiones/otras, step-up).
// La contraseña actual solo debe existir; no se valida su formato.
export const cerrarOtrasSesionesSchema = z.object({
	passwordActual: z
		.string()
		.min(1, { message: "Ingresa tu contraseña actual" })
		.max(MAX_PASSWORD, { message: `Máximo ${MAX_PASSWORD} caracteres` }),
});
export type CerrarOtrasSesionesSchema = z.infer<typeof cerrarOtrasSesionesSchema>;

// Esquema base sin refine
export const posteoBaseSchema = z.object({
    texto: z
    .string()
    .max(MAX_TEXTO_POSTEO, { message: "El texto no puede exceder 500 caracteres" })
    .refine((val) => !tieneUrlsNoPermitidas(val), { message: MENSAJE_URL_NO_PERMITIDA })
    .optional(),
    file: z
        .instanceof(File)
        .refine((file) => file.size <= MAX_IMAGEN_BYTES, {
            //? Este mensaje de error debe ser igual al que se ponga en el archivo CrearPosteoModal.tsx, de lo contrario prodria crearse un error
        message: `La imagen no debe superar los ${MAX_IMAGEN_MB} MB`,
        })
        .refine(
        (file) => ALLOWED_MIME_TYPES.includes(file.type),
        {
            //? Mnesaje que se muestra de error en el formulario
            message: "No se admite este tipo de archivo.",
        }
        )
        .optional(),
    visibilidad: z.enum(['publico', 'perfil']).default('publico'),
});

// Esquema completo con la regla extra
export const posteoSchema = posteoBaseSchema.refine(
  (data) => data.texto?.trim() !== "" || data.file,
  {
    message: "Debes escribir una descripción o subir una imagen",
    path: ["file"],
  }
);

// Esquema para editar un posteo
/**
 * Bloquea spam típico. Las URLs no van aquí: las valida tieneUrlsNoPermitidas
 * (solo enlaces de Google Maps, misma regla que el backend).
 */
const spamRegex = /(free money|click here|suscríbete|followers|porno|xxx)/i;
export const editarPosteoSchema = z.object({
  visibilidad: z.enum(['publico', 'perfil']).optional(),
  texto: z
    .string()
    .trim()
    // .min(1, "El texto no puede estar vacío")
    .max(MAX_TEXTO_POSTEO, "El texto no puede exceder 500 caracteres")
    .optional() // Permite que sea undefined
    .or(z.literal("")) // Permite que sea un string vacío
    .refine((val) => {
      // Si no hay texto, saltamos la validación de spam
      if (!val) return true;
      return !spamRegex.test(val);
    }, {
      message: "Tu texto parece contener spam ❌",
    })
    .refine((val) => !val || !tieneUrlsNoPermitidas(val), {
      message: MENSAJE_URL_NO_PERMITIDA,
    })
});

// Schema para formulario de ayuda y soporte, envio de correo ellectronico
export const schemaAyudaSoporte = z.object({
  tipo_problema: z.enum([
    "cuenta",
    "publicacion",
    "seguridad",
    "reporte",
    "otro"
  ], {
    error: () => ({ message: "Debes seleccionar un tipo de ayuda." })
  }),
  descripcion_problema_usuario: z
    .string()
    .trim()
    .min(15, "La descripción debe tener al menos 15 caracteres.")
    .max(1000, "La descripción no puede exceder 1000 caracteres.")
});


export type PosteoSchema = z.infer<typeof posteoSchema>;

// Schema para crear comentarios (reusa spamRegex de editarPosteoSchema)
export const comentarioSchema = z.object({
  texto: z
    .string()
    .trim()
    .min(1, "El comentario no puede estar vacío")
    .max(MAX_TEXTO_COMENTARIO, "El comentario no puede exceder 250 caracteres")
    .refine((val) => !spamRegex.test(val), {
      message: "El comentario parece contener spam",
    })
    .refine((val) => !tieneUrlsNoPermitidas(val), {
      message: MENSAJE_URL_NO_PERMITIDA,
    }),
});
export type ComentarioFormData = z.infer<typeof comentarioSchema>;

// Validacion para extenciones de imagen de perfil
export const imageFileSchema = z
  .instanceof(File)
  .refine((file) => ALLOWED_MIME_TYPES.includes(file.type), {
    message: "Solo se permiten archivos de imagen (JPG, JPEG, PNG o WebP)",
  })
  .refine((file) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    return ext && ALLOWED_EXTENSIONS.includes(ext);
  }, {
    message: "Extensión no válida. Solo JPG, JPEG, PNG o WebP.",
  });

export const REGEX_NOMBRE = /^[a-zA-Z0-9áéíóúñÁÉÍÓÚÑ .'\-]+$/;
export const MAX_NOMBRE = 60;

export function validarNombre(valor: string): string | null {
  if (!valor.trim()) return "El campo es obligatorio";
  if (valor.length > MAX_NOMBRE) return `Máximo ${MAX_NOMBRE} caracteres`;
  if (!REGEX_NOMBRE.test(valor)) return "Sólo letras, números, espacios, '.', '-' y apóstrofo";
  return null;
}

// Validación espejo client-side de ubicación al publicar/editar posteos.
// Solo UX: la autoritativa es el backend. El frontend nunca envía nombres,
// sólo la clave INEGI de la localidad (4 dígitos con ceros, ej. "0024").
export const REGEX_CLAVE_LOCALIDAD = /^\d{4}$/;

export function validarUbicacionPost(
  municipioId?: string | null,
  localidadClave?: string | null
): string | null {
  // localidadClave requiere municipio; municipio puede ir solo
  if (localidadClave && !REGEX_CLAVE_LOCALIDAD.test(localidadClave)) {
    return "La clave de la localidad debe ser una clave INEGI de 4 dígitos";
  }
  if (localidadClave && !municipioId) {
    return "Selecciona primero un municipio";
  }
  return null;
}

// ======================================
// 📦 Reportes de publicación
// ======================================
// Categorías predefinidas (mirror del backend). El `slug` viaja en el body,
// el `label` alimenta la UI y la `prioridad` la usa la moderación (Fase 2).
export const CATEGORIAS_REPORTE = [
  { slug: 'contenido_inapropiado', label: 'Contenido inapropiado (desnudez/sexual)', prioridad: 1 },
  { slug: 'contenido_ofensivo', label: 'Contenido ofensivo o discurso de odio', prioridad: 2 },
  { slug: 'acoso_bullying', label: 'Acoso o bullying', prioridad: 3 },
  { slug: 'suplantacion_identidad', label: 'Suplantación de identidad', prioridad: 4 },
  { slug: 'informacion_falsa', label: 'Información falsa', prioridad: 5 },
  { slug: 'spam', label: 'Spam o publicidad no autorizada', prioridad: 6 },
  { slug: 'no_es_tlaxcala', label: 'No es una imagen de Tlaxcala', prioridad: 7 },
  { slug: 'otro', label: 'Otro', prioridad: 8 },
] as const;

export type CategoriaReporteSlug = (typeof CATEGORIAS_REPORTE)[number]['slug'];

// Zod requiere un tuple [T, ...T[]] para z.enum(); .map() devuelve T[]
// por lo que se castea al tuple mínimo para satisfacer el tipo.
const categoriaSlugs = CATEGORIAS_REPORTE.map((c) => c.slug) as [
  CategoriaReporteSlug,
  ...CategoriaReporteSlug[],
];

// Mensaje de confirmación mostrado por el frontend al reportar un posteo.
// Centralizado porque aparece en el feed, el grid del perfil y la página de perfil.
export const MENSAJE_REPORTE_EXITOSO =
  'Reporte recibido. Esta publicación ya no aparecerá en tu feed.';

// NOTA: a diferencia de comentarioSchema y editarPosteoSchema, NO se aplica
// spamRegex. La descripción de un reporte es para moderación (Fase 2), no se
// renderiza públicamente; filtrar URLs bloquearía descripciones legítimas
// usadas como evidencia (ej. "esta foto es de https://...").
//
// NOTA: maxLength=200 en el textarea cuenta caracteres crudos; Zod valida
// el valor post-trim. Un texto con trailing spaces puede ser válido para el
// backend pero bloqueado por maxLength — se acepta como trade-off por mantener
// la red de seguridad del navegador.
export const reporteSchema = z
  .object({
    categoria: z.enum(categoriaSlugs, {
      error: () => ({ message: 'Selecciona un motivo para el reporte' }),
    }),
    descripcion: z
      .string()
      .trim()
      .max(200, 'La descripción no puede superar los 200 caracteres')
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.categoria === 'otro' && !data.descripcion) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Describe brevemente el motivo del reporte',
        path: ['descripcion'],
      });
    }
  });

export type ReporteFormData = z.infer<typeof reporteSchema>;

// ======================================
// Fecha de nacimiento (editar perfil)
// ======================================
/** Edad mínima según los Términos y Condiciones §3.1. El backend no la valida. */
export const EDAD_MINIMA = 18;
export const FECHA_NACIMIENTO_MIN = "1900-01-01";

/** Última fecha de nacimiento (AAAA-MM-DD, hora local) con la que ya se cumple `EDAD_MINIMA`. */
export function fechaNacimientoMax(hoy = new Date()): string {
  const fecha = new Date(hoy.getFullYear() - EDAD_MINIMA, hoy.getMonth(), hoy.getDate());
  // 29 de febrero en un año no bisiesto: cae en marzo y se regresa al 28
  if (fecha.getMonth() !== hoy.getMonth()) fecha.setDate(0);
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}
