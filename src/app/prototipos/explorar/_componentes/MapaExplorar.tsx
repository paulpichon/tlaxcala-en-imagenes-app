"use client";

import { useEffect, useRef, useState } from "react";
import { CONTORNO_TLAXCALA } from "../_datos/contorno";
import { cargarMapLibre, type Mapa, type MapLibre, type Marcador } from "./cargarMapLibre";
import estilos from "../_ui/explorar.module.css";

const ESTILO_MAPA = "https://tiles.openfreemap.org/styles/liberty";
const LIMITES_TLAXCALA: [[number, number], [number, number]] = [[-98.72, 19.09], [-97.62, 19.74]];
const LIMITES_ARRASTRE: [[number, number], [number, number]] = [[-99.3, 18.7], [-97.0, 20.1]];

/** Lo que el mapa necesita de cualquier capa: movimiento, eventos o negocios. */
export interface PuntoMapa {
  clave: string;
  coordenadas: [number, number];
  /** Texto dentro del marcador */
  texto: string;
  /** Nombre para lectores de pantalla */
  etiqueta: string;
  /** Diámetro en px. Los rótulos se ajustan a su texto. */
  lado: number;
  destacado: boolean;
  forma: "circulo" | "cuadro" | "rotulo";
}

interface Props {
  /** Del más al menos importante: los primeros quedan encima. */
  puntos: PuntoMapa[];
  seleccion: string | null;
  onSeleccionar: (clave: string) => void;
  onError: () => void;
}

/** Rectángulo mucho mayor que el área visible: el velo cubre todo menos Tlaxcala. */
const EXTERIOR: [number, number][] = [[-110, 10], [-86, 10], [-86, 30], [-110, 30], [-110, 10]];
const OPACIDAD_VELO = 0.6;
/** El rótulo de una localidad va debajo de su punto, para no tapar el número de su municipio. */
const BAJADA_ROTULO = 18;

/** Aclara lo que queda fuera de Tlaxcala y dibuja su contorno (línea café con borde blanco). */
function dibujarContorno(m: Mapa) {
  const estilo = getComputedStyle(document.documentElement);
  const color = (variable: string) => estilo.getPropertyValue(variable).trim();
  // El contorno es el hueco del velo. Va sobre los textos para aclarar también los nombres de fuera.
  m.addSource("velo", {
    type: "geojson",
    data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [EXTERIOR, CONTORNO_TLAXCALA] } },
  });
  m.addLayer({
    id: "velo",
    type: "fill",
    source: "velo",
    paint: { "fill-color": color("--tlx-fondo"), "fill-opacity": OPACIDAD_VELO, "fill-antialias": false },
  });
  m.addSource("contorno", {
    type: "geojson",
    data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: CONTORNO_TLAXCALA } },
    attribution: "Límite estatal: INEGI y DataMX (simplificado)",
  });
  const linea = (id: string, tono: string, ancho: number) =>
    m.addLayer({
      id,
      type: "line",
      source: "contorno",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: { "line-color": tono, "line-width": ancho },
    });
  linea("contorno-borde", color("--tlx-fondo"), 6);
  linea("contorno-linea", color("--tlx-cafe-enlace"), 3);
}

/** Mapa de Tlaxcala. No sabe qué capa muestra: solo dibuja puntos y avisa cuál se tocó. */
export default function MapaExplorar({ puntos, seleccion, onSeleccionar, onError }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<Mapa | null>(null);
  const libreria = useRef<MapLibre | null>(null);
  const marcadores = useRef<Marcador[]>([]);
  const [listo, setListo] = useState(false);
  // Siempre al día sin volver a crear el mapa
  const avisos = useRef({ onSeleccionar, onError });
  useEffect(() => {
    avisos.current = { onSeleccionar, onError };
  });

  useEffect(() => {
    let vigente = true;
    let estiloCargado = false;
    const fallar = () => {
      if (vigente && !estiloCargado) avisos.current.onError();
    };
    const limite = setTimeout(fallar, 15_000);

    cargarMapLibre()
      .then((ml) => {
        if (!vigente || !contenedor.current) return;
        const m = new ml.Map({
          container: contenedor.current,
          style: ESTILO_MAPA,
          bounds: LIMITES_TLAXCALA,
          fitBoundsOptions: { padding: 12 },
          maxBounds: LIMITES_ARRASTRE,
          cooperativeGestures: true,
          dragRotate: false,
          attributionControl: { compact: false },
          locale: {
            "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl + rueda para acercar el mapa",
            "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ + desplazamiento para acercar el mapa",
            "CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa",
            "NavigationControl.ZoomIn": "Acercar",
            "NavigationControl.ZoomOut": "Alejar",
          },
        });
        mapa.current = m;
        libreria.current = ml;
        m.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
        m.on("error", fallar);
        m.on("load", () => {
          estiloCargado = true;
          // Los negocios del mapa base se ocultan: no se mezclan con los de TlaxApp
          for (const capa of m.getStyle().layers) {
            if (capa["source-layer"] === "poi") m.setLayoutProperty(capa.id, "visibility", "none");
            // Nombres en español: «Ciudad de México», no «Mexico City»
            const texto = capa.layout?.["text-field"];
            if (JSON.stringify(texto)?.includes("name")) {
              m.setLayoutProperty(capa.id, "text-field", ["coalesce", ["get", "name:es"], ["get", "name"]]);
            }
          }
          dibujarContorno(m);
        });
        setListo(true);
      })
      .catch(fallar);

    return () => {
      vigente = false;
      clearTimeout(limite);
      mapa.current?.remove();
      mapa.current = null;
    };
  }, []);

  useEffect(() => {
    const m = mapa.current;
    const ml = libreria.current;
    if (!listo || !m || !ml) return;

    // Los que queden detrás se separan al acercar el mapa
    marcadores.current = puntos
      .map(({ clave, coordenadas, texto, etiqueta, lado, destacado, forma }, indice) => {
        const esRotulo = forma === "rotulo";
        const boton = document.createElement("button");
        const punto = document.createElement("span");
        boton.type = "button";
        boton.className = `${estilos.burbuja} ${esRotulo ? estilos.burbuja_rotulo : ""}`;
        boton.style.zIndex = clave === seleccion ? "20" : String(Math.max(10 - indice, 0));
        boton.setAttribute("aria-label", etiqueta);
        boton.setAttribute("aria-pressed", String(clave === seleccion));
        punto.className = `${estilos.punto} ${destacado ? estilos.punto_activo : ""} ${forma === "cuadro" ? estilos.punto_cuadro : ""} ${esRotulo ? estilos.rotulo : ""}`;
        if (!esRotulo) punto.style.width = punto.style.height = `${lado}px`;
        punto.textContent = texto;
        boton.append(punto);
        boton.addEventListener("click", (e) => {
          e.stopPropagation();
          avisos.current.onSeleccionar(clave);
        });
        return new ml.Marker({ element: boton, ...(esRotulo && { anchor: "top", offset: [0, BAJADA_ROTULO] }) }).setLngLat(coordenadas).addTo(m);
      });

    return () => marcadores.current.forEach((marcador) => marcador.remove());
  }, [listo, puntos, seleccion]);

  return <div ref={contenedor} className={estilos.lienzo} role="region" aria-label="Mapa de Tlaxcala" />;
}
