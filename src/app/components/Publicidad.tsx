// Publicidad
"use client";

import Image from "next/image";
import { usePublicidad } from "@/context/PublicidadContext";
import Link from "next/link";

export default function Publicidad() {
  const { anuncioActual, pausar, reanudar } = usePublicidad();

  return (
    <Link
      href={anuncioActual.url}
      target="_blank"
      className="text-decoration-none"
      onMouseEnter={pausar}
      onMouseLeave={reanudar}
    >
      {/* Etiqueta fuera del banner, sobre fondo blanco: gris #6c757d (contraste 4.7:1, AA). */}
      <span
        className="d-block mb-1 fw-semibold text-uppercase"
        style={{
          color: "var(--tlx-texto-secundario)",
          fontSize: "11px",
          letterSpacing: "0.06em"
        }}
      >
        Publicidad
      </span>

      <div
        className="position-relative rounded overflow-hidden shadow-sm publicidad-fade"
        style={{
          cursor: "pointer",
          borderRadius: "18px",
          transition: "opacity 0.6s ease-in-out"
        }}
      >
        {/* Ocupa todo el ancho del contenedor; la altura sale de la proporción de la imagen, sin recortes. */}
        <Image
          key={anuncioActual.id}
          src={anuncioActual.imagen}
          alt="Publicidad"
          width={0}
          height={0}
          priority
          style={{ width: "100%", height: "auto", display: "block" }}
          sizes="(max-width: 768px) 100vw, 300px"
        />

        <div
          className="position-absolute bottom-0 w-100 p-3"
          style={{
            background: "linear-gradient(transparent, rgba(0,0,0,0.7))"
          }}
        >
        </div>
      </div>
    </ Link>
  );
}
