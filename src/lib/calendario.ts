import type { Evento } from "@/types/types";
import { lugarCompleto } from "@/lib/eventos";

const escapar = (texto: string) =>
  texto.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
/** «20270206T170000Z» */
const fechaIcs = (fecha: Date) => fecha.toISOString().replace(/[-:]|\.\d{3}/g, "");

/** El formato pide renglones de 75 bytes como máximo; los que siguen empiezan con un espacio. */
function plegar(renglon: string): string {
  const codificador = new TextEncoder();
  const partes: string[] = [];
  let actual = "";
  let bytes = 0;
  for (const letra of renglon) {
    const largo = codificador.encode(letra).length;
    if (bytes + largo > 74) {
      partes.push(actual);
      actual = "";
      bytes = 0;
    }
    actual += letra;
    bytes += largo;
  }
  return [...partes, actual].join("\r\n ");
}

/** Contenido `.ics` de un evento. `url` es la dirección de su ficha. */
export function crearIcs(evento: Evento, url: string, ahora = new Date()): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TlaxApp//Explorar//ES",
    "BEGIN:VEVENT",
    `UID:${evento.id}@tlaxapp.com`,
    `DTSTAMP:${fechaIcs(ahora)}`,
    `DTSTART:${fechaIcs(new Date(evento.inicio))}`,
    // Sin hora de fin anunciada, el calendario solo lleva la de inicio
    ...(evento.finEstimado ? [] : [`DTEND:${fechaIcs(new Date(evento.fin))}`]),
    `SUMMARY:${escapar(evento.titulo)}`,
    `LOCATION:${escapar(lugarCompleto(evento))}`,
    `DESCRIPTION:${escapar(`Consulta si hubo cambios: ${url}`)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(plegar)
    .join("\r\n");
}

/** Descarga el `.ics`. Debe llamarse directamente desde un clic. */
export function descargarIcs(evento: Evento) {
  const ics = crearIcs(evento, `${window.location.origin}/explorar/evento/${evento.id}`);
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = "evento-tlaxapp.ics";
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  // Safari puede leer el archivo un momento después del clic
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
