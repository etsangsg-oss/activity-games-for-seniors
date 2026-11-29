"use strict";

const Games = (() => {
  const {t} = Copy;
  const ids = ["butterfly", "fruit", "bubble", "tracing", "night"];
  const backgrounds = {butterfly:"#c9dfbb", fruit:"#d3d59e", bubble:"#a1d3c7", tracing:"#f7d5bf", night:"#233a55"};
  const sizeFactors = {standard:1, large:1.24, xl:1.48};
  const speeds = {slowest:.48, slower:.72, normal:1, faster:1.22};
  const settingsByGame = {
    butterfly:{sizes:[100,83,69], counts:[3,4,5], pace:[34,49,66], reward:"#f6ba75"},
    bubble:{sizes:[106,89,72], counts:[4,5,6], pace:[28,38,51], reward:"#fdf4c4"},
    night:{sizes:[94,78,66], counts:[4,5,6], pace:[19,28,42], reward:"#ffe192"},
    fruit:{sizes:[67,59,52], counts:[2,3,4], pace:[60,82,106], reward:"#ffe29a"}
  };
  const fruitSets = [["apple","orange","banana","berry","pear"],["apple","orange","pear","banana","mango"],["berry","mango","orange","banana","pear"]];
  const traceSets = [["heart","leaf","star","fish"],["fish","flower","house","star"],["butterfly","bird","flower","house"]];
  const tracePoints = [12,16,20];
  const traceTolerance = [42,37,33];
  const clamp = (n,min,max) => Math.min(max, Math.max(min,n));
  const random = (min,max) => min+Math.random()*(max-min);
  const pick = (items) => items[Math.floor(Math.random()*items.length)];
  const motionReduced = (prefs) => prefs.motion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const asset = (id, type, variant=0) => "assets/"+id+"-"+type+(type==="scene"&&(id==="fruit"||id==="night")?"-"+variant:"")+".svg";

  function mount(id, board, prefs, level, events) {
    const stop = new AbortController();
    const listen = (el, name, callback) => el.addEventListener(name, callback, {signal:stop.signal});
    const reduce = motionReduced(prefs);
    const scene = board.querySelector(".scene");
    const layer = board.querySelector(".target-layer");
    const effects = board.querySelector(".effects");
    const backdrop = board.querySelector(".scenery");
    const secondary = events.frame.querySelector(".game-detail");
    let width = 0, height = 0, playing = true, raf = 0, last = 0;
    let game;
    function measure() {
      const nextWidth = board.clientWidth, nextHeight = board.clientHeight;
      if (!nextWidth || !nextHeight || (width === nextWidth && height === nextHeight)) return;
      const previous = {width,height};
      width = nextWidth;
      height = nextHeight;
      game.resize?.(previous);
    }
    function setScene(variant=0) {
      if (!scene) return;
      scene.hidden = false;
      scene.src = asset(id,"scene",variant);
    }
    if (scene) {
      listen(scene,"error",()=>{ scene.hidden = true; });
      setScene();
    }
    function flash(x,y,color,special = false) {
      if (reduce) return;
      const count = special ? 12 : 7;
      const fragment = document.createDocumentFragment();
      for (let i = 0; i <= count; i++) {
        const node = document.createElement("span");
        if (i === count) {
          node.className = "halo";
          node.style.setProperty("--origin-x",(x-24)+"px");
          node.style.setProperty("--origin-y",(y-24)+"px");
        } else {
          node.className = "spark"+(special?" special":"");
          node.style.setProperty("--origin-x",x+"px");
          node.style.setProperty("--origin-y",y+"px");
          const angle = i / count * Math.PI * 2;
          const distance = random(24,65);
          node.style.setProperty("--dx",Math.cos(angle)*distance+"px");
          node.style.setProperty("--dy",Math.sin(angle)*distance+"px");
        }
        node.style.setProperty("--spark",color);
        listen(node,"animationend",()=>node.remove());
        fragment.append(node);
      }
      effects.append(fragment);
    }
    function detail(text) { secondary.textContent = text; }
    function dimensions(event) {
      const rect = board.getBoundingClientRect();
      return [event.clientX-rect.left-board.clientLeft,event.clientY-rect.top-board.clientTop];
    }
    function motionGame() {
      const cfg = settingsByGame[id];
      const objects = new Set();
      const falling = id === "fruit";
      let gathered = 0, variant = 0, fruitCount = 0, serial = 0, spawnDelay = .12;
      let basketCenter = .5, basketWidth = 0, basketItems = [], drag = null, pointerStart = 0, centerStart = 0;
      let basket, basketFill, nextGarden;
      if (id === "butterfly" && !reduce) backdrop.innerHTML = '<i class="petal drift-one"></i><i class="petal drift-two"></i><i class="petal drift-three"></i>';
      const keys = id === "butterfly" ? Object.keys(Art.butterfly).slice(0,-1) : Object.keys(Art.colors).slice(0,5);

      if (falling) {
        basket = document.createElement("div");
        basket.className = "basket";
        basket.innerHTML = Art.basket+'<div class="basket-fill"></div>';
        basketFill = basket.querySelector(".basket-fill");
        backdrop.append(basket);
        const sensitivity = {soft:.63,direct:1,responsive:1.35}[prefs.sensitivity];
        listen(board,"pointerdown",event=>{
          if (!playing || event.button !== 0 || event.target.closest("button") || drag !== null) return;
          drag = event.pointerId;
          board.setPointerCapture(event.pointerId);
          pointerStart = dimensions(event)[0]/width;
          moveBasket(pointerStart);
          centerStart = basketCenter;
        });
        listen(board,"pointermove",event=>{
          if (!playing || event.pointerId !== drag) return;
          moveBasket(centerStart+(dimensions(event)[0]/width-pointerStart)*sensitivity);
        });
        for (const name of ["pointerup","pointercancel","lostpointercapture"]) {
          listen(board,name,event=>{ if (event.pointerId === drag) drag = null; });
        }
        const moveStep = .15*sensitivity;
        for (const [key,step] of [["left",-moveStep],["right",moveStep]]) {
          listen(events.frame.querySelector('[data-move="'+key+'"]'),"click",()=>{ if (playing) moveBasket(basketCenter+step); });
        }
        listen(events.frame,"keydown",event=>{
          if (!playing || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          moveBasket(basketCenter+(event.key==="ArrowLeft"?-moveStep:moveStep));
        });
        detail(t("basketProgress")+" 0 / 5");
      }
      if (id === "night") {
        nextGarden = events.frame.querySelector("#next-garden");
        listen(nextGarden,"click",()=>{
          if (!playing) return;
          variant = (variant+1)%3;
          gathered = 0;
          objects.forEach(remove);
          setScene(variant);
          makeLights();
          spawnDelay = 0;
          nextGarden.hidden = true;
          events.note(t("well"));
        });
        makeLights();
      }
      function makeLights() {
        const places = [[.20,.75],[.71,.72],[.35,.76],[.58,.78],[.31,.24],[.64,.25],[.51,.44]];
        backdrop.replaceChildren();
        for (const [index,[x,y]] of places.entries()) {
          const light = document.createElement("div");
          light.className = "night-light"+(index===2||index===3?" bloom":"");
          light.style.left = x*100+"%";
          light.style.top = y*100+"%";
          light.innerHTML = Art.wrap(index<2?Art.lantern:index<4?Art.bloom:Art.star);
          backdrop.append(light);
        }
        board.classList.remove("luminous");
        detail(t("night"+variant)+" · 0 / 7");
      }
      function moveBasket(center) {
        if (!basket || !width) return;
        const edge = basketWidth/2/width;
        basketCenter = clamp(center,edge,1-edge);
        basket.style.setProperty("--basket",basketWidth+"px");
        basket.style.setProperty("--basket-x",(width*basketCenter-basketWidth/2)+"px");
      }
      function remove(object) {
        object.node.remove();
        objects.delete(object);
      }
      function collect(object, keyboard=false) {
        if (!playing || !objects.has(object)) return;
        const x = object.x+object.size/2, y = object.y+object.size/2;
        const bonus = object.special;
        let message = bonus ? t(id==="butterfly"?"rare":"special") : t("well");
        let collectionId = object.key;
        if (falling) {
          basketItems.push(object.key);
          basketFill.innerHTML = basketItems.map(Art.produce).join("");
          fruitCount++;
          detail(t("basketProgress")+" "+fruitCount+" / 5");
          message = t("catch");
          if (fruitCount === 5) {
            message = t("basketFull");
            basket.classList.remove("rejoice");
            void basket.offsetWidth;
            basket.classList.add("rejoice");
            variant = (variant+1)%3;
            setScene(variant);
          }
        }
        if (id === "night") {
          collectionId = null;
          if (gathered < 7) {
            backdrop.children[gathered].classList.add("on");
            gathered++;
            detail(t("night"+variant)+" · "+gathered+" / 7");
            if (gathered === 7) {
              board.classList.add("luminous");
              nextGarden.hidden = false;
              collectionId = "night"+variant;
              message = t("gardenReady");
            }
          }
        }
        remove(object);
        flash(x,y,bonus?"#fff0ad":cfg.reward,bonus||(falling&&fruitCount===5));
        events.reward(bonus&&id==="bubble"?2:1,collectionId,message,bonus||(falling&&fruitCount===5)||(id==="night"&&!!collectionId));
        if (keyboard) {
          if (!objects.size) spawn(true);
          layer.querySelector("button")?.focus();
        }
      }
      function spawn(initial = false) {
        serial++;
        const min = cfg.sizes[level];
        const size = Math.min(Math.max(52,min*sizeFactors[prefs.size]*random(.89,1.13)),width*.43);
        const rare = id==="butterfly"&&(serial%10===0||Math.random()<.075);
        const special = id==="bubble"&&(serial%7===0||Math.random()<.095);
        const key = falling ? fruitSets[variant][(serial-1)%fruitSets[variant].length] : id==="night" ? "firefly" : rare ? "moon" : special ? pick(["star","flower"]) : keys[(serial-1)%keys.length];
        const node = document.createElement(falling?"div":"button");
        node.className = "target "+id;
        if (!falling) {
          node.type = "button";
          node.setAttribute("aria-label",t(key));
        }
        node.innerHTML = falling?Art.produce(key):id==="butterfly"?Art.wing(key):id==="bubble"?Art.bubble(key):Art.light();
        const dir = serial%2===0 ? 1 : -1;
        let x = random(7,width-size-7);
        let y = random(7,Math.max(8,height-size-10));
        if (falling) {
          x = level===0 ? clamp(width*basketCenter-size/2+random(-width*.34,width*.34),5,width-size-5) : x;
          y = initial ? -size*(1+objects.size*1.5) : -size*.9;
        } else if (id==="bubble"&&!initial&&!reduce) {
          y = height-size*.85;
        }
        // Keep nearby targets from covering each other when the screen is small.
        if (!falling) {
          for (let attempt=0; attempt<12 && [...objects].some(item=>Math.hypot(x-item.x,y-item.y)<size*.85); attempt++) {
            x=random(7,width-size-7);
            y=random(7,Math.max(8,height-size-10));
          }
        }
        const object = {node,x,y,size,dir,key,special:rare||special,age:0, phase:random(0,7), vx:cfg.pace[level]*random(.86,1.18), life:random(14,23)};
        node.style.setProperty("--size",size+"px");
        if (!falling) {
          node.onclick = event => collect(object,event.detail===0);
        }
        objects.add(object);
        place(object);
        layer.append(node);
      }
      function place({node,x,y}) {
        node.style.setProperty("--x",x.toFixed(1)+"px");
        node.style.setProperty("--y",y.toFixed(1)+"px");
      }
      function resize(previous) {
        const ratio = [.37,.28,.22][level];
        basketWidth = Math.min(width*.6,Math.max(92,Math.min(350,width*ratio*sizeFactors[prefs.size])));
        moveBasket(basketCenter);
        for (const object of objects) {
          object.x = clamp(previous.width?object.x*width/previous.width:object.x,0,width-object.size);
          object.y = previous.height?object.y*height/previous.height:object.y;
          place(object);
        }
        if (!previous.width) {
          const initialCount = falling ? 1 : cfg.counts[level];
          for (let i=0;i<initialCount;i++) spawn(true);
        }
      }
      function update(dt) {
        const pace = speeds[prefs.speed]*(reduce && falling ? .76 : 1);
        spawnDelay -= dt;
        if (objects.size < cfg.counts[level] && spawnDelay <= 0) {
          spawn(false);
          spawnDelay = falling ? [1.7,1.25,.92][level]/pace : .48;
        }
        for (const object of objects) {
          object.age += dt;
          const {size,dir,age,phase,vx} = object;
          if (falling) {
            const previousBottom = object.y+size*.68;
            object.y += vx*dt*pace;
            if (level>0&&!reduce) object.x += Math.sin(age*1.5+phase)*dt*(level===2?25:11)*pace;
            const rim = height-43;
            const bottom = object.y+size*.68;
            const centered = Math.abs(object.x+size/2-width*basketCenter) <= basketWidth*.45+size*.14;
            if (bottom>=rim && previousBottom<rim+20 && centered) {
              if (fruitCount===5) {
                basketItems = [];
                fruitCount = 0;
              }
              collect(object);
              continue;
            }
            if (object.y>height) {remove(object);continue;}
          } else if (reduce) {
            if (age>object.life) {remove(object);continue;}
          } else if (id==="bubble") {
            object.y -= vx*dt*pace;
            object.x = clamp(object.x+Math.sin(age*1.3+phase)*dt*(level+1)*9,2,width-size-2);
            if (object.y<-size) {remove(object);continue;}
          } else {
            object.x += object.dir*vx*dt*pace;
            if (object.x<2 || object.x>width-size-2) {
              object.x = clamp(object.x,2,width-size-2);
              object.dir = -object.dir;
            }
            object.y = clamp(object.y+Math.sin(age*(dir*.45+1.4)+phase)*dt*(level+1)*10*pace,3,height-size-3);
            if (age>object.life) {remove(object);continue;}
          }
          if (!reduce || falling) place(object);
        }
      }
      return {
        resize, update,
        pause(){ drag=null; },
        localize(){
          for (const object of objects) if (!falling) object.node.setAttribute("aria-label",t(object.key));
          if (falling) detail(t("basketProgress")+" "+fruitCount+" / 5");
          if (id==="night") detail(t("night"+variant)+" · "+gathered+" / 7");
        }
      };
    }
    function traceGame() {
      const svg = board.querySelector(".trace-svg");
      const next = events.frame.querySelector("#next-shape");
      const step = events.frame.querySelector("#trace-step");
      const save = events.frame.querySelector("#save-art");
      const ids = traceSets[level];
      let index = 0, checkpoint = 0, complete = false, activePointer = null, lastPoint = null, points;
      let guide, line, dot, ring, mark;
      function reset() {
        checkpoint = 0;
        complete = false;
        activePointer = null;
        lastPoint = null;
        const shape = Art.shapes[ids[index]];
        svg.innerHTML =
          '<path class="trace-guide" d="'+shape.d+'" fill="#fff9e9" fill-opacity=".85" stroke-width="13" stroke-linejoin="round" opacity=".8"/>'+
          '<path class="trace-line" d="'+shape.d+'" fill="none" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>'+
          '<path class="shape-detail" d="'+shape.marks+'" fill="none" stroke="#735059" stroke-width="5" stroke-linecap="round" opacity=".75" visibility="hidden"/>'+
          '<circle class="trace-tick" r="9"/><circle class="trace-ring" r="18"/><circle class="trace-point" r="11"/>';
        [guide,line,mark] = svg.children;
        [dot,ring] = [svg.querySelector(".trace-point"),svg.querySelector(".trace-ring")];
        const length = guide.getTotalLength();
        points = Array.from({length:tracePoints[level]+1},(_,n)=>guide.getPointAtLength(n*length/tracePoints[level]));
        line.style.strokeDasharray = "0 "+(length+1);
        save.hidden = true;
        save.dataset.art = ids[index];
        next.hidden = true;
        step.hidden = false;
        updateIndicators();
      }
      function position(el,point) {
        el.setAttribute("cx",point.x);
        el.setAttribute("cy",point.y);
      }
      function updateIndicators() {
        position(dot,points[Math.max(0,checkpoint-1)]);
        position(ring,points[checkpoint]);
        position(svg.querySelector(".trace-tick"),points[checkpoint]);
        const total = points.length;
        detail(t(ids[index])+" · "+Math.round(checkpoint/total*100)+"%");
      }
      function advance() {
        if (!playing || complete) return;
        checkpoint++;
        const total = points.length;
        const length = guide.getTotalLength();
        line.style.strokeDasharray = Math.max(0,checkpoint-1)/(total-1)*length+" "+(length+1);
        if (checkpoint<total) {updateIndicators();return;}
        complete = true;
        dot.setAttribute("visibility","hidden");
        ring.setAttribute("visibility","hidden");
        svg.querySelector(".trace-tick").setAttribute("visibility","hidden");
        guide.setAttribute("fill",Art.shapes[ids[index]].color);
        guide.setAttribute("fill-opacity","1");
        guide.setAttribute("class","completed trace-guide");
        mark.setAttribute("visibility","visible");
        line.style.strokeDasharray = "none";
        save.hidden = next.hidden = false;
        const stepFocused = document.activeElement === step;
        step.hidden = true;
        if (stepFocused) next.focus();
        detail(t(ids[index])+" · 100%");
        flash(width*.5,height*.48,"#ffdf90",true);
        events.reward(1,ids[index],t("beautiful"),true);
      }
      function svgPoint(e) {
        const point = svg.createSVGPoint();
        point.x=e.clientX;
        point.y=e.clientY;
        const matrix = svg.getScreenCTM();
        return matrix ? point.matrixTransform(matrix.inverse()) : point;
      }
      function traceTo(point) {
        if (complete) return;
        const from = lastPoint || point;
        const length = Math.hypot(point.x-from.x,point.y-from.y);
        const samples = clamp(Math.ceil(length/12),1,25);
        for (let i=0;i<=samples&&!complete;i++) {
          const ratio = i/samples;
          const x = from.x+(point.x-from.x)*ratio, y = from.y+(point.y-from.y)*ratio;
          const next = points[checkpoint];
          if (Math.hypot(next.x-x,next.y-y) <= traceTolerance[level]*sizeFactors[prefs.size]) advance();
        }
        lastPoint = point;
      }
      listen(svg,"pointerdown",e=>{
        if (!playing || complete || e.button!==0 || activePointer!==null) return;
        activePointer = e.pointerId;
        lastPoint = null;
        svg.setPointerCapture(e.pointerId);
        const point = svgPoint(e);
        if (Math.hypot(points[checkpoint].x-point.x,points[checkpoint].y-point.y) <= traceTolerance[level]*sizeFactors[prefs.size]) advance();
        lastPoint = point;
      });
      listen(svg,"pointermove",e=>{ if (playing&&e.pointerId===activePointer) traceTo(svgPoint(e)); });
      for (const event of ["pointerup","pointercancel","lostpointercapture"]) {
        listen(svg,event,e=>{ if (activePointer===e.pointerId) {activePointer=null;lastPoint=null;} });
      }
      listen(step,"click",advance);
      listen(next,"click",()=>{
        if (!playing) return;
        index=(index+1)%ids.length;
        reset();
        step.focus();
      });
      reset();
      return {
        pause(){ activePointer=null;lastPoint=null; },
        localize(){ detail(t(ids[index])+" · "+(complete?100:Math.round(checkpoint/points.length*100))+"%"); }
      };
    }
    game = id === "tracing" ? traceGame() : motionGame();
    measure();
    const observer = typeof ResizeObserver==="function" ? new ResizeObserver(measure) : null;
    observer?.observe(board);
    listen(window,"resize",measure);
    function tick(now) {
      if (!playing) return;
      const elapsed = last ? (now-last)/1000 : 0;
      last = now;
      events.frameTime(elapsed);
      if (!playing) return;
      game.update?.(Math.min(.25,elapsed));
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return {
      localize(){ game.localize(); },
      pause(){
        playing = false;
        game.pause?.();
        cancelAnimationFrame(raf);
      },
      resume(){
        if (playing) return;
        playing = true;
        last = 0;
        raf = requestAnimationFrame(tick);
      },
      destroy(){
        playing = false;
        cancelAnimationFrame(raf);
        observer?.disconnect();
        stop.abort();
        layer.replaceChildren();
      }
    };
  }
  return {ids, backgrounds, asset, mount};
})();
