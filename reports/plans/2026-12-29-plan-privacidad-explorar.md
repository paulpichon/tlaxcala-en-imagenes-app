---
title: "Borrador: cambios a la Política de Privacidad por Explorar"
type: plan
status: working
created: "2026-12-29"
related: "reports/plans/2026-12-22-plan-explorar.md"
---

# Borrador: Política de Privacidad y Explorar

> **Textos aprobados por Paúl el 2026-12-31** y pasados a `/legal/politica-de-privacidad`, sin desplegar. Conviene que los revise alguien con conocimiento legal.
>
> **Actualizado el 2026-12-31:** finalidades corregidas y textos nuevos de GPS, sesiones y dispositivos.
>
> **Cuándo publicarla:** antes de desplegar Explorar, también para la prueba con fundadores. El registro de uso y «Voy a ir» guardan datos desde el primer día.

## Qué cambia con Explorar

- El mapa se descarga de OpenFreeMap, un servicio externo. El teléfono se conecta directo a sus servidores, que reciben la dirección IP y la zona del mapa que se está viendo.
- «Voy a ir» guarda a qué eventos piensa ir cada cuenta, hasta 90 días después de que termina el evento. El recordatorio llega por la app y por push; el push se puede desactivar. El correo solo se manda si el evento se cancela o si cambia de hora o lugar con menos de 24 horas.
- TlaxApp cuenta el uso de Explorar (V4d). Guarda, **por cuenta**, qué días la abrió, qué capa y por dónde llegó, durante 60 días. Los reportes solo muestran totales.
- Las dos cosas se borran al eliminar la cuenta.
- «Cerca de mí» usa la ubicación dentro del teléfono. No se envía ni se guarda.

## Qué falta en la política actual, aparte de Explorar

- **GPS al publicar.** «Estoy aquí ahora» envía las coordenadas exactas al servidor para encontrar el municipio y la localidad. Esa consulta no las guarda. Al publicar o editar se envían otra vez y se guardan redondeadas a 3 decimales (unos 110 m). La API las devuelve con la publicación, aunque la app no las muestre. La política solo menciona «estado, municipio o ciudad».
- **Sesiones.** Cada sesión guarda la dirección IP (la primera, la última y hasta 5 cambios), el navegador y las fechas de inicio y último uso. Se borra al vencer, como máximo a los 90 días de iniciada.
- **Dispositivos.** La cuenta guarda el navegador y sistema de los dispositivos conocidos, para avisar de un inicio de sesión nuevo. También los dispositivos con notificaciones activadas.

## Textos propuestos

**Sección 2 b), Datos de uso y actividad.** Agregar:

> - Eventos a los que indicas que piensas ir. Se conservan hasta 90 días después de que termina el evento
> - Días en que abres la sección Explorar, qué parte consultas y si llegaste desde el menú o desde un aviso. Se conservan 60 días y se analizan solo como totales

**Sección 2 c), Datos de ubicación.** Reemplazar la lista por:

> - Estado, municipio, ciudad o localidad asociados a una publicación, cuando los proporcionas voluntariamente
> - Ubicación de tu dispositivo, solo si pides detectarla al crear o editar una publicación y das permiso. La usamos para encontrar tu municipio y localidad. Si publicas con esa ubicación, guardamos las coordenadas aproximadas (con un margen de unos 100 metros) junto con la publicación, sin mostrarlas a otras personas. Puedes quitar la ubicación al editar la publicación
>
> Si usas «Cerca de mí» en Explorar, tu ubicación se utiliza únicamente en tu dispositivo para ordenar los eventos por distancia. En ese caso, TlaxApp no la recibe ni la guarda.

**Sección 2, inciso nuevo d), Datos de sesión y dispositivos.** Va antes del párrafo de datos sensibles:

> - Dirección IP, navegador, sistema operativo y fechas de inicio y último uso de cada sesión. Se eliminan cuando la sesión vence, como máximo 90 días después de iniciarla
> - Navegador y sistema operativo de los dispositivos donde has iniciado sesión, para avisarte si alguien entra desde uno nuevo
> - Datos técnicos necesarios para enviar notificaciones a los dispositivos donde las activaste. Puedes desactivarlas en Configuración

