# Roadmap — Frog Clon (instrucciones para GitHub Copilot)

Este documento contiene la lista de tareas, objetivos y pasos detallados para desarrollar el clon del juego "Frog" usando canvas vectorial. Está pensado para que un asistente (por ejemplo GitHub Copilot) pueda continuar el trabajo en futuras sesiones.

## Resumen del proyecto
- Proyecto: Frog Clon
# Roadmap — Frog Clon (instrucciones para GitHub Copilot)

Este documento contiene la lista de tareas, objetivos y pasos detallados para desarrollar el clon del juego "Frog" usando canvas vectorial. Está pensado para que un asistente (por ejemplo GitHub Copilot) pueda continuar el trabajo en futuras sesiones.

## Resumen del proyecto

- Proyecto: Frog Clon
- Stack: HTML5, CSS, JavaScript (Canvas API)
- Archivos principales:
  - `index.html` — shell de la página, referencia a `styles.css` y `manager.js`.
  - `styles.css` — estilos y layout (cabecera 80px, canvas occupy rest).
  - `manager.js` — lógica del juego: inicialización del canvas, bucle, entidades, input, render.

## Objetivos principales

- Implementar una página con un título infantil colorido en la cabecera (80px de alto) y un `canvas` que ocupe el resto del alto y 100% del ancho.
- Desarrollar la lógica de juego donde la rana cruza una carretera con 3 carriles horizontales y esquiva coches.
- Usar gráficos vectoriales (Canvas API) para todas las entidades.

## Lista de tareas (instrucciones detalladas para Copilot)

1. Crear/confirmar estructura de ficheros (ya realizada)

   - Archivos: `index.html`, `styles.css`, `manager.js`.
   - Verificar que `index.html` referencia `styles.css` y `manager.js` y que incluye:
     - `<header>` con un `<h1>` centrado y colores infantiles.
     - `<canvas id="gameCanvas">` dentro de un contenedor que ocupa el espacio restante.

2. Diseñar layout HTML (cabecera y canvas)

   - Cabecera fija de `80px` de alto.
   - Título con tipografía infantil (sugerencia: Google Fonts `Fredoka One` o `Baloo 2`).
   - El `canvas` debe tener `width:100%` y `height: calc(100% - 80px)` en su contenedor.
   - Incluir controles UI mínimos: texto de mensaje y botón `Reiniciar`.

3. Añadir estilos CSS

   - Variables CSS para colores y alturas.
   - Gradiente colorido para la cabecera y tipografía grande y alegre.
   - Estilos responsivos: ajustar tamaño del título en pantallas pequeñas.
   - Asegurar que el `canvas` tenga un `background` agradable (gradiente).

4. Estructurar `manager.js` (esqueleto completo ya incluido)

   - Inicialización del canvas con soporte DPI (devicePixelRatio): calcular `canvas.width/height` en pixeles y escalar el contexto.
   - Función `resize()` que ajuste el canvas cuando cambie el tamaño de ventana.
   - Bucle principal con `requestAnimationFrame`, cálculo de `dt` y límite superior para evitar saltos grandes.
   - Entidades: `frog` (jugador) y `cars` (array) con propiedades AABB básicas.
   - Generador inicial de coches por carril con velocidades y direcciones alternadas.

5. Implementar lógica básica del juego

   - Movimiento de la rana:
     - Movimiento por pasos: izquierda/derecha por la anchura de la rana + margen, arriba/abajo por la altura del carril.
     - Alternativa: añadir movimiento suave con interpolación (opcional).
   - Coches:
     - Mover con velocidades por carril, con wrap-around al salir de la pantalla.
     - Variar tamaños y velocidades por carril para diversidad.
   - Colisiones:
     - Detección AABB y manejo de muerte — parar el juego y mostrar mensaje.
   - Estados del juego: `inactivo`, `jugando`, `colisionado`, `victoria`.

6. Dibujo vectorial

   - Funciones de dibujo para `frog` y `car` usando Canvas 2D (shapes, arcs, rects, fill/stroke).
   - Dibujar carretera y líneas de carril (con `setLineDash` para líneas discontinuas).

7. Interfaz y controles

   - Texto de mensaje en esquina superior izquierda.
   - Botón `Reiniciar` que reinicie posiciones y ponga el juego en `jugando`.
   - Soporte de teclado (flechas) y enfoque del `canvas` al hacer clic.

8. Pruebas y ajustes (manual)

   - Abrir `index.html` en varios navegadores y tamaños.
   - Ajustar velocidades, tamaños y espaciamiento para una jugabilidad equilibrada.

