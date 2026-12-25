"use client";

import { useState } from "react";
import Link from "next/link";
import { FiAlignJustify, FiBell, FiHome, FiMap, FiPlusCircle, FiSliders, FiUser } from "react-icons/fi";

/**
 * Copia visual de `MenuPrincipal` sin sesión ni backend. Para fundadores,
 * «Explorar» ocupa el lugar de «Configuraciones», que pasa a «Cuenta».
 */
export default function MenuPrototipo({ fundador = true }: { fundador?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const enlaces = [
    { nombre: "Inicio", href: "/inicio", Icono: FiHome },
    { nombre: "Notificaciones", href: "/notificaciones", Icono: FiBell },
    { nombre: "Postear", href: null, Icono: FiPlusCircle },
    fundador
      ? { nombre: "Explorar", href: "/prototipos/explorar", Icono: FiMap }
      : { nombre: "Configuraciones", href: "/configuracion", Icono: FiSliders },
    { nombre: "Perfil", href: null, Icono: FiUser },
  ];

  return (
    <nav aria-label="Menú principal">
      <ul className="nav justify-content-center menu_inferior_lateral">
        {enlaces.map(({ nombre, href, Icono }) => (
          <li className="nav-item" key={nombre} title={nombre}>
            {href ? (
              <Link
                href={href}
                className={`nav-link opciones_menu ${nombre === "Explorar" ? "link-activo" : ""}`}
                aria-label={nombre}
                aria-current={nombre === "Explorar" ? "page" : undefined}
              >
                <Icono className="icono_menu" aria-hidden="true" />
              </Link>
            ) : (
              <button type="button" className="nav-link opciones_menu bg-transparent border-0" aria-label={`${nombre} (sin acción en el prototipo)`}>
                <Icono className="icono_menu" aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
        <li className="nav-item dropdown">
          <button
            type="button"
            className="nav-link opciones_menu bg-transparent border-0"
            onClick={() => setAbierto((v) => !v)}
            aria-label="Más opciones"
            aria-expanded={abierto}
          >
            <FiAlignJustify className="icono_menu" aria-hidden="true" />
          </button>
          {abierto && (
            <ul className="dropdown-menu show position-absolute" style={{ minWidth: "10rem" }}>
              <li><Link className="dropdown-item" href="/favoritos">Favoritos</Link></li>
              {fundador && <li><Link className="dropdown-item" href="/configuracion">Configuraciones</Link></li>}
            </ul>
          )}
        </li>
      </ul>
    </nav>
  );
}
