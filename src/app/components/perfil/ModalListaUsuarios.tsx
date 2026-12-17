"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { FiUsers, FiX } from "react-icons/fi";
import FollowButton from "../FollowButton";
import Spinner from "../spinner";
import perfil from "../../ui/perfil/perfil.module.css";
import { obtenerImagenPerfilUsuario } from "@/lib/cloudinary/obtenerImagenPerfilUsuario";
import { avatarMiniLoader } from "@/lib/cloudinary/cloudinaryLoader";
import { getUserMessage, type Operacion } from "@/lib/apiClient";

export interface UsuarioDeLista {
  _id: string;
  url: string;
  nombre_completo: { nombre: string; apellido: string };
  imagen_perfil?: { public_id?: string };
  /** Sin este dato (p. ej. la lista de «Me gusta») no se muestra «Seguir». */
  isFollowing?: boolean;
}

interface Props {
  show: boolean;
  onClose: () => void;
  loggedUserId?: string;
  titulo: string;
  mensajeVacio: string;
  operacion: Operacion;
  /** Debe ser estable (`useCallback`): si cambia, la lista se vuelve a pedir. */
  cargar: () => Promise<UsuarioDeLista[]>;
}

/** Modal con una lista de usuarios. Lo usan `FollowersModal`, `FollowingModal` y `ModalLikesUsuarios`. */
export default function ModalListaUsuarios({
  show,
  onClose,
  loggedUserId,
  titulo,
  mensajeVacio,
  operacion,
  cargar,
}: Props) {
  const [usuarios, setUsuarios] = useState<UsuarioDeLista[] | null>(null); // null = cargando
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    if (!show) return;
    let activo = true;
    setUsuarios(null);
    setError(null);
    cargar()
      .then((lista) => {
        if (activo) setUsuarios(lista);
      })
      .catch((err) => {
        const msg = getUserMessage(err, operacion);
        console.error(msg, err);
        if (activo) setError(msg);
      });
    return () => {
      activo = false;
    };
  }, [show, cargar, operacion, intento]);

  // Foco inicial en «Cerrar» y sin scroll del fondo; al cerrar, el foco vuelve a donde estaba.
  useEffect(() => {
    if (!show) return;
    const focoPrevio = document.activeElement as HTMLElement | null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botonCerrar.current?.focus();
    return () => {
      document.body.style.overflow = overflowPrevio;
      focoPrevio?.focus();
    };
  }, [show]);

  useEffect(() => {
    if (!show) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // encima de `ImageModal`, que escucha en `window`: se cierra solo este
      onClose();
    };
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [show, onClose]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className={perfil.lista_fondo}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className={`${perfil.lista_modal} shadow-lg`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={idTitulo}
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
          >
            <div className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}>
              <h2 id={idTitulo} className={`${perfil.modal_titulo} mb-0`}>{titulo}</h2>
              <button
                ref={botonCerrar}
                type="button"
                className={perfil.modal_cerrar}
                onClick={onClose}
                aria-label="Cerrar"
              >
                <FiX size={20} aria-hidden="true" />
              </button>
            </div>

            <div className={`${perfil.lista_cuerpo} px-3 py-2`}>
              {error ? (
                <div className="text-center py-4" role="alert">
                  <p>{error}</p>
                  <button
                    type="button"
                    className="btn btn-tlx"
                    onClick={() => setIntento((n) => n + 1)}
                  >
                    Reintentar
                  </button>
                </div>
              ) : usuarios === null ? (
                <div className="text-center py-4" role="status" aria-label="Cargando">
                  <Spinner size="40px" />
                </div>
              ) : usuarios.length === 0 ? (
                <div className={`${perfil.lista_vacia} text-center py-4`}>
                  <FiUsers size={40} aria-hidden="true" />
                  <p className="mt-3 mb-0">{mensajeVacio}</p>
                </div>
              ) : (
                <ul className="list-unstyled mb-0">
                  {usuarios.map((u) => (
                    <li key={u._id} className="d-flex align-items-center gap-2 py-2">
                      <Link
                        href={`/${u.url}`}
                        onClick={onClose}
                        className={`${perfil.lista_enlace} d-flex align-items-center gap-2 flex-grow-1 text-decoration-none`}
                      >
                        <Image
                          src={obtenerImagenPerfilUsuario(u)}
                          loader={avatarMiniLoader}
                          width={44}
                          height={44}
                          className="rounded-circle object-fit-cover flex-shrink-0"
                          alt=""
                        />
                        <span className={perfil.lista_texto}>
                          <span className="d-block fw-semibold text-truncate">
                            {u.nombre_completo.nombre} {u.nombre_completo.apellido}
                          </span>
                          <span className={`${perfil.lista_url} d-block text-truncate`}>@{u.url}</span>
                        </span>
                      </Link>
                      {loggedUserId !== u._id && u.isFollowing !== undefined && (
                        <FollowButton
                          userId={u._id}
                          initialFollowing={u.isFollowing}
                          nombreUsuario={u.url}
                          compacto
                        />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