9. Mejoras opcionales (siguientes iteraciones)

   - Sistema de vidas y HUD con puntuación.
   - Vidas y puntos en `localStorage` para persistencia.
   - Añadir sonido (saltos, colisión, victoria) con WebAudio o `<audio>`.
   - Soporte táctil: detectar swipes y toques para móviles.
   - Animaciones para coches (ruedas girando) y rana (squash & stretch).
   - Niveles y aumento de dificultad por tiempo.

1. Añadir controles por mouse y touch (implementado)

   - Objetivo: permitir mover la rana usando click/tap y gestos táctiles (swipe) además del teclado.
   - Reglas de interacción:
     - Click / Tap: la pulsación se interpreta como intención de moverse en la dirección principal hacia la posición tocada. Si la diferencia en X es mayor que en Y, mover izquierda/derecha en un paso; en caso contrario, mover arriba/abajo en un paso.
     - Swipe: detección de swipe rápido y con distancia mínima (ej. >30px y <500ms). Interpretar la dirección del swipe y ejecutar un movimiento por paso en esa dirección.
     - Mantener la misma lógica de movimiento por pasos que el teclado para consistencia.
   - Consideraciones de implementación:
     - Usar `pointerdown`/`pointerup` para cubrir mouse y touch donde sea posible.
     - Proveer fallback para `touchstart`/`touchend` en navegadores antiguos.
     - Calcular coordenadas relativas al `canvas` mediante `getBoundingClientRect()`.
     - Evitar `preventDefault` agresivo que bloquee scroll en páginas que puedan necesitarlo; usar `{passive:true}` cuando sea seguro.
   - Pruebas recomendadas:
     - Desktop: click con ratón en distintos puntos alrededor de la rana.
     - Móvil/emulador: tap para mover y swipe en las cuatro direcciones.
     - Verificar que los eventos no interfieran con el foco del canvas y que las teclas siguen funcionando.

1. Añadir control `Mute` y focus en Reiniciar (implementado)

    - Objetivo: permitir al usuario silenciar/activar sonidos y asegurar que el `canvas` reciba foco al reiniciar para entrada con teclado.
    - Implementación:
       - Botón `#muteBtn` en la UI que alterna la variable `muted`, actualiza `aria-pressed` y cambia el icono.
       - Las funciones de reproducción comprueban `muted` antes de ejecutar audio.
       - Al pulsar `Reiniciar` se llama `canvas.focus()` para aceptar teclado inmediatamente.
    - Pruebas:
       - Pulsar `Mute` y verificar que no suenan efectos.
       - Pulsar `Reiniciar` y comenzar a usar las flechas sin necesidad de hacer click en el canvas.

## Instrucciones para Copilot (formato sugerido para prompts)

1. "Abre `manager.js` y añade X" — ejemplos:

   - "Añade sonido de colisión usando WebAudio, carga on demand y reproduce en muerte".
   - "Añade soporte táctil: detecta swipe arriba/abajo/izq/der y mueve la rana en pasos".

2. "Refactoriza la detección de colisiones a una función separada y añade pruebas unitarias".

3. "Implementa HUD: muestra vidas (3) y puntuación; decrementa vidas en colisión y respawnea".

## Notas de implementación

- Mantener cambios concentrados y pequeñas PRs.
- No introducir dependencias externas innecesarias.
- Mantener la API de `manager.js` simple (auto-inicialización al cargar) o exportar una inicialización si se requiere en tests.

---
Guardado el roadmap en `roadmap.md` para continuar trabajo futuro.

        - Móvil/emulador: tap para mover y swipe en las cuatro direcciones.
        - Verificar que los eventos no interfieran con el foco del canvas y que las teclas siguen funcionando.

   ## Instrucciones para Copilot (formato sugerido para prompts)

   1. "Abre `manager.js` y añade X" — ejemplos:

      - "Añade sonido de colisión usando WebAudio, carga on demand y reproduce en muerte".
      - "Añade soporte táctil: detecta swipe arriba/abajo/izq/der y mueve la rana en pasos".

   1. "Refactoriza la detección de colisiones a una función separada y añade pruebas unitarias".

   1. "Implementa HUD: muestra vidas (3) y puntuación; decrementa vidas en colisión y respawnea".

   ## Notas de implementación

   - Mantener cambios concentrados y pequeñas PRs.
   - No introducir dependencias externas innecesarias.
   - Mantener la API de `manager.js` simple (auto-inicialización al cargar) o exportar una inicialización si se requiere en tests.

   ---
   Guardado el roadmap en `roadmap.md` para continuar trabajo futuro.
