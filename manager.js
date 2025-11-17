// manager.js - Esqueleto para el clon de Frog
(function(){
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const messageEl = document.getElementById('message');
  const restartBtn = document.getElementById('restartBtn');
  const muteBtn = document.getElementById('muteBtn');

  let width = 800, height = 600;
  let last = 0;
  let dt = 0;
  let running = false;

  // Configuración del mundo
  const headerHeight = 80; // debe coincidir con CSS
  const lanes = 3;
  const lanePadding = 20;
  let laneHeight;

  // Entidades
  const frog = {
    x:0, y:0, w:30, h:30, speed:240
  };

  const cars = [];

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

    laneHeight = (height - lanePadding*2) / (lanes + 1); // +1 to leave top/bottom space
    resetPositions();
  }

  function resetPositions(){
    frog.w = Math.min(48, Math.floor(width * 0.06));
    frog.h = frog.w;
    frog.x = Math.round(width/2 - frog.w/2);
    frog.y = height - frog.h - 8;

    cars.length = 0;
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

  function start(){
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
    message('Pulsa las flechas para mover la rana.');
  }

  function stop(){ running = false; }

  function message(text){ messageEl.textContent = text || ''; }

  function loop(ts){
    dt = Math.min(0.05, (ts - last) / 1000);
    update(dt);
    render();
    last = ts;
    if(running) requestAnimationFrame(loop);
  }

  // Entrada teclado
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

  // --- Audio (WebAudio, no archivos) ---
  let audioCtx = null;
  let muted = false;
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

  function resumeAudioIfNeeded(){
    const ctx = ensureAudio();
    if(!ctx) return;
    if(ctx.state === 'suspended') ctx.resume();
  }

  function ensureAudioReady(){
    const ctx = ensureAudio();
    if(!ctx) return Promise.resolve(null);
    if(ctx.state === 'suspended') return ctx.resume().then(()=>ctx).catch(()=>null);
    return Promise.resolve(ctx);
  }

  // small 8-bit like jump sound (square wave + fast decay)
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

  // collision: short noise burst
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

  // victory fanfare: short sequence ~2s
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

  // tiny blip for restart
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
      // wrap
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

  function rectsOverlap(x1,y1,w1,h1,x2,y2,w2,h2){
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
  }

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

  function drawBackground(){
    // cielo y pradera simple (ya con gradient en CSS del canvas, pero añadimos algunos elementos)
    // dibujar acera inferior
    ctx.fillStyle = '#82c91e';
    ctx.fillRect(0, height - 40, width, 40);
  }

  function drawCar(car){
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.fillStyle = '#ff5656';
    // carroceria
    roundRect(ctx,0,0,car.w,car.h,6,true,false);
    // ruedas
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(12, car.h + 6, 8,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(car.w-12, car.h + 6, 8,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }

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
