"use client";

import { useEffect, useRef, useState } from "react";
import { Map as Mapa, Marker, NavigationControl, setWorkerUrl, type LngLatBoundsLike } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { CONTORNO_TLAXCALA } from "@/lib/contornoTlaxcala";
import type { Punto } from "@/lib/distancia";
import estilos from "@/app/ui/explorar/explorar.module.css";

// MapLibre 6 no encuentra solo su worker dentro de un bundle
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

const ESTILO_MAPA = process.env.NEXT_PUBLIC_MAPA_ESTILO_URL || "https://tiles.openfreemap.org/styles/liberty";
const LIMITES_TLAXCALA: LngLatBoundsLike = [[-98.72, 19.09], [-97.62, 19.74]];
const LIMITES_ARRASTRE: LngLatBoundsLike = [[-99.3, 18.7], [-97.0, 20.1]];
const ESPERA_MAXIMA_MS = 15_000;

/** Rectángulo mucho mayor que el área visible: el velo cubre todo menos Tlaxcala. */
const EXTERIOR: Punto[] = [[-110, 10], [-86, 10], [-86, 30], [-110, 30], [-110, 10]];
const OPACIDAD_VELO = 0.6;

/** GeoJSON con un punto por lugar. Sirve para cualquier capa de Explorar, no solo eventos. */
export interface PuntosMapa {
  type: "FeatureCollection";
  features: {
    type: "Feature";
    geometry: { type: "Point"; coordinates: Punto };
    properties: {
      clave: string;
      /** Texto corto dentro del marcador */
      texto: string;
      /** Nombre para lectores de pantalla */
      etiqueta: string;
    };
  }[];
}

interface Props {
  /** Del más al menos importante: los primeros quedan encima. */
  puntos: PuntosMapa;
  seleccion: string | null;
  onSeleccionar: (clave: string) => void;
  /** El mapa no se pudo mostrar: sin red, sin WebGL o tardó demasiado. */
  onError: () => void;
}

/** Oculta los negocios del mapa base y pone los nombres en español. */
function adaptarEstilo(m: Mapa) {
  for (const capa of m.getStyle().layers) {
    if (!("source-layer" in capa)) continue;
    if (capa["source-layer"] === "poi") {
      m.setLayoutProperty(capa.id, "visibility", "none");
    } else if (capa.type === "symbol" && JSON.stringify(capa.layout?.["text-field"])?.includes("name")) {
      m.setLayoutProperty(capa.id, "text-field", ["coalesce", ["get", "name:es"], ["get", "name"]]);
    }
  }
}

/** Aclara lo que queda fuera de Tlaxcala y dibuja su contorno (línea café con borde blanco). */
function dibujarContorno(m: Mapa) {
  const raiz = getComputedStyle(document.documentElement);
  const color = (variable: string) => raiz.getPropertyValue(variable).trim();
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

/**
 * Mapa de Tlaxcala. No sabe qué capa muestra: dibuja puntos y avisa cuál se tocó.
 * Cargarlo siempre con `next/dynamic` y `ssr: false`: MapLibre pesa y solo lo usa Explorar.
 */
export default function MapaExplorar({ puntos, seleccion, onSeleccionar, onError }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const botones = useRef(new Map<string, HTMLButtonElement>());
  const [mapa, setMapa] = useState<Mapa | null>(null);
  // Siempre al día sin volver a crear el mapa
  const avisos = useRef({ onSeleccionar, onError });
  useEffect(() => {
    avisos.current = { onSeleccionar, onError };
  });

  useEffect(() => {
    let vigente = true;
    let estiloCargado = false;
    // Con el estilo cargado, un error es de una tesela suelta y el mapa sigue sirviendo
    const fallar = () => {
      if (vigente && !estiloCargado) avisos.current.onError();
    };
    const limite = setTimeout(fallar, ESPERA_MAXIMA_MS);

    let m: Mapa | null = null;
    try {
      m = new Mapa({
        container: contenedor.current!,
        style: ESTILO_MAPA,
        bounds: LIMITES_TLAXCALA,
        fitBoundsOptions: { padding: 12 },
        maxBounds: LIMITES_ARRASTRE,
        cooperativeGestures: true, // un dedo desplaza la página, no el mapa
        dragRotate: false,
        attributionControl: { compact: false },
        locale: {
          "Map.Title": "Mapa",
          "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl + rueda para acercar el mapa",
          "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ + desplazamiento para acercar el mapa",
          "CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa",
          "NavigationControl.ZoomIn": "Acercar",
          "NavigationControl.ZoomOut": "Alejar",
        },
      });
      const nuevo = m;
      nuevo.touchZoomRotate.disableRotation();
      nuevo.addControl(new NavigationControl({ showCompass: false }), "top-right");
      nuevo.on("error", fallar);
      nuevo.on("style.load", () => {
        estiloCargado = true;
        clearTimeout(limite);
        adaptarEstilo(nuevo);
        dibujarContorno(nuevo);
      });
      setMapa(nuevo);
    } catch {
      fallar(); // sin WebGL2 el constructor lanza
    }

    return () => {
      vigente = false;
      clearTimeout(limite);
      m?.remove();
      setMapa(null);
    };
  }, []);

  useEffect(() => {
    if (!mapa) return;
    const porClave = botones.current;
    const marcadores = puntos.features.map(({ geometry, properties: { clave, texto, etiqueta } }, indice) => {
      const boton = document.createElement("button");
      const punto = document.createElement("span");
      boton.type = "button";
      boton.className = estilos.marcador;
      boton.style.zIndex = String(Math.max(10 - indice, 0));
      boton.setAttribute("aria-label", etiqueta);
      punto.className = estilos.punto;
      punto.textContent = texto;
      boton.append(punto);
      boton.addEventListener("click", (e) => {
        e.stopPropagation();
        avisos.current.onSeleccionar(clave);
      });
      porClave.set(clave, boton);
      return new Marker({ element: boton }).setLngLat(geometry.coordinates).addTo(mapa);
    });
    return () => {
      marcadores.forEach((marcador) => marcador.remove());
      porClave.clear();
    };
  }, [mapa, puntos]);

  // Aparte: elegir un lugar no vuelve a crear los marcadores, y el foco se queda en el que se tocó
  useEffect(() => {
    botones.current.forEach((boton, clave) => boton.setAttribute("aria-pressed", String(clave === seleccion)));
  }, [mapa, puntos, seleccion]);

  return <div ref={contenedor} className={estilos.lienzo} role="group" aria-label="Mapa de Tlaxcala" />;
}
