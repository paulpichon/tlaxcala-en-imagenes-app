"use client";

import { useCallback, useEffect, useState } from "react";
import { FiCamera } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";
import { Posteo, ProgresoFundador as ProgresoFundadorTipo } from "@/types/types";
import {
  EstadoProgresoFundador,
  estadoProgresoFundador,
  formatearCierreFundadores,
  formatearEntregaFundadores,
} from "@/lib/fundadores";
import CrearPosteoModal from "../CrearPosteoModal";
import InsigniaFundador from "./InsigniaFundador";
import ModalQueEsFundador from "./ModalQueEsFundador";
import estilos from "@/app/ui/fundadores/fundadores.module.css";

interface Props {
  /** Se llama tras publicar desde el botón de la tarjeta (p. ej. para recargar el grid del perfil). */
  onPostCreated?: (newPost?: Posteo) => void;
  /**
   * Muestra la tarjeta «Eres Usuario Fundador» cuando ya tiene la insignia.
   * En `/inicio` va en `false`: ahí solo interesa el progreso de la campaña.
   */
  mostrarSiEsFundador?: boolean;
  /** Clases del contenedor; solo se renderiza si hay tarjeta (sin huecos vacíos). */
  className?: string;
}

/**
 * F1 — Progreso hacia «Usuario Fundador» del usuario con sesión.
 * Lee `user.fundador` de `/me`; si no viene (backend sin la Fase 2) o es
 * `null` (fallo del conteo), no renderiza nada.
 */
export default function ProgresoFundador({
  onPostCreated,
  mostrarSiEsFundador = true,
  className,
}: Props) {
  const { user } = useAuth();
  const [mostrarCrear, setMostrarCrear] = useState(false);
  /** El modal se monta la primera vez que se abre y luego se conserva (toast de éxito). */
  const [usado, setUsado] = useState(false);

  // Igual que MenuPrincipal: bloquear el scroll del fondo con el modal abierto.
  useEffect(() => {
    if (!mostrarCrear) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [mostrarCrear]);

  const abrirCrear = () => {
    setUsado(true);
    setMostrarCrear(true);
  };

  const [mostrarInfo, setMostrarInfo] = useState(false);
  const abrirInfo = useCallback(() => setMostrarInfo(true), []);
  const cerrarInfo = useCallback(() => setMostrarInfo(false), []);

  const fundador = user?.fundador;
  const estado = estadoProgresoFundador(fundador);
  const visible =
    !!fundador && estado !== "oculto" && (mostrarSiEsFundador || estado !== "fundador");

  return (
    <>
      {visible && (
        <div className={className}>
          <ContenidoProgreso
            estado={estado}
            fundador={fundador}
            onPublicar={abrirCrear}
            onQueEs={abrirInfo}
          />
          <ModalQueEsFundador show={mostrarInfo} onClose={cerrarInfo} fundador={fundador} />
        </div>
      )}
      {/* Fuera de las ramas: al publicar la 3.ª foto la tarjeta pasa a «meta
          cumplida» y el modal (con su toast de éxito) debe seguir montado. */}
      {usado && (
        <CrearPosteoModal
          show={mostrarCrear}
          onClose={() => setMostrarCrear(false)}
          onPostCreated={onPostCreated}
        />
      )}
    </>
  );
}

interface ContenidoProps {
  estado: EstadoProgresoFundador;
  fundador: ProgresoFundadorTipo;
  onPublicar: () => void;
  /** Abre el modal «¿Qué es un Usuario Fundador?». */
  onQueEs: () => void;
}

/** Enlace al modal explicativo: cada estado lo muestra para que la tarjeta se entienda sola. */
function EnlaceQueEs({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className={`btn btn-link p-0 ${estilos.enlace_que_es}`}
      onClick={onClick}
    >
      ¿Qué es un Usuario Fundador?
    </button>
  );
}

function ContenidoProgreso({ estado, fundador, onPublicar, onQueEs }: ContenidoProps) {
  if (estado === "oculto") return null;

  if (estado === "fundador") {
    return (
      <section className={estilos.tarjeta} aria-label="Usuario Fundador">
        <div className="d-flex align-items-center gap-2 mb-1">
          <InsigniaFundador />
          <span className={`${estilos.texto} mb-0`}>Eres Usuario Fundador de TlaxApp.</span>
        </div>
        <EnlaceQueEs onClick={onQueEs} />
      </section>
    );
  }

  if (estado === "meta_cumplida") {
    const entrega = formatearEntregaFundadores(fundador.cierre);
    return (
      <section className={estilos.tarjeta} aria-label="Progreso para ser Usuario Fundador">
        <p className={estilos.titulo}>¡Ya eres parte de los Usuarios Fundadores! 🎉</p>
        <p className={estilos.texto}>
          Publicaste tus {fundador.meta} fotos de Tlaxcala durante el acceso anticipado. Tu insignia
          permanente de <strong>Usuario Fundador</strong> aparecerá en tu perfil
          {entrega ? ` el ${entrega}` : " muy pronto"}.
        </p>
        <EnlaceQueEs onClick={onQueEs} />
      </section>
    );
  }

  if (estado === "entregando") {
    return (
      <section className={estilos.tarjeta} aria-label="Progreso para ser Usuario Fundador">
        <p className={estilos.titulo}>¡Cumpliste la meta! 🎉</p>
        <p className={estilos.texto}>
          Estamos entregando las insignias de <strong>Usuario Fundador</strong>. Muy pronto
          aparecerá la tuya en tu perfil.
        </p>
        <EnlaceQueEs onClick={onQueEs} />
      </section>
    );
  }

  // en_progreso
  const { meta, posteos, faltan } = fundador;
  const hechos = Math.min(posteos, meta);
  const avance = meta > 0 ? Math.round((hechos / meta) * 100) : 0;
  const cierre = formatearCierreFundadores(fundador.cierre);

  return (
    <section className={estilos.tarjeta} aria-label="Progreso para ser Usuario Fundador">
      <p className={estilos.titulo}>Conviértete en Usuario Fundador</p>
      <p className={estilos.texto}>
        Publica {meta} fotos de Tlaxcala
        {cierre ? ` antes del ${cierre} (hora de Tlaxcala)` : ""} y obtén una insignia permanente
        en tu perfil. Llevas {posteos} de {meta}: te{" "}
        {faltan === 1 ? "falta 1 foto" : `faltan ${faltan} fotos`}.
      </p>
      <p className={estilos.texto}>
        <EnlaceQueEs onClick={onQueEs} />
      </p>

      <div
        className={`progress ${estilos.barra} mb-3`}
        role="progressbar"
        aria-label="Fotos publicadas para ser Usuario Fundador"
        aria-valuemin={0}
        aria-valuemax={meta}
        aria-valuenow={hechos}
        aria-valuetext={`${hechos} de ${meta} fotos`}
      >
        <div className={`progress-bar ${estilos.barra_relleno}`} style={{ width: `${avance}%` }} />
      </div>

      <div className="text-center">
        <button
          type="button"
          className={`btn ${estilos.boton_publicar} d-inline-flex align-items-center gap-2`}
          onClick={onPublicar}
        >
          <FiCamera aria-hidden="true" />
          Publicar una foto
        </button>
      </div>
    </section>
  );
}
