/**
 * Beneficios de los Usuarios Fundadores (Fase 8).
 * Contrato: `login-autenticacion/docs/specs/SPECS-FRONTEND-APP-BENEFICIOS-FUNDADORES.md` §2.
 *
 * Privacidad del enlace (§2): vive solo en memoria (estado del componente que
 * lo pide). No guardarlo en `localStorage`, `sessionStorage`, IndexedDB ni en
 * la caché del service worker, y no escribirlo en logs ni errores.
 */
import { apiGet, type FetchFunction } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/types";

/** `"whatsapp"` hoy (D1); `"telegram"` también es válido. Otro valor → texto genérico. */
export type PlataformaGrupo = "whatsapp" | "telegram" | (string & {});

export interface GrupoFundadores {
  url: string;
  plataforma: PlataformaGrupo;
}

/** Hosts que el backend admite para el enlace. Se repite la regla como red de seguridad. */
const HOSTS_GRUPO = new Set(["chat.whatsapp.com", "t.me"]);

function enlaceGrupoValido(valor: unknown): valor is string {
  if (typeof valor !== "string") return false;
  try {
    const url = new URL(valor);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      HOSTS_GRUPO.has(url.hostname) &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}

/**
 * `GET /api/usuarios/fundadores/grupo`. Devuelve el enlace o `null` si no se
 * debe mostrar el botón: `404` (grupo sin configurar, «Muy pronto»),
 * `403 INSIGNIA_REQUIRED`, `429`, `5xx`, fallo de red o respuesta inválida.
 * No reintenta: se pide una vez por visita al perfil (limiter de 10 / 15 min).
 *
 * Los `401`/`403` de sesión los resuelve `fetchWithAuth` (refresh o cierre
 * forzado); aquí solo se oculta el botón.
 */
export async function obtenerGrupoFundadores(
  fetchFn: FetchFunction
): Promise<GrupoFundadores | null> {
  try {
    const resp = await apiGet<ApiResponse<{ url?: unknown; plataforma?: unknown }>>(
      fetchFn,
      "/api/usuarios/fundadores/grupo",
      undefined,
      { cache: "no-store" }
    );
    const url = resp.data?.url;
    if (!enlaceGrupoValido(url)) return null;
    const plataforma = typeof resp.data?.plataforma === "string" ? resp.data.plataforma : "";
    return { url, plataforma };
  } catch {
    // Sin registrar el error: nunca debe acabar el enlace (ni la respuesta) en un log.
    return null;
  }
}
