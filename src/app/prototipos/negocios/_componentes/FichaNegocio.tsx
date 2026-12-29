"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FiAward, FiCamera, FiChevronDown, FiClock, FiCreditCard, FiFlag, FiImage, FiLink, FiMail, FiMapPin,
  FiMessageCircle, FiNavigation, FiPhone, FiShare2, FiStar,
} from "react-icons/fi";
import pestanas from "@/app/ui/inicio/pestanas.module.css";
import ComoLlegar from "./ComoLlegar";
import FotoFalsa from "./FotoFalsa";
import { giroDe, type Negocio } from "../_datos/negocios";
import { comunidadDe } from "../_datos/memoria";
import { DIAS, HORAS, SEMANA, diaYMinutos, estadoHorario, textoTurnos, type HoraEjemplo } from "../_datos/horarios";
import { MAPAS, type MapaEjemplo } from "../_datos/lugares";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

export default function FichaNegocio({ negocio, ahora: horaReal, publica }: { negocio: Negocio; ahora: number; publica: boolean }) {
  const giro = giroDe(negocio);
  const comunidad = comunidadDe(negocio);
  const [hora, setHora] = useState<HoraEjemplo>("real");
  const [mayorDeEdad, setMayorDeEdad] = useState<boolean | null>(null);
  const [verHorario, setVerHorario] = useState(false);
  const [pestana, setPestana] = useState<"comunidad" | "galeria">("comunidad");
  const [nota, setNota] = useState("");
  const [mapa, setMapa] = useState<MapaEjemplo>("normal");
  const [llegar, setLlegar] = useState(false);
  const [pideCuenta, setPideCuenta] = useState(false);
  const [reportando, setReportando] = useState(false);

  const ahora = HORAS[hora].valor ?? horaReal;
  const hoy = diaYMinutos(ahora).dia;
  const estado = estadoHorario(negocio.horario, ahora);
  const textoPublicar = negocio.sinLocal ? "Publicar mi foto" : "Publicar mi foto de aquí";
  const lugar = `${negocio.localidad}, ${negocio.municipio}`;

  const compartir = async () => {
    const url = `${window.location.origin}/prototipos/negocios/${negocio.slug}?vista=publica`;
    try {
      if (navigator.share) await navigator.share({ title: negocio.nombre, url });
      else {
        await navigator.clipboard.writeText(url);
        setNota("Enlace copiado");
      }
    } catch (error) {
      // Cerrar el menú de compartir no es un error
      if ((error as Error).name !== "AbortError") setNota("No se pudo compartir. Inténtalo de nuevo.");
    }
  };

  const barra = (
    <div className={`${base.prototipo} px-3 py-2`}>
      <span className="text-nowrap fw-semibold">Datos falsos</span>
      <select className="form-select w-auto flex-grow-1" aria-label="Hora simulada" value={hora} onChange={(e) => setHora(e.target.value as HoraEjemplo)}>
        {Object.entries(HORAS).map(([valor, { etiqueta }]) => <option key={valor} value={valor}>{etiqueta}</option>)}
      </select>
      {negocio.punto && (
        <select className="form-select w-auto flex-grow-1" aria-label="Estado del mapa" value={mapa} onChange={(e) => setMapa(e.target.value as MapaEjemplo)}>
          {Object.entries(MAPAS).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
        </select>
      )}
      <Link href={`/prototipos/negocios/${negocio.slug}${publica ? "" : "?vista=publica"}`} className="btn btn-outline-secondary">
        {publica ? "Ver con cuenta" : "Ver sin cuenta"}
      </Link>
    </div>
  );

  // Con cuenta no hace falta: los Términos ya exigen 18 años
  if (publica && giro.soloAdultos && !mayorDeEdad) {
    return (
      <>
        {barra}
        <div className="text-center px-4 py-5">
          <giro.Icono size={40} className={`${base.icono_estado} mb-3`} aria-hidden="true" />
          {mayorDeEdad === null ? (
            <>
              <h1 className={base.titulo_evento}>¿Tienes 18 años o más?</h1>
              <p>{negocio.nombre} ofrece bebidas alcohólicas.</p>
              <div className="d-flex justify-content-center gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setMayorDeEdad(false)}>No</button>
                <button type="button" className="btn btn-tlx" onClick={() => setMayorDeEdad(true)}>Sí, continuar</button>
              </div>
            </>
          ) : (
            <p role="status">Esta página es solo para mayores de 18 años.</p>
          )}
        </div>
      </>
    );
  }

  const acciones = [
    negocio.telefono && { texto: "Llamar", Icono: FiPhone, hacer: () => setNota("Aquí se abre el teléfono, listo para llamar.") },
    negocio.punto && { texto: "Cómo llegar", Icono: FiNavigation, abierto: llegar, hacer: () => setLlegar(!llegar) },
    { texto: "Compartir", Icono: FiShare2, hacer: compartir },
  ].filter((a) => !!a) as { texto: string; Icono: typeof FiPhone; abierto?: boolean; hacer: () => void }[];

  return (
    <article className={base.seccion}>
      {barra}
      <FotoFalsa Icono={giro.Icono} tono={negocio.slug.length} tamano={40} className={estilos.portada} />

      <div className="px-3">
        <div className={estilos.logo}><giro.Icono size={36} aria-hidden="true" /></div>
        <h1 className={`${base.titulo_evento} mt-2 mb-0`}>{negocio.nombre}</h1>
        <p className={`${base.detalle} mb-1`}>{giro.nombre} · {negocio.municipio}</p>
        {estado && (
          <p className="mb-3">
            <span className={estado.abierto ? estilos.abierto : estilos.cerrado}>{estado.abierto ? "Abierto" : "Cerrado"}</span>
            {" · "}{estado.texto}
          </p>
        )}

        {negocio.whatsapp && (
          <button type="button" className={`btn btn-tlx w-100 mb-2 ${base.boton_voy}`} onClick={() => setNota("Aquí se abre WhatsApp con un saludo ya escrito.")}>
            <FiMessageCircle size={18} aria-hidden="true" /> Escribir por WhatsApp
          </button>
        )}
        <div className={estilos.acciones}>
          {acciones.map(({ texto, Icono, abierto, hacer }) => (
            <button key={texto} type="button" className={estilos.accion} aria-expanded={abierto} onClick={hacer}>
              <Icono size={20} aria-hidden="true" /> {texto}
            </button>
          ))}
        </div>
        <p className={`${base.detalle} text-center mt-2 mb-2`} role="status">{nota}</p>
        {llegar && negocio.punto && (
          <ComoLlegar key={mapa} nombre={negocio.nombre} direccion={`${negocio.direccion}, ${lugar}`} punto={negocio.punto} estado={mapa} />
        )}

        <p className={estilos.descripcion}>{negocio.descripcion}</p>

        <ul className="list-unstyled mb-3">
          {negocio.profesional && (
            <li className={base.dato}>
              <FiAward size={20} aria-hidden="true" />
              <span>Cédula profesional {negocio.profesional.cedula}<span className={`${base.detalle} d-block`}>{negocio.profesional.institucion}</span></span>
            </li>
          )}
          <li className={base.dato}>
            <FiMapPin size={20} aria-hidden="true" />
            <span className="text-break">
              {negocio.sinLocal ? <>Sin local<span className={`${base.detalle} d-block`}>Atiende desde {lugar}</span></> : `${negocio.direccion}, ${lugar}`}
            </span>
          </li>
          {estado && (
            <li className={`${base.dato} py-0`}>
              <FiClock size={20} aria-hidden="true" style={{ marginTop: 12 }} />
              <div className="flex-grow-1">
                <button type="button" className={estilos.dia_boton} aria-expanded={verHorario} aria-controls="horario" onClick={() => setVerHorario(!verHorario)}>
                  Hoy: {textoTurnos(negocio.horario[hoy])}
                  <FiChevronDown size={18} className="flex-shrink-0" aria-hidden="true" style={{ transform: verHorario ? "rotate(180deg)" : undefined }} />
                </button>
                <dl id="horario" className={`${estilos.horario} mb-2`} hidden={!verHorario}>
                  {SEMANA.map((dia) => (
                    <div key={dia} style={{ display: "contents" }}>
                      <dt className={dia === hoy ? estilos.hoy : ""}>{DIAS[dia]}</dt>
                      <dd className={dia === hoy ? estilos.hoy : ""}>{textoTurnos(negocio.horario[dia])}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </li>
          )}
          {negocio.telefono && <li className={base.dato}><FiPhone size={20} aria-hidden="true" /><span>{negocio.telefono}</span></li>}
          {negocio.correo && <li className={base.dato}><FiMail size={20} aria-hidden="true" /><span className="text-break">{negocio.correo}</span></li>}
          {negocio.redes.map(({ red, usuario }) => (
            <li key={red} className={base.dato}><FiLink size={20} aria-hidden="true" /><span className="text-break">{red}: {usuario}</span></li>
          ))}
          <li className={base.dato}><FiCreditCard size={20} aria-hidden="true" /><span>{negocio.formasPago.join(", ")}</span></li>
          {negocio.servicios.length > 0 && (
            <li className={base.dato}><FiStar size={20} aria-hidden="true" /><span>{negocio.servicios.join(", ")}</span></li>
          )}
        </ul>
      </div>

      <div className={`${pestanas.barra} ${base.pestanas}`} style={{ position: "static" }} role="group" aria-label="Fotos">
        {([["comunidad", "De la comunidad", comunidad.length], ["galeria", "Del negocio", negocio.galeria]] as const).map(([valor, etiqueta, total]) => (
          <button
            key={valor} type="button" aria-pressed={pestana === valor}
            className={`${pestanas.pestana} ${pestana === valor ? pestanas.activa : ""}`} onClick={() => setPestana(valor)}
          >
            {etiqueta} ({total})
          </button>
        ))}
      </div>

      {pestana === "galeria" ? (
        <div className={`${estilos.cuadricula} mt-1`}>
          {Array.from({ length: negocio.galeria }, (_, i) => <FotoFalsa key={i} Icono={FiImage} tono={i} className={estilos.celda} />)}
        </div>
      ) : (
        <>
          {comunidad.length > 0 ? (
            <div className={`${estilos.cuadricula} mt-1`}>
              {comunidad.map(({ id, usuario, texto, url }, i) => (
                url ? (
                  <span key={id} className={`${estilos.celda} p-0`}><img src={url} alt={texto || `Foto de @${usuario}`} /></span>
                ) : (
                  <FotoFalsa key={id} Icono={giro.Icono} tono={i + 1} className={estilos.celda}>
                    <giro.Icono size={24} aria-hidden="true" />
                    <span className={`${estilos.autor} text-truncate`} title={texto}>@{usuario}</span>
                  </FotoFalsa>
                )
              ))}
            </div>
          ) : (
            <div className="text-center px-4 pt-4">
              <FiCamera size={40} className={`${base.icono_estado} mb-3`} aria-hidden="true" />
              <p className="mb-0">Aún no hay fotos de la comunidad. {negocio.sinLocal ? "¿Ya los conoces?" : "¿Ya viniste?"} La tuya puede ser la primera.</p>
            </div>
          )}
          <div className="px-3 pt-3">
            {publica ? (
              <button type="button" className={`btn btn-outline-secondary w-100 ${base.boton_voy}`} aria-expanded={pideCuenta} onClick={() => setPideCuenta(!pideCuenta)}>
                <FiCamera size={18} aria-hidden="true" /> {textoPublicar}
              </button>
            ) : (
              <Link href={`/prototipos/negocios/publicar?negocio=${negocio.slug}`} className={`btn btn-outline-secondary w-100 ${base.boton_voy}`}>
                <FiCamera size={18} aria-hidden="true" /> {textoPublicar}
              </Link>
            )}
            {pideCuenta && (
              <div className={`${base.ficha} p-3 mt-2`} role="status">
                <p className="mb-2">Necesitas una cuenta para publicar tu foto.</p>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-tlx flex-fill">Crear cuenta</button>
                  <button type="button" className="btn btn-outline-secondary flex-fill">Iniciar sesión</button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <div className="px-3 pt-4">
        <p className={`${base.detalle} mb-1`}>
          La información la publica el negocio. TlaxApp no participa en sus ventas ni garantiza sus productos o servicios.
        </p>
        <button type="button" className={`${estilos.dia_boton} text-danger`} onClick={() => setReportando(true)}>
          <FiFlag size={18} aria-hidden="true" /> Reportar este negocio
        </button>
        <p className={`${base.detalle} mb-0`} role="status">
          {reportando && (publica ? "Necesitas una cuenta para reportar." : "Aquí se abre el formulario para reportar.")}
        </p>
      </div>
    </article>
  );
}
