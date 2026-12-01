"use client";

import { useEffect, useState } from "react";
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

  const fundador = user?.fundador;
  const estado = estadoProgresoFundador(fundador);
  const visible =
    !!fundador && estado !== "oculto" && (mostrarSiEsFundador || estado !== "fundador");

  return (
    <>
      {visible && (
        <div className={className}>
          <ContenidoProgreso estado={estado} fundador={fundador} onPublicar={abrirCrear} />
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
}

function ContenidoProgreso({ estado, fundador, onPublicar }: ContenidoProps) {
  if (estado === "oculto") return null;

  if (estado === "fundador") {
    return (
      <section
        className={`${estilos.tarjeta} d-flex align-items-center gap-2`}
        aria-label="Usuario Fundador"
      >
        <InsigniaFundador />
        <span className={`${estilos.texto} mb-0`}>Eres Usuario Fundador de TlaxApp.</span>
      </section>
    );
  }

  if (estado === "meta_cumplida") {
    const entrega = formatearEntregaFundadores(fundador.cierre);
    return (
      <section className={estilos.tarjeta} aria-label="Progreso para ser Usuario Fundador">
        <p className={estilos.titulo}>¡Meta cumplida! 🎉</p>
        <p className={`${estilos.texto} mb-0`}>
          Recibirás tu insignia de <strong>Usuario Fundador</strong>
          {entrega ? ` el ${entrega}` : " muy pronto"}.
        </p>
      </section>
    );
  }

  if (estado === "entregando") {
    return (
      <section className={estilos.tarjeta} aria-label="Progreso para ser Usuario Fundador">
        <p className={estilos.titulo}>¡Cumpliste la meta! 🎉</p>
        <p className={`${estilos.texto} mb-0`}>
          Estamos entregando las insignias de <strong>Usuario Fundador</strong>.
        </p>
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
        Llevas {posteos} de {meta} fotos. Te{" "}
        {faltan === 1 ? "falta 1 foto" : `faltan ${faltan} fotos`}
        {cierre ? `; cierra el ${cierre} (hora de Tlaxcala).` : "."}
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