**Sección 3, Finalidades primarias.** Agregar:

> - Mostrar eventos, recordarte los eventos a los que piensas ir y avisarte si cambian o se cancelan. Si se cancelan o cambian a última hora, también te avisamos por correo
> - Sugerir el municipio y la localidad de una publicación cuando usas la ubicación de tu dispositivo
> - Proteger tu cuenta, detectar accesos inusuales y avisarte de inicios de sesión nuevos

**Sección 3, Finalidades secundarias.** Agregar:

> - Enviarte un resumen semanal de eventos, cuya notificación push puedes desactivar en Configuración
> - Medir el uso de la sección Explorar para mejorarla
>
> Si no quieres que usemos tus datos para las finalidades secundarias, escríbenos a [correo legal]. Esto no afecta tu cuenta ni el uso de TlaxApp.

**Sección 5, Transferencias.** Agregar a la lista:

> - Para mostrar el mapa de Explorar, tu dispositivo se conecta directamente con OpenFreeMap, que recibe tu dirección IP y la zona del mapa que consultas. Sus servidores están fuera de México. TlaxApp no le envía tu nombre, tu cuenta ni tu ubicación.

## Por confirmar antes de publicar

- [x] Registro de uso (V4d): guarda la cuenta, 60 días. Se quitó «de forma agregada», que no era exacto: solo los reportes son agregados. Fuente: `models/UsoExplorar.js` del backend.
- [x] Política de OpenFreeMap (<https://openfreemap.org/privacy/>, versión del 17 de diciembre de 2026, consultada el 2026-12-29): sus registros de acceso no guardan la IP; los de error pueden incluirla y se borran a los 7 días; los de incidentes de seguridad, a los 30 como máximo. No rastrea personas. Usa Cloudflare como intermediario y servidores en Alemania y Finlandia.
- [x] «Voy a ir»: hasta 90 días después del fin del evento. Fuente: `models/AsistenciaEvento.js` del backend.
- [x] GPS, sesiones y dispositivos. Fuentes en el backend: `controllers/ubicacion.js`, `controllers/posteos.js`, `helpers/redondear-coordenadas.js`, `models/UserToken.js` y `models/Usuario.js`.
- [ ] **Requisito antes de publicar:** el backend debe devolver las coordenadas de una publicación (`ubicacion.coordinates`) solo a su autor, que las necesita al editar. Decidido por Paúl el 2026-12-31. Hasta que esté desplegado, «sin mostrarlas a otras personas» del inciso c) no es cierto.
- [x] Registros del servidor con la IP en avisos de seguridad: según Paúl (2026-12-31), DigitalOcean App Platform no los conserva a largo plazo; se borran al reiniciar o desplegar. Los de compilación y despliegue duran 90 días y no incluyen IP. No se agrega nada a la política.
- [x] Servidores de OpenFreeMap fuera de México: se dice en cualquier caso (decidido por Paúl el 2026-12-31).
- [ ] **Exclusión de las finalidades secundarias.** La política ofrece pedirla por correo, pero el backend aún no puede excluir a una persona. Hay que dejar de registrar su uso de Explorar y de mandarle el resumen semanal y la publicidad.
- [ ] Preguntas para un abogado (no bloquean, según Paúl):
  - si la conexión con OpenFreeMap cuenta como transferencia y si basta con informarla;
  - si es correcta la división entre finalidades primarias y secundarias;
  - si basta un correo para negarse a las secundarias o debe poder hacerse antes de crear la cuenta.
- [x] Se trata como cambio sustancial y se avisa a los usuarios con una notificación en la app (decidido por Paúl el 2026-12-31).
- [ ] Enviar ese aviso (lo hace Paúl) al publicar la política, con enlace a `/legal/politica-de-privacidad`.
- [x] Fecha en los tres lugares de `page.tsx`: «Enero 2027», `2027-01` y `2027-01-01`. Ajustarla si se publica en otro mes.
