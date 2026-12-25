import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";
import pantalla from "@/app/ui/configuracion/pantalla.module.css";

export default function Encabezado({ titulo, volver, etiqueta }: { titulo: string; volver: string; etiqueta: string }) {
  return (
    <div className={`${pantalla.encabezado} d-flex align-items-center border-bottom px-2 py-1`}>
      <Link href={volver} className={pantalla.volver} aria-label={etiqueta}>
        <FiArrowLeft size={20} aria-hidden="true" />
      </Link>
      <div className={`${pantalla.titulo} flex-grow-1 text-center`}>{titulo}</div>
      <span className={pantalla.espaciador} />
    </div>
  );
}
