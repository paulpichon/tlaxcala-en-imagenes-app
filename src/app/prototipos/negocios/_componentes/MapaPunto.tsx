"use client";

import { useEffect, useRef, useState } from "react";
import Spinner from "@/app/components/spinner";
import { cargarMapLibre, type Mapa, type MapLibre } from "../../explorar/_componentes/cargarMapLibre";
import type { Punto } from "../_datos/lugares";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

/*
  Mapa con un solo negocio: verlo (ficha) o marcarlo (registro).
  En la versión real comparte componente con MapaExplorar; aquí va aparte para no tocar Explorar.
*/

const ESTILO_MAPA = "https://tiles.openfreemap.org/styles/liberty";
const LIMITES_TLAXCALA = [[-98.72, 19.09], [-97.62, 19.74]];
const LIMITES_ARRASTRE = [[-99.3, 18.7], [-97.0, 20.1]];
const ZOOM_PUNTO = 16;

interface Coordenadas { lng: number; lat: number }
interface MapaMovil extends Omit<Mapa, "on"> {
  on(evento: string, accion: (e: { lngLat: Coordenadas }) => void): void;
  jumpTo(opciones: object): void;
  fitBounds(limites: Punto[], opciones: object): void;
  getZoom(): number;
}
interface MarcadorMovil {
  setLngLat(p: Punto): MarcadorMovil;
  addTo(m: MapaMovil): MarcadorMovil;
  on(evento: string, accion: () => void): void;
  getLngLat(): Coordenadas;
  remove(): void;
}
type Libreria = Omit<MapLibre, "Map" | "Marker"> & {
  Map: new (o: object) => MapaMovil;
  Marker: new (o: object) => MarcadorMovil;
};

interface Props {
  punto: Punto | null;
  /** Posición de quien mira, solo en la ficha */
  persona?: Punto | null;
  /** Dónde mirar mientras no hay punto */
  centro?: Punto | null;
  etiqueta: string;
  /** Si se pasa, el mapa sirve para marcar: tocarlo pone el punto y el marcador se arrastra */
  alMarcar?: (punto: Punto) => void;
  alFallar: () => void;
}

function elemento(clase: string, texto: string) {
  const nodo = document.createElement("div");
  const dibujo = document.createElement("span");
  dibujo.className = clase;
  dibujo.textContent = texto;
  nodo.append(dibujo);
  return nodo;
}

export default function MapaPunto({ punto, persona = null, centro = null, etiqueta, alMarcar, alFallar }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaMovil | null>(null);
  const libreria = useRef<Libreria | null>(null);
  const [listo, setListo] = useState(false);
  const [cargado, setCargado] = useState(false);
  const editable = !!alMarcar;
  // Siempre al día sin volver a crear el mapa
  const avisos = useRef({ alMarcar, alFallar });
  useEffect(() => {
    avisos.current = { alMarcar, alFallar };
  });

  useEffect(() => {
    let vigente = true;
    let estiloCargado = false;
    const fallar = () => {
      if (vigente && !estiloCargado) avisos.current.alFallar();
    };
    const limite = setTimeout(fallar, 15_000);

    cargarMapLibre()
      .then((ml) => {
        if (!vigente || !contenedor.current) return;
        const lib = ml as unknown as Libreria;
        const m = new lib.Map({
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
        libreria.current = lib;
        m.addControl(new lib.NavigationControl({ showCompass: false }), "top-right");
        m.on("error", fallar);
        m.on("click", ({ lngLat }) => avisos.current.alMarcar?.([lngLat.lng, lngLat.lat]));
        m.on("load", () => {
          estiloCargado = true;
          setCargado(true);
          // Igual que en Explorar: sin los negocios del mapa base y con nombres en español
          for (const capa of m.getStyle().layers) {
            if (capa["source-layer"] === "poi") m.setLayoutProperty(capa.id, "visibility", "none");
            if (JSON.stringify(capa.layout?.["text-field"])?.includes("name")) {
              m.setLayoutProperty(capa.id, "text-field", ["coalesce", ["get", "name:es"], ["get", "name"]]);
            }
          }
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

  // Las coordenadas sueltas evitan mover el mapa cuando el arreglo cambia pero el lugar no
  const [lng, lat] = punto ?? [];
  const [lngPersona, latPersona] = persona ?? [];
  const [lngCentro, latCentro] = centro ?? [];

  useEffect(() => {
    const m = mapa.current;
    const ml = libreria.current;
    if (!listo || !m || !ml || lng === undefined || lat === undefined) return;
    const nodo = elemento(estilos.pin, "");
    nodo.addEventListener("click", (e) => e.stopPropagation()); // tocar el marcador no lo mueve
    const marcador = new ml.Marker({ element: nodo, anchor: "bottom", draggable: editable }).setLngLat([lng, lat]).addTo(m);
    // MapLibre los nombra «Map marker» al añadirlos
    nodo.setAttribute("role", "img");
    nodo.setAttribute("aria-label", etiqueta);
    marcador.on("dragend", () => {
      const p = marcador.getLngLat();
      avisos.current.alMarcar?.([p.lng, p.lat]);
    });
    return () => marcador.remove();
  }, [listo, lng, lat, editable, etiqueta]);

  useEffect(() => {
    const m = mapa.current;
    const ml = libreria.current;
    if (!listo || !m || !ml || lngPersona === undefined || latPersona === undefined) return;
    const nodo = elemento(estilos.persona, "Tú");
    const marcador = new ml.Marker({ element: nodo }).setLngLat([lngPersona, latPersona]).addTo(m);
    nodo.setAttribute("role", "img");
    nodo.setAttribute("aria-label", "Tu ubicación");
    return () => marcador.remove();
  }, [listo, lngPersona, latPersona]);

  // Encuadre. Al marcar no se aleja: respeta el acercamiento que ya tenga la persona.
  useEffect(() => {
    const m = mapa.current;
    if (!listo || !m) return;
    if (lng !== undefined && lat !== undefined) {
      if (lngPersona !== undefined && latPersona !== undefined) {
        const limites: Punto[] = [
          [Math.min(lng, lngPersona), Math.min(lat, latPersona)],
          [Math.max(lng, lngPersona), Math.max(lat, latPersona)],
        ];
        m.fitBounds(limites, { padding: 56, maxZoom: ZOOM_PUNTO, animate: false });
      } else m.jumpTo({ center: [lng, lat], zoom: Math.max(m.getZoom(), ZOOM_PUNTO) });
    } else if (lngCentro !== undefined && latCentro !== undefined) m.jumpTo({ center: [lngCentro, latCentro], zoom: 14 });
  }, [listo, lng, lat, lngPersona, latPersona, lngCentro, latCentro]);

  return (
    <div className={`${base.mapa} ${estilos.mapa}`}>
      <div ref={contenedor} className={`${base.lienzo} ${editable ? estilos.marcable : ""}`} role="region" aria-label={editable ? "Mapa para marcar tu negocio" : `Mapa: ${etiqueta}`} />
      {!cargado && <div className={estilos.mapa_cargando} role="status" aria-label="Cargando el mapa"><Spinner size="48px" /></div>}
    </div>
  );
}
