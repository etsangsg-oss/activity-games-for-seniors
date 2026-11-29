"use strict";

// Original vector illustrations for controls, moving targets and keepsakes.
const Art = (() => {
  const icons = {
    home:'<path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    album:'<path d="M4 5h14a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2V5Zm0 12a2 2 0 0 1 2-2h14M9 9h6"/>',
    group:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m2-15a3 3 0 0 1 0 6m1 3a4 4 0 0 1 3 4v2"/>',
    settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
    language:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"/>',
    play:'<path d="m8 5 12 7-12 7Z" fill="currentColor" stroke="none"/>',
    flower:'<path d="M12 8C7 2 16 1 15 8c7-3 9 5 2 5 4 6-4 10-6 3-4 6-10 0-5-4-7-2-3-9 6-4Z"/><circle cx="12" cy="12" r="2"/>',
    sound:'<path d="M3 9v6h4l5 4V5L7 9H3Zm12 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
    muted:'<path d="M3 9v6h4l5 4V5L7 9H3Zm12 0 6 6m0-6-6 6"/>',
    pause:'<path d="M9 5v14m6-14v14" stroke-width="3"/>',
    finish:'<path d="M5 21V4m0 1c4-4 8 4 14 0v10c-6 4-10-4-14 0"/>',
    full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    left:'<path d="m14 6-6 6 6 6"/>',
    right:'<path d="m10 6 6 6-6 6"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'
  };
  const icon = (name) => '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
  const wrap = (body) => '<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';

  const butterfly = {
    coral:['#ef8d75','#ffd1aa','#803e42'], gold:['#ffcd62','#fff0a8','#805839'],
    iris:['#ae83d0','#f0c5f2','#57396c'], blue:['#6ec9e6','#d6f4f8','#344c82'],
    jade:['#79c8aa','#c9f5bd','#2e685b'], moon:['#faf4de','#ffe080','#5a576d']
  };
  function wing(id) {
    const [main,light,line] = butterfly[id];
    return wrap(
      '<g fill="'+main+'" stroke="'+line+'" stroke-width="2.3" stroke-linejoin="round"><path d="M49 51C31 12 9 12 6 28S20 52 29 53c-24-1-18 25-4 27 12 3 20-12 24-22Z"/><path d="M51 51C69 12 91 12 94 28S80 52 71 53c24-1 18 25 4 27-12 3-20-12-24-22Z"/></g>'+
      '<path d="M44 51Q25 26 13 28m43 23q19-25 31-23M44 57Q28 76 21 69m35-12q16 19 23 12" fill="none" stroke="'+light+'" stroke-width="5" stroke-linecap="round"/>'+
      '<g fill="'+light+'"><ellipse cx="25" cy="44" rx="8" ry="3.5" transform="rotate(22 25 44)"/><ellipse cx="75" cy="44" rx="8" ry="3.5" transform="rotate(-22 75 44)"/><circle cx="24" cy="64" r="3"/><circle cx="76" cy="64" r="3"/></g>'+
      '<path d="M50 44v22m0-22q-2-10-10-12m10 12q2-10 10-12" fill="none" stroke="'+line+'" stroke-width="3" stroke-linecap="round"/>');
  }
  const fruit = {
    apple:'<path d="M50 30C23 13 8 40 18 64c5 18 15 23 26 19 5-2 8-2 14 0 13 4 22-12 26-28 6-24-15-38-34-25Z" fill="#e77365" stroke="#8f3e40" stroke-width="4"/><path d="M30 38q-9 8-7 18" fill="none" stroke="#ffb293" stroke-width="5"/>',
    orange:'<circle cx="50" cy="55" r="32" fill="#f4a34e" stroke="#925529" stroke-width="4"/><path d="M36 35q-10 3-13 16" fill="none" stroke="#ffda85" stroke-width="5"/><g fill="#bc6f35"><circle cx="66" cy="61" r="2"/><circle cx="58" cy="72" r="2"/><circle cx="72" cy="53" r="2"/></g>',
    banana:'<path d="M20 37Q28 72 61 51q13-10 17-30l9 1q6 40-26 55Q24 93 14 45Z" fill="#ffda66" stroke="#9c7130" stroke-width="4"/><path d="M23 51q15 34 49 3" fill="none" stroke="#ffef9d" stroke-width="5"/>',
    berry:'<path d="M50 25C16 11 8 40 18 56c8 14 21 20 32 33 11-13 24-19 32-33 10-16 2-45-32-31Z" fill="#eb757d" stroke="#9c434e" stroke-width="4"/><path d="m27 28 23-9 23 9-14 4-9-4-9 4Z" fill="#4f8659"/><g fill="#fff2a6"><ellipse cx="35" cy="49" rx="3" ry="4"/><ellipse cx="58" cy="44" rx="3" ry="4"/><ellipse cx="48" cy="62" rx="3" ry="4"/><ellipse cx="67" cy="55" rx="3" ry="4"/></g>',
    pear:'<path d="M49 21c-19-1-21 26-30 39-10 20 9 30 30 30 24 0 43-12 32-32-8-13-10-36-32-37Z" fill="#b6ca68" stroke="#667b41" stroke-width="4"/><path d="M34 42q-2 10-8 18" fill="none" stroke="#e7ea9a" stroke-width="5"/>',
    mango:'<path d="M72 22c-22-10-47 7-55 29-9 25 15 37 37 28 15-7 26-20 31-37 3-9-1-16-13-20Z" fill="#ffb758" stroke="#98623e" stroke-width="4"/><path d="M64 32q-20-4-33 13" fill="none" stroke="#ffe4a0" stroke-width="5"/>'
  };
  function produce(id) {
    const leaf = '<path d="M50 30q1-15 17-17-2 13-17 17Z" fill="#5e955b" stroke="#3d6944" stroke-width="2"/><path d="M50 29q-3-9-1-13" stroke="#79513d" stroke-width="3" fill="none"/>';
    return wrap(fruit[id]+(id==="banana"||id==="berry"?"":leaf));
  }
  const colors = {rose:'#e99ab9', mint:'#80d6bd', sky:'#86c8ec', lilac:'#b7a0df', amber:'#ffd781', flower:'#f8b8a1', star:'#f7d16b'};
  const star = '<path d="M50 14 58 39 83 41 64 56 70 81 50 67 30 81 36 56 17 41 42 39Z" stroke="#8c603b" stroke-width="3" stroke-linejoin="round" fill="#ffe08a"/>';
  const bloom = '<g fill="#ef9fa9" stroke="#874f65" stroke-width="2"><circle cx="50" cy="29" r="13"/><circle cx="68" cy="41" r="13"/><circle cx="63" cy="61" r="13"/><circle cx="37" cy="61" r="13"/><circle cx="32" cy="41" r="13"/></g><circle cx="50" cy="47" r="11" fill="#ffd784"/>';
  function bubble(id) {
    const special = id==="star" ? '<g transform="translate(17 18) scale(.66)">'+star+'</g>' : id==="flower" ? '<g transform="translate(16 18) scale(.68)">'+bloom+'</g>' : "";
    return wrap('<circle cx="50" cy="50" r="44" fill="'+colors[id]+'" fill-opacity=".72" stroke="#36686b" stroke-width="2"/><circle cx="50" cy="50" r="41" fill="none" stroke="#f7fff8" stroke-width="3"/><path d="M20 41q5-16 20-21m33 52q6-5 8-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".88"/><circle cx="27" cy="47" r="3" fill="#fff"/>'+special);
  }
  const lantern = '<path d="M50 22v-9m-13 12h26m-21 52h16m-8 0v10" stroke="#fff0c7" stroke-width="3" fill="none"/><path d="M29 45q0-19 16-20h10q16 1 16 20v9q0 16-16 20H45q-16-4-16-20Z" fill="#fac676" stroke="#f9e4a4" stroke-width="3"/><path d="M44 28q-9 19 0 43m12-43q9 19 0 43" stroke="#d98f63" stroke-width="2" fill="none"/>';
  function light() {
    return wrap('<circle cx="50" cy="50" r="39" fill="#ffde78" opacity=".29"/><circle cx="50" cy="50" r="29" fill="#ffde78" opacity=".45"/><path d="M47 48C17 28 37 19 49 44m4 4c30-20 10-29-2-4" fill="#dce8e0" stroke="#effbf1" stroke-width="2"/><ellipse cx="50" cy="54" rx="13" ry="17" fill="#ffd675" stroke="#76562d" stroke-width="2"/><ellipse cx="50" cy="57" rx="9" ry="10" fill="#fff2a6"/><circle cx="50" cy="42" r="6" fill="#006057"/>');
  }
  const basket = '<svg viewBox="0 0 180 85" preserveAspectRatio="none" aria-hidden="true"><path d="M42 43Q90-26 138 43" fill="none" stroke="#784c3b" stroke-width="6"/><path d="m9 38 19 37q61 15 124 0l19-37q-16-11-81-11T9 38Z" fill="#bc8054" stroke="#724838" stroke-width="4"/><path d="M16 49q72 16 148 0M22 62q68 14 137 0m-128-20 12 34m16-31 7 35m24-33v34m23-36-3 35m28-38-10 34" stroke="#e7ad72" stroke-width="3" fill="none"/><path d="M12 39q77 15 156 0" fill="none" stroke="#f0b982" stroke-width="6" stroke-linecap="round"/></svg>';
  const shapes = {
    heart:{d:"M200 267C174 247 78 192 78 116C78 49 163 37 200 101C237 37 322 49 322 116C322 192 226 247 200 267Z", color:"#e79391", marks:"M113 102q13-27 35-23"},
    leaf:{d:"M114 241C64 177 143 71 296 63C300 177 224 270 114 241Z",color:"#92ba79",marks:"M113 243Q169 163 261 93M160 192l8-52m24 14 50-3"},
    star:{d:"M200 32 244 111 334 124 270 187 282 275 200 234 118 275 130 187 66 124 156 111Z",color:"#f6cb75",marks:"M200 66l25 48m-71 14-46 6"},
    fish:{d:"M82 160Q137 55 244 115Q271 128 287 147L337 102 326 160 337 216 287 175Q221 245 145 215Q104 199 82 160Z",color:"#8bc4cc",marks:"M148 125q35 36 0 70m34-34 35-22m-35 22 38 16M126 150h1"},
    flower:{d:"M194 92C165 24 101 60 129 121C59 92 39 174 109 185C63 225 117 277 164 232C165 297 245 296 242 230C292 274 344 215 291 180C360 151 318 88 263 120C277 49 212 33 194 92Z",color:"#dda3c7",marks:"M226 161a27 27 0 1 1-54 0 27 27 0 1 1 54 0"},
    house:{d:"M72 144 200 43 333 144 302 144 302 262 98 262 98 144Z",color:"#f1b489",marks:"M175 260v-63q25-25 51 0v63m-98-112h33v34h-33Zm113 0h33v34h-33Z"},
    bird:{d:"M77 194 132 157C124 103 151 64 196 79 210 45 259 43 277 79L329 97 280 117C263 190 210 222 150 209L95 244 105 211Z",color:"#a4b9e6",marks:"M178 123q22 3 45 25-21 37-73 34m100-98h1"},
    butterfly:{d:"M200 156C160 60 90 33 70 78 47 125 96 159 137 168 70 160 88 239 130 238 161 237 186 203 200 173 217 207 238 237 270 238 312 239 330 160 263 168 304 159 353 125 330 78 310 33 240 60 200 156Z",color:"#f2a283",marks:"M200 134v86m0-84q-8-26-26-30m26 30q8-26 26-30M109 90q40 6 58 37m66 0q18-31 58-37"}
  };
  const shapeIcon = (id) => '<svg viewBox="0 0 400 310" aria-hidden="true"><path d="'+shapes[id].d+'" fill="'+shapes[id].color+'" stroke="#734f64" stroke-width="8" stroke-linejoin="round"/></svg>';
  return {icon, wrap, wing, produce, bubble, light, star, bloom, lantern, basket, butterfly, fruit, colors, shapes, shapeIcon};
})();
