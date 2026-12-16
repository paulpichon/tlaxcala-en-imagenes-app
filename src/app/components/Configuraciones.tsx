'use client';

import { useCallback, useState } from "react";
import Link from "next/link";
import { FiChevronRight } from "react-icons/fi";
import PantallaConfiguracion from "./configuracion/PantallaConfiguracion";
import ModalCerrarSesion from "./configuracion/ModalCerrarSesion";
import estilos from "@/app/ui/configuracion/pantalla.module.css";

const SECCIONES = [
  {
    titulo: "Cuenta",
    opciones: [
      { texto: "Editar perfil", href: "/configuracion/editar-perfil" },
      { texto: "Cambiar contraseña", href: "/configuracion/cambiar-password" },
      { texto: "Sesiones activas", href: "/configuracion/sesiones" },
      { texto: "Eliminar cuenta", href: "/configuracion/eliminar-cuenta" },
    ],
  },
  {
    titulo: "General",
    opciones: [
      { texto: "Notificaciones", href: "/configuracion/notificaciones" },
      { texto: "Ayuda y soporte", href: "/configuracion/ayuda-y-soporte" },
      { texto: "Preguntas frecuentes", href: "/configuracion/faq" },
    ],
  },
];

export default function Configuraciones() {
  const [showModal, setShowModal] = useState(false);
  const cerrarModal = useCallback(() => setShowModal(false), []);

  return (
    <>
      <PantallaConfiguracion titulo="Configuración" volver={false} tarjeta={false}>
        <div className="d-flex flex-column gap-3">
          {SECCIONES.map(({ titulo, opciones }) => (
            <section key={titulo} className="bg-white border shadow-sm rounded-4 overflow-hidden">
              <h2 className="h5 mb-0 fw-semibold px-3 py-2 bg-light border-bottom">{titulo}</h2>
              <ul className="list-group list-group-flush">
                {opciones.map(({ texto, href }) => (
                  <li key={href} className="list-group-item p-0">
                    <Link
                      className="d-flex align-items-center justify-content-between p-3 text-decoration-none text-dark"
                      href={href}
                    >
                      {texto}
                      <FiChevronRight size={18} className="text-secondary" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <button
            type="button"
            className={`btn btn-danger w-100 fw-bold mt-2 ${estilos.boton}`}
            onClick={() => setShowModal(true)}
          >
            Cerrar sesión
          </button>
        </div>
      </PantallaConfiguracion>

      {showModal && <ModalCerrarSesion onClose={cerrarModal} />}
    </>
  );
}
