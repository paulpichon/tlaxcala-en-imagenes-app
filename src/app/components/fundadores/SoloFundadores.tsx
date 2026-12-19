"use client";

import type { ReactNode } from "react";
import { FiStar } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";
import { tieneInsigniaFundador } from "@/lib/fundadores";
import estilos from "@/app/ui/fundadores/fundadores.module.css";

/**
 * Funciones en prueba para Usuarios Fundadores (Fase 8, contrato §3).
 * Hoy no hay ninguna (D5): esto queda listo para la primera.
 *
 * **Uso:**
 *
 * ```tsx
 * <SoloFundadores>
 *   <BotonFuncionNueva />
 * </SoloFundadores>
 * ```
 *
 * - Muestra `children` solo si la cuenta con sesión tiene la insignia
 *   (`user.insignias` de `/me`). A los demás no les muestra nada (`fallback`).
 * - En la propia función, junto a su título, va `<EtiquetaSoloFundadores />`.
 * - El backend protege sus endpoints con `requiereInsignia('fundador')`. Si la
 *   vista y el backend no coinciden (p. ej. se retiró la insignia), responde
 *   `403 INSIGNIA_REQUIRED`: detectarlo con `esInsigniaRequerida(err)` de
 *   `apiClient.ts` y mostrar `MENSAJE_SOLO_FUNDADORES` (ya lo devuelve
 *   `getUserMessage`). No es error de sesión: no cierra la sesión.
 *
 * **Al liberar la función para todos:** el backend quita el middleware; aquí se
 * quita el envoltorio `<SoloFundadores>` y la etiqueta, dejando `children` tal cual.
 */
export default function SoloFundadores({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const esFundador = useEsFundador();
  return <>{esFundador ? children : fallback}</>;
}

/** `true` si la cuenta con sesión tiene la insignia de fundador. */
export function useEsFundador(): boolean {
  const { user } = useAuth();
  return tieneInsigniaFundador(user?.insignias);
}

/** Etiqueta «Nuevo · Solo fundadores» para marcar una función en prueba. */
export function EtiquetaSoloFundadores() {
  return (
    <span className={estilos.etiqueta_solo_fundadores}>
      <FiStar size={12} aria-hidden="true" />
      Nuevo · Solo fundadores
    </span>
  );
}
