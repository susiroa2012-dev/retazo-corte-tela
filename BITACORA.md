# Bitácora de Proceso — Retazo (Optimizador de Corte de Tela)

**Estudiante:** Jorge  
**Curso:** Taller Web 1 · Corte 3 · Fundación Universitaria LCI Bogotá · Fall 2026  
**Problemática:** Minimizar los recortes o desperdicios de tela cuando se cortan los patrones en el género.

---

## Entrada 1 — Exploración inicial de herramientas y alcance del ejercicio
- **Fecha:** 2 de diciembre de 2026
- **Herramienta usada:** Claude (chat web, plan gratuito) / revisión comparativa inicial
- **Tiempo aproximado:** 40 minutos

1. **Qué le pedí:**  
   > "Ayúdame a comparar herramientas de desarrollo asistido por agentes de IA sobre cómo se trabaja con ellas, cuánto cuestan, qué límites tienen y qué son los tokens, para redactar la Parte A del ejercicio final."
2. **Qué me devolvió:**  
   Generó tablas comparativas entre distintas parejas de herramientas (Claude vs. Gemini y Cursor vs. Vercel v0) junto con la explicación de tokens. Fueron aproximadamente 2 páginas de borrador en Word.
3. **Qué no entendí:**  
   Al principio no me quedaba clara la diferencia práctica entre los límites por "ventana de contexto" y los límites por "cuota cada 5 horas o semanal", ni por qué alargar el mismo chat empeora la calidad de las respuestas aunque todavía tenga cuota disponible.
4. **Qué rechacé y por qué:**  
   Rechacé dejar dos tablas comparativas distintas en el mismo documento y descarté elegir una herramienta que no fuera a usar realmente durante la construcción. Decidí dejar una sola comparación coherente con el flujo real (Antigravity CLI vs. Claude).
5. **Qué cambié a mano:**  
   Reescribí con mis propias palabras la sección de exploración de inTrama (Parte B) y anoté manualmente los 7 puntos de bloqueo que encontré al probar el vestido recto y la camiseta en la plataforma.

---

## Entrada 2 — Primera versión funcional: optimizador automático con piezas rectangulares
- **Fecha:** 8 de diciembre de 2026
- **Herramienta usada:** Google Antigravity CLI (`agy`)
- **Tiempo aproximado:** 35 minutos

1. **Qué le pedí:**  
   > "problematica es: minimizar los recortes o desperdicios de tela cuando se cortan lospatrones en el genero" / "la idea sirve pero ve tú en el documento con qué tengo que hacerla. en entrega final y sí tengo cuenta en github... sigamos con la parte A, compara con lo que sugieres antigravity y claude"
2. **Qué me devolvió:**  
   Creó el borrador actualizado de la Parte A y Parte B en `Documento_Entrega_Final.md` y una primera versión de la aplicación web en HTML, CSS y JavaScript puro (`index.html`, `styles.css`, `app.js`, unas 380 líneas de JS) con piezas rectangulares, formulario para agregar piezas y comparación entre acomodo básico y optimizado.
3. **Qué no entendí:**  
   En `acomodarOptimizado`, no entendí a primera vista cómo el doble ciclo `for` recorre primero cada pieza y luego las `filas` ya creadas para meter piezas pequeñas en huecos anteriores sin superponerlas, ni cómo funciona exactamente `preparadas.sort((a, b) => ...)` con dos criterios de desempate.
4. **Qué rechacé y por qué:**  
   Al probar esta primera versión, rechacé que el usuario solo pudiera ver el resultado automático sin poder acomodar las piezas manualmente sobre la tela, y que las piezas se vieran como simples rectángulos que no parecían moldes reales de ropa.
5. **Qué cambié a mano:**  
   Probé la aplicación localmente en el navegador cambiando el ancho del rollo y comparando los ejemplos de vestido y camiseta para evaluar qué le faltaba frente a cómo se corta en un taller real.

---

