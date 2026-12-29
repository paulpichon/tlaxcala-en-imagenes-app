import Link from "next/link";
import { FiStar } from "react-icons/fi";
import { MENSAJE_SOLO_FUNDADORES } from "@/lib/apiClient";
import estilos from "@/app/ui/explorar/explorar.module.css";

/** Para quien abre Explorar sin la insignia, o si el backend responde `403 INSIGNIA_REQUIRED`. */
export default function AvisoSoloFundadores() {
  return (
    <div className="text-center p-4 mt-4">
      <FiStar size={40} className={`${estilos.icono_estado} mb-3`} aria-hidden="true" />
      <p>{MENSAJE_SOLO_FUNDADORES}</p>
      <Link href="/inicio" className="btn btn-tlx">Ir a Inicio</Link>
    </div>
  );
}
