"use client";

import { useState } from "react";
import Link from "next/link";
import { FiChevronRight, FiHeart, FiImage, FiMessageCircle, FiMoreHorizontal, FiPlusCircle, FiUser } from "react-icons/fi";
import posteoCard from "@/app/ui/posteos/PosteoCard.module.css";
import PublicarFoto from "./PublicarFoto";
import FotoFalsa from "./FotoFalsa";
import { misPosteos, type Posteo } from "../_datos/memoria";
import { buscarNegocio, giroDe } from "../_datos/negocios";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

const EJEMPLOS: Posteo[] = [
  { id: "e1", autor: "Mariana López", usuario: "mariana.tlx", texto: "Capuchino de la tarde", municipio: "Apizaco", localidad: "Ciudad de Apizaco", negocio: "cafe-la-estacion", visibilidad: "publico" },
  { id: "e2", autor: "Beto Hernández", usuario: "beto_apizaco", texto: "Amanecer con la Malinche al fondo", municipio: "Huamantla", localidad: "Huamantla", negocio: null, visibilidad: "publico" },
];

/** Copia visual de `PosteoCard` con el renglón del negocio. */
function Tarjeta({ posteo }: { posteo: Posteo }) {
  const negocio = posteo.negocio ? buscarNegocio(posteo.negocio) : undefined;
  const giro = negocio && giroDe(negocio);
  return (
    <article className={`card shadow-sm mb-4 overflow-hidden ${posteoCard.tarjeta}`}>
      <div className={`card-header d-flex align-items-center gap-2 border-0 ${posteoCard.encabezado}`}>
        <span className={base.avatar}><FiUser size={20} aria-hidden="true" /></span>
        <div className="d-flex flex-column" style={{ minWidth: 0 }}>
          <span className={`${posteoCard.nombre} text-truncate`}>{posteo.autor}</span>
          <span className={`${posteoCard.url} text-truncate`}>@{posteo.usuario}</span>
          {posteo.municipio && <span className={`${posteoCard.url} text-break`}>{posteo.localidad}, {posteo.municipio}</span>}
        </div>
        <span className={`${posteoCard.opciones} ms-auto`}><FiMoreHorizontal size={20} aria-hidden="true" /></span>
      </div>
      <div className={estilos.foto_posteo}>
        {posteo.url ? <img src={posteo.url} alt={posteo.texto || "Tu foto"} /> : <FotoFalsa Icono={giro ? giro.Icono : FiImage} tono={posteo.id.length} tamano={40} className="w-100 h-100" />}
      </div>
      {negocio && giro && (
        <Link href={`/prototipos/negocios/${negocio.slug}`} className={estilos.renglon_negocio} aria-label={`Ver el negocio ${negocio.nombre}`}>
          <giro.Icono size={18} aria-hidden="true" />
          <span className="flex-grow-1 text-truncate"><span className={base.nombre}>{negocio.nombre}</span> <span className={base.detalle}>· {giro.nombre}</span></span>
          <FiChevronRight size={18} className="flex-shrink-0" aria-hidden="true" />
        </Link>
      )}
      <div className="card-body pt-2">
        <div className="d-flex align-items-center gap-3 mb-2"><FiHeart size={24} aria-hidden="true" /><FiMessageCircle size={24} aria-hidden="true" /></div>
        {posteo.texto && <p className="mb-1 text-break"><span className={posteoCard.nombre}>{posteo.usuario}</span> {posteo.texto}</p>}
      </div>
    </article>
  );
}

export default function FeedEjemplo({ inicial }: { inicial: string | null }) {
  const [abierto, setAbierto] = useState(true);
  const [negocio, setNegocio] = useState(inicial);
  const [publicado, setPublicado] = useState<Posteo | null>(null);
  const slug = publicado?.visibilidad === "publico" ? publicado.negocio : null;

  return (
    <>
      <div className={`${base.prototipo} px-3 py-2`}><span className="fw-semibold">Datos falsos</span><span>Inicio de ejemplo. Lo publicado se pierde al recargar.</span></div>
      <div className={`${base.seccion} px-3 pt-3`}>
        <button type="button" className={`btn btn-tlx w-100 mb-3 ${base.boton_voy}`} onClick={() => setAbierto(true)}><FiPlusCircle size={18} aria-hidden="true" /> Postear</button>
        <div role="status">
          {publicado && (
            <div className="alert alert-tlx py-2 px-3">
              ¡Tu publicación se creó con éxito!{" "}
              {publicado.visibilidad === "perfil" && "Solo se ve en tu perfil."}
              {slug && <Link href={`/prototipos/negocios/${slug}`}>Ver el negocio</Link>}
            </div>
          )}
        </div>
        {[...misPosteos.filter((p) => p.visibilidad === "publico"), ...EJEMPLOS].map((p) => <Tarjeta key={p.id} posteo={p} />)}
      </div>
      {abierto && (
        <PublicarFoto
          inicial={negocio}
          onClose={() => { setAbierto(false); setNegocio(null); }}
          alPublicar={(p) => { misPosteos.unshift(p); setPublicado(p); setAbierto(false); setNegocio(null); }}
        />
      )}
    </>
  );
}
