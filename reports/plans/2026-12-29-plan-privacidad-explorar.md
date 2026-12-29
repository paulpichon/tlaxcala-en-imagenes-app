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
- «Voy a ir» guarda a qué eventos piensa ir cada cuenta.
- TlaxApp contará el uso de Explorar. El backend aún no lo registra (tarea V4d).
- «Cerca de mí» usa la ubicación dentro del teléfono. No se envía ni se guarda.

## Textos propuestos

**Sección 2 b), Datos de uso y actividad.** Agregar:

> - Eventos a los que indicas que piensas ir
> - Uso de la sección Explorar, que se analiza de forma agregada

**Sección 2 c), Datos de ubicación.** Agregar al final:

> Si usas «Cerca de mí» en Explorar, tu ubicación se utiliza únicamente en tu dispositivo para ordenar los eventos por distancia. TlaxApp no la recibe ni la guarda.

**Sección 3, Finalidades primarias.** Agregar:

> - Mostrar eventos y enviarte recordatorios y avisos de cambios de los eventos a los que piensas ir

**Sección 5, Transferencias.** Agregar a la lista:

> - Para mostrar el mapa de Explorar, tu dispositivo se conecta directamente con OpenFreeMap, que recibe tu dirección IP y la zona del mapa que consultas. TlaxApp no le envía tu nombre, tu cuenta ni tu ubicación.

## Por confirmar antes de publicar

- [ ] Cómo quedará el registro de uso (V4d): si guarda la cuenta y por cuánto tiempo. El texto dice «agregada» y debe ser cierto.
- [ ] Qué dice la política de privacidad de OpenFreeMap sobre las direcciones IP. No se consultó.
- [ ] Cuánto tiempo se conservan los «Voy a ir».
- [ ] Actualizar la fecha de la política.
