'use client';

import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import { useSearchParams } from "next/navigation";
import PublicacionUsuario, { type VistaFeed } from "./PublicacionUsuario";
import estilos from "@/app/ui/inicio/pestanas.module.css";
import { marcarCambioDePestana } from "@/lib/cacheFeed";

const PESTANAS: { vista: VistaFeed; etiqueta: string }[] = [
  { vista: "todos", etiqueta: "Todos" },
  { vista: "siguiendo", etiqueta: "Siguiendo" },
];

/** `?vista=siguiendo` abre la pestaña «Siguiendo»; cualquier otro valor, «Todos». */
function vistaDesdeParametro(valor: string | null): VistaFeed {
  return valor === "siguiendo" ? "siguiendo" : "todos";
}

/**
 * Feed de `/inicio` con las pestañas «Todos / Siguiendo» (Fase 2 del plan
 * `reports/plans/2026-12-10-plan-feed-siguiendo.md`). «Todos» es la vista por
 * defecto y también incluye a las cuentas seguidas.
 */
export default function FeedInicio() {
  const searchParams = useSearchParams();
  const vista = vistaDesdeParametro(searchParams.get("vista"));
  const refsPestanas = useRef<(HTMLButtonElement | null)[]>([]);
  // Sube para remontar el feed sin cambiar de vista (estado vacío de «Siguiendo»)
  const [recargas, setRecargas] = useState(0);

  const cambiarVista = useCallback(
    (nueva: VistaFeed) => {
      if (nueva === vista) return;
      const params = new URLSearchParams(searchParams.toString());
      if (nueva === "todos") params.delete("vista");
      else params.set("vista", nueva);
      const query = params.toString();
      // History API nativa: Next sincroniza `useSearchParams` sin pedir la página
      // al servidor. `replace`: el botón «Atrás» no recorre las pestañas.
      // El scroll no se toca aquí: el feed guarda el de esta pestaña al desmontarse
      // y la otra vuelve a donde se quedó (o arriba si no hay nada guardado).
      marcarCambioDePestana();
      window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
    },
    [vista, searchParams]
  );

  // Flechas, Inicio y Fin mueven entre pestañas (patrón WAI-ARIA de pestañas)
  const manejarTeclado = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    let destino: number | null = null;
    if (evento.key === "ArrowRight") destino = (indice + 1) % PESTANAS.length;
    else if (evento.key === "ArrowLeft") destino = (indice - 1 + PESTANAS.length) % PESTANAS.length;
    else if (evento.key === "Home") destino = 0;
    else if (evento.key === "End") destino = PESTANAS.length - 1;
    if (destino === null) return;
    evento.preventDefault();
    cambiarVista(PESTANAS[destino].vista);
    refsPestanas.current[destino]?.focus();
  };

  return (
    <>
      <div className={estilos.barra} role="tablist" aria-label="Publicaciones">
        {PESTANAS.map((pestana, indice) => {
          const activa = pestana.vista === vista;
          return (
            <button
              key={pestana.vista}
              ref={(el) => {
                refsPestanas.current[indice] = el;
              }}
              type="button"
              role="tab"
              id={`pestana-${pestana.vista}`}
              aria-selected={activa}
              aria-controls="panel-feed"
              tabIndex={activa ? 0 : -1}
              className={`${estilos.pestana} ${activa ? estilos.activa : ""}`}
              onClick={() => cambiarVista(pestana.vista)}
              onKeyDown={(evento) => manejarTeclado(evento, indice)}
            >
              {pestana.etiqueta}
            </button>
          );
        })}
      </div>

      <div
        id="panel-feed"
        role="tabpanel"
        aria-labelledby={`pestana-${vista}`}
        className="px-2 px-md-3 pt-3"
      >
        {/* `useInfinitePosts` solo toma la URL inicial: una `key` por vista remonta el feed */}
        <PublicacionUsuario
          key={`${vista}-${recargas}`}
          vista={vista}
          onRecargar={() => setRecargas((n) => n + 1)}
        />
      </div>
    </>
  );
}
