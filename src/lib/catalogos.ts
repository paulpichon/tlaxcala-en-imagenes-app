// ======================================
// 🗺️ Caché ligera de catálogos INEGI (municipios y localidades)
// ======================================
// - Memoria del tab únicamente (sin localStorage): muere al recargar,
//   imposible servir catálogos obsoletos entre sesiones.
// - Deduplicación de requests en vuelo: varios consumidores simultáneos
//   (p.ej. dos modales montados) comparten una sola petición.
// - La autoridad siempre es el backend: ante un 400 de ubicación al
//   publicar, llamar invalidarCatalogos() y pedir re-selección (spec §4).

import { ApiResponse, Localidad, Municipio } from "@/types/types";
import { apiGet, getApiErrorMessage } from "@/lib/apiClient";

export type FetchWithAuthFn = (
  input: RequestInfo,
  init?: RequestInit
) => Promise<Response>;

// ── Municipios (GET /api/municipios, cambia casi nunca) ──

let municipiosCache: Municipio[] | null = null;
let municipiosInFlight: Promise<Municipio[]> | null = null;

// Sube con cada invalidación: una petición anterior ya no llena la caché
let version = 0;
const oyentes = new Set<() => void>();

export async function getMunicipios(
  fetchWithAuth: FetchWithAuthFn
): Promise<Municipio[]> {
  if (municipiosCache) return municipiosCache;

  if (!municipiosInFlight) {
    const pedida = version;
    const peticion = apiGet<
      ApiResponse<{ municipios: Municipio[] }>
    >(fetchWithAuth, "/api/municipios")
      .then((data) => {
        const municipios = data.data.municipios || [];
        if (pedida === version) municipiosCache = municipios;
        return municipios;
      })
      .finally(() => {
        if (municipiosInFlight === peticion) municipiosInFlight = null;
      });
    municipiosInFlight = peticion;
  }

  return municipiosInFlight;
}

// ── Localidades por municipio (GET /api/municipios/:clave/localidades) ──
// Clave numérica INEGI 1–60 (la misma que trae Municipio.claveMunicipio).

const localidadesCache = new Map<number, Localidad[]>();
const localidadesInFlight = new Map<number, Promise<Localidad[]>>();

export async function getLocalidades(
  claveMunicipio: number,
  fetchWithAuth: FetchWithAuthFn
): Promise<Localidad[]> {
  const cached = localidadesCache.get(claveMunicipio);
  if (cached) return cached;

  let inFlight = localidadesInFlight.get(claveMunicipio);
  if (!inFlight) {
    const pedida = version;
    const peticion = apiGet<
      ApiResponse<{ municipio: string; localidades: Localidad[] }>
    >(
      fetchWithAuth,
      `/api/municipios/${claveMunicipio}/localidades`
    )
      .then((data) => {
        const localidades = data.data.localidades || [];
        if (pedida === version) localidadesCache.set(claveMunicipio, localidades);
        return localidades;
      })
      .finally(() => {
        if (localidadesInFlight.get(claveMunicipio) === peticion) {
          localidadesInFlight.delete(claveMunicipio);
        }
      });
    inFlight = peticion;
    localidadesInFlight.set(claveMunicipio, peticion);
  }

  return inFlight;
}

// ── Invalidación ──
// Descarta todo el catálogo (usar tras un 400 de ubicación del backend) y avisa
// a los selectores abiertos para que lo vuelvan a pedir.

export function invalidarCatalogos(): void {
  version++;
  municipiosCache = null;
  municipiosInFlight = null;
  localidadesCache.clear();
  localidadesInFlight.clear();
  oyentes.forEach((avisar) => avisar());
}

/** Aviso para un 400 de ubicación: municipio, localidad y colonia comparten código. */
export const mensajeUbicacionInvalida = (err: unknown) =>
  `${getApiErrorMessage(err, "Datos de ubicación inválidos").replace(/\.$/, "")}. Vuelve a elegir la ubicación.`;

/** Para `useSyncExternalStore`: cambia cuando hay que volver a pedir el catálogo. */
export const versionCatalogos = () => version;

export function suscribirCatalogos(avisar: () => void): () => void {
  oyentes.add(avisar);
  return () => {
    oyentes.delete(avisar);
  };
}
