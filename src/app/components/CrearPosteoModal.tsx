'use client';

import Image from "next/image";
import { FiCamera, FiEdit3, FiImage, FiMapPin, FiNavigation, FiSmile, FiX } from "react-icons/fi";
import { useCrearPosteo } from "../hooks/useCrearPosteo";
import { useModal } from "../hooks/useModal";
import formulario from "../ui/posteos/CrearPosteoModal.module.css";
import perfil from "../ui/perfil/perfil.module.css";
import ModalConfirmar from "./ModalConfirmar";
import SelectorVisibilidad from "./posteo/SelectorVisibilidad";
import UbicacionElegida from "./posteo/UbicacionElegida";
import SugerenciaColonia from "./posteo/SugerenciaColonia";
import ToastGlobal from "./ToastGlobal";
import { useEffect, useId, useRef, useState } from "react";
import { CrearPosteoModalProps } from "@/types/types";
import ManualMunicipioSelector from "./ManualMunicipioSelector";
import { ALLOWED_MIME_TYPES, MAX_TEXTO_POSTEO } from "@/lib/validaciones";
import { AYUDA_ENLACE_MAPAS } from "@/lib/enlaces";
import EmojiPicker from "./EmojiPicker";
import { insertEmojiAtCursor } from "../lib/emoji";

// Formatos exactos en lugar de image/*, para no ofrecer los que la app rechaza
const FORMATOS = ALLOWED_MIME_TYPES.join(",");