## Entrada 3 — Prueba y auditoría de un prototipo interactivo alternativo en Claude (`Retazo`)
- **Fecha:** 8 de diciembre de 2026
- **Herramienta usada:** Claude (chat web) + auditoría con Google Antigravity CLI
- **Tiempo aproximado:** 30 minutos

1. **Qué le pedí:**  
   > (En Claude) Pedí una página de una sola pantalla llamada "Retazo" donde el usuario pudiera arrastrar manualmente las piezas de una polera sobre un rollo de tela, girarlas con la tecla R y ver un semáforo de desperdicio. Luego le pedí a Antigravity: "antes de continuar revisa el html que puse en la carpeta final y luego continuamos donde quedamos ahora".
2. **Qué me devolvió:**  
   Claude entregó un único archivo HTML compacto de 109 líneas (`Retazo_ medidor de desperdicio de tela.html`) con todo el CSS y JavaScript comprimido en una sola etiqueta `<script>`. Al auditarlo con Antigravity, se detectaron 3 problemas concretos, incluido un fallo funcional al arrastrar piezas.
3. **Qué no entendí:**  
   En el archivo generado por Claude no entendí la línea `p.matrixTransform(svg.getScreenCTM().inverse())` para convertir coordenadas del mouse al SVG, ni pude seguir con claridad las variables de una sola letra (`E`, `AR`, `HR`, `P`, `S`, `ox`, `oy`). No habría podido explicar ni modificar ese código en la sustentación.
4. **Qué rechacé y por qué:**  
   Rechacé entregar el archivo de Claude tal cual por tres razones: (1) tenía un bug real al arrastrar piezas porque `svg.appendChild(g)` alteraba el orden del DOM y `querySelectorAll('.pz')[i]` terminaba moviendo otra pieza; (2) incluía metadatos sin limpiar (`<meta name="claude:search">`); y (3) el código minificado era imposible de defender en vivo. Sin embargo, sí rescaté sus mejores ideas de interfaz (el nombre *Retazo*, el arrastre manual, la barra de aprovechamiento y el semáforo de pérdida).
5. **Qué cambié a mano:**  
   Guardé el archivo de prueba fuera de la carpeta del repositorio final para conservarlo solo como referencia de qué descartar y definí los requisitos exactos que sí debían integrarse en la versión definitiva.

---

## Entrada 4 — Integración de arrastre manual, semáforo, barra de aprovechamiento y optimizador limpio
- **Fecha:** 8 de diciembre de 2026
- **Herramienta usada:** Google Antigravity CLI (`agy`)
- **Tiempo aproximado:** 35 minutos

1. **Qué le pedí:**  
   > "opcion b y ya probe, me parece que deberían aparecer cortes de tela más reales, es decir si es una manga debería tener esa parte como ondulada, un delatenro debe tener escote y sisa aunque fuera uno genérico y en otra etapa afinar el diseño"
2. **Qué me devolvió:**  
   Reconstruyó la aplicación en `index.html`, `styles.css` y `app.js` (~560 líneas comentadas) combinando el arrastre manual en SVG con botón de "Optimizar acomodo automáticamente", incorporando el semáforo de desperdicio (verde/amarillo/rojo), la barra de aprovechamiento, la línea roja de corte sobre el rollo y la corrección del bug mediante `data-id` fijo por pieza.
3. **Qué no entendí:**  
   No me quedó del todo claro cómo funcionan los eventos `pointerdown` / `setPointerCapture` frente a los eventos tradicionales de mouse, ni exactamente cómo la transformación `translate(hOrigPx, 0) rotate(90)` logra rotar la silueta dentro de su misma caja sin desplazarla fuera de lugar.
4. **Qué rechacé y por qué:**  
   Rechacé mantener el cálculo complejo con matrices SVG (`getScreenCTM().inverse()`) del prototipo anterior y preferí que el agente lo reemplazara por una regla de tres directa usando `svg.getBoundingClientRect()` (`obtenerCoordenadasCm`), mucho más clara de leer y explicar.
