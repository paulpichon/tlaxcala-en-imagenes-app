---
title: "Borrador: cambios a la Política de Privacidad por Explorar"
type: plan
status: working
created: "2026-12-29"
related: "reports/plans/2026-12-22-plan-explorar.md"
---

# Borrador: Política de Privacidad y Explorar

> **Sin publicar.** Espera la aprobación de Paúl; conviene que lo revise alguien con conocimiento legal. La página `/legal/politica-de-privacidad` no se modificó.

## Qué cambia con Explorar

- El mapa se descarga de OpenFreeMap, un servicio externo. El teléfono se conecta directo a sus servidores, que reciben la dirección IP y la zona del mapa que se está viendo.
- «Voy a ir» guarda a qué eventos piensa ir cada cuenta, hasta 90 días después de que termina el evento. Si el evento se cancela o cambia con menos de 24 horas, se manda un correo.
- TlaxApp cuenta el uso de Explorar (V4d). Guarda, **por cuenta**, qué días la abrió, qué capa y por dónde llegó, durante 60 días. Los reportes solo muestran totales.
- Las dos cosas se borran al eliminar la cuenta.
- «Cerca de mí» usa la ubicación dentro del teléfono. No se envía ni se guarda.

## Textos propuestos

**Sección 2 b), Datos de uso y actividad.** Agregar:

> - Eventos a los que indicas que piensas ir. Se conservan hasta 90 días después de que termina el evento
> - Días en que abres la sección Explorar, qué parte consultas y si llegaste desde el menú o desde un aviso. Se conservan 60 días y se analizan solo como totales

**Sección 2 c), Datos de ubicación.** Agregar al final:

> Si usas «Cerca de mí» en Explorar, tu ubicación se utiliza únicamente en tu dispositivo para ordenar los eventos por distancia. TlaxApp no la recibe ni la guarda.

**Sección 3, Finalidades primarias.** Agregar:

> - Mostrar eventos y enviarte recordatorios y avisos de cambios de los eventos a los que piensas ir, por notificación o por correo
> - Enviarte un resumen semanal de eventos, cuya notificación push puedes desactivar en Configuración
> - Medir el uso de la sección Explorar para mejorarla

**Sección 5, Transferencias.** Agregar a la lista:

> - Para mostrar el mapa de Explorar, tu dispositivo se conecta directamente con OpenFreeMap, que recibe tu dirección IP y la zona del mapa que consultas. TlaxApp no le envía tu nombre, tu cuenta ni tu ubicación.

## Por confirmar antes de publicar

- [x] Registro de uso (V4d): guarda la cuenta, 60 días. Se quitó «de forma agregada», que no era exacto: solo los reportes son agregados. Fuente: `models/UsoExplorar.js` del backend.
- [x] Política de OpenFreeMap (<https://openfreemap.org/privacy/>, versión del 17 de diciembre de 2026, consultada el 2026-12-29): sus registros de acceso no guardan la IP; los de error pueden incluirla y se borran a los 7 días; los de incidentes de seguridad, a los 30 como máximo. No rastrea personas. Usa Cloudflare como intermediario y servidores en Alemania y Finlandia.
- [x] «Voy a ir»: hasta 90 días después del fin del evento. Fuente: `models/AsistenciaEvento.js` del backend.
- [ ] Decidir si el texto de la sección 5 debe decir que esos servidores están fuera de México. Es una pregunta legal.
- [ ] Actualizar la fecha de la política.
