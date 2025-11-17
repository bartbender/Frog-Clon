// manager.js - Esqueleto para el clon de Frog
/**
 * manager.js
 * -----------------
 * Código principal del juego "Frog Clon".
 * Contiene la inicialización del canvas, bucle de juego, manejo de entradas
 * (teclado, ratón y táctil), lógica de entidades (rana, coches), dibujo vectorial
 * y audio generado con WebAudio sin archivos externos.
 *
 * Documentación en español (España) orientada a estudiantes. Cada función
 * incluye explicaciones de su propósito, parámetros y comportamiento.
 *
 * Ejercicios sugeridos para estudiantes (al final de este bloque):
 * 1) Cambia la velocidad del segundo carril: modifica `baseSpeeds[1]` en
 *    `resetPositions()` y observa cómo cambia la dificultad.
 * 2) Añade un contador de puntuación: cuando la rana cruza, incrementa
 *    una variable `score` y muéstrala en pantalla.
 * 3) Cambia la forma de la rana: sustituye la elipse por un rectángulo
 *    y adapta la colisión para que sea más justa.
 * 4) Crea un nuevo tipo de vehículo (camión) más ancho y más lento.
 * 5) Añade vidas (3 intentos) en lugar de terminar al primer choque.
 */
(function(){
  // Elementos DOM principales
  // - `canvas`: lienzo donde se dibuja todo con la API 2D.
  // - `ctx`: contexto 2D del canvas, usado para todas las operaciones gráficas.
  // - `messageEl`: contenedor UI para mensajes al jugador (colisiones, instrucciones).
  // - `restartBtn`, `muteBtn`: controles de la interfaz.
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const messageEl = document.getElementById('message');
  const restartBtn = document.getElementById('restartBtn');
  const muteBtn = document.getElementById('muteBtn');

  // Tamaño en CSS (px) del área de juego y control del bucle
  // `width`/`height` reflejan el tamaño real mostrado; el canvas se escala internamente
  // para manejar DPI alto usando devicePixelRatio.
  let width = 800, height = 600;
  // `last` y `dt` se usan para calcular delta time entre frames
  let last = 0;
  let dt = 0;
  // Estado del bucle principal: cuando `running` es true el juego actualiza y dibuja
  let running = false;

  // Configuración del mundo (parámetros constantes que definen el layout)
  // - `headerHeight`: altura reservada para la cabecera (coincide con CSS)
  // - `lanes`: número de carriles con tráfico
  // - `lanePadding`: espacio de separación alrededor del área de carriles
  // - `laneHeight`: calculado en tiempo de ejecución según tamaño del canvas
  const headerHeight = 80; // debe coincidir con CSS
  const lanes = 3;
  const lanePadding = 20;
  let laneHeight;

  // Entidades del juego
  // - `frog`: objeto simple que representa la rana. Propiedades AABB (x,y,w,h) y velocidad.
  // - `cars`: array que contendrá objetos coche con propiedades (x,y,w,h,dir,speed)
  const frog = {
    x:0, y:0, w:30, h:30, speed:240
  };

  const cars = [];

  /**
   * resize()
   * Ajusta el tamaño del canvas para que ocupe el tamaño CSS real mostrado
   * y compensa la densidad de píxeles (devicePixelRatio) para obtener gráficos nítidos.
   * También recalcula `laneHeight` y reinicia posiciones dependientes del tamaño.
    *
    * Parámetros: ninguno.
    * Retorno: ninguno.
   */
  function resize(){
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    width = Math.max(300, Math.round(rect.width));
    height = Math.max(200, Math.round(rect.height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);

    // Dejo un espacio extra (lanes + 1) para que haya zona en la parte superior
    // y la inferior (zona de llegada y salida).
    laneHeight = (height - lanePadding*2) / (lanes + 1); // +1 para espacio superior
    resetPositions();
  }

  /**
   * resetPositions()
   * Calcula tamaños y coloca la rana en la posición inicial.
   * Genera coches aleatorios por carril con tamaños y velocidades variadas.
   * Este método es útil al iniciar el nivel o al reiniciar.
    *
    * Parámetros: ninguno.
    * Retorno: ninguno.
   */
  function resetPositions(){
    frog.w = Math.min(48, Math.floor(width * 0.06));
    frog.h = frog.w;
    frog.x = Math.round(width/2 - frog.w/2);
    frog.y = height - frog.h - 8;

    // Limpiamos la lista y generamos nuevos coches en posiciones semi-aleatorias
    cars.length = 0;
    // `baseSpeeds` permite variar la velocidad por carril (diseño de dificultad)
    const baseSpeeds = [160, 220, 180];
    for(let i=0;i<lanes;i++){
      // generar algunos coches por carril
      const y = lanePadding + (i+1) * laneHeight - 12;
      const dir = i % 2 === 0 ? 1 : -1;
      const count = 3 + i;
      for(let j=0;j<count;j++){
        const w = 60 + Math.round(Math.random()*80);
        const x = Math.round(Math.random() * width * 1.5) * (dir===1? -1:1);
        cars.push({x,y,w,h:28,dir,speed: baseSpeeds[i] + Math.round(Math.random()*80) });
      }
    }
  }

  /**
   * start()
   * Inicia el bucle principal del juego estableciendo `running = true` y
   * solicitando el primer frame con `requestAnimationFrame`.
    *
    * Parámetros: ninguno.
    * Retorno: ninguno.
   */
  function start(){
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
    message('Pulsa las flechas para mover la rana.');
  }

  /**
   * stop()
   * Detiene el bucle principal (por ejemplo, cuando hay colisión o victoria).
    *
    * Parámetros: ninguno.
    * Retorno: ninguno.
   */
  function stop(){ running = false; }

  /**
   * message(text)
   * Actualiza el elemento UI de mensajes. Centraliza la salida para poder
   * cambiar el UI sin tocar la lógica del juego.
    *
    * Parámetros:
    * - text {string}: Texto que se mostrará en el elemento `#message`. Si se
    *   pasa un valor falso se limpia el mensaje.
    * Retorno: ninguno.
   */
  function message(text){ messageEl.textContent = text || ''; }

  /**
   * loop(timestamp)
   * Bucle invocado por `requestAnimationFrame`. Calcula `dt` (delta time) y
   * delega en `update` y `render`. Se limita `dt` para evitar saltos grandes
   * si la pestaña estuvo en background.
    *
    * Parámetros:
    * - timestamp {DOMHighResTimeStamp}: tiempo en milisegundos entregado por
    *   `requestAnimationFrame` (se usa para calcular `dt`).
    * Retorno: ninguno.
   */
  function loop(ts){
    dt = Math.min(0.05, (ts - last) / 1000);
    update(dt);
    render();
    last = ts;
    if(running) requestAnimationFrame(loop);
  }

  // --- Entrada teclado ---
  // `keys` mantiene el estado de teclas relevantes entre frames. La lógica de
  // movimiento consume estas marcas y las resetea para crear movimientos por paso.
  const keys = {};
  window.addEventListener('keydown', (e)=>{
    // asegure audio en el mismo gesto de teclado
    try{ resumeAudioIfNeeded(); }catch(e){}
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      keys[e.key] = true;
    }
  });
  window.addEventListener('keyup', (e)=>{ keys[e.key] = false; });

  // --- Audio (WebAudio, sin archivos) ---
  // Se usa WebAudio para generar efectos dinámicos (square wave, ruido, etc.).
  // Ventaja: no requiere archivos y es didáctico para aprender síntesis básica.
  let audioCtx = null;
  // `muted` permite desactivar globalmente los efectos sin parar el contexto.
  let muted = false;
  /**
   * ensureAudio()
   * Crea y devuelve un `AudioContext` guardado en `audioCtx`. Si el navegador
   * no soporta WebAudio, devuelve `null` y la aplicación continúa sin audio.
   */
  function ensureAudio(){
    if(audioCtx) return audioCtx;
    try{
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }catch(e){
      console.warn('WebAudio no disponible', e);
      audioCtx = null;
    }
    return audioCtx;
  }

  /**
   * resumeAudioIfNeeded()
   * Algunos navegadores bloquean la reproducción de audio hasta que haya una
   * interacción del usuario. Esta función intenta reanudar el contexto si está
   * suspendido. Se llama desde handlers de entrada (keydown/pointerdown).
   */
  function resumeAudioIfNeeded(){
    const ctx = ensureAudio();
    if(!ctx) return;
    if(ctx.state === 'suspended') ctx.resume();
  }

  /**
   * ensureAudioReady()
   * Devuelve una promesa que resuelve con el `AudioContext` listo para usar,
   * esperando (`resume()`) si es necesario. Aporta una forma segura de usar
   * audio en handlers asíncronos.
   */
  function ensureAudioReady(){
    const ctx = ensureAudio();
    if(!ctx) return Promise.resolve(null);
    if(ctx.state === 'suspended') return ctx.resume().then(()=>ctx).catch(()=>null);
    return Promise.resolve(ctx);
  }

  /**
   * playJump()
   * Efecto de salto estilo 8-bit: osc sinusoide/cuadrada con decay rápido.
   * Se usa para dar feedback audible inmediato cuando la rana salta.
   */
  function playJump(){
    if(muted) return;
    ensureAudioReady().then(ctx=>{
      if(!ctx) return;
      const now = ctx.currentTime;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.12, now + 0.001);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      g.connect(ctx.destination);
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.06);
      osc.connect(g);
      osc.start(now);
      osc.stop(now + 0.18);
    }).catch(()=>{});
  }

  /**
   * playCollision()
   * Genera un breve burst de ruido filtrado para simular una colisión.
   * Se construye en tiempo real con un AudioBuffer rellenado con ruido aleatorio.
   */
  function playCollision(){
    if(muted) return;
    ensureAudioReady().then(ctx=>{
      if(!ctx) return;
      const now = ctx.currentTime;
      const bufferSize = 2 * ctx.sampleRate;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for(let i=0;i<bufferSize;i++){ data[i] = (Math.random()*2-1) * (1 - i/bufferSize); }
      const src = ctx.createBufferSource(); src.buffer = buffer;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1000;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.2, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      src.connect(bp); bp.connect(g); g.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.45);
    }).catch(()=>{});
  }

  /**
   * playVictory()
   * Pequeña fanfarria realizada con osciladores en secuencia.
   * Duración aproximada: 2s. Diseñada para no ser molesta, solo un feedback
   * positivo al llegar a la meta.
   */
  function playVictory(){
    if(muted) return;
    ensureAudioReady().then(ctx=>{
      if(!ctx) return;
      const now = ctx.currentTime + 0.02;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
      g.connect(ctx.destination);
      const notes = [880, 1047, 1318, 1760]; // A5, C6, E6, A6-ish
      let t = now;
      for(let i=0;i<notes.length;i++){
        const osc = ctx.createOscillator(); osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i], t);
        osc.connect(g);
        osc.start(t);
        osc.stop(t + 0.28);
        t += 0.28;
      }
      // little descending flourish
      const osc2 = ctx.createOscillator(); osc2.type = 'sine'; osc2.frequency.setValueAtTime(659, t);
      osc2.connect(g); osc2.start(t); osc2.stop(t + 0.6);
    }).catch(()=>{});
  }

  /**
   * playBlip()
   * Sonido corto que indica el reinicio de la partida.
   */
  function playBlip(){
    if(muted) return;
    ensureAudioReady().then(ctx=>{
      if(!ctx) return;
      const now = ctx.currentTime;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.15, now + 0.001);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      g.connect(ctx.destination);
      const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.setValueAtTime(1200, now);
      osc.connect(g);
      osc.start(now); osc.stop(now + 0.12);
    }).catch(()=>{});
  }

  // resume audio on first gesture
  canvas.addEventListener('pointerdown', ()=> resumeAudioIfNeeded(), {passive:true});
  window.addEventListener('keydown', ()=> resumeAudioIfNeeded(), {passive:true});


  /**
   * update(dt)
   * Actualiza el estado del juego con el paso de tiempo `dt` (segundos).
   * - Aplica movimientos discretos de la rana a partir del estado `keys`.
   * - Actualiza la posición de cada coche y aplica wrap-around cuando salen
   *   de la pantalla para reciclarlos.
   * - Comprueba colisiones AABB entre la rana y los coches.
   * - Detecta victoria cuando la rana alcanza la zona superior.
   *
   * Diseño: usamos movimientos en pasos en lugar de física continua para que
   * sea más sencillo de controlar y más claro para estudiantes.
  *
  * Parámetros:
  * - dt {number}: Delta time en segundos transcurrido desde el último frame.
  *   Se usa para normalizar movimientos dependientes del tiempo y conseguir
  *   un comportamiento consistente en distintos equipos.
  * Retorno: ninguno.
  */
  function update(dt){
    // mover frog por saltos discretos
    const moveX = frog.w + 6;
    const moveY = laneHeight || 80;
    if(keys['ArrowLeft']){ frog.x = Math.max(4, frog.x - moveX); keys['ArrowLeft']=false; try{ playJump(); }catch(e){} }
    if(keys['ArrowRight']){ frog.x = Math.min(width - frog.w - 4, frog.x + moveX); keys['ArrowRight']=false; try{ playJump(); }catch(e){} }
    if(keys['ArrowUp']){ frog.y = Math.max(4, frog.y - moveY); keys['ArrowUp']=false; try{ playJump(); }catch(e){} }
    if(keys['ArrowDown']){ frog.y = Math.min(height - frog.h - 4, frog.y + moveY); keys['ArrowDown']=false; try{ playJump(); }catch(e){} }

    // actualizar coches
    for(const car of cars){
      car.x += car.speed * car.dir * dt;
      // wrap: cuando un coche abandona la pantalla lo movemos al otro lado
      if(car.dir > 0 && car.x - car.w > width) car.x = -Math.random()*200 - car.w;
      if(car.dir < 0 && car.x + car.w < -200) car.x = width + Math.random()*200 + car.w;
    }

    // colisiones simples AABB
    for(const car of cars){
      const cx = car.x, cy = car.y;
      if(rectsOverlap(frog.x,frog.y,frog.w,frog.h, cx,cy,car.w,car.h)){
        message('¡Colisionaste! Pulsa Reiniciar.');
        try{ playCollision(); }catch(e){}
        stop();
      }
    }

    // victoria al llegar arriba
    if(frog.y < lanePadding + 8){
      message('¡Has cruzado! Pulsa Reiniciar para jugar otra vez.');
      try{ playVictory(); }catch(e){}
      stop();
    }
  }

  /**
   * rectsOverlap(x1,y1,w1,h1, x2,y2,w2,h2)
   * Detección AABB (Axis-Aligned Bounding Box).
   * Retorna `true` si los rectángulos se solapan.
   *
   * Parámetros:
   * - x1,y1 {number}: coordenadas (x,y) del primer rectángulo (esquina superior izquierda).
   * - w1,h1 {number}: ancho y alto del primer rectángulo.
   * - x2,y2 {number}: coordenadas (x,y) del segundo rectángulo.
   * - w2,h2 {number}: ancho y alto del segundo rectángulo.
   * Retorno: {boolean} true si hay solapamiento, false en caso contrario.
   */
  function rectsOverlap(x1,y1,w1,h1,x2,y2,w2,h2){
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
  }

  /**
   * render()
   * Dibuja el frame completo: fondo, carretera, líneas, coches y rana.
   * Separar dibujo y lógica facilita el aprendizaje y futuras mejoras.
  *
  * Parámetros: ninguno.
  * Retorno: ninguno.
  */
  function render(){
    // fondo
    ctx.clearRect(0,0,width,height);
    drawBackground();

    // dibujar carriles como carretera
    const roadY = lanePadding + laneHeight;
    const roadTop = lanePadding;
    const roadBottom = height - lanePadding - frog.h - 8;
    ctx.fillStyle = '#444';
    const laneAreaTop = lanePadding;
    const laneAreaHeight = laneHeight * lanes + 12;
    ctx.fillRect(0, laneAreaTop, width, laneAreaHeight);

    // líneas de carril
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 3;
    ctx.setLineDash([20,12]);
    for(let i=1;i<=lanes;i++){
      const y = lanePadding + i*laneHeight;
      ctx.beginPath();
      ctx.moveTo(0,y);
      ctx.lineTo(width,y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // coches
    for(const car of cars) drawCar(car);

    // rana
    drawFrog(frog);
  }

  /**
   * drawBackground()
   * Dibuja elementos de fondo simples (césped, acera) para dar contexto.
   * Notar que el canvas también puede tener estilos CSS; aquí añadimos
   * elementos vectoriales para practicar dibujo con el contexto.
  *
  * Parámetros: ninguno.
  * Retorno: ninguno.
  */
  function drawBackground(){
    ctx.fillStyle = '#82c91e';
    ctx.fillRect(0, height - 40, width, 40);
  }

  /**
   * drawCar(car)
   * Dibuja un coche usando `roundRect` para la carrocería y círculos para las ruedas.
   * Los coches usan las coordenadas almacenadas en `car` (x,y) como origen.
  *
  * Parámetros:
  * - car {Object}: objeto con las propiedades del coche:
  *   - x {number}: posición X del coche (origen del dibujo).
  *   - y {number}: posición Y del coche.
  *   - w {number}: ancho del coche.
  *   - h {number}: alto del coche.
  *   - dir {number}: dirección (1 = derecha, -1 = izquierda).
  *   - speed {number}: velocidad en píxeles/segundo.
  * Retorno: ninguno.
  */
  function drawCar(car){
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.fillStyle = '#ff5656';
    // carrocería
    roundRect(ctx,0,0,car.w,car.h,6,true,false);
    // ruedas
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(12, car.h + 6, 8,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(car.w-12, car.h + 6, 8,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }

  /**
   * drawFrog(f)
   * Dibuja la rana con una elipse para el cuerpo y círculos para los ojos.
   * Usamos `ctx.save()`/`restore()` para no afectar transformaciones globales.
  *
  * Parámetros:
  * - f {Object}: objeto rana con propiedades:
  *   - x {number}: posición X de la rana (esquina superior izquierda).
  *   - y {number}: posición Y de la rana.
  *   - w {number}: ancho de la rana.
  *   - h {number}: alto de la rana.
  * Retorno: ninguno.
  */
  function drawFrog(f){
    ctx.save();
    ctx.translate(f.x + f.w/2, f.y + f.h/2);
    // cuerpo
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(0,0,f.w*0.5,f.h*0.45,0,0,Math.PI*2);
    ctx.fill();
    // ojos
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-f.w*0.22, -f.h*0.25, f.w*0.15,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(f.w*0.22, -f.h*0.25, f.w*0.15,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(-f.w*0.22, -f.h*0.25, f.w*0.06,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(f.w*0.22, -f.h*0.25, f.w*0.06,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }

  /**
   * roundRect(ctx,x,y,w,h,r,fill,stroke)
   * Dibuja un rectángulo con esquinas redondeadas en el contexto `ctx`.
   * Parámetros `fill` y `stroke` controlan si se rellena y/o traza el borde.
  *
  * Parámetros:
  * - ctx {CanvasRenderingContext2D}: contexto de dibujo del canvas.
  * - x,y {number}: coordenadas de la esquina superior izquierda del rectángulo.
  * - w,h {number}: ancho y alto del rectángulo.
  * - r {number}: radio de las esquinas.
  * - fill {boolean}: si true se rellena el rectángulo.
  * - stroke {boolean}: si true se dibuja el borde del rectángulo.
  * Retorno: ninguno.
  */
  function roundRect(ctx,x,y,w,h,r,fill,stroke){
    if(typeof r === 'undefined') r=5;
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);
    ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();
    if(fill) ctx.fill();
    if(stroke) ctx.stroke();
  }

  // eventos UI
  muteBtn.addEventListener('click', ()=>{
    muted = !muted;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.textContent = muted ? '🔈' : '🔊';
  });

  restartBtn.addEventListener('click', ()=>{ message(''); try{ playBlip(); }catch(e){} start(); resetPositions(); canvas.focus(); });

  // iniciar y ajustar resize
  window.addEventListener('resize', ()=>{ resize(); render(); });
  // focus canvas for keyboard on click
  canvas.addEventListener('click', ()=> canvas.focus());

  // --- Mouse & Touch Controls ---
  // Click / Tap: mueve la rana en pasos hacia la posición del click (se calcula el vector y se decide el eje principal)
  /**
   * canvasToLocal(event)
   * Convierte coordenadas del evento (puede ser táctil o mouse) a coordenadas
   * locales del canvas. No escala por DPR aquí porque las posiciones se usan
   * para decidir movimientos discretos (izq/der/arr/abajo).
  *
  * Parámetros:
  * - e {Event}: evento PointerEvent o TouchEvent del que extraer las coordenadas.
  * Retorno: {Object} objeto con `{x:number, y:number}` en coordenadas del canvas.
  */
  function canvasToLocal(e){
    const rect = canvas.getBoundingClientRect();
    let clientX = e.clientX, clientY = e.clientY;
    if(e.touches && e.touches[0]){ clientX = e.touches[0].clientX; clientY = e.touches[0].clientY; }
    const x = (clientX - rect.left);
    const y = (clientY - rect.top);
    return {x,y};
  }

  canvas.addEventListener('pointerdown', (e)=>{
    // guardar para detección de swipe
    canvas._pointerDown = {x: e.clientX, y: e.clientY, t: performance.now()};
  });

  canvas.addEventListener('pointerup', (e)=>{
    const down = canvas._pointerDown;
    canvas._pointerDown = null;
    if(!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    const dt = performance.now() - down.t;
    const dist = Math.hypot(dx,dy);

    // si es un swipe (rápido y suficiente distancia)
    if(dist > 30 && dt < 500){
      // swipe dirección
      const absX = Math.abs(dx), absY = Math.abs(dy);
      if(absX > absY){
        if(dx > 0) doMove('ArrowRight'); else doMove('ArrowLeft');
      } else {
        if(dy > 0) doMove('ArrowDown'); else doMove('ArrowUp');
      }
      return;
    }

    // si no fue swipe, tratar como tap/click -> moverse hacia la posición
    const pos = canvasToLocal(e);
    // decidir movimiento por pasos: priorizar eje con mayor diferencia
    const cx = frog.x + frog.w/2;
    const cy = frog.y + frog.h/2;
    const ddx = pos.x - cx;
    const ddy = pos.y - cy;
    if(Math.abs(ddx) > Math.abs(ddy)){
      if(ddx > 0) doMove('ArrowRight'); else doMove('ArrowLeft');
    } else {
      if(ddy > 0) doMove('ArrowDown'); else doMove('ArrowUp');
    }
  });

  // touch fallback for older devices
  canvas.addEventListener('touchstart', (e)=>{ canvas._pointerDown = {x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now()}; }, {passive:true});
  canvas.addEventListener('touchend', (e)=>{ canvas.dispatchEvent(new PointerEvent('pointerup', {clientX: e.changedTouches[0].clientX, clientY: e.changedTouches[0].clientY})); }, {passive:true});

  /**
   * doMove(key)
   * Función auxiliar que normaliza movimientos desde distintos orígenes
   * (click, swipe, botones) marcando la tecla virtual correspondiente en
   * `keys` y reproduciendo el sonido de salto. Esto permite centralizar
   * la lógica de movimiento en `update`.
  *
  * Parámetros:
  * - key {string}: nombre de la tecla virtual a activar ('ArrowLeft','ArrowRight','ArrowUp','ArrowDown').
  * Retorno: ninguno.
  */
  function doMove(key){
    // simula una pulsación de tecla para reutilizar la lógica existente
    keys[key] = true;
    // sonido de salto
    try{ playJump(); }catch(e){}
  }

  // init
  resize();
  resetPositions();
  start();

})();