export default function CrearPosteoModal({ show, onClose, onPostCreated, ubicacionInicial }: CrearPosteoModalProps) {
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "danger" | "creacion">("creacion");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const idTitulo = useId();
  const seccionUbicacion = useRef<HTMLDivElement>(null);
  const [irAUbicacion, setIrAUbicacion] = useState(false);

  // Hook con callback para el éxito
  const {
    file,
    preview,
    texto,
    visibilidad,
    loading,
    showConfirmDiscard,
    errors,
    isMobile,
    setTexto,
    setVisibilidad,
    setShowConfirmDiscard,
    processFile,
    handleSubmit,
    resetForm,
    recordandoUbicacion,
    cerrarRecordatorio,
    publicarSinUbicacion,

    // 🌍 ubicación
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
  } = useCrearPosteo(onPostCreated, handleSuccess, ubicacionInicial);

  // ✅ Se ejecuta solo cuando el posteo se crea correctamente
  function handleSuccess() {
    setToastMessage("¡Tu publicación se creó con éxito! 🎉");
    setToastType("creacion");

    // Cerramos el modal primero
    onClose();
  }

  // ✅ Mostrar errores como toast
  useEffect(() => {
    if (errors.length > 0) {
      setToastMessage(errors[0]); // Mostrar el primer error
      setToastType("danger");
    }
  }, [errors]);

  // -------------------------
  // 📍 QUITAR UBICACIÓN
  // -------------------------
  const eliminarUbicacion = () => {
    cancelarDeteccion();
    setMunicipioId(null);
    setCiudad(null);
    setEstado(null);
    setPais(null);
    setLocalidad(null);
    setLat(null);
    setLng(null);
    limpiarColonia();
  };

  // Mantener visible el toast por unos segundos
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(""), 6000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const handleClose = () => {
    if (loading) return;
    setShowEmojiPicker(false);
    if (file || texto.trim() !== "") {
      setShowConfirmDiscard(true);
    } else {
      resetForm();
      onClose();
    }
  };

  useModal({
    abierto: show,
    onClose: handleClose,
    escape: !showConfirmDiscard && !showEmojiPicker && !recordandoUbicacion,
    foco: botonCerrar,
  });

  // En un efecto: al cerrarse, el aviso devuelve el foco a «Publicar» y esto debe ir después
  useEffect(() => {
    if (!irAUbicacion) return;
    setIrAUbicacion(false);
    seccionUbicacion.current?.scrollIntoView({ block: "start", behavior: "instant" });
    seccionUbicacion.current?.focus({ preventScroll: true });
  }, [irAUbicacion]);

  const agregarUbicacion = () => {
    cerrarRecordatorio();
    setIrAUbicacion(true);
  };

  const confirmDiscard = () => {
    resetForm();
    setShowConfirmDiscard(false);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    processFile(f);
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const f = e.dataTransfer.files?.[0] || null;
    processFile(f);
  };

  const handleRemoveImage = () => processFile(null);

  return (
    <>
      {/* ✅ El modal solo se renderiza cuando show = true */}
      {show && (
        <div
          className={`${perfil.lista_fondo} ${perfil.opciones_fondo}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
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
            <h2 id={idTitulo} className={`${perfil.modal_titulo} mb-0`}>Crear publicación</h2>
            <button
              ref={botonCerrar}
              type="button"
              className={perfil.modal_cerrar}
              onClick={handleClose}
              disabled={loading}
              aria-label="Cerrar"
            >
              <FiX size={20} aria-hidden="true" />
            </button>
          </div>

              <div className={`${perfil.lista_cuerpo} p-3 text-center`}>
                {!preview ? (
                  <>
                    {/* Antes de su etiqueta, para marcarla al enfocarlo con el teclado */}
                    <input
                      type="file"
                      id="imageInput"
                      accept={FORMATOS}
                      onChange={handleFileChange}
                      className={formulario.archivo}
                    />
                    <label
                      htmlFor="imageInput"
                      className={`${formulario.uploadArea} w-100`}
                      onDragOver={handleDragOver}
                      onDrop={handleDrop}
                    >
                      <FiCamera size={40} className={formulario.uploadIcon} aria-hidden="true" />
                      <div className={formulario.uploadText}>
                        {isMobile ? "Toca para seleccionar o tomar foto" : "Arrastra tu imagen aquí"}
                      </div>
                      <div className={formulario.uploadHint}>
                        {isMobile
                          ? "Puedes usar tu cámara o galería"
                          : "o haz clic para seleccionar"}
                      </div>
                      <div className="mt-3">
                        <span className={formulario.formatBadge}>JPG</span>
                        <span className={formulario.formatBadge}>JPEG</span>
                        <span className={formulario.formatBadge}>PNG</span>
                        <span className={formulario.formatBadge}>WEBP</span>
                      </div>
                    </label>

                    {isMobile && (
                      <div className={formulario.cameraButtons}>
                        <input
                          type="file"
                          id="cameraInput"
                          accept="image/*"
                          capture="environment"
                          onChange={handleFileChange}
                          className={formulario.archivo}
                        />
                        <label
                          htmlFor="cameraInput"
                          className={`${formulario.cameraBtn} ${formulario.primary}`}
                        >
                          <FiCamera aria-hidden="true" /> Tomar foto
                        </label>
                        <input
                          type="file"
                          id="galleryInput"
                          accept={FORMATOS}
                          onChange={handleFileChange}
                          className={formulario.archivo}
                        />
                        <label htmlFor="galleryInput" className={formulario.cameraBtn}>
                          <FiImage aria-hidden="true" /> Galería
                        </label>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {/* Imagen seleccionada */}
                    <div className="position-relative d-inline-block mb-4">
                      <Image
                        src={preview}
                        alt="Vista previa de tu foto"
                        width={320}
                        height={320}
                        className="img-fluid rounded shadow-sm"
                      />
                      <button
                        type="button"
                        className={`${formulario.quitar_imagen} shadow-sm`}
                        onClick={handleRemoveImage}
                        aria-label="Quitar imagen"
                      >
                        <FiX size={18} />
                      </button>
                    </div>

                    {/* ========================== */}
                    {/* 📍 SECCIÓN: UBICACIÓN      */}
                    {/* ========================== */}

                    <div
                      ref={seccionUbicacion}
                      className={`${formulario.seccion} ${formulario.seccion_enfocable} p-3 mb-3`}
                      role="group"
                      aria-labelledby={`${idTitulo}-ubicacion`}
                      tabIndex={-1}
                    >
                      <div className="d-flex flex-column align-items-center gap-2 mb-2">
                        <div>
                          <h3 id={`${idTitulo}-ubicacion`} className={`${formulario.seccion_titulo} mb-1`}>
                            <FiMapPin size={18} aria-hidden="true" />
                            <span>¿Dónde tomaste la foto? <small className="text-muted">(opcional)</small></span>
                          </h3>
                          <p className="small text-muted mb-0">
                            Ayuda a que más personas descubran ese lugar
                          </p>
                        </div>

                        {/* El GPS da el lugar actual de la persona, no el de la foto */}
                        {!ciudad && !loadingUbicacion && (
                          <div className="my-2">
                            <button
                              onClick={detectarUbicacion}
                              className="iconLocationBtn"
                              type="button"
                              aria-describedby={`${idTitulo}-gps`}
                            >
                              <FiNavigation size={18} aria-hidden="true" />
                              Estoy aquí ahora
                            </button>
                            <p id={`${idTitulo}-gps`} className="small text-muted mb-0 mt-1">
                              Usa el lugar donde estás en este momento. Si tomaste la foto en otro lado, elige el municipio.
                            </p>
                          </div>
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

                      {ubicacionError && !municipioId && (
                        <div className="alert alert-warning py-2 px-3 mb-2" role="alert">
                          No pudimos detectarla. Elige el municipio aquí abajo
                        </div>
                      )}

                      {/* Selector manual en cascada (municipio → localidad → colonia) */}
                      <ManualMunicipioSelector
                        municipio={municipioId}
                        localidadClave={localidad?.clave ?? null}
                        colonia={colonia}
                        onColonia={setColonia}
                        etiqueta="Elegir municipio"
                        opcionVacia="Sin municipio"
                        onSelect={(id, data, localidadSel) => {
                          cancelarDeteccion();
                          // Cambiar de municipio abandona el GPS detectado
                          // (las coordenadas corresponden al municipio anterior).
                          // Cambiar sólo la localidad conserva lat/lng (esExacta: true).
                          if (id !== municipioId) {
                            setLat(null);
                            setLng(null);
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

                    {/* ========================== */}
                    {/* 📝 SECCIÓN: DESCRIPCIÓN    */}
                    {/* ========================== */}

                    <div className={`${formulario.seccion} p-3 mb-3`}>
                      <h3 className={`${formulario.seccion_titulo} mb-2`}>
                        <FiEdit3 size={18} aria-hidden="true" />
                        Descripción <small className="text-muted">(opcional)</small>
                      </h3>

                      <textarea
                        ref={textareaRef}
                        className="form-control"
                        rows={3}
                        placeholder="Escribe una descripción..."
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                        maxLength={MAX_TEXTO_POSTEO}
                        aria-describedby="ayuda-enlace-mapas-crear"
                      />
                      <p id="ayuda-enlace-mapas-crear" className="small text-muted mb-0 mt-1">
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
                        {texto.length}/{MAX_TEXTO_POSTEO}
                      </div>
                    </div>

                    <SelectorVisibilidad valor={visibilidad} onCambiar={setVisibilidad} />
                  </>
                )}
              </div>

            <div className={`${formulario.pie} d-flex justify-content-end gap-2 p-3`}>
              <button
                type="button"
                className={`btn btn-outline-secondary ${perfil.boton_confirmar}`}
                onClick={handleClose}
                disabled={loading}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={`btn btn-tlx ${formulario.publicar}`}
                disabled={loading || loadingUbicacion || !file}
                onClick={handleSubmit}
              >
                {loading ? "Publicando..." : loadingUbicacion ? "Ubicando…" : "Publicar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Overlay de carga */}
      {loading && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center"
          style={{ background: "rgba(0,0,0,0.5)", zIndex: 2000 }}
        >
          <div
            className="spinner-border text-light"
            role="status"
            style={{ width: "3rem", height: "3rem" }}
          >
            <span className="visually-hidden">Subiendo...</span>
          </div>
        </div>
      )}

      {/* ✅ Toast siempre se renderiza fuera del modal */}
      <ToastGlobal
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage("")}
      />

      {/* Recordar la ubicación antes de publicar */}
      {recordandoUbicacion && (
        <ModalConfirmar
          titulo="¿Dónde tomaste esta foto?"
          accion="Agregar ubicación"
          onConfirmar={agregarUbicacion}
          onClose={cerrarRecordatorio}
          alternativa={{ texto: "Publicar sin ubicación", onElegir: publicarSinUbicacion }}
        >
          Agrega el municipio para que otros conozcan el lugar
        </ModalConfirmar>
      )}

      {/* Confirmar descarte */}
      {showConfirmDiscard && (
        <ModalConfirmar
          titulo="Descartar publicación"
          accion="Descartar"
          onConfirmar={confirmDiscard}
          onClose={() => setShowConfirmDiscard(false)}
        >
          ¿Seguro que quieres descartar esta publicación? Perderás la imagen y la descripción.
        </ModalConfirmar>
      )}
    </>
  );
}