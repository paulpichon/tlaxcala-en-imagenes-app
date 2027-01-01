import { useState, useEffect, useRef } from "react";
import {
  posteoSchema,
  posteoBaseSchema,
  validarUbicacionPost,
} from "@/lib/validaciones";
import { ZodError } from "zod";
import { useAuth } from "@/context/AuthContext";
import { Posteo, ApiResponse, SeleccionLocalidad, UbicacionInicial, Visibilidad } from "@/types/types";
import { useObtenerUbicacion } from "./useObtenerUbicacion";
import {
  apiPost,
  getUserMessage,
  isApiErrorCode,
  getApiErrorMessage,
  ApiErrorCode,
} from "@/lib/apiClient";
import { invalidarCatalogos, mensajeUbicacionInvalida } from "@/lib/catalogos";
import { borrarFeeds } from "@/lib/cacheFeed";
import { sumarPosteoFundador } from "@/lib/fundadores";

export function useCrearPosteo(
  onPostCreated?: (newPost?: Posteo) => void,
  onSuccess?: () => void,
  ubicacionInicial?: UbicacionInicial
) {
  const { fetchWithAuth, user, updateUser, refrescarUsuario } = useAuth();

  /*
  ─────────────────────────────────────
  📌 ESTADOS PRINCIPALES DEL FORMULARIO
  ─────────────────────────────────────
  */
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const [loading, setLoading] = useState(false);
  const [visibilidad, setVisibilidad] = useState<Visibilidad>("publico");
  const [showConfirmDiscard, setShowConfirmDiscard] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  // Recordatorio de ubicación: se muestra una sola vez por publicación
  const [recordandoUbicacion, setRecordandoUbicacion] = useState(false);
  const yaSeRecordo = useRef(false);
  // Un segundo toque antes de que se pinte «Publicando...» no publica otra vez
  const enviando = useRef(false);

  /*
  ─────────────────────────────────────
  📱 DETECTAR MÓVIL
  ─────────────────────────────────────
  */
  useEffect(() => {
    const checkMobile = () =>
      /android|webos|iphone|ipad|ipod|blackberry|windows phone/i.test(navigator.userAgent) ||
      window.innerWidth <= 768;

    setIsMobile(checkMobile());

    const handleResize = () => setIsMobile(checkMobile());
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  /*
  ─────────────────────────────────────
  🔄 RESETEAR FORMULARIO
  ─────────────────────────────────────
  */
  const resetForm = () => {
    setFile(null);
    setPreview(null);
    setTexto("");
    setVisibilidad("publico");
    setErrors([]);
    setRecordandoUbicacion(false);
    yaSeRecordo.current = false;

    // Reset ubicación: vacía, o la que propone quien abrió el formulario (un evento)
    cancelarDeteccion();
    setMunicipioId(ubicacionInicial?.municipioId ?? null);
    setCiudad(ubicacionInicial?.municipioNombre ?? null);
    setEstado(ubicacionInicial ? "Tlaxcala" : null);
    setPais(ubicacionInicial ? "México" : null);
    setLocalidad(ubicacionInicial?.localidad ?? null);
    setLat(null); // sin esto, la siguiente publicación enviaría las coordenadas de esta
    setLng(null);
    limpiarColonia(); // la del evento tampoco se propone: siempre la elige la persona
  };

  /*
  ─────────────────────────────────────
  🖼 VALIDAR Y PROCESAR IMAGEN (INMEDIATO)
  ─────────────────────────────────────
  */
  const processFile = (f: File | null) => {
    if (!f) {
      cancelarDeteccion();
      setFile(null);
      setPreview(null);
      return;
    }

    // Validación inmediata con Zod
    const result = posteoBaseSchema.pick({ file: true }).safeParse({ file: f });

    if (!result.success) {
      setErrors(result.error.issues.map((e) => e.message));
      setFile(null);
      setPreview(null);
      return;
    }

    // Si cambia de imagen → reseteamos campos de texto/ubicación
    resetForm();
    setErrors([]);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  /*
  ─────────────────────────────────────
  🌍 OBTENER UBICACIÓN
  ─────────────────────────────────────
  */
  const {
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
    lat,
    lng,
    setMunicipioId,
    setCiudad,
    setEstado,
    setPais,
    setLat,
    setLng,
  } = useObtenerUbicacion();

  // Localidad INEGI seleccionada (por GPS o cascada manual). Se guarda
  // {clave, nombre}: la clave viaja al backend, el nombre alimenta la UI.
  const [localidad, setLocalidad] = useState<SeleccionLocalidad | null>(null);

  // Envuelve al GPS para adoptar la localidad sugerida por el backend.
  // Si no hay sugerencia (localidad_cercana: null) se limpia la selección.
  const detectarUbicacion = async () => {
    const resultado = await obtenerUbicacion();
    if (!resultado) return null; // falló o se canceló: no tocar lo elegido a mano
    const cercana = resultado.localidadCercana;
    setLocalidad(
      cercana ? { clave: cercana.clave, nombre: cercana.nombre } : null
    );
    return resultado;
  };
  
  

  /*
  ─────────────────────────────────────
  📤 ENVIAR FORMULARIO (CREAR POSTEO)
  ─────────────────────────────────────
  */
  const publicar = async (sinUbicacion: boolean) => {
    if (enviando.current) return;
    try {
      // Validación completa antes de enviar
      posteoSchema.parse({ texto, file, visibilidad });
      setErrors([]);

      // Validación espejo de ubicación (UX; la autoritativa es el backend)
      const errorUbicacion = validarUbicacionPost(
        municipioId,
        localidad?.clave ?? null
      );
      if (errorUbicacion) {
        setErrors([errorUbicacion]);
        return;
      }

      if (!file) return;

      if (!sinUbicacion && !municipioId && visibilidad === "publico" && !yaSeRecordo.current) {
        yaSeRecordo.current = true;
        setRecordandoUbicacion(true);
        return;
      }

      enviando.current = true;
      setLoading(true);

      const formData = new FormData();
      formData.append("img", file);
      formData.append("texto", texto);
      formData.append("visibilidad", visibilidad);

      // Ubicación opcional. Sin municipio no se envía nada: si el GPS dio
      // coordenadas fuera de Tlaxcala, la persona no las ve y no deben guardarse.
      if (municipioId && !sinUbicacion) {
        formData.append("municipio", municipioId);
        if (ciudad) formData.append("ciudad", ciudad);
        if (estado) formData.append("estado", estado);
        if (pais) formData.append("pais", pais);
        // Localidad INEGI (4 dígitos); el backend resuelve y valida el nombre
        // contra la colección Municipio.
        if (localidad) formData.append("localidadClave", localidad.clave);
        if (localidad && colonia) formData.append("asentamiento", colonia.id);
        if (lat) formData.append("lat", String(lat));
        if (lng) formData.append("lng", String(lng));
      }

      const data = await apiPost<ApiResponse<{ posteo: Posteo }>>(fetchWithAuth, "/api/posteos", formData);

      // El POST no computa flags de sesión (solo los GETs con sesión lo hacen):
      // se inicializan con defaults para que el posteo devuelto tenga shape
      // completo en memoria (como lo haría el estado previo en una edición).
      onPostCreated?.({
        ...data.data.posteo,
        likesCount: data.data.posteo.likesCount ?? 0,
        hasLiked: data.data.posteo.hasLiked ?? false,
        isFavorito: data.data.posteo.isFavorito ?? false,
        isFollowing: data.data.posteo.isFollowing ?? false,
      });

      // Usuario Fundador: la barra se mueve al instante y luego se confirma
      // con /me (el backend es quien cuenta los posteos válidos).
      if (user?.fundador) updateUser({ fundador: sumarPosteoFundador(user.fundador) });
      void refrescarUsuario();

      // El feed de /inicio guardado no tiene el posteo nuevo: se vuelve a cargar
      borrarFeeds();

      resetForm();
      onSuccess?.();
    } catch (err) {
      if (err instanceof ZodError) {
        setErrors(err.issues.map((e) => e.message));
      } else if (isApiErrorCode(err, ApiErrorCode.BAD_REQUEST)) {
        if (municipioId && !sinUbicacion) {
          // 400 típico: municipio inexistente, o localidad o colonia que no corresponden.
          // El catálogo local quedó obsoleto → recargarlo y pedir re-selección.
          limpiarColonia();
          invalidarCatalogos();
          setErrors([mensajeUbicacionInvalida(err)]);
        } else {
          setErrors([getApiErrorMessage(err)]);
        }
      } else {
        setErrors([getUserMessage(err, 'crear_posteo')]);
      }
    } finally {
      enviando.current = false;
      setLoading(false);
    }
  };

  const handleSubmit = () => publicar(false);

  const publicarSinUbicacion = () => {
    setRecordandoUbicacion(false);
    return publicar(true);
  };

  /*
  ─────────────────────────────────────
  📤 EXPORT DEL HOOK
  ─────────────────────────────────────
  */
  return {
    file,
    preview,
    texto,
    visibilidad,
    loading,
    showConfirmDiscard,
    errors,
    isMobile,

    // setters
    setTexto,
    setVisibilidad,
    setShowConfirmDiscard,
    processFile,
    handleSubmit,
    resetForm,
    recordandoUbicacion,
    cerrarRecordatorio: () => setRecordandoUbicacion(false),
    publicarSinUbicacion,

    // ubicación
    detectarUbicacion,
    cancelarDeteccion,
    lat,
    lng,
    municipioId,
    ciudad,
    estado,
    pais,
    localidad,
    colonia,
    setColonia,
    coloniaSugerida,
    limpiarColonia,
    setMunicipioId,
    setCiudad,
    setEstado,
    setPais,
    setLocalidad,
    setLat,
    setLng,
    loadingUbicacion,
    ubicacionError,
  };
}
