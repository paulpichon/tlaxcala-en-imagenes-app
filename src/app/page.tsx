import LandingAccesoAnticipado from "./components/LandingAccesoAnticipado";
import { accesoAnticipadoCerrado } from "@/lib/cierre-acceso-anticipado";

// Se evalúa en cada petición: a las 00:00 del 14 de diciembre (hora de Tlaxcala)
// la página pasa sola al agradecimiento, sin redesplegar.
export const dynamic = "force-dynamic";

export default function Home() {
  return <LandingAccesoAnticipado cerradoInicial={accesoAnticipadoCerrado()} />;
}
