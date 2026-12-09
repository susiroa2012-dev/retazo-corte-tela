# Retazo · Optimizador y Medidor de Desperdicio de Tela

Proyecto final de **Taller Web 1 (Corte 3)** — Fundación Universitaria LCI Bogotá (Fall 2026).

## Problemática que atiende
**Minimizar los recortes o desperdicios de tela cuando se cortan los patrones en el género.**

Al usar herramientas de patronaje como *inTrama*, el proceso llega hasta la visualización de la prenda en el maniquí 3D, pero no ayuda a resolver el paso siguiente del taller: acomodar los patrones sobre el ancho real de un rollo de tela para reducir recortes y metros consumidos antes de cortar.

## Qué hace esta aplicación
Es una mesa de corte interactiva de **una sola pantalla** construida en **HTML, CSS y JavaScript puro** (con gráficos SVG, sin librerías ni frameworks externos):

- **Siluetas reales de patrones en SVG:** dibuja formas reconocibles de patronaje (delantero con escote profundo y sisas, espalda con escote más alto, mangas con copa ondulada, vestido recto con cintura y vuelo, y bolsillos).
- **Dos prendas de ejemplo:** *Polera / Camiseta* y *Vestido recto*, con ancho de rollo configurable (`110`, `140`, `150 cm` o personalizado) y margen entre piezas.
- **Acomodo manual + optimización automática:**
  - Puedes arrastrar cada patrón con el mouse (o moverlo con las flechas del teclado) y girarlo 90° con la tecla `R` o el botón de giro.
  - Puedes pulsar **"Optimizar acomodo automáticamente"** para que el algoritmo (*First-Fit Decreasing Height* / por filas) organice las piezas buscando huecos en filas previas, respetando o no el hilo de la tela según el checkbox de rotación.
- **Medición en vivo y semáforo de desperdicio:**
  - Muestra la **línea de corte** sobre el rollo, el largo total necesario (cm y m), el % de aprovechamiento, el % de desperdicio (calculado con un factor de área real para descontar escotes, sisas y copas) y detecta en rojo si dos piezas se enciman.
  - Clasifica el desperdicio con un **semáforo** (Verde ≤ 25%, Amarillo ≤ 40%, Rojo > 40%).

## Cómo correrlo
No requiere instalación ni servidor obligatorio:

1. Clona o descarga este repositorio.
2. Haz doble clic en `index.html` para abrirlo directamente en Chrome, Edge o Firefox.

## Estructura del repositorio
- `index.html` — Estructura de la pantalla única (controles, semáforo, métricas y mesa SVG).
- `styles.css` — Estilos de la interfaz y colores del semáforo y estados de colisión.
- `app.js` — Siluetas SVG (`generarPathPatron`), arrastre manual, detección de colisiones, cálculo de desperdicio y algoritmo de optimización automática.
- `BITACORA.md` — Bitácora del proceso de desarrollo asistido por agentes de IA.
