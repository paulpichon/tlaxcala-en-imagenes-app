"use client";

import { useState } from "react";
import Link from "next/link";
import { FiAlertCircle, FiCamera, FiChevronDown, FiEdit3, FiEye, FiPause, FiPlay, FiPlus, FiShoppingBag, FiTrash2 } from "react-icons/fi";
import ModalConfirmar from "@/app/components/ModalConfirmar";
import Spinner from "@/app/components/spinner";
import FotoFalsa from "./FotoFalsa";
import { MI_NEGOCIO, comunidadDe, etiquetasQuitadas, type FotoComunidad } from "../_datos/memoria";
import { buscarNegocio, giroDe } from "../_datos/negocios";
import { buscarGiro, type Giro } from "../_datos/giros";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

type Estado = "publicado" | "nuevo" | "revision" | "rechazado" | "oculto";

interface Mio { slug: string; nombre: string; giro: Giro; municipio: string; estado: Estado; uso?: [string, number][] }

const flores = buscarNegocio(MI_NEGOCIO)!;
const PRIMERO: Mio = {
  slug: flores.slug, nombre: flores.nombre, giro: giroDe(flores), municipio: flores.municipio, estado: "publicado",
  uso: [["Visitas", 128], ["WhatsApp", 23], ["Llamadas", 6], ["Cómo llegar", 11]],
};
const CRIADERO: Mio = { slug: "", nombre: "Cachorros del Valle", giro: buscarGiro("criadero")!, municipio: "Apizaco", estado: "revision" };

const ESCENARIOS: Record<string, { etiqueta: string; negocios?: Mio[] }> = {
  uno: { etiqueta: "Uno publicado", negocios: [PRIMERO] },
  nuevo: { etiqueta: "Recién publicado", negocios: [{ ...PRIMERO, estado: "nuevo", uso: undefined }] },
  revision: { etiqueta: "Dos, uno en revisión", negocios: [PRIMERO, CRIADERO] },
  rechazado: { etiqueta: "Dos, uno rechazado", negocios: [PRIMERO, { ...CRIADERO, estado: "rechazado" }] },
  oculto: { etiqueta: "Oculto por reportes", negocios: [{ ...PRIMERO, estado: "oculto" }] },
  ninguno: { etiqueta: "Sin negocios", negocios: [] },
  cargando: { etiqueta: "Cargando" },
  error: { etiqueta: "Error" },
};
const MAX_NEGOCIOS = 2;

const TEXTOS: Record<Estado, { etiqueta: string; clase: string; nota?: string }> = {
  publicado: { etiqueta: "Publicado", clase: estilos.etiqueta_bien },
  nuevo: { etiqueta: "Publicado", clase: estilos.etiqueta_bien, nota: "Ya aparece en TlaxApp. Cuando terminemos de revisarlo, también podrá salir en Google." },
  revision: { etiqueta: "En revisión", clase: base.etiqueta_aviso, nota: "Te responderemos en un máximo de 5 días hábiles. Mientras tanto, solo tú lo ves." },
  rechazado: { etiqueta: "No aprobado", clase: base.etiqueta_peligro },
  oculto: { etiqueta: "Oculto", clase: base.etiqueta_peligro, nota: "Recibimos varios reportes y lo estamos revisando. Mientras tanto, solo tú lo ves." },
};

