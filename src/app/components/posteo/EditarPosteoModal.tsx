// Funcion para editar un posteo
"use client";

import { useState, useEffect, useId, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import ToastGlobal from "../ToastGlobal";
import { editarPosteoSchema, validarUbicacionPost } from "@/lib/validaciones";
import { ApiResponse, Posteo, SeleccionLocalidad, Visibilidad } from "@/types/types";
import { FiEdit3, FiMapPin, FiNavigation, FiSmile, FiX } from "react-icons/fi";
import { useObtenerUbicacion } from "@/app/hooks/useObtenerUbicacion";
import ManualMunicipioSelector from "../ManualMunicipioSelector";
import {
  apiPut,
  apiDelete,
  isNotFound,
  isForbidden,
  getUserMessage,
  isApiErrorCode,
  getApiErrorMessage,
  ApiErrorCode,
  type Operacion,
} from "@/lib/apiClient";
import { invalidarCatalogos, mensajeUbicacionInvalida } from "@/lib/catalogos";
import { MAX_TEXTO_POSTEO } from "@/lib/validaciones";
import { AYUDA_ENLACE_MAPAS } from "@/lib/enlaces";
import EmojiPicker from "../EmojiPicker";
import { insertEmojiAtCursor } from "@/app/lib/emoji";
import { useModal } from "@/app/hooks/useModal";
import formulario from "@/app/ui/posteos/CrearPosteoModal.module.css";
import perfil from "@/app/ui/perfil/perfil.module.css";
import ModalConfirmar from "../ModalConfirmar";
import SelectorVisibilidad from "./SelectorVisibilidad";
import UbicacionElegida from "./UbicacionElegida";
import SugerenciaColonia from "./SugerenciaColonia";

// Ubicación normalizada para comparar el formulario contra lo guardado en el posteo
type SnapshotUbicacion = {
  municipioId: string | null;
  ciudad: string | null;
  estado: string | null;
  pais: string | null;
  localidadClave: string | null;
  asentamiento: string | null;
  lat: number | null;
  lng: number | null;
};

// Las escrituras (POST/PUT/DELETE) pueden devolver `ubicacion.municipio` poblado
// como objeto ({ _id, nombreMunicipio, ... }) en lugar del string ObjectId que
// traen los GETs. Se reduce siempre a string|null para no romper los selects.
type UbicacionNormalizada = Omit<NonNullable<Posteo["ubicacion"]>, "municipio"> & {
  municipio?: string | null;
};

function normalizarUbicacionBackend(
  u?: Posteo["ubicacion"]
): UbicacionNormalizada | undefined {
  if (!u) return u;
  const municipio = u.municipio;
  return {
    ...u,
    municipio:
      typeof municipio === "string"
        ? municipio
        : (municipio?._id as string | undefined) || null,
  };
}

function snapshotDesdePosteo(u?: Posteo["ubicacion"]): SnapshotUbicacion {
  const normalizada = normalizarUbicacionBackend(u);
  const coords = normalizada?.coordinates?.coordinates;
  return {
    municipioId: normalizada?.municipio || null,
    ciudad: normalizada?.ciudad || null,
    estado: normalizada?.estado || null,
    pais: normalizada?.pais || null,
    localidadClave: normalizada?.localidadClave || null,
    asentamiento: normalizada?.asentamiento || null, // posts anteriores: null o ausente
    lat: coords && coords.length >= 2 ? coords[1] : null,
    lng: coords && coords.length >= 2 ? coords[0] : null,
  };
}

const esMismaUbicacion = (a: SnapshotUbicacion, b: SnapshotUbicacion): boolean =>
  a.municipioId === b.municipioId &&
  a.ciudad === b.ciudad &&
  a.estado === b.estado &&
  a.pais === b.pais &&
  a.localidadClave === b.localidadClave &&
  a.asentamiento === b.asentamiento &&
  a.lat === b.lat &&
  a.lng === b.lng;

// Campos que la edición puede sincronizar desde la respuesta del backend.
// `_idUsuario` SIEMPRE viene poblado en las escrituras (idéntico a los GETs);
// los flags de sesión (likesCount, hasLiked, isFavorito, isFollowing) NO se
// computan en escrituras (solo GETs con sesión) y se conservan del estado
// previo por construcción. `comentariosCount` SÍ viene autoritativo.
const CAMPOS_EDICION = [
  "texto",
  "ubicacion",
  "visibilidad",
  "fecha_actualizacion",
  "comentariosCount",
] as const;

// Merge selectivo: aplica SOLO los campos de edición presentes en `cambios`,
// conservando intacto el resto del posteo original (autor poblado, likes, etc.)
function fusionarCambios(base: Posteo, cambios?: Partial<Posteo>): Posteo {
  if (!cambios) return base;
  const resultado: Posteo = { ...base };
  for (const campo of CAMPOS_EDICION) {
    if (campo in cambios) {
      const valor =
        campo === "ubicacion"
          ? normalizarUbicacionBackend(cambios[campo])
          : cambios[campo];
      (resultado as unknown as Record<string, unknown>)[campo] = valor;
    }
  }
  return resultado;
}

// ✅ Actualizar la interfaz del callback
interface EditarPosteoModalProps {
  isOpen: boolean;
  posteo: Posteo;
  onClose: (updated: boolean, posteoActualizado?: Posteo) => void; // ✅ Devolver posteo completo
}

export default function EditarPosteoModal({
  isOpen,
  posteo,
  onClose,
}: EditarPosteoModalProps) {
  const { fetchWithAuth } = useAuth();

  const [texto, setTexto] = useState(posteo?.texto || "");
  const [loading, setLoading] = useState(false);
  const [visibilidad, setVisibilidad] = useState<Visibilidad>(
    posteo?.visibilidad ?? "publico"
  );
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const idTitulo = useId();
  const [descartando, setDescartando] = useState(false);
  // Entre guardar y cerrar se ve el aviso: no se admite otro guardado
  const [guardado, setGuardado] = useState(false);
  const ocupado = loading || guardado;

  const {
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
  } = useObtenerUbicacion();

  // Localidad INEGI vigente ({clave, nombre}): la clave viaja en el PUT,
  // el nombre alimenta la etiqueta y el objeto optimista.
  const [localidad, setLocalidad] = useState<SeleccionLocalidad | null>(null);

  // Tras «Quitar», volver al municipio original no recupera las coordenadas guardadas
  const ubicacionQuitada = useRef(false);

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "danger" | "creacion">("success");

  // Limpiar toast automáticamente
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(""), 6000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  useEffect(() => {
    cancelarDeteccion();
    limpiarColonia();
    setVisibilidad(posteo?.visibilidad ?? "publico");
    if (posteo?.ubicacion) {
      const ubicacionNormalizada = normalizarUbicacionBackend(posteo.ubicacion);
      if (!ubicacionNormalizada) return;
      setMunicipioId(ubicacionNormalizada.municipio || null);
      setCiudad(ubicacionNormalizada.ciudad || null);
      setEstado(ubicacionNormalizada.estado || null);
      setPais(ubicacionNormalizada.pais || null);

      // Localidad guardada (posts antiguos: null)
      const { localidadClave, localidadNombre } = ubicacionNormalizada;
      setLocalidad(
        localidadClave && localidadNombre
          ? { clave: localidadClave, nombre: localidadNombre }
          : null
      );

      const { asentamiento, asentamientoNombre } = ubicacionNormalizada;
      if (asentamiento && asentamientoNombre) {
        setColonia({ id: asentamiento, nombre: asentamientoNombre });
      }

      // ✅ Verificación ultra-segura
      // Comprobamos que existan las coordenadas y que el array interno no sea null
      const coordsArray = ubicacionNormalizada.coordinates?.coordinates;
  
      if (Array.isArray(coordsArray) && coordsArray.length >= 2) {
        setLng(coordsArray[0]); // Longitud
        setLat(coordsArray[1]); // Latitud
      } else {
        // Si no hay coordenadas exactas, nos aseguramos de limpiar el estado
        setLat(null);
        setLng(null);
      }
    } else {
      // Si el posteo no tiene ninguna ubicación, reseteamos todo
      eliminarUbicacion();
    }
    ubicacionQuitada.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posteo]);
  
  const hayCambios = () =>
    texto !== (posteo?.texto || "") ||
    visibilidad !== (posteo?.visibilidad ?? "publico") ||
    !esMismaUbicacion(snapshotDesdePosteo(posteo?.ubicacion), {
      municipioId,
      ciudad,
      estado,
      pais,
      localidadClave: localidad?.clave ?? null,
      asentamiento: colonia?.id ?? null,
      lat,
      lng,
    });

  // Con cambios sin guardar se pregunta antes de cerrar
  const cerrar = () => {
    if (ocupado) return;
    setShowEmojiPicker(false);
    if (hayCambios()) setDescartando(true);
    else onClose(false);
  };
  useModal({
    abierto: isOpen,
    onClose: cerrar,
    escape: !descartando && !showEmojiPicker,
    foco: botonCerrar,
  });

  if (!isOpen || !posteo) return null;

  const validarTexto = () => {
    // Ahora aceptará "" o texto válido
    const result = editarPosteoSchema.safeParse({ texto, visibilidad });
  
    if (!result.success) {
      const mensajeError = result.error.issues[0]?.message || "Campo inválido";
      setToastMessage(mensajeError);
      setToastType("danger");
      return false;
    }
  
    return true;
  };

  const eliminarUbicacion = () => {
    cancelarDeteccion();
    ubicacionQuitada.current = true;
    setMunicipioId(null);
    setCiudad(null);
    setEstado(null);
    setPais(null);
    setLocalidad(null);
    limpiarColonia();
    setLat(null);
    setLng(null);
  };

  // Envuelve al GPS para adoptar la localidad sugerida por el backend
  const detectarUbicacion = async () => {
    const resultado = await obtenerUbicacion();
    if (!resultado) return null; // falló o se canceló: no tocar lo elegido a mano
    const cercana = resultado.localidadCercana;
    setLocalidad(
      cercana ? { clave: cercana.clave, nombre: cercana.nombre } : null
    );
    return resultado;
  };

  const handleGuardar = async () => {
    if (!validarTexto()) return;

    // Validación espejo de ubicación (UX; la autoritativa es el backend)
    const errorUbicacion = validarUbicacionPost(
      municipioId,
      localidad?.clave ?? null
    );
    if (errorUbicacion) {
      setToastMessage(errorUbicacion);
      setToastType("danger");
      return;
    }

    let operacionError: Operacion = "editar_posteo";
    let enviaUbicacion = false;

    try {
      setLoading(true);

      const inicial = snapshotDesdePosteo(posteo.ubicacion);
      const actual: SnapshotUbicacion = {
        municipioId,
        ciudad,
        estado,
        pais,
        localidadClave: localidad?.clave ?? null,
        asentamiento: colonia?.id ?? null,
        lat,
        lng,
      };

      const huboCambiosUbicacion = !esMismaUbicacion(inicial, actual);
      const ubicacionElegida = Boolean(municipioId);

      // Regla de Oro (spec): enviar campos de ubicación SOLO si el usuario los modificó.
      // Los vacíos en el PUT significan "no tocar", nunca borrar la ubicación guardada.
      const putConUbicacion = ubicacionElegida && huboCambiosUbicacion;
      enviaUbicacion = putConUbicacion;

      // El backend no mandó las coordenadas guardadas (sesión vencida que no se pudo
      // renovar): este PUT las borraría sin que el autor lo sepa.
      if (
        putConUbicacion &&
        posteo.ubicacion?.esExacta &&
        inicial.lat === null &&
        lat === null &&
        municipioId === inicial.municipioId
      ) {
        setToastMessage(
          "No pudimos cargar la ubicación exacta de esta publicación. Recarga la página para cambiar la localidad o la colonia."
        );
        setToastType("danger");
        return;
      }

      // Formulario sin ubicación + posteo con ubicación guardada => quitar al guardar
      const eliminarUbicacionGuardada =
        !ubicacionElegida && Boolean(posteo.ubicacion) && huboCambiosUbicacion;

      const textoCambio = texto.trim() !== (posteo.texto || "");
      const visibilidadCambio =
        visibilidad !== (posteo.visibilidad ?? "publico");
      const soloEliminarUbicacion = eliminarUbicacionGuardada && !textoCambio && !visibilidadCambio;

      let posteoFinal: Posteo = posteo;

      if (!soloEliminarUbicacion) {
        const body: Record<string, unknown> = { texto: texto.trim() };

        if (visibilidadCambio) {
          body.visibilidad = visibilidad;
        }

        if (putConUbicacion) {
          body.municipio = municipioId;
          body.ciudad = ciudad;
          body.estado = estado;
          body.pais = pais;
          // Clave INEGI; el backend valida que pertenezca al municipio
          if (localidad) {
            body.localidadClave = localidad.clave;
            // Un PUT con ubicación y sin `asentamiento` quita la colonia guardada:
            // se reenvía siempre que siga elegida y se omite para quitarla.
            if (colonia) body.asentamiento = colonia.id;
          }
          if (lat !== null && lng !== null) {
            body.lat = lat;
            body.lng = lng;
          }
        }

        const resp = await apiPut<ApiResponse<{ posteo: Partial<Posteo> }>>(
          fetchWithAuth,
          `/api/posteos/${posteo._id}`,
          body
        );
        // Merge selectivo: solo campos de edición presentes en la respuesta.
        // El documento crudo puede venir sin _idUsuario poblado ni flags de
        // sesión; nunca debe pisar los datos ya cargados en memoria.
        if (resp.data?.posteo) {
          posteoFinal = fusionarCambios(posteoFinal, resp.data.posteo);
        }
      }

      if (eliminarUbicacionGuardada) {
        operacionError = "quitar_ubicacion";
        const resp = await apiDelete<ApiResponse<{ posteo: Partial<Posteo> }>>(
          fetchWithAuth,
          `/api/posteos/${posteo._id}/ubicacion`
        );
        if (resp.data?.posteo) {
          posteoFinal = fusionarCambios(posteoFinal, resp.data.posteo);
        }
      }

      setToastMessage(
        soloEliminarUbicacion
          ? "Ubicación eliminada correctamente"
          : "Publicación actualizada correctamente"
      );
      setToastType("success");
      setGuardado(true);

      setTimeout(() => {
        onClose(true, posteoFinal);
      }, 600);
    } catch (err) {
      if (isNotFound(err)) {
        setToastMessage("La publicación ya no existe");
        setToastType("danger");
      } else if (isApiErrorCode(err, ApiErrorCode.BAD_REQUEST)) {
        if (enviaUbicacion) {
          // 400 típico: municipio inexistente, o localidad o colonia que no corresponden.
          // Catálogo obsoleto → recargarlo y pedir re-selección.
          limpiarColonia();
          invalidarCatalogos();
          setToastMessage(mensajeUbicacionInvalida(err));
        } else {
          setToastMessage(getApiErrorMessage(err));
        }
        setToastType("danger");
      } else if (isForbidden(err)) {
        setToastMessage(
          getApiErrorMessage(err, "No tienes permiso para modificar esta publicación")
        );
        setToastType("danger");
      } else {
        const msg = getUserMessage(err, operacionError);
        console.error(msg, err);
        setToastMessage(msg);
        setToastType("danger");
      }
    } finally {
      setLoading(false);
    }
  };
  // Máximo de caracteres para la descripción
  const maxChars = MAX_TEXTO_POSTEO;

  return (
    <>
        <div
          className={`${perfil.lista_fondo} ${perfil.opciones_fondo}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) cerrar();
          }}
        >
          <div
            className={`${perfil.lista_modal} ${formulario.modal} shadow-lg`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={idTitulo}
          >
          <div
            className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}
          >
            <h2 id={idTitulo} className={`${perfil.modal_titulo} mb-0`}>Editar publicación</h2>
            <button
              ref={botonCerrar}
              type="button"
              className={perfil.modal_cerrar}
              onClick={cerrar}
              disabled={ocupado}
              aria-label="Cerrar"
            >
              <FiX size={20} aria-hidden="true" />
            </button>
          </div>

              <div className={`${perfil.lista_cuerpo} p-3`}>
                {/* ====================== */}
                {/* 📍 SECCIÓN UBICACIÓN   */}
                {/* ====================== */}

                <div className={`${formulario.seccion} p-3 mb-3`}>
                  <div className="d-flex flex-column align-items-center gap-2 mb-2">
                    <h3 className={`${formulario.seccion_titulo} mb-2`}>
                      <FiMapPin size={18} aria-hidden="true" />
                      Ubicación <small className="text-muted">(opcional)</small>
                  </h3>

                    {/* Si no hay una ciudad seleccionada/detectada, mostrar botón de GPS */}
                    {!ciudad && !loadingUbicacion && (
                      <button
                        type="button"
                        onClick={detectarUbicacion}
                        className="iconLocationBtn"
                        title="Detectar ubicación automáticamente"
                      >
                        <FiNavigation size={16} />
                        Detectar mi ubicación
                      </button>
                    )}

                    {/* Botón para quitar ubicación, o dejar de esperar al GPS */}
                    {(ciudad || municipioId || loadingUbicacion) && (
                      <button
                      type="button"
                      onClick={eliminarUbicacion}
                      className={`btn btn-sm btn-outline-danger ${formulario.boton_compacto}`}
                      >
                        Quitar
                      </button>
                    )}
                  </div>

                  {loadingUbicacion && (
                    <p className="small text-muted mb-0">Obteniendo ubicación…</p>
                  )}

                  {ciudad && (
                    <UbicacionElegida
                      ciudad={ciudad}
                      estado={estado}
                      pais={pais}
                      detectada={Boolean(lat && lng)}
                      localidad={localidad}
                      colonia={colonia}
                    />
                  )}

                  {coloniaSugerida && (
                    <SugerenciaColonia sugerida={coloniaSugerida} elegida={colonia} onElegir={setColonia} />
                  )}

                  {ubicacionError && (
                    <div className="alert alert-warning py-2 px-3 mb-2">
                      No se pudo detectar la ubicación automáticamente
                    </div>
                  )}

                  <ManualMunicipioSelector
                    municipio={municipioId}
                    localidadClave={localidad?.clave ?? null}
                    colonia={colonia}
                    onColonia={setColonia}
                    onSelect={(id, data, localidadSel) => {
                      cancelarDeteccion();
                      // Cambiar de municipio abandona el GPS detectado; volver al
                      // original recupera las coordenadas guardadas.
                      // Cambiar sólo la localidad conserva lat/lng (esExacta: true).
                      if (id !== municipioId) {
                        const inicial = snapshotDesdePosteo(posteo.ubicacion);
                        const recuperar =
                          id !== null && id === inicial.municipioId && !ubicacionQuitada.current;
                        setLat(recuperar ? inicial.lat : null);
                        setLng(recuperar ? inicial.lng : null);
                      }
                      setMunicipioId(id);
                      setCiudad(data.ciudad);
                      setEstado(data.estado);
                      setPais(data.pais);
                      setLocalidad(localidadSel);
                      limpiarColonia();
                    }}
                  />
                </div>

                {/* ====================== */}
                {/* 📝 SECCIÓN DESCRIPCIÓN */}
                {/* ====================== */}

                <div className={`${formulario.seccion} p-3 mb-3`}>
                  <h3 className={`${formulario.seccion_titulo} mb-2`}>
                    <FiEdit3 size={18} aria-hidden="true" />
                    Descripción <small className="text-muted">(opcional)</small>
                  </h3>

                  <textarea
                    ref={textareaRef}
                    className="form-control"
                    rows={4}
                    maxLength={maxChars}
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    placeholder="Escribe algo..."
                    aria-describedby="ayuda-enlace-mapas-editar"
                  />
                  <p id="ayuda-enlace-mapas-editar" className="small text-muted mb-0 mt-1">
                    <FiMapPin size={14} aria-hidden="true" /> {AYUDA_ENLACE_MAPAS}
                  </p>

                  <button
                    type="button"
                    className={formulario.boton_emoji}
                    onClick={() => setShowEmojiPicker((v) => !v)}
                    aria-label="Abrir selector de emojis"
                    aria-expanded={showEmojiPicker}
                    data-abre-emojis
                  >
                    <FiSmile size={16} />
                    Emoji
                  </button>
                  <EmojiPicker
                    open={showEmojiPicker}
                    onClose={() => setShowEmojiPicker(false)}
                    onSelect={(emoji) =>
                      insertEmojiAtCursor(
                        emoji,
                        textareaRef.current,
                        setTexto,
                        MAX_TEXTO_POSTEO
                      )
                    }
                  />

                  <div className="text-end small text-muted mt-1">
                    {texto.length}/{maxChars}
                  </div>
                </div>

                <SelectorVisibilidad valor={visibilidad} onCambiar={setVisibilidad} />
              </div>

            <div className={`${formulario.pie} d-flex justify-content-end gap-2 p-3`}>
              <button
                type="button"
                className={`btn btn-outline-secondary ${perfil.boton_confirmar}`}
                onClick={cerrar}
                disabled={ocupado}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={`btn btn-tlx ${perfil.boton_confirmar}`}
                disabled={ocupado || loadingUbicacion}
                onClick={handleGuardar}
              >
                {loading ? "Guardando..." : loadingUbicacion ? "Ubicando…" : "Guardar"}
              </button>
            </div>
          </div>
        </div>

      {descartando && (
        <ModalConfirmar
          titulo="Descartar cambios"
          accion="Descartar"
          onConfirmar={() => onClose(false)}
          onClose={() => setDescartando(false)}
        >
          ¿Seguro que quieres salir sin guardar? Perderás los cambios que hiciste.
        </ModalConfirmar>
      )}

      {/* ✅ Toast siempre se renderiza fuera del modal */}
      <ToastGlobal
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage("")}
      />
    </>
  );
}