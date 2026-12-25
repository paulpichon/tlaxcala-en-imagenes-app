import Link from "next/link";
import { notFound } from "next/navigation";
import { FiArrowLeft, FiHeart, FiImage, FiMessageCircle, FiUser } from "react-icons/fi";
import pantalla from "@/app/ui/configuracion/pantalla.module.css";
import tarjeta from "@/app/ui/posteos/PosteoCard.module.css";
import interacciones from "@/app/ui/posteos/Interacciones.module.css";
import Marco from "../../_componentes/Marco";
import { enlaceLugar } from "../../_componentes/ListaMovimiento";
import { buscarLugar, claveDe, fraseDe, periodoDesde, textoFotos, textoPersonas } from "../../_datos/movimiento";
import estilos from "../../_ui/explorar.module.css";

const PUBLICACIONES = [
  { texto: "Texto de ejemplo de una publicación.", hace: "Hace 20 min", likes: 12, comentarios: 3 },
  { texto: "Otra publicación de ejemplo, con un texto un poco más largo para ver cómo se acomoda en dos líneas.", hace: "Hace 2 h", likes: 8, comentarios: 1 },
  { texto: "", hace: "Ayer", likes: 21, comentarios: 0 },
];

export default async function PaginaLugar({
  params,
  searchParams,
}: {
  params: Promise<{ clave: string }>;
  searchParams: Promise<{ periodo?: string | string[] }>;
}) {
  const { clave } = await params;
  const valor = (await searchParams).periodo;
  const periodo = periodoDesde(typeof valor === "string" ? valor : null);
  const hallado = buscarLugar(clave, periodo);
  if (!hallado) notFound();
  const { lugar, relacionados } = hallado;
  const esMunicipio = lugar.tipo === "municipio";
  // En un municipio se mezclan fotos con localidad y sin ella; las antiguas solo traen el municipio
  const lugarDe = (i: number) => (esMunicipio && i === 0 && lugar.localidadPrincipal) || lugar.nombre;
  const fechaDe = (i: number) => (periodo === "inicio" && esMunicipio && i === 2 ? "3 de julio de 2026" : PUBLICACIONES[i].hace);

  return (
    <Marco>
      <div className={`${pantalla.encabezado} d-flex align-items-center border-bottom px-2 py-1`}>
        <Link
          href={`/prototipos/explorar?capa=movimiento&periodo=${periodo}`}
          className={pantalla.volver}
          aria-label="Volver a Explorar"
        >
          <FiArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="flex-grow-1 text-center" style={{ minWidth: 0 }}>
          <h1 className={`${pantalla.titulo} m-0 text-truncate`}>{lugar.nombre}</h1>
          <div className={`${estilos.detalle} text-truncate`}>{esMunicipio ? "Todo el municipio" : `${lugar.nombreMunicipio}, Tlaxcala`}</div>
        </div>
        <span className={pantalla.espaciador} />
      </div>

      <div className={`${estilos.seccion} px-2 px-md-3 pt-3`}>
        {lugar.personas > 0 && (
          <p className={`${estilos.detalle} text-center`}>
            {periodo === "inicio"
              ? `${textoFotos(lugar.posteos)} de ${textoPersonas(lugar.personas)} ${fraseDe(periodo)}`
              : `${textoPersonas(lugar.personas)} ${lugar.personas === 1 ? "publicó" : "publicaron"} aquí ${fraseDe(periodo)}`}
          </p>
        )}
        {relacionados.length > 0 && (
          <div className="d-flex flex-wrap justify-content-center gap-2 mb-3">
            {relacionados.map((r) => (
              <Link key={claveDe(r)} href={enlaceLugar(r, periodo)} className={estilos.otro_dia}>
                {r.tipo === "localidad" ? `Solo ${r.nombre}` : `Todo ${r.nombre}`}
              </Link>
            ))}
          </div>
        )}
        {PUBLICACIONES.map((p, i) => (
          <article key={i} className={`card shadow-sm mb-4 overflow-hidden ${tarjeta.tarjeta}`}>
            <div className={`card-header d-flex align-items-center border-0 ${tarjeta.encabezado}`}>
              <span className={`${estilos.avatar} me-2`}><FiUser size={20} aria-hidden="true" /></span>
              <div style={{ minWidth: 0 }}>
                <div className={`${tarjeta.nombre} text-truncate`}>Persona de ejemplo {i + 1}</div>
                <div className={`${tarjeta.url} text-truncate`}>@ejemplo-{i + 1} · {lugarDe(i)}</div>
              </div>
            </div>
            <div className={estilos.foto}><FiImage size={40} aria-hidden="true" /><span>Foto de ejemplo</span></div>
            <div className="card-body pt-1">
              <div className="d-flex gap-3">
                <span className={interacciones.control}><FiHeart size={24} aria-hidden="true" /> {p.likes} me gusta</span>
                <span className={interacciones.control}>
                  <FiMessageCircle size={24} aria-hidden="true" /> {p.comentarios} {p.comentarios === 1 ? "comentario" : "comentarios"}
                </span>
              </div>
              {p.texto && <p className="mb-1 text-break">{p.texto}</p>}
              <p className="text-muted small mb-0">{fechaDe(i)}</p>
            </div>
          </article>
        ))}
      </div>
    </Marco>
  );
}