function FotosEtiquetadas() {
  const [fotos, setFotos] = useState(() => comunidadDe(flores));
  const [quitando, setQuitando] = useState<FotoComunidad | null>(null);
  if (fotos.length === 0) return <p className={`${base.detalle} mb-0 py-2`}>Aún no hay fotos con tu negocio.</p>;
  return (
    <>
      <p className={`${base.detalle} mb-1`}>Las publicaron otras personas. Puedes quitar tu negocio de una foto, pero no borrarla.</p>
      <ul className="list-unstyled mb-0">
        {fotos.map((f, i) => (
          <li key={f.id} className={`${estilos.dia_fila} d-flex align-items-center gap-2`}>
            <FotoFalsa Icono={PRIMERO.giro.Icono} tono={i} tamano={18} className={estilos.mini} />
            <span className="flex-grow-1" style={{ minWidth: 0 }}>
              <span className="d-block text-truncate">{f.texto}</span>
              <span className={`${base.detalle} d-block text-truncate`}>@{f.usuario}</span>
            </span>
            <button type="button" className={`${estilos.enlace} flex-shrink-0`} aria-label={`Quitar mi negocio de la foto de @${f.usuario}`} onClick={() => setQuitando(f)}>Quitar</button>
          </li>
        ))}
      </ul>
      {quitando && (
        <ModalConfirmar
          titulo="Quitar tu negocio de la foto" accion="Quitar" onClose={() => setQuitando(null)}
          onConfirmar={() => { etiquetasQuitadas.add(quitando.id); setFotos(comunidadDe(flores)); setQuitando(null); }}
        >
          La foto de @{quitando.usuario} seguirá publicada, pero ya no aparecerá en tu ficha. No se puede deshacer.
        </ModalConfirmar>
      )}
    </>
  );
}

function TarjetaMia({ negocio, alEliminar }: { negocio: Mio; alEliminar: () => void }) {
  const [pausado, setPausado] = useState(false);
  const [verFotos, setVerFotos] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const { estado, giro, uso } = negocio;
  const visible = estado === "publicado" || estado === "nuevo";
  const texto = pausado
    ? { etiqueta: "En pausa", clase: "", nota: "Nadie más lo ve. Tus fotos y datos se conservan." }
    : TEXTOS[estado];
  const esDeEjemplo = negocio.slug === MI_NEGOCIO;

  return (
    <article className={`${estilos.panel} shadow-sm p-3`}>
      <div className="d-flex align-items-center gap-3">
        <span className={estilos.logo_chico}><giro.Icono size={22} aria-hidden="true" /></span>
        <div className="flex-grow-1" style={{ minWidth: 0 }}>
          <h2 className={`${base.titulo} text-truncate m-0`}>{negocio.nombre}</h2>
          <p className={`${base.detalle} text-truncate mb-1`}>{giro.nombre} · {negocio.municipio}</p>
          <span className={`${base.etiqueta} ${texto.clase}`}>{texto.etiqueta}</span>
        </div>
      </div>
      {texto.nota && <p className={`${base.detalle} mt-2 mb-0`}>{texto.nota}</p>}
      {estado === "rechazado" && (
        <div className="alert alert-danger py-2 px-3 mt-2 mb-0">
          <strong>Motivo:</strong> el número de permiso municipal no coincide con el negocio.
          <span className="d-block mt-1">Corrígelo y lo revisamos de nuevo. Si crees que es un error, puedes apelar en 15 días desde Ayuda y soporte.</span>
        </div>
      )}

      {uso && (
        <section className="mt-3" aria-label="Últimos 30 días">
          <h3 className={`${base.detalle} mb-1`}>Últimos 30 días</h3>
          <dl className={`${estilos.uso} mb-0`}>
            {uso.map(([nombre, total]) => <div key={nombre}><dt>{nombre}</dt><dd>{total}</dd></div>)}
          </dl>
        </section>
      )}

      <div className={`${estilos.acciones} mt-3`}>
        {esDeEjemplo && <Link href={`/prototipos/negocios/${negocio.slug}`} className={estilos.accion}><FiEye size={20} aria-hidden="true" /> Ver ficha</Link>}
        {esDeEjemplo
          ? <Link href={`/prototipos/negocios/mis-negocios/${negocio.slug}`} className={estilos.accion}><FiEdit3 size={20} aria-hidden="true" /> Editar</Link>
          : <Link href="/prototipos/negocios/registrar" className={estilos.accion}><FiEdit3 size={20} aria-hidden="true" /> {estado === "rechazado" ? "Corregir" : "Editar"}</Link>}
        {visible && (
          <button type="button" className={estilos.accion} onClick={() => setPausado(!pausado)}>
            {pausado ? <FiPlay size={20} aria-hidden="true" /> : <FiPause size={20} aria-hidden="true" />} {pausado ? "Reactivar" : "Pausar"}
          </button>
        )}
      </div>

      {esDeEjemplo && (
        <>
          <button type="button" className={`${estilos.dia_boton} w-100 mt-2`} aria-expanded={verFotos} onClick={() => setVerFotos(!verFotos)}>
            <FiCamera size={18} aria-hidden="true" /> <span className="flex-grow-1 text-start">Fotos de la comunidad</span>
            <FiChevronDown size={18} aria-hidden="true" style={{ transform: verFotos ? "rotate(180deg)" : undefined }} />
          </button>
          {verFotos && <FotosEtiquetadas />}
        </>
      )}
      <button type="button" className={`${estilos.dia_boton} text-danger`} onClick={() => setEliminando(true)}>
        <FiTrash2 size={18} aria-hidden="true" /> Eliminar negocio
      </button>

      {eliminando && (
        <ModalConfirmar titulo={`Eliminar ${negocio.nombre}`} accion="Eliminar" onClose={() => setEliminando(false)} onConfirmar={alEliminar}>
          Se borrarán su ficha y su galería, y no se puede deshacer. Las fotos de otras personas seguirán publicadas, sin tu negocio. Si solo
          quieres ocultarlo un tiempo, usa «Pausar». (En la versión real se pide tu contraseña).
        </ModalConfirmar>
      )}
    </article>
  );
}

