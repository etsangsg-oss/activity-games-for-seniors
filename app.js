"use strict";

(() => {
  const {t} = Copy;
  const {icon} = Art;
  const {ids, backgrounds, asset} = Games;
  const key = "kaki-playground-v1";
  const root = document.documentElement;
  const main = document.querySelector("#main");
  const nav = document.querySelector("#nav");
  const language = document.querySelector("#language");
  const footer = document.querySelector("#footer");
  const defaults = {
    lang:"en", speed:"normal", size:"standard", sensitivity:"direct", hand:"right", text:"standard",
    contrast:false, motion:false, volume:40, mute:false, music:true, effects:true, spoken:false, level:"easy"
  };
  const options = {
    speed:["slowest","slower","normal","faster"], size:["standard","large","xl"],
    sensitivity:["soft","direct","responsive"], hand:["right","left"], text:["standard","large","xl"],
    level:["easy","medium","hard"], lang:["en","zh"]
  };
  const emptyProgress = () => ({
    total:0, completed:{}, totals:{}, best:{}, collected:Object.fromEntries(ids.map(id=>[id,[]]))
  });
  let persistAvailable = true;
  function load() {
    const clean = {prefs:{...defaults}, progress:emptyProgress()};
    try {
      const text = localStorage.getItem(key);
      if (!text) return clean;
      const data = JSON.parse(text);
      for (const [name,initial] of Object.entries(defaults)) {
        const value = data?.prefs?.[name];
        if (options[name] ? options[name].includes(value) : name==="volume" ? Number.isFinite(value)&&value>=0&&value<=100 : typeof value===typeof initial) clean.prefs[name] = value;
      }
      const valid = (n) => Number.isSafeInteger(n)&&n>=0;
      const history = data?.progress;
      if (!history) return clean;
      for (const id of ids) {
        for (const field of ["completed","totals"]) {
          if (valid(history[field]?.[id])) clean.progress[field][id]=history[field][id];
        }
        if (Array.isArray(history.collected?.[id])) {
          clean.progress.collected[id]=[...new Set(history.collected[id].filter(x=>collectionIcons[id].has(x)))];
        }
        for (const level of options.level) for (const limit of [30,60,120]) {
          const scoreKey = [id,level,limit].join("-");
          if (valid(history.best?.[scoreKey])) clean.progress.best[scoreKey] = history.best[scoreKey];
        }
      }
      clean.progress.total = Object.values(clean.progress.completed).reduce((sum,x)=>sum+x,0);
    } catch (error) {
      if (error.name!=="SyntaxError") persistAvailable = false;
    }
    return clean;
  }
  const collectionIcons = {
    butterfly:new Map(Object.keys(Art.butterfly).map(id=>[id,()=>Art.wing(id)])),
    fruit:new Map(Object.keys(Art.fruit).map(id=>[id,()=>Art.produce(id)])),
    bubble:new Map(Object.keys(Art.colors).map(id=>[id,()=>Art.bubble(id)])),
    tracing:new Map(Object.keys(Art.shapes).map(id=>[id,()=>Art.shapeIcon(id)])),
    night:new Map([0,1,2].map(i=>["night"+i,()=>Art.wrap([Art.lantern,Art.bloom,Art.star][i])]))
  };
  const {prefs, progress} = load();
  function store() {
    try {
      localStorage.setItem(key, JSON.stringify({prefs, progress}));
      persistAvailable = true;
    } catch (_) {
      persistAvailable = false;
    }
  }
  function applyPrefs() {
    Copy.use(prefs.lang);
    root.lang = prefs.lang==="zh" ? "zh-Hans" : "en";
    root.dataset.motion = prefs.motion;
    root.dataset.text = prefs.text;
    root.dataset.contrast = prefs.contrast;
    document.title = t("title");
  }
  applyPrefs();

  const audio = (() => {
    let context, timer, index = 0;
    const melody = [261.63,329.63,392,440,392,329.63,293.66,349.23,440,493.88,392,293.66];
    function allow() {
      if (prefs.mute || !prefs.volume) return;
      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        context ??= new Context();
        if (context.state==="suspended") context.resume().catch(()=>{});
      } catch (_) { /* Playing remains available when the browser blocks audio. */ }
    }
    function note(pitch, peak=.06, offset=0, span=.4, kind="sine", endPitch=pitch) {
      if (prefs.mute || !prefs.volume || !context || context.state!=="running") return;
      const osc = context.createOscillator(), envelope = context.createGain();
      const start = context.currentTime+offset;
      osc.type = kind;
      osc.frequency.setValueAtTime(pitch,start);
      if (endPitch!==pitch) osc.frequency.exponentialRampToValueAtTime(endPitch,start+span);
      envelope.gain.setValueAtTime(.0001,start);
      envelope.gain.exponentialRampToValueAtTime(Math.max(.0002,peak*prefs.volume/100),start+.035);
      envelope.gain.exponentialRampToValueAtTime(.0001,start+span);
      osc.connect(envelope);
      envelope.connect(context.destination);
      osc.onended = () => { osc.disconnect();envelope.disconnect(); };
      osc.start(start);
      osc.stop(start+span+.02);
    }
    function reward(id,celebrate=false) {
      if (!prefs.effects) return;
      const pitch = {butterfly:523.25,fruit:440,bubble:587.33,tracing:392,night:466.16}[id] ?? 523.25;
      note(pitch,.14,0,.31,id==="bubble"?"triangle":"sine");
      note(pitch*(celebrate?1.5:1.25),.09,.09,.36);
      if (celebrate) note(pitch*2,.07,.19,.58);
    }
    function stopMusic() { clearInterval(timer); timer=null; }
    function startMusic(id) {
      stopMusic();
      if (!prefs.music||prefs.mute||!prefs.volume) return;
      const playNote = () => {
        note(melody[index++%melody.length],.051,0,1.5);
        if (id==="night"&&index%3===1) {
          note(1340,.021,.28,.22,"sine",1760);
          note(1810,.018,.58,.20,"sine",1410);
        }
      };
      playNote();
      timer=setInterval(playNote,1700);
    }
    function sample() { allow();setTimeout(()=>note(523.25,.15,0,.58,"triangle"),85); }
    return {allow,reward,startMusic,stopMusic,sample};
  })();
  const group = {id:"butterfly", duration:"60", level:"easy", team:true, nickname:"", turns:[]};
  let setup = null, active = null, lastResult = null, view = "home";

  const escape = (str) => String(str).replace(/[&<>"']/g, char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  const button = (id,label,glyph="",cls="") => '<button type="button" class="btn '+cls+'" id="'+id+'">'+(glyph?icon(glyph):"")+'<span>'+t(label)+'</span></button>';
  const link = (href,label,glyph="",cls="") => '<a class="btn '+cls+'" href="'+href+'">'+(glyph?icon(glyph):"")+'<span>'+t(label)+'</span></a>';
  const select = (name,label,values,selected,translate=t) =>
    '<label class="field"><span>'+t(label)+'</span><select name="'+name+'">'+values.map(value=>'<option value="'+value+'"'+(value===selected?" selected":"")+'>'+translate(value)+'</option>').join("")+'</select></label>';
  const check = (name,label,value) => '<label class="check"><input type="checkbox" name="'+name+'"'+(value?" checked":"")+'><span>'+t(label)+'</span></label>';
  const durationLabel = (x) => x==="0"?t("untimed"):t("seconds",{n:x});
  const formatTime = (n) => Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
  const gameTitle = (id) => t(id);
  const back = () => link("#home","back","home","light small");
  const setHTML = (html) => {
    main.innerHTML = html;
    main.querySelectorAll("img").forEach(image=>image.addEventListener("error",()=>{image.hidden=true;}));
  };
  function chrome() {
    const current = ["album","group","settings"].includes(view)?view:view==="game"&&active?.config.mode==="group"||view==="result"&&lastResult?.config.mode==="group"?"group":"home";
    nav.setAttribute("aria-label",t("nav"));
    nav.innerHTML = '<div class="nav-links">'+[["home","home"],["album","album"],["group","group"],["settings","settings"]].map(([id,symbol])=>
      '<a href="#'+id+'"'+(id===current?' aria-current="page"':"")+'>'+icon(symbol)+t(id)+'</a>').join("")+'</div>';
    document.querySelector("#skip").textContent=t("skip");
    document.querySelector(".brand-name").textContent=t("title");
    document.querySelector(".brand-line").textContent=t("brandLine");
    language.innerHTML='<button type="button" class="language-btn" id="change-language" aria-label="'+t("changeLanguage")+'">'+icon("language")+(prefs.lang==="en"?'<span lang="zh-Hans">中文</span>':'<span lang="en">English</span>')+'</button>';
    language.querySelector("button").onclick=()=>{
      prefs.lang=prefs.lang==="en"?"zh":"en";
      store();
      applyPrefs();
      if (active) {
        setPaused(true,true);
        chrome();
        main.querySelector("#live-instructions").textContent=t(active.config.id+"How");
        document.querySelector("#pause-title").textContent=t("paused");
        document.querySelector("#pause-text").textContent=t("break");
        document.querySelector("#resume span").textContent=t("resume");
        const board = main.querySelector(".game-board");
        board.setAttribute("aria-label",t(active.config.id));
        main.querySelector("#game-note").textContent="";
        main.querySelector("#game-storage").textContent=persistAvailable?"":t("storageIssue");
        main.querySelector("#frame + p").textContent=t("comfortable");
        active.engine.localize();
        updateGameText();
        document.querySelector("#change-language").focus();
      } else {
        redraw(false);
        document.querySelector("#change-language").focus();
      }
    };
    footer.innerHTML='<span>'+t("footer")+'</span><a href="guides/staff.html">'+t("staffGuide")+'</a>';
  }
  function head(title,description="") {
    return '<div class="page-head">'+back()+'<h1 class="page-title">'+t(title)+'</h1>'+(description?'<p class="intro">'+t(description)+'</p>':"")+'</div>';
  }
  function home() {
    setHTML('<section class="hero"><div class="hero-copy"><span class="hero-motif">'+icon("flower")+'</span><h1>'+t("heroOne")+' <span>'+t("heroTwo")+
      '</span></h1><p>'+t("hero")+'</p><div class="hero-actions">'+button("choose","choose","play")+link("#group","group","group","light")+
      '</div></div><img class="hero-art" src="assets/hero.svg" alt="" width="720" height="420" fetchpriority="high"></section>'+
      '<section id="game-list" aria-labelledby="list-title"><div class="section-head"><div><h2 id="list-title" tabindex="-1">'+t("yourPlayground")+'</h2><p>'+t("homeSub")+
      '</p></div><span class="mode-note">'+t("defaultMode")+'</span></div><div class="game-grid">'+ids.map(id=>
        '<article class="game-card" style="--art:'+backgrounds[id]+'"><div class="card-art"><img src="'+asset(id,"card")+'" width="720" height="420" alt="" '+(id==="night"?'loading="lazy"':"")+'></div>'+
        '<div class="card-copy"><h3>'+t(id)+'</h3><p>'+t(id+"Desc")+'</p><a aria-label="'+t("playGame",{game:t(id)})+'" class="btn small" href="#setup-'+id+'">'+icon("play")+t("play")+'</a></div></article>').join("")+
      '</div></section><section class="activity-strip"><div><h2>'+t("together")+'</h2><p>'+t("togetherText")+'</p></div>'+link("#group","group","group","light")+'</section>');
    main.querySelector("#choose").onclick=()=>{
      main.querySelector("#list-title").focus({preventScroll:true});
      main.querySelector("#game-list").scrollIntoView({behavior:prefs.motion||matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
    };
  }
  function gameSetup() {
    const {id,mode,level,duration} = setup;
    setHTML(head(id,id+"Desc")+'<div class="two-col"><div class="panel"><h2>'+t(mode==="relax"?"relaxMode":"challengeMode")+
      '</h2><p>'+t(mode==="relax"?"relaxDesc":"challengeDesc")+'</p><div class="fields">'+select("mode","mode",["relax","challenge"],mode)+
      select("level","difficulty",options.level,level)+(mode==="challenge"?select("duration","duration",["30","60","120"],duration,durationLabel):"")+
      '</div><div class="row">'+button("start","start","play")+(prefs.spoken?button("listen","listen","sound","light"):"")+
      '</div><p id="setup-note" class="notice" style="margin-top:12px" role="status"></p></div><div class="setup-art" style="--art:'+backgrounds[id]+'"><img src="'+asset(id,"card")+'" alt=""></div></div>'+
      '<p class="intro">'+t(id+"How")+'</p><p class="intro">'+t("comfortable")+'</p>');
    main.querySelectorAll("select").forEach(el=>el.onchange=()=>{
      setup[el.name]=el.value;
      if (el.name==="level") {prefs.level=el.value;store();}
      if (el.name==="mode") {gameSetup();main.querySelector('[name="mode"]').focus();}
    });
    main.querySelector("#start").onclick=()=>start({...setup,duration:mode==="relax"?0:Number(setup.duration)});
    const listen = main.querySelector("#listen");
    if (listen) listen.onclick=()=>speak(t(id+"How"),main.querySelector("#setup-note"));
  }
  function settingsView() {
    const play = '<h2>'+t("playSettings")+'</h2>'+select("speed","speed",options.speed,prefs.speed)+select("size","size",options.size,prefs.size)+
      select("sensitivity","sensitivity",options.sensitivity,prefs.sensitivity)+select("hand","hand",options.hand,prefs.hand);
    const display = '<h2>'+t("displaySettings")+'</h2>'+select("text","textSize",options.text,prefs.text)+check("contrast","contrast",prefs.contrast)+
      check("motion","motion",prefs.motion)+check("spoken","spoken",prefs.spoken)+check("mute","mute",prefs.mute)+check("effects","effects",prefs.effects)+
      check("music","music",prefs.music)+'<label class="field"><span>'+t("volume")+' <output id="volume-text">'+prefs.volume+'%</output></span>'+
      '<input type="range" name="volume" min="0" max="100" step="5" value="'+prefs.volume+'"></label>';
    setHTML(head("settings","settingIntro")+'<div class="stack"><div class="panel settings-grid">'+play+'</div><div class="panel settings-grid">'+display+
      '</div><div class="row">'+button("sound-test","soundTest","sound","light")+'<span id="sound-note" role="status"></span></div><p class="muted">'+t("motionHint")+'</p>'+
      '<p class="muted">'+t("recreation")+'</p><p class="notice storage-note" role="status">'+(persistAvailable?"":t("storageIssue"))+'</p></div>');
    main.oninput=event=>{
      const control=event.target, name=control.name;
      if (view!=="settings" || !Object.hasOwn(defaults,name)) return;
      prefs[name]=control.type==="checkbox"?control.checked:control.type==="range"?Number(control.value):control.value;
      applyPrefs();
      store();
      main.querySelector("#volume-text").value=prefs.volume+"%";
      main.querySelector(".storage-note").textContent=persistAvailable?"":t("storageIssue");
    };
    main.querySelector("#sound-test").onclick=()=>{
      const quiet=prefs.mute||!prefs.volume;
      main.querySelector("#sound-note").textContent=quiet?t("sampleMuted"):"";
      if (!quiet) audio.sample();
    };
  }
  function groupView() {
    setHTML(head("group","groupDesc")+'<div class="two-col"><section class="panel"><div class="fields">'+select("id","groupGame",ids,group.id)+
      select("level","difficulty",options.level,group.level)+select("duration","duration",["0","30","60","120"],group.duration,durationLabel)+
      '<label class="field"><span>'+t("nickname")+'</span><input name="nickname" maxlength="24" autocomplete="off" placeholder="'+t("nicknameHint")+'" value="'+escape(group.nickname)+'"></label>'+
      check("team","team",group.team)+'</div>'+button("group-start","groupStart","play")+'</section><section class="panel"><h2>'+t("groupSummary")+'</h2><div id="turns"></div></section></div>'+
      '<p class="intro">'+t("comfortable")+'</p>');
    function updateTurns() {
      const turns=main.querySelector("#turns");
      if (!group.turns.length) {turns.innerHTML='<p class="muted">'+t("emptyGroup")+'</p>';return;}
      turns.innerHTML=(group.team?'<p class="tag">'+t("teamTotal")+' · '+group.turns.reduce((sum,turn)=>sum+turn.score,0)+'</p>':"")+
        '<table class="score-table"><thead><tr><th scope="col">'+t("player")+'</th><th scope="col">'+t("game")+'</th><th scope="col">'+t("score")+
        '</th></tr></thead><tbody>'+group.turns.map((turn,index)=>'<tr><td>'+escape(turn.name||t("participant",{n:index+1}))+
        '</td><td>'+t(turn.id)+'</td><td>'+turn.score+'</td></tr>').join("")+'</tbody></table><div class="play-actions">'+button("clear","clearGroup","","light")+'</div>';
      turns.querySelector("#clear").onclick=()=>{
        if (!window.confirm(t("clearConfirm"))) return;
        group.turns=[];
        group.nickname="";
        main.querySelector('[name="nickname"]').value="";
        updateTurns();
        main.querySelector("#group-start").focus();
      };
    }
    main.oninput=event=>{
      if (view!=="group") return;
      const {name,value,checked}=event.target;
      if (name==="team") {group.team=checked;updateTurns();}
      else if (["id","duration","level","nickname"].includes(name)) group[name]=value;
    };
    updateTurns();
    main.querySelector("#group-start").onclick=()=>start({id:group.id,mode:"group",level:group.level,duration:Number(group.duration),nickname:group.nickname.trim()});
  }
  function achievements() {
    return [
      ["butterfly",progress.collected.butterfly.length>=4,Art.wing("gold")],
      ["fruit",(progress.totals.fruit??0)>=12,Art.produce("orange")],
      ["bubble",(progress.totals.bubble??0)>=20,Art.bubble("star")],
      ["tracing",progress.collected.tracing.length>=2,Art.shapeIcon("heart")],
      ["night",progress.collected.night.length>0,Art.light()],
      ["garden",ids.every(id=>progress.completed[id]>0),Art.wrap(Art.bloom)]
    ];
  }
  function albumView() {
    const badges=achievements();
    let bestRows="";
    for (const id of ids) for (const level of options.level) for (const limit of [30,60,120]) {
      const score=progress.best[[id,level,limit].join("-")];
      if (score===undefined) continue;
      bestRows+='<tr><td>'+t(id)+'</td><td>'+t(level)+' · '+t("seconds",{n:limit})+'</td><td>'+score+'</td></tr>';
    }
    setHTML(head("album","albumIntro")+'<div class="stack"><section class="panel"><h2>'+t("progress")+'</h2><span class="score-big">'+progress.total+'</span></section>'+
      '<section class="panel"><h2>'+t("badges")+'</h2><div class="collection">'+badges.map(([id,earned,img])=>
        '<div class="badge'+(earned?"":" locked")+'">'+img+'<div><strong>'+t(id+"Badge")+'</strong><br><small>'+(earned?t("unlocked"):t("locked",{goal:t(id+"Goal")}))+'</small></div></div>').join("")+
      '</div>'+(badges.some(([,earned])=>earned)?'<div class="play-actions">'+button("certificate","certificate","download","light")+'</div>':"")+'</section>'+
      '<section class="panel"><h2>'+t("best")+'</h2><p class="muted">'+t("bestHint")+'</p>'+
      (bestRows?'<table class="score-table"><thead><tr><th scope="col">'+t("game")+'</th><th scope="col">'+t("difficulty")+' · '+t("duration")+
      '</th><th scope="col">'+t("score")+'</th></tr></thead><tbody>'+bestRows+'</tbody></table>':'<p>'+t("noScores")+'</p>')+'</section>'+
      '<section class="panel stack"><h2>'+t("collection")+'</h2>'+ids.map(id=>{
        const collected=progress.collected[id];
        return '<div><h3>'+t(id)+'</h3>'+(collected.length?'<div class="collection">'+collected.map(item=>
          '<div class="badge">'+collectionIcons[id].get(item)()+'<strong>'+t(item)+'</strong></div>').join("")+'</div>':'<p class="muted">'+t("emptyCollection")+'</p>')+'</div>';
      }).join("")+'</section><p class="notice">'+(persistAvailable?"":t("storageIssue"))+'</p><p id="export-note" role="status"></p></div>');
    const cert=main.querySelector("#certificate");
    if (cert) cert.onclick=()=>exportCertificate(badges.filter(([,earned])=>earned).map(([id])=>t(id+"Badge")));
  }
  function speak(message,status) {
    const synth=window.speechSynthesis;
    if (prefs.mute || !prefs.volume) {status.textContent=t("sampleMuted");return;}
    const voice=synth?.getVoices().find(v=>v.localService&&(prefs.lang==="zh"?/^zh(?:[-_]|$)/i.test(v.lang)&&!/(HK|YUE)/i.test(v.lang):/^en(?:[-_]|$)/i.test(v.lang)));
    if (!voice) {status.textContent=t("noVoice");return;}
    synth.cancel();
    const speech=new SpeechSynthesisUtterance(message);
    speech.lang=voice.lang;
    speech.voice=voice;
    speech.rate=.87;
    speech.volume=prefs.volume/100;
    speech.onerror=event=>{if (!["canceled","interrupted"].includes(event.error)) status.textContent=t("noVoice");};
    synth.speak(speech);
  }

  function start(config) {
    clearGame();
    view="game";
    active={config,score:0,remaining:config.duration,paused:false,engine:null,newItems:0,actions:0};
    chrome();
    const {id,mode,duration}=config;
    const tracing=id==="tracing", fruit=id==="fruit", night=id==="night";
    setHTML('<div class="game-frame" id="frame" data-hand="'+prefs.hand+'"><div class="play-head"><h1 id="game-title" tabindex="-1">'+t(id)+'</h1><div class="toolbar">'+
      button("pause","pause","pause","light small")+(mode==="group"?button("fullscreen","fullscreen","full","light small"):"")+
      button("sound-toggle",prefs.mute?"soundOff":"soundOn",prefs.mute?"muted":"sound","light small")+
      button("finish","finish","finish","small")+'</div></div><p class="board-instructions" id="live-instructions">'+t(id+"How")+'</p>'+
      '<div class="hud"><span class="hud-item" id="score"></span>'+(duration?'<span class="hud-item" id="time"><span></span></span>':"")+
      '<span class="muted game-detail"></span><span class="notice" id="game-note" role="status"></span></div>'+
      '<div class="game-board '+id+(prefs.contrast?" high-target":"")+'" style="--art:'+backgrounds[id]+'" aria-label="'+t(id)+'">'+
      (!tracing?'<img class="scene" alt="">':'<svg class="trace-svg" viewBox="0 0 400 310" aria-hidden="true"></svg>')+
      '<div class="scenery" aria-hidden="true"></div><div class="target-layer"></div><div class="effects" aria-hidden="true"></div>'+
      '<div class="pause-cover" hidden><div class="panel" aria-labelledby="pause-title"><h2 id="pause-title">'+t("paused")+'</h2><p id="pause-text">'+t("break")+
      '</p>'+button("resume","resume","play")+'</div></div></div><div class="play-actions">'+
      (fruit?'<div class="fruit-controls"><button class="btn light" type="button" data-move="left">'+icon("left")+t("tapLeft")+'</button><button class="btn light" type="button" data-move="right">'+icon("right")+t("tapRight")+'</button></div>':"")+
      (tracing?button("trace-step","tapNext","play","light")+button("next-shape","newShape","play","light")+button("save-art","saveArt","download","light"):"")+
      (night?button("next-garden","newScene","play","light"):"")+(prefs.spoken?button("listen","listen","sound","light"):"")+
      '</div></div><p class="intro">'+t("comfortable")+'</p><p class="notice" id="game-storage" role="status"></p>');
    const frame=main.querySelector("#frame");
    const board=frame.querySelector(".game-board");
    const get=id=>frame.querySelector("#"+id);
    const note=message=>{get("game-note").textContent=message;};
    if (night) get("next-garden").hidden=true;
    get("pause").onclick=()=>setPaused(!active.paused);
    get("resume").onclick=()=>setPaused(false);
    get("finish").onclick=finish;
    get("sound-toggle").onclick=()=>{
      prefs.mute=!prefs.mute;
      store();
      if (prefs.mute) {audio.stopMusic();window.speechSynthesis?.cancel();}
      else {audio.allow();if (!active.paused) audio.startMusic(id);}
      updateGameText();
    };
    if (get("listen")) get("listen").onclick=()=>speak(t(id+"How"),get("game-note"));
    if (get("save-art")) get("save-art").onclick=()=>exportArtwork(get("save-art").dataset.art,note);
    if (get("fullscreen")) get("fullscreen").onclick=async()=>{
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await frame.requestFullscreen();
      } catch (_) {note(t("fullscreenUnavailable"));}
    };
    updateGameText();
    active.engine = Games.mount(id,board,prefs,options.level.indexOf(config.level),{
      frame,note,
      reward(points,collection,message,celebrate){
        if (!active || active.paused) return;
        const state=active;
        state.score+=points;
        state.actions++;
        if (mode!=="group") {
          progress.totals[id]=(progress.totals[id]??0)+1;
          if (collection && !progress.collected[id].includes(collection)) {
            progress.collected[id].push(collection);
            state.newItems++;
          }
          store();
          if (!persistAvailable) main.querySelector("#game-storage").textContent=t("storageIssue");
        }
        note(message);
        updateScore();
        audio.reward(id,celebrate);
      },
      frameTime(elapsed){
        if (!active || !duration) return;
        const before=Math.ceil(active.remaining);
        active.remaining=Math.max(0,active.remaining-elapsed);
        if (Math.ceil(active.remaining)!==before) updateClock();
        if (!active.remaining) finish();
      }
    });
    const heading=main.querySelector("#game-title");
    heading.focus({preventScroll:true});
    window.scrollTo(0,0);
    audio.allow();
    audio.startMusic(id);
  }
  function updateScore() {
    main.querySelector("#score").textContent=t("score")+" · "+active.score;
  }
  function updateClock() {
    const time=main.querySelector("#time");
    if (time) time.textContent=t("time")+" · "+formatTime(Math.ceil(active.remaining));
  }
  function updateGameText() {
    if (!active) return;
    const get=id=>main.querySelector("#"+id);
    const set=(id,label,glyph)=>{
      const el=get(id);
      if (el) el.innerHTML=(glyph?icon(glyph):"")+'<span>'+t(label)+'</span>';
    };
    const {id,level}=active.config;
    get("game-title").textContent=t(id);
    updateScore();
    updateClock();
    set("pause",active.paused?"resume":"pause",active.paused?"play":"pause");
    set("finish","finish","finish");
    set("sound-toggle",prefs.mute?"soundOff":"soundOn",prefs.mute?"muted":"sound");
    get("sound-toggle").setAttribute("aria-pressed",String(!prefs.mute));
    set("fullscreen",document.fullscreenElement?"exitFullscreen":"fullscreen","full");
    set("listen","listen","sound");
    set("trace-step","tapNext","play");
    set("next-shape","newShape","play");
    set("save-art","saveArt","download");
    set("next-garden","newScene","play");
    for (const direction of ["left","right"]) {
      const position=main.querySelector('[data-move="'+direction+'"]');
      if (position) position.innerHTML=icon(direction)+t(direction==="left"?"tapLeft":"tapRight");
    }
    get("game-title").title=t(level);
  }
  function setPaused(paused,quiet=false,tab=false) {
    if (!active || active.paused===paused) return;
    active.paused=paused;
    const cover=main.querySelector(".pause-cover");
    const board=main.querySelector(".game-board");
    cover.hidden=!paused;
    board.classList.toggle("paused",paused);
    main.querySelectorAll(".target-layer button,[data-move],#trace-step,#next-garden,#save-art,#next-shape").forEach(el=>el.disabled=paused);
    main.querySelector("#pause-text").textContent=t(tab?"pausedTab":"break");
    if (paused) {
      active.engine?.pause();
      audio.stopMusic();
      window.speechSynthesis?.cancel();
      if (!quiet) main.querySelector("#resume").focus({preventScroll:true});
    } else {
      active.engine?.resume();
      audio.allow();
      audio.startMusic(active.config.id);
      if (!quiet) main.querySelector("#pause").focus({preventScroll:true});
    }
    updateGameText();
  }
  function clearGame() {
    if (!active) return;
    active.engine?.destroy();
    active=null;
    audio.stopMusic();
    window.speechSynthesis?.cancel();
    if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  }
  function finish() {
    if (!active) return;
    const {config,score,actions}=active;
    const {id,mode,level,duration,nickname}=config;
    const result={config,score,actions};
    if (mode==="group") {
      group.turns.push({id,score,name:nickname});
      group.nickname="";
    } else {
      if (actions) {
        progress.completed[id]=(progress.completed[id]??0)+1;
        progress.total++;
      }
      if (mode==="challenge") {
        const record=[id,level,duration].join("-");
        result.newBest = score>(progress.best[record]??0);
        progress.best[record]=Math.max(score,progress.best[record]??0);
        result.best=progress.best[record];
      }
      store();
    }
    lastResult=result;
    clearGame();
    view="result";
    redraw();
  }
  function resultView() {
    const {config,score,best,newBest,actions}=lastResult;
    const {mode,id}=config;
    setHTML(head("result")+'<section class="panel stack"><h2>'+t(id)+'</h2><div class="chips"><span class="tag">'+t("finalScore")+' · '+score+'</span>'+
      (best===undefined?"":'<span class="tag">'+t("best")+' · '+best+'</span>')+'</div>'+
      (newBest?'<p class="notice">'+t("newBest")+'</p>':"")+
      (mode==="group"?'<p>'+t("teamSaved")+'</p>':(actions||mode==="challenge"?'<p>'+t(persistAvailable?"sessionSaved":"storageIssue")+'</p>':""))+
      '<div class="row">'+(mode==="group"?link("#group","groupBack","group"):button("again","again","play")+link("#home","moreGames","home","light"))+
      (mode!=="group"?link("#album","album","album","light"):"")+'</div><p class="muted">'+t("recreation")+'</p></section>');
    const again=main.querySelector("#again");
    if (again) again.onclick=()=>start({...config});
  }

  function exportPNG(canvas,filename,status) {
    if (!canvas.toBlob) {status(t("exportError"));return;}
    canvas.toBlob(blob=>{
      if (!blob) {status(t("exportError"));return;}
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");
      a.href=url;
      a.download=filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),15000);
      status(t("artSaved"));
    },"image/png");
  }
  function exportArtwork(id,status) {
    try {
      const shape=Art.shapes[id];
      const canvas=document.createElement("canvas");
      canvas.width=1200;
      canvas.height=930;
      const context=canvas.getContext("2d");
      context.scale(3,3);
      context.fillStyle="#fff5e4";
      context.fillRect(0,0,400,310);
      context.fillStyle=shape.color;
      context.strokeStyle="#9b4c6a";
      context.lineWidth=8;
      context.lineJoin=context.lineCap="round";
      const outline=new Path2D(shape.d);
      context.fill(outline);
      context.stroke(outline);
      context.lineWidth=4;
      context.stroke(new Path2D(shape.marks));
      exportPNG(canvas,"activity-games-"+id+".png",status);
    } catch (_) {status(t("exportError"));}
  }
  function exportCertificate(earned) {
    const status=message=>{main.querySelector("#export-note").textContent=message;};
    try {
      const canvas=document.createElement("canvas");
      canvas.width=1200;
      canvas.height=850;
      const ctx=canvas.getContext("2d");
      ctx.fillStyle="#fcf6e6";ctx.fillRect(0,0,1200,850);
      ctx.strokeStyle="#286256";ctx.lineWidth=5;ctx.strokeRect(39,39,1122,772);
      ctx.strokeStyle="#cfa866";ctx.lineWidth=2;ctx.strokeRect(55,55,1090,740);
      ctx.fillStyle="#286256";ctx.textAlign="center";
      ctx.font="bold 52px Georgia, serif";ctx.fillText(t("certificateTitle"),600,162,1000);
      ctx.font="29px sans-serif";ctx.fillText(t("certificateLine"),600,233,1010);
      ctx.font="bold 38px Georgia, serif";
      earned.forEach((name,i)=>ctx.fillText(name,600,315+62*i,980));
      ctx.font="italic 30px Georgia, serif";ctx.fillText(t("title"),600,745,980);
      exportPNG(canvas,"activity-games-achievement-certificate.png",status);
    } catch (_) {status(t("exportError"));}
  }

  function redraw(focus=true) {
    chrome();
    main.oninput=null;
    const render={home,setup:gameSetup,group:groupView,settings:settingsView,album:albumView,result:resultView}[view];
    render?.();
    if (focus) {
      (main.querySelector("h1")||main).setAttribute("tabindex","-1");
      (main.querySelector("h1")||main).focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  function route(focus=true) {
    clearGame();
    const route=location.hash.slice(1);
    const game=route.startsWith("setup-")?route.slice(6):"";
    if (ids.includes(game)) {view="setup";setup={id:game,mode:"relax",level:prefs.level,duration:"60"};}
    else view=["settings","album","group"].includes(route)?route:"home";
    redraw(focus);
  }
  window.addEventListener("hashchange",()=>route());
  document.querySelector("#skip").addEventListener("click",event=>{
    event.preventDefault();
    main.focus();
  });
  document.addEventListener("visibilitychange",()=>{if (document.hidden) setPaused(true,true,true);});
  window.addEventListener("pagehide",()=>setPaused(true,true,true));
  document.addEventListener("fullscreenchange",updateGameText);
  document.addEventListener("keydown",event=>{
    if (event.key==="Escape"&&active&&!document.fullscreenElement) setPaused(!active.paused);
  });
  document.addEventListener("click",event=>{
    const link=event.target.closest('a[href^="#"]');
    if (link && location.hash===link.getAttribute("href") && link.getAttribute("href")!=="#main") {
      event.preventDefault();
      route();
    }
  });
  route(false);
})();