5. **Qué cambié a mano:**  
   Ajusté manualmente en `app.js` (líneas 10–11) los umbrales del semáforo (`UMBRAL_VERDE = 25` y `UMBRAL_AMARILLO = 40`) para reflejar un criterio más realista de patronaje (donde las curvas generan desperdicio inevitable) y probé distintos colores en `styles.css` para que la línea de corte roja resaltara bien sobre la trama de desperdicio.

---

## Entrada 5 — Siluetas reales de patrones en SVG (escote, sisas y copa de manga)
- **Fecha:** 8 de diciembre de 2026
- **Herramienta usada:** Google Antigravity CLI (`agy`)
- **Tiempo aproximado:** 25 minutos

1. **Qué le pedí:**  
   > (Parte de la misma iteración de refinamiento visual) Pedí reemplazar los rectángulos simples por siluetas reconocibles de patronaje: delantero con escote y sisas, espalda con escote más alto, manga con copa superior ondulada y un segundo ejemplo de vestido recto.
2. **Qué me devolvió:**  
   Agregó la función `generarPathPatron(tipo, w, h)` en `app.js` (~65 líneas) usando comandos SVG `<path>` (`M`, `L`, `Q` y `C`) para dibujar las siluetas de delantero, espalda, manga, vestido y bolsillo, junto con un `factorArea` por pieza para aproximar el área real descontando las curvas.
3. **Qué no entendí:**  
   Las coordenadas de control de las curvas Bézier cúbicas (`C`) en la copa de la manga (`C 0.15*w 0.44*h, 0.24*w 0, 0.50*w 0`) todavía no las sé calcular de memoria sin ver un dibujo de los puntos de control; entiendo qué hacen visualmente, pero no deduciría esos porcentajes desde cero sin probar.
4. **Qué rechacé y por qué:**  
   Decidí no meter todavía edición libre de curvas ni importación de archivos DXF/SVG de patronaje profesional, porque el alcance del ejercicio es una sola pantalla y prioricé que la funcionalidad corra limpia y se entienda completa.
5. **Qué cambié a mano:**  
   Ajusté a mano en `app.js` los colores de las piezas en el catálogo `PRENDAS` (para diferenciar fácilmente delantero, espalda y mangas) y probé modificar la profundidad del escote delantero (`0.22 * h` en `generarPathPatron`) para verificar que se distinguiera claramente del escote trasero.

---

## Entrada 6 — Prueba manual de acomodo: hallazgo sobre colisiones en partes curvas
- **Fecha:** 8 de diciembre de 2026
- **Herramienta usada:** Prueba directa en navegador + registro en Google Antigravity CLI
- **Tiempo aproximado:** 20 minutos

1. **Qué le pedí:**  
   > "Otra cosa mas para la bitacora, al poner los patrones aparece que se sobreponen porque parece que aun los mide como cuadrados y no considera esos traslapes que pueden tener los patrones en las partes curvas"
2. **Qué me devolvió:**  
   Confirmó la causa exacta en el código: la función `seEnciman(piezaA, piezaB)` en `app.js` (líneas 156–165) evalúa intersección entre las cajas rectangulares envolventes (*bounding boxes*) de cada pieza y no entre sus contornos curvos reales del `<path>` SVG.
3. **Qué no entendí:**  
   Todavía no sé cómo implementar desde cero en JavaScript puro una detección matemática exacta de colisiones entre dos curvas Bézier arbitrarias (como encajar la copa curva de una manga dentro de la curva de una sisa o de la cintura de un vestido) sin usar una librería geométrica externa.
4. **Qué rechacé y por qué:**  
   Rechacé ocultar el problema o fingir que el encaje curvo ya funciona: prefiero dejar documentada honestamente esta limitación técnica (colisión por caja envolvente vs. geometría curva real) como parte de las decisiones de alcance de esta primera versión y explicarla abiertamente en el video y la sustentación.
5. **Qué cambié a mano:**  
   Verifiqué el comportamiento arrastrando manualmente las mangas junto al escote y las sisas del delantero para confirmar en qué zonas exactas se dispara el borde rojo de colisión aunque las siluetas visibles aún no se toquen.
