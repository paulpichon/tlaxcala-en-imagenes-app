import { vieneDeHistorial } from "@/lib/cacheFeed";
import type { AsistenciaEvento, CuandoEventos, Evento } from "@/types/types";

/**
 * Última lista de `/explorar`, para volver de un evento al mismo punto sin pedirla
 * otra vez. Mismo patrón que `cacheFeed.ts`: vive en la memoria de la pestaña y solo
 * se restaura con «Atrás» o con la flecha de la ficha. Nunca guarda la ubicación.
 */
interface ListaGuardada {
  uid: string;
  cuando: CuandoEventos;
  eventos: Evento[];
  scrollY: number;
}

type CambiosEvento = Partial<Evento> & { id: string };

const TTL_LISTA_MS = 10 * 60 * 1000;
// Ventana para asociar el montaje de la lista con la navegación que lo provocó
const VENTANA_VUELTA_MS = 3000;
// La lista del backend puede traer `asistentes` con hasta 60 s de retraso
const RETRASO_LISTA_MS = 60_000;

let guardada: (ListaGuardada & { en: number }) | null = null;
// «Atrás» lo detecta `cacheFeed`: su listener de `popstate` se registra antes que el de
// Next, que monta la lista en cuanto termina el suyo. Uno registrado aquí llegaría tarde.
let ultimaVuelta = 0;
const listasMontadas = new Set<(cambios: CambiosEvento) => void>();
const conteosRecientes = new Map<string, { asistentes: number | null; en: number }>();

/** Cuando la flecha «Volver» de la ficha funciona como enlace, así cuenta como volver. */
export function marcarVuelta() {
  ultimaVuelta = Date.now();
}

export function guardarLista(lista: ListaGuardada) {
  guardada = { ...lista, en: Date.now() };
}

/** La lista guardada, solo si se está volviendo a ella con la misma cuenta y fechas. */
export function leerLista(uid: string | undefined, cuando: CuandoEventos): ListaGuardada | null {
  const ahora = Date.now();
  const vuelve = vieneDeHistorial() || ahora - ultimaVuelta < VENTANA_VUELTA_MS;
  if (!guardada || !vuelve) return null;
  const vale = guardada.uid === uid && guardada.cuando === cuando && ahora - guardada.en < TTL_LISTA_MS;
  return vale ? guardada : null;
}

/** Con una lista guardada, la entrada anterior a la ficha en el historial es esa lista. */
export const hayListaGuardada = () => guardada !== null;

/** Al cerrar sesión o cambiar de cuenta. */
export function borrarExplorar() {
  guardada = null;
  conteosRecientes.clear();
}

/** Devuelve `eventos` con los cambios de uno de ellos. */
export const aplicarCambios = (eventos: Evento[], cambios: CambiosEvento) =>
  eventos.map((e) => (e.id === cambios.id ? { ...e, ...cambios } : e));

/** Avisa a la lista montada: «Voy a ir» puede responder cuando la persona ya volvió. */
export function escucharCambios(alCambiar: (cambios: CambiosEvento) => void) {
  listasMontadas.add(alCambiar);
  return () => {
    listasMontadas.delete(alCambiar);
  };
}

/** La ficha siempre trae el dato más nuevo: se copia a la lista guardada y a la montada. */
export function actualizarEvento(cambios: CambiosEvento) {
  if (guardada) guardada.eventos = aplicarCambios(guardada.eventos, cambios);
  listasMontadas.forEach((alCambiar) => alCambiar(cambios));
}

/** Tras marcar o quitar «Voy a ir». */
export function anotarAsistencia(asistencia: AsistenciaEvento) {
  conteosRecientes.set(asistencia.id, { asistentes: asistencia.asistentes, en: Date.now() });
  actualizarEvento(asistencia);
}

/** Pone el conteo que devolvió «Voy a ir» mientras la lista pueda traer el anterior. */
export function conConteosRecientes(eventos: Evento[]): Evento[] {
  return eventos.map((e) => {
    const reciente = conteosRecientes.get(e.id);
    return reciente && Date.now() - reciente.en < RETRASO_LISTA_MS ? { ...e, asistentes: reciente.asistentes } : e;
  });
}