export default function MisNegocios() {
  const [escenario, setEscenario] = useState("uno");
  const [eliminados, setEliminados] = useState<string[]>([]);
  const negocios = ESCENARIOS[escenario].negocios?.filter((n) => !eliminados.includes(n.nombre));

  return (
    <>
      <div className={`${base.prototipo} px-3 py-2`}>
        <label className="d-flex align-items-center gap-2 flex-grow-1">
          <span className="text-nowrap fw-semibold">Datos falsos</span>
          <select className="form-select" value={escenario} onChange={(e) => { setEscenario(e.target.value); setEliminados([]); }}>
            {Object.entries(ESCENARIOS).map(([valor, { etiqueta }]) => <option key={valor} value={valor}>{etiqueta}</option>)}
          </select>
        </label>
      </div>
      <div className={`${base.seccion} px-3 pt-3`}>
        {escenario === "cargando" && <div className="d-flex justify-content-center py-5" role="status" aria-label="Cargando"><Spinner /></div>}
        {escenario === "error" && (
          <div className="text-center p-4">
            <FiAlertCircle size={40} className={`${base.icono_estado} mb-3`} aria-hidden="true" />
            <p>No pudimos cargar tus negocios.</p>
            <button type="button" className="btn btn-tlx" onClick={() => setEscenario("uno")}>Reintentar</button>
          </div>
        )}
        {negocios?.length === 0 && (
          <div className="text-center p-4">
            <FiShoppingBag size={40} className={`${base.icono_estado} mb-3`} aria-hidden="true" />
            <p>Registra tu negocio gratis para que más personas lo encuentren.</p>
            <Link href="/prototipos/negocios/registrar" className="btn btn-tlx">Registrar mi negocio</Link>
          </div>
        )}
        {negocios && negocios.length > 0 && (
          <>
            <div className="d-grid gap-3">
              {negocios.map((n) => <TarjetaMia key={`${escenario}-${n.nombre}`} negocio={n} alEliminar={() => setEliminados([...eliminados, n.nombre])} />)}
            </div>
            {negocios.length < MAX_NEGOCIOS
              ? <Link href="/prototipos/negocios/registrar" className={`${base.sugerir} mt-3`}><FiPlus size={18} aria-hidden="true" /> Registrar otro negocio</Link>
              : <p className={`${base.detalle} text-center mt-3 mb-0`}>Tienes 2 negocios, el máximo por persona.</p>}
          </>
        )}
      </div>
    </>
  );
}
