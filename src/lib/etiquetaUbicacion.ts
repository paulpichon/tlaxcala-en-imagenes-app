// ======================================
// 🏷️ Etiqueta de ubicación para cards y modales
// ======================================
// - Con colonia o barrio: "Colonia, Localidad, Municipio", sin repetir nombres
//   iguales: "Mariano Matamoros, Huamantla".
// - Con localidad: "Municipio · Localidad"
// - Posts antiguos (localidadClave/localidadNombre: null): formato
//   histórico "ciudad, estado, país" — backward compatible.

interface UbicacionParaEtiqueta {
  ciudad?: string | null;
  estado?: string | null;
  pais?: string | null;
  localidadNombre?: string | null;
  asentamientoNombre?: string | null;
}

export function formatearEtiquetaUbicacion(
  ubicacion?: UbicacionParaEtiqueta | null
): string | null {
  if (!ubicacion) return null;

  const { ciudad, estado, pais, localidadNombre, asentamientoNombre } = ubicacion;

  if (asentamientoNombre) {
    return [...new Set([asentamientoNombre, localidadNombre, ciudad].filter(Boolean))].join(", ");
  }

  if (localidadNombre) {
    return ciudad ? `${ciudad} · ${localidadNombre}` : localidadNombre;
  }

  const texto = [ciudad, estado, pais].filter(Boolean).join(", ");
  return texto || null;
}
