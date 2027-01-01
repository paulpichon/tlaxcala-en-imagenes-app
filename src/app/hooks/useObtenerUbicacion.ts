"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiPost, getUserMessage } from "@/lib/apiClient";
import { ApiResponse, Asentamiento, LocalidadCercana, SeleccionColonia } from "@/types/types";

export function useObtenerUbicacion() {
  const { fetchWithAuth } = useAuth();

  const [loadingUbicacion, setLoadingUbicacion] = useState(false);
  const [ubicacionError, setUbicacionError] = useState<string | null>(null);

  const [municipioId, setMunicipioId] = useState<string | null>(null);
  const [ciudad, setCiudad] = useState<string | null>(null);
  const [estado, setEstado] = useState<string | null>(null);
  const [pais, setPais] = useState<string | null>(null);

  // Guardar coordenadas y datos de ubicacion en el estado del componente
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);

  // Colonia o barrio. Solo se envía la elegida; la sugerida por el GPS es una propuesta
  // que la persona confirma con una casilla (privacidad: nunca se marca sola)
  const [colonia, setColonia] = useState<SeleccionColonia | null>(null);
  const [coloniaSugerida, setColoniaSugerida] = useState<SeleccionColonia | null>(null);

  /** Al cambiar de municipio o localidad, quitar la ubicación o cambiar de foto. */
  const limpiarColonia = () => {
    setColonia(null);
    setColoniaSugerida(null);
  };

  // Número de la última detección: una respuesta de otra anterior se descarta
  const deteccion = useRef(0);

  // Al desmontar (cerrar la edición) ya no se consulta el lugar
  useEffect(
    () => () => {
      deteccion.current++;
    },
    []
  );

  /**
   * Descarta la detección en curso y su aviso de error. Hay que llamarla cuando la
   * persona elige o quita la ubicación, o cambia de foto: si no, el GPS que responde
   * tarde reemplaza su elección o le añade las coordenadas de donde está.
   */
  const cancelarDeteccion = () => {
    deteccion.current++;
    setLoadingUbicacion(false);
    setUbicacionError(null);
  };

  /** Devuelve `null` si falla o si se canceló mientras respondía. */
  const obtenerUbicacion = async () => {
    const propia = ++deteccion.current;
    const cancelada = () => propia !== deteccion.current;
    try {
      setLoadingUbicacion(true);
      setUbicacionError(null);
      limpiarColonia();

      // 1️⃣ Obtener coordenadas del navegador
      const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos.coords),
          (err) => reject(err),
          {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0,
          }
        );
      });
      if (cancelada()) return null;

      // 2️⃣ Consultar backend para convertir coords → municipio + localidad cercana
      const data = await apiPost<ApiResponse<{
        municipio?: { _id: string; nombreMunicipio: string; nombreEntidad: string };
        localidad_cercana?: LocalidadCercana | null;
        /** Un backend anterior no lo manda. */
        asentamiento_sugerido?: Asentamiento | null;
        metodo?: string;
        precision?: string;
      }>>(fetchWithAuth, "/api/ubicacion/reverse", {
        lat: coords.latitude,
        lng: coords.longitude,
      });

      if (cancelada()) return null;

      // Puede ser null: municipio sin localidades con coordenadas
      const cercana = data.data.localidad_cercana || null;

      // 3️⃣ Guardar valores. Las coordenadas van siempre junto con su municipio
      setLat(data.data.municipio ? coords.latitude : null);
      setLng(data.data.municipio ? coords.longitude : null);
      setMunicipioId(data.data.municipio?._id || null);
      setCiudad(data.data.municipio?.nombreMunicipio || null);
      setEstado(data.data.municipio?.nombreEntidad || null);
      const sugerida = cercana && data.data.asentamiento_sugerido;
      setColoniaSugerida(sugerida ? { id: sugerida.id, nombre: sugerida.nombre } : null);
      setPais("México"); // Asumimos que siempre sera Mexico, ya que el servicio solo devuelve municipios mexicanos

      return {
        lat: coords.latitude,
        lng: coords.longitude,
        municipioId: data.data.municipio?._id || null,
        ciudad: data.data.municipio?.nombreMunicipio || null,
        estado: data.data.municipio?.nombreEntidad || null,
        pais: "México", // Asumimos que siempre sera Mexico, ya que el servicio solo devuelve municipios mexicanos
        localidadCercana: cercana,
      };
    } catch (err) {
      if (cancelada()) return null;
      const msg = getUserMessage(err, 'obtener_ubicacion');
      console.error(msg, err);
      setUbicacionError(msg);
      return null;
    } finally {
      if (!cancelada()) setLoadingUbicacion(false);
    }
  };

  return {
    lat,
    lng,
    obtenerUbicacion,
    loadingUbicacion,
    ubicacionError,
    cancelarDeteccion,

    colonia,
    setColonia,
    coloniaSugerida,
    limpiarColonia,

    municipioId,
    ciudad,
    estado,
    pais,
    setMunicipioId,
    setCiudad,
    setEstado,
    setPais,
    setLat,
    setLng,
  };
}
