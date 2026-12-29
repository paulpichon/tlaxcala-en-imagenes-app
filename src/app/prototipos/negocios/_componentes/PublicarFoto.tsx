"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";
import { FiCamera, FiEdit3, FiMapPin, FiShoppingBag, FiX } from "react-icons/fi";
import ModalConfirmar from "@/app/components/ModalConfirmar";
import SelectorVisibilidad from "@/app/components/posteo/SelectorVisibilidad";
import { useModal } from "@/app/hooks/useModal";
import perfil from "@/app/ui/perfil/perfil.module.css";
import formulario from "@/app/ui/posteos/CrearPosteoModal.module.css";
import BuscadorNegocio from "./BuscadorNegocio";
import { CABECERAS } from "../_datos/lugares";
import { MI_NEGOCIO, type Posteo } from "../_datos/memoria";
import { MUNICIPIOS, buscarNegocio, type Negocio } from "../_datos/negocios";
import base from "../../explorar/_ui/explorar.module.css";

/*
  Copia de `CrearPosteoModal` con la sección nueva «¿En qué negocio?».
  En la versión real esa sección se agrega al modal de siempre.
*/
export default function PublicarFoto({ inicial, onClose, alPublicar }: { inicial: string | null; onClose: () => void; alPublicar: (p: Posteo) => void }) {
  const primero = inicial ? buscarNegocio(inicial) : undefined;
  const lugarDeNegocio = (n: Negocio | undefined) =>
    n && !n.sinLocal ? { municipio: n.municipio, localidad: n.localidad, delNegocio: true } : null;

  const [foto, setFoto] = useState<string | null>(null);
  const [negocio, setNegocio] = useState<string | null>(primero?.slug ?? null);
  const [lugar, setLugar] = useState(() => lugarDeNegocio(primero) ?? { municipio: "", localidad: "", delNegocio: false });
  const [texto, setTexto] = useState("");
  const [visibilidad, setVisibilidad] = useState<Posteo["visibilidad"]>("publico");
  const [aviso, setAviso] = useState<"descartar" | "ubicacion" | null>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const seccionLugar = useRef<HTMLDivElement>(null);
  const id = useId();

  const elegirFoto = (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    if (archivo?.type.startsWith("image/")) setFoto(URL.createObjectURL(archivo));
  };
  const quitarFoto = () => {
    if (foto) URL.revokeObjectURL(foto);
    setFoto(null);
  };
  const elegirNegocio = (n: Negocio | null) => {
    setNegocio(n?.slug ?? null);
    const nuevo = lugarDeNegocio(n ?? undefined);
    if (nuevo) setLugar(nuevo);
    // Al quitarlo se va también el lugar que él puso, no el que eligió la persona
    else if (lugar.delNegocio) setLugar({ municipio: "", localidad: "", delNegocio: false });
  };
  const cerrar = () => {
    if (foto || texto.trim()) setAviso("descartar");
    else onClose();
  };
  const publicar = () => alPublicar({
    id: `mio-${Date.now()}`, autor: "Tú", usuario: "tu_usuario", texto: texto.trim(), url: foto ?? undefined,
    municipio: lugar.municipio, localidad: lugar.localidad, negocio, visibilidad,
  });
  useModal({ abierto: true, onClose: cerrar, escape: !aviso, foco: botonCerrar });

  let nota = "";
  if (negocio === MI_NEGOCIO) nota = "Es tu negocio: la foto se publica, pero no cuenta como «Fotos de la comunidad».";
  else if (negocio && visibilidad === "perfil") nota = "Con «Solo perfil», la foto no saldrá en la ficha del negocio.";

  return (
    <>
      <div className={`${perfil.lista_fondo} ${perfil.opciones_fondo}`} onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
        <div className={`${perfil.lista_modal} ${formulario.modal} shadow-lg`} role="dialog" aria-modal="true" aria-labelledby={id}>
          <div className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}>
            <h2 id={id} className={`${perfil.modal_titulo} mb-0`}>Crear publicación</h2>
            <button ref={botonCerrar} type="button" className={perfil.modal_cerrar} onClick={cerrar} aria-label="Cerrar"><FiX size={20} aria-hidden="true" /></button>
          </div>

          <div className={`${perfil.lista_cuerpo} p-3 text-center`}>
            {!foto ? (
              <>
                {primero && <p className="mb-3">Tu foto se publicará en <strong>{primero.nombre}</strong>.</p>}
                <input type="file" id="foto" accept="image/*" className={formulario.archivo} onChange={elegirFoto} />
                <label htmlFor="foto" className={`${formulario.uploadArea} w-100`}>
                  <FiCamera size={40} className={formulario.uploadIcon} aria-hidden="true" />
                  <span className={`${formulario.uploadText} d-block`}>Elige una foto</span>
                  <span className={`${formulario.uploadHint} d-block`}>No se sube a ningún lado: es un prototipo</span>
                </label>
              </>
            ) : (
              <>
                <div className="position-relative d-inline-block mb-4">
                  {/* `img` a propósito: next/image no optimiza direcciones `blob:` */}
                  <img src={foto} alt="Vista previa de tu foto" className="img-fluid rounded shadow-sm" style={{ maxHeight: 320 }} />
                  <button type="button" className={`${formulario.quitar_imagen} shadow-sm`} onClick={quitarFoto} aria-label="Quitar imagen"><FiX size={18} aria-hidden="true" /></button>
                </div>

                <div className={`${formulario.seccion} p-3 mb-3`} role="group" aria-labelledby={`${id}-negocio`}>
                  <h3 id={`${id}-negocio`} className={`${formulario.seccion_titulo} mb-1`}>
                    <FiShoppingBag size={18} aria-hidden="true" />
                    <span>¿En qué negocio? <small className="text-muted">(opcional)</small></span>
                  </h3>
                  <p className="small text-muted mb-2">Ayudas a que más personas lo descubran</p>
                  <BuscadorNegocio elegido={negocio} municipio={lugar.municipio} alElegir={elegirNegocio} />
                  <p className={`${base.detalle} mt-2 mb-0`} aria-live="polite" hidden={!nota}>{nota}</p>
                </div>

                <div ref={seccionLugar} className={`${formulario.seccion} ${formulario.seccion_enfocable} p-3 mb-3`} role="group" aria-labelledby={`${id}-lugar`} tabIndex={-1}>
                  <h3 id={`${id}-lugar`} className={`${formulario.seccion_titulo} mb-2`}>
                    <FiMapPin size={18} aria-hidden="true" />
                    <span>¿Dónde tomaste la foto? <small className="text-muted">(opcional)</small></span>
                  </h3>
                  <select
                    className="form-select" aria-label="Municipio" value={lugar.municipio}
                    onChange={(e) => setLugar({ municipio: e.target.value, localidad: CABECERAS[e.target.value]?.localidad ?? "", delNegocio: false })}
                  >
                    <option value="">Sin municipio</option>
                    {MUNICIPIOS.map((m) => <option key={m}>{m}</option>)}
                  </select>
                  {lugar.municipio && (
                    <p className="small text-muted mt-2 mb-0">
                      {lugar.localidad}{lugar.delNegocio && ". Lo tomamos del negocio; puedes cambiarlo."}
                    </p>
                  )}
                </div>

                <div className={`${formulario.seccion} p-3 mb-3`}>
                  <h3 className={`${formulario.seccion_titulo} mb-2`}><FiEdit3 size={18} aria-hidden="true" /> Descripción <small className="text-muted">(opcional)</small></h3>
                  <textarea className="form-control" rows={3} aria-label="Descripción" placeholder="Escribe una descripción..." maxLength={500} value={texto} onChange={(e) => setTexto(e.target.value)} />
                </div>
                <SelectorVisibilidad valor={visibilidad} onCambiar={setVisibilidad} />
              </>
            )}
          </div>

          <div className={`${formulario.pie} d-flex justify-content-end gap-2 p-3`}>
            <button type="button" className={`btn btn-outline-secondary ${perfil.boton_confirmar}`} onClick={cerrar}>Cancelar</button>
            <button type="button" className={`btn btn-tlx ${formulario.publicar}`} disabled={!foto} onClick={() => (lugar.municipio ? publicar() : setAviso("ubicacion"))}>Publicar</button>
          </div>
        </div>
      </div>

      {aviso === "ubicacion" && (
        <ModalConfirmar
          titulo="¿Dónde tomaste esta foto?" accion="Agregar ubicación" onClose={() => setAviso(null)}
          onConfirmar={() => {
            setAviso(null);
            setTimeout(() => { seccionLugar.current?.scrollIntoView({ block: "start" }); seccionLugar.current?.focus({ preventScroll: true }); });
          }}
          alternativa={{ texto: "Publicar sin ubicación", onElegir: publicar }}
        >
          Agrega el municipio para que otros conozcan el lugar
        </ModalConfirmar>
      )}
      {aviso === "descartar" && (
        <ModalConfirmar titulo="Descartar publicación" accion="Descartar" onConfirmar={onClose} onClose={() => setAviso(null)}>
          ¿Seguro que quieres descartar esta publicación? Perderás la imagen y la descripción.
        </ModalConfirmar>
      )}
    </>
  );
}
