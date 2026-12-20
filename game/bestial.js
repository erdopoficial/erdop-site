
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var CALMO=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEM_GSAP=!!(window.gsap&&window.ScrollTrigger);
if(TEM_GSAP) gsap.registerPlugin(ScrollTrigger);
// Modo imersivo (trecho preso à rolagem, hoje só o catálogo da loja): tela larga e alta, com movimento permitido.
var IMERSIVO=TEM_GSAP&&!CALMO&&window.innerWidth>=1000&&window.innerHeight>=760&&window.matchMedia('(hover:hover)').matches;
if(!IMERSIVO) document.documentElement.classList.add('simples');
/* Fluxos presos à rolagem (revoada, sentidos, obra da maquete e sala, VIP do passe, ranking, carro, carta) só em tela larga e com movimento permitido. */
var PRESO=!CALMO&&window.innerWidth>=900&&window.innerHeight>=620&&window.innerWidth>=window.innerHeight*1.05;
if(PRESO) document.documentElement.classList.add('preso');
var ESTREITO=window.matchMedia('(max-width:820px)');
/* rodada 6: a largura da zona do menu lateral (token --menu-lateral do CSS), medida por uma sonda; 0 abaixo de 768 px */
var sondaMenu=null;
function zonaMenu(){if(window.innerWidth<768)return 0;if(!sondaMenu){sondaMenu=document.createElement('i');sondaMenu.setAttribute('aria-hidden','true');sondaMenu.style.cssText='position:absolute;left:0;top:0;height:0;visibility:hidden;pointer-events:none;width:var(--menu-lateral,0px)';document.body.appendChild(sondaMenu)}return sondaMenu.getBoundingClientRect().width||0}

function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
// O código do jogo mede em unidades da Unreal (1 uu = 1 cm); o visitante lê em metros.
function metros(s){return String(s||'').replace(/(\d+)\s*uu\/s/g,function(_,n){return (n/100).toLocaleString('pt-BR')+' m/s'}).replace(/(\d+)\s*uu/g,function(_,n){return (n/100).toLocaleString('pt-BR')+' m'})}
function pega(o,caminho){return caminho.split('.').reduce(function(a,k){return a==null?a:a[k]},o)}
var MESES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
function data(iso){var p=String(iso).split('-');return p.length<3?iso:(+p[2])+' '+MESES[p[1]-1]+' '+p[0]}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function num(v,casas){return Number(v).toLocaleString('pt-BR',{maximumFractionDigits:casas==null?1:casas})}
function dois(n){return String(n).padStart(2,'0')}
function json(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.json()})}
function naTela(el,fn,margem){new IntersectionObserver(function(es){fn(es[0].isIntersecting)},{rootMargin:margem||'0px'}).observe(el)}
/* rodada 11: promessa que resolve quando o elemento está a até uma tela e meia de distância (carga preguiçosa de cenas 3D) */
function quandoPerto(el){
  if(!el||!('IntersectionObserver' in window))return Promise.resolve();
  if(!el._perto)el._perto=new Promise(function(ok){var io=new IntersectionObserver(function(es){if(es.some(function(e){return e.isIntersecting})){io.disconnect();ok()}},{rootMargin:'150% 0px 150% 0px'});io.observe(el)});
  return el._perto;
}
function emCampo(e){return /INPUT|SELECT|TEXTAREA/.test(((e.target||{}).tagName)||'')}

/* ---------- som sintetizado (WebAudio), sem arquivo: o contexto só nasce depois de um gesto do visitante (clique, toque ou tecla).
   Um botão de mudo serve o site todo (os .fone-som e .cn-som); a escolha fica no aparelho. O rádio da banda tem o seu próprio mudo. ---------- */
var Som=(function(){
  var ac=null,mestre=null,ruido=null,gesto=false,mudo=false,criados=0;
  try{mudo=localStorage.getItem('bestial.mudo')==='1'}catch(e){}
  ['pointerdown','keydown','touchstart'].forEach(function(n){window.addEventListener(n,function(){gesto=true},{capture:true,passive:true})});
  function ctx(){
    if(mudo||!gesto)return null;
    if(!ac){var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{ac=new C();mestre=ac.createGain();mestre.gain.value=.55;mestre.connect(ac.destination)}catch(e){ac=null;return null}}
    if(ac.state==='suspended')ac.resume();
    return ac}
  function no(n){criados++;return n}
  function pan(a,v){if(!a.createStereoPanner)return null;var p=no(a.createStereoPanner());p.pan.value=clamp(v||0,-1,1);return p}
  /* um tom curto com envelope: f -> f2 em dur segundos */
  function tom(f,f2,dur,vol,tipo,atraso,pn){var a=ctx();if(!a)return;var t=a.currentTime+(atraso||0),o=no(a.createOscillator()),g=no(a.createGain()),p=pan(a,pn);
    o.type=tipo||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g);(p?(g.connect(p),p):g).connect(mestre);o.start(t);o.stop(t+dur+.05)}
  function buf(a){if(ruido)return ruido;var n=a.sampleRate*2,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0),u=0;for(var i=0;i<n;i++){var w=Math.random()*2-1;u=(u+.06*w)/1.06;d[i]=u*3.2}return ruido=b}
  /* ruído filtrado: o sopro de vento; pn = -1 (esquerda) a 1 (direita) */
  function sopro(pn,forca,dur){var a=ctx();if(!a)return;forca=forca==null?1:forca;dur=dur||.9;var t=a.currentTime,s=no(a.createBufferSource()),f=no(a.createBiquadFilter()),g=no(a.createGain()),p=pan(a,pn);
    s.buffer=buf(a);s.playbackRate.value=.8+Math.random()*.4;f.type='bandpass';f.Q.value=1.4;
    f.frequency.setValueAtTime(380,t);f.frequency.exponentialRampToValueAtTime(1500+Math.random()*700,t+dur*.35);f.frequency.exponentialRampToValueAtTime(520,t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.32*forca,t+dur*.25);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(f);f.connect(g);(p?(g.connect(p),p):g).connect(mestre);s.start(t,Math.random()*1);s.stop(t+dur+.05)}
  var botoes=[];
  function pinta(){botoes.forEach(function(b){b.setAttribute('aria-pressed',mudo?'true':'false');var q=b.getAttribute('data-som')||'Som do site';b.setAttribute('aria-label',q+(mudo?': mudo. Clique para ligar.':': ligado. Clique para deixar mudo.'))})}
  function ligar(b,rotulo){if(!b)return;b.setAttribute('data-som',rotulo);botoes.push(b);b.addEventListener('click',function(){mudo=!mudo;try{localStorage.setItem('bestial.mudo',mudo?'1':'0')}catch(e){}if(mudo&&ac)ac.suspend();pinta()});pinta()}
  return {
    enviar:function(){tom(520,1180,.13,.16,'triangle');tom(1180,1500,.07,.08,'sine',.07)}, /* sobe: a mensagem sai */
    receber:function(){tom(1320,0,.16,.12,'sine');tom(880,0,.24,.12,'sine',.11)}, /* dois toques que descem: chegou */
    digitar:function(){tom(2100+Math.random()*500,0,.022,.025,'square')},
    sopro:sopro,
    /* papel: ruído agudo e curto, como folha que dobra ou desliza (forca 0..1, dur em segundos) */
    papel:function(forca,dur){var a=ctx();if(!a)return;dur=dur||.3;var t=a.currentTime,s=no(a.createBufferSource()),f=no(a.createBiquadFilter()),g=no(a.createGain());
      s.buffer=buf(a);s.playbackRate.value=1.6+Math.random()*.5;f.type='highpass';f.frequency.value=1800+Math.random()*900;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.1*(forca==null?1:forca),t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(mestre);s.start(t,Math.random());s.stop(t+dur+.05)},
    ping:function(forte){tom(forte?1400:1100,forte?420:520,forte?.9:.6,forte?.09:.045,'sine')},
    /* rodada 7: o baque da onda do sonar numa superfície (pedra grave, madeira média, metal agudo); pn = -1 a 1 */
    baque:function(pn,forca,tipo){var f=tipo==='metal'?620:tipo==='madeira'?210:120;forca=forca==null?1:forca;tom(f,f*.45,.32,.11*forca,'sine',0,pn);if(tipo==='metal')tom(f*2.7,f*1.9,.5,.035*forca,'triangle',.01,pn)},
    ligar:ligar,mudo:function(){return mudo},
    estado:function(){return {contexto:ac?ac.state:'nenhum',nos:criados,gesto:gesto,mudo:mudo}}};
})();

/* ---------- leitor mínimo de GLB (malhas, índices, normais, UV, textura base e normal; sem Draco) ---------- */
function lerGLB(url,op){
  op=op||{};
  /* A previa publicada (Artifact) nao serve a extensao .glb: la o mesmo arquivo sobe como .glb.wasm. No site, o .glb responde direto. */
  function binario(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.arrayBuffer()})}
  /* rodada 11: op.perto = elemento; o arquivo só é pedido quando esse trecho chega perto da tela (a primeira tela não paga o peso) */
  return quandoPerto(op.perto).then(function(){return binario(url)}).catch(function(){return binario(url+'.wasm')}).then(function(buf){
    var dv=new DataView(buf); if(dv.getUint32(0,true)!==0x46546C67) throw new Error('GLB inválido: '+url);
    var off=12,g=null,bin=null;
    while(off<buf.byteLength){var len=dv.getUint32(off,true),tipo=dv.getUint32(off+4,true);
      if(tipo===0x4E4F534A) g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,off+8,len)));
      else if(tipo===0x004E4942) bin=buf.slice(off+8,off+8+len);
      off+=8+len;}
    var TIPOS={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
    function acc(i){var a=g.accessors[i],bv=g.bufferViews[a.bufferView],n=N[a.type];var pc=n*TIPOS[a.componentType].BYTES_PER_ELEMENT;if(bv.byteStride&&bv.byteStride!==pc){var TA=TIPOS[a.componentType],sl=new TA(a.count*n),by=TA.BYTES_PER_ELEMENT,o0=(bv.byteOffset||0)+(a.byteOffset||0),ori=new TA(bin,o0,Math.floor((a.count-1)*bv.byteStride/by)+n),ps=bv.byteStride/by;for(var qi=0;qi<a.count;qi++)for(var qj=0;qj<n;qj++)sl[qi*n+qj]=ori[qi*ps+qj];return new THREE.BufferAttribute(sl,n,!!a.normalized)}
      return new THREE.BufferAttribute(new TIPOS[a.componentType](bin,(bv.byteOffset||0)+(a.byteOffset||0),a.count*n),n)}
    var texturas={};
    function tex(info,cor){
      if(!info||op.semTextura) return null;
      var chave=info.index+(cor?'c':'n'); if(texturas[chave]) return texturas[chave];
      var im=g.images[g.textures[info.index].source],bv=g.bufferViews[im.bufferView];
      var blob=new Blob([new Uint8Array(bin,bv.byteOffset||0,bv.byteLength)],{type:im.mimeType||'image/jpeg'});
      var el=new Image(),t=new THREE.Texture(el); t.flipY=false; t.wrapS=t.wrapT=THREE.RepeatWrapping; if(cor) t.encoding=THREE.sRGBEncoding; t.anisotropy=4;
      el.onload=function(){t.needsUpdate=true;URL.revokeObjectURL(el.src); if(op.aoPintar) op.aoPintar()};
      el.src=URL.createObjectURL(blob);
      return texturas[chave]=t;
    }
    var grupo=new THREE.Group();
    (g.nodes||[]).forEach(function(no){
      if(no.mesh==null) return;
      var pai=new THREE.Group(); pai.name=no.name||'';
      if(no.matrix) {pai.matrix.fromArray(no.matrix);pai.matrix.decompose(pai.position,pai.quaternion,pai.scale)}
      else{ if(no.translation) pai.position.fromArray(no.translation); if(no.rotation) pai.quaternion.fromArray(no.rotation); if(no.scale) pai.scale.fromArray(no.scale) }
      g.meshes[no.mesh].primitives.forEach(function(p){
        var geo=new THREE.BufferGeometry(),m=(g.materials||[])[p.material]||{},pbr=m.pbrMetallicRoughness||{};
        geo.setAttribute('position',acc(p.attributes.POSITION));
        if(op.semNormal){}else if(p.attributes.NORMAL!=null) geo.setAttribute('normal',acc(p.attributes.NORMAL)); else geo.computeVertexNormals();
        var canal='TEXCOORD_'+((pbr.baseColorTexture&&pbr.baseColorTexture.texCoord)||0);
        if(p.attributes[canal]!=null) geo.setAttribute('uv',acc(p.attributes[canal]));
        if(p.indices!=null) geo.setIndex(acc(p.indices));
        var mat=op.material?op.material(m):new THREE.MeshStandardMaterial({
          color:pbr.baseColorFactor?new THREE.Color().fromArray(pbr.baseColorFactor):0xffffff,
          map:tex(pbr.baseColorTexture,true),normalMap:tex(m.normalTexture,false),
          roughness:pbr.roughnessFactor!=null?pbr.roughnessFactor:.85,metalness:pbr.metallicRoughnessTexture?0:(pbr.metallicFactor!=null?pbr.metallicFactor:0),
          side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide});
        /* rodada 9: op.pbr liga o ORM (R oclusão, G rugosidade, B metal) e a emissão. Só os props da sala pedem: os GLB antigos
           foram acertados a olho sem esses mapas e continuam iguais */
        if(op.pbr&&!op.material){var orm=pbr.metallicRoughnessTexture,em=m.emissiveTexture,es=((m.extensions||{}).KHR_materials_emissive_strength||{}).emissiveStrength||1;
          if(orm){mat.roughnessMap=mat.metalnessMap=tex(orm,false);mat.roughness=pbr.roughnessFactor!=null?pbr.roughnessFactor:1;mat.metalness=pbr.metallicFactor!=null?pbr.metallicFactor:1}
          if(m.occlusionTexture&&geo.attributes.uv){geo.setAttribute('uv2',geo.attributes.uv);mat.aoMap=tex(m.occlusionTexture,false);mat.aoMapIntensity=m.occlusionTexture.strength!=null?m.occlusionTexture.strength:1}
          if(em){mat.emissiveMap=tex(em,true);mat.emissive=new THREE.Color().fromArray(m.emissiveFactor||[1,1,1]);mat.emissiveIntensity=es}}
        var malha=new THREE.Mesh(geo,mat); malha.name=m.name||''; pai.add(malha);
      });
      grupo.add(pai);
    });
    return grupo;
  });
}

/* ---------- palco 3D: um renderer que só desenha enquanto está na tela ---------- */
function palco3D(canvas,quadro,op){
  if(!window.THREE) return null;
  var r; try{r=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:!!(op&&op.alfa),powerPreference:'high-performance'})}catch(e){return null}
  r.setPixelRatio(window.__leve?1:Math.min(window.devicePixelRatio||1,1.75));
  var visivel=false,rodando=false,ant=0,P={r:r,w:1,h:1,sujo:true};
  function medir(){var b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;P.w=canvas.offsetWidth||b.width;P.h=canvas.offsetHeight||b.height;r.setSize(P.w,P.h,false);if(P.aoMedir)P.aoMedir();P.sujo=true}
  function laco(t){
    if(!visivel||document.hidden){rodando=false;return}
    var dt=Math.min(.05,(t-ant)/1000||0);ant=t; quadro(dt,t/1000,P);
    if(CALMO&&!P.sujo){rodando=false;return} P.sujo=false;
    requestAnimationFrame(laco);
  }
  P.acordar=function(){P.sujo=true;if(!rodando&&visivel){rodando=true;ant=performance.now();requestAnimationFrame(laco)}};
  new IntersectionObserver(function(es){visivel=es[es.length-1].isIntersecting;P.acordar()},{rootMargin:'120px'}).observe(canvas);
  window.addEventListener('resize',function(){medir();P.acordar()});
  document.addEventListener('visibilitychange',P.acordar);
  if(CALMO) window.addEventListener('scroll',P.acordar,{passive:true});
  P.medir=medir; setTimeout(medir,0);
  return P;
}
function texturaCanvas(w,h,pintar){var c=document.createElement('canvas');c.width=w;c.height=h;pintar(c.getContext('2d'),w,h);var t=new THREE.CanvasTexture(c);return t}

/* ---------- 1 · abertura: a lua real, os morcegos da torre até ela, e a descida aos telhados ---------- */
function abrirCeu(){
  var sec=$('#abertura'),cv=$('#gl-ceu'); if(!window.THREE){cv.remove();return}
  var cena=new THREE.Scene(); cena.fog=new THREE.FogExp2(0x1d0508,.00098);
  var cam=new THREE.PerspectiveCamera(23,1,2,14000);
  var ceu=new THREE.Mesh(new THREE.SphereGeometry(7000,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 d;void main(){float h=normalize(d).y;vec3 brasa=vec3(.50,.035,.05),vinho=vec3(.11,.01,.02),noite=vec3(.007,.007,.011),alto=vec3(.001,.001,.003);'+
      'vec3 c=mix(brasa,vinho,smoothstep(-.012,.05,h));c=mix(c,noite,smoothstep(.04,.3,h));c=mix(c,alto,smoothstep(.22,.8,h));c=mix(vec3(.035,.006,.01),c,smoothstep(-.03,-.008,h));gl_FragColor=vec4(c,1.);}'}));
  ceu.renderOrder=-3;cena.add(ceu);
  // estrelas
  var ne=700,pe=new Float32Array(ne*3);
  for(var i=0;i<ne;i++){var a=Math.random()*Math.PI*2,e=.12+Math.random()*1.3,R=6400;pe[i*3]=Math.cos(a)*Math.cos(e)*R;pe[i*3+1]=Math.sin(e)*R;pe[i*3+2]=Math.sin(a)*Math.cos(e)*R}
  var ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(pe,3));
  var estrelas=new THREE.Points(ge,new THREE.PointsMaterial({color:0xcfd9ee,size:1.6,sizeAttenuation:false,transparent:true,opacity:.7,fog:false,depthWrite:false}));estrelas.renderOrder=-2;cena.add(estrelas);
  // a lua: esfera com o mosaico real (albedo + relevo), luz de lado para dar o terminador, halo e véu de nuvem
  /* BUG DA LUA (rodada 3): a luz valia 3.1 e o albedo claro passava de 1; o WebGL cortava em branco e aparecia um disco chapado dentro do disco. */
  var carga=new THREE.TextureLoader(),DLUA=6000,RLUA=DLUA*Math.tan(.047),LUZ_DA_LUA=1.0; /* rodada de acabamento: com 1.9 ainda cortava onde N·L>0,79; agora albedo máx (1,0) × cor (0,86) × luz (1,0) fica abaixo de 1 em todo o disco */
  var matLua=new THREE.MeshStandardMaterial({color:0xdcd4c8,roughness:1,metalness:0,fog:false,emissive:0x070708});
  var lua=new THREE.Mesh(new THREE.SphereGeometry(RLUA,72,48),matLua),luaEixo=new THREE.Group();
  lua.rotation.y=-Math.PI/2; /* os mares ficam virados para +Z do eixo, que olha a câmera */
  luaEixo.add(lua);cena.add(luaEixo);
  carga.load('img/lua_albedo.jpg',function(t){t.anisotropy=4;matLua.map=t;matLua.emissiveMap=t;matLua.needsUpdate=true;if(P)P.acordar();
    /* o relevo é detalhe: só desce depois de a lua já estar na tela */
    setTimeout(function(){carga.load('img/lua_normal.jpg',function(n){matLua.normalMap=n;matLua.normalScale=new THREE.Vector2(.6,.6);matLua.needsUpdate=true;if(P)P.acordar()})},600)});
  var sol=new THREE.DirectionalLight(0xfffaf0,LUZ_DA_LUA);cena.add(sol);cena.add(sol.target);
  var halo=new THREE.Sprite(new THREE.SpriteMaterial({fog:false,depthWrite:false,blending:THREE.AdditiveBlending,map:texturaCanvas(256,256,function(x,w){
    var g=x.createRadialGradient(w/2,w/2,w*.05,w/2,w/2,w/2);g.addColorStop(0,'rgba(215,215,225,.2)');g.addColorStop(.2,'rgba(170,172,190,.08)');g.addColorStop(.45,'rgba(120,120,140,.02)');g.addColorStop(1,'rgba(80,80,100,0)');x.fillStyle=g;x.fillRect(0,0,w,w)})}));
  halo.renderOrder=-1;cena.add(halo);
  // nuvens (as duas últimas são o véu fino que passa na frente do disco)
  var texNuvem=texturaCanvas(512,256,function(x,w,h){for(var k=0;k<46;k++){var cx=w*(.12+Math.random()*.76),cy=h*(.3+Math.random()*.4),rr=h*(.14+Math.random()*.26),g=x.createRadialGradient(cx,cy,0,cx,cy,rr);g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}});
  var nuvens=[],frente=new THREE.Vector3();
  for(var n=0;n<9;n++){var veu=n>6,s=new THREE.Sprite(new THREE.SpriteMaterial({map:texNuvem,color:veu?0x8c8f9a:(n%2?0x17181d:0x0e0f13),transparent:true,opacity:veu?.05:.4+.2*Math.random(),fog:false,depthWrite:false}));
    s.userData=veu?{az:(n-7.5)*.1,el:(n-7.5)*.03,v:.0036*(n%2?1:-1),esc:520,lim:.16}:{az:(Math.random()-.5)*.9,el:(Math.random()-.35)*.16,v:(.4+Math.random())*.0016*(n%2?1:-1),esc:1700+Math.random()*1700,lim:.6};
    s.renderOrder=veu?2:-1;cena.add(s);nuvens.push(s)}
  // telhados e torres
  lerGLB('modelos/skyline_praga.glb',{semTextura:true,semNormal:true,material:function(m){return new THREE.MeshBasicMaterial({color:m.name==='janela'?0xffa550:0x020203,side:THREE.DoubleSide})}})
    .then(function(gr){cena.add(gr);if(P)P.acordar()}).catch(function(e){console.warn('[site] telhados 3D não carregaram:',e.message)});
  // morcegos: instâncias em silhueta; três poses da mesma malha, misturadas no vértice
  var TORRE=new THREE.Vector3(-16.5,150,21.5),uMor={uT:{value:0},uP:{value:0},uTorre:{value:TORRE},uLua:{value:new THREE.Vector3()},uRaio:{value:105},uEsc:{value:6}};
  lerGLB('modelos/morcego_poses.glb',{semTextura:true}).then(function(gr){
    var ms=[];gr.traverse(function(o){if(o.isMesh)ms.push(o.geometry)});if(ms.length<3)return;
    var g=new THREE.InstancedBufferGeometry(),NM=window.innerWidth<700?70:150,sem=new Float32Array(NM*4);
    for(var k=0;k<sem.length;k++)sem[k]=Math.random();
    g.setIndex(ms[0].index);g.setAttribute('position',ms[1].attributes.position);g.setAttribute('pA',ms[0].attributes.position);g.setAttribute('pC',ms[2].attributes.position);
    g.setAttribute('sem',new THREE.InstancedBufferAttribute(sem,4));g.instanceCount=NM;
    var mat=new THREE.ShaderMaterial({uniforms:uMor,side:THREE.DoubleSide,fog:false,
      vertexShader:'attribute vec3 pA;attribute vec3 pC;attribute vec4 sem;uniform float uT,uP,uRaio,uEsc;uniform vec3 uTorre,uLua;'+
        'vec3 rota(float u){vec3 c=mix(uTorre,uLua,.45)+vec3((sem.x-.5)*300.,30.+sem.y*130.,(sem.z-.5)*220.);vec3 f=uLua+vec3(sem.z-.5,sem.w-.5,sem.x-.5)*uRaio*2.4;float v=1.-u;vec3 p=v*v*uTorre+2.*v*u*c+u*u*f;'+
        'float o=sin(u*3.14159);return p+vec3(sin(uT*.9+sem.x*40.+u*9.),cos(uT*1.1+sem.y*40.+u*7.),sin(uT*.7+sem.z*40.))*(6.+26.*o);}'+
        'void main(){float e=uP*2.5-sem.w*1.45;float u=clamp(e,0.,1.);u=u*u*(3.-2.*u)*(.6+.4*sem.y);u+=.012*sin(uT*.4+sem.x*20.)*step(.05,u);'+
        'float ronda=1.-smoothstep(0.,.1,u);float a=uT*(.5+.8*sem.x)*(sem.z>.5?1.:-1.)+sem.z*6.283;'+
        'vec3 orb=vec3(cos(a),.3*sin(a*1.7)+.5,sin(a))*(9.+26.*sem.y)*ronda;vec3 p0=rota(u)+orb;'+
        'vec3 t=normalize(rota(u+.012)-rota(u)+vec3(1e-4));vec3 to=vec3(-sin(a),0.,cos(a))*(sem.z>.5?1.:-1.);vec3 f=normalize(mix(t,to,ronda));'+
        'vec3 r=normalize(cross(vec3(0.,1.,0.),f));vec3 c=cross(f,r);'+
        'float w=sin(uT*(9.+5.*sem.x)+sem.z*30.);vec3 l=w<0.?mix(position,pA,-w):mix(position,pC,w);'+
        'float s=uEsc*(.75+.7*sem.y)*(1.+u*1.3)*smoothstep(-.66,-.46,e);vec3 mundo=p0+(r*l.x+c*l.y+f*l.z)*s;gl_Position=projectionMatrix*viewMatrix*vec4(mundo,1.);}',
      fragmentShader:'void main(){gl_FragColor=vec4(.006,.005,.009,1.);}'});
    var enx=new THREE.Mesh(g,mat);enx.frustumCulled=false;enx.renderOrder=1;cena.add(enx);if(P)P.acordar();
  }).catch(function(e){console.warn('[site] morcegos não carregaram:',e.message)});
  var alvo=0,p=CALMO?1:0,mx=0,mxs=0,G={};
  function geometria(){
    var asp=P.w/P.h; cam.aspect=asp; cam.fov=clamp(2*Math.atan(Math.tan(11.5*Math.PI/180)*Math.max(1,1.55/asp))*180/Math.PI,23,58); cam.updateProjectionMatrix();
    var v=cam.fov*Math.PI/180,hm=Math.atan(Math.tan(v/2)*asp);
    /* a ponta da torre fica a ~7,4 graus de elevação e ~3 à esquerda do eixo; a rolagem zero já a mostra, com a lua ao lado */
    var tEl=Math.atan2(TORRE.y-40,870-TORRE.z),tAz=Math.atan2(TORRE.x-30,870-TORRE.z);
    G.fim=.075*v;
    if(asp<1){G.luaEl=tEl+.11*v;G.luaAz=.36*hm;G.ini=tEl-.25*v;G.azIni=tAz+.22*hm} /* em pé: torre e lua acima do texto */
    else{G.luaEl=G.fim+.28*v;G.luaAz=.36*hm;G.ini=G.luaEl-.1*v;G.azIni=tAz-.24*hm}  /* deitado: torre à direita do logo, lua mais à direita */
  }
  function dir(az,el){return new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el))}
  var tmp=new THREE.Vector3(),lado=new THREE.Vector3(),cima=new THREE.Vector3(0,1,0);
  var P=palco3D(cv,function(dt,t){
    var rc=sec.getBoundingClientRect(),curso=rc.height-window.innerHeight;
    alvo=CALMO?1:sec._dz?sec._dz():clamp(-rc.top/Math.max(1,curso),0,1);
    p+=(alvo-p)*(1-Math.exp(-dt*4.5)); mxs+=(mx-mxs)*(1-Math.exp(-dt*3));
    var s=p*p*(3-2*p);
    cam.position.set(30+mxs*14,40,870-190*s);
    cam.lookAt(cam.position.clone().add(dir(G.azIni*(1-s)+mxs*.012,G.ini+(G.fim-G.ini)*s)));
    ceu.position.copy(cam.position);estrelas.position.copy(cam.position);
    var dl=dir(G.luaAz,G.luaEl);
    luaEixo.position.copy(cam.position).addScaledVector(dl,DLUA);luaEixo.lookAt(cam.position);
    halo.position.copy(luaEixo.position);halo.scale.setScalar(RLUA*2*5);
    /* sol atrás e à direita de quem olha: lua quase cheia, com a borda esquerda caindo na sombra */
    lado.crossVectors(dl,cima).normalize();tmp.copy(dl).multiplyScalar(-1).addScaledVector(lado,.36).addScaledVector(cima,.14).normalize();
    sol.position.copy(luaEixo.position).addScaledVector(tmp,1000);sol.target.position.copy(luaEixo.position);
    cam.getWorldDirection(frente);var zLua=Math.max(1000,DLUA*dl.dot(frente));
    nuvens.forEach(function(nv){var u=nv.userData;if(!CALMO)u.az+=u.v*dt;if(u.az>u.lim)u.az=-u.lim;if(u.az<-u.lim)u.az=u.lim;
      /* BUG DA LUA (causa real, rodada de acabamento): a nuvem é um plano virado para a câmera; a 5600 fixos ele CORTAVA a esfera da lua quando a lua estava longe do centro da tela
         (rolagem 0) e a interseção aparecia como um disco de borda dura. Agora a profundidade da nuvem acompanha a da lua: as escuras sempre atrás, os dois véus sempre na frente. */
      var dc=dir(G.luaAz+u.az,G.luaEl+u.el),dist=(zLua+(nv.renderOrder===2?-420:420))/Math.max(.3,dc.dot(frente)),kd=dist/5600;
      nv.position.copy(cam.position).addScaledVector(dc,dist);nv.scale.set(u.esc*1.9*kd,u.esc*.62*kd,1)});
    tmp.copy(luaEixo.position).project(cam);window.__dzLua=[tmp.x*.5+.5,.5-tmp.y*.5,RLUA/DLUA/Math.tan(cam.fov*Math.PI/360)*.5];uMor.uT.value=CALMO?7.3:t;uMor.uP.value=p;uMor.uLua.value.copy(cam.position).addScaledVector(dl,1750);
    P.r.render(cena,cam);
  });
  if(!P){cv.remove();return}
  P.aoMedir=geometria; P.medir();
  P.r.setClearColor(0x030304,1);
  window.addEventListener('pointermove',function(e){mx=e.clientX/window.innerWidth*2-1},{passive:true});
}

/* ---------- 02 · a segunda revoada: os mesmos morcegos cruzam o quadro em espiral e vão descobrindo o texto ---------- */
function abrirRevoada(D){
  var U=D.universo||{},R4=U.rodada4||{},sec=$('#revoada'),cv=$('#gl-revoada');
  var a=String(U.a_ideia||''),k=a.indexOf('. '),resto=k>0?a.slice(k+2):'',dp=resto.split(':'),tit=dp[0].trim(),sub=(dp[1]||'').split(',')[0].trim();
  if(tit&&tit.length<40){var pal=tit.split(' '),ult=pal.pop();$('#rev-tit').innerHTML=esc(pal.join(' '))+' <em>'+esc(ult)+'</em>'}
  $('#rev-sub').textContent=sub?sub.charAt(0).toUpperCase()+sub.slice(1)+'.':'';
  if(R4.frase_lateral)$('#rev-lado').textContent=R4.frase_lateral;
  var linhas=$$('.rv',sec),pAt=PRESO?0:1,P=null;
  function texto(p){pAt=p;linhas.forEach(function(el){var i=+el.style.getPropertyValue('--i');el.style.setProperty('--r',clamp((p-.1-i*.16)/.2,0,1).toFixed(3))});if(P)P.acordar()}
  if(window.THREE){
    var cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,1,4000);cam.position.set(0,0,520);
    var uM={uT:{value:0},uP:{value:PRESO?0:.5},uEsc:{value:24},uW:{value:300}};
    lerGLB('modelos/morcego_poses.glb',{semTextura:true}).then(function(gr){
      var ms=[];gr.traverse(function(o){if(o.isMesh)ms.push(o.geometry)});if(ms.length<3)return;
      var g=new THREE.InstancedBufferGeometry(),NM=window.innerWidth<700?64:170,sem=new Float32Array(NM*4);
      for(var q=0;q<sem.length;q++)sem[q]=Math.random();
      g.setIndex(ms[0].index);g.setAttribute('position',ms[1].attributes.position);g.setAttribute('pA',ms[0].attributes.position);g.setAttribute('pC',ms[2].attributes.position);
      g.setAttribute('sem',new THREE.InstancedBufferAttribute(sem,4));g.instanceCount=NM;
      /* outro movimento: em vez de subir da torre à lua, a revoada atravessa a tela numa onda, girando em espiral em volta do próprio eixo */
      var mat=new THREE.ShaderMaterial({uniforms:uM,side:THREE.DoubleSide,
        vertexShader:'attribute vec3 pA;attribute vec3 pC;attribute vec4 sem;uniform float uT,uP,uEsc,uW;'+
          'vec3 rota(float u){float ang=u*11.+sem.x*6.283+uT*.25;float m=clamp(u,0.,1.);float r=(22.+150.*sem.y)*(.4+.6*sin(m*3.14159));'+
          'return vec3(mix(-uW,uW,u),sin(u*7.85+.6)*76.+cos(ang)*r*.8,sin(ang)*r*1.5);}'+
          'void main(){float u=uP*1.9-.3-sem.w*.6+.012*sin(uT*.5+sem.x*20.);vec3 p0=rota(u);'+
          'vec3 f=normalize(rota(u+.012)-p0+vec3(1e-4));vec3 r=normalize(cross(vec3(0.,1.,0.),f));vec3 c=cross(f,r);'+
          'float w=sin(uT*(9.+5.*sem.x)+sem.z*30.);vec3 l=w<0.?mix(position,pA,-w):mix(position,pC,w);'+
          'float s=uEsc*(.6+.9*sem.z);vec3 mundo=p0+(r*l.x+c*l.y+f*l.z)*s;gl_Position=projectionMatrix*viewMatrix*vec4(mundo,1.);}',
        fragmentShader:'void main(){gl_FragColor=vec4(.008,.006,.01,1.);}'});
      var enx=new THREE.Mesh(g,mat);enx.frustumCulled=false;cena.add(enx);if(P)P.acordar();
    }).catch(function(e){console.warn('[site] revoada não carregou:',e.message)});
    P=palco3D(cv,function(dt,t){
      uM.uT.value=CALMO?3.1:t;
      if(CALMO)uM.uP.value=.5;else if(PRESO){uM.uP.value+=(pAt-uM.uP.value)*(1-Math.exp(-dt*5))}else uM.uP.value=(t*.055)%1;
      P.r.render(cena,cam)},{alfa:true});
    if(P){P.r.setClearColor(0,0);P.aoMedir=function(){cam.aspect=P.w/P.h;cam.updateProjectionMatrix();uM.uW.value=169*cam.aspect*1.3}}else cv.remove();
  }else cv.remove();
  fluxo(sec,texto);
}

/* ---------- a Cria da Aurora: rosto recortado. Com a imagem do Gemini (site.json -> cria) usa a foto; sem ela, o rosto na sombra desenhado aqui ---------- */
var ROSTO_N=0;
function rostoCria(el,S){
  if(!el)return;
  var C=(S||{}).cria||{},o=C.olhos||[[39,43],[61,43]];
  if(C.rosto){
    var pint=function(cor){return 'background:radial-gradient(circle at '+o[0][0]+'% '+o[0][1]+'%,'+cor+' 0,transparent 6%),radial-gradient(circle at '+o[1][0]+'% '+o[1][1]+'%,'+cor+' 0,transparent 6%)'};
    el.classList.add('foto');
    el.innerHTML='<img src="'+esc(C.rosto)+'" alt="">'+(C.brasa?'<img class="cr-brasa" src="'+esc(C.brasa)+'" alt="">':'<i class="cr-brasa" style="'+pint('rgba(0,229,255,.95)')+'"></i>')+
      (C.branco?'<img class="cr-branco" src="'+esc(C.branco)+'" alt="">':'<i class="cr-branco" style="'+pint('#fff')+'"></i>');
    return;
  }
  var n=++ROSTO_N,AM='M142 218c10-13 34-15 46-1-12 9-34 10-46 1z',AD='M258 218c-10-13-34-15-46-1 12 9 34 10 46 1z',
    CAB='M116 194c-2-64 26-108 84-108s86 44 84 108c-2 62-28 122-84 146-56-24-82-84-84-146z',OMB='M0 500C8 430 70 402 150 384M250 384c80 18 142 46 150 116';
  el.innerHTML=('<svg viewBox="0 0 400 500" aria-hidden="true"><defs>'+
    '<linearGradient id="@v" gradientUnits="userSpaceOnUse" x1="0" x2="400" y1="0" y2="0"><stop offset=".02" stop-color="#ff2d3a"/><stop offset=".4" stop-color="#ff2d3a" stop-opacity="0"/><stop offset=".62" stop-color="#9bb9de" stop-opacity="0"/><stop offset=".98" stop-color="#9bb9de"/></linearGradient>'+
    '<radialGradient id="@p" cx=".5" cy=".4" r=".62"><stop offset="0" stop-color="#1d1c22"/><stop offset=".7" stop-color="#0d0d11"/><stop offset="1" stop-color="#060608"/></radialGradient>'+
    '<radialGradient id="@l" cx=".1" cy=".5" r=".6"><stop offset="0" stop-color="#ff2d3a" stop-opacity=".34"/><stop offset="1" stop-color="#ff2d3a" stop-opacity="0"/></radialGradient>'+
    '<radialGradient id="@f" cx=".92" cy=".46" r=".5"><stop offset="0" stop-color="#9bb9de" stop-opacity=".3"/><stop offset="1" stop-color="#9bb9de" stop-opacity="0"/></radialGradient>'+
    '<radialGradient id="@c"><stop offset="0" stop-color="#d6fbff"/><stop offset=".22" stop-color="#00e5ff"/><stop offset="1" stop-color="#00e5ff" stop-opacity="0"/></radialGradient>'+
    '<radialGradient id="@w"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#dff" stop-opacity="0"/></radialGradient>'+
    '<filter id="@b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter></defs>'+
    '<path fill="#050506" d="M0 500C8 430 70 402 150 384l22-18h56l22 18c80 18 142 46 150 116z"/>'+
    '<path fill="#0b0b0e" d="M168 316h64v64l-32 28-32-28z"/>'+
    '<path fill="#08080a" d="M150 384l-8-50 30 34 28 36 28-36 30-34-8 50-26 44h-48z"/>'+
    '<path fill="url(#@p)" d="'+CAB+'"/><path fill="url(#@l)" d="'+CAB+'"/><path fill="url(#@f)" d="'+CAB+'"/>'+
    '<path fill="#060608" d="M110 214c-14-76 12-150 90-154 80-4 106 70 90 154-4-38-16-64-34-80-10 16-32 26-58 26 8-8 12-17 12-26-22 22-52 32-80 32 6-6 10-13 12-21-18 13-26 37-32 69z"/>'+
    '<g fill="none" stroke="#dfe6f2" stroke-linecap="round" stroke-width="1.4" opacity=".16"><path d="M150 96c-14 14-24 36-28 62M176 76c-10 12-16 26-18 42M226 74c12 10 20 24 24 40M252 96c12 14 20 34 24 58"/></g>'+
    '<g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2"><path opacity=".08" d="M200 200c-3 30-8 46-12 58 6 7 18 7 24 0"/><path opacity=".1" d="M178 298c14-5 30-5 44 0"/><path opacity=".06" d="M136 198c14-12 38-14 54-4M210 194c16-10 40-8 54 4"/><path opacity=".05" d="M186 314c9 3 19 3 28 0"/></g>'+
    '<g fill="none" stroke="url(#@v)" stroke-width="7" filter="url(#@b)"><path d="'+CAB+'"/><path d="'+OMB+'"/></g>'+
    '<g fill="none" stroke="url(#@v)" stroke-width="1.8"><path d="'+CAB+'"/><path d="'+OMB+'"/></g>'+
    '<g fill="#020203"><path d="'+AM+'"/><path d="'+AD+'"/></g><g fill="#27414a"><circle cx="165" cy="216" r="6.5"/><circle cx="235" cy="216" r="6.5"/></g><g fill="#fff" opacity=".5"><circle cx="167.5" cy="213.5" r="1.4"/><circle cx="237.5" cy="213.5" r="1.4"/></g>'+
    '<g class="cr-brasa"><circle cx="165" cy="216" r="40" fill="url(#@c)" opacity=".62"/><circle cx="235" cy="216" r="40" fill="url(#@c)" opacity=".62"/><g fill="#00e5ff"><path d="'+AM+'"/><path d="'+AD+'"/></g><g fill="#eaffff"><circle cx="165" cy="216" r="4.6"/><circle cx="235" cy="216" r="4.6"/></g></g>'+
    '<g class="cr-branco"><circle cx="165" cy="216" r="62" fill="url(#@w)" opacity=".7"/><circle cx="235" cy="216" r="62" fill="url(#@w)" opacity=".7"/><g fill="#fff"><path d="'+AM+'"/><path d="'+AD+'"/></g></g>'+
    '</svg>').replace(/@/g,'cr'+n);
}
function abrirCria(D,S){
  var R4=(D.universo||{}).rodada4||{},el=$('#cria-rosto'),leis=R4.leis||[];
  rostoCria(el,S);rostoCria($('#sent-rosto'),S);estudioCria(el,S);
  if((R4.cria_box||{}).texto)$('#cria blockquote').textContent=R4.cria_box.texto;
  if(leis.length)$('#leis').innerHTML=leis.map(function(l){return '<article class="lei-'+esc(l.id)+'"><i class="lei-ico" style="--r:url('+esc(l.icone)+')" aria-hidden="true"></i><h3><small>'+esc(l.rotulo)+'</small>'+esc(l.titulo)+'</h3><p>'+esc(l.texto)+'</p></article>'}).join('');
  /* os olhos acendem conforme o rosto sobe na tela */
  var raf=0;
  function medir(){raf=0;var r=el.getBoundingClientRect(),h=window.innerHeight;el.style.setProperty('--brilho',(CALMO?1:clamp((h*.94-r.top)/(h*.6),0,1)).toFixed(3))}
  window.addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(medir)},{passive:true});medir();
}
/* ---------- rodada 10 · o estúdio da Cria: o mesmo quadro do retrato vira espelho. Rosto e Cabelo trocam a foto (img/cria/rostos.json,
   rostos do Gemini); Olhos, Maquiagem, Tatuagem e Acessórios são camadas SVG ancoradas nos pontos medidos de cada foto, cada uma com o
   modo de mistura que a assenta na pele (color na íris, multiply na tinta, screen na luz, soft-light na palidez). As fotos novas são
   alinhadas aos olhos do retrato original por translação e escala, então trocar de rosto é um crossfade de 350 ms e as camadas
   deslizam junto (transição no transform de cada grupo). Os pontos do retrato original foram medidos à mão nesta rodada
   (cria_rosto.jpg 928 x 1152). A boca de rostos.json caía no queixo em 5 fotos:
   aqui vale a fenda remedida (perfil de luminância abaixo do nariz; 5 conferidas e corrigidas a olho em folha_boca.jpg) ---------- */
var CRIA_PONTOS={olho_e:[40.1,37.9],olho_d:[61.5,37.9],iris:2.02,sobrancelha_e:[40.1,34.1],sobrancelha_d:[61.5,34.1],testa:[50.6,27.5],nariz:[51,50.4],
  boca:[51.1,57.8],bochecha_e:[37,47.5],bochecha_d:[65.5,47.5],orelha_e:[28,45],orelha_d:[74,45],
  /* acabamento (20/11): pontos de joia e de pescoço marcados a olho sobre grade de 1% */
  manual:true,lobulo_e:[28,48.5],lobulo_d:[73.5,48.5],queixo:[50.5,68.3],pescoco:[50.5,77],septo:[51,51.5],sobr_ext_e:[32,34],sobr_ext_d:[69.5,33.5],labio_inf:[51.5,59.8]};
var PTS_MANUAIS=['lobulo_e','lobulo_d','queixo','pescoco','septo','sobr_ext_e','sobr_ext_d','labio_inf'];
var CRIA_BOCA={r01_curto:61.5,r01_trancas:61.5,r02_curto:62.19,r02_longo:62.11,r03_moicano:62.03,r03_ondulado:62.9,r04_cachos:61,r04_raspado:61.6,
  r05_longo:62.58,r05_moicano:62.58,r06_cachos:62.73,r06_raspado_lateral:62.73,r07_longo:60.78};
function estudioCria(el,S){
  var box=$('#cria-estudio'),C=(S||{}).cria||{};
  if(!el||!box||!C.rosto||!window.Promise)return;
  var OLHOS=[['natural','Natural',''],['sonar','Branco do sonar','#ffffff'],['vermelho','Vermelho','#ff1f2e'],['ambar','Âmbar','#ffad2e'],['azul','Azul','#3d9bff'],
    ['verde','Verde','#3fe08a'],['violeta','Violeta','#a75cff'],['hetero','Heterocromia','']];
  /* concordância no aria-label: "olhos vermelhos", não "olhos vermelho" */
  var OLHOS_PL={natural:'olhos naturais',sonar:'olhos brancos do sonar',vermelho:'olhos vermelhos',ambar:'olhos cor de âmbar',azul:'olhos azuis',verde:'olhos verdes',violeta:'olhos violeta',hetero:'olhos em heterocromia'};
  var GRUPOS={maq:[['sombra','Sombra esfumada'],['delineado','Delineado'],['batom','Batom escuro'],['palidez','Palidez'],['sangue','Lágrima de sangue']],
    tat:[['testa','Runas na testa'],['bochecha','Runa na bochecha'],['pescoco','Runas no pescoço'],['lagrima','Lágrima'],['tribal','Linhas tribais'],['sigilo','Sigilo da Trégua']],
    ace:[['septo','Septo'],['sobrancelha','Sobrancelha'],['labio','Lábio'],['argolas','Argolas'],['corrente','Corrente de orelha'],['lente','Lente de vigia'],['gargantilha','Gargantilha']]};
  var ABAS=[['rosto','Rosto'],['cabelo','Cabelo'],['olhos','Olhos'],['maq','Maquiagem'],['tat','Tatuagem'],['ace','Acessórios']];
  var ROS=[{id:'cria',descricao:'a Cria da Aurora, o retrato original',cabelos:[{id:'original',nome:'original',pontos:CRIA_PONTOS}]}];
  var E={r:0,c:0,olhos:'natural',maq:{},tat:{},ace:{}},aba='olhos',mexeu=false,ciclo=0,vis=false,lado=0,MO=[50.8,37.9],dO=21.4;

  /* ---- as camadas: uma foto nova (duas imagens para o crossfade) e cinco SVG, um por modo de mistura ---- */
  var base=document.createElement('div');base.className='cr-base';base.setAttribute('aria-hidden','true');base.innerHTML='<img alt="" decoding="async"><img alt="" decoding="async">';
  el.appendChild(base);var IM=$$('img',base);
  var AL='M-20 .5Q-9-9.5 1-8.6Q12-7.8 19-1Q9 7.6-1 7.6Q-12 7.6-20 .5Z';
  function G(k,a,dentro,esp){return '<g class="cf cf-'+k+'" data-k="'+k+'" data-a="'+a+'"'+(esp?' data-m="1"':'')+'>'+dentro+'</g>'}
  function dois(k,dentroE,dentroD){return G(k,'olho_e',dentroE)+G(k,'olho_d',dentroD==null?dentroE:dentroD,1)}
  var RUNA=['M0-8V8M-5-6L0-1L5-6','M-4-8L3 0L-4 8M4-8V8','M0-9L-5 0L0 9L5 0ZM0-4V4','M0-8V8M0-2L5-7M0 3L-5-2','M-5-8L5 8M-5 8L5-8M-6 0H-2M2 0H6'];
  function runas(lista,dx,esc){return lista.map(function(r,i){return '<path transform="translate('+((i-(lista.length-1)/2)*dx)+' 0) scale('+esc+')" d="'+RUNA[r]+'"/>'}).join('')}
  var TINTA='fill="none" stroke="#120c0e" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"',BRASA='fill="none" stroke="#ff2d3a" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
  var T_TESTA=runas([0,2,3],13,.9),T_BOCH=runas([2],0,1)+'<circle cx="0" cy="12" r=".9"/><circle cx="0" cy="-12" r=".9"/>',T_PESC=runas([4,1,0,3],12,.75),
    T_SIG='<circle r="8"/><path d="M0-5C3-1 4 2 0 5C-4 2-3-1 0-5ZM-8 0H-12M8 0H12M0-8V-12M0 8V12M-2.5 1.5L-1.2 4.5M2.5 1.5L1.2 4.5"/>',
    T_TRIB='<path d="M-29-26C-42-4-39 20-21 40C-33 20-35-2-29-26ZM-37-12C-45 4-44 16-37 28C-40 16-40 4-37-12Z" fill="#120c0e" stroke="none"/>',
    T_LAG='<path d="M-14 13C-10 18-9 22-14 24.5C-19 22-18 18-14 13Z"/>';
  var VB='viewBox="0 0 1000 1250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"';
  el.insertAdjacentHTML('beforeend',
    '<svg class="cr-cam cr-suave" '+VB+'>'+G('palidez','nariz','<ellipse cx="0" cy="-30" rx="58" ry="78" fill="#fff" filter="url(#ce-b14)" opacity=".75"/>')+'</svg>'+
    '<svg class="cr-cam cr-tinta" '+VB+'><defs>'+
      '<clipPath id="ce-abre"><path d="'+AL+'"/></clipPath>'+
      ['1','2.5','5','14'].map(function(b){return '<filter id="ce-b'+b.replace('.','')+'" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="'+b+'"/></filter>'}).join('')+
      '<radialGradient id="ce-gc"><stop offset="0" stop-color="#bff8ff"/><stop offset=".25" stop-color="#00e5ff" stop-opacity=".8"/><stop offset="1" stop-color="#00e5ff" stop-opacity="0"/></radialGradient>'+
      '<radialGradient id="ce-gb"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#dff" stop-opacity="0"/></radialGradient>'+
      '<radialGradient id="ce-ge"><stop offset="0" style="stop-color:var(--ie)" stop-opacity=".9"/><stop offset="1" style="stop-color:var(--ie)" stop-opacity="0"/></radialGradient>'+
      '<radialGradient id="ce-gd"><stop offset="0" style="stop-color:var(--id)" stop-opacity=".9"/><stop offset="1" style="stop-color:var(--id)" stop-opacity="0"/></radialGradient>'+
      '<radialGradient id="ce-gv" cx=".35" cy=".3"><stop offset="0" stop-color="#ffd6da" stop-opacity=".7"/><stop offset=".5" stop-color="#ff2d3a" stop-opacity=".22"/><stop offset="1" stop-color="#ff2d3a" stop-opacity=".05"/></radialGradient>'+
      '<linearGradient id="ce-met" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f7fa"/><stop offset=".45" stop-color="#9aa0aa"/><stop offset=".55" stop-color="#e6e8ee"/><stop offset="1" stop-color="#3b3e46"/></linearGradient>'+
      '<filter id="ce-som" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx=".3" dy=".9" stdDeviation=".7" flood-color="#000" flood-opacity=".75"/></filter></defs>'+
      dois('sombra','<ellipse cx="-1" cy="-6.5" rx="25" ry="11" fill="#3a1020" filter="url(#ce-b5)" opacity=".9"/>')+
      dois('delineado','<path d="M18-1Q4-11.5-19-2.5L-31-10L-19.5 1Q2-8.5 18 .6Z" fill="#070405"/>')+
      G('batom','boca','<g filter="url(#ce-b1)" fill="#3b0614" opacity=".88"><path d="M-40 0Q-22-7-6-6.5Q0-4 6-6.5Q22-7 40 0Q0 3-40 0Z"/><path d="M-40 0Q0 3 40 0Q26 15 0 16Q-26 15-40 0Z"/></g>')+
      G('t-testa','testa','<g '+TINTA+'>'+T_TESTA+'</g>')+G('t-bochecha','bochecha_d','<g '+TINTA+'>'+T_BOCH+'</g>')+G('t-pescoco','pescoco','<g '+TINTA+'>'+T_PESC+'</g>')+
      G('t-lagrima','olho_e','<g '+TINTA+'>'+T_LAG+'</g>')+G('t-tribal','olho_e','<g opacity=".85">'+T_TRIB+'</g>')+G('t-sigilo','bochecha_e','<g '+TINTA+'>'+T_SIG+'</g>')+
    '</svg>'+
    '<svg class="cr-cam cr-iris" '+VB+'>'+G('iris','olho_e','<circle r="9.6" clip-path="url(#ce-abre)" style="fill:var(--ie)"/>')+G('iris','olho_d','<circle r="9.6" clip-path="url(#ce-abre)" style="fill:var(--id)"/>',1)+'</svg>'+
    '<svg class="cr-cam cr-luz" '+VB+'>'+
      dois('brilho','<circle r="26" fill="url(#ce-gc)"/>')+
      G('cor','olho_e','<circle r="9" clip-path="url(#ce-abre)" style="fill:var(--ie)" opacity=".4"/><circle r="22" fill="url(#ce-ge)" opacity=".4"/>')+G('cor','olho_d','<circle r="9" clip-path="url(#ce-abre)" style="fill:var(--id)" opacity=".4"/><circle r="22" fill="url(#ce-gd)" opacity=".4"/>',1)+
      dois('sonar','<path d="'+AL+'" fill="#fff" filter="url(#ce-b1)"/><circle r="36" fill="url(#ce-gb)" opacity=".75"/>')+
      G('palidez','nariz','<ellipse cx="0" cy="-30" rx="56" ry="76" fill="#8fa6bd" filter="url(#ce-b14)" opacity=".16"/>')+
      G('t-testa','testa','<g class="pulsa" '+BRASA+'>'+T_TESTA+'</g>')+G('t-bochecha','bochecha_d','<g class="pulsa" '+BRASA+'>'+T_BOCH+'</g>')+G('t-pescoco','pescoco','<g class="pulsa" '+BRASA+'>'+T_PESC+'</g>')+
      G('t-sigilo','bochecha_e','<g class="pulsa" '+BRASA+'>'+T_SIG+'</g>')+
      G('lente','olho_e','<circle r="14.5" fill="url(#ce-gv)"/>')+
    '</svg>'+
    '<svg class="cr-cam cr-metal" '+VB+'>'+
      G('sangue','olho_d','<path class="esc" d="M3 8C4 17 1 25 3 34C4.5 41 2 47 3.5 54" fill="none" stroke="#7a000d" stroke-width="2.4" stroke-linecap="round" pathLength="100"/><circle class="gota" cx="3.5" cy="56.5" r="2.5" fill="#6a0009"/><path d="M3.8 11C4.3 18 2.2 26 3.5 33" fill="none" stroke="#ff7080" stroke-width=".5" opacity=".55"/>',1)+
      '<g filter="url(#ce-som)">'+
      G('septo','septo','<path d="M-4.4-1A4.8 4.8 0 1 0 4.4-1" fill="none" stroke="url(#ce-met)" stroke-width="1.7"/><circle cx="-4.4" cy="-1" r="1.2" fill="url(#ce-met)"/><circle cx="4.4" cy="-1" r="1.2" fill="url(#ce-met)"/><circle class="bri" cx="-1.5" cy="5.2" r=".8" fill="#fff"/>')+
      G('sobrancelha','sobr_ext_d','<circle cx="-9" cy="-5" r="1.7" fill="url(#ce-met)"/><circle cx="-7" cy="4" r="1.7" fill="url(#ce-met)"/><circle class="bri" cx="-9.6" cy="-5.6" r=".55" fill="#fff"/>')+
      G('labio','labio_inf','<path d="M-14.5 1A4.4 4.4 0 1 0 -8.1 1.9" fill="none" stroke="url(#ce-met)" stroke-width="1.6"/><circle class="bri" cx="-12" cy="8.9" r=".6" fill="#fff"/>')+
      G('argolas','lobulo_e','<circle cx="0" cy="5.5" r="6.5" fill="none" stroke="url(#ce-met)" stroke-width="1.8"/><circle class="bri" cx="-4.6" cy="9" r=".8" fill="#fff"/>')+
      G('argolas','lobulo_d','<circle cx="0" cy="5.5" r="6.5" fill="none" stroke="url(#ce-met)" stroke-width="1.8"/><circle class="bri" cx="-4.6" cy="9" r=".8" fill="#fff"/>',1)+
      G('corrente','lobulo_d','<path d="M0 0C-7-6-9-20-6-31C-4-38-2-43-3-48" fill="none" stroke="url(#ce-met)" stroke-width="1.3" stroke-dasharray="1.6 1.1"/><circle cx="0" cy="0" r="1.8" fill="url(#ce-met)"/><circle cx="-3" cy="-48" r="1.6" fill="url(#ce-met)"/><circle class="bri" cx="-7.5" cy="-16" r=".7" fill="#fff"/>',1)+
      G('lente','olho_e','<circle r="15" fill="none" stroke="#1b1d22" stroke-width="2.8"/><circle r="15" fill="none" stroke="url(#ce-met)" stroke-width=".8"/><path d="M-15 0L-42 3" stroke="#1b1d22" stroke-width="2"/><g stroke="#ff2d3a" stroke-width=".7"><path d="M0-12V-8M0 8V12M-12 0H-8M8 0H12"/></g><circle cx="10" cy="-10" r="1.3" fill="#ff2d3a" class="bri"/>')+
      G('gargantilha','pescoco','<path d="M-36-4Q0 6 36-4L36 3Q0 13-36 3Z" fill="#0c0c0f" stroke="#3a3a42" stroke-width=".6"/><circle cx="0" cy="13" r="3.2" fill="none" stroke="url(#ce-met)" stroke-width="1.4"/><path d="M0 16L-2 21L0 24L2 21Z" fill="#a90d19"/><circle class="bri" cx="-1.2" cy="11.4" r=".6" fill="#fff"/>')+
      '</g></svg>');
  var GS=$$('.cr-cam .cf',el);

  /* ---- pontos: o original como medido; as fotos novas trazidas para o espaço do original (mesmo centro e mesma distância dos olhos) ---- */
  function pontos(ri,ci){
    var cab=ROS[ri].cabelos[ci],p=cab.pontos||{},q={};
    if(ri===0){for(var k in p)q[k]=p[k];q.tr=null}else{
      var mi=[(p.olho_e[0]+p.olho_d[0])/2,(p.olho_e[1]+p.olho_d[1])/2],s=dO/Math.max(1,p.olho_d[0]-p.olho_e[0]),nome=(cab.arquivo||'').split('/').pop().replace(/\.\w+$/,'');
      var f=function(v){return [MO[0]+(v[0]-mi[0])*s,MO[1]+(v[1]-mi[1])*s]};
      ['olho_e','olho_d','sobrancelha_e','sobrancelha_d','testa','nariz','boca','bochecha_e','bochecha_d','orelha_e','orelha_d'].concat(PTS_MANUAIS).forEach(function(k){if(p[k])q[k]=f(p[k])});
      if(CRIA_BOCA[nome])q.boca=f([p.boca?p.boca[0]:50,CRIA_BOCA[nome]]);
      q.tr={mi:mi,s:s};
    }
    /* ponto manual (marcado a olho, rostos.json "manual") vence o estimado; sem ele, a estimativa antiga com o mesmo deslocamento do desenho de antes */
    var oy=(q.olho_e[1]+q.olho_d[1])/2,bo=q.boca[1]-oy,dd=q.olho_d[0]-q.olho_e[0],ux=dd/100,uy=dd*.8/100;
    if(!q.pescoco)q.pescoco=[q.boca[0],q.boca[1]+bo*.72+15*uy];
    if(!q.septo&&q.nariz)q.septo=[q.nariz[0],q.nariz[1]+4.2*uy];
    if(!q.labio_inf)q.labio_inf=[q.boca[0],q.boca[1]+4.5*uy];
    if(!q.sobr_ext_d&&q.sobrancelha_d)q.sobr_ext_d=[q.sobrancelha_d[0]+25*ux,q.sobrancelha_d[1]];
    ['e','d'].forEach(function(l){var o=q['orelha_'+l];if(!q['lobulo_'+l]&&o)q['lobulo_'+l]=[o[0],o[1]+20*uy];
      /* cabelo cobre a orelha: nenhum acessório de orelha daquele lado */
      if(p['orelha_coberta_'+l])delete q['lobulo_'+l]});
    /* franja sobre a testa (rostos.json testa_coberta): a tatuagem da testa não é desenhada sobre o cabelo */
    if(p.testa_coberta)delete q.testa;
    q.d=dd;q.ang=Math.atan2((q.olho_d[1]-q.olho_e[1])*12.5,dd*10)*180/Math.PI;return q;
  }
  function posicionar(P){
    /* escala pela distância entre os olhos daquele retrato e inclinação pela linha dos olhos; sem âncora (orelha coberta), a camada some */
    var u=P.d/10,rot=Math.abs(P.ang||0)>.05?' rotate('+P.ang.toFixed(2)+'deg)':'';
    GS.forEach(function(g){var pt=P[g.getAttribute('data-a')];g.classList.toggle('sem',!pt);if(!pt)return;var m=g.hasAttribute('data-m')?-1:1;
      g.style.transform='translate('+(pt[0]*10).toFixed(1)+'px,'+(pt[1]*12.5).toFixed(1)+'px)'+rot+' scale('+(u*m).toFixed(3)+','+u.toFixed(3)+')'});
  }
  /* ---- estado -> camadas ---- */
  var aplicadoR=-1,aplicadoC=-1,fila=0;
  function trocarFoto(cb){
    if(E.r===aplicadoR&&E.c===aplicadoC){cb&&cb();return}
    aplicadoR=E.r;aplicadoC=E.c;var P=pontos(E.r,E.c),meu=++fila;
    if(E.r===0){el.classList.remove('cr-novo');posicionar(P);cb&&cb();return}
    var cab=ROS[E.r].cabelos[E.c],prox=IM[lado^1],t=P.tr;
    prox.style.transformOrigin=t.mi[0]+'% '+t.mi[1]+'%';prox.style.transform='translate('+(MO[0]-t.mi[0]).toFixed(2)+'%,'+(MO[1]-t.mi[1]).toFixed(2)+'%) scale('+t.s.toFixed(4)+')';
    var pronto=function(){if(meu!==fila)return;lado^=1;IM[lado].classList.add('on');IM[lado^1].classList.remove('on');el.classList.add('cr-novo');posicionar(P);cb&&cb()};
    if(prox.getAttribute('src')===cab.arquivo){pronto();return}
    prox.src=cab.arquivo;(prox.decode?prox.decode():Promise.resolve()).then(pronto,pronto);
  }
  function cor(k){for(var i=0;i<OLHOS.length;i++)if(OLHOS[i][0]===k)return OLHOS[i];return OLHOS[0]}
  function aplicar(){
    trocarFoto();
    var o=E.olhos,ie=cor(o)[2],id=ie;if(o==='hetero'){ie='#3d9bff';id='#ffad2e'}
    el.style.setProperty('--ie',ie||'transparent');el.style.setProperty('--id',id||'transparent');
    el.style.setProperty('--branco',o==='sonar'&&E.r===0?1:0);
    var liga={};
    if(o==='natural'&&E.r!==0)liga.brilho=1;
    if(o==='sonar'&&E.r!==0)liga.sonar=1;
    if(o!=='natural'&&o!=='sonar'){liga.iris=1;liga.cor=1}
    for(var k in E.maq)liga[k]=1;for(k in E.tat)liga['t-'+k]=1;for(k in E.ace)liga[k]=1;
    GS.forEach(function(g){g.classList.toggle('on',!!liga[g.getAttribute('data-k')])});
    /* pescoço não cabe no close de 1,55: a câmera recua só o necessário para ele entrar; orelhas pedem um pouco */
    el.style.setProperty('--zoom',(E.tat.pescoco||E.ace.gargantilha)?1.24:(E.ace.argolas||E.ace.corrente)?1.4:1.55);
    el.classList.toggle('cr-palida',!!E.maq.palidez);
    el.setAttribute('aria-label','A Cria da Aurora no espelho: '+ROS[E.r].descricao+', cabelo '+ROS[E.r].cabelos[E.c].nome+', '+(OLHOS_PL[o]||'olhos '+cor(o)[1].toLowerCase())+
      ['maq','tat','ace'].map(function(g){var l=GRUPOS[g].filter(function(x){return E[g][x[0]]}).map(function(x){return x[1].toLowerCase()});return l.length?'; '+l.join(', '):''}).join(''));
    pintarOps();
  }
  /* ---- a interface: abas (carrossel no celular), opções como botões com aria-pressed, Sortear e Voltar ao original ---- */
  box.innerHTML='<div class="ce-abas-w"><div class="ce-abas" role="tablist" aria-label="Mudar o rosto da Cria">'+ABAS.map(function(a){return '<button type="button" role="tab" id="ce-aba-'+a[0]+'" data-aba="'+a[0]+'" aria-controls="ce-painel" aria-selected="false" tabindex="-1">'+a[1]+'</button>'}).join('')+'</div>'+
    '<button type="button" class="ce-seta e" tabindex="-1" aria-hidden="true">‹</button><button type="button" class="ce-seta d" tabindex="-1" aria-hidden="true">›</button></div>'+
    '<div class="ce-painel" id="ce-painel" role="tabpanel"></div>'+
    '<div class="ce-acoes"><button type="button" class="botao fio p" data-acao="sortear">Sortear</button><button type="button" class="botao fio p" data-acao="original">Voltar ao original</button></div>'+
    '<p class="ce-sr" aria-live="polite" id="ce-aviso"></p>';
  box.hidden=false;
  var abasEl=$('.ce-abas',box),painel=$('#ce-painel'),aviso=$('#ce-aviso');
  /* acabamento: em qualquer largura em que as abas não cabem (1004 px escondia "Acessórios"), a borda que continua ganha degradê e seta */
  function bordasAbas(){var sw=abasEl.scrollWidth,cw=abasEl.clientWidth,sl=abasEl.scrollLeft;abasEl.classList.toggle('mais-d',sw-cw-sl>2);abasEl.classList.toggle('mais-e',sl>2)}
  var abasW=abasEl.parentNode;
  $$('.ce-seta',abasW).forEach(function(b){b.addEventListener('click',function(){abasEl.scrollBy({left:(b.classList.contains('d')?1:-1)*abasEl.clientWidth*.6,behavior:CALMO?'auto':'smooth'})})});
  var bordasAbas0=bordasAbas;bordasAbas=function(){bordasAbas0();abasW.classList.toggle('mais-d',abasEl.classList.contains('mais-d'));abasW.classList.toggle('mais-e',abasEl.classList.contains('mais-e'))};
  abasEl.addEventListener('scroll',bordasAbas,{passive:true});window.addEventListener('resize',bordasAbas);setTimeout(bordasAbas,0);
  function abasVisiveis(){return $$('button',abasEl).filter(function(b){return !b.hidden})}
  function ops(){
    if(aba==='rosto')return ROS.map(function(r,i){var c0=r.cabelos[0];return '<li><button type="button" class="ce-op ce-cara" data-op="r:'+i+'" aria-label="'+esc(r.descricao)+'" title="'+esc(r.descricao)+'" style="--th:url(\''+esc(i===0?C.rosto:c0.arquivo)+'\')"></button></li>'}).join('');
    if(aba==='cabelo')return ROS[E.r].cabelos.map(function(c,i){return '<li><button type="button" class="ce-op" data-op="c:'+i+'">'+esc(c.nome)+'</button></li>'}).join('');
    if(aba==='olhos')return OLHOS.map(function(o){return '<li><button type="button" class="ce-op" data-op="o:'+o[0]+'"><i class="sw" style="--sw:'+(o[0]==='hetero'?'linear-gradient(90deg,#3d9bff 50%,#ffad2e 50%)':o[2]||'radial-gradient(#3a4a52,#6a7d86)')+'"></i>'+o[1]+'</button></li>'}).join('');
    return GRUPOS[aba].map(function(x){return '<li><button type="button" class="ce-op" data-op="'+aba+':'+x[0]+'">'+x[1]+'</button></li>'}).join('');
  }
  function pintarOps(){$$('.ce-op',painel).forEach(function(b){var v=b.getAttribute('data-op').split(':'),on;
    on=v[0]==='r'?+v[1]===E.r:v[0]==='c'?+v[1]===E.c:v[0]==='o'?v[1]===E.olhos:!!E[v[0]][v[1]];b.setAttribute('aria-pressed',on?'true':'false')})}
  function mostrarAba(a,foco){aba=a;$$('button',abasEl).forEach(function(b){var on=b.getAttribute('data-aba')===a;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;if(on){if(foco)b.focus({preventScroll:true});var L=b.offsetLeft;if(L<abasEl.scrollLeft||L+b.offsetWidth>abasEl.scrollLeft+abasEl.clientWidth)abasEl.scrollLeft=Math.max(0,L-8)}});
    painel.setAttribute('aria-labelledby','ce-aba-'+a);painel.innerHTML='<ul class="ce-ops">'+ops()+'</ul>';pintarOps()}
  abasEl.addEventListener('click',function(e){var b=e.target.closest('[role=tab]');if(b)mostrarAba(b.getAttribute('data-aba'))});
  abasEl.addEventListener('keydown',function(e){var l=abasVisiveis(),i=l.indexOf(document.activeElement),n=-1;
    if(e.key==='ArrowRight')n=(i+1)%l.length;else if(e.key==='ArrowLeft')n=(i-1+l.length)%l.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=l.length-1;
    if(n<0)return;e.preventDefault();mostrarAba(l[n].getAttribute('data-aba'),true)});
  function anunciar(){aviso.textContent=el.getAttribute('aria-label')}
  painel.addEventListener('click',function(e){var b=e.target.closest('.ce-op');if(!b)return;parar();var v=b.getAttribute('data-op').split(':');
    if(v[0]==='r'){E.r=+v[1];E.c=0}else if(v[0]==='c')E.c=+v[1];else if(v[0]==='o')E.olhos=v[1];else{if(E[v[0]][v[1]])delete E[v[0]][v[1]];else E[v[0]][v[1]]=1}
    if(v[0]==='r'&&aba==='rosto')aplicar();else aplicar();anunciar();if(!CALMO&&Som.digitar)Som.digitar()});
  /* pré-carrega a foto quando o ponteiro ou o foco chegam na opção, não antes */
  painel.addEventListener('pointerover',function(e){var b=e.target.closest('[data-op^="r:"],[data-op^="c:"]');if(!b)return;var v=b.getAttribute('data-op').split(':'),c=v[0]==='r'?ROS[+v[1]].cabelos[0]:ROS[E.r].cabelos[+v[1]];if(c&&c.arquivo)(new Image()).src=c.arquivo});
  function sortear(){
    var r=Math.floor(Math.random()*ROS.length);E.r=r;E.c=Math.floor(Math.random()*ROS[r].cabelos.length);E.olhos=OLHOS[Math.floor(Math.random()*OLHOS.length)][0];
    ['maq','tat','ace'].forEach(function(g){E[g]={};var l=GRUPOS[g].slice().sort(function(){return Math.random()-.5}),n=Math.floor(Math.random()*3);for(var i=0;i<n;i++)E[g][l[i][0]]=1});
  }
  box.addEventListener('click',function(e){var b=e.target.closest('[data-acao]');if(!b)return;parar();
    if(b.getAttribute('data-acao')==='sortear')sortear();else E={r:0,c:0,olhos:'natural',maq:{},tat:{},ace:{}};
    if(aba==='cabelo'||aba==='rosto')mostrarAba(aba);aplicar();anunciar()});
  /* ---- a entrada: com a seção na tela, o espelho passa sozinho por seis combinações (etnias e fisionomias diferentes) até alguém mexer ---- */
  var DEMO=[['r01','trancas','vermelho',{},{testa:1},{}],['r02','longo','violeta',{delineado:1},{},{sobrancelha:1}],['r04','cachos','ambar',{batom:1},{},{argolas:1}],
    ['r05','moicano','sonar',{},{tribal:1},{septo:1}],['r07','longo','hetero',{sangue:1},{sigilo:1},{}],['r06','cachos','verde',{sombra:1},{lagrima:1},{lente:1}]];
  function demo(){
    if(mexeu||!vis||document.hidden||ROS.length<2)return;
    var d=DEMO[ciclo%DEMO.length],ri=-1;ciclo++;
    ROS.forEach(function(r,i){if(r.id===d[0])ri=i});if(ri<0)return;
    var ci=0;ROS[ri].cabelos.forEach(function(c,i){if(c.id===d[1])ci=i});
    E={r:ri,c:ci,olhos:d[2],maq:d[3],tat:d[4],ace:d[5]};aplicar();
  }
  var relogio=0;
  function parar(){if(mexeu)return;mexeu=true;clearInterval(relogio)}
  ['pointerdown','keydown'].forEach(function(n){box.addEventListener(n,parar,{passive:true})});
  el.addEventListener('pointerdown',parar,{passive:true});
  mostrarAba('olhos');
  /* rostos.json: sem ele (ou vazio) Rosto e Cabelo ficam ocultos e o resto funciona sobre o retrato original */
  function abasRosto(){var tem=ROS.length>1;$('#ce-aba-rosto').hidden=!tem;$('#ce-aba-cabelo').hidden=!tem;bordasAbas()}
  abasRosto();aplicar();
  var carregou=false;
  naTela(el,function(v){vis=v;
    if(v&&!carregou){carregou=true;json('img/cria/rostos.json').then(function(J){
      (J.rostos||[]).forEach(function(r){var cs=(r.cabelos||[]).filter(function(c){return c.arquivo&&c.pontos&&c.pontos.olho_e&&c.pontos.olho_d});if(cs.length)ROS.push({id:r.id,descricao:r.descricao||r.id,cabelos:cs})});
      abasRosto();if(!mexeu)mostrarAba(ROS.length>1?'rosto':'olhos');
      if(!CALMO&&!mexeu&&ROS.length>1){relogio=setInterval(demo,2600);setTimeout(demo,900)}
    }).catch(function(){abasRosto()})}
  },'0px 0px -25% 0px');
}
/* a campanha em quatro atos mora aqui, sem link: revela com a rolagem; o mouse dá um close no ponto marcado e o contorno acende quando o close termina */
function abrirCampanha(D,X){
  var CA=(((D.passe||{}).rodada4||{}).campanha)||{},atos=CA.atos||[],ol=$('#atos');
  if(!atos.length){$('#campanha').hidden=true;return}
  var cred={};(((X||{}).cred||{}).praga||[]).forEach(function(c){cred[c.arquivo]=c});
  ol.innerHTML=atos.map(function(a,k){var c=a.close||{x:50,y:50},cr=cred[a.imagem];
    return '<li class="ato" tabindex="0" data-n="'+esc(a.n)+'" style="--cx:'+(+c.x)+'%;--cy:'+(+c.y)+'%;--k:'+k+'"><span class="ato-img"><img src="'+esc(a.imagem)+'" alt="" loading="lazy"></span><small>Ato '+esc(a.n)+'</small><b>'+esc(a.titulo)+'</b>'+
      (a.linhas||[]).map(function(l){return '<p>'+esc(l)+'</p>'}).join('')+(cr?'<span class="ato-cred"><a href="'+esc(cr.pagina)+'" target="_blank" rel="noopener">Foto: '+esc(cr.autor)+', '+esc(cr.licenca)+'</a></span>':'')+'</li>'}).join('');
  $$('.ato',ol).forEach(function(el){
    var im=$('.ato-img img',el),dentro=function(){return el.matches(':hover')||document.activeElement===el};
    im.addEventListener('transitionend',function(e){if(e.propertyName==='transform')el.classList.toggle('fim',dentro())});
    ['pointerenter','focus'].forEach(function(n){el.addEventListener(n,function(){if(CALMO)el.classList.add('fim')})});
    ['pointerleave','blur'].forEach(function(n){el.addEventListener(n,function(){if(!dentro())el.classList.remove('fim')})});
  });
  if(CALMO||!('IntersectionObserver' in window))return;
  ol.classList.add('anima');
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{rootMargin:'0px 0px -12% 0px'});
  $$('.ato',ol).forEach(function(el){io.observe(el)});
}

/* ---------- Ressonância: a figura 3D (corpo em silhueta, árvore arterial com pulso pela UV, coração fluorescente),
   o céu de espaço por trás, os nós em órbita e a pose de olhar as mãos ---------- */
function abrirFigura(op){
  op=op||{};
  var cv=$('#gl-figura'); if(!window.THREE) return null;
  var cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.05,90),base=new THREE.Group(),orb=new THREE.Group(),ceu=new THREE.Group();cena.add(ceu);cena.add(base);cena.add(orb);
  var cor=new THREE.Color('#FF4D9D'),corAlvo=cor.clone(),neon=new THREE.Color('#FF0033'),neonAlvo=neon.clone(),CENTRO=new THREE.Vector3(.028,1.309,.004),Y=new THREE.Vector3(0,1,0);
  var U={cor:{value:cor},neon:{value:neon},rim:{value:1},onda:{value:-1},forca:{value:1},centro:{value:CENTRO},fase:{value:0},revela:{value:1},corpo:{value:1},bat:{value:0},maos:{value:0}};
  /* as duas poses têm a mesma topologia: a mistura acontece no vértice (pos2/nor2 = a pose "olhando as mãos") */
  var matCorpo=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,transparent:true,
    vertexShader:'attribute vec3 pos2;attribute vec3 nor2;uniform float maos;varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(mix(position,pos2,maos),1.);n=normalMatrix*mix(normal,nor2,maos);v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform vec3 cor;uniform float rim;uniform float corpo;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(vec3(.01,.01,.014)+cor*f*1.35*rim,corpo);}'});
  /* veias: uv.x = distância ao longo do vaso desde o coração (0..1); uv.y chega a 1 em toda ponta */
  var matVeia=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'attribute vec3 pos2;uniform float maos;uniform vec3 centro;varying float d;varying vec2 vUv;void main(){vUv=uv;vec3 q=mix(position,pos2,maos);d=distance(q,centro);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
    fragmentShader:'uniform vec3 cor;uniform vec3 neon;uniform float onda;uniform float forca;uniform float fase;uniform float revela;varying float d;varying vec2 vUv;'+
      'void main(){if(vUv.x>revela)discard;float p1=smoothstep(.075,0.,abs(vUv.x-fase)),p2=smoothstep(.05,0.,abs(vUv.x-fract(fase+.5)));float pulso=p1+.55*p2;'+
      'float w=onda<0.?0.:smoothstep(.24,0.,abs(d-onda));float ponta=smoothstep(.07,0.,revela-vUv.x)*step(revela,.999);'+
      'vec3 c=mix(cor,neon,.6)*(.4*forca)*(1.-.5*vUv.y)+neon*(pulso*1.5+w*1.5+ponta*1.4)+vec3(1.)*(pulso*.3+ponta*.5);gl_FragColor=vec4(c,1.);}'});
  var matCor=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.FrontSide,
    vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform vec3 cor;uniform vec3 neon;uniform float bat;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.5);'+
      'vec3 c=mix(neon,cor,.35)*(.34+.5*bat)+mix(cor,vec3(1.),.45)*f*(.75+bat);gl_FragColor=vec4(c,1.);}'});
  var coracao=null,anim=null,temMaos=0;
  lerGLB('modelos/figura_ressonancia.glb',{perto:document.getElementById('sentidos'),semTextura:true,material:function(m){return m.name==='corpo'?matCorpo:m.name==='veias'?matVeia:matCor}}).then(function(g){
    var por={};g.children.forEach(function(p){por[p.name]=p});
    [['figura_corpo','figura_corpo_maos'],['figura_veias','figura_veias_maos']].forEach(function(par){
      var a=por[par[0]],b=por[par[1]];if(!b)return;
      if(a&&a.children[0]&&b.children[0]){var ga=a.children[0].geometry,gb=b.children[0].geometry;
        if(ga.attributes.position.count===gb.attributes.position.count){ga.setAttribute('pos2',gb.attributes.position);if(gb.attributes.normal)ga.setAttribute('nor2',gb.attributes.normal);temMaos++}}
      g.remove(b);
    });
    g.traverse(function(o){if(!o.isMesh)return;o.frustumCulled=false;
      if(o.material===matCor){o.geometry.translate(-CENTRO.x,-CENTRO.y,-CENTRO.z);o.position.copy(CENTRO);coracao=o;o.renderOrder=2;return}
      var ge=o.geometry;if(!ge.attributes.pos2)ge.setAttribute('pos2',ge.attributes.position);if(!ge.attributes.nor2&&ge.attributes.normal)ge.setAttribute('nor2',ge.attributes.normal);
      if(o.material===matVeia)o.renderOrder=1});
    base.add(g);P.acordar();
  }).catch(function(e){console.warn('[site] figura da Ressonância não carregou:',e.message);$('#res-palco').classList.add('sem3d')});
  /* o espaço: estrelas, poeira e nebulosa tênue. Tudo em pontos e manchas geradas aqui; nenhuma imagem */
  var espA=0,espAlvo=0,matsCeu=[];
  function pontos(n,r0,r1,tam,o){var p=new Float32Array(n*3);for(var i=0;i<n;i++){var a=Math.random()*6.283,z=Math.random()*2-1,s=Math.sqrt(1-z*z),R=r0+Math.random()*(r1-r0);p[i*3]=Math.cos(a)*s*R;p[i*3+1]=z*R;p[i*3+2]=Math.sin(a)*s*R}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
    var m=new THREE.PointsMaterial({color:0xdfe6ff,size:tam,sizeAttenuation:false,transparent:true,opacity:0,depthTest:false,depthWrite:false});m.userData.o=o;matsCeu.push(m);
    var q=new THREE.Points(g,m);q.renderOrder=-9;q.frustumCulled=false;ceu.add(q);return q}
  var estrelas=pontos(900,26,34,1.5,.8);pontos(200,26,34,2.7,1).rotation.y=1;var poeira=pontos(240,2.6,9,1.5,.34);
  var texNeb=texturaCanvas(256,256,function(x,w){for(var k=0;k<28;k++){var cx=w*(.22+Math.random()*.56),cy=w*(.22+Math.random()*.56),r=w*(.1+Math.random()*.22),g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)}});
  [[-9,3.5,-20,26,0x3a1f6b,.7],[10,-1.5,-22,30,0x10305a,.8],[1,7,-24,22,0,.42],[-4,-5,-18,20,0,.32],[7,5,-21,16,0x5a1030,.55]].forEach(function(q){
    var m=new THREE.SpriteMaterial({map:texNeb,color:q[4]||0xffffff,transparent:true,opacity:0,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending});m.userData.o=q[5];m.userData.aura=!q[4];matsCeu.push(m);
    var s=new THREE.Sprite(m);s.position.set(q[0],q[1],q[2]);s.scale.setScalar(q[3]);s.renderOrder=-10;ceu.add(s)});
  /* os nós: posição 3D em volta do corpo; os fios saem do coração; só este grupo gira */
  var nos=op.nos||[],ES=1.02,pts=nos.map(function(o){return new THREE.Vector3(o.p3.x*ES,(o.p3.y+1)*ES,o.p3.z*ES)}),lig=op.ligacoes||[],AZ=op.az||{},COR0=new THREE.Vector3(0,CENTRO.y,0);
  var gl=new THREE.BufferGeometry(),lp=new Float32Array(lig.length*6),lc=new Float32Array(lig.length*6);
  lig.forEach(function(l,k){var a=l[0]<0?COR0:pts[l[0]],b=pts[l[1]];lp.set([a.x,a.y,a.z,b.x,b.y,b.z],k*6)});
  gl.setAttribute('position',new THREE.BufferAttribute(lp,3));gl.setAttribute('color',new THREE.BufferAttribute(lc,3));gl.setDrawRange(0,0);
  var fios=new THREE.LineSegments(gl,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false}));fios.renderOrder=3;fios.frustumCulled=false;orb.add(fios);
  var tc=new THREE.Color();
  var visL=null,focoR='',focoC=''; /* rodada 7: visL = quais nós estão acesos (as cenas acendem por ramo, não mais em ordem); um fio apagado fica preto, e no aditivo some */
  function foco(ramo,corRamo){focoR=ramo;focoC=corRamo;lig.forEach(function(l,k){var on=nos[l[1]].ramo===ramo;if(visL&&!visL[l[1]])tc.setRGB(0,0,0);else if(on)tc.set(corRamo||'#fff');else tc.setRGB(.2,.2,.24);lc.set([tc.r,tc.g,tc.b,tc.r,tc.g,tc.b],k*6)});gl.attributes.color.needsUpdate=true;P.acordar()}
  var aoFim=null,ang=0,angAlvo=null,gira=false,frenteAt='',kCam=1,kAlvo=1,maosAlvo=0,maosAte=0,agora=0,desloc=op.desloc||0,dCheia=5.6,zoom=1,zAlvo=1;
  var pCheia=new THREE.Vector3(0,1.11,dCheia),aCheia=new THREE.Vector3(0,1.11,0),pPerto=new THREE.Vector3(CENTRO.x,CENTRO.y+.01,.72),aPerto=CENTRO.clone(),alvo=new THREE.Vector3(),v=new THREE.Vector3();
  function frenteDe(a){var g=((-a*180/Math.PI)%360+360)%360,m='',md=999;for(var id in AZ){var d=Math.abs(((g-AZ[id]+540)%360)-180);if(d<md){md=d;m=id}}return m}
  var P=palco3D(cv,function(dt,t){
    agora=t;cor.lerp(corAlvo,1-Math.exp(-dt*5));neon.lerp(neonAlvo,1-Math.exp(-dt*5));
    var fase=(t*1.17)%1,bat=Math.exp(-fase*8)*.5+Math.exp(-Math.abs(fase-.26)*16)*.3;
    var s=1+bat*.3,rim=1,forca=1,onda=-1,vivo=false;
    if(anim){ if(!anim.t0)anim.t0=t; var k=t-anim.t0;
      if(k>anim.dur) anim=null;
      else{ if(anim.tipo===0){s+=Math.abs(Math.sin(k*10))*.7*Math.exp(-k*1.5);onda=k*1.15;rim=1+1.3*Math.exp(-k*1.4);forca=1+.8*Math.exp(-k)}
        else if(anim.tipo===1){rim=1+2.2*Math.exp(-k*4);forca=1+2.4*Math.exp(-k*3);s+=.8*Math.exp(-k*5)}
        else if(anim.tipo===2){onda=k*.6;rim=.75+.45*Math.sin(k*2.2);forca=.55;s=1+bat*.12}
        else{var q=Math.sin(Math.min(1,k/anim.dur)*Math.PI);rim=1-.92*q;forca=1-.9*q;s=1+bat*.3*(1-q)}
        vivo=true } }
    U.rim.value=rim;U.forca.value=forca;U.onda.value=onda;U.bat.value=bat*2;U.fase.value=CALMO?.35:(t*.42)%1.15;
    if(coracao)coracao.scale.setScalar(s);
    /* a pose das mãos entra, fica uns segundos e volta */
    if(maosAlvo&&t>maosAte)maosAlvo=0;
    var dm=maosAlvo-U.maos.value;if(Math.abs(dm)>.002){U.maos.value+=dm*(1-Math.exp(-dt*3.4));vivo=true}else U.maos.value=maosAlvo;
    /* câmera: do close no coração ao corpo inteiro */
    var dk=kAlvo-kCam;if(Math.abs(dk)>.001){kCam+=dk*(1-Math.exp(-dt*6));vivo=true}else kCam=kAlvo;
    var dz=zAlvo-zoom;if(Math.abs(dz)>.002){zoom+=dz*(1-Math.exp(-dt*(CALMO?60:5)));vivo=true}else zoom=zAlvo;pCheia.z=dCheia*zoom; /* zoom da barra: só afasta ou aproxima o plano inteiro */
    var e=kCam*kCam*(3-2*kCam);cam.position.copy(pPerto).lerp(pCheia,e);alvo.copy(aPerto).lerp(aCheia,e);cam.lookAt(alvo);
    /* o céu */
    var de=espAlvo-espA;if(Math.abs(de)>.002){espA+=de*(1-Math.exp(-dt*3));vivo=true}else espA=espAlvo;
    matsCeu.forEach(function(m){m.opacity=m.userData.o*espA;if(m.userData.aura)m.color.copy(cor)});
    if(!CALMO){estrelas.rotation.y=t*.006;poeira.rotation.y=-t*.02;poeira.rotation.x=t*.008}
    /* a órbita: gira sozinha, ou vai até o setor da ramificação escolhida e balança de leve */
    if(angAlvo!=null){var da=angAlvo+(CALMO?0:Math.sin(t*.5)*.14)-ang;ang+=da*(1-Math.exp(-dt*2.6));if(Math.abs(da)>.002)vivo=true}
    else if(gira&&!CALMO)ang+=dt*.17;
    orb.rotation.y=ang;
    var fr=frenteDe(ang);if(fr!==frenteAt){frenteAt=fr;if(op.aoFrente)op.aoFrente(fr,angAlvo==null)}
    if(op.aoProjetar&&pts.length){var hw=P.w/2,hh=P.h/2;for(var i=0;i<pts.length;i++){v.copy(pts[i]).applyAxisAngle(Y,ang);var zf=v.z/ES,d=cam.position.distanceTo(v);v.project(cam);op.aoProjetar(i,v.x*hw+hw,-v.y*hh+hh,Math.pow(dCheia/d,1.7),zf)}if(aoFim)aoFim()}
    if(vivo||Math.abs(cor.r-corAlvo.r)+Math.abs(cor.g-corAlvo.g)+Math.abs(cor.b-corAlvo.b)>.004) P.sujo=true;
    P.r.render(cena,cam);
  },{alfa:true});
  if(!P) return null;
  P.r.setClearColor(0,0);
  P.aoMedir=function(){cam.aspect=P.w/P.h;dCheia=5.6*Math.max(1,.86/cam.aspect) /* 5,6 e não 5: o ramo de cima, de frente, passava por baixo do cabeçalho */;pCheia.z=dCheia;
    if(desloc)cam.setViewOffset(P.w,P.h,-desloc*P.w,0,P.w,P.h);else cam.clearViewOffset();cam.updateProjectionMatrix()};
  return {cor:function(h,nh){corAlvo.set(h);neonAlvo.set(nh||h);P.acordar()},tocar:function(i){anim={tipo:i,t0:0,dur:[1.9,1.1,2.8,2.4][i]||2};P.acordar()},
    revela:function(veias,corpo){U.revela.value=veias;U.corpo.value=corpo;P.acordar()},
    camera:function(k){kAlvo=k;P.acordar()},espaco:function(a){espAlvo=a;P.acordar()},
    mostra:function(q){var n=0;lig.forEach(function(l){if(l[1]<q)n++});gl.setDrawRange(0,n*2);P.acordar()},
    visiveis:function(a){var mudou=!visL||a.some(function(x,k){return x!==visL[k]});if(!mudou)return;visL=a.slice();gl.setDrawRange(0,lig.length*2);foco(focoR,focoC)},
    aoFim:function(fn){aoFim=fn},
    foco:foco,gira:function(on){gira=on;P.acordar()},
    girarPara:function(az){var a=-(az||0)*Math.PI/180;angAlvo=a+Math.PI*2*Math.round((ang-a)/(Math.PI*2));P.acordar()},
    soltar:function(){angAlvo=null;P.acordar()},
    /* barra de navegação: arrastar gira a órbita, o zoom afasta/aproxima, HOME volta de frente ao coração */
    arrastar:function(dx){angAlvo=(angAlvo!=null?angAlvo:ang)+dx*.008;P.acordar()},
    zoom:function(d){zAlvo=clamp(zAlvo*(d>0?1.18:1/1.18),.62,1.5);P.acordar()},
    home:function(){zAlvo=1;angAlvo=Math.PI*2*Math.round(ang/(Math.PI*2));anim={tipo:0,t0:0,dur:1.9};P.acordar()},
    maos:function(){if(!temMaos)return false;maosAlvo=1;maosAte=agora+3.8;P.acordar();return true}};
}
/* ---------- o sonar dos olhos brancos (tecla X): anéis que saem dos olhos em laço; cada objeto marcado em volta acende e
   treme quando a frente do anel passa, com um sopro de vento (ruído filtrado) panoramizado pela posição dele.
   O laço sozinho é só visual; o som vem com o X segurado (ou o selo, no toque) e acompanha o laço por 20 s depois de soltar.
   Com um modal aberto o laço para. ---------- */
function abrirSonar(sec,palco,rosto,selo,lista){
  if(!rosto||!selo)return {atualizar:function(){}};
  var beco=abrirBeco(palco,lista); /* rodada 7: o segundo tempo do X, a cena do beco */
  /* [nome, x, y] em fração da caixa em volta do rosto; d = lado do rótulo */
  var OBJ=[['vela',.1,.16],['sino',.86,.06],['gárgula',.95,.5],['rato',.05,.7],['porta da cripta',.86,.92],['corvo',.2,.97]];
  var cv=document.createElement('canvas');cv.className='sonar';cv.setAttribute('aria-hidden','true');palco.insertBefore(cv,rosto.nextSibling);
  var x=cv.getContext('2d'),dpr=Math.min(1.5,window.devicePixelRatio||1);
  var els=OBJ.map(function(o){var s=document.createElement('span');s.className='sonar-obj';s.setAttribute('aria-hidden','true');s.innerHTML='<i></i><b>'+esc(o[0])+'</b>';
    if(o[1]>.5){var b=s.querySelector('b');b.style.left='auto';b.style.right='10px'}palco.insertBefore(s,cv.nextSibling);return {el:s,fx:o[1],fy:o[2],px:0,py:0,d:0,som:0,tm:0}});
  palco.classList.add('sonar-on');
  var C={l:0,t:0,w:1,h:1,ox:0,oy:0,pw:1,maxR:1},pulsos=[],visivel=false,segura=false,carga=0,armadoAte=0,rodando=false,ant=0,proxAuto=0,proxForte=0,conS=$('.con',palco);
  function medir(){
    var P=palco.getBoundingClientRect(),R=rosto.getBoundingClientRect();if(!R.width)return false;
    var ox=R.left+R.width*.5-P.left,oy=R.top+R.height*.38-P.top,l,r,t,b;
    /* rodada 6: o sonar fica simétrico em volta do rosto e nunca passa da borda esquerda da constelação (a zona do menu lateral) */
    if(PRESO){var cl=conS?conS.getBoundingClientRect().left-P.left:24,meia=Math.max(40,Math.min(R.width*1.15,ox-cl,P.width-24-ox));l=ox-meia;r=ox+meia;t=Math.max(70,R.top-P.top);b=Math.min(P.height-16,R.bottom-P.top)}
    else{var cs=getComputedStyle(palco),pl=Math.max(8,parseFloat(cs.paddingLeft)||0),pr=Math.max(8,parseFloat(cs.paddingRight)||0),mm=Math.max(40,Math.min(R.width*1.6,ox-pl,P.width-pr-ox));l=ox-mm;r=ox+mm;t=R.top-P.top;b=R.bottom-P.top+12}
    var w=Math.max(1,r-l),h=Math.max(1,b-t);
    if(Math.abs(w-C.w)>1||Math.abs(h-C.h)>1){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.width=w+'px';cv.style.height=h+'px'}
    if(Math.abs(l-C.l)>.5||Math.abs(t-C.t)>.5){cv.style.left=l+'px';cv.style.top=t+'px'}
    if(beco)beco.caixa(l,t,w,h);
    C.l=l;C.t=t;C.w=w;C.h=h;C.ox=ox;C.oy=oy;C.pw=P.width;C.maxR=Math.max(Math.hypot(ox-l,oy-t),Math.hypot(r-ox,oy-t),Math.hypot(ox-l,b-oy),Math.hypot(r-ox,b-oy));
    els.forEach(function(o){var px=l+o.fx*w,py=t+o.fy*h;if(Math.abs(px-o.px)>.5||Math.abs(py-o.py)>.5){o.el.style.left=px.toFixed(1)+'px';o.el.style.top=py.toFixed(1)+'px'}o.px=px;o.py=py;o.d=Math.hypot(px-ox,py-oy)});
    return true}
  function ativo(){return visivel&&!Modal.algum()&&!sec.classList.contains('alquimia')&&(PRESO?palco.classList.contains('x-on'):true)}
  function pronto(){return visivel&&!Modal.algum()&&!sec.classList.contains('alquimia')&&(PRESO?palco.getAttribute('data-et')==='0'&&((beco&&beco.ativo())||+getComputedStyle(rosto).opacity>.3):true)}
  function toca(o,forte,atraso){
    if(beco&&beco.ativo())return; /* com o beco em cena, os objetos em volta do rosto calam */
    setTimeout(function(){o.el.classList.remove('toca');void o.el.offsetWidth;o.el.classList.add('toca');clearTimeout(o.tm);o.tm=setTimeout(function(){o.el.classList.remove('toca')},950)},atraso||0);
    var ag=performance.now();/* o laço sozinho também sopra, mais baixo (pedido do dono); o Som só toca depois de um gesto e respeita o mudo */
    if(ag-o.som>380){o.som=ag;var vol=forte?1:((segura||ag<armadoAte)?.4:.2);setTimeout(function(){Som.sopro(o.px/C.pw*2-1,vol,forte?1.1:.8)},atraso||0)}}
  function pulso(forte,t){
    if(!medir())return;if(forte||performance.now()<armadoAte)Som.ping(forte);
    if(forte&&beco)beco.onda(); /* o pulso forte (X segurado com a carga cheia) é a onda no beco */
    if(CALMO){els.forEach(function(o){toca(o,forte,o.d/C.maxR*500)});return} /* movimento reduzido: sem anel crescendo, os objetos só acendem */
    pulsos.push({t0:t,dur:forte?1.25:1.9,forte:forte,hit:{}})} /* t = relógio do quadro (o do rAF pode vir atrás de performance.now) */
  function laco(ms){
    var t=ms/1000,dt=clamp(t-ant,0,.05);ant=t;
    var at=ativo();palco.classList.toggle('sonar-vivo',at||segura);
    if(segura){carga=Math.min(1,carga+dt/(CALMO?.01:.6));selo.style.setProperty('--p',carga.toFixed(3));if(carga>=1&&t>=proxForte){proxForte=t+.95;pulso(true,t)}}
    if(at&&!CALMO&&t>=proxAuto){proxAuto=t+2.3;pulso(false,t)}
    medir();x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,C.w,C.h);
    var ox=C.ox-C.l,oy=C.oy-C.t;
    pulsos=pulsos.filter(function(p){var k=clamp((t-p.t0)/p.dur,0,1);if(k>=1)return false;var e=1-Math.pow(1-k,1.6),r=e*C.maxR,a=(1-k)*(p.forte?1:.6);
      x.beginPath();x.arc(ox,oy,r,0,6.2832);x.strokeStyle='rgba(255,255,255,'+(a*.14).toFixed(3)+')';x.lineWidth=p.forte?16:10;x.stroke();
      x.strokeStyle='rgba(255,255,255,'+a.toFixed(3)+')';x.lineWidth=p.forte?2.2:1.3;x.stroke();
      if(r>20){x.beginPath();x.arc(ox,oy,r*.84,0,6.2832);x.strokeStyle='rgba(255,255,255,'+(a*.22).toFixed(3)+')';x.lineWidth=1;x.stroke()}
      els.forEach(function(o,j){if(!p.hit[j]&&r>=o.d){p.hit[j]=1;toca(o,p.forte)}});
      return true});
    if(visivel&&(at||segura||pulsos.length)){requestAnimationFrame(laco)}else{rodando=false;x.clearRect(0,0,C.w,C.h)}
  }
  function acordar(){if(!rodando&&visivel){rodando=true;ant=performance.now()/1000;requestAnimationFrame(laco)}}
  function comeca(){if(segura||!pronto())return false;segura=true;carga=0;proxForte=0;palco.classList.add('x-segura');selo.classList.add('segura');selo.classList.remove('dica');if(beco)beco.segura(true);acordar();return true}
  function para(){if(!segura)return;segura=false;armadoAte=performance.now()+20000; /* o laço sozinho segue soando por 20 s depois de soltar, e cala */carga=0;selo.style.setProperty('--p','0');palco.classList.remove('x-segura');selo.classList.remove('segura');selo.classList.add('dica');if(beco)beco.segura(false)}
  /* a tecla X de verdade, segurada (nunca dentro de um campo de texto nem com modal aberto) */
  document.addEventListener('keydown',function(e){if((e.key==='x'||e.key==='X')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!emCampo(e)){if(e.repeat){if(segura)e.preventDefault();return}if(comeca())e.preventDefault()}});
  document.addEventListener('keyup',function(e){if(e.key==='x'||e.key==='X')para()});
  window.addEventListener('blur',para);
  /* no toque e no mouse: pressionar e segurar o selo; no teclado, Espaço ou Enter segurados com o selo em foco */
  selo.addEventListener('pointerdown',function(e){if(e.button>0)return;e.preventDefault();if(comeca())try{selo.setPointerCapture(e.pointerId)}catch(x){}});
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){selo.addEventListener(n,para)});
  selo.addEventListener('contextmenu',function(e){e.preventDefault()});
  selo.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)comeca()}});
  selo.addEventListener('keyup',function(e){if(e.key===' '||e.key==='Enter')para()});
  naTela(rosto,function(v){visivel=v;if(v){medir();acordar()}else para()},'80px');
  window.addEventListener('resize',function(){if(visivel){medir();acordar()}});
  /* o palco preso tem overflow:hidden; um scrollIntoView (foco, leitor de tela) não pode deslocá-lo por dentro */
  if(PRESO)palco.addEventListener('scroll',function(){if(palco.scrollTop||palco.scrollLeft){palco.scrollTop=0;palco.scrollLeft=0}},{passive:true});
  return {atualizar:function(){if(beco&&beco.ativo()&&PRESO&&palco.getAttribute('data-et')!=='0'){para();beco.sair()}if(visivel)acordar()}};
}
/* ---------- rodada 7 · o sonar em cena. Segurar o X (ou o selo) leva do rosto, que é a entrada, ao beco de Praga, o segundo tempo.
   A figura solta o pulso: casca de choque, faíscas e fitas de energia (estilo Niagara, em pontos e linhas desenhados na GPU) e uma
   distorção leve no anel. Onde a FRENTE da onda encosta, o shader de cada superfície desenha a linha de contato (distância ao centro
   do pulso), com baque e sopro panoramizados. E o que está atrás da pedra acende na cor da Ressonância: civis com veias e coração (o
   raio-X do jogo), soldados em vermelho, o baú, a passagem do bueiro e a runa da porta; cada segredo apaga devagar.
   Custo: só desenha com a cena ativa e na tela; pixel ratio <= 1,25; 3 pulsos no máximo; 2 100 faíscas no total.
   Movimento reduzido: um quadro parado com os segredos revelados. ---------- */
function abrirBeco(palco,lista){
  if(!window.THREE)return null;
  var caixa=document.createElement('div');caixa.className='beco';caixa.setAttribute('aria-hidden','true');
  var cv=document.createElement('canvas'),rots=document.createElement('div');rots.className='beco-rot';caixa.appendChild(cv);caixa.appendChild(rots);
  palco.appendChild(caixa);
  var r=null,cena,cam,rt=null,cenaQ,camQ,UQ,U,ondas=[],SEG=[],SUP=[],ativo=false,visivel=false,rodando=false,segura=false,ant=0,relogio=0,ultOnda=-99,W=1,H=1,PR=1,tSair=0;
  var C=new THREE.Vector3(-.45,1.62,2.3),RMAX=8,DUR=2.3,v=new THREE.Vector3(),vd=new THREE.Vector3();
  var corR=function(i,pad){return new THREE.Color(((lista||[])[i]||{}).cor||pad)};
  var NEON=new THREE.Color('#FF1A2E');
  function mxRaio(cor,extra){return new THREE.ShaderMaterial({uniforms:Object.assign({cor:{value:cor},rev:{value:0}},extra||{}),transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform vec3 cor;uniform float rev;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(cor*(f*1.5+.1)*rev,1.);}'})}
  function construir(){
    try{r=new THREE.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){return false}
    PR=window.__leve?1:Math.min(window.devicePixelRatio||1,1.25);r.setPixelRatio(PR);r.setClearColor(0x020203,1);
    cena=new THREE.Scene();cena.fog=null;cam=new THREE.PerspectiveCamera(42,1,.05,60);cam.position.set(1.35,1.95,6.9);cam.lookAt(-.1,1.3,-1.6);
    /* as superfícies: um shader só, com tijolo, paralelepípedo e madeira feitos no próprio shader e a linha de contato da onda */
    U={uC:{value:C},uR:{value:new THREE.Vector3(-9,-9,-9)},uA:{value:new THREE.Vector3()},uCor:{value:NEON.clone()}};
    function sup(base,tipo){return new THREE.ShaderMaterial({uniforms:Object.assign({base:{value:new THREE.Color(base)},tipo:{value:tipo}},U),
      vertexShader:'varying vec3 vW;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:'uniform vec3 uC;uniform vec3 uR;uniform vec3 uA;uniform vec3 uCor;uniform vec3 base;uniform float tipo;varying vec3 vW;varying vec3 vN;'+
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'+
        'void main(){vec3 n=normalize(vN);vec2 q=abs(n.y)>.5?vW.xz:(abs(n.x)>.5?vW.zy:vW.xy);float pat;'+
        'if(tipo<.5){vec2 b=q*vec2(2.4,4.);b.x+=step(1.,mod(b.y,2.))*.5;vec2 f=fract(b);pat=mix(.3,.85+.3*h(floor(b)),step(.05,f.x)*step(.07,f.y));}'+
        'else if(tipo<1.5){vec2 b=q*3.;b.x+=step(1.,mod(b.y,2.))*.5;vec2 f=fract(b)-.5;pat=mix(.2,.7+.4*h(floor(b)),1.-smoothstep(.34,.47,max(abs(f.x),abs(f.y))));}'+
        'else{float f=fract(q.x*6.);pat=.5+.3*h(vec2(floor(q.x*6.),1.))-.3*smoothstep(.88,1.,f);}'+
        'float luz=.2+.24*max(n.y,0.)+.16*max(dot(n,normalize(vec3(.5,.7,.5))),0.);float nev=clamp(1.15-length(vW-cameraPosition)/11.,.18,1.);'+
        'vec3 c=base*pat*luz*nev;float d=distance(vW,uC);vec3 o=vec3(0.);'+
        'for(int i=0;i<3;i++){float a=uA[i];if(a>0.){float x=d-uR[i];o+=a*(mix(uCor,vec3(1.),.65)*exp(-x*x/.006)*1.9+uCor*exp(-x*x/.09)*.35+uCor*smoothstep(-1.6,0.,x)*step(x,0.)*.16);}}'+
        'gl_FragColor=vec4(c+o*(.5+.5*pat),1.);}'})}
    var pedra=sup('#615953',0),chao=sup('#4e4a47',1),madeira=sup('#7a4a26',2),pedraFria=sup('#51555e',0);
    function plano(w,h,m,x,y,z,ry,rx){var o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,0);cena.add(o);return o}
    plano(4.8,12,chao,0,0,1.6,0,-Math.PI/2);                 /* chão de paralelepípedo */
    plano(12,6,pedra,-2.4,3,1.6,Math.PI/2);                   /* parede esquerda */
    plano(12,6,pedraFria,2.4,3,1.6,-Math.PI/2);               /* parede direita (com a janela) */
    plano(4.8,6,pedra,0,3,-3.6,0);                           /* parede do fundo (com a porta) */
    /* o arco que atravessa o beco */
    var sh=new THREE.Shape();sh.moveTo(-2.4,0);sh.lineTo(2.4,0);sh.lineTo(2.4,5.2);sh.lineTo(-2.4,5.2);sh.lineTo(-2.4,0);
    var bu=new THREE.Path();bu.moveTo(-1.65,0);bu.lineTo(-1.65,1.9);bu.absarc(0,1.9,1.65,Math.PI,0,true);bu.lineTo(1.65,0);bu.lineTo(-1.65,0);sh.holes.push(bu);
    var arco=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:false,curveSegments:20}),pedra);arco.position.set(0,0,-1.5);cena.add(arco);
    /* a porta em arco no fundo, de tábuas, e a moldura de pedra */
    var po=new THREE.Shape();po.moveTo(-.62,0);po.lineTo(.62,0);po.lineTo(.62,1.7);po.absarc(0,1.7,.62,0,Math.PI,false);po.lineTo(-.62,0);
    var porta=new THREE.Mesh(new THREE.ShapeGeometry(po,16),madeira);porta.position.set(0,0,-3.58);cena.add(porta);
    var mo=new THREE.Shape();mo.moveTo(-.86,0);mo.lineTo(.86,0);mo.lineTo(.86,1.7);mo.absarc(0,1.7,.86,0,Math.PI,false);mo.lineTo(-.86,0);mo.holes.push(new THREE.Path(po.getPoints(16)));
    var mold=new THREE.Mesh(new THREE.ExtrudeGeometry(mo,{depth:.12,bevelEnabled:false,curveSegments:16}),pedra);mold.position.set(0,0,-3.6);cena.add(mold);
    /* a janela da parede direita: vão escuro com grade */
    var jan=plano(1.1,1.5,new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 u;void main(){float g=step(.92,fract(u.x*4.))+step(.94,fract(u.y*5.));float bo=step(u.x,.05)+step(.95,u.x)+step(u.y,.04)+step(.96,u.y);vec3 c=mix(vec3(.05,.035,.03),vec3(.28,.17,.08)*(1.-u.y*.5),.35)*(1.-min(1.,g)*.8);gl_FragColor=vec4(mix(c,vec3(.17),min(1.,bo)),1.);}'}),2.39,2.35,-.4,-Math.PI/2);
    SUP.push({d:1.62,pan:0,tipo:'pedra'},{d:1.95,pan:-.75,tipo:'pedra'},{d:2.85,pan:.75,tipo:'pedra'},{d:3.6,pan:.6,tipo:'metal'},{d:3.3,pan:0,tipo:'pedra'},{d:5.9,pan:0,tipo:'madeira'});
    /* o bueiro: tampa de ferro com grelha; o segredo é a passagem por baixo */
    var tampa=new THREE.Mesh(new THREE.CircleGeometry(.42,28),new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 u;varying vec3 vW;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:'uniform vec3 uC;uniform vec3 uR;uniform vec3 uA;uniform vec3 uCor;varying vec2 u;varying vec3 vW;void main(){vec2 p=u-.5;float r=length(p);float g=step(.5,fract(p.x*9.))*step(r,.36)+smoothstep(.43,.47,r);vec3 c=vec3(.09,.085,.08)*(.6+.8*g);'+
        'float d=distance(vW,uC);vec3 o=vec3(0.);for(int i=0;i<3;i++){float x=d-uR[i];o+=uA[i]*mix(uCor,vec3(1.),.6)*exp(-x*x/.0032)*2.;}gl_FragColor=vec4(c+o,1.);}'}));
    tampa.rotation.x=-Math.PI/2;tampa.position.set(.75,.012,.9);cena.add(tampa);
    function segredo(nome,cor,pos,objs,rot){var s={nome:nome,cor:cor,pos:pos,objs:objs,rev:0,tHit:-99,el:null,rot:rot||pos.clone().add(new THREE.Vector3(0,.25,0))};
      var el=document.createElement('span');el.innerHTML='<i></i>'+esc(nome);el.style.setProperty('--c','#'+cor.getHexString());rots.appendChild(el);s.el=el;
      s.d=pos.distanceTo(C);SEG.push(s);return s}
    var passo=new THREE.Group();
    /* o poço some para baixo (forte na boca, apagando na fundura): lê como um buraco visto através do chão, não como uma lata */
    var mPoco=mxRaio(NEON.clone());mPoco.vertexShader='varying vec3 n;varying vec3 v;varying float fy;void main(){fy=position.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}';
    mPoco.fragmentShader='uniform vec3 cor;uniform float rev;varying vec3 n;varying vec3 v;varying float fy;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);float a=pow(smoothstep(-.75,.75,fy),2.2);gl_FragColor=vec4(cor*(f*1.3+.04)*a*rev,1.);}';
    var poco=new THREE.Mesh(new THREE.CylinderGeometry(.4,.34,1.5,22,1,true),mPoco);poco.position.set(.75,-.76,.9);passo.add(poco);
    var dg=[];for(var k=0;k<5;k++){var y=-.22-k*.26;dg.push(.75-.2,y,.9-.28,.75+.2,y,.9-.28)}
    var deg=new THREE.BufferGeometry();deg.setAttribute('position',new THREE.Float32BufferAttribute(dg,3));
    var mDeg=new THREE.LineBasicMaterial({color:NEON.clone(),transparent:true,opacity:0,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending});passo.add(new THREE.LineSegments(deg,mDeg));cena.add(passo);
    var sPasso=segredo('passagem no bueiro',NEON.clone(),new THREE.Vector3(.75,0,.9),[poco.material],new THREE.Vector3(.75,.05,.9));sPasso.linhas=[mDeg];
    /* o baú atrás da parede esquerda */
    var bauG=new THREE.BoxGeometry(.85,.5,.5),ouro=new THREE.Color('#FFB43A');
    var bau=new THREE.Mesh(bauG,mxRaio(ouro.clone()));bau.position.set(-3.2,.25,-1.9);cena.add(bau);
    var mBau=new THREE.LineBasicMaterial({color:ouro.clone(),transparent:true,opacity:0,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending});
    var aresta=new THREE.LineSegments(new THREE.EdgesGeometry(bauG),mBau);aresta.position.copy(bau.position);cena.add(aresta);
    var sBau=segredo('baú · loot',ouro,bau.position.clone(),[bau.material]);sBau.linhas=[mBau];
    /* a runa da porta: desenhada num canvas, só aparece quando a onda passa */
    var tRuna=texturaCanvas(128,128,function(x,w){x.strokeStyle='#fff';x.lineWidth=7;x.lineCap='round';x.shadowColor='#fff';x.shadowBlur=10;x.beginPath();
      x.moveTo(w*.5,w*.1);x.lineTo(w*.5,w*.9);x.moveTo(w*.5,w*.32);x.lineTo(w*.78,w*.14);x.moveTo(w*.5,w*.32);x.lineTo(w*.22,w*.14);x.moveTo(w*.5,w*.62);x.lineTo(w*.8,w*.8);x.moveTo(w*.5,w*.62);x.lineTo(w*.2,w*.8);x.stroke();
      x.beginPath();x.arc(w*.5,w*.5,w*.44,0,6.283);x.lineWidth=3;x.stroke()});
    var mRuna=new THREE.ShaderMaterial({uniforms:{mapa:{value:tRuna},cor:{value:NEON.clone()},rev:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D mapa;uniform vec3 cor;uniform float rev;varying vec2 u;void main(){float a=texture2D(mapa,u).a;gl_FragColor=vec4(mix(cor,vec3(1.),a*.4)*a*rev*1.6,1.);}'});
    var runa=new THREE.Mesh(new THREE.PlaneGeometry(.62,.62),mRuna);runa.position.set(0,1.45,-3.56);cena.add(runa);
    segredo('runa na porta',NEON.clone(),runa.position.clone(),[mRuna],new THREE.Vector3(0,.95,-3.5));
    /* as pessoas atrás das paredes: a mesma figura da Ressonância, em raio-X */
    var VERM=new THREE.Color('#FF2A2A'),pessoas=[
      {n:'civil · '+(((lista||[])[0]||{}).nome||'sanguínea').toLowerCase(),c:corR(0,'#FF4D9D'),p:[-1.75,0,-4.9],ry:.15,civ:1},
      {n:'civil · '+(((lista||[])[3]||{}).nome||'melancólica').toLowerCase(),c:corR(3,'#A45CFF'),p:[3.3,0,-2.1],ry:-Math.PI/2,civ:1},
      {n:'soldado',c:VERM,p:[-3.45,0,.3],ry:Math.PI/2,civ:0},
      {n:'soldado',c:VERM,p:[1.55,0,-5.2],ry:-.3,civ:0}];
    var sPes=pessoas.map(function(q){var g=new THREE.Group();g.position.fromArray(q.p);g.rotation.y=q.ry;cena.add(g);
      var s=segredo(q.n,q.c.clone(),g.position.clone().add(new THREE.Vector3(0,1.1,0)),[],g.position.clone().add(new THREE.Vector3(0,2.02,0)));s.g=g;s.civ=q.civ;return s});
    /* o pulso: casca de choque, faíscas (pontos) e fitas (arcos) por slot; até 3 ondas ao mesmo tempo */
    var NF=700,dirs=new Float32Array(NF*3),sem=new Float32Array(NF);
    for(var i=0;i<NF;i++){var a=Math.random()*6.283,z=(Math.random()*2-1)*.8,s2=Math.sqrt(1-z*z);dirs[i*3]=Math.cos(a)*s2;dirs[i*3+1]=z;dirs[i*3+2]=Math.sin(a)*s2;sem[i]=Math.random()}
    var gF=new THREE.BufferGeometry();gF.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NF*3),3));gF.setAttribute('aDir',new THREE.BufferAttribute(dirs,3));gF.setAttribute('aS',new THREE.BufferAttribute(sem,1));
    var NA=14,SEGS=18,pa=[],ta=[],sa=[];
    for(var j=0;j<NA;j++){var ax=new THREE.Vector3(Math.random()-.5,Math.random()*.6-.3,Math.random()-.5).normalize(),b1=new THREE.Vector3(0,1,0).cross(ax).normalize(),b2=ax.clone().cross(b1),f0=Math.random()*6.283,span=.9+Math.random()*.9,sj=Math.random();
      for(var q2=0;q2<SEGS;q2++){[q2,q2+1].forEach(function(qq){var an=f0+span*qq/SEGS;var pnt=b1.clone().multiplyScalar(Math.cos(an)).add(b2.clone().multiplyScalar(Math.sin(an)));pa.push(pnt.x,pnt.y,pnt.z);ta.push(qq/SEGS);sa.push(sj)})}}
    var gA=new THREE.BufferGeometry();gA.setAttribute('position',new THREE.Float32BufferAttribute(pa,3));gA.setAttribute('aT',new THREE.Float32BufferAttribute(ta,1));gA.setAttribute('aS',new THREE.Float32BufferAttribute(sa,1));
    var gCasca=new THREE.SphereGeometry(1,36,18);
    for(var o=0;o<3;o++){
      var UP={k:{value:0},R:{value:RMAX},C:{value:C},cor:{value:NEON.clone()},px:{value:400},a:{value:0}};
      var mF=new THREE.ShaderMaterial({uniforms:UP,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
        vertexShader:'attribute vec3 aDir;attribute float aS;uniform float k;uniform float R;uniform float px;uniform vec3 C;varying float vA;varying float vS;'+
          'void main(){float e=1.-pow(1.-k,1.7);vec3 p=C+aDir*e*R*(.5+.55*aS);p.y-=1.4*k*k*fract(aS*13.);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;'+
          'vA=(1.-k)*(.35+.65*fract(aS*7.));vS=aS;gl_PointSize=clamp(px*.042*(1.25-k)/-mv.z,1.,9.);}',
        fragmentShader:'uniform vec3 cor;varying float vA;varying float vS;void main(){vec2 c=gl_PointCoord-.5;float d=length(c);if(d>.5)discard;float g=smoothstep(.5,0.,d);gl_FragColor=vec4(mix(cor,vec3(1.),step(.8,vS)*.75+g*.25)*g*vA*1.5,1.);}'});
      var pF=new THREE.Points(gF,mF);pF.frustumCulled=false;pF.visible=false;cena.add(pF);
      var mA=new THREE.ShaderMaterial({uniforms:UP,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
        vertexShader:'attribute float aT;attribute float aS;uniform float k;uniform float R;uniform vec3 C;varying float vA;'+
          'void main(){float e=1.-pow(1.-k,1.5);float ang=k*2.2*(aS-.5);float cs=cos(ang),sn=sin(ang);vec3 q=vec3(position.x*cs-position.z*sn,position.y,position.x*sn+position.z*cs);'+
          'vec3 p=C+q*e*R*(.82+.16*aS);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);vA=(1.-k)*smoothstep(0.,1.,aT)*1.2;}',
        fragmentShader:'uniform vec3 cor;varying float vA;void main(){gl_FragColor=vec4(mix(cor,vec3(1.),.35)*vA,1.);}'});
      var lA=new THREE.LineSegments(gA,mA);lA.frustumCulled=false;lA.visible=false;cena.add(lA);
      var mC=new THREE.ShaderMaterial({uniforms:UP,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.FrontSide,
        vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
        fragmentShader:'uniform vec3 cor;uniform float a;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.6);gl_FragColor=vec4((mix(cor,vec3(1.),f*.6)*f+cor*.025)*a,1.);}'});
      var casca=new THREE.Mesh(gCasca,mC);casca.position.copy(C);casca.visible=false;cena.add(casca);
      ondas.push({t0:-99,ativa:false,U:UP,objs:[pF,lA,casca],casca:casca,hitS:{},hitP:{}});
    }
    /* a figura da Ressonância de costas, de pé no beco; as pessoas atrás das paredes usam a mesma malha */
    lerGLB('modelos/figura_ressonancia.glb',{perto:document.getElementById('sentidos'),semTextura:true,material:function(m){return new THREE.MeshBasicMaterial({name:m.name})}}).then(function(g){
      var geo={};g.traverse(function(o){if(o.isMesh&&o.parent&&!/_maos$/.test(o.parent.name))geo[o.material.name==='corpo'?'corpo':o.material.name==='veias'?'veias':'cor']=o.geometry});
      if(!geo.corpo)return;
      var eu=new THREE.Group();eu.position.set(-.45,0,2.3);eu.rotation.y=Math.PI;cena.add(eu);
      eu.add(new THREE.Mesh(geo.corpo,new THREE.ShaderMaterial({vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
        fragmentShader:'varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(vec3(.012,.01,.014)+vec3(1.,.16,.2)*f*.8,1.);}'})));
      if(geo.veias){var mv=mxRaio(NEON.clone());mv.uniforms.rev.value=.55;var ve=new THREE.Mesh(geo.veias,mv);ve.renderOrder=2;eu.add(ve)}
      sPes.forEach(function(s){
        var mc=mxRaio(s.cor);s.objs.push(mc);s.g.add(new THREE.Mesh(geo.corpo,mc));
        if(s.civ){if(geo.veias){var m2=mxRaio(s.cor.clone().lerp(new THREE.Color(1,1,1),.25));s.objs.push(m2);s.g.add(new THREE.Mesh(geo.veias,m2))}
          if(geo.cor){var m3=mxRaio(new THREE.Color(1,1,1).lerp(s.cor,.35));s.objs.push(m3);s.g.add(new THREE.Mesh(geo.cor,m3))}}});
      acordar();
    }).catch(function(e){console.warn('[site] figura do beco não carregou:',e.message)});
    /* a distorção leve: a cena vai para uma textura e um quadro inteiro a desenha empurrando os pixels na frente da onda */
    UQ={tex:{value:null},cen:{value:new THREE.Vector2(.5,.5)},raio:{value:-1},amp:{value:0},asp:{value:1}};
    cenaQ=new THREE.Scene();camQ=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    cenaQ.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:UQ,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'uniform sampler2D tex;uniform vec2 cen;uniform float raio;uniform float amp;uniform float asp;varying vec2 u;'+
        'void main(){vec2 d=u-cen;d.x*=asp;float l=length(d);float w=raio<0.?0.:exp(-pow((l-raio)/.035,2.));vec2 o=(d/max(l,1e-4))*w*amp*.014;o.x/=asp;'+
        'vec3 c=vec3(texture2D(tex,u-o*1.25).r,texture2D(tex,u-o).g,texture2D(tex,u-o*.75).b);float vin=1.-smoothstep(.35,1.25,length((u-.5)*vec2(1.,1.1))*1.6);gl_FragColor=vec4(c*vin,1.);}'})));
    return true;
  }
  function medirR(){if(!r)return;r.setSize(W,H,false);cam.aspect=W/H;cam.fov=cam.aspect<1.3?Math.min(62,42*1.3/cam.aspect):42;cam.updateProjectionMatrix();
    var bw=Math.max(2,Math.round(W*PR)),bh=Math.max(2,Math.round(H*PR));
    if(rt)rt.setSize(bw,bh);else{rt=(r.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget)?new THREE.WebGLMultisampleRenderTarget(bw,bh):new THREE.WebGLRenderTarget(bw,bh);UQ.tex.value=rt.texture}
    UQ.asp.value=W/H;ondas.forEach(function(o){o.U.px.value=H*PR/(2*Math.tan(cam.fov*Math.PI/360))})}
  function relaxar(s,t){/* acende rápido e apaga devagar */var k=t-s.tHit;s.rev=k<0?0:k<.15?k/.15:Math.max(0,Math.pow(1-(k-.15)/3.6,1.6));}
  function quadro(t,dt){
    var rr=[-9,-9,-9],aa=[0,0,0],dist=-1,ampD=0;
    ondas.forEach(function(o,i){var k=(t-o.t0)/DUR;o.ativa=k>=0&&k<1;o.objs.forEach(function(x){x.visible=o.ativa});if(!o.ativa)return;
      var e=1-Math.pow(1-k,1.6),raio=e*RMAX;rr[i]=raio;aa[i]=Math.pow(1-k,.8);o.U.k.value=k;o.U.a.value=(1-k)*.9;o.casca.scale.setScalar(Math.max(.01,raio*.985));
      SUP.forEach(function(s,j){if(!o.hitP[j]&&raio>=s.d){o.hitP[j]=1;Som.baque(s.pan,Math.max(.25,1-s.d/9),s.tipo);Som.sopro(s.pan,.5*(1-s.d/10),.7)}});
      SEG.forEach(function(s,j){if(!o.hitS[j]&&raio>=s.d){o.hitS[j]=1;s.tHit=t}});
      if(raio>dist){dist=raio;ampD=1-k}});
    U.uR.value.set(rr[0],rr[1],rr[2]);U.uA.value.set(aa[0],aa[1],aa[2]);
    SEG.forEach(function(s){if(CALMO)s.rev=1;else relaxar(s,t);s.objs.forEach(function(m){m.uniforms.rev.value=s.rev});(s.linhas||[]).forEach(function(m){m.opacity=s.rev})});
    /* a distorção acompanha a onda mais nova: centro e raio projetados na tela */
    if(dist>0){v.copy(C).project(cam);UQ.cen.value.set(v.x*.5+.5,v.y*.5+.5);vd.set(1,0,0).applyQuaternion(cam.quaternion).multiplyScalar(dist).add(C).project(cam);
      UQ.raio.value=Math.hypot((vd.x-v.x)*.5*UQ.asp.value,(vd.y-v.y)*.5);UQ.amp.value=CALMO?0:ampD}else UQ.raio.value=-1;
    r.setRenderTarget(rt);r.render(cena,cam);r.setRenderTarget(null);r.render(cenaQ,camQ);
    /* os rótulos dos segredos, projetados, presos ao quadro e empurrados para baixo quando dois se encostam */
    var vis=[];SEG.forEach(function(s){var on=s.rev>.04;s.on=on;if(on){v.copy(s.rot).project(cam);if(!s.lw)s.lw=s.el.offsetWidth;
      s.lx=clamp((v.x*.5+.5)*W,s.lw/2+4,W-s.lw/2-4);s.ly=clamp((-v.y*.5+.5)*H,24,H-4);vis.push(s)}});
    vis.sort(function(a,b){return a.ly-b.ly});vis.forEach(function(s,i){for(var j=0;j<i;j++){var o=vis[j];if(Math.abs(s.lx-o.lx)<(s.lw+o.lw)/2+6&&Math.abs(s.ly-o.ly)<22)s.ly=o.ly+22}});
    SEG.forEach(function(s){if(s.on)s.el.style.transform='translate('+s.lx.toFixed(1)+'px,'+s.ly.toFixed(1)+'px)';s.el.style.opacity=s.on?Math.min(1,s.rev*1.6).toFixed(2):'0'});
  }
  function laco(ms){
    if(!ativo||!visivel||document.hidden){rodando=false;return}
    var t=ms/1000,dt=clamp(t-ant,0,.05);ant=t;relogio=t;
    if(Modal.algum()){sair();rodando=false;return}
    if(!segura&&t-ultOnda>4.4){sair();rodando=false;return}
    quadro(t,dt);
    if(CALMO){rodando=false;return}
    requestAnimationFrame(laco);
  }
  function acordar(){if(!r||!ativo||!visivel)return;if(CALMO){quadro(performance.now()/1000,0);return}if(!rodando){rodando=true;ant=performance.now()/1000;requestAnimationFrame(laco)}}
  /* 20/12: as faiscas do sonar do jogo (Niagara, webm com alfa) saem junto com a onda; quem nao toca webm ve so a onda */
  var fx=null;function faiscas(){if(window.__leve)return;if(!fx){fx=document.createElement('video');if(!fx.canPlayType('video/webm; codecs="vp9"'))return fx=0;fx.muted=true;fx.playsInline=true;fx.preload='auto';fx.className='beco-fx';fx.src='img/sonar/faiscas_frente.webm';caixa.insertBefore(fx,rots)}if(fx&&(fx.paused||fx.ended||fx.currentTime>1.7)){try{fx.currentTime=0}catch(e){}var p=fx.play();if(p&&p.catch)p.catch(function(){})}}
  function sair(){if(!ativo)return;ativo=false;caixa.classList.remove('on');palco.classList.remove('beco-on');clearTimeout(tSair)}
  function entrar(){if(!r&&!construir())return false;if(!ativo){ativo=true;caixa.classList.add('on');palco.classList.add('beco-on');medirR()}return true}
  new IntersectionObserver(function(es){visivel=es[0].isIntersecting;if(visivel)acordar()},{rootMargin:'60px'}).observe(caixa);
  return {
    /* a caixa do sonar (em volta do rosto) é o quadro da cena */
    caixa:function(l,t,w,h){var mw=Math.max(1,Math.round(w)),mh=Math.max(1,Math.round(h));caixa.style.left=l+'px';caixa.style.top=t+'px';
      if(mw!==W||mh!==H){W=mw;H=mh;caixa.style.width=W+'px';caixa.style.height=H+'px';if(r){medirR();acordar()}}},
    onda:function(){if(!entrar())return;var t=CALMO?performance.now()/1000:(rodando?relogio:performance.now()/1000);ultOnda=t;
      if(CALMO){clearTimeout(tSair);acordar();return}
      faiscas();
      var o=ondas.reduce(function(a,b){return a.t0<b.t0?a:b});o.t0=t;o.hitS={};o.hitP={};ondas.forEach(function(x){x.U.cor.value.copy(NEON)});acordar()},
    segura:function(on){segura=on;if(!on){ultOnda=Math.max(ultOnda,rodando?relogio:performance.now()/1000);if(CALMO){clearTimeout(tSair);tSair=setTimeout(sair,4400)}}},
    ativo:function(){return ativo},sair:sair};
}

function abrirRessonancia(D,S){
  var lista=(D.universo||{}).ressonancia||[],CO=D.constelacao||{},ramos=CO.ramos||[],R4=CO.rodada4||{},AL=D.alquimia||{},AZ=R4.azimute_por_ramo||{};
  var sec=$('#sentidos'),palco=$('#res-palco'),con=$('#con'),orbes=$('#auras'),estado=$('#res-estado'),rosto=$('#sent-rosto'),n=lista.length;
  if(!n){sec.hidden=true;return}
  function semAcento(s){return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
  var ramoDe=lista.map(function(r,i){var c=semAcento(r.nome).slice(0,4);return ramos.filter(function(x){return semAcento(x.id).indexOf(c)===0})[0]||ramos[i]||{}});
  var ramoPorId={};ramos.forEach(function(r){ramoPorId[r.id]=r});
  function iRamo(id){for(var k=0;k<ramoDe.length;k++)if(ramoDe[k].id===id)return k;return -1}
  var GESTO=[['sang',0,'pulso de cura'],['col',1,'golpe e estilhaço'],['fle',2,'onda fria'],['mel',3,'sombra']];
  function tipo(r,i){var c=semAcento(r.nome),a=GESTO.filter(function(g){return c.indexOf(g[0])===0})[0];return a||[0,i%4,'']}
  orbes.innerHTML=lista.map(function(r,i){return '<button class="orbe" type="button" style="--c:'+esc(r.cor)+';--r:url('+esc(ramoDe[i].runa||'')+')" aria-pressed="false" title="'+esc(r.nome)+'" aria-label="'+esc(r.nome)+': '+esc(r.efeito)+'"><i></i><span>'+esc(r.nome)+'</span></button>'}).join('');
  /* os nós reais da árvore, na ordem em que a rolagem revela: do coração para fora, uma ramificação de cada vez */
  function dist(o){return Math.hypot((o.x-.5)*1.531,o.y-.5)}
  var d2={};(CO.nos||[]).forEach(function(o){d2[o.id]=o});
  var nos=(R4.nos&&R4.nos.length)?R4.nos.slice().sort(function(a,b){return a.ordem-b.ordem}).map(function(o){var q=d2[o.id]||{};
      return {id:o.id,nome:o.nome,ramo:o.ramo,runa:o.runa||q.runa,pri:o.principal,efeito:o.o_que_da,custo:o.custo,req:o.requisito,fam:o.familia,q:o.destrava_q,x:q.x,y:q.y,p3:o.pos3d||{x:0,y:0,z:0}}})
    :(CO.nos||[]).slice().sort(function(a,b){return dist(a)-dist(b)}).map(function(o,k){
      return {id:o.id,nome:o.nome,ramo:o.ramo,runa:o.runa,pri:o.principal,efeito:o.efeito,custo:o.custo_pontos+(o.custo_pontos>1?' pontos':' ponto')+' de Ressonância',q:o.abre_q,x:o.x,y:o.y,p3:{x:(o.x-.5)*1.7,y:1-o.y*2,z:Math.sin(k*2.4)*.55}}});
  var idx={};nos.forEach(function(o,k){idx[o.id]=k});
  var lig=(CO.ligacoes||[]).map(function(l){return [l[0]==='coracao'?-1:idx[l[0]],idx[l[1]]]}).filter(function(l){return l[0]!=null&&l[1]!=null}).sort(function(a,b){return a[1]-b[1]});
  $('#con-nos').innerHTML=nos.map(function(o,k){return '<button class="no'+(o.pri?' pri':'')+'" type="button" data-k="'+k+'" data-ramo="'+esc(o.ramo)+'" aria-pressed="false" style="--x:'+(o.x==null?.5:o.x)+';--y:'+(o.y==null?.5:o.y)+';--r:url('+esc(o.runa)+')" aria-label="'+esc(o.nome)+': '+esc(o.efeito)+'" title="'+esc(o.nome)+'"><i></i></button>'}).join('');
  var elNos=$$('.no',sec),elFios=[],ficha=$('#no-ficha');
  var atual=-1,auto=true,livre=!PRESO,qAt=-1,cenas=null,fichaK=-1; /* rodada 7: cenas = a rolagem em cenas (só com o palco preso); fichaK = o nó da ficha */
  var fig=abrirFigura({nos:nos,ligacoes:lig,az:AZ,desloc:0, /* rodada 6: a figura no centro da própria constelação (o palco agora é centrado) */
    aoProjetar:function(i,x,y,s,zf){var e=elNos[i].style;e.left=x.toFixed(1)+'px';e.top=y.toFixed(1)+'px';e.setProperty('--ps',s.toFixed(3));e.setProperty('--f',clamp(.5+zf*.62,0,1).toFixed(2));e.zIndex=zf>0?2:0},
    aoFrente:function(id,sozinha){if(sozinha&&livre&&auto&&!sec.classList.contains('alquimia')){var i=iRamo(id);if(i>=0&&i!==atual)mostrar(i,false)}}});
  if(fig)con.classList.add('tres');
  else{ /* sem WebGL: a constelação plana da rodada 3 */
    palco.classList.add('sem3d');var pos={coracao:{x:.5,y:.5}};nos.forEach(function(o){pos[o.id]=o});
    $('#con-fios').innerHTML=(CO.ligacoes||[]).map(function(l){var a=pos[l[0]],b=pos[l[1]];if(!a||!b||a.x==null||b.x==null)return '';return '<line data-k="'+idx[l[1]]+'" data-ramo="'+esc(b.ramo||'')+'" x1="'+(a.x*1000)+'" y1="'+(a.y*1000)+'" x2="'+(b.x*1000)+'" y2="'+(b.y*1000)+'"/>'}).join('');
    elFios=$$('#con-fios line');
  }
  function mostrar(i,tocar){
    atual=i;var r=lista[i],g=tipo(r,i),rm=ramoDe[i];
    sec.style.setProperty('--aura',r.cor);sec.style.setProperty('--neon',rm.cor_neon||r.cor);
    $('#aura-nome').textContent=r.nome;$('#aura-efeito').textContent=r.efeito;$('#aura-gesto').textContent=tocar&&g[2]?'Animação: '+g[2]:'';
    $$('.orbe',orbes).concat($$('#cn-ramos button')).forEach(function(b){b.setAttribute('aria-pressed',+(b.getAttribute('data-i')||$$('.orbe',orbes).indexOf(b))===i?'true':'false')});
    elNos.concat(elFios).forEach(function(e){e.classList.toggle('do-ramo',e.getAttribute('data-ramo')===rm.id)});
    palco.classList.remove('fx-0','fx-1','fx-2','fx-3','toca');palco.classList.add('fx-'+g[1]);
    if(fig){fig.cor(r.cor,rm.cor_neon);fig.foco(rm.id,r.cor)}
    if(tocar){void palco.offsetWidth;palco.classList.add('toca');if(fig)fig.tocar(g[1])}
  }
  /* rodada 6: o estado só informa; soltar o giro é o Coração (antes havia um segundo botão aqui, repetido) */
  function rotulo(){estado.textContent=CALMO?'clique numa Ressonância ou num nó':cenas?(auto?'o giro está solto · role para a próxima Ressonância':'role para a próxima Ressonância · arraste para girar · clique num nó'):auto?'os nós giram em volta dela · arraste para girar':'parado em '+((lista[atual]||{}).nome||'')+' · o Coração solta o giro'}
  function prender(i){auto=false;if(fig)fig.girarPara(AZ[ramoDe[i].id]||0);rotulo()}
  function marca(b){elNos.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')})}
  /* a runa escolhe a ramificação e a ficha passa a falar dela: o primeiro nó do ramo (antes ficava o último nó revelado, de outro ramo) */
  function fichaDoRamo(i){var id=ramoDe[i].id,k=-1;nos.forEach(function(o,j){if(o.ramo===id&&(k<0||(o.pri&&!nos[k].pri)))k=j});if(k>=0){fichaDo(nos[k],k);if(elNos[k])marca(elNos[k])}}
  $$('.orbe',orbes).forEach(function(b,i){b.addEventListener('click',function(){if(cenas){cenas.ir(i);return}mostrar(i,true);prender(i);fichaDoRamo(i)})});
  function fichaDo(o,k){
    fichaK=o?k:-1;
    ficha.classList.toggle('vazia',!o);
    ficha.innerHTML=o?'<p class="nf-cab"><i class="runa" style="--r:url('+esc(o.runa)+')"></i>'+esc((ramoPorId[o.ramo]||{}).nome||'')+(o.fam?' · '+esc(o.fam):'')+'<span>'+dois(k+1)+' / '+dois(nos.length)+'</span></p><b>'+esc(o.nome)+'</b><p class="nf-da">'+esc(o.efeito)+'</p>'+
        '<dl><div><dt>Custo</dt><dd>'+esc(o.custo)+'</dd></div>'+(o.req?'<div><dt>Requisito</dt><dd>'+esc(o.req)+'</dd></div>':'')+'</dl>'+(o.q?'<p class="nf-q">abre o Q</p>':'')
      :'<small>'+nos.length+' nós na árvore · clique numa runa da constelação</small>';
    if(o){ficha.classList.remove('entra');void ficha.offsetWidth;ficha.classList.add('entra')}
  }
  /* clicar num nó: ela olha as mãos, a órbita traz a ramificação dele para a frente e o box diz o que ele dá */
  $('#con-nos').addEventListener('click',function(e){var b=e.target.closest('.no');if(!b)return;var k=+b.getAttribute('data-k'),o=nos[k],i=iRamo(o.ramo);
    if(Date.now()-arrastou<250)return; /* o fim de um arrasto não conta como clique */
    marca(b);if(fig)fig.maos();if(i>=0){mostrar(i,i!==atual);prender(i)}fichaDo(o,k);abrirNo(o,k,b)});
  /* o modal do nó: nome, o que dá, custo e requisito, só com o que o dado tem (dados/projeto.json -> constelacao.rodada4.nos) */
  var mNo=$('#m-no');
  function abrirNo(o,k,gatilho){
    var i=iRamo(o.ramo),rm=ramoPorId[o.ramo]||{},cor=(lista[i]||{}).cor||rm.cor||'';
    if(cor)mNo.style.setProperty('--aura',cor);
    $('#mn-cab').innerHTML=(o.runa?'<i class="runa" style="--r:url('+esc(o.runa)+')"></i>':'')+esc(rm.nome||'')+(o.fam?' · '+esc(o.fam):'')+'<span>'+dois(k+1)+' / '+dois(nos.length)+'</span>';
    $('#mn-tit').textContent=o.nome||'';$('#mn-da').textContent=o.efeito||'';$('#mn-da').hidden=!o.efeito;
    $('#mn-dl').innerHTML=(o.custo?'<div><dt>Custo</dt><dd>'+esc(o.custo)+'</dd></div>':'')+(o.req?'<div><dt>Requisito</dt><dd>'+esc(o.req)+'</dd></div>':'');
    $('#mn-dl').hidden=!(o.custo||o.req);$('#mn-q').hidden=!o.q;
    Modal.abrir(mNo,gatilho);
  }
  $('#mn-ok').addEventListener('click',function(){Modal.fechar(mNo)});
  /* a barra de navegação: HOME, um atalho por ramo, zoom e som */
  var cnR=$('#cn-ramos'),arrastou=0;
  cnR.innerHTML=lista.map(function(r,i){return '<button type="button" style="--c2:'+esc(r.cor)+'" aria-pressed="false" data-i="'+i+'"><i class="runa" style="--r:url('+esc(ramoDe[i].runa||'')+')" aria-hidden="true"></i>'+esc(r.nome)+'</button>'}).join('');
  cnR.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var i=+b.getAttribute('data-i');if(cenas){cenas.ir(i);return} /* rodada 7: o atalho leva a rolagem até a cena */mostrar(i,true);prender(i);fichaDoRamo(i)});
  var tHome=0;
  $('#cn-home').addEventListener('click',function(){
    auto=true;marca(null);fichaDo(null);clearTimeout(tHome);if(cenas)cenas.solta(); /* com as cenas, a próxima rolagem devolve a ficha do nó */
    if(fig){fig.home();tHome=setTimeout(function(){if(auto&&(livre||cenas))fig.soltar()},2200)}
    rotulo();
  });
  $$('#cn-fim [data-z]').forEach(function(b){b.addEventListener('click',function(){if(fig)fig.zoom(+b.getAttribute('data-z'))})});
  if(!fig)$$('#cn-fim [data-z]').forEach(function(b){b.hidden=true});
  Som.ligar($('#cn-fim .cn-som'),'Som do site');
  /* arrastar na constelação gira a órbita (na horizontal; a vertical continua rolando a página) */
  if(fig){var ax=null,soma=0;
    con.addEventListener('pointerdown',function(e){if(e.button>0)return;ax=e.clientX;soma=0});
    con.addEventListener('pointermove',function(e){if(ax==null)return;var dx=e.clientX-ax;ax=e.clientX;soma+=Math.abs(dx);
      if(soma>6){if(!con.classList.contains('arrasta')){con.classList.add('arrasta');try{con.setPointerCapture(e.pointerId)}catch(x){}if(auto){auto=false;rotulo()}}fig.arrastar(dx)}});
    ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){con.addEventListener(n,function(){if(con.classList.contains('arrasta'))arrastou=Date.now();ax=null;con.classList.remove('arrasta')})});
  }
  /* abas: Ressonância | Alquimia */
  var aR=$('#aba-res'),aA=$('#aba-alq'),pA=$('#p-alq'),m=AL.mestre||{};
  if((AL.receitas||[]).length){
    pA.innerHTML='<div class="alq-cab">'+(m.imagem?'<img src="'+esc(m.imagem)+'" alt="Retrato de '+esc(m.nome)+'" loading="lazy">':'')+'<div><p class="mono">'+esc(m.nome)+' · '+esc(m.papel)+'</p><blockquote>“'+esc(m.fala)+'”</blockquote></div></div>'+
      '<p class="nota">'+esc(AL.o_que_existe||'')+'</p><ul class="alq-lista">'+AL.receitas.map(function(r){var prop=/proposta/i.test(r.tipo);
        return '<li style="--c:'+esc(r.cor)+'"><i class="runa" style="--r:url('+esc(r.runa)+')"></i><div><b>'+esc(r.nome)+'</b><small>'+(prop?'<span class="selo-prop">proposta</span>':esc(r.tipo))+'</small><p>'+esc(r.efeito)+'</p><p>'+esc(r.onde||'')+'</p></div></li>'}).join('')+'</ul>'+
      (AL.lore?'<p class="nota">'+esc(AL.lore)+'</p>':'');
  }else aA.hidden=true;
  function aba(alq){sec.classList.toggle('alquimia',alq);aR.setAttribute('aria-selected',alq?'false':'true');aA.setAttribute('aria-selected',alq?'true':'false');pA.hidden=!alq;$('#p-res').hidden=alq}
  aR.addEventListener('click',function(){if(cenas){cenas.ir(0);return}aba(false)});aA.addEventListener('click',function(){if(cenas){cenas.ir(cenas.alq);return}aba(true)});
  /* o mesmo rosto de cima desce até o texto enquanto a seção entra na tela */
  if(PRESO){var rafR=0,desce=function(){rafR=0;var r=sec.getBoundingClientRect();rosto.style.setProperty('--q',clamp(1-r.top/window.innerHeight,0,1).toFixed(3))};
    window.addEventListener('scroll',function(){if(!rafR)rafR=requestAnimationFrame(desce)},{passive:true});desce()}
  mostrar(0,false);rotulo();fichaDo(null);
  var sonar=abrirSonar(sec,palco,rosto,$('#sent-x'),lista);
  /* a rolagem: 0 rosto e o X (olho branco) · 1 só o coração · 2 veias que ramificam e o corpo · 3 a constelação, nó por nó · 4 livre */
  var E1=.12,E2=.21,E3=.39,E4=.93;
  function suave(x){return x*x*(3-2*x)}
  if(!PRESO){ /* sem a rolagem presa (celular, tela baixa, movimento reduzido): a constelação inteira de uma vez, como na rodada 6 */
  fluxo(sec,function(p){
    var et=!PRESO?4:p<E1?0:p<E2?1:p<E3?2:p<E4?3:4,total=nos.length;
    palco.setAttribute('data-et',et);
    if(PRESO){rosto.style.setProperty('--branco',clamp((p-.05)/.02,0,1).toFixed(2));palco.classList.toggle('x-on',p>=.05&&p<E1);con.style.opacity=clamp((p-E1+.03)/.03,0,1).toFixed(2)}
    sonar.atualizar();
    var quantos=PRESO?Math.min(total,Math.floor(clamp((p-E3)/(E4-E3),0,1)*(total+.6))):total;
    elNos.forEach(function(e,k){e.classList.toggle('on',k<quantos)});
    elFios.forEach(function(e){e.classList.toggle('on',+e.getAttribute('data-k')<quantos)});
    if(fig){fig.camera(suave(clamp((p-E2)/(E3-E2-.02),0,1)));fig.revela(clamp((p-E2)/(E3-E2-.04),0,1),clamp((p-E2-.05)/.09,0,1));fig.espaco(clamp((p-E3+.07)/.07,0,1));fig.mostra(quantos);fig.gira(et>=3)}
    var era=livre;livre=et===4;
    if(et===3&&quantos>0&&quantos!==qAt){var o=nos[quantos-1],i=iRamo(o.ramo);if(i>=0&&i!==atual)mostrar(i,false);if(fig)fig.girarPara(AZ[o.ramo]||0);fichaDo(o,quantos-1);marca(null)}
    if(et===3&&quantos===0&&qAt!==0)fichaDo(null);
    if(livre&&!era&&PRESO){if(auto&&fig)fig.soltar();rotulo()}
    qAt=quantos;
  });
  return;
  }
  /* ---------- rodada 7 (pedido do dono): o campo das Ressonâncias em CENAS. Cada Ressonância e a Alquimia são uma cena da rolagem; a troca
     acontece em camadas, como um vídeo esfregado pelo scroll: a nebulosa (lenta, perto do fundo), a constelação (desfoca e respira), a figura
     (recua um pouco), a ficha (varre para fora e volta, com a troca escondida no meio do corte) e a tipografia grande (rápida, de lado a lado)
     andam em tempos e velocidades diferentes. Tudo vem do progresso da rolagem (ScrollTrigger com scrub), então volta igual ao rolar para cima.
     Os botões (atalhos, abas) só levam a rolagem até a cena: um mecanismo só. A ficha fica presa ao nó por uma linha na cor da Ressonância.
     Com --telas 9 (eram 8) os três primeiros estágios mantêm a mesma altura em pixels. ---------- */
  E1=.105;E2=.184;E3=.341;
  var temAlq=!aA.hidden,NC=n+(temAlq?1:0),L=(1-E3)/NC,JAN=.36*L;
  var porRamo=lista.map(function(r,i){var id=ramoDe[i].id,a=[];nos.forEach(function(o,k){if(o.ramo===id)a.push(k)});return a});
  var nomesC=lista.map(function(r){return r.nome}).concat(temAlq?['Vantagens']:[]),coresC=lista.map(function(r){return r.cor}).concat(temAlq?['#E8B04A']:[]);
  var neb=document.createElement('div');neb.className='res-neb';neb.setAttribute('aria-hidden','true');neb.innerHTML=coresC.map(function(c){return '<i style="--c:'+esc(c)+'"></i>'}).join('');
  var mega=document.createElement('div');mega.className='res-mega';mega.setAttribute('aria-hidden','true');mega.innerHTML=nomesC.map(function(nm,j){return '<span style="--c:'+esc(coresC[j])+';--n:'+Math.max(4,String(nm).length)+'">'+esc(nm)+'</span>'}).join('');
  palco.insertBefore(neb,palco.firstChild);palco.insertBefore(mega,con);
  var liga=document.createElementNS('http://www.w3.org/2000/svg','svg');liga.setAttribute('class','res-liga');liga.setAttribute('aria-hidden','true');
  liga.innerHTML='<path/><circle r="6"/><rect x="-4" y="-4" width="8" height="8"/>';palco.appendChild(liga);
  var spM=$$('span',mega),spN=$$('i',neb),txt=$('.sent-txt',palco),cvF=$('#gl-figura'),camNos=$('#con-nos'),pRes=$('#p-res'),lPath=$('path',liga),lCirc=$('circle',liga),lRect=$('rect',liga);
  function ez(x){return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2}
  function az(i){return AZ[(ramoDe[i]||{}).id]||0}
  var cenaAt=-1,ultAt=-1,esperaToque=-1,corte=0,alqAt=false,fyAt=null,topoTxt=0;
  function alquimia(on){if(on===alqAt)return;alqAt=on;sec.classList.toggle('alquimia',on);aR.setAttribute('aria-selected',on?'false':'true');aA.setAttribute('aria-selected',on?'true':'false');pRes.hidden=on}
  function camadas(p){
    for(var j=0;j<NC;j++){var s0=E3+j*L,tin=clamp((p-(s0-JAN/2))/JAN,0,1),tout=j<NC-1?clamp((p-(s0+L-JAN/2))/JAN,0,1):0,xm,om,e;
      /* tipografia grande: a camada mais rápida, atravessa a tela */
      if(tout>0){e=ez(clamp(tout/.7,0,1));xm=-38*e;om=1-e}else{e=ez(clamp((tin-.3)/.7,0,1));xm=38*(1-e);om=e}
      var sm=spM[j].style;sm.transform='translate3d('+xm.toFixed(2)+'vw,0,0)';sm.opacity=om.toFixed(3);sm.filter=om>.985?'none':'blur('+((1-om)*12).toFixed(1)+'px)';
      /* nebulosa: a mais lenta, anda pouco e funde uma cor na outra */
      var on=tout>0?1-ez(tout):ez(tin),xn=tout>0?-9*ez(tout):11*(1-ez(tin)),sn=spN[j].style;
      sn.transform='translate3d('+xn.toFixed(2)+'vw,0,0) scale('+(1.1-.1*on).toFixed(3)+')';sn.opacity=on.toFixed(3);
      /* a Alquimia sobe de baixo, desvelada de cima para baixo */
      if(j===NC-1&&temAlq){om*=.42;sm.opacity=om.toFixed(3); /* atrás da lista da Alquimia a tipografia fica mais baixa, para ler */
        var ea=ez(clamp((tin-.35)/.65,0,1)),sa=pA.style;pA.hidden=!(ea>0);sa.opacity=ea.toFixed(3);sa.clipPath='inset(0 0 '+((1-ea)*100).toFixed(1)+'% 0)';sa.transform='translate3d(0,'+((1-ea)*40).toFixed(1)+'px,0)'}
    }
    /* o corte entre duas cenas: b sobe e desce (0..1..0) dentro da janela em volta da fronteira */
    var b=0,tb=-1,kb=-1;for(var k=1;k<NC;k++){var t=(p-(E3+k*L-JAN/2))/JAN;if(t>0&&t<1){tb=t;kb=k;b=Math.sin(t*Math.PI)}}
    var cn=camNos.style;cn.transform='scale('+(1+.08*b).toFixed(3)+')';cn.filter=b>.01?'blur('+(b*3.2).toFixed(1)+'px)':'none';cn.opacity=(1-.75*b).toFixed(3);
    var cf=cvF.style;cf.transform='scale('+(1-.04*b).toFixed(3)+')';cf.opacity=(1-.35*b).toFixed(3); /* sem blur no canvas: com a máscara das bordas ele marcava um retângulo */
    var ts=txt.style;
    if(tb>=0){var e3=ez(tb<.5?tb*2:(1-tb)*2);ts.clipPath=tb<.5?'inset(-30px '+(e3*100).toFixed(1)+'% -30px -30px)':'inset(-30px -30px -30px '+(e3*100).toFixed(1)+'%)';ts.opacity=(1-e3*.75).toFixed(3);ts.filter=e3>.01?'blur('+(e3*5).toFixed(1)+'px)':'none';ts.setProperty('--dy',((tb<.5?-22:22)*e3).toFixed(1)+'px')}
    else{ts.clipPath='';ts.opacity='';ts.filter='';ts.setProperty('--dy','0px')}
    corte=b;return {tb:tb,kb:kb};
  }
  var P0=.27;function cenaFn(p){
    p=p<P0?p/P0*E1:E1+(p-P0)/(1-P0)*(1-E1);if(RC.sonar2&&RC.sonar2.f)RC.sonar2.f(p,E1);
    var et=p<E1?0:p<E2?1:p<E3?2:3,c=clamp(Math.floor((p-E3)/L),0,NC-1),alq=temAlq&&et===3&&c===NC-1;
    if(alq)et=4;
    palco.setAttribute('data-et',et);
    rosto.style.setProperty('--branco',clamp((p-.044)/.018,0,1).toFixed(2));palco.classList.toggle('x-on',p>=.044&&p<E1);con.style.opacity=clamp((p-E1+.026)/.026,0,1).toFixed(2);
    sonar.atualizar();
    var cr=camadas(p);
    /* quais nós estão acesos: os das cenas já vistas e, na cena atual, um a um enquanto ela se assenta */
    var vis=nos.map(function(){return false}),ult=-1;
    if(et>=3){for(var j=0;j<Math.min(c,n);j++)porRamo[j].forEach(function(k){vis[k]=true});
      if(c<n){var u=(p-(E3+c*L))/L,lk=porRamo[c],qn=Math.max(1,Math.round(clamp((u-.08)/.5,0,1)*lk.length));lk.slice(0,qn).forEach(function(k){vis[k]=true});ult=lk[qn-1]}
      else vis=vis.map(function(){return true})}
    elNos.forEach(function(e,k){e.classList.toggle('on',vis[k])});
    if(fig){fig.camera(suave(clamp((p-E2)/(E3-E2-.017),0,1)));fig.revela(clamp((p-E2)/(E3-E2-.034),0,1),clamp((p-E2-.042)/.076,0,1));fig.espaco(clamp((p-E3+.06)/.06,0,1));fig.visiveis(vis);fig.gira(et>=3)}
    alquimia(alq);
    if(et===3){
      if(c!==cenaAt){cenaAt=c;mostrar(c,false);if(fig&&cr.tb<0){auto=false;fig.girarPara(az(c))}rotulo()}
      if(ult>=0&&ult!==ultAt){ultAt=ult;fichaDo(nos[ult],ult);marca(elNos[ult])}
      /* no corte, a órbita gira de um ramo para o outro junto com a rolagem (pelo caminho mais curto) */
      if(fig&&cr.tb>=0&&cr.kb<n){var a0=az(cr.kb-1),a1=az(cr.kb),d=((a1-a0+540)%360)-180;auto=false;fig.girarPara(a0+d*ez(cr.tb))}
      if(esperaToque===c&&cr.tb<0){esperaToque=-1;mostrar(c,true);if(fig)fig.girarPara(az(c))}
    }else if(et<3){cenaAt=-1;ultAt=-1}
    else{cenaAt=c;ultAt=-1}
  }
  /* a âncora: a ficha desce até a altura do nó dela e uma linha na cor da Ressonância liga os dois (a cada quadro da figura) */
  function ancora(){
    var on=+palco.getAttribute('data-et')===3&&fichaK>=0&&!!elNos[fichaK]&&elNos[fichaK].classList.contains('on');
    liga.style.opacity=on?(1-corte).toFixed(3):'0';if(!on)return;
    if(!topoTxt)topoTxt=parseFloat(getComputedStyle(txt).top)||70;
    var P=palco.getBoundingClientRect(),nb=elNos[fichaK].getBoundingClientRect(),tb=txt.getBoundingClientRect(),fb=ficha.getBoundingClientRect();
    if(!nb.width||!tb.width)return;
    var x1=nb.left+nb.width/2-P.left,y1=nb.top+nb.height/2-P.top;
    /* a ficha procura a altura do nó (o cabeçalho dela 26 px acima), sem sair do palco nem cobrir a barra de baixo */
    var alvo=clamp(y1-(fb.top-tb.top)-26-topoTxt,0,Math.max(0,P.height-tb.height-104-topoTxt));
    fyAt=fyAt==null?alvo:fyAt+(alvo-fyAt)*.16;txt.style.setProperty('--fy',fyAt.toFixed(1)+'px');
    var x2=tb.left-P.left,y2=fb.top-P.top+26,mx=x1+(x2-x1)*.55,r0=nb.width/2+4;
    lPath.setAttribute('d','M'+(x1+r0).toFixed(1)+' '+y1.toFixed(1)+'C'+mx.toFixed(1)+' '+y1.toFixed(1)+' '+mx.toFixed(1)+' '+y2.toFixed(1)+' '+(x2-6).toFixed(1)+' '+y2.toFixed(1));
    lCirc.setAttribute('cx',x1.toFixed(1));lCirc.setAttribute('cy',y1.toFixed(1));lCirc.setAttribute('r',r0.toFixed(1));
    lRect.setAttribute('transform','translate('+(x2-6).toFixed(1)+' '+y2.toFixed(1)+') rotate(45)');
  }
  if(fig)fig.aoFim(ancora);
  var tw=null,prox={p:0};
  if(TEM_GSAP&&sec.id!=='sentidos'){tw=gsap.to(prox,{p:1,ease:'none',scrollTrigger:{trigger:sec,start:'top top',end:'bottom bottom',scrub:.6},onUpdate:function(){cenaFn(prox.p)}});cenaFn(prox.p)}
  else fluxo(sec,cenaFn);
  function irPara(pp){pp=pp<E1?pp/E1*P0:P0+(pp-E1)/(1-E1)*(1-P0);var y;if(tw&&tw.scrollTrigger){var st=tw.scrollTrigger;y=st.start+(st.end-st.start)*pp}else{var t=sec.getBoundingClientRect().top+window.scrollY;y=t+(sec.offsetHeight-window.innerHeight)*pp}
    window.scrollTo({top:y,behavior:'smooth'})}
  cenas={ir:function(i){var j=clamp(i,0,NC-1);esperaToque=j<n?j:-1;irPara(E3+j*L+(j<n?.66:.5)*L)},alq:NC-1,solta:function(){ultAt=-1}};
}

/* ---------- estátuas em 3D ---------- */
function abrirEstatuas(lista,modelos){
  var nicho=$('#nicho'),cv=$('#gl-estatua'),caixa=$('#estatuas'),hist=$('#estatua-historia'),btClose=$('#estatua-close');
  var itens=lista.map(function(e){var m=(modelos.modelos||[]).filter(function(x){return x.arquivo===e.arquivo})[0];return m?{e:e,m:m,grupo:null}:null}).filter(Boolean);
  function textos(e){
    hist.textContent=e.no_jogo||e.historia||'';
    $('#relato').hidden=!e.historia_real;$('#estatua-real').textContent=e.historia_real||'';
    $('#estatua-fontes').innerHTML=(e.fonte_real||[]).map(function(u,k){var h='';try{h=new URL(u).hostname.replace(/^www\./,'')}catch(x){}return '<a href="'+esc(u)+'" target="_blank" rel="noopener">Fonte '+(k+1)+': '+esc(h)+'</a>'}).join(' · ')+(e.credito?(e.fonte_real&&e.fonte_real.length?' · ':'')+esc(e.credito):'');
  }
  if(!itens.length){nicho.hidden=true;return null}
  var semGL=!window.THREE,atual=-1,perto=false,P=null;
  caixa.innerHTML=itens.map(function(it,i){return '<button type="button" aria-pressed="false">'+esc(it.e.nome)+'<span>'+dois(i+1)+'</span></button>'}).join('');
  if(!semGL){
    var cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.05,200),base=new THREE.Group();cena.add(base);
    cena.add(new THREE.AmbientLight(0x1a1c26,.5));
    var l1=new THREE.DirectionalLight(0xff1422,3.4);l1.position.set(-2.4,1.4,-2.6);cena.add(l1);
    var l2=new THREE.DirectionalLight(0x9cc0ff,1.7);l2.position.set(2.8,2.2,-1.4);cena.add(l2);
    var l3=new THREE.DirectionalLight(0xffb478,.62);l3.position.set(1.3,1.5,3);cena.add(l3);
    var arrasto=0,arrS=0,camPos=new THREE.Vector3(0,1,4),camAlvo=new THREE.Vector3(0,1,0),dPos=camPos.clone(),dAlvo=camAlvo.clone(),pronto=false;
    var enquadrar=function(){
      var it=itens[atual]; if(!it) return;
      var c=it.m.camera||{},cx=it.m.caixa_m||[1,2,1],fov=(c.fov||30);
      cam.fov=fov;cam.aspect=P.w/P.h;cam.updateProjectionMatrix();
      if(perto&&c.close_rosto){dPos.fromArray(c.close_rosto.posicao);dAlvo.fromArray(c.close_rosto.alvo);
        if(cam.aspect<1){var v=dPos.clone().sub(dAlvo);dPos.copy(dAlvo).addScaledVector(v,1/Math.max(.55,cam.aspect))}return}
      var t=Math.tan(fov*Math.PI/360),larg=Math.max(cx[0],cx[2]),d=Math.max(cx[1]/2/t,larg/2/(t*cam.aspect))*1.2;
      var de=new THREE.Vector3().fromArray(c.posicao||[1,1,3]).sub(new THREE.Vector3().fromArray(c.alvo||[0,1,0])).normalize();
      dAlvo.set(0,cx[1]*.5,0);dPos.copy(dAlvo).addScaledVector(de,d);
    };
    P=palco3D(cv,function(dt,t){
      var alvoGiro=perto?0:(CALMO?0:t*.22)+arrasto; arrS+=(alvoGiro-arrS)*(1-Math.exp(-dt*5)); base.rotation.y=arrS;
      camPos.lerp(dPos,1-Math.exp(-dt*3.2));camAlvo.lerp(dAlvo,1-Math.exp(-dt*3.2));
      cam.position.copy(camPos);cam.lookAt(camAlvo);
      if(Math.abs(alvoGiro-arrS)>.001||camPos.distanceTo(dPos)>.002) P.sujo=true;
      P.r.render(cena,cam);
    },{alfa:true});
    if(!P) semGL=true;
    else{
      P.r.outputEncoding=THREE.sRGBEncoding;P.r.setClearColor(0,0);P.aoMedir=enquadrar;
      btClose.addEventListener('click',function(){perto=!perto;btClose.setAttribute('aria-pressed',perto?'true':'false');btClose.textContent=perto?'Ver a estátua inteira':'Close no rosto';enquadrar();P.acordar()});
      var px=null;
      nicho.addEventListener('pointerdown',function(e){px=e.clientX;nicho.setPointerCapture(e.pointerId)});
      nicho.addEventListener('pointermove',function(e){if(px==null)return;arrasto+=(e.clientX-px)*.01;px=e.clientX;P.acordar()});
      ['pointerup','pointercancel'].forEach(function(n){nicho.addEventListener(n,function(){px=null})});
    }
  }
  if(semGL){nicho.classList.add('sem3d');btClose.hidden=true}
  function mostrar(i){
    if(i===atual) return; atual=i;perto=false;btClose.setAttribute('aria-pressed','false');btClose.textContent='Close no rosto';
    var it=itens[i];
    $$('button',caixa).forEach(function(b,k){b.setAttribute('aria-pressed',k===i?'true':'false')});
    textos(it.e);
    if(semGL) return;
    btClose.hidden=!(it.m.camera&&it.m.camera.close_rosto);
    itens.forEach(function(o,k){if(o.grupo)o.grupo.visible=k===i});
    enquadrar(); if(!pronto){camPos.copy(dPos);camAlvo.copy(dAlvo);pronto=true}
    if(!it.grupo&&!it.pedido){it.pedido=true;
      var silhueta=it.m.uso==='so_silhueta';
      lerGLB(it.e.arquivo,{semTextura:silhueta,aoPintar:function(){P.acordar()},material:silhueta?function(){return new THREE.MeshStandardMaterial({color:0x050506,roughness:.9,metalness:0,side:THREE.DoubleSide})}:null})
        .then(function(g){it.grupo=g;g.visible=itens[atual]===it;base.add(g);P.acordar()}).catch(function(e){console.warn('[site] estátua não carregou:',e.message)});}
    P.acordar();
  }
  $$('button',caixa).forEach(function(b,i){b.addEventListener('click',function(){mostrar(i)})});
  /* a estátua só carrega quando a peça dela é aberta no quadro */
  return {mostrar:function(arq){for(var k=0;k<itens.length;k++)if(itens[k].e.arquivo===arq){if(!semGL)P.medir();mostrar(k);textos(itens[k].e);if(!semGL)btClose.hidden=!(itens[k].m.camera&&itens[k].m.camera.close_rosto);return !semGL}return false},
    medir:function(){if(semGL)return;P.medir();setTimeout(function(){P.medir();enquadrar();camPos.copy(dPos);camAlvo.copy(dAlvo);P.acordar()},60)}};
}

/* ---------- a sala de investigações: a maquete se constrói com a rolagem (relevo, ruas, igrejas, prédios);
   pronta, fica estável na mesa: alfinetes, jornal e celular clicáveis, o quadro na parede, o corte do subsolo ---------- */
function abrirSala(D,S,M,MO,API){
  API=API||{};
  var CI=D.cidade||{},SA=CI.sala_de_investigacoes||{},SU=CI.subsolo||{},cfg=(S.maquete||{}).alfinetes||{};
  var SO=CI.sala_de_operacoes||{},FO=SO.fotos_dos_alfinetes||{},CH=((SO.bate_papo||{}).mensagens)||[];
  var PR=(MO||{}).props||[],CATS=((MO||{}).props_categorias||[]).slice();
  PR.forEach(function(p){if(p.categoria&&CATS.indexOf(p.categoria)<0)CATS.push(p.categoria)});
  /* a foto real de cada lugar: pelo id do alfinete, ou pelo nome quando o lugar fica fora da mesa */
  function chaveFoto(it){if(it.id&&FO[it.id])return it.id;var nm=it.nome.toLowerCase();return /ponte carlos/.test(nm)?'ponte_carlos':/nerudova/.test(nm)?'nerudova':/úvoz/.test(nm)?'uvoz':/kampa/.test(nm)?'mala_strana':/praça do castelo/.test(nm)?'praca_castelo':/rua dourada/.test(nm)?'rua_dourada':/fosso/.test(nm)?'fosso':/catedral/.test(nm)?'catedral':null}
  var MQ=((M||{}).modelos||[]).filter(function(m){return /maquete_praga/.test(m.arquivo)})[0]||{},locais=SA.locais||[];
  var usados={},pinos=(MQ.alfinetes||[]).map(function(a){
    var c=cfg[a.id]||{},l=c.local?locais.filter(function(x){return x.nome.indexOf(c.local)===0})[0]:null;if(l)usados[l.nome]=1;
    return {id:a.id,nome:l?l.nome:a.nome,linha:l?l.linha:(c.linha||''),pista:l?l.pista:(c.pista||''),fonte:l?l.fonte:(c.fonte||''),cabeca:a.cabeca,naMesa:true};
  });
  var itens=pinos.concat(locais.filter(function(l){return !usados[l.nome]}).map(function(l){return {id:null,nome:l.nome,linha:l.linha,pista:l.pista,fonte:l.fonte,naMesa:false}}));
  if(!itens.length){$('#sala').hidden=true;return}
  $('#locais').innerHTML=itens.map(function(it,i){return '<li'+(it.naMesa?'':' class="fora"')+'><button type="button" aria-pressed="false" data-i="'+i+'">'+esc(it.nome.replace(/\s*\(.*\)$/,''))+'</button></li>'}).join('');
  $('#sub-jogo').innerHTML=(SU.no_jogo||[]).map(function(t){return '<li>'+esc(t)+'</li>'}).join('');
  $('#sub-real').innerHTML=(SU.pesquisa_real||[]).map(function(p){var h='';try{h=new URL(p.fonte_url).hostname.replace(/^www\./,'')}catch(x){}
    return '<li>'+esc(p.texto)+' <em>'+(p.no_mapa?'no mapa do jogo':'fora do mapa')+'</em>'+(p.fonte_url?' · <a href="'+esc(p.fonte_url)+'" target="_blank" rel="noopener">'+esc(h)+'</a>':'')+'</li>'}).join('');
  $('#sub-nota').textContent='O subsolo do jogo é o da catedral; os fatos da cidade real têm a fonte ao lado. O corte desenhado na maquete é um esquema da história, não um levantamento.';
  /* a obra: quatro etapas com contador (números do próprio modelo) e os números da cidade contando junto */
  var CP=MQ.contagem_progressiva||{},E1=(MQ.etapas||{}).etapa1_topografia||{},FA=[[0,.26],[.26,.5],[.5,.72],[.72,1]];
  var ET=[{n:CP.camadas_de_relevo||0,nome:'Topografia',un:'camadas de relevo',txt:'O relevo real da colina, empilhado em '+(CP.camadas_de_relevo||0)+' camadas de '+num(E1.metros_reais_por_camada||4,0)+' metros.'},
    {n:CP.ruas||0,nome:'Ruas',un:'trechos de rua',txt:num(CP.ruas_km_reais||0,1)+' km do traçado real: ruas de carro, passagens de pedestre e a Ponte Carlos.'},
    {n:CP.igrejas||0,nome:'Igrejas',un:'igrejas, capelas e conventos',txt:'A catedral primeiro. Depois as outras '+Math.max(0,(CP.igrejas||1)-1)+' e as '+(CP.torres||0)+' torres.'},
    {n:CP.predios||0,nome:'Prédios',un:'prédios na mesa',txt:'Sobem em anéis, dos que encostam nas igrejas para fora.'}].filter(function(e){return e.n>0});
  $('#obra-etapas').innerHTML=ET.map(function(e){return '<li><b>0</b><span>'+esc(e.nome)+' · '+esc(e.un)+'</span><p>'+esc(e.txt)+'</p></li>'}).join('');
  var NU=(CI.numeros||[]).map(function(q){var m=/^([\d.,]+)(.*)$/.exec(String(q.valor))||[0,'0',String(q.valor)],dec=(m[1].split(',')[1]||'').length;return {v:parseFloat(m[1].replace(/\./g,'').replace(',','.'))||0,dec:dec,suf:m[2],leg:q.legenda}});
  $('#obra-num').innerHTML=NU.map(function(q){return '<li><b></b><span class="mono">'+esc(q.leg)+'</span></li>'}).join('');
  var elEt=$$('#obra-etapas li'),elEtN=$$('#obra-etapas b'),elNu=$$('#obra-num b');
  function fase(b,k){return clamp((b-FA[k][0])/(FA[k][1]-FA[k][0]),0,1)}
  var elLeg=$('#obra-leg');
  function contar(b){var ag=-1;
    ET.forEach(function(e,k){var f=fase(b,k);if(f>0&&f<1)ag=k;elEt[k].classList.toggle('on',f>0);elEt[k].classList.toggle('agora',f>0&&f<1);elEtN[k].textContent=num(Math.round(e.n*f),0)});
    NU.forEach(function(q,k){elNu[k].textContent=Number(q.v*b).toLocaleString('pt-BR',{minimumFractionDigits:q.dec,maximumFractionDigits:q.dec})+q.suf});
    if(elLeg){elLeg.classList.toggle('on',ag>=0);if(ag>=0)elLeg.textContent=ET[ag].nome+' · '+num(Math.round(ET[ag].n*fase(b,ag)),0)+' '+ET[ag].un}
  }
  var pista=$('#pista'),atual=-1,mesa=$('#mesa'),tres=null,modo='geral',pin=-1;
  /* o dado de origem (projeto.json) guarda a pista com o identificador interno da crônica ("CRONICA_4_3 O PINÁCULO"); o público lê só o título,
     em caixa de título, e o resto da frase como está */
  var MIUDAS={de:1,do:1,da:1,dos:1,das:1,e:1,em:1,no:1,na:1,nos:1,nas:1,ao:1,'à':1};
  function caixaTitulo(t){return t.toLowerCase().split(/\s+/).map(function(w,k){return k&&MIUDAS[w]?w:w.charAt(0).toUpperCase()+w.slice(1)}).join(' ')}
  function pistaLegivel(t){t=String(t||'').trim().replace(/\s*\(fala [a-z]+_\d+\)/gi,'');var m=t.match(/^CRONICA_\d+_\d+\s+([\s\S]*)$/);if(!m)return t.replace(/\bCRONICA_\d+_\d+\s*/g,'');
    var r=m[1],k=r.search(/[:(]/),cab=(k<0?r:r.slice(0,k)).trim(),resto=k<0?'':r.slice(k);
    if(cab&&cab===cab.toUpperCase())cab=caixaTitulo(cab);return (cab+(resto?(resto.charAt(0)==='('?' ':'')+resto:'')).trim()}
  /* fonte do texto "no jogo": caminho do repositório não vai ao público; vira o nome da obra */
  function fonteLegivel(f){f=String(f||'');if(!/(^|\s)(Docs|Source|Ferramentas|Content)\/|\.(md|cpp|h|json|py|fbx)\b|CRONICA_/.test(f))return f;
    var m=f.match(/CRONICA_\d+_\d+\s+([^)]*)/);return 'Crônicas de Praga'+(m?' · '+pistaLegivel(m[0]):'')}
  function escolher(i,origem){
    atual=i;var it=itens[i];
    var kf=chaveFoto(it),fo=kf&&FO[kf],noChat=API.fone&&kf&&CH.some(function(m){return m.alfinete===kf});
    pista.innerHTML=(fo?'<figure class="foto"><img src="'+esc(fo.imagem)+'" alt="'+esc(fo.legenda)+'" loading="lazy"><figcaption>'+esc(fo.legenda)+' · <a href="'+esc(fo.pagina)+'" target="_blank" rel="noopener">'+esc(fo.credito)+'</a></figcaption></figure>':'')+
      '<p class="mono">'+(it.naMesa?'Alfinete '+dois(i+1)+' de '+dois(pinos.length):'Fora da mesa')+'</p><h4>'+esc(it.nome)+'</h4><p>'+esc(it.linha)+'</p>'+(it.pista?'<p class="q"><b>PISTA</b> '+esc(pistaLegivel(it.pista))+'</p>':'')+
      (noChat?'<p class="q"><b>CELULAR</b> <button type="button" class="lk-fone" data-fone>pergunte ao Krysa pelo celular</button></p>':'');
    $$('#locais button').forEach(function(b,k){b.setAttribute('aria-pressed',k===i?'true':'false')});
    $$('.alf').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-i')==i?'true':'false')});
    if(tres) tres.focar(it.naMesa?i:-1);
    if(origem==='lista'&&ESTREITO.matches) pista.scrollIntoView({block:'nearest',behavior:CALMO?'auto':'smooth'});
  }
  /* o modal do lugar: foto real (com crédito), o que o jogo diz do lugar, a pista e a fonte. Sem texto no projeto, mostra só o nome e o que existir.
     As cenas do próprio jogo que a página já mostra (telhados) entram como segunda imagem dos lugares a que a legenda delas se refere. */
  /* pela legenda, não pelo arquivo: o gerador do index troca algumas imagens dos telhados pelas do Gemini */
  var CENA={catedral:/fachada|rosácea/i,campanario:/torre sul/i,mala_strana:/malá strana/i};
  function cenasDoJogo(kf){var re=CENA[kf];if(!re)return '';return $$('.telhados figure').filter(function(f){var c=$('figcaption',f);return c&&re.test(c.textContent)}).map(function(f){var im=$('img',f);
    return '<figure><img src="'+esc(im.getAttribute('data-jogo')||im.getAttribute('src'))+'" alt="'+esc(im.alt)+'" loading="lazy"><figcaption>No jogo · '+esc($('figcaption',f).textContent)+'</figcaption></figure>'}).join('')}
  var mL=$('#m-local'),lAt=-1;
  /* rodada 9 (pedido do dono, "Alfinete 01 de 12 tem a melhor estrutura"): o modal do lugar ganha o modelo 3D em medida real (único
     elemento que mexe), a foto real ao lado da foto em jogo e a história numa coluna com rolagem própria. Os modelos e as medidas vêm de
     site.json -> maquete.modelos_dos_lugares; o texto, só do que o projeto já tem (projeto.json), nada inventado */
  var LUG=(S.maquete||{}).modelos_dos_lugares||{},ML_V=$('#ml-visor'),ML_H=$('#ml-hist');
  var EST_LUG={ponte_carlos:['São João Nepomuceno','São Judas Tadeu'],catedral:['A Gárgula de São Vito'],campanario:['A Gárgula de São Vito'],jardim_real:['O Leão Vermelho']};
  var PROP_LUG={cripta:'mestre_encapuzado',ponte_carlos:'estatua_nepomuk'};
  var RE_LUG={catedral:/São Vito|catedral/i,campanario:/torre sul|campanário|sino de São Vito/i,cripta:/cripta|Krysa|bueiro|esgoto|o Antigo/i,rua_dourada:/Rua Dourada|Daliborka/i,
    fosso:/Fosso dos Cervos|Ponte da Pólvora|Mihulka|Prašná/i,ponte_carlos:/Ponte Carlos|Nepomu/i,mala_strana:/Malá Strana|São Nicolau/i,jardim_real:/Jardim Real|Pátio dos Leões/i,
    praca_castelo:/Praça do Castelo|Hradčanské|Coluna da Peste/i,loreta:/Loreta/i,uvoz:/Úvoz|Malick|Strahov/i,nerudova:/Nerudova/i};
  function hostDe(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(x){return ''}}
  function lnk(u){var h=hostDe(u);return h?'<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(h)+'</a>':esc(u||'')}
  function historiaDoLugar(kf){
    var re=RE_LUG[kf],real=[],lenda=[],jogo=[],visto={};
    function pos(L,t,f){t=String(t||'').trim();if(!t||visto[t])return;visto[t]=1;L.push({t:t,f:f||''})}
    var EH=CI.estatuas_historia_real||{};(EST_LUG[kf]||[]).forEach(function(n){var o=EH[n];if(!o)return;
      pos(real,o.narrativa,'<b>'+esc(n)+'</b> · '+(o.fonte_real||[]).map(lnk).join(' · '));pos(jogo,o.no_jogo,esc(fonteLegivel(o.no_jogo_fonte)))});
    if(re){
      (SU.pesquisa_real||[]).forEach(function(p){if(re.test(p.texto))pos(real,p.texto,lnk(p.fonte_url))});
      ((CI.tabloide||{}).lendas||[]).forEach(function(l){if(re.test(l.texto+' '+(l.onde_no_jogo||'')))pos(lenda,l.texto+(l.onde_no_jogo?' No jogo: '+l.onde_no_jogo:''),lnk(l.fonte))});
      (CI.contos||[]).forEach(function(c){if(re.test(c.texto))pos(jogo,c.texto,esc(c.titulo||''))});
      (CI.construcao||[]).forEach(function(c){if(re.test(c.texto))pos(jogo,c.texto,esc(c.titulo||''))});
      (SU.no_jogo||[]).forEach(function(t){if(re.test(t))pos(jogo,t,'O subsolo no jogo')});
    }
    var pr=PROP_LUG[kf]&&PR.filter(function(p){return p.id===PROP_LUG[kf]})[0];if(pr)(pr.curiosidades||[]).forEach(function(t){pos(jogo,t,'Ficha da peça: '+esc(pr.nome))});
    function bloco(tit,L){return L.length?'<h4>'+tit+'</h4>'+L.slice(0,5).map(function(x){return '<p>'+esc(x.t)+(x.f?'<small>'+x.f+'</small>':'')+'</p>'}).join(''):''}
    return bloco('Na Praga real',real)+bloco('A lenda',lenda)+bloco('No jogo',jogo);
  }
  /* sombra nas bordas da coluna só onde ainda há texto para ler */
  function bordasHist(){var h=ML_H;h.classList.toggle('topo-v',h.scrollTop>4);h.classList.toggle('base-v',h.scrollTop+h.clientHeight<h.scrollHeight-4)}
  ML_H.addEventListener('scroll',bordasHist,{passive:true});
  function figFoto(fo){return '<figure><img src="'+esc(fo.imagem)+'" alt="'+esc(fo.legenda)+'" loading="lazy"><figcaption><b>FOTO REAL</b>'+esc(fo.legenda)+' · <a href="'+esc(fo.pagina)+'" target="_blank" rel="noopener">'+esc(fo.credito)+'</a></figcaption></figure>'}
  function figJogo(kf,L){
    var c=cenasDoJogo(kf);if(c){var tmp=document.createElement('div');tmp.innerHTML=c;var f=$('figure',tmp),cap=$('figcaption',f);cap.innerHTML='<b>EM JOGO</b>'+esc(cap.textContent.replace(/^No jogo · /,''))+' · quadro da cinemática do jogo';return f.outerHTML}
    if(L&&L.em_jogo)return '<figure><img src="'+esc(L.em_jogo)+'" alt="'+esc(L.modelo)+', render da peça do jogo" loading="lazy" style="object-fit:contain;background:#0b0b0d"><figcaption><b>EM JOGO</b>'+esc(L.modelo.replace(/\s*\(.*\)$/,''))+' · render da peça do jogo</figcaption></figure>';
    return '<figure><div class="sem-cena">Ainda sem captura deste lugar dentro do jogo.</div><figcaption><b>EM JOGO</b>sem captura ainda</figcaption></figure>'}
  function abrirLocal(alvo,gatilho){
    var i=typeof alvo==='number'?alvo:-1,it=i>=0?itens[i]:null,cab,tit,corpo='',fotos='',kf=null,L=null,hist='';
    if(it){lAt=i;kf=chaveFoto(it);var fo=kf&&FO[kf],noChat=API.fone&&kf&&CH.some(function(m){return m.alfinete===kf});L=kf&&LUG[kf]&&LUG[kf].arquivo?LUG[kf]:null;
      cab=it.naMesa?'Alfinete '+dois(i+1)+' de '+dois(pinos.length):'Fora da mesa';tit=it.nome;
      fotos=(fo?figFoto(fo):'')+figJogo(kf,L);
      corpo=(it.linha?'<p class="ml-linha">'+esc(it.linha)+'</p>':'')+(it.pista?'<p class="q"><b>PISTA</b> '+esc(pistaLegivel(it.pista))+'</p>':'')+
        (noChat?'<p class="q"><b>CELULAR</b> <button type="button" class="lk-fone" data-fone>pergunte ao Krysa pelo celular</button></p>':'');
      if(L){var R=L.rotulos||[],M=L.medidas_m||[];
        corpo+='<div class="ml-modelo"><b>O MODELO · MEDIDA REAL</b><p>'+esc(L.modelo)+'</p><dl>'+[1,0,2].map(function(k){return M[k]!=null?'<div><dt>'+esc(R[k]||['largura','altura','profundidade'][k])+'</dt><dd>'+num(M[k],2).replace(/,00$/,'')+' m</dd></div>':''}).join('')+
          '<div><dt>escala</dt><dd>pessoa de 1,75 m</dd></div></dl><p class="ml-fonte">'+esc(L.fonte||'')+(L.credito?' '+esc(L.credito):'')+'</p></div>'}
      hist=historiaDoLugar(kf);
      /* sem modelo: a foto real ocupa o lugar do visor e a fileira de baixo fica com a cena do jogo e o aviso do modelo */
      if(!L&&fo)fotos=figJogo(kf,null)+'<figure><div class="sem-cena">Ainda sem modelo 3D deste lugar.</div><figcaption><b>MODELO 3D</b>em produção</figcaption></figure>';
    }else{lAt=-1;cab=alvo.cab;tit=alvo.tit;corpo=alvo.corpo||'';fotos=alvo.fotos||''}
    if(it&&RC.localHolo&&RC.localHolo({i:i,n:itens.length,it:it,kf:kf,L:L,LUG:LUG,cab:cab,tit:tit,fotos:fo?figFoto(fo):'',jogo:figJogo(kf,L),corpo:corpo,hist:hist,passar:passarLocal}))return;
    var dePlaca=!!it,comFoto=it&&!L&&FO[kf];
    mL.querySelector('.m-caixa').classList.toggle('l3d',dePlaca);
    $('#ml-fotos').classList.toggle('cmp',dePlaca);
    $('#ml-cab').textContent=cab;$('#ml-tit').textContent=tit;$('#ml-corpo').innerHTML=corpo;$('#ml-fotos').innerHTML=fotos;
    ML_H.hidden=!hist;ML_H.innerHTML=hist;ML_H.scrollTop=0;
    ML_V.classList.toggle('foto',!!comFoto);
    $$('figure',ML_V).forEach(function(f){f.remove()});
    if(L){ML_V.hidden=false;$('#ml-gl').hidden=false;$('#ml-v-nome').textContent=L.modelo;var V=visorLugar();if(V)V.mostrar(L,kf);else ML_V.hidden=true}
    else if(comFoto){ML_V.hidden=false;$('#ml-gl').hidden=true;$('#ml-v-nome').textContent='';$('#ml-cotas').innerHTML='';ML_V.insertAdjacentHTML('afterbegin',figFoto(FO[kf]))}
    else ML_V.hidden=true;
    $('#ml-conta').textContent=lAt>=0?dois(lAt+1)+' / '+dois(itens.length):'';$('#ml-ant').hidden=$('#ml-prox').hidden=lAt<0;
    if(mL.hidden)Modal.abrir(mL,gatilho||document.activeElement);
    requestAnimationFrame(bordasHist);
    if(VL&&VL.medir)VL.medir();
  }
  /* ---- o visor do modelo do lugar: um palco 3D só dele, criado na primeira abertura e reaproveitado. Arrastar gira, roda ou pinça
     aproxima, setas e +/- pelo teclado. Cotas em linhas vermelhas com a medida real; uma pessoa de 1,75 m dá a escala ---- */
  var VL=null;
  function visorLugar(){
    if(VL!==null)return VL;VL=false;
    var cv=$('#ml-gl'),camadaC=$('#ml-cotas');if(!window.THREE)return VL;
    var cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.05,8000),raiz=new THREE.Group();cena.add(raiz);
    cena.add(new THREE.HemisphereLight(0x9a9fb6,0x22110c,.8));
    var chave=new THREE.DirectionalLight(0xffd6a8,1.35);chave.position.set(.7,1,.9);cena.add(chave);
    var recorte=new THREE.DirectionalLight(0xff3343,.85);recorte.position.set(-.9,.45,-.8);cena.add(recorte);
    var cache={},atual=null,cot=new THREE.Group(),rot=[],alvoC=new THREE.Vector3(),R=10,d0=30;
    var o={yaw:.75,pitch:.3,zoom:1,ty:.75,tp:.3,tz:1,ult:0,minZ:.2},v=new THREE.Vector3();
    raiz.add(cot);
    var matCota=new THREE.LineBasicMaterial({color:0xff2d3a,transparent:true,opacity:.95,depthTest:false}),matDest=new THREE.LineBasicMaterial({color:0xff2d3a,transparent:true,opacity:.75});
    var texHum=texturaCanvas(64,200,function(x,w,h){x.fillStyle='#fff';x.beginPath();x.arc(32,15,12,0,7);x.fill();
      x.beginPath();x.moveTo(17,32);x.lineTo(47,32);x.lineTo(54,104);x.lineTo(46,106);x.lineTo(42,62);x.lineTo(42,196);x.lineTo(34,196);x.lineTo(32,118);x.lineTo(30,196);x.lineTo(22,196);x.lineTo(22,62);x.lineTo(18,106);x.lineTo(10,104);x.closePath();x.fill()});
    var hum=new THREE.Sprite(new THREE.SpriteMaterial({map:texHum,color:0xd9d0bf,transparent:true,opacity:.92}));hum.center.set(.5,0);hum.scale.set(.56,1.75,1);raiz.add(hum);
    var chao=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:texturaCanvas(128,128,function(x,w){var g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(60,32,30,.75)');g.addColorStop(.6,'rgba(25,14,14,.45)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,w)})}));
    chao.rotation.x=-Math.PI/2;raiz.add(chao);
    function seg(L,a,b){L.push(a.x,a.y,a.z,b.x,b.y,b.z)}
    function V3(x,y,z){return new THREE.Vector3(x,y,z)}
    function cotar(L,caixa,cfg){
      while(cot.children.length){var c=cot.children.pop();c.geometry.dispose()}
      rot=[];var M=cfg.medidas_m||[],RT=cfg.rotulos||[],ch=cfg.chao||0,mn=caixa.min,mx=caixa.max,cx=(mn.x+mx.x)/2,cz=(mn.z+mx.z)/2,off=Math.max(R*.07,.18),tk=off*.45,P=[];
      var W=M[0]||mx.x-mn.x,H=M[1]||mx.y-ch,D=M[2]||mx.z-mn.z,zf=mx.z+off,xr=mx.x+off;
      /* largura: na frente, no chão */
      seg(P,V3(cx-W/2,ch,zf),V3(cx+W/2,ch,zf));seg(P,V3(cx-W/2,ch,zf-tk),V3(cx-W/2,ch,zf+tk));seg(P,V3(cx+W/2,ch,zf-tk),V3(cx+W/2,ch,zf+tk));
      rot.push({p:V3(cx,ch,zf+tk*1.6),t:num(W,2).replace(/,00$/,'')+' m',s:RT[0]||'largura'});
      /* profundidade: do lado direito, no chão */
      seg(P,V3(xr,ch,cz-D/2),V3(xr,ch,cz+D/2));seg(P,V3(xr-tk,ch,cz-D/2),V3(xr+tk,ch,cz-D/2));seg(P,V3(xr-tk,ch,cz+D/2),V3(xr+tk,ch,cz+D/2));
      rot.push({p:V3(xr+tk*1.6,ch,cz),t:num(D,2).replace(/,00$/,'')+' m',s:RT[2]||'profundidade'});
      /* altura: no canto da frente à direita, ou ao lado da torre em destaque */
      var hx=xr,hz=zf,des=cfg.destaque==='torre_sul'?torre(L,ch):null;
      if(des){hx=des.max.x+off;hz=(des.min.z+des.max.z)/2;
        var bx=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(des.max.x-des.min.x,H,des.max.z-des.min.z)),matDest);bx.position.set((des.min.x+des.max.x)/2,ch+H/2,hz);cot.add(bx)}
      seg(P,V3(hx,ch,hz),V3(hx,ch+H,hz));seg(P,V3(hx-tk,ch+H,hz),V3(hx+tk,ch+H,hz));seg(P,V3(hx-tk,ch,hz),V3(hx+tk,ch,hz));
      rot.push({p:V3(hx+tk*1.4,ch+H/2,hz),t:num(H,2).replace(/,00$/,'')+' m',s:RT[1]||'altura',a:1});
      var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));var ls=new THREE.LineSegments(g,matCota);ls.renderOrder=6;cot.add(ls);
      /* a pessoa de 1,75 m: na frente, à esquerda da peça */
      hum.position.set(mn.x-Math.max(.7,off*.6),ch,mx.z);rot.push({p:V3(hum.position.x,ch+1.95,mx.z),t:'1,75 m',s:'pessoa',h:1});
      camadaC.innerHTML=rot.map(function(r){return '<span class="'+(r.h?'hum':'')+'"><small>'+esc(r.s)+'</small>'+esc(r.t)+'</span>'}).join('');
      rot.forEach(function(r,k){r.el=camadaC.children[k]});
    }
    /* a torre sul: o ponto mais alto da malha e o que está de pé a até 14 m dele */
    function torre(g,ch){var top=null,pts=[];g.updateMatrixWorld(true);
      g.traverse(function(m){if(!m.isMesh)return;var a=m.geometry.attributes.position;for(var k=0;k<a.count;k+=3){v.fromBufferAttribute(a,k).applyMatrix4(m.matrixWorld);pts.push(v.x,v.y,v.z);if(!top||v.y>top.y)top=v.clone()}});
      if(!top)return null;var b=new THREE.Box3();for(var k=0;k<pts.length;k+=3){if(pts[k+1]>ch+12&&Math.hypot(pts[k]-top.x,pts[k+2]-top.z)<14)b.expandByPoint(v.set(pts[k],pts[k+1],pts[k+2]))}return b.isEmpty()?null:b}
    function enquadrar(caixa,cfg){var s=caixa.getBoundingSphere(new THREE.Sphere());R=Math.max(.5,s.radius);alvoC.set(s.center.x,(cfg.chao||0)+(caixa.max.y-(cfg.chao||0))*.42,s.center.z);
      d0=R*1.18/Math.sin(cam.fov*Math.PI/360);cam.near=Math.max(.02,R*.01);cam.far=R*40;cam.updateProjectionMatrix();
      o.minZ=clamp(2.6/R,.06,.4);o.tz=o.zoom=1;o.ty=o.yaw=.75;o.tp=o.pitch=.3;
      chao.scale.setScalar(R*1.5);chao.position.set(s.center.x,(cfg.chao||0)-.002,s.center.z)}
    function vestir(g,cfg){var ch=cfg.chao||0,pl=ch<-.01?[new THREE.Plane(new THREE.Vector3(0,1,0),-ch)]:null;
      g.traverse(function(m){if(m.isMesh&&m.material){m.material.clippingPlanes=pl;m.material.needsUpdate=true}})}
    var P=palco3D(cv,function(dt,t){
      var k=1-Math.exp(-dt*9);
      if(!CALMO&&performance.now()-o.ult>3500)o.ty+=dt*.12;
      o.yaw+=(o.ty-o.yaw)*k;o.pitch+=(o.tp-o.pitch)*k;o.zoom+=(o.tz-o.zoom)*k;
      var d=d0*o.zoom;cam.aspect=P.w/P.h;cam.updateProjectionMatrix();
      cam.position.set(alvoC.x+Math.sin(o.yaw)*Math.cos(o.pitch)*d,alvoC.y+Math.sin(o.pitch)*d,alvoC.z+Math.cos(o.yaw)*Math.cos(o.pitch)*d);cam.lookAt(alvoC);
      P.r.render(cena,cam);
      for(var q=0;q<rot.length;q++){var r=rot[q];v.copy(r.p).project(cam);var fora=v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1;r.el.style.visibility=fora?'hidden':'';
        if(!fora)r.el.style.transform='translate('+((v.x*.5+.5)*P.w).toFixed(1)+'px,'+((-v.y*.5+.5)*P.h).toFixed(1)+'px)'}
      if(Math.abs(o.ty-o.yaw)>1e-4||Math.abs(o.tp-o.pitch)>1e-4||Math.abs(o.tz-o.zoom)>1e-4)P.sujo=true;
    },{alfa:true});
    if(!P)return VL;
    P.r.outputEncoding=THREE.sRGBEncoding;P.r.setClearColor(0,0);P.r.localClippingEnabled=true;
    /* arrastar gira (e inclina um pouco); dois dedos aproximam; a roda também */
    var ptr={},dist0=0,z0=1;
    function nPtr(){return Object.keys(ptr).length}
    cv.addEventListener('pointerdown',function(e){ptr[e.pointerId]=[e.clientX,e.clientY];try{cv.setPointerCapture(e.pointerId)}catch(x){}o.ult=performance.now();
      if(nPtr()===2){var a=Object.keys(ptr).map(function(k){return ptr[k]});dist0=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);z0=o.tz}});
    cv.addEventListener('pointermove',function(e){var p=ptr[e.pointerId];if(!p)return;o.ult=performance.now();
      if(nPtr()===1){o.ty-=(e.clientX-p[0])*.009;o.tp=clamp(o.tp+(e.clientY-p[1])*.006,-.05,1.25)}
      ptr[e.pointerId]=[e.clientX,e.clientY];
      if(nPtr()===2&&dist0){var a=Object.keys(ptr).map(function(k){return ptr[k]}),dd=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);o.tz=clamp(z0*dist0/Math.max(20,dd),o.minZ,2.2)}
      P.acordar()});
    ['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(e){delete ptr[e.pointerId];dist0=0})});
    cv.addEventListener('wheel',function(e){e.preventDefault();o.ult=performance.now();var d=e.deltaMode===1?e.deltaY*30:e.deltaY;o.tz=clamp(o.tz*Math.exp(d*.0012),o.minZ,2.2);P.acordar()},{passive:false});
    cv.tabIndex=0;
    cv.addEventListener('keydown',function(e){var f={ArrowLeft:function(){o.ty+=.25},ArrowRight:function(){o.ty-=.25},ArrowUp:function(){o.tp=clamp(o.tp+.12,-.05,1.25)},ArrowDown:function(){o.tp=clamp(o.tp-.12,-.05,1.25)},'+':function(){o.tz=clamp(o.tz*.85,o.minZ,2.2)},'=':function(){o.tz=clamp(o.tz*.85,o.minZ,2.2)},'-':function(){o.tz=clamp(o.tz/.85,o.minZ,2.2)}}[e.key];
      if(f){e.preventDefault();e.stopPropagation();o.ult=performance.now();f();P.acordar()}});
    function mostrar(cfg,kf){
      var url=cfg.arquivo,ch=cfg.chao||0;camadaC.innerHTML='';rot=[];
      cv.setAttribute('aria-label','Modelo 3D: '+cfg.modelo+'. Arraste ou use as setas para girar; roda, pinça ou + e - aproximam.');
      if(atual){raiz.remove(atual);atual=null}hum.visible=chao.visible=false;
      var pr=cache[url]||(cache[url]=lerGLB(url,{aoPintar:function(){P.acordar()}}));
      pr.then(function(g){if(!mL.hidden&&$('#ml-v-nome').textContent!==cfg.modelo)return;
        vestir(g,cfg);if(atual)raiz.remove(atual);atual=g;raiz.add(g);g.updateMatrixWorld(true);
        var cx=new THREE.Box3().setFromObject(g);if(ch>cx.min.y)cx.min.y=ch;
        enquadrar(cx,cfg);cotar(g,cx,cfg);hum.visible=chao.visible=true;P.medir();P.acordar()})
      .catch(function(e){console.warn('[site] modelo do lugar não carregou:',url,e.message);ML_V.hidden=true});
      P.medir();P.acordar();
    }
    VL={mostrar:mostrar,medir:function(){P.medir();P.acordar()}};
    return VL;
  }
  function passarLocal(d){if(lAt<0)return;var k=(lAt+d+itens.length)%itens.length;escolher(k);abrirLocal(k)}
  $('#ml-ant').addEventListener('click',function(){passarLocal(-1)});$('#ml-prox').addEventListener('click',function(){passarLocal(1)});
  $('#ml-ok').addEventListener('click',function(){Modal.fechar(mL)});
  $('#ml-corpo').addEventListener('click',function(e){var b=e.target.closest('[data-fone]');if(b){Modal.fechar(mL);objeto('celular',bK)}});
  $('#locais').addEventListener('click',function(e){var b=e.target.closest('button');if(b){escolher(+b.getAttribute('data-i'),'lista');abrirLocal(+b.getAttribute('data-i'),b)}});
  var cv=$('#gl-maquete'),alfs=$('#alfs'),objs=$('#objs'),bG=$('#mesa-geral'),bS=$('#mesa-sub'),bQ=$('#mesa-quadro'),bJ=$('#mesa-jornal'),bK=$('#mesa-krysa'),palcoS=mesa.parentNode,bAt=PRESO?0:1,P=null,tObj=0;
  if(!API.jornal)bJ.hidden=true;if(!API.fone)bK.hidden=true;if(!API.peca)bQ.hidden=true;
  /* rodada 6b: no Quadro e no Subsolo a maquete não gira e os alfinetes somem; a dica diz o que dá para fazer ali e volta ao sair */
  var DICA_V={quadro:'clique numa peça do quadro para abrir a ficha dela',sub:'o corte mostra o que há debaixo da cidade · Maquete volta à mesa'};
  function botoes(){var vq=modo==='quadro'?'quadro':modo==='sub'?'sub':modo==='jornal'?'jornal':modo==='celular'?'celular':'mesa',dV=$('#mesa-dica'),vAnt=palcoS.getAttribute('data-vista');
    if(dV){if(vAnt==='mesa'&&vq!=='mesa')dV.setAttribute('data-mesa',dV.textContent);if(DICA_V[vq])dV.textContent=DICA_V[vq];else if(vq==='mesa'&&dV.hasAttribute('data-mesa'))dV.textContent=dV.getAttribute('data-mesa')}
    palcoS.setAttribute('data-vista',vq);
    [[bG,'mesa'],[bS,'sub'],[bQ,'quadro'],[bJ,'jornal'],[bK,'celular']].forEach(function(x){x[0].setAttribute('aria-pressed',x[1]===vq?'true':'false')})}
  function vista(m){clearTimeout(tObj);modo=m;pin=-1;botoes();if(P){enquadrar();P.acordar()}}
  /* jornal e celular: a câmera chega perto do objeto na mesa e o modal abre; ao fechar, volta para a mesa */
  function objeto(qual,gatilho){
    var abre=qual==='jornal'?API.jornal:API.fone;if(!abre)return;
    vista(qual);tObj=setTimeout(function(){abre(gatilho,function(){if(modo===qual)vista('geral')})},P&&!CALMO?640:0);
  }
  bG.addEventListener('click',function(){vista('geral')});bQ.addEventListener('click',function(){vista('quadro')});
  bJ.addEventListener('click',function(){objeto('jornal',bJ)});bK.addEventListener('click',function(){objeto('celular',bK)});
  pista.addEventListener('click',function(e){var b=e.target.closest('[data-fone]');if(b)objeto('celular',b)});
  fluxo($('#sala'),function(p){bAt=PRESO?clamp(p/.7,0,1):1;palcoS.classList.toggle('cedo',PRESO&&p<.725);contar(bAt);if(P)P.acordar()});
  function sem3d(){cv.remove();bS.hidden=true;palcoS.classList.add('sem3d');palcoS.classList.remove('com-alfs');objs.hidden=alfs.hidden=true;if(API.jornal)bJ.hidden=false;if(API.fone)bK.hidden=false;$('#mesa-gira').hidden=true;$('#mesa-dica').textContent='clique num lugar da lista';mesa.style.cursor='default'}
  if(!window.THREE||!MQ.arquivo||!MQ.camera){sem3d();escolher(0);return}
  var cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.05,60),base=new THREE.Group();cena.add(base);
  cena.add(new THREE.AmbientLight(0x30364a,.55));
  var foco=new THREE.SpotLight(0xffb873,1.15,0,1.25,.6,1);foco.position.set(.15,2.15,.1);foco.target.position.set(0,.9,0);cena.add(foco);cena.add(foco.target);
  var frio=new THREE.DirectionalLight(0x7f9ccf,.4);frio.position.set(-2,1.4,-2);cena.add(frio);
  var frente=new THREE.PointLight(0xffe6c4,0,5,1.6);frente.position.set(0,1.0,1.7);cena.add(frente);
  var C=MQ.camera,gP=new THREE.Vector3().fromArray(C.geral.posicao),gA=new THREE.Vector3().fromArray(C.geral.alvo),QD=MQ.quadro||{},ZQ=-.922;
  var cimaA=gA.clone().add(new THREE.Vector3(0,.06,0)),cimaP=gA.clone().add(new THREE.Vector3(0,1.5,1.3)),tP=new THREE.Vector3(),tA=new THREE.Vector3();
  var arrasto=0,giro=0,camPos=gP.clone(),camAlvo=gA.clone(),dPos=gP.clone(),dAlvo=gA.clone(),dFov=C.geral.fov,primeira=true,Y=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),v2=new THREE.Vector3(),oxAt=-1;
  function enquadrar(){
    cam.aspect=P.w/P.h;
    /* rodada 6: no palco preso a maquete e o mural cabem na faixa central, fora da zona do menu lateral (as duas margens iguais) */
    /* (os alfinetes ocupam só o miolo da mesa: na maquete basta descontar uma zona; no mural, que vai de borda a borda, as duas) */
    var zm=PRESO?zonaMenu():0,aU=Math.max(.5,(P.w-2*zm)/P.h);
    var f=Math.max(1,1.42/Math.max(.5,(P.w-zm)/P.h)); /* em tela estreita enquadra a maquete, não a mesa inteira */
    if(modo==='sub'){dAlvo.fromArray(C.corte_subsolo.alvo);dPos.fromArray(C.corte_subsolo.posicao).sub(dAlvo).multiplyScalar(f*1.25).add(dAlvo);dFov=C.corte_subsolo.fov}
    else if(modo==='quadro'){ /* a câmera se afasta da maquete e sobe até o mural: a cortiça inteira cabe na tela */
      var cs=QD.camera_sugerida||{posicao:[0,1.9,2.3],alvo:[0,1.42,-.92],fov:34};dFov=cs.fov;dAlvo.fromArray(cs.alvo);
      var t=Math.tan(dFov*Math.PI/360),dist=Math.max(.72/t,1.68/(t*aU));dPos.fromArray(cs.posicao).sub(dAlvo).normalize().multiplyScalar(dist).add(dAlvo)}
    else if(modo==='jornal'||modo==='celular'){var O=MQ[modo]||{};v.fromArray(O.posicao_yup||[1,.81,.1]).applyAxisAngle(Y,giro);dAlvo.copy(v);dPos.copy(v).add(v2.set(-.1,modo==='jornal'?.62:.42,modo==='jornal'?.5:.34));dFov=30}
    else if(modo==='pin'&&pinos[pin]&&!DZ.zoomHolo){v.fromArray(pinos[pin].cabeca).applyAxisAngle(Y,giro);dAlvo.copy(gA).lerp(v,.85);dPos.copy(gP).sub(gA).multiplyScalar(f*.52).add(dAlvo);dFov=C.geral.fov}
    else{dAlvo.copy(gA);dAlvo.y+=.09;dPos.copy(gP).sub(gA).multiplyScalar(f*.96).add(gA);dFov=C.geral.fov}
    if(primeira){camPos.copy(dPos);camAlvo.copy(dAlvo);cam.fov=dFov;primeira=false}
  }
  alfs.innerHTML=pinos.map(function(p,i){return '<button class="alf" type="button" aria-pressed="false" data-i="'+i+'" aria-label="'+esc(p.nome)+'"><span>'+esc(p.nome.replace(/\s*\(.*\)$/,''))+'</span></button>'}).join('');
  var els=$$('.alf',alfs);
  var OB=[['jornal','Jornal','Abrir o jornal que está sobre a mesa',API.jornal],['celular','Celular','Pegar o celular da mesa: pergunte ao Krysa',API.fone]].filter(function(o){return o[3]&&MQ[o[0]]&&MQ[o[0]].posicao_yup});
  objs.innerHTML=OB.map(function(o){return '<button class="obj3d" type="button" data-o="'+o[0]+'" aria-haspopup="dialog" aria-label="'+esc(o[2])+'"><span>'+esc(o[1])+'</span></button>'}).join('');
  /* rodada 6: um comando por ação. Com o jornal e o celular clicáveis em cima da mesa, os botões Jornal e Pergunte ao Krysa da barra saem */
  OB.forEach(function(o){(o[0]==='jornal'?bJ:bK).hidden=true});
  palcoS.classList.add('com-alfs');$('#mesa-dica').textContent='arraste para girar · clique num alfinete, no jornal ou no celular';
  var elOb=$$('.obj3d',objs),RECT=[],elQd=[];
  /* rodada 8: a rolagem própria do quadro de props (em metros da cortiça): s = onde está, alvo = para onde vai, vis = altura da moldura */
  var QS={s:0,alvo:0,vis:1.16,tot:1.16,max:0,snaps:[0],esc:1,mat:null,tr:null,ret:null,tw:0};
  function encaixarQ(){var m=QS.snaps.reduce(function(b,s){return Math.abs(s-QS.alvo)<Math.abs(b-QS.alvo)?s:b},0);QS.alvo=m;if(CALMO)QS.s=m;if(P)P.acordar()}
  objs.addEventListener('click',function(e){var b=e.target.closest('.obj3d');if(b){objeto(b.getAttribute('data-o'),b);return}
    var q=e.target.closest('.qd-pt');if(q&&API.peca)API.peca(+q.getAttribute('data-p'),q)});
  /* ---- construção: cada etapa do GLB tem os seus nós; crescem do chão (a origem de cada nó é a base) ---- */
  var G=null;
  function construir(b){
    if(!G)return;
    var f1=fase(b,0),f2=fase(b,1),f3=fase(b,2),f4=fase(b,3),n1=G.e1.length,n3=G.e3.length,n4=G.e4.length;
    G.e1.forEach(function(p,i){var s=clamp(f1*n1-i,0,1);p.visible=s>0;p.scale.y=Math.max(.001,s*s*(3-2*s))});
    G.rio.forEach(function(p){p.visible=f1>.03});
    G.e2.forEach(function(o){var f=clamp((f2-o.de)/(o.ate-o.de),0,1);o.p.visible=f>0;o.geos.forEach(function(q){q[0].setDrawRange(0,Math.floor(q[1]*f/3)*3)})});
    G.e3.forEach(function(p,i){var s=clamp(f3*(n3+1.5)-i,0,1);p.visible=s>0;p.scale.y=Math.max(.001,s*s*(3-2*s))});
    G.e4.forEach(function(p,i){var s=clamp(f4*n4-i*.86,0,1);p.visible=s>0;p.scale.y=Math.max(.001,s*s*(3-2*s))});
    G.fim.forEach(function(p){p.visible=b>=.999});
  }
  /* sem a rolagem presa (celular, tela pequena): a obra toca sozinha uma vez, quando a mesa entra na tela e a maquete já carregou.
     Com movimento reduzido nada disso roda: a maquete aparece pronta. obraVez: 0 = por tocar, 1 = tocando, 2 = feita */
  var obraVez=(PRESO||CALMO||!window.IntersectionObserver)?2:0,naTela=false;
  if(!obraVez)bAt=0;
  var bS2=bAt;
  function tocarObra(){if(obraVez||!G||!naTela)return;obraVez=1;var t0=performance.now();
    (function q(){var k=clamp((performance.now()-t0)/9000,0,1);bAt=k;contar(k);if(P)P.acordar();if(k<1)requestAnimationFrame(q);else obraVez=2})()}
  if(!obraVez)new IntersectionObserver(function(es){naTela=es[es.length-1].isIntersecting;tocarObra()},{threshold:.45}).observe(mesa);
  P=palco3D(cv,function(dt){
    var k=1-Math.exp(-dt*4),naMesa=modo==='geral'||modo==='pin';
    bS2+=(bAt-bS2)*(1-Math.exp(-dt*7));if(Math.abs(bAt-bS2)<.0006)bS2=bAt;construir(bS2);
    if(QS.mat){QS.s+=(QS.alvo-QS.s)*(1-Math.exp(-dt*11));if(Math.abs(QS.alvo-QS.s)<.0004)QS.s=QS.alvo;QS.mat.uniforms.uOff.value=QS.s*QS.esc}
    /* durante a obra a câmera vem de cima, perto, e a maquete gira devagar; pronta (bS2 = 1) nada mais depende da rolagem */
    var eb=bS2*bS2*(3-2*bS2),e0=naMesa?eb:1;tP.copy(cimaP).lerp(dPos,e0);tA.copy(cimaA).lerp(dAlvo,e0);
    var alvoGiro=(modo==='sub'||modo==='quadro')?0:arrasto+(CALMO?0:(1-eb)*-.75);
    giro+=(alvoGiro-giro)*k;base.rotation.y=giro;
    if(modo==='pin'||modo==='jornal'||modo==='celular')enquadrar();
    camPos.lerp(tP,k);camAlvo.lerp(tA,k);cam.fov+=(dFov-cam.fov)*k;
    var ox=0; /* rodada 6: maquete no centro do palco, sem o desvio para o texto da esquerda */if(Math.abs(ox-oxAt)>.0005){oxAt=ox;if(ox!==0)cam.setViewOffset(P.w,P.h,-ox*P.w,0,P.w,P.h);else cam.clearViewOffset()}
    cam.updateProjectionMatrix();
    cam.position.copy(camPos);cam.lookAt(camAlvo);
    var ob=DZ.orb;if(ob){if(ob.g){arrasto+=ob.g;ob.g=0}ob.zs+=(ob.z-ob.zs)*k;ob.ts+=(ob.t-ob.ts)*k;if(DZ.zoomHolo)DZ.zoomHolo(ob.zs,dt);if(Math.abs(ob.zs)>.001||Math.abs(ob.ts)>.001){v2.copy(camPos).sub(camAlvo);var obL=v2.length();if(!DZ.zoomHolo)v2.multiplyScalar(1-ob.zs*.42);v2.y+=ob.ts*obL*.5;cam.position.copy(camAlvo).add(v2);cam.lookAt(camAlvo)}if(Math.abs(ob.z-ob.zs)>.002||Math.abs(ob.t-ob.ts)>.002)P.acordar()}
    frente.intensity+=((modo==='sub'?2.4:0)-frente.intensity)*k;
    if(corte)corte.emissiveIntensity=frente.intensity/2.4*.95;
    /* a sombra só é refeita quando algo mexe, e girando só a cada 3 quadros (o atraso de 2 quadros não se vê; o custo cai a 1/3) */
    if(MOV.proxy)MOV.proxy.visible=bS2>=.999;
    if(MOV.ok&&P.r.shadowMap.enabled&&(Math.abs(giro-sombraAnt[0])>1e-5||bS2!==sombraAnt[1])){P.r.shadowMap.needsUpdate=true;sombraAnt[0]=giro;sombraAnt[1]=bS2}
    P.r.render(cena,cam);
    var pronta=bS2>=.999;
    for(var i=0;i<pinos.length;i++){v.fromArray(pinos[i].cabeca);var forH=DZ.pinoHolo&&!DZ.pinoHolo(v,pinos[i].id,giro);v.applyAxisAngle(Y,giro).project(cam);
      var some=v.z>1||!pronta||forH;els[i].style.visibility=some?'hidden':'visible';
      if(!some)els[i].style.transform='translate('+((v.x*.5+.5)*P.w).toFixed(1)+'px,'+((-v.y*.5+.5)*P.h).toFixed(1)+'px)'}
    for(var j=0;j<elOb.length;j++){v.fromArray(MQ[OB[j][0]].posicao_yup).applyAxisAngle(Y,giro).project(cam);var fora=v.z>1||!pronta||Math.abs(v.x)>1.02||Math.abs(v.y)>1.02;
      elOb[j].style.visibility=fora?'hidden':'visible';if(!fora)elOb[j].style.transform='translate('+((v.x*.5+.5)*P.w).toFixed(1)+'px,'+((-v.y*.5+.5)*P.h).toFixed(1)+'px)'}
    if(modo==='quadro'){
      /* cada foto clicável só onde ela aparece na moldura: o botão é recortado pela borda da cortiça e some quando sai dela */
      for(var q=0;q<RECT.length;q++){var R=RECT[q],yw=2.0-(R.cy-QS.s),tp=Math.min(1.985,yw+R.h/2),bt=Math.max(.855,yw-R.h/2),st=elQd[q].style;R.y=yw;
        if(tp-bt<R.h*.4){st.visibility='hidden';continue}st.visibility='';
        v.set(R.x-R.w/2,tp,ZQ).applyAxisAngle(Y,giro).project(cam);v2.set(R.x+R.w/2,bt,ZQ).applyAxisAngle(Y,giro).project(cam);
        var l=(v.x*.5+.5)*P.w,t=(-v.y*.5+.5)*P.h,w=(v2.x-v.x)*.5*P.w,h=(v.y-v2.y)*.5*P.h;
        st.width=Math.abs(w).toFixed(1)+'px';st.height=Math.abs(h).toFixed(1)+'px';st.transform='translate('+l.toFixed(1)+'px,'+t.toFixed(1)+'px)'}
      /* o trilho encosta na borda direita da moldura (por fora, se couber; senão, por dentro) */
      if(QS.tr){v.set(1.55,2.0,ZQ).applyAxisAngle(Y,giro).project(cam);v2.set(1.55,.84,ZQ).applyAxisAngle(Y,giro).project(cam);var v0x=(-1.55);
        var rx=(v.x*.5+.5)*P.w,ry=(-v.y*.5+.5)*P.h,rb=(-v2.y*.5+.5)*P.h,livre=P.w-rx-8,est=livre<158,lx=livre>=46?rx+12:rx-40;
        v2.set(v0x,2.0,ZQ).applyAxisAngle(Y,giro).project(cam);QS.ret=[(v2.x*.5+.5)*P.w,ry,rx,rb];
        QS.tr.por(lx,ry,rb-ry,est);QS.tr.mexe(QS.s!==QS.alvo);QS.tr.pintar()}
      if(QS.s!==QS.alvo)P.sujo=true}
    if(bS2!==bAt||Math.abs(alvoGiro-giro)>.0008||camPos.distanceTo(tP)>.002||Math.abs(dFov-cam.fov)>.05||Math.abs(frente.intensity-(modo==='sub'?2.4:0))>.01) P.sujo=true;
  },{alfa:true});
  if(!P){sem3d();escolher(0);return}
  P.r.outputEncoding=THREE.sRGBEncoding;P.r.setClearColor(0,0);P.aoMedir=function(){oxAt=-1;enquadrar()};
  tres={focar:function(i){clearTimeout(tObj);if(i<0){if(modo==='pin'){modo='geral';pin=-1}}else{modo='pin';pin=i}botoes();enquadrar();P.acordar()}};
  alfs.addEventListener('click',function(e){var b=e.target.closest('.alf');if(b){escolher(+b.getAttribute('data-i'));abrirLocal(+b.getAttribute('data-i'),b)}});
  bS.addEventListener('click',function(){vista('sub')});
  $('#mesa-gira').addEventListener('click',function(e){var b=e.target.closest('[data-g]');if(!b)return;arrasto+=(+b.getAttribute('data-g'))*.5;P.acordar()});
  /* ---- a sala: tinge a maquete, acende o corte do subsolo e a tela do celular, e monta parede com o quadro de cortiça, luminária e chão ---- */
  var corte=null,corteFeito=false;
  function vestir(g){
    g.traverse(function(o){ if(!o.isMesh) return; var m=o.material;
      if(o.name==='predio'){ /* telhado (face que olha para cima) em telha; parede em marfim */
        var nn=o.geometry.attributes.normal,c=new Float32Array(nn.count*3);
        for(var k=0;k<nn.count;k++){var t=nn.getY(k)>.2;c[k*3]=t?.40:.80;c[k*3+1]=t?.07:.74;c[k*3+2]=t?.04:.62}
        o.geometry.setAttribute('color',new THREE.BufferAttribute(c,3));m.vertexColors=true;m.color.setRGB(1,1,1);m.needsUpdate=true }
      else if(o.name==='marco'){m.color.setRGB(.2,.05,.035);m.roughness=.6}
      else if(o.name==='rio'){m.color.setRGB(.012,.05,.075);m.roughness=.1;m.metalness=.5}
      else if(o.name==='corte_subsolo'){corte=m}
      else if(o.name==='celular_tela'){ /* a tela acesa: hora e a notificação do Krysa */
        o.material=new THREE.MeshBasicMaterial({color:0x9fb4d8,map:texturaCanvas(128,256,function(x,w,h){var gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2a0d16');gr.addColorStop(1,'#05060c');x.fillStyle=gr;x.fillRect(0,0,w,h);
          x.fillStyle='#fff';x.textAlign='center';x.font='300 40px sans-serif';x.fillText('03:33',w/2,92);x.fillStyle='rgba(255,255,255,.2)';x.fillRect(12,150,w-24,44);x.fillStyle='#fff';x.font='600 13px sans-serif';x.fillText('Krysa',w/2,177)})});
        o.material.map.encoding=THREE.sRGBEncoding;o.material.map.flipY=false }
    });
  }
  /* o corte vem escuro do modelo: clareia a textura e põe luz própria em cada túnel */
  function acenderCorte(){
    if(corteFeito||!corte||!corte.map||!corte.map.image||!corte.map.image.naturalWidth) return; corteFeito=true;
    var im=corte.map.image,t=texturaCanvas(im.naturalWidth,im.naturalHeight,function(x,w,h){
      x.filter='brightness(2.1) contrast(1.05)';x.drawImage(im,0,0,w,h);x.filter='none';x.globalCompositeOperation='lighter';
      [[.125,.41,.11,.05,'255,150,70'],[.268,.44,.035,.2,'255,160,80'],[.371,.42,.045,.2,'255,60,50'],[.504,.22,.02,.1,'255,170,90'],[.615,.22,.02,.1,'255,170,90'],[.682,.22,.02,.1,'255,170,90'],[.556,.75,.15,.07,'90,170,210'],[.888,.75,.024,.2,'255,200,120']]
        .forEach(function(q){x.save();x.translate(q[0]*w,q[1]*h);x.scale(q[2]*w,q[3]*h);var g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+q[4]+',.75)');g.addColorStop(.55,'rgba('+q[4]+',.28)');g.addColorStop(1,'rgba('+q[4]+',0)');x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()});
    });
    t.flipY=false;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
    corte.map=t;corte.emissiveMap=t;corte.emissive.setRGB(1,1,1);corte.emissiveIntensity=0;corte.needsUpdate=true;
  }
  function montarSala(){
    var sala=new THREE.Group(),LW=4.4,LH=2.2,PX=465,W=2048,H=1024,K=window.innerWidth>=1000?2:1;
    function X(m){return (m+LW/2)*PX} function Yp(m){return (2.15-m)*PX}
    /* rodada 8 (pedido do dono): "atualize o quadro de props com sistema de rolagem de tela lateral direito". A cortiça fica parada na
       parede; as fotos ficam numa camada só delas, por cima, que ROLA dentro da moldura (deslocamento da textura no shader, sem repintar),
       com o trilho no lado direito. Cada categoria é uma prateleira com etiqueta, até sete fotos por fila, centradas. A quantidade vem de
       modelos.json (props): entrou prop, a prateleira cresce e o trilho acompanha. Cortiça de x -1,55 a 1,55 e de y 0,84 a 2,0 */
    var grupos=CATS.map(function(c){return {nome:c,itens:PR.map(function(p,i){return {p:p,i:i}}).filter(function(q){return q.p.categoria===c})}}).filter(function(g){return g.itens.length});
    var NC=7,CWQ=2.94/NC,CWc=Math.min(.34,CWQ*.84),CHc=.44,LAB=.15,FIL=.5,yc=.05;
    grupos.forEach(function(g,gi){g.y=yc;yc+=LAB;var n=g.itens.length;
      g.itens.forEach(function(q,k){var lin=Math.floor(k/NC),naFila=Math.min(NC,n-lin*NC),col=k%NC,el=new Image();
        var R={i:q.i,p:q.p,x:-1.47+(col+.5+(NC-naFila)/2)*CWQ,cy:yc+lin*FIL+.03+CHc/2,y:1.42,w:CWc,h:CHc,r:((k*37+gi*11)%7-3)*.011,img:el,g:gi};
        el.onload=function(){pintarC();ctex.needsUpdate=true;P.acordar()};el.src=String(q.p.imagem||'').replace(/\.png$/,'.webp');RECT.push(R)});
      g.filas=Math.ceil(n/NC);yc+=g.filas*FIL+.04});
    QS.tot=Math.max(QS.vis,yc+.02);QS.max=QS.tot-QS.vis;QS.snaps=[0,QS.max];
    grupos.forEach(function(g){for(var f=0;f<g.filas;f++)QS.snaps.push(clamp(f?g.y+LAB+f*FIL-.03:g.y-.03,0,QS.max))});
    objs.insertAdjacentHTML('beforeend',RECT.map(function(R){return '<button class="qd-pt" type="button" data-p="'+R.i+'" aria-haspopup="dialog" aria-label="'+esc(R.p.nome)+': abrir a peça"></button>'}).join(''));
    elQd=$$('.qd-pt',objs);
    var grao=[];for(var k=0;k<2600;k++)grao.push([Math.random(),Math.random(),Math.random()]);
    var cvq=document.createElement('canvas');cvq.width=W*K;cvq.height=H*K;var x=cvq.getContext('2d');
    /* a parede: fundo, lambri e a cortiça com moldura, sob a luz da luminária (parada) */
    function pintar(){
      x.setTransform(K,0,0,K,0,0);
      x.globalCompositeOperation='source-over';x.fillStyle='#17110d';x.fillRect(0,0,W,H);
      /* lambri de madeira embaixo */
      x.fillStyle='#120b07';x.fillRect(0,Yp(.78),W,H);x.fillStyle='rgba(0,0,0,.35)';for(var k=0;k<W;k+=74)x.fillRect(k,Yp(.78),2,H);
      /* cortiça com moldura */
      var cx=X(-1.55),cy=Yp(2.0),cwp=3.1*PX,ch=1.16*PX;
      x.fillStyle='#1a0f08';x.fillRect(cx-16,cy-16,cwp+32,ch+32);x.fillStyle='#7a5433';x.fillRect(cx,cy,cwp,ch);
      grao.forEach(function(g){x.fillStyle=g[2]>.5?'rgba(40,22,10,.35)':'rgba(190,150,100,.22)';x.fillRect(cx+g[0]*cwp,cy+g[1]*ch,2+g[2]*3,2+g[2]*2)});
      /* a luz da luminária cai do lado direito e morre nas bordas */
      x.globalCompositeOperation='multiply';var g=x.createRadialGradient(X(.4),Yp(1.35),40,X(.1),Yp(1.3),1180);
      g.addColorStop(0,'#fff0d6');g.addColorStop(.36,'#d9b184');g.addColorStop(.7,'#7a5a40');g.addColorStop(1,'#1c130d');x.fillStyle=g;x.fillRect(0,0,W,H);
      x.globalCompositeOperation='source-over';
    }
    /* a camada das fotos: textura com lados em potência de 2 (2048 de largura; a altura acompanha o conteúdo, até 4096) */
    var CPW=3.1*PX,KC=QS.tot*PX*(2048/CPW)<=4096?2048/CPW:1024/CPW,TW=Math.round(CPW*KC),TH=1;while(TH<QS.tot*PX*KC)TH*=2;
    var cvc=document.createElement('canvas');cvc.width=TW;cvc.height=TH;var xc=cvc.getContext('2d');
    function CX(m){return (m+1.55)*PX} function CY(c){return c*PX}
    function pintarC(){
      xc.setTransform(KC,0,0,KC,0,0);xc.clearRect(0,0,CPW,TH/KC);
      grupos.forEach(function(g,k){
        if(k){xc.strokeStyle='rgba(26,15,8,.55)';xc.lineWidth=2;xc.setLineDash([7,7]);xc.beginPath();xc.moveTo(CX(-1.45),CY(g.y-.02));xc.lineTo(CX(1.45),CY(g.y-.02));xc.stroke();xc.setLineDash([])}
        var t=g.nome.toUpperCase()+' · '+g.itens.length;xc.font='700 19px "Space Mono",ui-monospace,monospace';var tw=Math.min(CPW-60,xc.measureText(t).width+34);
        xc.save();xc.translate(CX(0),CY(g.y+LAB/2));xc.rotate((k%2?1:-1)*.012);xc.shadowColor='rgba(0,0,0,.5)';xc.shadowBlur=8;xc.shadowOffsetY=4;xc.fillStyle='#d6ccb4';xc.fillRect(-tw/2,-19,tw,38);xc.shadowColor='transparent';
        xc.fillStyle='#1a1512';xc.textAlign='center';xc.textBaseline='middle';xc.fillText(t,0,2,tw-16);xc.fillStyle='#c01414';xc.beginPath();xc.arc(-tw/2+11,-9,5,0,7);xc.fill();xc.restore()});
      /* fio vermelho de alfinete em alfinete, dentro de cada categoria (fila por fila) */
      grupos.forEach(function(g,gi){var ps=RECT.filter(function(R){return R.g===gi}).map(function(R){return [CX(R.x),CY(R.cy-R.h/2)+7]});
        xc.strokeStyle='#c20d0d';xc.lineWidth=3;xc.shadowColor='rgba(0,0,0,.5)';xc.shadowBlur=4;xc.shadowOffsetY=3;xc.beginPath();ps.forEach(function(p,k){if(k)xc.lineTo(p[0],p[1]);else xc.moveTo(p[0],p[1])});xc.stroke();xc.shadowColor='transparent'});
      /* cada prop numa foto instantânea, com nome */
      RECT.forEach(function(R){var w=R.w*PX,h=R.h*PX,el=R.img,iw=w-18,ih=h-52;xc.save();xc.translate(CX(R.x),CY(R.cy));xc.rotate(R.r);
        xc.shadowColor='rgba(0,0,0,.6)';xc.shadowBlur=14;xc.shadowOffsetY=6;xc.fillStyle='#e6dfce';xc.fillRect(-w/2,-h/2,w,h);xc.shadowColor='transparent';
        xc.fillStyle='#17130f';xc.fillRect(-iw/2,-h/2+9,iw,ih);
        if(el.complete&&el.naturalWidth){var r=Math.min(iw/el.naturalWidth,ih/el.naturalHeight),dw=el.naturalWidth*r,dh=el.naturalHeight*r;xc.drawImage(el,-dw/2,-h/2+9+(ih-dh)/2,dw,dh)}
        xc.fillStyle='#231a14';xc.textAlign='center';xc.textBaseline='middle';var nm=String(R.p.nome).toUpperCase(),pl=nm.split(' '),l1=nm,l2='';
        xc.font='700 12.5px "Space Mono",ui-monospace,monospace';
        if(xc.measureText(nm).width>w-12&&pl.length>1){var meio=Math.ceil(pl.length/2);l1=pl.slice(0,meio).join(' ');l2=pl.slice(meio).join(' ')}
        xc.fillText(l1,0,h/2-(l2?29:21),w-10);if(l2)xc.fillText(l2,0,h/2-13,w-10);xc.restore();
        var py=CY(R.cy-R.h/2)+7;xc.fillStyle='#e01515';xc.beginPath();xc.arc(CX(R.x),py,7,0,7);xc.fill();xc.fillStyle='rgba(255,255,255,.55)';xc.beginPath();xc.arc(CX(R.x)-2.2,py-2.2,2.2,0,7);xc.fill()});
    }
    pintar();pintarC();
    var tex=new THREE.CanvasTexture(cvq);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;
    var parede=new THREE.Mesh(new THREE.PlaneGeometry(LW,LH),new THREE.MeshBasicMaterial({map:tex}));parede.position.set(0,2.15-LH/2,-.93);sala.add(parede);
    /* a textura vem em sRGB e sai sem conversão (o shader não decodifica): a mesma conta de cor da parede, que decodifica e recodifica.
       A luz da luminária é a mesma da parede, refeita no shader; as bordas de cima e de baixo esfumam para a foto não cortar seca */
    var ctex=new THREE.CanvasTexture(cvc);ctex.anisotropy=8;QS.esc=PX*KC/TH;
    var LC=[X(.3),Yp(1.33)];
    QS.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:ctex},uOff:{value:0},uRat:{value:QS.vis*QS.esc}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform sampler2D map;uniform float uOff;uniform float uRat;varying vec2 vUv;'+
        'vec3 luz(vec2 p){float d=clamp(distance(p,vec2('+LC[0].toFixed(1)+','+LC[1].toFixed(1)+'))/1180.0,0.0,1.0);'+
        'vec3 a=vec3(1.0,.941,.839);vec3 b=vec3(.851,.694,.518);vec3 c=vec3(.478,.353,.251);vec3 e=vec3(.11,.075,.051);'+
        'return d<.36?mix(a,b,d/.36):(d<.7?mix(b,c,(d-.36)/.34):mix(c,e,(d-.7)/.3));}'+
        'void main(){vec4 t=texture2D(map,vec2(vUv.x,1.0-(uOff+(1.0-vUv.y)*uRat)));'+
        'vec2 w=vec2((vUv.x*3.1+.65)*'+PX.toFixed(1)+',(1.31-vUv.y*1.16)*'+PX.toFixed(1)+');'+
        'float f=smoothstep(0.0,.035,vUv.y)*smoothstep(1.0,.965,vUv.y);gl_FragColor=vec4(t.rgb*luz(w),t.a*f);}'});
    var camada=new THREE.Mesh(new THREE.PlaneGeometry(3.1,1.16),QS.mat);camada.position.set(0,1.42,-.926);camada.renderOrder=2;sala.add(camada);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){pintar();tex.needsUpdate=true;pintarC();ctex.needsUpdate=true;P.acordar()});
    /* o trilho do lado direito do quadro: uma marca por prop, o polegar mostra o que está na moldura e o nome do prop do meio */
    var hT=document.createElement('div');hT.className='qd-trilho on';objs.appendChild(hT);
    QS.tr=trilhoQuadro(hT,RECT.map(function(R,k){return {nome:R.p.nome,cat:R.p.categoria,y:R.cy-R.h/2,h:R.h,nova:!k||RECT[k-1].g!==R.g}}),{
      tot:function(){return QS.tot},vis:function(){return QS.vis},pos:function(){return QS.s},passo:function(){return FIL},
      ir:function(y,suave){QS.alvo=clamp(y,0,QS.max);if(!suave||CALMO)QS.s=QS.alvo;P.acordar()},
      fim:function(){encaixarQ()},
      foco:function(k){var b=elQd[k];if(!b)return;b.classList.add('pisca');setTimeout(function(){b.classList.remove('pisca')},1400)}});
    /* chão: poça de luz quente que some no escuro */
    var chao=new THREE.Mesh(new THREE.PlaneGeometry(5.2,4.4),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:texturaCanvas(256,256,function(c,w){
      var g=c.createRadialGradient(w*.5,w*.42,0,w*.5,w*.42,w*.5);g.addColorStop(0,'rgba(74,48,28,.95)');g.addColorStop(.5,'rgba(28,18,11,.9)');g.addColorStop(1,'rgba(3,3,4,0)');c.fillStyle=g;c.fillRect(0,0,w,w);
      c.fillStyle='rgba(0,0,0,.4)';for(var k=0;k<w;k+=21)c.fillRect(0,k,w,1.5)})}));
    chao.rotation.x=-Math.PI/2;chao.position.set(0,.002,.25);chao.material.map.encoding=THREE.sRGBEncoding;sala.add(chao);
    /* luminária de mesa no canto de trás, com o cone de luz desenhado */
    var metal=new THREE.MeshStandardMaterial({color:0x0b0b0c,roughness:.42,metalness:.7});
    var velha=[]; /* rodada 9: a luminária desenhada aqui fica só como reserva; quando a de verdade (modelos/sala/luminaria.glb) chega, estas peças somem */
    function haste(a,b){var d=b.clone().sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,1,8),metal);m.position.copy(a).addScaledVector(d,.5);m.scale.y=d.length();m.quaternion.setFromUnitVectors(Y,d.clone().normalize());sala.add(m);velha.push(m)}
    var pe=new THREE.Vector3(.89,.8,-.5),cot=new THREE.Vector3(.95,1.24,-.56),cab=new THREE.Vector3(.64,1.43,-.4),alvoL=new THREE.Vector3(.05,.93,-.05),d=alvoL.clone().sub(cab).normalize(),tras=d.clone().negate();
    var disco=new THREE.Mesh(new THREE.CylinderGeometry(.075,.085,.022,24),metal);disco.position.copy(pe).setY(.811);sala.add(disco);
    haste(pe,cot);haste(cot,cab);
    var cupula=new THREE.Mesh(new THREE.ConeGeometry(.1,.15,24,1,true),metal);cupula.position.copy(cab).addScaledVector(d,.03);cupula.quaternion.setFromUnitVectors(Y,tras);sala.add(cupula);
    var dentro=new THREE.Mesh(new THREE.ConeGeometry(.097,.146,24,1,true),new THREE.MeshBasicMaterial({color:0xffc98a,side:THREE.BackSide}));dentro.position.copy(cupula.position);dentro.quaternion.copy(cupula.quaternion);sala.add(dentro);
    var bulbo=new THREE.Mesh(new THREE.SphereGeometry(.026,14,10),new THREE.MeshBasicMaterial({color:0xfff4dc}));bulbo.position.copy(cab).addScaledVector(d,.06);sala.add(bulbo);
    var brilho=new THREE.Sprite(new THREE.SpriteMaterial({blending:THREE.AdditiveBlending,depthWrite:false,map:texturaCanvas(128,128,function(c,w){var g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,200,130,.85)');g.addColorStop(.3,'rgba(255,150,70,.28)');g.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=g;c.fillRect(0,0,w,w)})}));
    brilho.position.copy(bulbo.position);brilho.scale.setScalar(.55);sala.add(brilho);
    var HC=.86,feixe=new THREE.Mesh(new THREE.ConeGeometry(.5,HC,28,1,true),new THREE.MeshBasicMaterial({color:0xffad62,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,
      map:texturaCanvas(8,128,function(c,w,h){var g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.35,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h)})}));
    feixe.position.copy(bulbo.position).addScaledVector(d,HC/2);feixe.quaternion.setFromUnitVectors(Y,tras);feixe.renderOrder=3;sala.add(feixe);
    var luz=new THREE.SpotLight(0xffae6a,2.3,0,.78,.85,1);luz.position.copy(bulbo.position);luz.target.position.copy(alvoL);sala.add(luz);sala.add(luz.target);
    velha.push(disco,cupula,dentro,bulbo);
    sala.userData={chao:chao,velha:velha,luz:luz,brilho:brilho,feixe:feixe,alvo:alvoL,HC:HC};
    return sala;
  }
  /* ---- rodada 9 (pedido do dono): "da pra usar os props do jogo, ja temos uma mesa com textura refinada, e use uma lampada de mesa
     com uma mesh realista". A mesa e a luminária vêm em medida real (mesa 172 x 92 x 76 cm; luminária 28,6 cm, mesmo fator de escala).
     A maquete tem 1,56 x 1,02 m e o jornal fica a 1,22 m do centro: uma mesa só não segura nada disso, então são DUAS mesas iguais
     encostadas pela cabeceira (3,44 x 0,92 m), como numa sala de operações. O tampo da cena fica em 0,80 m (pedestal, jornal, celular
     e alfinetes não se mexem): as mesas de 76 cm pisam num chão 4 cm mais alto. A luz quente que já existia passa a sair do bulbo
     da luminária, mirando o centro da maquete ---- */
  /* sombra: DESLIGADA. Medido em 19/11 (1440x900, monitor de ~165 Hz, rodadas de 4 s): sem sombra, girando a maquete, 153-155 quadros/s,
     igual ao antes da troca (152-155); com sombra 142-146 em todas as variantes (PCF, PCFSoft, 768/1024 px, 1 chamada fundida, a cada
     3 quadros). O pedido era "sombra se o custo permitir" e FPS igual ou melhor: não permitiu. sombra:true liga tudo de volta */
  var MOV={tampo:.8,altura:.76,lum:[1.0,-.3],sombra:false},sombraAnt=[NaN,NaN];
  function moveis(g,sala){
    var U=sala.userData||{};
    Promise.all([lerGLB('modelos/sala/mesa.glb',{pbr:true,aoPintar:function(){P.acordar()}}),lerGLB('modelos/sala/luminaria.glb',{pbr:true,aoPintar:function(){P.acordar()}})]).then(function(r){
      var mesaG=r[0],lum=r[1],dy=MOV.tampo-MOV.altura;
      [-1,1].forEach(function(s,k){var m=k?mesaG.clone():mesaG;m.position.set(s*.861,dy,0);m.traverse(function(o){if(o.isMesh)o.receiveShadow=true});sala.add(m)});
      if(U.chao)U.chao.position.y=dy+.002;
      g.traverse(function(o){if(o.name==='mesa')o.visible=false});
      /* a luminária: no canto de trás, à direita, com a cúpula (+Z do modelo) virada para o centro da maquete */
      var lx=MOV.lum[0],lz=MOV.lum[1],alvo=U.alvo||new THREE.Vector3(.05,.93,-.05);
      lum.position.set(lx,MOV.tampo,lz);lum.rotation.y=Math.atan2(alvo.x-lx,alvo.z-lz);sala.add(lum);lum.updateMatrix();
      /* o centro do bulbo saiu da própria textura de emissão (vértices acesos do modelo): x 0, y 0,179, z 0,042 */
      var bulbo=new THREE.Vector3(0,.179,.042).applyMatrix4(lum.matrix);
      (U.velha||[]).forEach(function(o){o.visible=false});
      var L=U.luz;if(L){L.position.copy(bulbo);L.target.position.copy(alvo);L.angle=.9;L.penumbra=.9;
        if(MOV.sombra){P.r.shadowMap.enabled=true;P.r.shadowMap.type=THREE.PCFShadowMap;P.r.shadowMap.autoUpdate=false;P.r.shadowMap.needsUpdate=true;
          L.castShadow=true;L.shadow.mapSize.set(768,768);L.shadow.camera.near=.03;L.shadow.camera.far=3;L.shadow.bias=-.0006;L.shadow.radius=3; /* PCF com raio 3: borda macia mais barata que o PCFSoft */
          /* quem faz sombra é uma cópia só (igrejas, prédios, alfinetes e fio fundidos numa malha): são ~600 nós, e 600 chamadas por
             passe de sombra custavam 7 % de quadros girando a maquete; fundidos, é 1 chamada. Ela só aparece com a obra pronta */
          var ps=[],M4=new THREE.Matrix4(),um=new THREE.Vector3(),w3=new THREE.Vector3();
          g.children.forEach(function(pai){if(!/^etapa[34]_|^alfinete_|^fio_vermelho/.test(pai.name))return;um.set(pai.scale.x,1,pai.scale.z);M4.compose(pai.position,pai.quaternion,um);
            pai.children.forEach(function(m){if(!m.isMesh)return;var ge=m.geometry,pa=ge.attributes.position,ix=ge.index,n=ix?ix.count:pa.count;m.updateMatrix();var MM=M4.clone().multiply(m.matrix);
              for(var k=0;k<n;k++){w3.fromBufferAttribute(pa,ix?ix.getX(k):k).applyMatrix4(MM);ps.push(w3.x,w3.y,w3.z)}})});
          var gs=new THREE.BufferGeometry();gs.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));
          MOV.proxy=new THREE.Mesh(gs,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));MOV.proxy.castShadow=true;MOV.proxy.frustumCulled=false;MOV.proxy.raycast=function(){}; /* o clique na maquete continua achando a peça de verdade */MOV.proxy.visible=bS2>=.999;g.add(MOV.proxy);
          /* recebem a sombra só o chão da maquete (relevo, ruas e o pedestal): nos prédios ela quase não se lê e custava em cada pixel */
          g.traverse(function(o){if(o.isMesh&&o!==MOV.proxy)o.receiveShadow=/^etapa[12]_|^pedestal/.test(o.parent&&o.parent.name||'')});
          cena.traverse(function(o){if(o.material&&o.material.isMeshStandardMaterial)o.material.needsUpdate=true})}}
      if(U.brilho){U.brilho.position.copy(bulbo);U.brilho.scale.setScalar(.22)}
      if(U.feixe){var d=alvo.clone().sub(bulbo),dl=d.length(),HC=U.HC||.86;d.normalize();U.feixe.scale.set(.42,dl/HC*.92,.42);U.feixe.position.copy(bulbo).addScaledVector(d,dl*.46);U.feixe.quaternion.setFromUnitVectors(Y,d.clone().negate());U.feixe.material.opacity=.16}
      MOV.ok=true;P.acordar();
    }).catch(function(e){console.warn('[site] mesa/luminária da sala não carregaram, fica a mesa da maquete:',e.message)});
  }
  /* separa os nós do GLB pelas etapas (o nome de cada nó começa pela etapa) */
  function etapas(g){
    var o={e1:[],rio:[],e2:[],e3:[],e4:[],fim:[]},ord=function(a,b){return a.name<b.name?-1:1};
    g.children.forEach(function(p){var n=p.name;
      if(/^etapa1_.*rio/.test(n))o.rio.push(p);else if(n.indexOf('etapa1_')===0)o.e1.push(p);
      else if(n.indexOf('etapa2_')===0){var geos=[];p.traverse(function(m){if(m.isMesh){var ge=m.geometry;geos.push([ge,ge.index?ge.index.count:ge.attributes.position.count])}});
        o.e2.push({p:p,geos:geos,de:/carro/.test(n)?0:/ponte/.test(n)?.86:.22,ate:/carro/.test(n)?.5:1})}
      else if(n.indexOf('etapa3_')===0)o.e3.push(p);else if(n.indexOf('etapa4_')===0)o.e4.push(p);
      else if(/^alfinete_|^fio_vermelho/.test(n))o.fim.push(p)});
    o.e1.sort(ord);o.e4.sort(ord);
    o.e3.sort(function(a,b){var ka=/catedral/.test(a.name)?0:/torres/.test(a.name)?2:1,kb=/catedral/.test(b.name)?0:/torres/.test(b.name)?2:1;return ka-kb||ord(a,b)});
    return (o.e1.length||o.e4.length)?o:null;
  }
  /* ---- clicar na malha: raio da câmera contra a maquete. Alfinete, igreja ou ponte abrem o seu lugar; o resto abre o alfinete mais perto
     do ponto tocado ou, longe de todos, a etapa da obra (topografia, ruas, prédios). Jornal e celular abrem como os botões ---- */
  var raiz=null,ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),IGR=((MQ.etapas||{}).etapa3_igrejas||{}).lista_igrejas||[];
  function alvo(e){
    if(!raiz||bS2<.999||!(modo==='geral'||modo==='pin'))return null;
    var r=cv.getBoundingClientRect();if(!r.width)return null;ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(ndc,cam);var h=ray.intersectObject(raiz,true).filter(function(x){return x.object.visible})[0];if(!h)return null;
    var o=h.object;while(o.parent&&o.parent!==raiz)o=o.parent;var n=o.name||'',loc=base.worldToLocal(h.point.clone()),m;
    if(/jornal/.test(n)&&API.jornal)return {obj:'jornal'};if(/celular/.test(n)&&API.fone)return {obj:'celular'};
    if((m=/^alfinete_(.+)$/.exec(n))){for(var a=0;a<pinos.length;a++)if(m[1].indexOf(pinos[a].id)===0)return {i:a}}
    if(/^etapa3_igrejas_catedral/.test(n)){for(var c=0;c<pinos.length;c++)if(pinos[c].id==='catedral')return {i:c}}
    if(/^etapa2_ruas_ponte/.test(n)){for(var p=0;p<itens.length;p++)if(/ponte carlos/i.test(itens[p].nome))return {i:p}}
    var perto=-1,dm=.09;pinos.forEach(function(q,k){var d=Math.hypot(q.cabeca[0]-loc.x,q.cabeca[2]-loc.z);if(d<dm){dm=d;perto=k}});
    if(perto>=0)return {i:perto};
    if(/^etapa3_igrejas_/.test(n)){var ig=IGR.filter(function(g){return g.no===n})[0];
      if(/torres$/.test(n))return {x:{cab:'Etapa 3 · Igrejas',tit:'As torres',corpo:'<p class="ml-linha">'+esc(CP.torres||'')+' torres de Praga, de pé na maquete na altura dos documentos.</p>'}};
      if(ig)return {x:{cab:'Igreja na maquete · '+IGR.length+' no recorte',tit:ig.nome,corpo:'<p class="ml-linha">Uma das '+esc(CP.igrejas||IGR.length)+' igrejas, capelas e conventos que sobem na terceira etapa da obra.</p><p class="ml-fonte">Nome como está no mapa aberto (OpenStreetMap). Ainda não há texto do jogo sobre este lugar.</p>'}}}
    var k=/^etapa1_/.test(n)?0:/^etapa2_/.test(n)?1:/^etapa3_/.test(n)?2:/^etapa4_/.test(n)?3:-1,et=ET.filter(function(x){return x.nome===['Topografia','Ruas','Igrejas','Prédios'][k]})[0];
    if(et)return {x:{cab:'Etapa '+(k+1)+' da obra',tit:et.nome,corpo:'<p class="ml-linha">'+esc(et.txt)+'</p><p class="q"><b>NA MESA</b>'+num(et.n,0)+' '+esc(et.un)+'</p>',
      fotos:'<figure><img src="img/maquete_praga.jpg" alt="Maquete de Praga sobre uma mesa de madeira, com alfinetes vermelhos" loading="lazy"><figcaption>A maquete da sala de operações</figcaption></figure>'}};
    return null}
  function abrirAlvo(a){if(!a)return;if(a.obj){objeto(a.obj,a.obj==='jornal'?bJ:bK);return}if(a.i!=null){escolher(a.i);abrirLocal(a.i,mesa)}else abrirLocal(a.x,mesa)}
  var px=null,andou=0,tSobre=0;
  mesa.addEventListener('pointerdown',function(e){if(e.target.closest('button,.qd-trilho'))return;px=e.clientX;andou=0;try{mesa.setPointerCapture(e.pointerId)}catch(x){}});
  mesa.addEventListener('pointermove',function(e){
    if(px==null){if(e.pointerType==='mouse'&&!e.target.closest('button')){var t=performance.now();if(t-tSobre>90){tSobre=t;mesa.classList.toggle('sobre',!!alvo(e))}}return}
    arrasto+=(e.clientX-px)*.008;andou+=Math.abs(e.clientX-px);px=e.clientX;P.acordar()});
  mesa.addEventListener('pointerleave',function(){mesa.classList.remove('sobre')});
  /* um toque (ou clique) sem arrastar abre o lugar; arrastar continua girando a maquete */
  mesa.addEventListener('pointerup',function(e){var tocou=px!=null&&andou<8;px=null;if(tocou)abrirAlvo(alvo(e))});
  mesa.addEventListener('pointercancel',function(){px=null});
  /* rodada 8: no Quadro, a roda sobre a cortiça rola as fotos; nas pontas a roda volta para a página (sem prender quem só passa) */
  mesa.addEventListener('wheel',function(e){
    if(modo!=='quadro'||!QS.mat||QS.max<=.001||!QS.ret)return;
    var b=mesa.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top,R=QS.ret;
    if(mx<R[0]||mx>R[2]+(QS.tr?QS.tr.largura()+30:0)||my<R[1]||my>R[3])return;
    var d=(e.deltaMode===1?e.deltaY*32:e.deltaMode===2?e.deltaY*400:e.deltaY)*.0018;
    if((d<0&&QS.alvo<=.0005)||(d>0&&QS.alvo>=QS.max-.0005))return;
    e.preventDefault();QS.alvo=clamp(QS.alvo+d,0,QS.max);if(CALMO)QS.s=QS.alvo;P.acordar();clearTimeout(QS.tw);QS.tw=setTimeout(encaixarQ,200);
  },{passive:false});
  objs.addEventListener('keydown',function(e){if(modo!=='quadro'||!QS.tr||!e.target.closest('.qd-pt'))return;
    if(e.key==='ArrowDown'||e.key==='PageDown'){e.preventDefault();QS.tr.passo(1)}else if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();QS.tr.passo(-1)}});
  objs.addEventListener('focusin',function(e){var b=e.target.closest('.qd-pt');if(!b||modo!=='quadro'||!QS.tr)return;var k=elQd.indexOf(b),R=RECT[k];
    if(R&&(R.cy-R.h/2<QS.s||R.cy+R.h/2>QS.s+QS.vis)){QS.alvo=clamp(R.cy-QS.vis/2,0,QS.max);P.acordar()}});
  escolher(0);modo='geral';pin=-1;botoes();enquadrar();
  var io=new IntersectionObserver(function(es){if(!es[0].isIntersecting)return;io.disconnect();P.medir();
    lerGLB(MQ.arquivo,{aoPintar:function(){acenderCorte();P.acordar()}}).then(function(g){raiz=g;vestir(g);G=etapas(g);construir(bS2);base.add(g);var sala=montarSala();base.add(sala);moveis(g,sala);RC.pinosHolo=pinos;DZ.sala={g:sala,m:g,base:base,P:P,acordar:function(){P.acordar()}};DZ.salaVer();acenderCorte();mesa.classList.add('viva');P.acordar();tocarObra()})
      .catch(function(e){console.warn('[site] maquete não carregou:',e.message);sem3d();alfs.innerHTML='';objs.innerHTML=''})},{rootMargin:'700px'});io.observe(mesa);
}

/* ---------- rodada 3: fluxo preso à rolagem e modais ---------- */
/* Fluxo preso: a seção tem várias telas de altura e o palco fica colado; fn recebe o avanço 0..1.
   Sem html.preso (celular, tela baixa, movimento reduzido) o trecho é um bloco normal e fn recebe 1 uma vez. */
function fluxo(sec,fn){
  var ult=-1;
  function medir(){var p;if(sec._dz)p=sec._dz();else{var r=sec.getBoundingClientRect(),curso=r.height-window.innerHeight;p=PRESO?clamp(-r.top/Math.max(1,curso),0,1):1}if(Math.abs(p-ult)>.0004){ult=p;fn(p)}}
  sec._medir=medir;
  if(PRESO){window.addEventListener('scroll',medir,{passive:true});window.addEventListener('resize',medir)}
  medir();
}
var Modal=(function(){
  var pilha=[];
  function focaveis(m){return $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),video[controls],[tabindex]:not([tabindex="-1"])',m).filter(function(e){return e.getClientRects().length>0})}
  function abrir(m,gatilho,op){
    if(typeof m==='string')m=$(m); if(!m||!m.hidden)return;
    pilha.slice().forEach(function(x){fechar(x)}); /* um modal por vez */
    m.hidden=false;m._g=gatilho||document.activeElement;m._op=op||{};pilha.push(m);document.documentElement.classList.add('com-modal');
    var f=focaveis(m);(m.querySelector('[data-foco]')||f[1]||f[0]||m).focus({preventScroll:true});
    if(m._op.aoAbrir)m._op.aoAbrir();
  }
  function fechar(m){
    m=m||pilha[pilha.length-1]; if(!m||m.hidden)return;
    m.hidden=true;pilha=pilha.filter(function(x){return x!==m});
    if(!pilha.length)document.documentElement.classList.remove('com-modal');
    if(m._op&&m._op.aoFechar)m._op.aoFechar();
    if(m._g&&m._g.focus)m._g.focus({preventScroll:true});
  }
  document.addEventListener('keydown',function(e){
    var m=pilha[pilha.length-1]; if(!m)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!travado(m))fechar(m);return}
    if(e.key==='Tab'){var f=focaveis(m);if(!f.length){e.preventDefault();return}var a=f[0],z=f[f.length-1],at=document.activeElement;
      if(!m.contains(at)){e.preventDefault();a.focus()}else if(e.shiftKey&&at===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&at===z){e.preventDefault();a.focus()}}
    else if(m._op&&m._op.tecla)m._op.tecla(e);
  },true);
  /* op.preso(): enquanto devolver verdadeiro o modal não fecha por Esc nem por clique fora (a chamada à caçada) */
  function travado(m){return !!(m._op&&m._op.preso&&m._op.preso())}
  document.addEventListener('click',function(e){var m=pilha[pilha.length-1];if(m&&!travado(m)&&(e.target===m||(e.target.closest('.m-x')&&m.contains(e.target))))fechar(m)});
  return {abrir:abrir,fechar:fechar,algum:function(){return pilha.length>0}};
})();

/* ---------- 01 · o botão de sangue e a caixa da cinemática ---------- */
function abrirSangue(){
  var b=$('#b-sangue'); if(!b)return;
  var cv=$('canvas',b),x=cv.getContext('2d'),w=0,h=0,dpr=Math.min(2,window.devicePixelRatio||1),quente=0,alvo=0,vis=true,rodando=false,bolhas=[];
  for(var k=0;k<7;k++)bolhas.push([Math.random(),Math.random(),.6+Math.random()*1.6,.25+Math.random()*.5]);
  function medir(){w=b.offsetWidth;h=b.offsetHeight;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
  function onda(y0,a,f,fase,cor,fio){
    x.beginPath();x.moveTo(0,h);for(var i=0;i<=w+4;i+=4)x.lineTo(i,y0+Math.sin(i*f+fase)*a+Math.sin(i*f*.43-fase*.7)*a*.5);x.lineTo(w,h);x.closePath();x.fillStyle=cor;x.fill();
    if(fio){x.beginPath();for(var j=0;j<=w+4;j+=4){var yy=y0+Math.sin(j*f+fase)*a+Math.sin(j*f*.43-fase*.7)*a*.5;if(j)x.lineTo(j,yy);else x.moveTo(j,yy)}x.strokeStyle='rgba(255,196,196,.55)';x.lineWidth=1;x.stroke()}
  }
  function quadro(t){
    var s=t/1000;quente+=(alvo-quente)*.08;
    x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);
    var nivel=h*(.2-.13*quente),amp=2.4+3.6*quente;
    onda(nivel-2.5,amp*1.25,.043,s*1.3+1.7,'#7d0812',false);
    var g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ff4350');g.addColorStop(.55,'#d81524');g.addColorStop(1,'#a50c18');
    onda(nivel+1.5,amp,.058,-s*1.9,g,true);
    bolhas.forEach(function(q){var y=h-((s*q[3]*18+q[1]*h)%(h*.8));x.beginPath();x.arc(q[0]*w+Math.sin(s*2+q[1]*9)*2,y,q[2],0,7);x.fillStyle='rgba(255,170,170,.34)';x.fill()});
    if(!CALMO&&vis)requestAnimationFrame(quadro);else rodando=false;
  }
  function acordar(){if(!rodando){rodando=true;requestAnimationFrame(quadro)}}
  medir();window.addEventListener('resize',function(){medir();acordar()});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){medir();acordar()});
  ['pointerenter','focus'].forEach(function(n){b.addEventListener(n,function(){alvo=1})});['pointerleave','blur'].forEach(function(n){b.addEventListener(n,function(){alvo=0})});
  naTela(b,function(v){vis=v;if(v)acordar()});acordar();
}
function abrirCine(D){
  var C=D.cinematica||{},filme=$('#filme'),ul=$('#fita ul');
  if(C.poster){filme.poster=C.poster;$('#cine-poster').src=C.poster}
  $('#cine-ficha').textContent=String(C.duracao_s||'').replace('.',',')+' s · '+(C.planos||'')+' planos';
  var quadros=(C.closes||[]).concat((C.quadros||[]).filter(function(q){return (C.closes||[]).indexOf(q)<0})),li=quadros.map(function(q){return '<li><img src="'+esc(q)+'" alt="" loading="lazy" width="400" height="167"></li>'}).join('');
  ul.innerHTML=li+li;ul.style.setProperty('--dur',(quadros.length*2.6)+'s');
  $('#cine-abrir').addEventListener('click',function(){Modal.abrir('#m-cine',this,{
    aoAbrir:function(){if(!filme.getAttribute('src'))filme.src=window.__cineArq(C.arquivo);var p=filme.play();if(p&&p.catch)p.catch(function(){})},
    aoFechar:function(){filme.pause()}})});
}

/* ---------- sequência presa à rolagem ---------- */
function sequencia(sec,passos,aoAndar,encaixe){
  if(!IMERSIVO) return null;
  sec.classList.add('imersivo');sec.style.setProperty('--n',passos);
  var cfg={trigger:sec,start:'top top',end:'bottom bottom',onUpdate:function(s){aoAndar(s.progress)}};
  if(encaixe) cfg.snap={snapTo:encaixe,duration:{min:.2,max:.5},delay:.12,ease:'power1.inOut'};
  var st=ScrollTrigger.create(cfg);
  return {ir:function(fr){var topo=sec.getBoundingClientRect().top+window.scrollY,curso=sec.offsetHeight-window.innerHeight;window.scrollTo({top:topo+curso*fr,behavior:'smooth'})},st:st};
}

/* ---------- MÓDULO DO JOGO: o único ponto desta página que fala com o Firebase ----------
   Separado da Central da banda (que usa as coleções 'registro' e 'ajustes', área restrita). Este módulo só CRIA documentos
   em duas coleções próprias: jogo_lista_de_espera e jogo_bandas. O nome do documento é o SHA-256 do e-mail em minúsculas:
   o mesmo e-mail não entra duas vezes e ninguém de fora lista os inscritos. O Firebase só é baixado quando alguém envia.
   Regra de ouro: com dados_do_jogo.ativo falso nada é enviado, e a página nunca diz que inscreveu. */
var JogoDados=(function(){
  var cfg={ativo:false,colecoes:{lista:'jogo_lista_de_espera',bandas:'jogo_bandas'},config_js:'/app/config.js',versao:''},banco=null;
  var CAMPOS={lista:[['apelido',40],['email',120],['plataforma',40]],bandas:[['banda',80],['cidade',80],['link',300],['email',120]]};
  var SDK='https://www.gstatic.com/firebasejs/10.12.2/';
  function script(u){return new Promise(function(ok,nao){var s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=function(){nao(new Error('script '+u))};document.head.appendChild(s)})}
  function sha(t){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)).then(function(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('')})}
  function abrir(){
    if(banco) return banco;
    banco=script(SDK+'firebase-app-compat.js').then(function(){return script(SDK+'firebase-firestore-compat.js')})
      .then(function(){return window.ERDOP_FIREBASE?null:script(cfg.config_js)})
      .then(function(){if(!window.ERDOP_FIREBASE)throw new Error('sem configuracao do Firebase');
        var app=firebase.apps.length?firebase.app():firebase.initializeApp(window.ERDOP_FIREBASE);return app.firestore()});
    banco.catch(function(){banco=null});
    return banco;
  }
  function chave(tipo){return 'bestial.'+tipo+'.rascunho'}
  return {
    configurar:function(c){c=c||{};var h=location.hostname;/* so_em: a inscricao so liga nos enderecos listados; na previa (outro endereco) o Firebase nem carrega e a pagina diz 'abre em breve'. */cfg.ativo=c.ativo===true&&(!c.so_em||c.so_em.some(function(d){return h===d||h.slice(-d.length-1)==='.'+d}));if(c.colecoes){cfg.colecoes.lista=c.colecoes.lista||cfg.colecoes.lista;cfg.colecoes.bandas=c.colecoes.bandas||cfg.colecoes.bandas}if(c.config_js)cfg.config_js=c.config_js;cfg.versao=String(c.versao||'').slice(0,60)},
    ativo:function(){return cfg.ativo},
    rascunho:{
      ler:function(tipo){try{return JSON.parse(localStorage.getItem(chave(tipo))||'null')}catch(e){return null}},
      guardar:function(tipo,d){try{localStorage.setItem(chave(tipo),JSON.stringify(d));return true}catch(e){return false}},
      limpar:function(tipo){try{localStorage.removeItem(chave(tipo))}catch(e){}}
    },
    enviar:function(tipo,dados){
      if(!cfg.ativo||!CAMPOS[tipo]) return Promise.reject({code:'inativo'});
      var doc={origem:'game',aceite:true,versao:cfg.versao};
      CAMPOS[tipo].forEach(function(c){doc[c[0]]=String(dados[c[0]]||'').trim().slice(0,c[1])});
      doc.email=doc.email.toLowerCase();
      return Promise.all([abrir(),sha(doc.email)]).then(function(r){doc.em=firebase.firestore.FieldValue.serverTimestamp();return r[0].collection(cfg.colecoes[tipo]).doc(r[1]).set(doc)});
    }
  };
})();

/* Um formulário do módulo do jogo. op: {tipo, form, campos:[[el, nomeDoCampo, validador(valor)->msg|null]], aceite, erro, estado, botao, breve, rotuloRascunho, textos:{ok, repetido, rascunho}, aoGuardar(dados, enviado)} */
function ligarFormulario(op){
  var f=op.form,ativo=JogoDados.ativo(),bt=op.botao;
  function estado(tipo,msg){op.estado.className='estado'+(tipo?' '+tipo:'');op.estado.textContent=msg||''}
  var r=JogoDados.rascunho.ler(op.tipo);
  if(r){op.campos.forEach(function(c){if(r[c[1]]!=null)c[0].value=r[c[1]]});if(op.aoGuardar)op.aoGuardar(r,false,true)}
  if(!ativo){op.breve.hidden=false;bt.textContent=op.rotuloRascunho}
  f.addEventListener('submit',function(e){
    e.preventDefault();estado('','');op.erro.textContent='';
    op.campos.concat([[op.aceite]]).forEach(function(c){c[0].removeAttribute('aria-invalid')});
    for(var i=0;i<op.campos.length;i++){var c=op.campos[i],msg=c[2]?c[2](c[0].value.trim()):null;if(msg){c[0].setAttribute('aria-invalid','true');op.erro.textContent=msg;c[0].focus();return}}
    if(!op.aceite.checked){op.aceite.setAttribute('aria-invalid','true');op.erro.textContent='Marque a caixa de aceite para continuar.';op.aceite.focus();return}
    var dados={};op.campos.forEach(function(c){dados[c[1]]=c[0].value.trim()});
    if(!ativo){
      var guardou=JogoDados.rascunho.guardar(op.tipo,dados);
      estado('',guardou?op.textos.rascunho:'As inscrições abrem em breve. Nada foi enviado, e este navegador não deixou guardar o rascunho.');
      if(op.aoGuardar)op.aoGuardar(dados,false);return;
    }
    bt.disabled=true;var rotulo=bt.textContent;bt.textContent='Enviando…';estado('','Enviando…');
    JogoDados.enviar(op.tipo,dados).then(function(){
      JogoDados.rascunho.limpar(op.tipo);estado('ok',op.textos.ok(dados));bt.textContent='Recebido';$$('input,select',f).forEach(function(c){c.disabled=true});
      if(op.aoGuardar)op.aoGuardar(dados,true);
    }).catch(function(erro){
      JogoDados.rascunho.guardar(op.tipo,dados);
      /* No Firestore, gravar por cima de um documento que já existe é recusado pela regra: é o caso do e-mail repetido. */
      estado('ruim',(erro&&erro.code==='permission-denied')?op.textos.repetido:'Não deu para enviar agora, e nada foi registrado. Seus dados continuam no formulário: tente de novo em instantes.');
      bt.disabled=false;bt.textContent=rotulo});
  });
}
var Chamada=null; /* abre a chamada à caçada depois do convite aceito (ou guardado); nasce em montar() */
var EMAIL=function(v){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)?null:'Confira o e-mail: falta algo como nome@exemplo.com.'};
function abrirFormularios(S){
  JogoDados.configurar(S.dados_do_jogo);
  var nome=$('#c-nome');
  ligarFormulario({tipo:'lista',form:$('#espera'),aceite:$('#f-ok'),erro:$('#f-erro'),estado:$('#f-estado'),botao:$('#f-enviar'),breve:$('#f-breve'),rotuloRascunho:'Guardar o convite neste aparelho',
    campos:[[$('#f-apelido'),'apelido',function(v){return v.length<2?'Diga um nome ou apelido com pelo menos 2 letras.':null}],[$('#f-email'),'email',EMAIL],[$('#f-joga'),'plataforma',null]],
    textos:{ok:function(d){return 'Convite aceito, '+d.apelido+'. Avisamos por e-mail quando a caçada abrir.'},
      repetido:'O convite não foi aceito agora. Se este e-mail já entrou antes, você já está na lista; se não, tente de novo mais tarde.',
      rascunho:'Rascunho guardado neste aparelho. Você ainda não está inscrito: as inscrições abrem em breve.'},
    aoGuardar:function(d,enviado,inicial){if(!inicial&&Chamada)setTimeout(function(){Chamada($('#carta'))},enviado?1500:1000);if(!d.apelido)return;nome.hidden=false;$('#c-nome-rot').textContent=enviado?'Convite aceito em nome de':'Convite reservado, em rascunho, para';$('#c-nome-quem').textContent=d.apelido}});
  ligarFormulario({tipo:'bandas',form:$('#f-banda'),aceite:$('#fb-ok'),erro:$('#fb-erro'),estado:$('#fb-estado'),botao:$('#fb-enviar'),breve:$('#fb-breve'),rotuloRascunho:'Guardar rascunho neste aparelho',
    campos:[[$('#fb-banda'),'banda',function(v){return v.length<2?'Diga o nome da banda.':null}],[$('#fb-cidade'),'cidade',null],
      [$('#fb-link'),'link',function(v){return !v||/^https?:\/\/\S+\.\S+/.test(v)?null:'O link precisa começar com https:// (ou deixe em branco).'}],[$('#fb-email'),'email',EMAIL]],
    textos:{ok:function(d){return 'Recebemos a inscrição da '+d.banda+'. Se a banda entrar numa temporada, o contato chega por este e-mail.'},
      repetido:'A inscrição não foi aceita agora. Se este e-mail já inscreveu uma banda, ela já está na lista; se não, tente de novo mais tarde.',
      rascunho:'Rascunho guardado neste aparelho. A banda ainda não está inscrita: as inscrições abrem em breve.'}});
  /* passar o convite adiante: um modal com as redes (site.json -> compartilhar), copiar o link e a folha de compartilhar do aparelho */
  var url=((S.site||{}).url)||location.href.split('#')[0],texto=((S.site||{}).texto_de_convite)||'BESTIAL',campo=$('#p-url'),est=$('#p-estado'),redes=((S.compartilhar||{}).redes)||[];
  campo.value=url;$('#ps-txt').textContent=texto;
  function dizer(tipo,msg){est.className='estado'+(tipo?' '+tipo:'');est.textContent=msg}
  function copiar(oque,ok){var copia=navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(oque):Promise.reject();
    return copia.then(function(){dizer('ok',ok)}).catch(function(){campo.focus();campo.select();dizer('','Não deu para copiar sozinho: o endereço está selecionado abaixo, é só copiar.')})}
  function link(r){return String(r.url||'').replace('{texto}',encodeURIComponent(texto)).replace('{url}',encodeURIComponent(url))}
  $('#ps-redes').innerHTML=redes.map(function(r,k){var ic='<img src="'+esc(r.icone)+'" alt="" width="30" height="30">';
    return r.acao==='copiar'&&!r.url?'<button type="button" data-k="'+k+'">'+ic+esc(r.nome)+'</button>':'<a href="'+esc(link(r))+'" target="_blank" rel="noopener" data-k="'+k+'">'+ic+esc(r.nome)+'</a>'}).join('')+
    (navigator.share?'<button type="button" data-k="-1"><svg viewBox="0 0 24 24" fill="none" stroke="#E8E9EE" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v8h14v-8"/></svg>Do aparelho</button>':'');
  $('#ps-redes').addEventListener('click',function(e){var b=e.target.closest('[data-k]');if(!b)return;var k=+b.getAttribute('data-k'),r=redes[k];
    if(k<0){navigator.share({title:'BESTIAL',text:texto,url:url}).then(function(){dizer('ok','Convite entregue ao aplicativo que você escolheu.')}).catch(function(er){if(!er||er.name!=='AbortError')copiar(url,'Endereço copiado. Cole onde quiser.')});return}
    if(r&&r.acao==='copiar')copiar(r.url?texto+' '+url:url,r.url?'Texto e link copiados: cole no '+r.nome+', que abre em outra aba.':'Endereço copiado. Cole onde quiser.')});
  campo.addEventListener('focus',function(){campo.select()});
  function reabrir(){setTimeout(function(){if(!Modal.algum())Modal.abrir('#m-convite',$('#carta'),{aoFechar:function(){$('#carta').classList.remove('rompe')}})},0)}
  $('#p-abrir').addEventListener('click',function(){dizer('','');Modal.abrir('#m-passar',this,{aoFechar:reabrir});$('#carta').classList.add('rompe')});
}

/* Fumaça do símbolo do clã: partículas na cor do clã sobem do ponto e soltam-se do próprio traço. Um laço só, parado quando ninguém fuma. */
var Fumo=(function(){
  var W=180,H=230,vivos=[],rodando=false,ult=0,spr={};
  function sprite(cor){if(spr[cor])return spr[cor];var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32),h=/^#[0-9a-f]{6}$/i.test(cor)?cor:'#ffffff';
    g.addColorStop(0,h+'cc');g.addColorStop(.35,h+'55');g.addColorStop(1,h+'00');x.fillStyle=g;x.fillRect(0,0,64,64);return spr[cor]=c}
  function traco(pt){var sv=pt.querySelector('.pt-simb svg.m'),out=[];if(!sv)return out;var vb=(sv.getAttribute('viewBox')||'0 0 64 64').split(/[\s,]+/).map(Number),k=62/(vb[2]||64);
    [].slice.call(sv.querySelectorAll('path')).forEach(function(p){try{var L=p.getTotalLength();for(var q=0;q<14;q++){var a=p.getPointAtLength(L*Math.random());out.push([59+(a.x-vb[0])*k,H-46-62+(a.y-vb[1])*k])}}catch(e){}});return out}
  function liga(pt){
    if(CALMO)return;var o=pt._fumo;
    if(!o){var s=pt.querySelector('.pt-simb');if(!s)return;var cv=document.createElement('canvas');cv.className='pt-fumaca';cv.width=W;cv.height=H;s.insertBefore(cv,s.firstChild);
      o=pt._fumo={pt:pt,x:cv.getContext('2d'),p:[],on:false,t:0,ac:0,cor:(getComputedStyle(pt).getPropertyValue('--c')||'').trim()||'#ffffff'}}
    if(!o.tr||!o.tr.length)o.tr=traco(pt);
    o.on=true;if(vivos.indexOf(o)<0)vivos.push(o);if(!rodando){rodando=true;ult=performance.now();requestAnimationFrame(passo)}
  }
  function desliga(pt){if(pt._fumo)pt._fumo.on=false}
  function passo(t){
    var dt=Math.min(.05,Math.max(.001,(t-ult)/1000));ult=t;
    vivos=vivos.filter(function(o){
      var x=o.x,s=sprite(o.cor);o.t+=dt;
      if(o.on){o.ac+=dt*36;while(o.ac>1){o.ac--;
        if(o.tr.length&&Math.random()<.45){var a=o.tr[(Math.random()*o.tr.length)|0];o.p.push({x:a[0],y:a[1],vx:(Math.random()-.5)*6,vy:-(8+Math.random()*16),r:3+Math.random()*4,v:0,d:1.1+Math.random()*1.1,f:Math.random()*6.28,g:9})}
        else o.p.push({x:W/2+(Math.random()-.5)*8,y:H-12,vx:(Math.random()-.5)*12,vy:-(34+Math.random()*38),r:3+Math.random()*4,v:0,d:1.9+Math.random()*1.5,f:Math.random()*6.28,g:20})}}
      x.globalCompositeOperation='source-over';x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';
      o.p=o.p.filter(function(q){q.v+=dt;if(q.v>q.d)return false;var k=q.v/q.d;
        q.vx+=Math.sin(o.t*1.9+q.f+q.y*.05)*52*dt;q.vx*=(1-.9*dt);q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy*=(1-.3*dt);q.r+=q.g*dt;
        x.globalAlpha=(k<.14?k/.14:1-(k-.14)/.86)*.27;x.drawImage(s,q.x-q.r,q.y-q.r,q.r*2,q.r*2);return true});
      return o.on||o.p.length>0});
    if(vivos.length)requestAnimationFrame(passo);else rodando=false;
  }
  return {liga:liga,desliga:desliga};
})();
/* ---------- 3 e 4 · o bar: nome acima da cabeça, símbolo do clã em fumaça, forma bestial, poder Q e E ---------- */
function abrirBar(D,S){
  var CL=D.clas||{},mor=((CL.tregua||{}).moradores||[]).slice(),porId={},corte={};
  (CL.lista||[]).forEach(function(c){porId[c.id]=c});(CL.cortes||[]).forEach(function(c){corte[c.id]=c.nome});
  var B=S.bar||{},ordem=Object.keys(B.pontos||{});
  if(ordem.length===mor.length) mor=ordem.map(function(id){return mor.filter(function(m){return m.id===id})[0]}).filter(Boolean);
  var palco=$('#bar-palco'),rola=$('#bar-rola'),foto=$('#bar-foto'),painel=$('#ficha-m'),n=mor.length,atual=-1,aberto=false,gatilho=null,tecla='e';
  var SC=CL.secao_curta||{}; if(SC.sub)$('#clas-sub').textContent=SC.sub;
  var VEIAS='<svg class="veias" viewBox="0 0 100 125" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#5a0509" stroke-width=".9" stroke-linecap="round"><path d="M0 30c9 3 13 9 20 11s9 8 15 9M0 52c8-1 12 4 17 4M20 41c1 6-3 9-2 15M100 26c-9 4-12 10-19 12s-10 7-16 8M100 50c-8 0-11 4-16 4M81 38c0 6 3 9 1 15M30 125c1-9 6-12 6-20M70 125c-1-9-6-13-5-21M46 0c0 7 3 9 2 15M58 0c1 6-2 9-1 14"/></g></svg>';
  if(B.imagem){
    foto.innerHTML='<img class="base" src="'+esc(B.imagem)+'" alt="Os oito moradores da Trégua reunidos num bar montado dentro da catedral" loading="lazy"><img class="luz" src="'+esc(B.imagem)+'" alt="" aria-hidden="true" loading="lazy"><img class="fera-c" src="'+esc(B.imagem)+'" alt="" aria-hidden="true" loading="lazy">'+
      mor.map(function(m,i){var c=(B.caixas||{})[m.id];return c?'<button class="corpo-m" type="button" tabindex="-1" aria-hidden="true" data-i="'+i+'" style="left:'+c.x0+'%;top:'+c.y0+'%;width:'+(c.x1-c.x0)+'%;height:'+(c.y1-c.y0)+'%"></button>':''}).join('')+
      /* pedido do dono (rodada 6): a fala desce para a CINTURA de cada figura, longe do nome sobre a cabeça. Topo da legenda a 58 % da caixa
         do corpo (bar.caixas), e nunca sobre o símbolo do clã no peito (62 px, ~4 % abaixo do centro dele); centrada no corpo, com a ponta apontando para ele.
         bar.falas[id].cintura (em % da imagem) corrige um caso sem mexer no código. */
      mor.map(function(m,i){var f=(B.falas||{})[m.id]||{},c=(B.caixas||{})[m.id];if(!c||!m.legenda)return '';
        var pf=(B.pontos||{})[m.id],h=c.y1-c.y0,pe=pf?Math.min(pf[1]+Math.max(9,h*.17),c.y1-5):c.y0+h*.3,
          y=f.cintura!=null?+f.cintura:Math.max(c.y0+h*.58,pe+4.5),cx=(c.x0+c.x1)/2,w=16,x=clamp(cx-w/2,1,99-w),
          cc=esc((B.cores_dos_clas||{})[m.id]||(porId[m.cla]||{}).cor||'#fff');
        return '<span class="fala-m cintura" data-i="'+i+'" aria-hidden="true" style="left:'+x.toFixed(2)+'%;top:'+y.toFixed(2)+'%;width:'+w+'%;--c:'+cc+';--ponta:'+((cx-x)/w*100).toFixed(1)+'%"><em>'+esc(m.papel)+'</em><q>'+esc(m.legenda)+'</q></span>'}).join('')+
      mor.map(function(m,i){var c=porId[m.cla]||{},p=(B.pontos||{})[m.id]||[50,50],r=(B.rotulos||{})[m.id]||[p[0],p[1]-8];
        return '<button class="pt sel" type="button" data-i="'+i+'" aria-pressed="false" aria-label="'+esc(m.papel)+', '+esc(m.nome)+', clã '+esc(c.nome)+'" style="left:'+r[0]+'%;top:'+r[1]+'%;--c:'+esc((B.cores_dos_clas||{})[m.id]||c.cor||'#fff')+';--k:'+i+'">'+
          '<span class="pt-simb" aria-hidden="true" data-s="'+esc(typeof c.simbolo==='string'&&/\.svg$/.test(c.simbolo)?c.simbolo:'img/clas/simbolo_'+c.id+'.svg')+'"></span><span class="pt-nome">'+esc(m.papel)+'</span><i class="b"></i><span class="pt-fio"></span></button>'}).join('');
    /* o símbolo entra em linha (um caminho só) para poder ser riscado e virar fumaça */
    $$('.pt-simb',foto).forEach(function(el){fetch(el.getAttribute('data-s')).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
      var s=new DOMParser().parseFromString(t,'image/svg+xml').documentElement;if(!s||s.nodeName!=='svg')return;
      [].slice.call(s.querySelectorAll('script,title')).forEach(function(x){x.parentNode.removeChild(x)});['width','height','color','role','aria-label'].forEach(function(a){s.removeAttribute(a)});
      [].slice.call(s.querySelectorAll('path')).forEach(function(p){p.setAttribute('pathLength','1')});
      var h=new XMLSerializer().serializeToString(s);el.innerHTML=h.replace('<svg','<svg class="g"')+h.replace('<svg','<svg class="g"')+h.replace('<svg','<svg class="m"')}).catch(function(){})});
    $$('.pt',foto).forEach(function(b){var i=+b.getAttribute('data-i');
      b.addEventListener('pointerenter',function(){Fumo.liga(b);falar(i)});b.addEventListener('focus',function(){Fumo.liga(b);falar(i)});
      var sai=function(){if(b.getAttribute('aria-pressed')!=='true')Fumo.desliga(b);falar(-1)};b.addEventListener('pointerleave',sai);b.addEventListener('blur',sai)});
    /* o mouse sobre o corpo do morador também risca o símbolo do clã em fumaça e mostra a fala */
    /* acabamento: o corpo invisível do morador não morde a faixa do menu lateral; a parte que cai nela é recortada (clip-path corta o clique) */
    var cortarCorpos=function(){if(!window.matchMedia('(min-width:768px)').matches){$$('.corpo-m',foto).forEach(function(c){c.style.clipPath=''});return}
      var t=document.createElement('div');t.style.cssText='position:absolute;visibility:hidden;width:var(--menu-lateral)';document.body.appendChild(t);var ml=t.getBoundingClientRect().width;t.remove();
      $$('.corpo-m',foto).forEach(function(c){c.style.clipPath='';var r=c.getBoundingClientRect(),d=ml-r.left;
        c.style.clipPath=d>0?(d>=r.width?'inset(0 0 0 100%)':'inset(0 0 0 '+Math.ceil(d)+'px)'):''})};
    /* a foto entra com animação: o recorte é refeito na rolagem (um quadro por vez) e ao passar o ponteiro sobre a foto */
    var rafC=0,pedeCorte=function(){if(!rafC)rafC=requestAnimationFrame(function(){rafC=0;cortarCorpos()})};
    cortarCorpos();window.addEventListener('resize',pedeCorte);window.addEventListener('scroll',pedeCorte,{passive:true});foto.addEventListener('pointerenter',cortarCorpos);
    $$('.corpo-m',foto).forEach(function(c){var i=+c.getAttribute('data-i'),b=$('.pt[data-i="'+i+'"]',foto);if(!b)return;
      c.addEventListener('pointerenter',function(){b.classList.add('hov');Fumo.liga(b);falar(i)});
      c.addEventListener('pointerleave',function(){b.classList.remove('hov');if(b.getAttribute('aria-pressed')!=='true')Fumo.desliga(b);falar(-1)})});
    /* o símbolo do clã acende no peito de cada morador (ponto do rosto + um pedaço do corpo, ou bar.peito em site.json),
       e não acima do nome, onde a legenda de fala passava por cima dele */
    var peitos=function(){var w=foto.offsetWidth,h=foto.offsetHeight;if(!w||!h)return;
      $$('.pt',foto).forEach(function(b){var m=mor[+b.getAttribute('data-i')],pf=(B.pontos||{})[m.id],r=(B.rotulos||{})[m.id],c=(B.caixas||{})[m.id],pe=(B.peito||{})[m.id];if(!r||(!pe&&(!pf||!c)))return;
        if(!pe)pe=[pf[0],Math.min(pf[1]+Math.max(9,(c.y1-c.y0)*.17),c.y1-5)];
        /* rodada 9 · zona segura: o morador da ponta esquerda (o Sentinela) tinha o nome dentro da faixa do menu lateral. Ali o rótulo
           passa a abrir para a direita a partir do ponto, e o ponto só anda o mínimo para sair da faixa (0 em 1440, ~10 px em 1004) */
        var zm=zonaMenu(),ax=foto.parentNode.getBoundingClientRect().left-foto.parentNode.scrollLeft+r[0]/100*w,bw=b.offsetWidth,zx=0,sx=(pe[0]-r[0])/100*w;
        b.classList.remove('zs');if(zm&&ax-bw/2<zm+2){zx=Math.max(0,zm+2-(ax-14.5));b.classList.add('zs');b.style.setProperty('--zx',zx.toFixed(1)+'px');sx+=14.5-zx-bw/2}
        b.style.setProperty('--sx',sx.toFixed(1)+'px');b.style.setProperty('--sy',((pe[1]-r[1])/100*h).toFixed(1)+'px')});
      foto.classList.add('peito');cabeFala(h)};
    /* rodada 6b (conferente): a legenda da cintura não passa da base da caixa do corpo (bar.caixas). A altura dela muda com a fonte e a
       largura da tela, então é medida aqui. Só quem passa da base é mexido: o topo sobe o necessário e a legenda procura, entre 4
       larguras (16, 14, 18, 20 % da imagem) e 7 deslocamentos (até 3 % para cada lado), o lugar que não toca nenhum rosto (zona = 20 %
       a 80 % da largura da caixa, do topo até 22 % da altura). Hoje só a Anfitriã (atrás do balcão, caixa curta) precisa. */
    var cabeFala=function(h){var C=B.caixas||{},zonas=mor.map(function(m){var c=C[m.id];if(!c)return null;var bw=c.x1-c.x0,bh=c.y1-c.y0;return {l:c.x0+bw*.2,r:c.x1-bw*.2,t:c.y0,b:c.y0+bh*.22}});
      $$('.fala-m.cintura',foto).forEach(function(e){var m=mor[+e.getAttribute('data-i')],c=m&&C[m.id];if(!c)return;
        if(!e.hasAttribute('data-y0'))e.setAttribute('data-y0',parseFloat(e.style.top));
        var y0=+e.getAttribute('data-y0'),cx=(c.x0+c.x1)/2,melhor=null;
        var poe=function(w,dx){var x=clamp(cx+dx-w/2,1,99-w);e.style.width=w+'%';e.style.left=x.toFixed(2)+'%';e.style.setProperty('--ponta',clamp((cx-x)/w*100,8,92).toFixed(1)+'%');return x};
        var lim=c.y1-.4;poe(16,0);e.style.top=y0.toFixed(2)+'%';if(y0+e.offsetHeight/h*100<=c.y1)return;
        [16,14,18,20].some(function(w){return [0,1,-1,2,-2,3,-3].some(function(dx){
          var x=poe(w,dx),hp=e.offsetHeight/h*100,y=Math.min(y0,lim-hp),
            bate=zonas.reduce(function(s,z){if(!z)return s;var ix=Math.min(x+w,z.r)-Math.max(x,z.l),iy=Math.min(y+hp,z.b)-Math.max(y,z.t);return s+(ix>0&&iy>0?ix*iy:0)},0);
          if(!melhor||bate<melhor.bate)melhor={w:w,dx:dx,y:y,bate:bate};return bate<=0})});
        poe(melhor.w,melhor.dx);e.style.top=melhor.y.toFixed(2)+'%'})};
    peitos();window.addEventListener('resize',peitos);if(window.ResizeObserver)new ResizeObserver(peitos).observe(foto);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(peitos);
    $('#bar-dica').textContent=ESTREITO.matches?'Arraste a imagem · toque num morador':(SC.dica_hover?'Passe o mouse · clique num morador':'Clique num morador');
  }else{palco.classList.add('sem-foto');rola.hidden=true;$('#bar-dica').hidden=true}
  if(CALMO)palco.classList.add('chegou');
  var luz=$('.luz',foto),falaEm=-1;
  /* a legenda de fala: a de quem está sob o mouse; sem mouse, a do morador escolhido. Uma por vez */
  function falar(i){if(i!==undefined)falaEm=i;var k=falaEm>=0?falaEm:(aberto?atual:-1);$$('.fala-m,.fala-fio',foto).forEach(function(e){e.classList.toggle('on',+e.getAttribute('data-i')===k)})}
  function marcar(i){$$('.sel',palco).forEach(function(b){var on=+b.getAttribute('data-i')===i;b.setAttribute('aria-pressed',on?'true':'false');if(!b.classList.contains('pt'))return;if(on)Fumo.liga(b);else if(!b.matches(':hover'))Fumo.desliga(b)})}
  function iluminar(m){
    var c=(B.caixas||{})[m.id];if(!c||!luz)return;
    var cx=(c.x0+c.x1)/2,esq=cx>=52;
    luz.style.setProperty('--cx',cx+'%');luz.style.setProperty('--cy',((c.y0+c.y1)/2)+'%');
    var pf=(B.pontos||{})[m.id],fc=$('.fera-c',foto);if(pf&&fc){fc.style.setProperty('--px',pf[0]+'%');fc.style.setProperty('--py',pf[1]+'%')}
    luz.style.setProperty('--rx',((c.x1-c.x0)*.82)+'%');luz.style.setProperty('--ry',((c.y1-c.y0)*.68)+'%');
    painel.classList.toggle('esq',esq);palco.classList.toggle('p-esq',esq);palco.classList.toggle('p-dir',!esq);
    if(ESTREITO.matches) rola.scrollTo({left:cx/100*foto.offsetWidth-rola.clientWidth/2,behavior:CALMO?'auto':'smooth'});
  }
  function poder(k){
    var m=mor[atual],c=porId[m.cla]||{},f=m.ficha||{},pe=f.poder_e||c.poder_e||{},V=c.videos||{},v=V[k]||V.e||null,cx=$('.fm-video',painel),vd=$('video',painel);
    tecla=V[k]?k:'e';
    $$('.fm-poder [data-k]',painel).forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-k')===tecla?'true':'false')});
    if(v){cx.hidden=false;vd.poster=v.poster;vd.src=v.arquivo;
      $('p',cx).innerHTML=(v.previa?'<b class="previa">prévia</b>':'')+esc(v.nome)+(v.previa?' · feita com a malha do personagem; não é captura do jogo':' · captura em jogo, sem som');
      if(!CALMO){var pl=vd.play();if(pl&&pl.catch)pl.catch(function(){})}else vd.controls=true}
    else cx.hidden=true;
    $('.fm-efeito',painel).innerHTML=tecla==='e'?'<b>'+esc(pe.nome)+'</b>'+esc(metros(pe.efeito)):'<b>'+esc(f.fuga_q||c.fuga_q)+'</b>A fuga do clã: um toque no Q tira você da luta.';
  }
  function conteudo(i){
    var m=mor[i],c=porId[m.cla]||{},f=m.ficha||{},pe=f.poder_e||c.poder_e||{},pa=f.passiva||c.passiva||{},rosto=(S.closes||{})[m.id]||m.rosto,fera=(S.bestial||{})[m.id];
    painel.style.setProperty('--c',c.cor||'#fff');
    painel.innerHTML='<button class="fm-fecha" type="button" aria-label="Fechar">&#215;</button>'+
      '<div class="fm-topo"><div class="fm-rosto'+(fera?'':' trat')+'"><img src="'+esc(rosto)+'" alt="Retrato de '+esc(m.nome)+'"><img class="fera" src="'+esc(fera||rosto)+'" alt="" aria-hidden="true">'+(fera?'':VEIAS)+
      '</div>'+
      '<div><p class="mono">'+esc(m.papel)+' · '+esc(m.posto)+'</p><h3>'+esc(m.nome)+'</h3>'+
      '<p class="mono cla"><i></i>'+esc(c.nome)+' · '+esc(corte[c.corte]||'')+' · '+esc(c.arquetipo)+'</p>'+
      '<p class="fm-forma">'+(fera?'forma bestial':'forma bestial · prévia por filtro; arte final em produção')+'</p></div></div>'+
      '<div class="fm-poder"><div class="abas" role="tablist" aria-label="Poder em vídeo: teclas E e Q">'+
        '<button type="button" role="tab" data-k="e" aria-selected="true"><kbd>E</kbd>'+esc(pe.nome)+'</button><button type="button" role="tab" data-k="q" aria-selected="false"><kbd>Q</kbd>'+esc(f.fuga_q||c.fuga_q)+'</button></div>'+
        '<div class="fm-video"><video muted loop playsinline preload="none" aria-label="Vídeo sem som do poder"></video><p class="mono"></p></div><p class="fm-efeito"></p></div>'+
      '<blockquote>'+esc(m.fala)+'</blockquote>'+(m.linha_curta?'<p class="fm-curta">'+esc(m.linha_curta)+'</p>':'')+
      '<dl class="dl"><dt>Passiva</dt><dd>'+(/^\(/.test(pa.nome||'')?'':'<b>'+esc(pa.nome)+'</b>')+esc(metros(pa.efeito))+'</dd></dl>'+
      ((m.historia||[]).length?'<details><summary>A história</summary><div class="fm-hist">'+m.historia.map(function(t){return '<p>'+esc(t)+'</p>'}).join('')+'</div></details>':'')+
      ((m.onde_encontrar||{}).texto?'<details><summary>Onde encontrar</summary><div class="fm-hist"><p>'+esc(m.onde_encontrar.texto)+'</p></div></details>':'')+
      ((m.curiosidades||[]).length?'<details><summary>Curiosidades</summary><ul class="fm-cur">'+m.curiosidades.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul></details>':'');
    painel.setAttribute('aria-label','História de '+m.nome);painel.scrollTop=0;
    poder(tecla);
    var ro=$('.fm-rosto',painel);if(CALMO)ro.classList.add('viva');else setTimeout(function(){ro.classList.add('viva')},80);
  }
  function abrir(i,origem){
    i=(i+n)%n;if(origem)gatilho=origem;
    var troca=aberto&&i!==atual;atual=i;aberto=true;marcar(i);
    if(troca&&!CALMO){palco.classList.add('troca');setTimeout(function(){iluminar(mor[i]);palco.classList.remove('troca')},200)}else iluminar(mor[i]);
    conteudo(i);palco.classList.add('ativo');painel.classList.add('aberta');painel.setAttribute('aria-hidden','false');falar();
    if(B.imagem){var rp=palco.getBoundingClientRect(),alvo=ESTREITO.matches?58:Math.min(58,window.innerHeight-rp.height);if(ESTREITO.matches?Math.abs(rp.top-alvo)>30:(rp.top<alvo-30||rp.bottom>window.innerHeight+8))window.scrollTo({top:rp.top+window.scrollY-alvo,behavior:CALMO?'auto':'smooth'})}
    painel.focus({preventScroll:true});
  }
  function fechar(devolver){
    if(!aberto)return;aberto=false;palco.classList.remove('ativo');painel.classList.remove('aberta');painel.setAttribute('aria-hidden','true');marcar(-1);falar();
    var vd=$('video',painel);if(vd)vd.pause();
    if(devolver!==false&&gatilho&&gatilho.focus)gatilho.focus({preventScroll:true});
  }
  painel.setAttribute('aria-hidden','true');
  document.addEventListener('click',function(e){
    var b=e.target.closest('.sel,.corpo-m');
    if(b&&palco.contains(b)){abrir(+b.getAttribute('data-i'),b.classList.contains('corpo-m')?$('.pt[data-i="'+b.getAttribute('data-i')+'"]'):b);return}
    if(!aberto)return;
    var s=e.target.closest('.bar-seta');
    if(s&&palco.contains(s)){abrir(atual+(+s.getAttribute('data-d')));return}
    var t=e.target.closest('.fm-poder [data-k]');
    if(t&&painel.contains(t)){poder(t.getAttribute('data-k'));return}
    if(e.target.closest('.fm-fecha')||(rola.contains(e.target)&&!painel.contains(e.target)))fechar();
  });
  document.addEventListener('keydown',function(e){
    if(!aberto||emCampo(e)||e.ctrlKey||e.metaKey||e.altKey)return;
    var k=String(e.key).toLowerCase();
    if(e.key==='Escape'){fechar()}
    else if(e.key==='ArrowRight'){e.preventDefault();abrir(atual+1)}
    else if(e.key==='ArrowLeft'){e.preventDefault();abrir(atual-1)}
    else if(k==='q'||k==='e'){poder(k)}
  });
  naTela(palco,function(v){if(v)palco.classList.add('chegou');else fechar(false)},'-12% 0px');
}

/* ---------- 3b · em jogo: a captura real de cada morador, humana e bestial lado a lado. Os nomes saem de projeto.json (clas.lista e
   tregua.moradores), para o cartão dizer o mesmo que o bar; sem dado, a seção fica escondida em vez de mostrar cartão vazio ---------- */
function abrirEmJogo(D,S){
  var CJ=S.capturas_jogo||{},L=CJ.clas||[],CL=D.clas||{},porId={},mor={};
  (CL.lista||[]).forEach(function(c){porId[c.id]=c});((CL.tregua||{}).moradores||[]).forEach(function(m){mor[m.id]=m});
  var leg=esc(CJ.legenda||'captura do jogo em desenvolvimento - fase alfa');
  var fig=function(src,forma,m){return src?'<figure><img src="'+esc(src)+'" alt="'+esc(m.nome)+', forma '+forma+', '+leg+'" width="520" height="966" loading="lazy" decoding="async"><figcaption class="mono">forma '+forma+'</figcaption></figure>'
    :'<figure class="ej-falta"><span class="mono">forma '+forma+'<br>captura em ajuste</span></figure>'};
  var html=L.map(function(k){var m=mor[k.morador];if(!m||(!k.humana&&!k.bestial))return '';var c=porId[m.cla]||{};
    return '<li style="--c:'+esc(c.cor||'#fff')+'"><p class="ej-cla mono"><i></i>'+esc(c.nome||'')+'</p><h3>'+esc(m.nome)+'</h3><p class="ej-papel">'+esc(m.papel)+'</p>'+
      '<div class="ej-par">'+fig(k.humana,'humana',m)+fig(k.bestial,'bestial',m)+'</div><p class="ej-leg mono">'+leg+'</p></li>'}).join('');
  if(!html)return;
  $('#ej-grade').innerHTML=html;
  var aj=(CJ.em_ajuste||[]).map(function(id){return (porId[id]||{}).nome}).filter(Boolean);
  $('#ej-nota').textContent=aj.length?aj.join(' e ')+': captura em ajuste, entra aqui quando estiver aprovada.':'';
  $('#em-jogo').hidden=false;
}
/* ---------- 3c · a Inquisição: os quatro tipos de soldado e as armas deles. As armas reaproveitam os renders da seção de armas;
   as capturas dos soldados só entram quando houver captura aprovada (inquisicao.soldados[].img) ---------- */
function abrirInquisicao(S){
  var Q=S.inquisicao||{};if(!(Q.soldados||[]).length)return;
  $('#inq-sold').innerHTML=Q.soldados.map(function(s){return '<li>'+(s.img?'<img src="'+esc(s.img)+'" alt="Soldado '+esc(s.nome)+'" loading="lazy">':'')+'<b>'+esc(s.nome)+'</b><span>'+esc(s.papel)+'</span><small class="mono">'+esc(s.armas)+'</small></li>'}).join('');
  $('#inq-armas').innerHTML=(Q.armas||[]).map(function(a){return '<li><img src="'+esc(a.img)+'" alt="'+esc(a.nome)+'" width="320" height="200" loading="lazy"><b class="mono">'+esc(a.nome)+'</b><span>'+esc(a.uso)+'</span></li>'}).join('');
  $('#inq-estado').textContent=Q.estado||'';
  $('#inquisicao').hidden=false;
}

/* ---------- 5 · o jornal: objeto na mesa e aba da sala; abre o flipbook de oito páginas, diagramado como jornal ---------- */
function abrirJornal(D,S,X){
  var T=(D.cidade||{}).tabloide||{},R=T.rodada4||{},pgs=(R.paginas||[]).slice(0,8),N=pgs.length-(pgs.length%2);
  if(N<4)return null;
  pgs=pgs.slice(0,N);
  var cred={};(((X||{}).cred||{}).praga||[]).forEach(function(c){cred[c.arquivo]=c});
  function leg(m){var c=cred[m.foto];return esc(m.legenda||(c?c.descricao:'Imagem do jogo'))+(c?' · <a href="'+esc(c.pagina)+'" target="_blank" rel="noopener">Foto: '+esc(c.autor)+', '+esc(c.licenca)+'</a>':'')}
  function foto(m){return m.foto?'<figure class="j-foto"><img'+(/\.webp$|\.png$/.test(m.foto)?' class="recorte"':'')+' src="'+esc(m.foto)+'" alt="" loading="lazy"><figcaption>'+leg(m)+'</figcaption></figure>':''}
  function mat(m,cl){
    if(m.tipo==='obituario')return '<section class="j-obit"><h4>'+esc(m.manchete)+'</h4>'+(m.itens||[]).map(function(o){return '<p class="j-txt"><b>'+esc(o.nome)+'.</b> '+esc(o.texto)+(o.estado?' <em>'+esc(o.estado)+'</em>':'')+'</p>'}).join('')+'</section>';
    if(m.tipo==='box')return '<section class="j-box"><h4>'+esc(m.manchete)+'</h4>'+(m.linha_fina?'<p class="j-olho">'+esc(m.linha_fina)+'</p>':'')+'<p class="j-txt">'+esc(m.texto)+'</p></section>';
    return '<section class="j-mt c'+(+m.colunas||1)+(cl?' '+cl:'')+'"><h4>'+esc(m.manchete)+'</h4>'+(m.linha_fina?'<p class="j-olho">'+esc(m.linha_fina)+'</p>':'')+foto(m)+'<p class="j-txt">'+esc(m.texto)+'</p>'+(m.olho?'<blockquote class="j-cit">'+esc(m.olho)+'</blockquote>':'')+'</section>';
  }
  /* a primeira matéria abre a página em largura cheia; as outras dividem a faixa de baixo em colunas */
  function corpo(ms){ms=ms||[];if(!ms.length)return '';var r=ms.slice(1);return mat(ms[0])+(r.length===1?mat(r[0],r[0].foto?'lado':''):r.length>1?'<div class="j-dupla" style="--n:'+r.length+'">'+r.map(function(m){return mat(m)}).join('')+'</div>':'')}
  function pagina(p,k){
    var h,cab='<p class="j-sec"><span>'+esc(p.secao||'')+'</span><span>'+esc(R.titulo||T.titulo||'')+'</span><span>pág. '+(k+1)+'</span></p>';
    if(p.tipo==='capa'){var c=p.cabecalho||{};
      h='<p class="j-linha"><span>'+esc(c.linha||R.edicao||'')+'</span></p><h3 class="j-nome">'+esc(c.titulo||R.titulo||'')+'</h3><p class="j-lema">'+esc(R.lema||'')+'</p>'+(p.materias||[]).map(function(m){return mat(m,'capa')}).join('')+
        '<div class="j-pe">'+(p.box?'<aside class="j-tempo"><b>'+esc(p.box.titulo)+'</b>'+esc(p.box.texto)+'</aside>':'<span></span>')+'<ul class="cham">'+(p.chamadas||[]).map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul></div>'}
    else if(p.tipo==='classificados'){var pv=p.previsao||{};
      h=cab+'<section class="j-prev"><h4>'+esc(pv.titulo||'')+'</h4><table><thead><tr><th>Dia</th><th>Céu</th><th>Sol</th><th>Mín.</th><th>Máx.</th></tr></thead><tbody>'+(pv.dias||[]).map(function(d){return '<tr><td>'+esc(d.dia)+'</td><td>'+esc(d.ceu)+'</td><td>'+esc(d.sol)+'</td><td>'+esc(d.minima)+'</td><td>'+esc(d.maxima)+'</td></tr>'}).join('')+'</tbody></table>'+(pv.nota?'<p class="j-olho">'+esc(pv.nota)+'</p>':'')+'</section>'+
        '<ul class="clas-j">'+(p.classificados||[]).map(function(c){return '<li><b>'+esc(c.titulo)+'</b>'+esc(c.texto)+'</li>'}).join('')+'</ul>'+
        '<div class="j-anun">'+(p.anuncios||[]).map(function(a){return '<div><b>'+esc(a.marca)+'</b><span>'+esc(a.texto)+'</span></div>'}).join('')+'</div>'}
    else if(p.tipo==='contracapa'){
      h=cab+(p.materias||[]).map(function(m){return mat(m)}).join('')+'<div class="j-grade">'+(p.fotos||[]).map(function(f){return '<figure class="j-foto"><img src="'+esc(f.foto)+'" alt="" loading="lazy"><figcaption>'+leg(f)+'</figcaption></figure>'}).join('')+'</div>'+
        '<div class="cont"><b>'+esc(p.secao||'CONTINUA NO JOGO')+'</b><p>'+esc(R.lema||'')+'</p></div>'}
    else h=cab+corpo(p.materias);
    return '<div class="fl-pg t-'+esc(p.tipo||'interna')+(k%2?' verso':'')+'" data-pg="'+k+'">'+h+'<p class="fol">'+(k+1)+' / '+N+'</p></div>';
  }
  var fl=$('#fl'),pg=0,NF=N/2,h='';
  for(var f=0;f<NF;f++)h+='<div class="fl-folha" data-f="'+f+'">'+pagina(pgs[f*2],f*2)+pagina(pgs[f*2+1],f*2+1)+'</div>';
  fl.innerHTML=h;
  var folhas=$$('.fl-folha',fl),paginas=$$('.fl-pg',fl),estreito=window.matchMedia('(max-width:760px)');
  function kDe(p){return Math.ceil(p/2)}
  function pintar(){
    var k=kDe(pg);
    folhas.forEach(function(el,i){el.classList.toggle('virada',i<k);el.style.zIndex=i<k?i+1:NF-i});
    paginas.forEach(function(p,i){p.classList.toggle('atual',i===pg)});
    $('#fl-conta').textContent=estreito.matches?'página '+(pg+1)+' de '+N:(k===0?'capa':k===NF?'contracapa':'páginas '+(2*k)+' e '+(2*k+1));
    $('#fl-ant').disabled=pg===0;$('#fl-prox').disabled=estreito.matches?pg===N-1:k===NF;
  }
  function passo(d){
    if(estreito.matches)pg=clamp(pg+d,0,N-1);else{var k=clamp(kDe(pg)+d,0,NF);pg=k===0?0:2*k-1}
    fl.scrollTop=0;fl.scrollLeft=0;pintar();
  }
  $('#fl-ant').addEventListener('click',function(){passo(-1)});$('#fl-prox').addEventListener('click',function(){passo(1)});
  $('#fl-zoom').addEventListener('click',function(){var z=fl.classList.toggle('zoom');this.setAttribute('aria-pressed',z?'true':'false');this.textContent=z?'Página inteira':'Ampliar'});
  var x0=null;
  fl.addEventListener('pointerdown',function(e){x0=e.clientX});
  fl.addEventListener('pointerup',function(e){if(x0==null||e.target.closest('a'))return;var dx=e.clientX-x0;x0=null;if(fl.classList.contains('zoom'))return;
    if(dx<-40)passo(1);else if(dx>40)passo(-1);else if(Math.abs(dx)<6&&!estreito.matches){var r=fl.getBoundingClientRect();passo(e.clientX>r.left+r.width/2?1:-1)}});
  fl.addEventListener('pointercancel',function(){x0=null});
  pintar();
  return function(gatilho,aoFechar){pg=0;pintar();Modal.abrir('#m-jornal',gatilho,{aoFechar:aoFechar,tecla:function(e){if(e.key==='ArrowRight'){e.preventDefault();passo(1)}else if(e.key==='ArrowLeft'){e.preventDefault();passo(-1)}}})};
}
/* ---------- as peças: no quadro, os props por categoria; o clique abre o modal com o giro por arrasto e as curiosidades ---------- */
/* rodada 8 · o trilho do lado direito do quadro de props (serve ao mural 3D e à lista do celular).
   itens: [{nome, cat, y, h, nova}] na unidade do conteúdo; api: tot(), vis(), pos(), passo(), ir(y, suave), fim(), foco(k), mudou(k)?
   Uma marca por prop (clique leva até ela e acende a foto), o polegar mostra o trecho à vista, setas, arrasto e teclado */
function trilhoQuadro(host,itens,api){
  host.classList.add('qd-trilho');
  host.innerHTML='<button type="button" class="qt-seta" data-d="-1" aria-label="Subir no quadro de props">&#9650;</button>'+
    '<div class="qt-barra" tabindex="0" role="scrollbar" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Rolagem do quadro de props. Setas, Page Up, Page Down, Home e End">'+
    '<i class="qt-pol"></i>'+itens.map(function(it,k){return '<button type="button" tabindex="-1" class="qt-m'+(it.nova&&k?' cat':'')+'" data-k="'+k+'" aria-label="'+esc(it.cat+': '+it.nome)+'"></button>'}).join('')+'</div>'+
    '<button type="button" class="qt-seta b" data-d="1" aria-label="Descer no quadro de props">&#9660;</button>'+
    '<p class="qt-at" aria-hidden="true"><small></small><b></b><span></span></p>';
  var barra=$('.qt-barra',host),pol=$('.qt-pol',host),ms=$$('.qt-m',host),setas=$$('.qt-seta',host),at=$('.qt-at',host),kAt=-1,olha=-1,tOlha=0,Tant=-1,arr=null;
  function medir(){var T=api.tot();if(!T)return;Tant=T;ms.forEach(function(m,k){var it=itens[k];m.style.setProperty('--y',(it.y/T*100).toFixed(3)+'%');m.style.setProperty('--h',(Math.max(it.h,T*.012)/T*100).toFixed(3)+'%')})}
  function pintar(){
    var T=api.tot(),V=api.vis(),s=api.pos(),mx=Math.max(0,T-V);if(!T)return;if(T!==Tant)medir();
    pol.style.setProperty('--pt',(s/T*100).toFixed(3)+'%');pol.style.setProperty('--ph',(Math.min(1,V/T)*100).toFixed(3)+'%');
    setas[0].disabled=s<=mx*.002;setas[1].disabled=mx<=0||s>=mx*.998;
    var k=olha,d=1e9,c=s+V/2;if(k<0)itens.forEach(function(it,q){var e=Math.abs(it.y+it.h/2-c);if(e<d){d=e;k=q}});
    var it=itens[k]||itens[0];if(!it)return;
    if(k!==kAt){kAt=k;ms.forEach(function(m,q){m.classList.toggle('at',q===k)});$('small',at).textContent=it.cat;$('b',at).textContent=it.nome;$('span',at).textContent=dois(k+1)+' / '+dois(itens.length);if(api.mudou)api.mudou(k,it)}
    at.style.setProperty('--ly',(barra.offsetTop+(it.y+it.h/2)/T*barra.clientHeight).toFixed(1)+'px');
    barra.setAttribute('aria-valuenow',String(Math.round(mx?s/mx*100:0)));barra.setAttribute('aria-valuetext',it.cat+': '+it.nome);
  }
  function irK(k){var it=itens[k];if(!it)return;api.ir(it.y+it.h/2-api.vis()/2,true);api.foco(k);olha=k;clearTimeout(tOlha);tOlha=setTimeout(function(){olha=-1;pintar()},1500);pintar()}
  function passo(d){api.ir(api.pos()+d*api.passo(),true);clearTimeout(tOlha);tOlha=setTimeout(api.fim,260)}
  host.addEventListener('click',function(e){if(arr&&arr.mexeu){arr=null;return}var m=e.target.closest('.qt-m');if(m){irK(+m.getAttribute('data-k'));return}var b=e.target.closest('.qt-seta');if(b)passo(+b.getAttribute('data-d'))});
  ms.forEach(function(m,k){m.addEventListener('pointerenter',function(){if(arr)return;olha=k;pintar()});m.addEventListener('pointerleave',function(){if(arr)return;olha=-1;pintar()})});
  barra.addEventListener('keydown',function(e){var V=api.vis(),k={ArrowDown:1,ArrowUp:-1}[e.key];
    if(k){e.preventDefault();passo(k)}else if(e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();api.ir(api.pos()+(e.key==='PageDown'?V:-V),true);setTimeout(api.fim,260)}
    else if(e.key==='Home'){e.preventDefault();api.ir(0,true)}else if(e.key==='End'){e.preventDefault();api.ir(api.tot(),true)}});
  /* arrastar no trilho (também no toque): o polegar segue o dedo; ao soltar, encaixa na fila mais perto */
  barra.addEventListener('pointerdown',function(e){arr={y:e.clientY,mexeu:false};try{barra.setPointerCapture(e.pointerId)}catch(x){}});
  barra.addEventListener('pointermove',function(e){if(!arr)return;if(Math.abs(e.clientY-arr.y)>4)arr.mexeu=true;if(!arr.mexeu)return;
    var r=barra.getBoundingClientRect(),f=clamp((e.clientY-r.top)/r.height,0,1);api.ir(f*api.tot()-api.vis()/2,false);pintar()});
  ['pointerup','pointercancel'].forEach(function(n){barra.addEventListener(n,function(){if(arr&&arr.mexeu){api.fim();var a=arr;setTimeout(function(){if(arr===a)arr=null},0)}else arr=null})});
  return {pintar:pintar,medir:medir,passo:passo,largura:function(){return host.offsetWidth||150},mexe:function(b){host.classList.toggle('mexe',!!b)},
    /* estreito: sem espaço à direita da moldura, fica só a barra; o nome aparece à esquerda dela enquanto a mão está no trilho */
    por:function(x,y,h,estreito){var s=host.style;s.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';s.setProperty('--th',Math.max(120,h).toFixed(1)+'px');host.classList.toggle('estreito',!!estreito)}};
}

function abrirPecas(D,MO,S,est){
  var PR=(MO||{}).props||[],CATS=((MO||{}).props_categorias||[]).slice(),el=$('#quadro-props'),E3=S.estatuas_3d||[];
  if(!PR.length){el.hidden=true;return null}
  PR.forEach(function(p){if(p.categoria&&CATS.indexOf(p.categoria)<0)CATS.push(p.categoria)});
  var QI={};((((D.cidade||{}).sala_de_operacoes||{}).quadro_de_props||{}).itens||[]).forEach(function(q){QI[q.nome]=q});
  function mini(p){return String(p.imagem||'').replace(/\.png$/,'.webp')}
  var CIe=(D.cidade||{}).estatuas||[],HR=(D.cidade||{}).estatuas_historia_real||{};
  function ficha(p){var e=CIe.filter(function(x){return (x.imagem&&x.imagem===p.imagem)||x.nome===p.nome})[0]||{};return {e:e,h:HR[p.nome]||HR[e.nome]||{}}}
  var ordem=[];CATS.forEach(function(c){PR.forEach(function(p,i){if(p.categoria===c)ordem.push(i)})});
  el.innerHTML='<p class="qp-agora" aria-hidden="true"></p><div class="qp-rola" tabindex="0" role="region" aria-label="Props por categoria; role para ver todos">'+CATS.map(function(c){var its=ordem.filter(function(i){return PR[i].categoria===c});
    return its.length?'<section><h4><span>'+esc(c)+'</span><em>'+its.length+'</em></h4><div class="qp-fila">'+its.map(function(i,k){var p=PR[i];
      return '<button type="button" class="qp" data-p="'+i+'" aria-haspopup="dialog" style="--r:'+[-3,2,-1,3,-2,1][k%6]+'deg"><img src="'+esc(mini(p))+'" alt="" loading="lazy"><b>'+esc(p.nome)+'</b></button>'}).join('')+'</div></section>':''}).join('')+'</div><div class="qd-trilho"></div>';
  /* rodada 8: a lista (celular e sem 3D) rola por conta própria, com o mesmo trilho à direita do quadro */
  (function(){
    var rola=$('.qp-rola',el),bts=$$('.qp',el),agora=$('.qp-agora',el);el.classList.add('com-trilho');
    var its=bts.map(function(b){var p=PR[+b.getAttribute('data-p')]||{};return {nome:p.nome||'',cat:p.categoria||'',y:0,h:1,b:b}});
    its.forEach(function(it,k){it.nova=!k||its[k-1].cat!==it.cat});
    function medirL(){var r0=rola.getBoundingClientRect(),s=rola.scrollTop;its.forEach(function(it){var r=it.b.getBoundingClientRect();it.y=r.top-r0.top+s;it.h=r.height||1})}
    var tr=trilhoQuadro($('.qd-trilho',el),its,{
      tot:function(){return rola.scrollHeight},vis:function(){return rola.clientHeight},pos:function(){return rola.scrollTop},
      passo:function(){return (its[0]&&its[0].h||140)+16},
      ir:function(y,suave){rola.scrollTo({top:y,behavior:suave&&!CALMO?'smooth':'auto'})},fim:function(){},
      foco:function(k){var b=its[k].b;b.classList.add('pisca');setTimeout(function(){b.classList.remove('pisca')},1400)},
      mudou:function(k,it){agora.innerHTML=esc(it.cat)+' · <b>'+esc(it.nome)+'</b> · '+dois(k+1)+' / '+dois(its.length)}});
    var raf=0;function pinta(){cancelAnimationFrame(raf);raf=requestAnimationFrame(function(){if(rola.clientHeight){medirL();tr.medir();tr.pintar()}})}
    rola.addEventListener('scroll',pinta,{passive:true});window.addEventListener('resize',pinta);
    if(window.ResizeObserver)new ResizeObserver(pinta).observe(rola);else setTimeout(pinta,500);
  })();
  var giro=$('#pc-giro'),nicho=$('#nicho'),at=-1,q=0,auto=false,rel=0,px=null,resto=0;
  function est3d(p){return E3.filter(function(e){var a=String(e.arquivo).split('/').pop().replace('.glb','');return a===p.id||a==='estatua_'+p.id})[0]}
  function quadro(){var k=((Math.round(q)%24)+24)%24;giro.style.setProperty('--gx',((k%6)*20)+'%');giro.style.setProperty('--gy',(Math.floor(k/6)*33.3333)+'%')}
  /* a narração da história (dados/narracoes.json, gerado por Ferramentas/narracao/narrar_estatuas.py): um botão sobre a estátua,
     um áudio por vez, só por clique; trocar de peça ou fechar o modal para. A página não tem mudo global: o som nasce desligado */
  var NAR={},nBt=$('#narra-bt'),nRot=$('#narra-rot'),nBarra=$('#narra-barra'),nSom=null,nAt=null,nK=-1;
  function nTempo(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+dois(s%60)}
  function nMarcar(){
    if(!nAt)return;
    [['real','#estatua-real'],['jogo','#estatua-historia']].forEach(function(c){
      var el=$(c[1]);if(!el||el.querySelector('.nt'))return;
      var tx=el.textContent,pos=0,h='',ok=true;
      nAt.trechos.forEach(function(t,k){if(t.campo!==c[0]||!ok)return;var j=tx.indexOf(t.texto,pos);if(j<0){ok=false;return}
        h+=esc(tx.slice(pos,j))+'<span class="nt" data-k="'+k+'">'+esc(t.texto)+'</span>';pos=j+t.texto.length});
      if(ok&&h)el.innerHTML=h+esc(tx.slice(pos));
    });
  }
  function nPintar(){
    var toca=!!(nSom&&!nSom.paused&&!nSom.ended),t=nSom?nSom.currentTime:0,d=nAt?((nSom&&isFinite(nSom.duration)&&nSom.duration)||nAt.duracao):0;
    nBt.classList.toggle('tocando',toca);nBt.setAttribute('aria-label',toca?'Pausar a narração':'Ouvir a história');
    nRot.textContent=(toca||t>0)?nTempo(t)+' / '+nTempo(d):'ouvir a história';
    nBarra.firstChild.style.width=(d?Math.min(100,t/d*100):0).toFixed(2)+'%';
    var k=-1;if(nAt&&(toca||t>0))nAt.trechos.forEach(function(x,i){if(t>=x.inicio-.15)k=i});
    if(k!==nK||(k>=0&&!$('#m-peca .nt.on'))){nK=k;if(k>=0)nMarcar();
      $$('#m-peca .nt').forEach(function(sp){var q=+sp.getAttribute('data-k');sp.classList.toggle('on',q===k);sp.classList.toggle('dita',k>=0&&q<k)});
      var on=$('#m-peca .nt.on'),la=$('#m-peca .lado');
      if(on&&la&&la.scrollHeight>la.clientHeight+4){var a=on.getBoundingClientRect(),b=la.getBoundingClientRect();if(a.top<b.top||a.bottom>b.bottom)la.scrollTop+=a.top-b.top-b.height*.3}}
  }
  function nParar(){if(nSom){nSom.pause();try{nSom.currentTime=0}catch(x){}}nK=-2;nPintar()}
  function nPeca(n){nParar();nAt=n||null;nBt.hidden=nBarra.hidden=!nAt;if(nSom&&!nAt)nSom.removeAttribute('src');if(nAt){nMarcar();nPintar()}}
  function nDaPeca(p,e,F){var a=e?String(e.arquivo).split('/').pop().replace('.glb','').replace(/^estatua_/,''):'';return NAR[a]||NAR[String(p.id||'').replace(/^estatua_/,'')]||NAR[(e||{}).nome]||NAR[p.nome]||NAR[F.e.nome]||null}
  nBt.addEventListener('click',function(){
    if(!nAt)return;
    if(!nSom){nSom=new Audio();nSom.preload='none';['timeupdate','play','pause','ended','loadedmetadata'].forEach(function(ev){nSom.addEventListener(ev,nPintar)});
      nSom.addEventListener('ended',function(){try{nSom.currentTime=0}catch(x){}nPintar()});
      nSom.addEventListener('error',function(){console.warn('[site] narração não carregou:',nSom.getAttribute('src'));nPintar()})}
    if(nSom.getAttribute('src')!==nAt.arquivo){nSom.src=nAt.arquivo}
    if(nSom.paused){$$('audio,video').forEach(function(m){if(!m.paused&&!m.muted)m.pause()});var pr=nSom.play();if(pr&&pr.catch)pr.catch(function(){nPintar()})}else nSom.pause();
  });
  json('dados/narracoes.json').then(function(r){(r.pecas||[]).forEach(function(n){NAR[n.id]=n;NAR[n.nome]=n});
    if(at>=0&&!$('#m-peca').hidden){var p=PR[at];nPeca(nDaPeca(p,est&&est3d(p),ficha(p)))}}).catch(function(){});
  function mostrar(i){
    at=i;var p=PR[i],e=est&&est3d(p),k=ordem.indexOf(i),F=ficha(p),etq=(QI[p.nome]||{}).etiqueta||F.e.historia||'',tem3d=!!(e&&est.mostrar(e.arquivo));
    $('#pc-cat').textContent=p.categoria+(p.subcategoria?' · '+p.subcategoria:'');$('#pc-nome').textContent=p.nome;
    $('#pc-etq').textContent=etq;$('#pc-etq').hidden=!etq;
    $('#pc-curios').innerHTML=(p.curiosidades||[]).length?'<b>Curiosidades</b><ul>'+p.curiosidades.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul>':'';
    nicho.hidden=!tem3d;giro.hidden=tem3d;
    if(!tem3d){var hi=$('#estatua-historia'),cr=/^Foto/.test(F.e.credito||'')?F.e.credito:'';hi.textContent=F.h.no_jogo||'';$('#relato').hidden=!F.h.narrativa&&!cr;$('#relato b').hidden=!F.h.narrativa;$('#estatua-real').textContent=F.h.narrativa||'';
      $('#estatua-fontes').innerHTML=(F.h.fonte_real||[]).map(function(u,n){var hn='';try{hn=new URL(u).hostname.replace(/^www\./,'')}catch(x){}return '<a href="'+esc(u)+'" target="_blank" rel="noopener">Fonte '+(n+1)+': '+esc(hn)+'</a>'}).concat(cr?[esc(cr)]:[]).join(' · ');$('#estatua-close').hidden=true}
    else $('#relato b').hidden=false;
    $('#estatua-historia').hidden=!$('#estatua-historia').textContent;
    if(!tem3d){var tira=!!p.giro;giro.classList.toggle('fixa',!tira);giro.style.setProperty('--g','url('+(tira?p.giro:mini(p))+')');
      giro.setAttribute('aria-label',p.nome+(tira?': giro em 24 quadros; arraste ou use as setas para girar':''));q=0;auto=tira&&!CALMO;quadro()}else auto=false;
    $('#pc-conta').textContent=dois(k+1)+' / '+dois(ordem.length);
    nPeca(nDaPeca(p,e,F));
  }
  function passo(d){var k=ordem.indexOf(at);mostrar(ordem[(k+d+ordem.length)%ordem.length]);if(est)est.medir()}
  $('#pc-ant').addEventListener('click',function(){passo(-1)});$('#pc-prox').addEventListener('click',function(){passo(1)});
  giro.addEventListener('pointerdown',function(e){px=e.clientX;auto=false;resto=0;giro.setPointerCapture(e.pointerId)});
  giro.addEventListener('pointermove',function(e){if(px==null)return;resto+=(e.clientX-px)/13;px=e.clientX;q-=resto;resto=0;quadro()});
  ['pointerup','pointercancel'].forEach(function(n){giro.addEventListener(n,function(){px=null})});
  function abrir(i,gatilho){
    mostrar(i);
    Modal.abrir('#m-peca',gatilho,{
      aoAbrir:function(){if(est)est.medir();clearInterval(rel);rel=setInterval(function(){if(auto){q+=1;quadro()}},95)},
      aoFechar:function(){clearInterval(rel);auto=false;nParar()},
      tecla:function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();var d=e.key==='ArrowRight'?1:-1;
        if(document.activeElement===giro&&!giro.classList.contains('fixa')){auto=false;q+=d;quadro()}else passo(d)}});
  }
  el.addEventListener('click',function(e){var b=e.target.closest('.qp');if(b)abrir(+b.getAttribute('data-p'),b)});
  return abrir;
}
/* ---------- o celular: tela de bloqueio, destrave, as mensagens do Krysa uma a uma e um campo para perguntar.
   A resposta sai de dados/faq.json por busca de palavras-chave, aqui mesmo: nada é enviado a serviço nenhum ---------- */
function abrirFone(D,S,FQ){
  FQ=FQ||{};
  var faq=(FQ.faq||[]).slice(),ct=FQ.contato||{},CE=FQ.celular||{},BU=FQ.busca||{},AB=FQ.abertura||[],NS=FQ.nao_sei||[],fone=$('#fone'),ol=$('#fone-msgs'),sug=$('#fone-sug'),inp=$('#fone-in');
  if(!faq.length)return null;
  /* as perguntas da investigação (o bate-papo da sala) entram na mesma base */
  var ms=((((D.cidade||{}).sala_de_operacoes||{}).bate_papo||{}).mensagens)||[];
  ms.forEach(function(m,i){if(m.de==='voce'&&ms[i+1]&&ms[i+1].de==='contato')faq.push({pergunta:m.texto,resposta:ms[i+1].texto,palavras_chave:[],variacoes:[]})});
  var av=(S.closes||{}).krysa||ct.avatar||'';
  $('#fone-nome').textContent=ct.nome||'Krysa';$('#fone-status').textContent=ct.status||'';$('#fone-avatar').src=av;$('#fk-avatar').src=av;
  $('#fk-op').textContent=CE.operadora||'';$('#fk-hora').textContent=CE.hora||'03:33';$('#fk-notif').textContent=CE.notificacao||'';$('#fk-txt').textContent=CE.desbloqueio||'deslize para destravar';
  /* busca: sem acento, sem pontuação, plural simples; palavra-chave e variação da base valem pontos */
  var PARA={};'a o e de do da dos das um uma os as que no na nos nas em por para pra com se eu me meu minha voce tem ter ser vai como qual quais quando onde quem sobre isso esse essa este esta mais ja nao sim ou ao aos pelo pela e'.split(' ').forEach(function(w){PARA[w]=1});
  function norm(s){return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\bpra\b/g,'para').replace(/\s+/g,' ').trim()}
  function raiz(w){if(w.length>4){if(/[oa]es$/.test(w))return w.slice(0,-3)+'ao';if(/ns$/.test(w))return w.slice(0,-2)+'m';if(/[rsz]es$/.test(w))return w.slice(0,-2);if(w.length>5&&/[aeo]is$/.test(w))return w.slice(0,-2)+'l'}
    return w.length>3&&/s$/.test(w)?w.slice(0,-1):w}
  function toks(s){return norm(s).split(' ').filter(Boolean).map(raiz)}
  function uteis(t){return t.filter(function(w){return w.length>1&&!PARA[w]})}
  function unicas(l){var v={};return l.filter(function(c){var k=c.join(' ');if(!c.length||v[k]||(c.length===1&&PARA[k]))return false;v[k]=1;return true})}
  var base=faq.map(function(f){return {f:f,ch:unicas((f.palavras_chave||[]).map(toks)),va:(f.variacoes||[]).concat([f.pergunta||'']).map(function(t){return uteis(toks(t))}).filter(function(t){return t.length})}});
  function contem(tq,fr){for(var i=0;i<=tq.length-fr.length;i++){for(var j=0;j<fr.length&&tq[i+j]===fr[j];j++);if(j===fr.length)return true}return false}
  /* cada palavra vale pelo quanto é rara na base: a que só um item tem ("abatido", "iniciante") decide sozinha,
     a que muitos têm ("jogo", "clã") só soma. Conferido com 74 perguntas de teste antes de publicar. */
  var DF={};base.forEach(function(b){var v={};b.ch.forEach(function(c){v[c.join(' ')]=1});b.va.forEach(function(t){t.forEach(function(w){v['~'+w]=1})});Object.keys(v).forEach(function(k){DF[k]=(DF[k]||0)+1})});
  function raro(k){return 1/Math.sqrt(DF[k]||1)}
  function responder(q){
    var tq=toks(q),tu=uteis(tq),melhor=null,mp=0,pc=BU.peso_palavra_chave||2,pv=BU.peso_variacao||3;
    if(!tq.length)return null;
    base.forEach(function(b){var p=0,mv=0;
      b.ch.forEach(function(c){if(contem(tq,c))p+=pc*(c.length>1?1.5:1)*raro(c.join(' '))});
      b.va.forEach(function(t){var c=0,r=0;t.forEach(function(w){if(tu.indexOf(w)>=0){c++;r+=raro('~'+w)}});
        if(c)mv=Math.max(mv,pv*r/Math.max(t.length,Math.min(tu.length,t.length+1)))});
      p+=mv;if(p>mp){mp=p;melhor=b.f}});
    return melhor&&mp>=(BU.limiar||2)?melhor.resposta:null;
  }
  var fila=[],ocup=false,sess=0,tks=[],kNS=0,iAb=0,destravado=false,aoSair=null,pula=null,abCortada=false;
  /* desce até a última mensagem depois do quadro em que ela entrou (a altura já conta o balão novo) */
  function rolar(){requestAnimationFrame(function(){if(ol.scrollTo)ol.scrollTo({top:ol.scrollHeight,behavior:CALMO?'auto':'smooth'});else ol.scrollTop=ol.scrollHeight})}
  function bal(cl,txt,lista){var li=document.createElement('li');li.className=cl+' on';li.textContent=txt;
    if(lista){var a=document.createElement('a');a.href='#lista';a.textContent=' Abrir a lista de espera ↓';a.addEventListener('click',function(){Modal.fechar()});li.appendChild(a)}
    ol.appendChild(li);rolar();if(cl==='voce')Som.enviar();else Som.receber();return li}
  Som.ligar($('.fone-som',fone),'Som das mensagens');
  var tique=0;function semTique(){clearTimeout(tique);tique=0}
  function tiques(d){semTique();(function um(){if(!d.isConnected)return;Som.digitar();tique=setTimeout(um,260+Math.random()*320)})()}
  function espera(msq){var s=sess;return new Promise(function(ok){function fim(){pula=null;if(s===sess)ok()}var t=setTimeout(fim,CALMO?Math.min(msq,150):msq);tks.push(t);pula=function(){clearTimeout(t);fim()}})}
  function krysa(txt,msq,lista,ab){ /* "digitando…" e depois a mensagem; a de abertura some se o jogador já perguntou */
    var d=document.createElement('li');d.className='digita on';d.setAttribute('aria-hidden','true');d.innerHTML='<i></i><i></i><i></i>';ol.appendChild(d);rolar();tiques(d);
    return espera(msq||Math.min(2400,600+txt.length*16)).then(function(){semTique();d.remove();if(!(ab&&abCortada))bal('contato',txt,lista)})}
  function prox(){var f=fila.shift();if(!f){ocup=false;return}ocup=true;f().then(prox)}
  function emFila(fn){fila.push(fn);if(!ocup)prox()}
  function sugestoes(){sug.innerHTML=(FQ.perguntas_sugeridas||[]).map(function(t){return '<button type="button">'+esc(t)+'</button>'}).join('')}
  function abertura(){if(iAb>=AB.length){sugestoes();return}var m=AB[iAb];emFila(function(){return krysa(m.texto,m.espera_ms,false,true).then(function(){iAb++;abertura()})})}
  function perguntar(q){q=String(q||'').replace(/\s+/g,' ').trim().slice(0,160);if(!q)return;
    if(iAb<AB.length){abCortada=true;iAb=AB.length;fila.length=0;if(pula)pula()} /* perguntou no meio da apresentação: o Krysa para de se apresentar e responde */
    bal('voce',q);var r=responder(q);
    emFila(function(){return r?krysa(r):krysa(NS.length?NS[(kNS++)%NS.length]:'Não sei. Ainda.',0,true)})}
  function destravar(){
    if(destravado)return;destravado=true;fone.classList.remove('travado');fone.classList.add('abrindo');
    tks.push(setTimeout(function(){fone.classList.remove('abrindo');fone.classList.add('aberto');if(!ESTREITO.matches)inp.focus({preventScroll:true});abertura()},CALMO?0:900));
  }
  $('#fk-abrir').addEventListener('click',destravar);
  var y0=null,lock=$('#fone-lock');
  lock.addEventListener('pointerdown',function(e){y0=e.clientY});lock.addEventListener('pointerup',function(e){if(y0!=null&&y0-e.clientY>30)destravar();y0=null});
  sug.addEventListener('click',function(e){var b=e.target.closest('button');if(b)perguntar(b.textContent)});
  $('#fone-form').addEventListener('submit',function(e){e.preventDefault();perguntar(inp.value);inp.value=''});
  return function(gatilho,aoFechar){
    aoSair=aoFechar;
    Modal.abrir('#m-fone',gatilho,{
      aoAbrir:function(){sess++;destravado=false;fone.classList.remove('abrindo','aberto');fone.classList.add('travado');tks.push(setTimeout(destravar,CALMO?250:2100))},
      aoFechar:function(){sess++;semTique();tks.forEach(clearTimeout);tks=[];fila=[];ocup=false;$$('li.digita',ol).forEach(function(d){d.remove()});if(aoSair)aoSair()}});
  };
}

/* ---------- 6 · armas: giro, raridade e comparação junto do "arraste para girar", e a customização em canvas ---------- */
function abrirArmas(AR,D){
  var armas=(AR||{}).armas||[],escala=((AR||{}).raridade||{}).escala||[],CMP=(AR||{}).comparar||{},brutos=CMP.brutos||{},norm=CMP.por_arma||{};
  if(!armas.length||!escala.length){$('#a-palco').hidden=true;$('#a-lado').hidden=true;$('#custom').hidden=true;return}
  var palco=$('#a-palco'),giro=$('#a-giro'),sem=$('#a-sem'),minis=$('#a-minis'),sel=$('#a-vs-b');
  var i=0,rar=0,quadro=0,outro=null,escolheu=false,visivel=false,ultimoToque=0;
  var EIXOS=[['dano','Dano','por disparo, no tronco','dano_por_disparo',function(v){return num(v)},'dano',1.4],
    ['cadencia','Cadência','tiros por segundo','cadencia_tiros_s',function(v){return num(v)+'/s'},null,1],
    ['alcance','Alcance','até onde o tiro vai','alcance_cm',function(v){return num(v/100,0)+' m'},null,1],
    ['controle','Controle','quanto menos coice, melhor','recuo_total_graus',function(v){return num(v)+'° de coice'},null,1],
    ['pente','Pente','balas por carregador','pente',function(v){return num(Math.round(v),0)},'carregador',1.75]];
  /* silhuetas desenhadas para a arma que ainda não tiver modelo (nada de imagem inventada) */
  var SILH={
    sniper:'<path d="M8 52 40 48 90 46l85 2v5h125v-3h16v10h-16v-3H195l10 41h-5l-10-36-14 36h-5l14-41v5l-55 4h-20l-8 24H78l2-22-30 6-24 8-18-2z"/><path d="M72 23h12v3h78v-3h14v17h-14v-3h-12v9h-5v-9h-40v9h-5v-9h-16v3H72z"/><circle cx="116" cy="70" r="4"/>',
    besta:'<path d="M10 50 40 54h210v-3h14a10 10 0 1 1 0 20h-14v-3H40L10 74z"/><path d="M250 58Q272 12 216 6l-3 6q44 6 31 46zM250 64q22 46-34 52l-3-6q44-6 31-46z"/><path d="M215 9 152 61l63 52" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M96 68h16l-5 26H92z"/>'};
  function silh(a){return SILH[a.id]?'<svg viewBox="0 0 320 120" aria-hidden="true" fill="currentColor">'+SILH[a.id]+'</svg>':''}
  /* rodada 9: quando a categoria muda na fila (as armas brancas), entra um marcador antes do primeiro cartão; a proposta leva selo */
  minis.innerHTML=armas.map(function(a,k){var ant=armas[k-1],cat=a.categoria&&(!ant||ant.categoria!==a.categoria)?'<span class="a-mcat" role="presentation">'+esc(a.categoria)+'</span>':'';
    return cat+'<button type="button" role="tab" aria-selected="false" data-i="'+k+'"'+(a.proposta?' class="prop"':'')+'>'+(a.mini?'<img src="'+esc(a.mini)+'" alt="" loading="lazy">':silh(a))+'<span>'+esc(a.nome)+(a.proposta?' <em>proposta</em>':'')+'</span></button>'}).join('');
  $('#a-rars').innerHTML=escala.map(function(e,k){return '<button type="button" aria-pressed="false" data-r="'+k+'" style="--c:'+esc(e.cor)+'" title="'+esc(e.nivel)+'"><b>'+esc(e.chance_pct)+'%</b>'+esc(e.nivel)+'</button>'}).join('');
  function valor(id,e){var b=brutos[id];if(!b||b[e[3]]==null)return null;var m=e[5]?escala[rar][e[5]]:1;return b[e[3]]*m}
  function fracao(id,e){var nn=norm[id];if(!nn||nn[e[0]]==null)return null;var m=e[5]?escala[rar][e[5]]:1;return clamp(nn[e[0]]*m/e[6],0,1)}

  /* ---- customização: acabamento, cor por região, grafismo e acessórios, compostos por pixel sobre o quadro do giro ----
     <id>_luz.webp = a arma em cinza com a mesma luz; <id>_mascara.webp = R corpo, G empunhadura/coronha, B detalhes (armas.json -> customizar). */
  var CU=(AR||{}).customizar||{},ACAB=CU.acabamentos||[],GRAF=CU.grafismos||[],ACT=CU.acessorios_tipos||{},REG=CU.regioes||{};
  var cv=$('#a-cv'),cx=cv.getContext('2d'),tmp=document.createElement('canvas'),tx=tmp.getContext('2d',{willReadFrequently:true}),est={},folhas={},aba='acab',regAt='R';
  var TIPO={em_jogo:'Em jogo',loja:'Loja',passe:'Passe',conquista:'Conquista'},RN0={R:'Corpo',G:'Empunhadura e coronha',B:'Detalhes'},RN=RN0;
  /* rodada 9: a lâmina não tem coronha nem trilho: a arma pode dizer quais abas valem (customizar.abas) e como chamar cada região da máscara */
  var ABAS_TODAS=['acab','cor','graf','ac'];
  var GAMA={fosco:1.5,desgastado:1.7,metalizado:2.3,perolado:2.1}; /* a luz vem clara (cinza 18 % em AgX): a curva devolve sombra ao metal */
  function E(a){return est[a.id]||(est[a.id]={acab:null,cor:{R:null,G:null,B:null},graf:null,ac:{}})}
  function temPx(e){return !!(e.acab||e.cor.R||e.cor.G||e.cor.B||e.graf)}
  function temAc(e){for(var k in e.ac)if(e.ac[k])return true;return false}
  function ativo(a){var e=est[a.id];return !!e&&(temPx(e)||temAc(e))}
  function folha(u){var f=folhas[u];if(!f){f=folhas[u]={img:new Image(),ok:false};f.img.onload=function(){f.ok=true;pintar()};f.img.src=u}return f.ok?f.img:null}
  function recorte(img,g,q){tx.clearRect(0,0,g.largura,g.altura);tx.drawImage(img,(q%g.colunas)*g.largura,Math.floor(q/g.colunas)*g.altura,g.largura,g.altura,0,0,g.largura,g.altura);return tx.getImageData(0,0,g.largura,g.altura)}
  function rgb(h){h=String(h).replace('#','');return [parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255]}
  function compor(q){
    var a=armas[i],g=a.giro,e=E(a),c=a.customizar||{},px=temPx(e),G0=folha(g.arquivo),L=px&&c.luz?folha(c.luz.arquivo):null,M=px&&c.mascara?folha(c.mascara.arquivo):null,T=e.graf?folha(e.graf.arquivo):null;
    if(!G0||(px&&(!L||!M))||(e.graf&&!T))return false;
    var W=g.largura,H=g.altura;
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    if(tmp.width!==W||tmp.height!==H){tmp.width=W;tmp.height=H}
    var base=recorte(G0,g,q);
    if(px){
      var d=base.data,dl=recorte(L,g,q).data,dm=recorte(M,g,q).data,pat=null;
      if(T){ /* o ladrilho anda com o quadro: a estampa acompanha o giro em vez de ficar parada na tela */
        var lado=Math.max(24,(e.graf.ladrilho_px||160)*(e.graf.escala_sugerida||.5)*.6);
        tx.clearRect(0,0,W,H);tx.save();tx.translate(-((q*lado*.42)%lado),0);for(var yy=0;yy<H+lado;yy+=lado)for(var xx=0;xx<W+lado*2;xx+=lado)tx.drawImage(T,xx,yy,lado,lado);tx.restore();
        pat=tx.getImageData(0,0,W,H).data}
      var rc=(e.acab||ACAB[0]||{receita:{ganho:2.6,contraste:1.2,especular:.4,desgaste:0}}),R=rc.receita,tipo=rc.tipo||'fosco',
        cb=e.acab?rgb(e.acab.cor_base):null,COR=[e.cor.R?rgb(e.cor.R):cb,e.cor.G?rgb(e.cor.G):null,e.cor.B?rgb(e.cor.B):(cb?[cb[0]*.8,cb[1]*.8,cb[2]*.8]:null)],
        op=e.graf?Math.min(.85,(e.graf.opacidade||.45)*1.5):0;
      var med=0,cnt=0;for(var p0=0;p0<d.length;p0+=16)if(dm[p0+3]>200){med+=.2126*d[p0]+.7152*d[p0+1]+.0722*d[p0+2];cnt++}med=Math.max(.04,med/Math.max(1,cnt)/255);
      for(var p=0,n=0;p<d.length;p+=4,n++){
        var ma=dm[p+3];if(ma<8)continue;
        var reg=dm[p]>dm[p+1]&&dm[p]>dm[p+2]?0:dm[p+1]>dm[p+2]?1:2,co=COR[reg],l=dl[p]/255,r=d[p]/255,gg=d[p+1]/255,b=d[p+2]/255;
        if(co){
          var lo=.2126*r+.7152*gg+.0722*b,lc=clamp((Math.pow(l,GAMA[tipo]||1.6)-.35)*R.contraste+.35,0,1),k=lc*R.ganho*.62*clamp(Math.pow(lo/med,.75),.4,1.8); /* lo/med: o brilho do render original, contra a média da peça, devolve o relevo */r=co[0]*k;gg=co[1]*k;b=co[2]*k;
          if(tipo==='perolado'){r*=.82+.4*lc;b*=1.2-.36*lc}
          if(R.especular&&l>.72){var s=(l-.72)/.28*R.especular*.8;r+=s*(.7+.3*co[0]);gg+=s*(.7+.3*co[1]);b+=s*(.7+.3*co[2])}
          if(R.desgaste&&l>.6){var x=n%W,y=(n/W)|0,h=Math.sin(x*12.9898+y*78.233)*43758.5453;h-=Math.floor(h);var w=h>.62?R.desgaste*(l-.6)/.4:0;r+=(.54*lc*1.3-r)*w;gg+=(.55*lc*1.3-gg)*w;b+=(.556*lc*1.3-b)*w}
        }
        if(pat&&reg!==1&&pat[p+3]>0){var al=pat[p+3]/255*op,cl=(r+gg+b)/3>.42?.06:.92,sh=.45+.55*l;r+=(cl*sh-r)*al;gg+=(cl*.96*sh-gg)*al;b+=(cl*.9*sh-b)*al}
        var m=ma/255;d[p]+=(clamp(r,0,1)*255-d[p])*m;d[p+1]+=(clamp(gg,0,1)*255-d[p+1])*m;d[p+2]+=(clamp(b,0,1)*255-d[p+2])*m;
      }
    }
    cx.putImageData(base,0,0);
    (c.acessorios||[]).forEach(function(ac){if(!e.ac[ac.id])return;var im=folha(ac.arquivo);if(im)cx.drawImage(im,(q%g.colunas)*W,Math.floor(q/g.colunas)*H,W,H,0,0,W,H)});
    return true;
  }
  function pintar(){var a=armas[i],g=a.giro;if(!g)return;var q=((Math.round(quadro)%g.quadros)+g.quadros)%g.quadros;
    giro.style.backgroundPosition=((q%g.colunas)/(g.colunas-1)*100)+'% '+(Math.floor(q/g.colunas)/(g.linhas-1)*100)+'%';
    var on=ativo(a)&&compor(q);cv.hidden=!on;giro.classList.toggle('cu',on);marcas(a,q)}
  function desbloq(nome,d){d=d||{};return '<em>'+esc(TIPO[d.tipo]||'Proposta')+'</em><b>'+esc(nome)+'</b> · '+esc(d.texto||'ainda sem regra')+(d.proposta?' <span class="selo-prop">proposta</span>':'')}
  function dica(){return {acab:'Escolha um acabamento: ele veste o corpo e os detalhes de metal da arma.',cor:'Escolha a região e depois a cor. Cada cor vem do acabamento que a libera.',graf:'Escolha um grafismo: a estampa segue a arma quando ela gira.',ac:'Ligue e desligue os acessórios desta arma.'}[aba]}
  function fila(){
    var a=armas[i],e=E(a),h='',f=$('#cu-fila');
    $('#cu-reg').hidden=aba!=='cor';
    if(!a.giro){f.innerHTML='<p class="cu-vazio">Esta peça ainda não tem modelo para customizar.</p>';return}
    if(aba==='acab')h=ACAB.map(function(x,k){return '<button type="button" aria-pressed="'+(k===0?!e.acab:e.acab===x)+'" data-k="'+k+'"><i class="'+esc(x.tipo)+'" style="--c:'+esc(x.cor_base)+'"></i>'+esc(x.nome)+'</button>'}).join('');
    else if(aba==='cor'){
      $('#cu-reg').innerHTML=['R','G','B'].map(function(r){return '<button type="button" aria-pressed="'+(r===regAt)+'" data-r="'+r+'" title="'+esc(REG[r]||'')+'">'+RN[r]+(e.cor[r]?' ●':'')+'</button>'}).join('');
      h='<button type="button" aria-pressed="'+(!e.cor[regAt])+'" data-k="-1"><i class="nada"></i>Cor original</button>'+ACAB.map(function(x,k){return '<button type="button" aria-pressed="'+(e.cor[regAt]===x.cor_base)+'" data-k="'+k+'"><i style="--c:'+esc(x.cor_base)+'"></i>'+esc(x.nome)+'</button>'}).join('')}
    else if(aba==='graf')h='<button type="button" aria-pressed="'+(!e.graf)+'" data-k="-1"><i class="nada"></i>Sem grafismo</button>'+GRAF.map(function(x,k){return '<button type="button" aria-pressed="'+(e.graf===x)+'" data-k="'+k+'"><i class="graf" style="--g:url(&quot;'+esc(x.arquivo)+'&quot;)"></i>'+esc(x.nome)+'</button>'}).join('');
    else{var acs=(a.customizar||{}).acessorios||[];h=acs.length?acs.map(function(x,k){return '<button type="button" aria-pressed="'+(!!e.ac[x.id])+'" data-k="'+k+'"><i class="ico">'+(ICA[x.id]||ICA.pingente)+'</i>'+esc(x.nome.split(/[:(]/)[0])+'</button>'}).join(''):'<p class="cu-vazio">Esta peça não recebe acessório.</p>'}
    f.innerHTML=h;$('#cu-padrao').disabled=!ativo(a);
  }
  var ICA={luneta:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h7l3-2h9l3 2h4v7h-4l-3 2h-9l-3-2H3zM10 21v5h4v-4M20 22v4"/><circle cx="16" cy="15.5" r="2"/></svg>',
    supressor:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M2 14h6v4H2zM8 11h20v10H8zM12 11v10M16 11v10M20 11v10M24 11v10"/></svg>',
    lanterna:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 13h13l4-3v12l-4-3H3zM24 10l5-3M24 16h6M24 22l5 3"/></svg>',
    pingente:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M16 2v6M13 11h6v5h5v5h-5v9h-6v-9H8v-5h5z"/><circle cx="16" cy="18.5" r="1.6" fill="#ff2d3a" stroke="none"/></svg>'};
  function info(html){$('#cu-info').innerHTML=html||dica()}
  function item(k){var a=armas[i];if(aba==='acab')return ACAB[k];if(aba==='cor')return k<0?null:ACAB[k];if(aba==='graf')return k<0?null:GRAF[k];return ((a.customizar||{}).acessorios||[])[k]}
  function infoDe(k){var x=item(k);if(!x){info('');return}
    if(aba==='cor')info(desbloq('Cor de '+x.nome+' em '+RN[regAt].toLowerCase(),x.desbloqueio));
    else if(aba==='ac')info(desbloq(x.nome,(ACT[x.id]||{}).desbloqueio));
    else info(desbloq(x.nome,x.desbloqueio))}
  $('#cu-abas').addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;aba=b.getAttribute('data-a');$$('#cu-abas button').forEach(function(o){o.setAttribute('aria-selected',o===b?'true':'false')});fila();info('')});
  $('#cu-reg').addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;regAt=b.getAttribute('data-r');fila();info('')});
  $('#cu-fila').addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;var k=+b.getAttribute('data-k'),a=armas[i],e=E(a),x=item(k);
    if(aba==='acab')e.acab=k===0?null:x;else if(aba==='cor')e.cor[regAt]=x?x.cor_base:null;else if(aba==='graf')e.graf=e.graf===x?null:x;else if(x)e.ac[x.id]=!e.ac[x.id];
    quadro=0;ultimoToque=performance.now()+2600;fila();infoDe(k);pintar()});
  ['pointerover','focusin'].forEach(function(n){$('#cu-fila').addEventListener(n,function(ev){var b=ev.target.closest('button');if(b)infoDe(+b.getAttribute('data-k'))})});
  $('#cu-padrao').addEventListener('click',function(){delete est[armas[i].id];fila();info('');pintar()});

  function compara(){
    var a=armas[i],b=outro!=null?armas[outro]:null,el=$('#a-vs');
    if(!brutos[a.id]||!b){el.innerHTML='<p>'+esc(!brutos[a.id]?'Fora do comparativo de armas de fogo.':'Sem outra arma para comparar.')+'</p>';return}
    var ls=EIXOS.map(function(x){var fa=fracao(a.id,x),fb=fracao(b.id,x);return fa==null||fb==null?null:{x:x,fa:fa,fb:fb,d:Math.abs(fa-fb)}}).filter(Boolean).sort(function(p,q){return q.d-p.d}).slice(0,3);
    el.innerHTML=ls.length?ls.map(function(o){var cur=function(id){return o.x[4](valor(id,o.x)).replace(' de coice','')};
      return '<div><dt>'+esc(o.x[1])+'</dt><dd'+(o.fa>=o.fb?' class="v"':'')+'>'+esc(cur(a.id))+'</dd><dd'+(o.fb>o.fa?' class="v"':'')+'>'+esc(cur(b.id))+'</dd></div>'}).join(''):'<p>Ainda sem números em comum.</p>';
  }
  function desenhar(){
    var a=armas[i],e=escala[rar],b=outro!=null?armas[outro]:null;
    $('#armas').style.setProperty('--rar',e.cor);
    $('#a-rar').textContent=e.nivel+' · '+(a.no_jogo?'no jogo':a.proposta?'números de proposta':'ainda sem arma em jogo');
    $$('#a-rars button').forEach(function(x,k){x.setAttribute('aria-pressed',k===rar?'true':'false')});
    var nv=((((a.resumo||{}).painel_giro||{}).cor_e_valor||{}).niveis||[])[rar]||{};
    $('#a-rar-linha').innerHTML='<i>'+esc(e.nivel)+'</i> · '+esc(nv.linha||(e.chance_pct+'% das armas achadas'));
    $('#a-rar-efeito').textContent=e.nivel+': dano ×'+num(e.dano,2)+' · pente ×'+num(e.carregador,2)+' · tempo de recarga ×'+num(e.recarga,2)+' · '+e.chance_pct+'% das armas achadas.';
    $('#a-vs-a').textContent=a.nome;$('#a-vs-c').textContent=b&&brutos[a.id]?'contra '+b.nome:'';
    var temA=!!brutos[a.id];
    $('#a-barras').innerHTML=!temA?'<p class="nota">'+esc(a.nota||'Esta peça fica fora do comparativo de armas de fogo.')+'</p>':EIXOS.map(function(x){
      var va=valor(a.id,x),fa=fracao(a.id,x),vb=b?valor(b.id,x):null,fb=b?fracao(b.id,x):null,d='—',cl='';
      if(fa!=null&&fb!=null&&fb>0){var p=Math.round((fa-fb)/fb*100);d=(p>0?'+':'')+p+'%';cl=p>0?' mais':p<0?' menos':''}
      return '<div class="barra"><dt>'+x[1]+'<small>'+x[2]+'</small></dt>'+
        (fa!=null?'<dd class="b'+(fa>.7?' cheia':'')+'" style="--v:'+fa.toFixed(3)+';margin:0"><i></i><span>'+x[4](va)+'</span></dd>':'<dd class="sem" style="margin:0">sem número no código ainda</dd>')+
        '<dd class="d'+cl+'" style="margin:0">'+d+'</dd>'+
        (b?(fb!=null?'<dd class="b o'+(fb>.7?' cheia':'')+'" style="--v:'+fb.toFixed(3)+';margin:0;grid-column:2"><i></i><span>'+x[4](vb)+'</span></dd>':'<dd class="sem" style="margin:0">'+esc(b.nome)+': sem número</dd>'):'')+'</div>'}).join('');
    var ex=[];
    if(a.recarga_s!=null)ex.push(['Recarga',num(a.recarga_s*e.recarga,2)+' s']);
    if(a.dano_por_zona&&a.dano_por_zona.cabeca!=null)ex.push(['Na cabeça',num(a.dano_por_zona.cabeca*e.dano)]);
    if(brutos[a.id]&&brutos[a.id].dano_por_segundo_tronco!=null)ex.push(['Dano por segundo',num(brutos[a.id].dano_por_segundo_tronco*e.dano,0)]);
    if(a.chumbos>1)ex.push(['Chumbos',a.chumbos+' por disparo']);
    if(a.peso_kg!=null)ex.push(['Peso',num(a.peso_kg,2)+' kg']);
    if(a.calibre)ex.push(['Calibre',a.calibre]);
    if((a.modos_de_fogo||[]).length)ex.push(['Modos de fogo',a.modos_de_fogo.map(function(m){return m.nome}).join(' · ')]);
    (a.ficha||[]).forEach(function(f){ex.push(f)}); /* rodada 9: ficha das armas brancas (alcance, velocidade, medidas do modelo) */
    $('#a-extra').innerHTML=ex.map(function(x){return '<div><dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd></div>'}).join('');
    compara();
  }
  function mostrar(k){
    i=(k+armas.length)%armas.length;var a=armas[i],g=a.giro;
    $('#a-fam').textContent=a.familia+(a.calibre?' · '+a.calibre:'');$('#a-nome').textContent=a.nome;
    var pp=$('#a-prop');if(pp)pp.hidden=!a.proposta;
    var cuA=a.customizar||{},vale=cuA.abas||ABAS_TODAS;RN=cuA.regioes_nomes||RN0;
    $$('#cu-abas button').forEach(function(b){b.hidden=vale.indexOf(b.getAttribute('data-a'))<0});
    if(vale.indexOf(aba)<0){aba=vale[0];$$('#cu-abas button').forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-a')===aba?'true':'false')})}
    cv.hidden=true;giro.classList.remove('cu');
    if(g){giro.hidden=false;sem.hidden=true;quadro=ativo(a)?0:(g.quadro_inicial!=null?g.quadro_inicial:3);giro.style.backgroundImage='url("'+g.arquivo+'")';giro.style.backgroundSize=(g.colunas*100)+'% '+(g.linhas*100)+'%';giro.style.aspectRatio=g.largura+'/'+g.altura;giro.setAttribute('aria-label',a.nome+', girando')}
    else{giro.hidden=true;sem.hidden=false;sem.innerHTML=silh(a)}
    $('#a-dica').textContent=g?'arraste para girar':'silhueta · modelo em produção';
    $('#a-estudo').textContent=!g?'sem modelo ainda · só os números':a.modelo_de_estudo===false?'malha do próprio jogo':a.rodada_do_modelo===9?'modelado para o site · não é a malha do jogo':'modelo de estudo · não é a malha final';
    $$('button',minis).forEach(function(b,q){b.setAttribute('aria-selected',q===i?'true':'false');if(q===i&&b.scrollIntoView&&minis.scrollWidth>minis.clientWidth)minis.scrollTo({left:b.offsetLeft-minis.clientWidth/2+b.offsetWidth/2,behavior:CALMO?'auto':'smooth'})});
    var ops=armas.filter(function(x){return brutos[x.id]&&x!==a});
    if(!escolheu||outro===i){var ant=null;for(var q=1;q<armas.length;q++){var c=(i-q+armas.length)%armas.length;if(brutos[armas[c].id]&&brutos[armas[c].id].dano_por_disparo!=null){ant=c;break}}outro=ant}
    sel.innerHTML=ops.map(function(x){var q=armas.indexOf(x);return '<option value="'+q+'"'+(q===outro?' selected':'')+'>'+esc(x.nome)+'</option>'}).join('');
    desenhar();resumo(a);fila();info('');if(g)pintar();
  }
  minis.addEventListener('click',function(e){var b=e.target.closest('button');if(b)mostrar(+b.getAttribute('data-i'))});
  $('#a-rars').addEventListener('click',function(e){var b=e.target.closest('button');if(b){rar=+b.getAttribute('data-r');desenhar()}});
  sel.addEventListener('change',function(){outro=+sel.value;escolheu=true;desenhar()});
  $('#a-ant').addEventListener('click',function(){mostrar(i-1)});$('#a-prox').addEventListener('click',function(){mostrar(i+1)});
  palco.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();mostrar(i+1)}else if(e.key==='ArrowLeft'){e.preventDefault();mostrar(i-1)}});
  var px=null;
  palco.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;px=e.clientX;palco.setPointerCapture(e.pointerId)});
  palco.addEventListener('pointermove',function(e){if(px==null)return;quadro-=(e.clientX-px)/13;px=e.clientX;ultimoToque=performance.now();pintar()});
  ['pointerup','pointercancel'].forEach(function(n){palco.addEventListener(n,function(){px=null})});
  naTela(palco,function(v){visivel=v});
  if(!CALMO) setInterval(function(){if(window.__arPausa||!document.documentElement.classList.contains('ar-gira')||!visivel||document.hidden||px!=null||performance.now()-ultimoToque<2500||!armas[i].giro)return;quadro+=1;pintar()},130);
  /* resumo dentro do palco: cinco medidores com ícone e duas etiquetas (armas.json -> resumo) */
  var ICM={D:'<circle cx="12" cy="12" r="6.5"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',CA:'<path d="M3 6l5 6-5 6M10 6l5 6-5 6M17 6l5 6-5 6"/>',A:'<path d="M3 12h16M14 6l6 6-6 6M3 7v10"/>',P:'<path d="M8 3h8v14l-2 4H8zM8 8h8M8 12h8"/>',CO:'<path d="M2 12c3-9 5-9 7 0s4 9 7 0 3-5 6-3"/>'};
  function icm(r){r=String(r).toUpperCase();var k=r.indexOf('CAD')===0?'CA':r.indexOf('CON')===0?'CO':r.charAt(0);return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICM[k]||ICM.D)+'</svg>'}
  function resumo(a){var r=a.resumo||{};
    $('#a-resumo').innerHTML=(r.medidores||[]).map(function(m){return '<div class="med'+(m.valor==null?' sem':'')+'" title="'+esc(m.rotulo)+'">'+icm(m.rotulo)+'<span>'+esc(m.rotulo)+'</span><i style="--v:'+(m.valor==null?0:clamp(m.valor,0,1))+'"></i><b>'+esc(m.texto==null?'—':m.texto)+'</b></div>'}).join('')+
      ((r.etiquetas||[]).length?'<p class="tags">'+r.etiquetas.map(function(t){return '<span>'+esc(t)+'</span>'}).join('')+'</p>':'')}

  /* ---- rodada 8 · marcas presas na arma: o centro de cada região trocada sai da própria máscara do quadro (R corpo, G empunhadura,
     B detalhes) e o do acessório, do alfa da folha dele. Calculado uma vez por quadro e guardado: o ponto segue o giro sem chute ---- */
  var mEl=$('#a-marcas'),mCv=document.createElement('canvas'),mCx=mCv.getContext('2d',{willReadFrequently:true}),CEN={},mAntes='';
  mCv.width=160;mCv.height=100;
  function centroDe(img,g,q,canal){
    var k=img.src+'|'+q+'|'+canal;if(k in CEN)return CEN[k];
    mCx.clearRect(0,0,160,100);mCx.drawImage(img,(q%g.colunas)*g.largura,Math.floor(q/g.colunas)*g.altura,g.largura,g.altura,0,0,160,100);
    var d=mCx.getImageData(0,0,160,100).data,sx=0,sy=0,n=0;
    for(var p=0,i=0;p<d.length;p+=4,i++){if(d[p+3]<40)continue;var ok=canal<0||(canal===0?d[p]>d[p+1]&&d[p]>d[p+2]:canal===1?d[p+1]>d[p]&&d[p+1]>d[p+2]:d[p+2]>d[p]&&d[p+2]>d[p+1]);if(ok){sx+=i%160;sy+=(i/160)|0;n++}}
    return CEN[k]=n>6?[sx/n/160,sy/n/100]:null}
  function marcas(a,q){
    var e=est[a.id],g=a.giro,c=a.customizar||{},L=[];
    if(e&&g){
      var M=c.mascara?folha(c.mascara.arquivo):null;
      var regiao=function(ch,t,nome){var p=M?centroDe(M,g,q,ch):null;if(p)L.push({p:p,t:t,n:nome})};
      if(e.acab)regiao(0,'Acabamento',e.acab.nome);
      ['R','G','B'].forEach(function(r,ch){if(!e.cor[r])return;var x=ACAB.filter(function(o){return o.cor_base===e.cor[r]})[0];regiao(ch,'Cor · '+RN[r],x?x.nome:e.cor[r])});
      if(e.graf)regiao(0,'Grafismo',e.graf.nome);
      (c.acessorios||[]).forEach(function(ac){if(!e.ac[ac.id])return;var im=folha(ac.arquivo),p=im?centroDe(im,g,q,-1):null;if(p)L.push({p:p,t:'Acessório',n:ac.nome.split(/[:(]/)[0].trim()})});
    }
    /* marcas no mesmo ponto (acabamento e grafismo no corpo) abrem em leque: uma sobe, a outra desce, e as etiquetas se afastam */
    var assin=L.map(function(o){return o.t+o.n}).join('|');
    if(assin===mAntes&&mEl.children.length===L.length){L.forEach(function(o,k){var s=mEl.children[k].style;s.setProperty('--x',o.p[0].toFixed(4));s.setProperty('--y',o.p[1].toFixed(4))});return}
    mEl.innerHTML=L.map(function(o,k){var dn=o.p[1]>.55?!(k%2):!!(k%2),ox=((k%3)-1)*46;
      return '<span class="am'+(dn?' dn':'')+(assin!==mAntes?' nova':'')+'" style="--x:'+o.p[0].toFixed(4)+';--y:'+o.p[1].toFixed(4)+';--h:'+(38+(k>>1)*26)+'px;--ox:'+ox+'px"><i></i><span><b>'+esc(o.t)+'</b>'+esc(o.n)+'</span></span>'}).join('');
    mAntes=assin;
    var n=L.length;$('#a-alca-n').textContent=n?String(n):'';
  }
  /* a gaveta recuável: aberta, todas as interações na mesma janela; recolhida, só o modelo e a alça. O estado fica lembrado no aparelho */
  var cena=palco.parentNode,alca=$('#a-alca'),rolaG=$('#a-gaveta-rola'),CH_G='bestial.armas.gaveta',larga=window.matchMedia('(min-width:900px)');
  function gaveta(ab,guarda){cena.classList.toggle('aberta',ab);alca.setAttribute('aria-expanded',ab?'true':'false');
    alca.setAttribute('aria-label',ab?'Recolher a gaveta e deixar só a arma':'Abrir a gaveta: customizar, raridade e comparação');
    if('inert' in rolaG)rolaG.inert=!ab;if(guarda)try{localStorage.setItem(CH_G,ab?'1':'0')}catch(x){}}
  var salvo=null;try{salvo=localStorage.getItem(CH_G)}catch(x){}
  gaveta(salvo==null?larga.matches:salvo==='1',false);
  alca.addEventListener('click',function(){gaveta(!cena.classList.contains('aberta'),true)});
  cena.addEventListener('keydown',function(e){if(e.key==='Escape'&&cena.classList.contains('aberta')&&rolaG.contains(document.activeElement)){e.preventDefault();gaveta(false,true);alca.focus()}});
  mostrar(0);
}

/* ---------- 7 · loja: o catálogo de moda (capa de cada casa, depois as páginas geradas de moda.json) e o Beco animado ---------- */
function abrirLoja(MO,S,D){
  var marcas=(MO||{}).marcas||[],CT=(MO||{}).catalogo||{},BE=(MO||{}).beco||{},livro=$('#cat-livro'),looks=S.moda_looks||{},R4=((D.loja||{}).rodada4)||{};
  if(!marcas.length){$('#loja').hidden=true;return}
  if((R4.catalogo||{}).regra)$('#lj-regra').textContent=String(R4.catalogo.regra).replace(/^Só se compra em jogo:\s*/i,'').replace(/^./,function(c){return c.toUpperCase()});
  var POR=Math.max(1,+CT.pecas_por_pagina||6),GIRO=[-3,2,-1,4,-2,3],folhas=[],inicio={};
  function moedas(p){return p.preco?Number(p.preco).toLocaleString('pt-BR')+' moedas':'sem preço ainda'}
  function peca(p){var foto=/\.jpe?g$/i.test(p.imagem||'');
    return '<figure class="pc2">'+(p.imagem_nota?'<em>ilustração</em>':'')+'<img'+(foto?' class="foto"':'')+' src="'+esc(p.imagem_webp||p.imagem)+'" alt="'+esc(p.nome)+'" loading="lazy"><figcaption><b>'+esc(p.nome)+'</b><span>'+esc(p.categoria||p.tipo||'')+(p.raridade?' · '+esc(p.raridade):'')+'</span><i>'+moedas(p)+'</i></figcaption></figure>'}
  marcas.forEach(function(m,im){
    var capa=(CT.capas||[]).filter(function(c){return c.marca===m.id})[0]||{nome:m.nome,logo:m.logo,frase:m.frase,cor:m.cor,imagem:(m.clima||[])[0],colecao_numero:(m.colecao||{}).numero,colecao_nome:(m.colecao||{}).nome,estacao:(m.colecao||{}).estacao};
    var pgs=(CT.paginas||[]).filter(function(p){return p.marca===m.id}),cor=esc(capa.cor||m.cor||'#a90d19');
    inicio[m.id]=folhas.length;
    folhas.push({marca:m,rot:'capa',html:'<article class="fo fo-capa" style="--m:'+cor+'" aria-label="Capa: '+esc(m.nome)+'">'+(capa.imagem?'<img class="cp-img" src="'+esc(capa.imagem)+'" alt="" loading="lazy">':'')+
      '<div class="cp-meio"><p class="cp-num">Casa '+dois(im+1)+' de '+dois(marcas.length)+' · Coleção '+esc(capa.colecao_numero||'01')+'</p>'+
      (capa.logo?'<img class="cpa-logo" src="'+esc(capa.logo)+'" alt="'+esc(m.nome)+'">':'<h3 class="tit m">'+esc(m.nome)+'</h3>')+
      (capa.colecao_nome?'<p class="cp-col">'+esc(capa.colecao_nome)+'</p>':'')+(capa.estacao?'<p class="cp-est">'+esc(capa.estacao)+'</p>':'')+
      '<p class="cp-frase">'+esc(capa.frase||m.frase||'')+'</p><button class="botao cp-abrir" type="button" data-ir="1">Abrir o catálogo <span class="cp-seta" aria-hidden="true">&#8594;</span></button></div></article>'});
    if(m.id==='beco'&&((BE.sprays||[]).length||(BE.gestos||[]).length)){beco(m,cor);return}
    /* as peças vêm sempre da lista da casa (mais as que só existem no catálogo e os looks novos); a página nasce de seis em seis */
    var pecas=(m.pecas||[]).filter(function(p){return p.imagem}),ids={};pecas.forEach(function(p){ids[p.id]=1});
    pgs.forEach(function(pg){(pg.pecas_fora_da_lista||[]).forEach(function(p){if(p.imagem&&!ids[p.id]){ids[p.id]=1;pecas.push(p)}})});
    (looks[m.id]||[]).forEach(function(u,k){pecas.push({nome:'Look '+(k+1),categoria:'Look da casa',imagem:u})});
    var np=Math.max(1,Math.ceil(pecas.length/POR));
    for(var k=0;k<np;k++){
      var lote=pecas.slice(k*POR,k*POR+POR),refs=(pgs[k%Math.max(1,pgs.length)]||{}).referencias||(m.tendencias||[]).map(function(t){return {tipo:'tendencia',texto:t}}).concat((m.clima||[]).slice(0,1).map(function(u){return {tipo:'imagem',arquivo:u}}));
      folhas.push({marca:m,rot:'página '+(k+1)+' de '+np,html:'<article class="fo fo-pag" style="--m:'+cor+'" aria-label="'+esc(m.nome)+', página '+(k+1)+' de '+np+'">'+
        '<div class="pg-lado"><p class="mono fol">'+esc(m.nome)+' · '+dois(k+1)+' / '+dois(np)+'</p>'+(m.logo?'<img class="lg" src="'+esc(m.logo)+'" alt="">':'')+
        '<ul class="pg-refs" aria-label="Referências da página">'+refs.map(function(r,q){return r.tipo==='imagem'?'<li class="im" style="--r:'+(q%2?-3:3)+'deg"><img src="'+esc(r.arquivo)+'" alt="" loading="lazy"></li>':'<li class="rc" style="--r:'+GIRO[q%6]+'deg">'+esc(r.texto)+'</li>'}).join('')+'</ul>'+
        '<p class="pg-etq">compra só em jogo · moedas do jogo</p></div>'+
        (lote.length?'<div class="pg-pecas'+(lote.length<=3?' poucas':'')+'" tabindex="0" aria-label="Peças da página; role para os lados">'+lote.map(peca).join('')+'</div>':'<div class="atelie"><p>Vitrine fechada. Nenhuma peça desta casa ficou pronta.</p><p class="mono">Em costura</p></div>')+'</article>'});
    }
  });
  /* o Beco: spray que se desenha, e um modelo que faz o gesto ou a dança escolhida */
  function beco(m,cor){
    var pm={};(m.pecas||[]).forEach(function(p){pm[p.imagem]=p});
    if((BE.sprays||[]).length)folhas.push({marca:m,rot:'spray',html:'<article class="fo fo-beco" style="--m:'+cor+'" aria-label="Beco: sprays"><div class="bc-cab"><h3>Spray <em>na parede</em></h3><p>Passe o mouse ou toque: a tag é riscada de novo. Compra só em jogo.</p></div>'+
      '<div class="sprays">'+BE.sprays.map(function(s){var p=pm[s.imagem]||{};return '<button type="button" class="spray" data-img="'+esc(s.imagem)+'" aria-label="'+esc(s.nome)+': desenhar de novo"><canvas width="500" height="330"></canvas><span>'+esc(s.nome)+'<i>'+(p.preco?Number(p.preco).toLocaleString('pt-BR')+' moedas':esc(p.raridade||'grafite'))+'</i></span></button>'}).join('')+'</div></article>'});
    [['gestos','Gestos','de rua','O modelo faz o gesto que você escolher na galeria.'],['dancas','Dança','no asfalto','Escolha a dança: o modelo dança em laço.']].forEach(function(b){
      var L=BE[b[0]]||[];if(!L.length)return;
      folhas.push({marca:m,rot:b[1].toLowerCase(),html:'<article class="fo fo-beco" style="--m:'+cor+'" aria-label="Beco: '+esc(b[1])+'"><div class="bc-cab"><h3>'+esc(b[1])+' <em>'+esc(b[2])+'</em></h3><p>'+esc(b[3])+' Compra só em jogo.</p></div>'+
        '<div class="pose" data-pose="'+b[0]+'"><figure class="pose-m"><video muted loop playsinline preload="none" poster="'+esc(L[0].poster)+'" aria-label="Modelo executando o movimento escolhido"></video><figcaption><b></b><span></span><small></small></figcaption></figure>'+
        '<div class="pose-g" role="group" aria-label="Galeria de poses">'+L.map(function(g,k){return '<button type="button" aria-pressed="'+(k===0)+'" data-k="'+k+'"><img src="'+esc(g.poster)+'" alt="" loading="lazy"><span>'+esc(g.nome)+'<i>'+(g.preco?Number(g.preco).toLocaleString('pt-BR')+' moedas':esc(g.raridade||''))+'</i></span></button>'}).join('')+'</div></div></article>'});
    });
  }
  livro.innerHTML=folhas.map(function(f){return f.html}).join('');
  var els=$$('.fo',livro),at=0,tLimpa=0;
  $('#cat-marcas').innerHTML=marcas.map(function(m){return '<button type="button" role="tab" aria-selected="false" data-m="'+esc(m.id)+'" style="--m:'+esc(m.cor||'#a90d19')+'" aria-label="'+esc(m.nome)+'">'+(m.logo?'<img src="'+esc(m.logo)+'" alt="">':esc(m.nome))+'</button>'}).join('');
  function estado(){var f=folhas[at];$('#cat-conta').textContent=f.marca.nome+' · '+f.rot+' · '+dois(at+1)+' / '+dois(folhas.length);$('#cat-ant').disabled=at===0;$('#cat-prox').disabled=at===folhas.length-1;
    $$('#cat-marcas button').forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-m')===f.marca.id?'true':'false')});
    $$('video',livro).forEach(function(v){if(!els[at].contains(v))v.pause()});
    if(posBts)posBts.forEach(function(b,k){if(k===at)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})}
  function ir(n){n=clamp(n,0,folhas.length-1);if(aberto){irTrilho(n,!CALMO);return}if(n===at)return;var de=els[at],para=els[n],volta=n<at;
    clearTimeout(tLimpa);els.forEach(function(e){e.classList.remove('sai','volta','entra')});
    de.classList.remove('at');if(!CALMO){de.classList.add('sai');if(volta)de.classList.add('volta');para.classList.add('entra')}
    para.classList.add('at');at=n;estado();
    tLimpa=setTimeout(function(){els.forEach(function(e){e.classList.remove('sai','volta','entra')})},650);
    var r=livro.getBoundingClientRect();if(r.top<56||r.top>window.innerHeight*.6)window.scrollTo({top:r.top+window.scrollY-80,behavior:CALMO?'auto':'smooth'})}
  els[0].classList.add('at');
  /* rodada 8 (pedido do dono): "slider lateral dentro de abrir catálogo". Fechado, o catálogo é a capa que vira como livro;
     "Abrir o catálogo" põe todas as folhas num trilho lateral com encaixe (arrasto, roda lateral do trackpad ou Shift + roda,
     setas do teclado, anterior/próximo, o indicador clicável e o deslizar do dedo). O botão pulsa até a primeira abertura */
  var aberto=false,posEl=$('#cat-pos'),tRol=0,rolando=false,CHAVE_AB='bestial.catalogo.aberto',jaAbriu=false;
  try{jaAbriu=localStorage.getItem(CHAVE_AB)==='1'}catch(x){}
  if(!jaAbriu)$$('.cp-abrir',livro).forEach(function(b){b.classList.add('chama')});
  posEl.innerHTML=folhas.map(function(f,k){return '<button type="button" class="'+(f.rot==='capa'?'capa':'')+'" data-k="'+k+'" style="--m:'+esc(f.marca.cor||'#121212')+'" aria-label="'+esc(f.marca.nome+' · '+f.rot)+'"></button>'}).join('');
  var posBts=$$('button',posEl);
  posEl.addEventListener('click',function(e){var b=e.target.closest('button');if(b)ir(+b.getAttribute('data-k'))});
  function marcarAt(n){if(n===at&&els[n].classList.contains('at'))return;els.forEach(function(e,k){e.classList.toggle('at',k===n)});at=n;estado()}
  function centro(n){var e=els[n];return e.offsetLeft-(livro.clientWidth-e.offsetWidth)/2}
  function irTrilho(n,suave){marcarAt(n);rolando=true;clearTimeout(tRol);livro.scrollTo({left:centro(n),behavior:suave?'smooth':'auto'});tRol=setTimeout(function(){rolando=false},suave?700:60)}
  function maisPerto(){var c=livro.scrollLeft+livro.clientWidth/2,mel=0,d=1e9;els.forEach(function(e,k){var q=Math.abs(e.offsetLeft+e.offsetWidth/2-c);if(q<d){d=q;mel=k}});return mel}
  function abrirTrilho(n){
    aberto=true;try{localStorage.setItem(CHAVE_AB,'1')}catch(x){}
    $$('.cp-abrir',livro).forEach(function(b){b.classList.remove('chama')});
    clearTimeout(tLimpa);els.forEach(function(e,k){e.classList.remove('sai','volta','entra');e.style.setProperty('--i',Math.max(0,Math.min(6,k-n+1)))});
    livro.classList.add('deslizante');livro.setAttribute('aria-roledescription','trilho do catálogo');livro.setAttribute('aria-label','Catálogo aberto em trilho lateral. Setas esquerda e direita passam a folha; arraste para os lados.');
    if(!CALMO){livro.classList.add('abrindo');setTimeout(function(){livro.classList.remove('abrindo')},1400)}
    irTrilho(at,false);requestAnimationFrame(function(){irTrilho(n,!CALMO)});
    var r=livro.getBoundingClientRect();if(r.top<56||r.top>window.innerHeight*.6)window.scrollTo({top:r.top+window.scrollY-80,behavior:CALMO?'auto':'smooth'});
  }
  var rafC=0;livro.addEventListener('scroll',function(){if(!aberto||rolando)return;cancelAnimationFrame(rafC);rafC=requestAnimationFrame(function(){marcarAt(maisPerto())})},{passive:true});
  window.addEventListener('resize',function(){if(aberto)irTrilho(at,false)});
  /* arrasto com o mouse: o trilho segue a mão; ao soltar encaixa na folha (um puxão curto já passa para a vizinha) */
  var dx0=null,sl0=0,andouC=0;
  livro.addEventListener('pointerdown',function(e){if(!aberto||e.pointerType!=='mouse'||e.button!==0||e.target.closest('button,a,input,select,video,.pose-m'))return;dx0=e.clientX;sl0=livro.scrollLeft;andouC=0});
  window.addEventListener('pointermove',function(e){if(dx0==null)return;var d=e.clientX-dx0;andouC=Math.max(andouC,Math.abs(d));if(andouC>4){livro.classList.add('arrasta');livro.scrollLeft=sl0-d}});
  window.addEventListener('pointerup',function(e){if(dx0==null)return;var d=e.clientX-dx0;dx0=null;if(!livro.classList.contains('arrasta'))return;
    livro.classList.remove('arrasta');var n=maisPerto();if(n===at&&Math.abs(d)>50)n=at+(d<0?1:-1);irTrilho(clamp(n,0,folhas.length-1),!CALMO)});
  livro.addEventListener('click',function(e){if(andouC>6){e.preventDefault();e.stopPropagation();andouC=0}},true);
  estado();
  $('#cat-ant').addEventListener('click',function(){ir(at-1)});$('#cat-prox').addEventListener('click',function(){ir(at+1)});
  $('#cat-marcas').addEventListener('click',function(e){var b=e.target.closest('button');if(b)ir(inicio[b.getAttribute('data-m')])});
  livro.addEventListener('click',function(e){var b=e.target.closest('[data-ir]');if(!b)return;if(!aberto)abrirTrilho(Math.min(folhas.length-1,at+1));else ir(at+1)});
  livro.addEventListener('keydown',function(e){if(emCampo(e)||(!aberto&&e.target.closest('.pg-pecas')))return;
    if(e.key==='ArrowRight'){e.preventDefault();ir(at+1)}else if(e.key==='ArrowLeft'){e.preventDefault();ir(at-1)}
    else if(aberto&&e.key==='Home'){e.preventDefault();ir(0)}else if(aberto&&e.key==='End'){e.preventDefault();ir(folhas.length-1)}});
  var tx0=null;livro.addEventListener('touchstart',function(e){tx0=aberto||e.target.closest('.pg-pecas')?null:e.touches[0].clientX},{passive:true});
  livro.addEventListener('touchend',function(e){if(tx0==null)return;var dx=e.changedTouches[0].clientX-tx0;tx0=null;if(Math.abs(dx)>70)ir(at+(dx<0?1:-1))},{passive:true});

  /* spray: a tag é riscada de novo. O traço (um zigue-zague de lata) revela a imagem, com respingo e névoa na ponta */
  $$('.spray',livro).forEach(function(bt){
    var c=$('canvas',bt),x=c.getContext('2d'),im=new Image(),W=c.width,H=c.height,raf=0,m=document.createElement('canvas'),mx=m.getContext('2d'),pts=[],gotas=[];
    m.width=W;m.height=H;
    for(var k=0;k<=120;k++){var t=k/120,fx=t*5,linha=Math.floor(fx),u=fx-linha;pts.push([(linha%2?1-u:u)*W*.96+W*.02,(linha+.5+Math.sin(t*40)*.18)/5*H])}
    function caber(){var s=Math.min(W*.86/im.naturalWidth,H*.8/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;return [(W-w)/2,(H-h)/2,w,h]}
    function inteira(){x.clearRect(0,0,W,H);if(im.naturalWidth){var b=caber();x.drawImage(im,b[0],b[1],b[2],b[3])}}
    function riscar(){
      if(CALMO||!im.naturalWidth){inteira();return}
      cancelAnimationFrame(raf);var t0=performance.now(),DUR=1500;gotas=[];mx.clearRect(0,0,W,H);var feito=0;
      (function passo(t){
        var p=clamp((t-t0)/DUR,0,1),ate=Math.round(p*(pts.length-1)),b=caber();
        mx.lineCap='round';mx.lineJoin='round';mx.strokeStyle='#000';
        for(var k=Math.max(1,feito);k<=ate;k++){mx.lineWidth=H/5*1.15;mx.beginPath();mx.moveTo(pts[k-1][0],pts[k-1][1]);mx.lineTo(pts[k][0],pts[k][1]);mx.stroke();
          if(k%3===0)for(var g=0;g<3;g++)gotas.push([pts[k][0]+(Math.random()-.5)*70,pts[k][1]+(Math.random()-.5)*70,1+Math.random()*2.6,t])}
        feito=ate;
        x.clearRect(0,0,W,H);x.globalCompositeOperation='source-over';x.drawImage(m,0,0);x.globalCompositeOperation='source-in';x.drawImage(im,b[0],b[1],b[2],b[3]);x.globalCompositeOperation='source-over';
        gotas.forEach(function(g){var a=1-clamp((t-g[3])/520,0,1);if(a<=0)return;x.globalAlpha=a*.7;x.fillStyle='#ff5a5a';x.beginPath();x.arc(g[0],g[1]+(1-a)*8,g[2],0,7);x.fill()});
        if(p<1){var q=pts[ate],gr=x.createRadialGradient(q[0],q[1],0,q[0],q[1],46);gr.addColorStop(0,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');x.globalAlpha=1;x.fillStyle=gr;x.fillRect(q[0]-46,q[1]-46,92,92)}
        x.globalAlpha=1;
        if(p<1||gotas.some(function(g){return t-g[3]<520}))raf=requestAnimationFrame(passo);else inteira();
      })(t0);
    }
    im.onload=inteira;im.src=bt.getAttribute('data-img');
    ['pointerenter','focus','click'].forEach(function(n){bt.addEventListener(n,riscar)});
  });
  /* gestos e dança: um modelo grande e a galeria de poses; passar o mouse (ou tocar) troca e toca */
  $$('.pose',livro).forEach(function(bl){
    var L=BE[bl.getAttribute('data-pose')]||[],v=$('video',bl),cap=$('figcaption',bl),bts=$$('.pose-g button',bl),k0=-1;
    function tocar(){var p=v.play();if(p&&p.catch)p.catch(function(){})}
    function escolher(k,toca){var g=L[k];if(!g)return;
      if(k!==k0){k0=k;v.poster=g.poster;v.src=g.video;$('b',cap).textContent=g.nome;$('span',cap).textContent=(g.raridade||'')+(g.preco?' · '+Number(g.preco).toLocaleString('pt-BR')+' moedas':'');
        $('small',cap).textContent=g.movimento==='previa'?'prévia: movimento aproximado, não é a animação final do jogo':'movimento do jogo, em prévia';
        bts.forEach(function(b,q){b.setAttribute('aria-pressed',q===k?'true':'false')})}
      if(toca)tocar()}
    bts.forEach(function(b,k){['pointerenter','focus','click'].forEach(function(n){b.addEventListener(n,function(){escolher(k,!CALMO||n==='click')})})});
    v.parentNode.addEventListener('pointerenter',function(){if(!CALMO)tocar()});
    v.parentNode.addEventListener('click',function(){if(v.paused)tocar();else v.pause()});
    escolher(0,false);
    naTela(bl,function(vis){if(!vis)v.pause()});
  });
  /* tema claro: o topo fixo e o menu lateral ficam claros só enquanto o branco da loja está atrás deles (a faixa em degradê conta pela metade) */
  var raiz=document.documentElement,secL=$('#loja'),pend=false;
  function temaClaro(){pend=false;var r=secL.getBoundingClientRect(),fx=(parseFloat(getComputedStyle(secL).paddingTop)||0)*.55,t=parseFloat(getComputedStyle(raiz).getPropertyValue('--topo'))||58,meio=window.innerHeight/2;
    var cena=!secL.closest('.dz-fora');raiz.classList.toggle('claro-topo',cena&&r.top+fx<=t&&r.bottom-fx>t);raiz.classList.toggle('claro-trilho',cena&&r.top+fx<=meio&&r.bottom-fx>meio)}
  window.addEventListener('scroll',function(){if(!pend){pend=true;requestAnimationFrame(temaClaro)}},{passive:true});window.addEventListener('resize',temaClaro);temaClaro();
  abrirAtendente(D,S);
}

/* ---------- a atendente da loja: abre o pop-up "isto existe de verdade?" e depois vira uma conversa curta ---------- */
function abrirAtendente(D,S){
  var R4=((D.loja||{}).rodada4)||{},PU=R4.popup_comprar_de_verdade||{},AT=R4.atendente||{},m=$('#m-atd'),bt=$('#atd-bt'),foto=$('#atd-foto'),falaEl=$('#atd-fala'),loja=$('#loja');
  if(!PU.titulo||!AT.nome){bt.hidden=true;return}
  var EX=S.atendente||{},temFoto=!!(EX.neutra&&EX.falando),ORD=['neutra','falando','sorriso_presas','piscadela'],expr='neutra',emFala=null,tks=[],sess=0,viu=false,naLoja=false,conversou=false;
  /* retrato desenhado: entra quando as fotos ainda não chegaram (site.json -> atendente). A boca troca pelas mesmas quatro expressões */
  function desenho(){return '<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="at-f" cx="50%" cy="36%" r="60%"><stop offset="0" stop-color="#5a1420"/><stop offset="1" stop-color="#12080b"/></radialGradient><linearGradient id="at-p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4ece6"/><stop offset="1" stop-color="#cdbdb6"/></linearGradient></defs>'+
    '<rect width="400" height="500" fill="url(#at-f)"/><path d="M0 0h70c-12 150 8 330-14 500H0zM400 0h-70c12 150-8 330 14 500h56z" fill="#3a0a12" opacity=".8"/><circle cx="62" cy="330" r="46" fill="#e9a352" opacity=".12"/><circle cx="62" cy="330" r="7" fill="#ffd9a0"/><circle cx="346" cy="110" r="40" fill="#e9a352" opacity=".12"/><circle cx="346" cy="110" r="6" fill="#ffd9a0"/>'+
    '<path d="M108 500c4-70 34-104 92-104s88 34 92 104z" fill="#08070a"/><path d="M168 372h64l8 60-40 30-40-30z" fill="url(#at-p)"/><path d="M150 398c18-18 82-18 100 0l-6 34c-26-16-62-16-88 0z" fill="#0b0a0d"/>'+
    '<path d="M200 96c-66 0-98 46-96 112 2 52 14 96 40 112-6-40-2-70 8-96 22-30 74-30 96 0 10 26 14 56 8 96 26-16 38-60 40-112 2-66-30-112-96-112z" fill="#09080b"/>'+
    '<path d="M200 128c-46 0-70 36-68 90 2 60 30 120 68 120s66-60 68-120c2-54-22-90-68-90z" fill="url(#at-p)"/>'+
    '<path d="M132 214c-8-52 12-92 68-98 40 2 76 30 70 96-10-36-28-56-58-62-34 6-62 26-80 64z" fill="#09080b"/>'+
    '<path d="M150 206q20-12 38-2M212 204q18-10 38 2" fill="none" stroke="#161015" stroke-width="5" stroke-linecap="round"/>'+
    '<g class="olho e"><path d="M152 228q18-14 36 0q-18 10-36 0z" fill="#fff"/><circle cx="170" cy="227" r="7" fill="#5a2a12"/><circle cx="170" cy="227" r="3" fill="#000"/><path d="M148 227q22-20 44 0" fill="none" stroke="#0a0709" stroke-width="4" stroke-linecap="round"/></g>'+
    '<g class="olho d"><path d="M212 228q18-14 36 0q-18 10-36 0z" fill="#fff"/><circle cx="230" cy="227" r="7" fill="#5a2a12"/><circle cx="230" cy="227" r="3" fill="#000"/><path d="M208 227q22-20 44 0" fill="none" stroke="#0a0709" stroke-width="4" stroke-linecap="round"/></g>'+
    '<path class="pisca" d="M208 230q22 10 44 0" fill="none" stroke="#0a0709" stroke-width="4.5" stroke-linecap="round"/>'+
    '<path d="M200 236q-6 26-10 36q10 6 20 0" fill="none" stroke="#b9a59c" stroke-width="2.5" stroke-linecap="round"/>'+
    '<g class="boca neutra"><path d="M176 296q12-10 24-4q12-6 24 4q-24 16-48 0z" fill="#7d0a16"/><path d="M176 296q24 6 48 0" stroke="#3d0408" stroke-width="1.5" fill="none"/></g>'+
    '<g class="boca falando"><path d="M176 292q12-10 24-4q12-6 24 4q-6 30-24 30t-24-30z" fill="#7d0a16"/><path d="M182 294q18-4 36 0q-4 20-18 20t-18-20z" fill="#1a0306"/><path d="M186 294h28l-2 6h-24z" fill="#fff"/><path d="M186 294l5 13 4-13zM214 294l-5 13-4-13z" fill="#fff"/></g>'+
    '<g class="boca sorriso_presas piscadela"><path d="M170 290q30 8 60 0q-8 26-30 26t-30-26z" fill="#7d0a16"/><path d="M176 293q24 6 48 0q-6 12-24 12t-24-12z" fill="#fff"/><path d="M184 296l5 14 4-13zM216 296l-5 14-4-13z" fill="#fff" stroke="#d8cfc8" stroke-width=".6"/></g>'+
    '<circle cx="134" cy="262" r="4" fill="#a90d19"/><path d="M134 266v18" stroke="#a90d19" stroke-width="2"/><circle cx="266" cy="262" r="4" fill="#a90d19"/><path d="M266 266v18" stroke="#a90d19" stroke-width="2"/>'+
    '<path d="M150 398q50 30 100 0M156 412q44 30 88 0" fill="none" stroke="#1c1a20" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/></svg>'}
  function retrato(el,mini){
    if(temFoto&&!mini)el.insertAdjacentHTML('afterbegin','<div class="atd-cab"><div class="atd-pose">'+ORD.filter(function(e){return EX[e]}).map(function(e){return '<img data-e="'+e+'" src="'+esc(EX[e])+'" alt=""'+(e==='neutra'?' class="on"':'')+' decoding="async">'}).join('')+
      '<img class="atd-boca" src="'+esc(EX.falando)+'" alt="" decoding="async"><i class="atd-palp"></i><i class="atd-palp"></i></div></div>');
    else if(temFoto)el.insertAdjacentHTML('afterbegin','<img data-e="neutra" src="'+esc(EX.neutra)+'" alt="" class="on">');
    else el.insertAdjacentHTML('afterbegin',desenho());
  }
  retrato(foto,false);retrato($('#atd-mini'),true);
  foto.setAttribute('role','img');foto.setAttribute('aria-label',AT.nome+', atendente da galeria, uma vampira do clã '+(AT.cla||'ESTETAS'));
  if(!temFoto){var st=document.createElement('style');st.textContent='#atd-foto .boca,#atd-foto .pisca{display:none}#atd-foto[data-e="neutra"] .boca.neutra,#atd-foto[data-e="falando"] .boca.falando,#atd-foto[data-e="sorriso_presas"] .boca.sorriso_presas,#atd-foto[data-e="piscadela"] .boca.piscadela,#atd-foto[data-e="piscadela"] .pisca{display:block}#atd-foto[data-e="piscadela"] .olho.d{display:none}#atd-mini .boca:not(.neutra),#atd-mini .pisca{display:none}';document.head.appendChild(st)}
  /* A expressão é UMA máquina de estados dirigida pela intenção da conversa (o mesmo fundamento do NPC do lobby).
     Cada estado diz qual foto fica por baixo (f) e a pose do rosto. FOTO: neutra, sorriso (sorriso_presas), piscadela, e a boca aberta (falando).
     COMPOSIÇÃO por CSS sobre a foto mais próxima: atenta (ouvindo), pensando, surpresa, desaprovação. Nenhuma imagem nova. */
  var EST={neutra:{f:'neutra'},sorriso:{f:'sorriso_presas',s:1.07},piscadela:{f:'piscadela',r:1.2,s:1.07},
    atenta:{f:'neutra',r:-1.6,y:3,s:1.09,fl:'brightness(1.06)'},
    pensando:{f:'neutra',r:2.2,x:-6,y:-3,s:1.06,fl:'brightness(.9) saturate(.88)'},
    surpresa:{f:'falando',y:-5,s:1.1,fl:'brightness(1.08) contrast(1.04)'},
    desaprovacao:{f:'neutra',r:-2.6,x:5,s:1.05,fl:'saturate(.72) contrast(1.1) brightness(.9)'}};
  var DE_DADO={sorriso_presas:'sorriso',falando:'neutra'},AO_DESENHO={neutra:'neutra',sorriso:'sorriso_presas',piscadela:'piscadela',atenta:'neutra',pensando:'neutra',surpresa:'falando',desaprovacao:'neutra'};
  var cab=$('.atd-cab',foto),pose=$('.atd-pose',foto),imgs=$$('.atd-pose img[data-e]',foto),bocaEl=$('.atd-boca',foto),palp=$$('.atd-palp',foto),ultFoto='neutra',tFoto=0;
  function trocaFoto(f){if(f===ultFoto)return;ultFoto=f;clearTimeout(tFoto);
    imgs.forEach(function(im){var k=im.getAttribute('data-e')===f;im.classList.toggle('vem',k);if(k)im.classList.add('on')});
    tFoto=setTimeout(function(){imgs.forEach(function(im){if(im.getAttribute('data-e')!==f){im.style.transition='none';im.classList.remove('on');void im.offsetWidth;im.style.transition=''}im.classList.remove('vem')})},CALMO?0:380)}
  function cara(e){e=EST[e]?e:(DE_DADO[e]||(EST[e]?e:'neutra'));if(e===expr)return;expr=e;foto.setAttribute('data-estado',e);
    if(!temFoto){foto.setAttribute('data-e',AO_DESENHO[e]);return}
    var q=EST[e],ps=pose.style;ps.setProperty('--er',(q.r||0)+'deg');ps.setProperty('--ex',(q.x||0)+'px');ps.setProperty('--ey',(q.y||0)+'px');ps.setProperty('--es',q.s||1.06);ps.setProperty('--ef',q.fl||'none');
    trocaFoto(EX[q.f]?q.f:'neutra');if(ultFoto==='falando')boca(false)}
  function boca(ab){if(bocaEl)bocaEl.classList.toggle('aberta',!!ab&&ultFoto!=='falando');else if(!temFoto)foto.setAttribute('data-e',ab?'falando':AO_DESENHO[expr]||'neutra')}
  foto.setAttribute('data-e','neutra');foto.setAttribute('data-estado','neutra');
  /* microvida: respiração, cabeça que oscila devagar, olhar que segue o cursor (translação sutil) e piscar em intervalos irregulares.
     Só roda com o modal aberto e movimento permitido */
  var vivo=false,olX=0,olY=0,oX=0,oY=0,tPisca=0;
  function medirPalp(){if(palp.length<2)return;var w=foto.clientWidth,h=foto.clientHeight;if(!w||!h)return;var s=Math.max(w/928,h/1152),ox=(w-928*s)*.5,oy=(h-1152*s)*.22;
    /* olhos medidos na foto (928 x 1152): esquerdo x 422-492, direito x 545-610, pálpebra de y 362 a 394 */
    [[422,492],[545,610]].forEach(function(a,k){var st=palp[k].style;st.left=(ox+a[0]*s).toFixed(1)+'px';st.width=((a[1]-a[0])*s).toFixed(1)+'px';st.top=(oy+362*s).toFixed(1)+'px';st.height=(32*s).toFixed(1)+'px'})}
  /* a cor da pálpebra sai da pele entre os olhos, um pouco mais escura */
  function pele(){var im=imgs[0];if(!im)return;function f(){try{var c=document.createElement('canvas');c.width=c.height=6;var x=c.getContext('2d');x.drawImage(im,505,355,20,25,0,0,6,6);var d=x.getImageData(0,0,6,6).data,r=0,g=0,b=0,n=d.length/4;for(var i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}foto.style.setProperty('--pele','rgb('+Math.round(r/n*.86)+','+Math.round(g/n*.84)+','+Math.round(b/n*.84)+')')}catch(e){}}
    if(im.complete&&im.naturalWidth)f();else im.addEventListener('load',f,{once:true})}
  if(temFoto)pele();
  function piscar(){if(!/^(neutra|sorriso_presas|falando)$/.test(ultFoto))return;foto.classList.remove('pisca');void foto.offsetWidth;foto.classList.add('pisca')}
  function viver(){if(vivo||CALMO||!cab)return;vivo=true;medirPalp();var t0=performance.now();tPisca=t0+1600+Math.random()*2400;
    requestAnimationFrame(function q(t){if(!vivo)return;var s=(t-t0)/1000,cs=cab.style;oX+=(olX-oX)*.06;oY+=(olY-oY)*.06;
      cs.setProperty('--ls',(1+Math.sin(s*1.3)*.006).toFixed(4));
      cs.setProperty('--lr',(Math.sin(s*.43)*.5+Math.sin(s*.17+1)*.35).toFixed(3)+'deg');
      cs.setProperty('--lx',(oX*4+Math.sin(s*.31)*1.2).toFixed(2)+'px');cs.setProperty('--ly',(oY*3+Math.sin(s*1.3+.6)*1.1).toFixed(2)+'px');
      if(t>tPisca){piscar();tPisca=t+(Math.random()<.18?240:2200+Math.random()*4300)} /* às vezes duas piscadas seguidas */
      requestAnimationFrame(q)})}
  function dormir(){vivo=false}
  window.addEventListener('pointermove',function(e){if(!vivo)return;var r=foto.getBoundingClientRect();olX=clamp((e.clientX-(r.left+r.width/2))/(window.innerWidth*.5),-1,1);olY=clamp((e.clientY-(r.top+r.height*.35))/(window.innerHeight*.5),-1,1)},{passive:true});
  window.addEventListener('resize',function(){if(vivo)medirPalp()});
  function parar(){sess++;tks.forEach(clearTimeout);tks=[];boca(false);if(emFala){emFala[0].textContent=emFala[1];emFala=null}} /* fala cortada no meio fica inteira no balão */
  /* ela fala: o texto entra letra a letra e a boca abre nas vogais; no fim fica a expressão da fala (o sorriso mostra as presas) */
  /* ini: a expressão enquanto fala (vem da intenção); a boca abre nas vogais por cima dela, com fade curto, e fecha nas pausas */
  function falar(txt,fim,el,feito,ini){
    parar();var s=sess;el=el||falaEl;emFala=[el,txt];
    if(CALMO){el.textContent=txt;cara(fim||'sorriso');if(feito)feito();return}
    el.textContent='';var k=0,aberta=false,desde=0;if(ini)cara(ini);
    (function passo(){
      if(s!==sess)return;
      if(k>=txt.length){emFala=null;boca(false);cara(fim||'sorriso');tks.push(setTimeout(function(){if(s===sess)cara('neutra')},2600));if(feito)feito();return}
      var ch=txt.charAt(k++);el.textContent+=ch;el.scrollTop=el.scrollHeight;
      var vogal=/[aeiouáéíóúâêôãõà]/i.test(ch),pausa=/[.,:;!?]/.test(ch),agora=performance.now();
      if(pausa){aberta=false;boca(false)}else if(agora-desde>95&&vogal!==aberta){aberta=vogal;desde=agora;boca(vogal)}
      tks.push(setTimeout(passo,pausa?240:34));
    })();
  }
  $('#atd-nome').textContent=AT.apelido||AT.nome;$('#atd-papel').textContent=(AT.papel||'Atendente')+' · '+(AT.cla||'');
  $('#atd-tit').textContent=PU.titulo;$('#atd-txt').textContent=PU.texto||'';
  $('#atd-certo').innerHTML=(PU.certo||[]).map(function(t){return '<li>'+esc(t)+'</li>'}).join('');
  $('#atd-defin').innerHTML=(PU.em_definicao||[]).map(function(t){return '<li>'+esc(t)+' <span class="selo-prop">em definição</span></li>'}).join('');
  $('#atd-rod').textContent=PU.rodape||'';$('#atd-ok').textContent=PU.botao_fechar||'Entendi';$('#atd-bt-t').textContent=PU.botao_atendente||'Fale com a atendente';bt.setAttribute('aria-label',PU.botao_atendente||'Fale com a atendente');
  var msgs=$('#atd-msgs'),falas=AT.falas||[],iF=0;
  function bal(cl,t){var li=document.createElement('li');if(cl)li.className=cl;li.textContent=t;msgs.appendChild(li);msgs.scrollTop=msgs.scrollHeight;return li}
  function semAc(s){return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
  /* ---- o motor da conversa (local, sem serviço externo): normaliza acentos, reconhece a intenção por sinônimos, lembra do assunto anterior
     (intenção e casa citada), não repete a última resposta e diz com franqueza quando não sabe. Os fatos vêm de projeto.json (loja e passe). ---- */
  function norm(s){return semAc(s).replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim()}
  var MAR=((D.loja||{}).marcas||[]).map(function(c){return {nome:c.nome,frase:c.frase||'',re:new RegExp('\\b'+norm(c.nome)+'\\b'),pecas:(c.pecas||[]).filter(function(p){return p.preco})}});
  var PECAS=[];MAR.forEach(function(c){c.pecas.forEach(function(p){if(norm(p.nome).split(' ').some(function(w){return w.length>3}))PECAS.push({nome:p.nome,casa:c.nome,rar:p.raridade,preco:p.preco,re:new RegExp('\\b('+norm(p.nome).split(' ').filter(function(w){return w.length>3}).join('|')+')\\b')})})});
  var PA=D.passe||{},VN={};(((PA.rodada4||{}).vip_roteiro||{}).passos||[]).forEach(function(p){for(var k in (p.numeros||{}))VN[k]=p.numeros[k]});
  function moedas(n){return Number(n).toLocaleString('pt-BR')+' moedas'}
  var INT=[
    {id:'saudacao',re:/^(oi+|ola|opa|e ?ai|salve|hey|alo|hello)\b|\b(bo[am] (noite|dia|tarde)|tudo bem|como vai)\b/,ini:'sorriso',fim:'sorriso'},
    {id:'despedida',re:/\b(tchau|adeus|ate (mais|logo|breve|amanha)|falou|fui|vou indo|vou nessa|bye)\b/,ini:'sorriso',fim:'piscadela'},
    {id:'agradece',re:/\b(obrigad[oa]|valeu|agradec\w*|brigad[oa])\b/,ini:'sorriso',fim:'sorriso'},
    {id:'reclamacao',re:/\b(ruim|feio|feia|pessim\w*|horrivel|lixo|odeio|chato|chata|nao gostei|nao funciona|travou|bug|demora\w*|caro demais|muito caro|absurdo|golpe|enganacao)\b/,ini:'desaprovacao',fim:'neutra',peso:2},
    {id:'elogio',re:/\b(linda|lindo|bonita|gata|maravilhos\w*|elegante|charmos\w*|perfeit\w*|gostos\w*|amei|adorei|incrivel|demais|top|arrasou|voce e (linda|demais|incrivel))\b/,ini:'surpresa',fim:'piscadela'},
    {id:'preco',re:/\b(preco\w*|quanto|custa\w*|valor\w*|caro|barat\w*|moedas?|pagar|pago|pagamento|dinheiro|reais|real|dolar\w*|comprar|compro|compra)\b/,ini:'neutra',fim:'sorriso'},
    {id:'tamanho',re:/\b(tamanho\w*|medida\w*|serve|servir|caimento|ajust\w*|numero|veste bem|largo|apertad\w*|gordo|magro|alto|baixo|altura|pp|gg|xg)\b/,ini:'pensando',fim:'neutra'},
    {id:'passe',re:/\b(passe|vip|temporada|degraus?|dourada|prateada|tokens?|battle pass)\b/,ini:'neutra',fim:'sorriso'},
    {id:'casa',re:/\b(marcas?|casas?|grifes?|colec\w*|estilo|loja)\b/,ini:'sorriso',fim:'piscadela'},
    {id:'peca',re:/\b(pecas?|roupas?|traje\w*|jaquetas?|couro|vestidos?|mascaras?|capuz|sobretudo|armadura\w*|capas?|manoplas?|peitoral|cabelo|tatuage\w*|gestos?|botas?|casaco|look|vestir|visual|guarda roupa|novidade|nova|novo)\b/,ini:'atenta',fim:'sorriso'}];
  var ctx={ult:null,casa:null,txt:'',n:0};
  function sorteia(l){var ok=l.filter(function(t){return t&&t!==ctx.txt});ok=ok.length?ok:l;return ok[Math.floor(Math.random()*ok.length)]}
  function deDados(n){var melhor=null,pts=0;(AT.respostas||[]).forEach(function(r){var p=0;(r.palavras_chave||[]).forEach(function(w){if(n.indexOf(norm(w))>=0)p+=w.length});if(norm(r.pergunta)===n)p+=99;if(p>pts){pts=p;melhor=r}});return pts>=5?melhor.resposta:null}
  function casaCitada(n){for(var i=0;i<MAR.length;i++)if(MAR[i].re.test(n))return MAR[i];return null}
  function pecaCitada(n){for(var i=0;i<PECAS.length;i++)if(PECAS[i].re.test(n))return PECAS[i];return null}
  function texto(id,n,casa){
    var pc=pecaCitada(n),pre=PECAS.map(function(p){return p.preco}),dd=deDados(n);
    switch(id){
      case 'saudacao':return sorteia([(falas[0]||{}).texto,'Seja bem-vindo à galeria. Pergunte de casas, peças, preço ou do passe.','Um cliente acordado a esta hora. Gosto. Em que posso vestir você?']);
      case 'despedida':return sorteia(['Volte antes do amanhecer. E com a gola no lugar.','Vá bem vestido. A Anfitriã repara em tudo.','Até a próxima noite, querido.']);
      case 'agradece':return sorteia(['Disponha. É para isso que eu não durmo.','Sempre. Bom gosto não se cobra.','Por nada. Volte quando quiser trocar de pele.']);
      case 'reclamacao':return sorteia(['Sinto muito, e sem ironia. Eu sou uma vitrine falante: não registro reclamação. Quem anota é a lista de espera, no fim da página.','Entendi o incômodo. Não vou fingir que resolvo daqui: deixe o recado na lista de espera, que a equipe lê.']);
      case 'elogio':return sorteia(['Elogio aceito. Desconto, não.','Querido, eu sei. Mas repare no traje, não em mim.','Cuidado: elogio a vampira costuma terminar em mordida.']);
      case 'preco':
        if(pc)return pc.nome+', da '+pc.casa+(pc.rar?' ('+pc.rar+')':'')+': '+moedas(pc.preco)+'. Só dentro do jogo.';
        if(casa&&casa.pecas.length)return 'Na '+casa.nome+': '+casa.pecas.map(function(p){return p.nome+', '+moedas(p.preco)}).join('; ')+'.';
        if(casa)return 'A '+casa.nome+' ainda não tem peça com preço na vitrine.';
        return dd&&dd!==ctx.txt?dd:sorteia(['Na vitrine, de '+moedas(Math.min.apply(null,pre))+' a '+moedas(Math.max.apply(null,pre))+', conforme a peça. Em dinheiro, nada: o site é só vitrine.','Tudo em moedas do jogo. A mais em conta sai por '+moedas(Math.min.apply(null,pre))+'; a mais cara, '+moedas(Math.max.apply(null,pre))+'.']);
      case 'tamanho':return sorteia(['No jogo não existe tamanho: o traje se ajusta ao corpo do clã, que continua o seu.','Serve sempre. A peça veste por cima do corpo do clã e se ajusta sozinha. A peça física, de verdade, ainda está em definição, com tamanho e frete.']);
      case 'passe':return sorteia(['O passe '+(PA.nome||'')+' tem '+(PA.degraus||100)+' degraus. A trilha dourada custa '+(VN.custo_tokens||790)+' tokens e devolve '+Number(VN.devolve_tokens||1500).toLocaleString('pt-BR')+'.','No degrau '+(VN.se_paga_no_degrau||53)+' a dourada já se pagou. E as '+(VN.pecas_exclusivas||22)+' peças dela vão direto para o guarda-roupa.']);
      case 'casa':
        if(casa)return casa.nome+' · '+casa.frase+(casa.pecas.length?' Tenho '+casa.pecas.length+' peças dela na vitrine.':' A vitrine dela está vazia por enquanto.');
        return dd&&dd!==ctx.txt?dd:'São '+MAR.length+' casas: '+MAR.map(function(c){return c.nome}).join(', ')+'. Diga uma e eu conto.';
      case 'peca':
        if(pc)return pc.nome+' é da '+pc.casa+(pc.rar?' ('+pc.rar+')':'')+'. Sai por '+moedas(pc.preco)+' e vai direto para o guarda-roupa.';
        if(casa&&casa.pecas.length)return 'Da '+casa.nome+' eu separaria '+sorteia(casa.pecas.map(function(p){return p.nome}))+'.';
        if(dd&&dd!==ctx.txt)return dd;
        var p=PECAS[Math.floor(Math.random()*PECAS.length)];return p?sorteia(['Para começar: '+p.nome+', da '+p.casa+'. '+moedas(p.preco)+'.','Olhe a '+p.nome+'. Fica bem em qualquer clã.']):'O catálogo está logo acima: folheie que eu comento.';
    }
    return null}
  function responder(q){
    var n=norm(q),casa=casaCitada(n),melhor=null,pts=0;
    INT.forEach(function(it){var m=n.match(new RegExp(it.re.source,'g'));var p=m?m.length*(it.peso||1):0;if(p>pts){pts=p;melhor=it}});
    if(!melhor&&pecaCitada(n))melhor=INT.filter(function(i){return i.id==='peca'})[0];
    if(!melhor&&casa)melhor=INT.filter(function(i){return i.id===(ctx.ult==='preco'||ctx.ult==='peca'?ctx.ult:'casa')})[0];
    /* memória curta: "e essa?", "e a forja?", "mais" seguem o assunto anterior */
    if(!melhor&&ctx.ult&&/^(e|mais|outra|outro|tambem|essa|esse|ela|dela|disso|e essa|e esse|e ela)\b/.test(n))melhor=INT.filter(function(i){return i.id===ctx.ult})[0];
    if(casa)ctx.casa=casa;
    var t=null,ini='pensando',fim='neutra';
    if(melhor){t=texto(melhor.id,n,casa||(/^(e|essa|esse|ela|dela|disso)\b/.test(n)||melhor.id==='preco'?ctx.casa:null));ini=melhor.ini;fim=melhor.fim;ctx.ult=melhor.id}
    if(!t){var dd=deDados(n);if(dd){t=dd;ini='neutra';fim='sorriso'}}
    if(!t){ctx.ult=null;t=sorteia(['Isso eu não sei dizer, querido. Da loja eu sei tudo; do resto, o Krysa responde na sala de operações.','Não tenho essa resposta e não vou inventar. Pergunte de casas, peças, preço, tamanho ou do passe.','Fora da minha vitrine. Aqui eu respondo de roupa, preço e passe; o resto é com o Krysa.'])}
    ctx.txt=t;ctx.n++;return {t:t,ini:ini,fim:fim}}
  function dizer(txt,fim,ini){var li=bal('','');falar(txt,fim,li,null,ini);falaEl.textContent=txt}
  function perguntar(q){q=String(q||'').replace(/\s+/g,' ').trim().slice(0,120);if(!q)return;bal('eu',q);parar();cara('pensando');var r=responder(q),s=sess;
    if(CALMO){dizer(r.t,r.fim,r.ini);return}
    tks.push(setTimeout(function(){if(s===sess)dizer(r.t,r.fim,r.ini)},420+Math.min(380,q.length*6)))} /* um instante pensando antes de responder */
  $('#atd-sug').innerHTML=(AT.respostas||[]).map(function(r){return '<button type="button">'+esc(r.pergunta)+'</button>'}).join('');
  $('#atd-sug').addEventListener('click',function(e){var b=e.target.closest('button');if(b)perguntar(b.textContent)});
  $('#atd-form').addEventListener('submit',function(e){e.preventDefault();var c=$('#atd-in');perguntar(c.value);c.value=''});
  /* enquanto o cliente digita, ela escuta (atenta); se ele apaga tudo, volta ao neutro */
  $('#atd-in').addEventListener('input',function(){if(emFala)return;cara(this.value.trim()?'atenta':'neutra')});
  var dicaFeita=false,dica=document.createElement('span');dica.className='atd-dica';dica.setAttribute('aria-hidden','true');dica.textContent='Posso ajudar?';bt.appendChild(dica);
  function botao(){var on=((viu&&naLoja)||(bt.classList.contains('atd-fixa')&&document.documentElement.classList.contains('dz-on')))&&m.hidden;bt.classList.toggle('on',on);bt.tabIndex=on?0:-1;
    if(on&&!dicaFeita){dicaFeita=true;bt.classList.add('dica');setTimeout(function(){bt.classList.remove('dica')},4200)}
    if(!on)bt.classList.remove('dica');recuar()}
  function abrir(conversa,gatilho){
    $('#atd-aviso').hidden=conversa;$('#atd-conv').hidden=!conversa;falaEl.hidden=conversa;
    Modal.abrir(m,gatilho,{aoAbrir:function(){
        viver();
        if(!conversa){var f=falas[0]||{texto:''};falar(f.texto+' '+(PU.titulo||''),f.expressao)}
        else if(!conversou){conversou=true;var g=falas[1+(iF++%Math.max(1,falas.length-1))]||falas[0]||{texto:'Pois não?'};dizer(g.texto,g.expressao)}
        botao()},
      aoFechar:function(){parar();dormir();cara('neutra');viu=true;botao()}});
  }
  $('#atd-ok').addEventListener('click',function(){Modal.fechar(m)});
  /* o primeiro clique mostra o aviso de abertura (ela se apresenta); os seguintes abrem a conversa */
  var avisou=false;bt.addEventListener('click',function(){bt.classList.remove('dica');abrir(avisou,bt);avisou=true});
  /* rodada 6b (conferente): em tela estreita, quando há letra embaixo do retrato (capa do catálogo, setas, preços), ele recua para a
     borda direita e deixa só uma aba de 18 px no respiro; volta inteiro quando o trecho embaixo dele fica sem texto. */
  var MQ6=window.matchMedia('(max-width:600px)'),rafA=0;
  function temLetra(){var W=document.documentElement.clientWidth,H=window.innerHeight,x1=W-12,x0=x1-54,y1=H-12,y0=y1-54,vistos=[],tem=false;
    for(var i=0;i<3&&!tem;i++)for(var j=0;j<3&&!tem;j++){document.elementsFromPoint(x0+2+i*25,y0+2+j*25).forEach(function(el){
      if(tem||el===bt||bt.contains(el)||vistos.indexOf(el)>=0||el.getElementsByTagName('*').length>300)return;vistos.push(el);
      /* desce na subárvore: letra com pointer-events:none não sai no elementsFromPoint, mas o pai dela sai */
      var tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),n;
      while(!tem&&(n=tw.nextNode())){if(!n.textContent.trim()||bt.contains(n))continue;var pe=n.parentElement;if(pe&&getComputedStyle(pe).visibility==='hidden')continue;
        var rg=document.createRange();rg.selectNodeContents(n);[].forEach.call(rg.getClientRects(),function(q){if(q.left<x1&&q.right>x0&&q.top<y1&&q.bottom>y0)tem=true})}})}
    return tem}
  function recuar(){rafA=0;bt.classList.toggle('recua',!!MQ6&&MQ6.matches&&bt.classList.contains('on')&&temLetra())}
  window.addEventListener('scroll',function(){if(!rafA)rafA=requestAnimationFrame(recuar)},{passive:true});window.addEventListener('resize',recuar);
  /* acabamento (conferente): num site comercial o pop-up que abre sozinho interrompe a leitura. Ao entrar na loja aparece só o botão,
     com um pulso e o balão "Posso ajudar?"; o pop-up abre no clique */
  viu=true;
  new IntersectionObserver(function(es){naLoja=es[0].isIntersecting;botao()},{rootMargin:'-20% 0px -20% 0px'}).observe(loja);
}

/* ---------- 8 · o passe: a tarja da temporada e a animação, presa à rolagem, que explica a vantagem do VIP (sem alternador) ---------- */
function abrirPasse(D,S){
  var PA=D.passe||{},np=String(PA.nome||'').split(':'),TD=PA.trilhas_detalhe||{},TR=S.passe_trilho||{},vip=$('#vip'),R3=PA.rodada3||{},TJ=R3.tarja||{},VR=((PA.rodada4||{}).vip_roteiro||{}).passos||[];
  if(TJ.texto){$('#tj-t').textContent=TJ.texto;$('#tj-s').textContent=TJ.sub||'';$('#tj-vip').innerHTML=(TJ.vip_curto||[]).map(function(t){return '<li>'+esc(t)+'</li>'}).join('')}else $('#tarja').hidden=true;
  $('#passe-nome').innerHTML=np.length>1?esc(np[0])+': <em>'+esc(np.slice(1).join(':').trim().toLowerCase())+'</em>':esc(PA.nome);
  /* 08 simplificado (pedido do dono): a tarja e a animação de cinco telas saíram da página; fica uma faixa só, e o detalhe (trilhas,
     livre contra VIP) abre na gaveta #m-passe. Os números continuam vindo de projeto.json (passe) e site.json (passe_resumo). */
  $('#tarja').hidden=true;
  var VN={};VR.forEach(function(p){for(var k in (p.numeros||{}))VN[k]=p.numeros[k]});
  var RSf=S.passe_resumo||{},nf=function(v){return Number(v).toLocaleString('pt-BR')};
  $('#ps-deg').textContent=PA.degraus||'';
  $('#ps-oque').innerHTML=(TJ.texto?'<small>'+esc(TJ.texto)+'</small>':'')+'Jogar rende estrelas; '+esc(PA.estrelas_por_degrau||10)+' estrelas sobem um degrau. '+esc(String(PA.trilhas||'').split('.')[0])+'.';
  $('#ps-linha').innerHTML='<b class="p">Prateada · grátis</b><span>'+nf(VN.tokens||400)+' tokens e '+esc(VN.titulos||10)+' títulos</span><i>×</i><b class="d">Dourada · VIP, '+nf(VN.custo_tokens||790)+' tokens</b><span>'+nf(VN.devolve_tokens||1500)+' tokens de volta; se paga no degrau '+esc(VN.se_paga_no_degrau||53)+'</span>';
  $('#ps-tudo').addEventListener('click',function(){Modal.abrir($('#m-passe'),this)});
  $$('#m-passe [data-fecha]').forEach(function(b){b.addEventListener('click',function(){Modal.fechar($('#m-passe'))})});
  /* a explicação do VIP em cinco passos (passe.rodada4.vip_roteiro). Fica no código, mas fora da página desde a simplificação. */
  var flx=$('#vipflx');
  if(VR.length&&!flx.hidden){
    var N={};VR.forEach(function(p){for(var k in (p.numeros||{}))N[k]=p.numeros[k]});
    var custo=+N.custo_tokens||790,volta=+N.devolve_tokens||1500,tokL=+N.tokens||400,pecas=+N.pecas_exclusivas||22,titL=+N.titulos||10,titV=titL+(+N.titulos_proprios||5),paga=+N.se_paga_no_degrau||53;
    /* prateada: 50 tokens a cada dez degraus, do 30 ao 100 (site.json -> passe_trilho). Dourada: 100 em 15 degraus; o código não diz em quais,
       então a animação espalha os 15 por igual, o que põe o oitavo (800, já acima do custo) no degrau 53, como o jogo afirma. */
    var PL=[30,40,50,60,70,80,90,100],PV=[],PP=[];
    for(var k=1;k<=15;k++)PV.push(Math.round(k*100/15-.2));
    for(var q=1;q<=pecas;q++)PP.push(Math.round(q*100/(pecas+1)));
    $('#vp-passos').innerHTML=VR.map(function(p){return '<li><b><small>'+dois(p.n)+'</small>'+esc(p.titulo)+'</b><p><span>'+esc(p.texto)+'</span></p></li>'}).join('');
    $('#vp-ll').insertAdjacentHTML('beforeend',PL.map(function(d){return '<u style="--em:'+d+'"></u>'}).join(''));
    $('#vp-lv').insertAdjacentHTML('beforeend',PV.map(function(d){return '<u style="--em:'+d+'"></u>'}).join('')+PP.map(function(d){return '<u class="peca" style="--em:'+d+'"></u>'}).join(''));
    $('#vp-vq').textContent='abre por '+custo+' tokens';
    $('#vp-fim').innerHTML='<span class="vp-selo">VIP</span><ul><li><b><s>'+tokL+'</s>'+volta.toLocaleString('pt-BR')+'</b><span>tokens de volta</span></li><li><b><s>'+titL+'</s>'+titV+'</b><span>títulos</span></li><li><b>+'+pecas+'</b><span>peças só da dourada</span></li></ul>'+
      '<p>Entram '+custo+', voltam '+volta.toLocaleString('pt-BR')+': sobram '+(N.saldo_tokens||volta-custo)+' tokens e a coleção completa no degrau 100.</p>';
    var cena=$('#vp-cena'),li=$$('#vp-passos li'),ll=$('#vp-ll'),lv=$('#vp-lv'),uL=$$('u',ll),uV=$$('u:not(.peca)',lv),uP=$$('u.peca',lv);
    function seg(p,a,b){return clamp((p-a)/(b-a),0,1)}
    fluxo(flx,function(p){
      var n=VR.length,passo=clamp(Math.floor(p*n*.999),0,n-1),dL=Math.round(100*seg(p,.2,.39)),dV=Math.round(100*seg(p,.42,.6)),dP=Math.round(100*seg(p,.62,.79));
      li.forEach(function(e,k){e.classList.toggle('on',k===passo)});
      ll.style.setProperty('--des',seg(p,.02,.16).toFixed(3));lv.style.setProperty('--des',seg(p,.06,.19).toFixed(3));
      ll.style.setProperty('--d',dL);lv.style.setProperty('--d',dV);
      $('em',ll).textContent=dL>0&&dL<100?'degrau '+dL:'';$('em',lv).textContent=dV>0&&dV<100?'degrau '+dV:'';
      var tl=0,tv=0,pc=0;
      uL.forEach(function(u,k){var on=dL>=PL[k];u.classList.toggle('on',on);if(on)tl+=tokL/PL.length});
      uV.forEach(function(u,k){var on=dV>=PV[k];u.classList.toggle('on',on);if(on)tv+=volta/PV.length});
      uP.forEach(function(u,k){var on=dP>=PP[k];u.classList.toggle('on',on);if(on)pc++});
      $('#vp-v').classList.toggle('fechada',p<.4);
      $('#vn-tl').textContent=Math.round(tl);$('#vn-tv').textContent=Math.round(tv).toLocaleString('pt-BR');$('#vn-dev').textContent=Math.round(tv).toLocaleString('pt-BR');
      $('#vn-pc').textContent=pc;$('#vn-ti').textContent=p<.62?titL:Math.round(titL+(titV-titL)*seg(p,.62,.79));
      cena.style.setProperty('--dev',Math.round(tv));cena.classList.toggle('pagou',dV>=paga);cena.classList.toggle('acabou',PRESO&&p>.84);
    });
  }else flx.hidden=true;
  if(!TD.prateada||!TD.dourada){vip.hidden=true;$('#ps-tudo').hidden=true;$('#ps-rec').hidden=true;return}
  /* miniatura da recompensa: ícone desenhado (as peças do passe ainda não têm imagem própria) */
  var ICO={token:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 8h8v2.2h-2.9V17h-2.2v-6.8H8z"/>',
    dossie:'<path d="M3 6h7l2 2h9v11H3z"/>',peca:'<path d="M8 3l4 2 4-2 5 4-3 4-2-1v11H8V10l-2 1-3-4z"/>',titulo:'<path d="M5 3h14v18l-7-4-7 4z"/>',
    moedas:'<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 10c0 1.7 3.1 3 7 3s7-1.3 7-3v3c0 1.7-3.1 3-7 3s-7-1.3-7-3zM5 15.5c0 1.7 3.1 3 7 3s7-1.3 7-3V18c0 1.7-3.1 3-7 3s-7-1.3-7-3z"/>',
    pago:'<path d="M4 12.5l5 5L20.5 6l-2-2L9 13.5l-3-3z"/>',coroa:'<path d="M3 19h18l1-12-5 4-5-7-5 7-5-4z"/>'};
  function ico(n){return ICO[n]?'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+ICO[n]+'</svg>':''}
  $('#ps-rec').innerHTML=(RSf.itens||[]).slice(0,5).map(function(r){return '<li>'+ico(r.icone)+'<b>'+esc(r.n)+'</b><span>'+esc(r.t)+'</span></li>'}).join('');
  if(!(RSf.itens||[]).length)$('#ps-rec').hidden=true;
  function linha(itens){return (itens||[]).map(function(it){
    if(it.pontos) return it.pontos.map(function(p,k){return '<i class="tr-no'+(p>=85?' dir':'')+'" style="--em:'+p+'">'+ico(it.icone)+(k===0?'<span>'+esc(it.rotulo)+'</span>':'')+'</i>'}).join('');
    if(it.ponto!=null) return '<i class="tr-no g'+(it.fim?' fim':'')+'" style="--em:'+it.ponto+'">'+ico(it.icone)+'<span>'+esc(it.rotulo)+'</span></i>';
    return '<i class="tr-faixa" style="--de:'+it.de+';--ate:'+it.ate+'"><span>'+ico(it.icone)+esc(it.rotulo)+'</span></i>'}).join('')}
  var RS=S.passe_resumo;
  if(RS&&(RS.itens||[]).length){var so=$('#vip-soma');so.hidden=false;
    so.innerHTML='<p>'+esc(RS.rotulo)+'<small>'+esc(RS.custo||'')+'</small></p>'+RS.itens.map(function(r){return '<div>'+ico(r.icone)+'<b>'+esc(r.n)+'</b><span>'+esc(r.t)+'</span><em>'+esc(r.d||'')+'</em></div>'}).join('')}
  function trilho(t,cl,itens){return '<div class="tr '+cl+'"><p class="tr-nome" style="margin:0"><b>'+esc(t.nome)+'</b><span>'+esc(t.quem)+'</span></p><div class="tr-linha" aria-hidden="true">'+linha(itens)+'</div></div>'}
  $('#trilhos').innerHTML=trilho(TD.prateada,'tr-p',TR.prateada)+trilho(TD.dourada,'tr-d',TR.dourada)+
    '<div class="tr-escala" aria-hidden="true"><span>degrau 1</span><span>25</span><span>50</span><span>75</span><span>100</span></div>';
  $('#vip-quem').textContent=TD.dourada.quem||'';
  $('#vip-beneficios').innerHTML=(TD.dourada.da_a_mais||[]).slice(0,5).map(function(t){var k=t.indexOf(':'),a=k>0?t.slice(0,k):t.replace(/\.$/,''),b=k>0?t.slice(k+1).trim():'';return '<li><div><b>'+esc(a)+'</b>'+esc(b)+'</div></li>'}).join('');
  $('#vip-compara').innerHTML=(TD.comparativo||[]).map(function(c){return '<tr><td>'+esc(c.item)+'</td><td>'+esc(c.prateada)+'</td><td>'+esc(c.dourada)+'</td></tr>'}).join('');
  $('#vip-defin').innerHTML=(TD.nao_existe||[]).map(function(t){return '<li><b>em definição</b>'+esc(String(t).replace(/\s*\([^)]*\.cpp[^)]*\)/g,''))+'</li>'}).join('');
}

/* ---------- patente e ranking: a disputa mundial, presa à rolagem. SIMULAÇÃO (dados/ranking.json): o placar mundial ainda não existe no jogo ---------- */
function abrirRanking(RK){
  var sec=$('#patente'),J=(RK||{}).jogadores||[],PS=(RK||{}).paises||[],RR=(RK||{}).regras_reais||{},RO=(RK||{}).rolagem||[];
  if(!J.length){sec.hidden=true;return}
  var nomeP={};PS.forEach(function(p){nomeP[p.iso2]=p});
  $('#rk-passos').innerHTML=RO.map(function(r){return '<li>'+esc(r.texto)+'</li>'}).join('');
  if(RK.rotulo_na_pagina)$('#m-rk .rk-selo').title=RK.rotulo_na_pagina;
  /* 1 · as bandeiras em volta do globo */
  var nP=PS.length;
  $('#rk-band').innerHTML='<div class="rk-globo"><svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><circle cx="100" cy="100" r="98"/><ellipse cx="100" cy="100" rx="98" ry="36"/><ellipse cx="100" cy="100" rx="98" ry="70"/><ellipse cx="100" cy="100" rx="36" ry="98"/><ellipse cx="100" cy="100" rx="70" ry="98"/><path d="M2 100h196M100 2v196"/></svg>'+
    PS.map(function(p,k){var a=k/nP*6.2832-1.5708;return '<figure style="--x:'+Math.cos(a).toFixed(3)+';--y:'+Math.sin(a).toFixed(3)+'"><img src="'+esc(p.bandeira)+'" alt="" loading="lazy"><figcaption>'+esc(p.nome)+'</figcaption></figure>'}).join('')+
    '<b><span id="rk-np">'+nP+'</span><small>países na caçada</small></b></div>';
  var figs=$$('#rk-band figure');
  /* 2 · o placar por país */
  var mx=Math.max.apply(null,PS.map(function(p){return p.media_de_pontos})),mn=Math.min.apply(null,PS.map(function(p){return p.media_de_pontos}))-260;
  $('#rk-paises').innerHTML='<p class="rk-h">Placar por país · média de pontos dos seus melhores</p><ol>'+PS.map(function(p,k){return '<li'+(p.iso2==='br'||p.iso2==='cz'?' class="dest"':'')+'><span>'+(k+1)+'</span><img src="'+esc(p.bandeira)+'" alt="" loading="lazy"><span>'+esc(p.nome)+' ('+p.jogadores_no_top40+')</span><i style="--v:'+((p.media_de_pontos-mn)/(mx-mn)).toFixed(3)+'"></i><b>'+Number(p.media_de_pontos).toLocaleString('pt-BR')+'</b></li>'}).join('')+'</ol>';
  var pOl=$('#rk-paises ol');
  /* 3 · a tabela: as linhas trocam de lugar conforme a rolagem (da ordem da véspera para a de hoje) e a janela sobe do 40º ao 1º */
  var ord=J.slice().sort(function(a,b){return a.posicao-b.posicao}),n=ord.length;
  ord.forEach(function(j,k){var ant=clamp(j.posicao+(+j.variacao||0),1,n);j._de=ord[ant-1].pontos-(+j.variacao||0)*.01-k*.0001-(+j.variacao?18:0)*(j.variacao>0?1:-1)});
  $('#rk-tab').innerHTML='<div class="rk-top"><b>Top <em>100</em> mundial</b><span>'+esc(((RK.temporada||{}).nome)||'')+'</span></div>'+
    '<div class="rk-cabe" aria-hidden="true"><span>#</span><span>±</span><span>Jogador</span><span class="cl">Clã</span><span class="pa">Patente</span><span>Faixa</span><span style="text-align:right">Pontos</span><span class="vi" style="text-align:right">Vit.</span></div>'+
    '<div class="rk-janela" id="rk-janela" tabindex="0" role="list" aria-label="Classificação mundial simulada"><div class="rk-linhas" id="rk-linhas">'+ord.map(function(j,k){var v=+j.variacao||0;
      return '<div class="rk-lin'+(j.patente>=100?' anc':'')+'" role="listitem" data-k="'+k+'"><span class="po">'+j.posicao+'</span><span class="va '+(v>0?'s':v<0?'d':'')+'">'+(v>0?'▲'+v:v<0?'▼'+(-v):'—')+'</span><span class="jo"><img src="'+esc(j.bandeira)+'" alt="'+esc((nomeP[j.pais]||{}).nome||j.pais)+'" loading="lazy"><span>'+esc(j.apelido)+'</span></span><span class="cl">'+esc(j.cla)+'</span><span class="pa">'+esc(j.patente_titulo)+'</span><span class="fx">'+esc(j.faixa)+(j.divisao?' '+esc(j.divisao):'')+'</span><span class="pts">'+Number(j.pontos).toLocaleString('pt-BR')+'</span><span class="vi">'+j.vitorias+'</span></div>'}).join('')+'</div></div>'+
    '<p class="rk-pe">Do 41º ao 100º: vagas abertas. Patente máxima: ANCIÃO. '+esc(RK.rotulo_na_pagina||'Simulação.')+'</p>';
  var jan=$('#rk-janela'),lin=$('#rk-linhas'),els=$$('.rk-lin',lin),fP='',fC='',tAt=-1,ROW=38,achK=-1;
  function listar(el,vals,todos){el.innerHTML='<option value="">'+todos+'</option>'+vals.map(function(v){return '<option value="'+esc(v[0])+'">'+esc(v[1])+'</option>'}).join('')}
  listar($('#rk-pais'),PS.map(function(p){return [p.iso2,p.nome]}),'Todos os países');
  var clas=[];ord.forEach(function(j){if(clas.indexOf(j.cla)<0)clas.push(j.cla)});listar($('#rk-cla'),clas.sort().map(function(c){return [c,c]}),'Todos os clãs');
  function tabela(t){
    tAt=t;var te=Math.round(t*16)/16,vis=PRESO?Math.max(6,Math.min(11,Math.floor((jan.parentNode.parentNode.clientHeight-130)/ROW))):12;
    var lista=ord.map(function(j,k){return {k:k,j:j,s:j._de+(j.pontos-j._de)*te,ok:(!fP||j.pais===fP)&&(!fC||j.cla===fC)}}),dentro=lista.filter(function(o){return o.ok}).sort(function(a,b){return b.s-a.s});
    var geral=lista.slice().sort(function(a,b){return b.s-a.s});geral.forEach(function(o,r){o.pos=r+1});
    lista.forEach(function(o){els[o.k].classList.toggle('fora',!o.ok)});
    dentro.forEach(function(o,r){var e=els[o.k],v=+o.j.variacao||0;e.style.transform='translateY('+(r*ROW)+'px)';e.setAttribute('data-r',r);
      e.className='rk-lin'+(o.j.patente>=100?' anc':'')+(o.pos<=3?' p'+o.pos:'')+(te>.4&&te<1&&v>0?' sobe':'')+(o.k===achK?' achado':'');
      $('.po',e).textContent=o.pos;$('.pts',e).textContent=Math.round(o.s).toLocaleString('pt-BR')});
    lin.style.height=(dentro.length*ROW)+'px';jan.style.setProperty('--vis',Math.min(vis,Math.max(1,dentro.length)));
    if(PRESO)lin.style.transform='translateY('+(-Math.max(0,dentro.length-vis)*ROW*(1-Math.min(1,t*1.25)))+'px)';
  }
  [['#rk-pais',function(v){fP=v}],['#rk-cla',function(v){fC=v}]].forEach(function(f){$(f[0]).addEventListener('change',function(){f[1](this.value);tabela(tAt<0?1:tAt);if(PRESO&&!$('#rk-tab').classList.contains('on')){var r=sec.getBoundingClientRect();window.scrollTo({top:r.top+window.scrollY+(r.height-window.innerHeight)*.56,behavior:'smooth'})}})});
  /* 4 e 5 · as faixas da rankeada e a escada das patentes (as do código do jogo) */
  var FX=RR.faixas||[],PT=RR.patentes||[],CF=['#b9784a','#c3c9d2','#d9b25f','#8fd0d6','#9bb9de','#ff2d3a'];
  $('#rk-fx').innerHTML='<p class="rk-h">As seis faixas da rankeada</p><ol class="rk-degraus" style="--n:'+Math.max(2,FX.length)+'">'+FX.map(function(f,k){return '<li'+(k===FX.length-1?' class="ult"':'')+' style="--k:'+k+';--c:'+CF[k%6]+'"><b>'+esc(f.nome)+'</b><span>'+Number(f.de).toLocaleString('pt-BR')+(f.ate?' a '+Number(f.ate).toLocaleString('pt-BR'):' ou mais')+' pontos</span><em>'+(f.ate?'III · II · I':'sem divisão')+'</em></li>'}).join('')+'</ol><p class="rk-nota">'+esc(RR.colocacao_pesa_mais||'')+'</p>';
  $('#rk-pt').innerHTML='<p class="rk-h">Patente: do primeiro nível até ANCIÃO</p><ol class="rk-degraus" style="--n:'+Math.max(2,PT.length)+'">'+PT.map(function(f,k){return '<li'+(k===PT.length-1?' class="ult"':'')+' style="--k:'+k+';--c:'+(k===PT.length-1?'#ff2d3a':'#d9b25f')+'"><b>'+esc(f.titulo)+'</b><span>desde o nível '+f.desde+'</span></li>'}).join('')+'</ol><p class="rk-nota">'+esc(RR.patente_nota||'')+' '+esc(RR.top_mundial||'')+'</p>';
  /* simplificado (pedido do dono): a disputa saiu da rolagem presa de 6,5 telas. Na página fica um bloco só (escada de patentes + top 5);
     o placar inteiro (tabela com filtros, países, faixas, patentes) abre pronto na gaveta #m-rk */
  var mR=$('#m-rk');
  $$('.rk-p',mR).forEach(function(e){e.classList.add('on')});pOl.style.setProperty('--t',1);figs.forEach(function(e){e.style.setProperty('--o',1)});tabela(1);
  $('#rk-escada').style.setProperty('--n',Math.max(2,PT.length));
  $('#rk-escada').innerHTML=PT.map(function(f,k){return '<li'+(k===PT.length-1?' class="ult"':'')+' style="--k:'+k+';--c:'+(k===PT.length-1?'#ff2d3a':'#d9b25f')+'"><b>'+esc(f.titulo)+'</b><span>nível '+f.desde+'</span></li>'}).join('');
  if(PT.length)$('#rk-escada-h').textContent='Patente: do nível 1 até '+PT[PT.length-1].titulo+' no '+PT[PT.length-1].desde+'; o nível continua';
  $('#rk-top5').innerHTML=ord.slice(0,5).map(function(j){return '<li><b>'+j.posicao+'</b><img src="'+esc(j.bandeira)+'" alt="'+esc((nomeP[j.pais]||{}).nome||j.pais)+'" loading="lazy"><span>'+esc(j.apelido)+'<small>'+esc(j.cla)+' · '+esc(j.patente_titulo)+'</small></span><em>'+Number(j.pontos).toLocaleString('pt-BR')+'</em></li>'}).join('');
  $('#rk-tudo').addEventListener('click',function(){Modal.abrir(mR,this,{aoAbrir:function(){tabela(1)}})});
  $$('[data-fecha]',mR).forEach(function(b){b.addEventListener('click',function(){Modal.fechar(mR)})});
  window.addEventListener('resize',function(){tabela(tAt<0?1:tAt)});

  /* rodada 8 · pesquisar jogador (pedido do dono). Busca por apelido sem acento, sem caixa e sem _ ou espaço, nos dados de ranking.json;
     na página mostra até cinco achados (posição, patente, país, pontos); o clique abre o placar, rola até a linha e a destaca.
     Na gaveta o campo faz o mesmo direto na tabela. Nada é enviado: é um filtro local sobre a simulação */
  function chave(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'')}
  ord.forEach(function(j){j._ch=chave(j.apelido)});
  function procurar(q){var c=chave(q);if(!c)return [];
    return ord.filter(function(j){return j._ch.indexOf(c)>=0}).sort(function(a,b){return (a._ch.indexOf(c)===0?0:1)-(b._ch.indexOf(c)===0?0:1)||a.posicao-b.posicao})}
  function realce(nome,q){var c=chave(q),mapa=[],n='';if(!c)return esc(nome);
    /* o apelido normalizado guarda, letra a letra, de que posição do original veio: assim o trecho achado é marcado no nome real */
    for(var i=0;i<nome.length;i++){var ch=chave(nome[i]);for(var z=0;z<ch.length;z++)mapa.push(i);n+=ch}
    var p=n.indexOf(c);if(p<0)return esc(nome);var ini=mapa[p],fim=mapa[p+c.length-1]+1;
    return esc(nome.slice(0,ini))+'<mark>'+esc(nome.slice(ini,fim))+'</mark>'+esc(nome.slice(fim))}
  function noPlacar(j){
    var k=ord.indexOf(j);if(k<0)return;
    if((fP&&j.pais!==fP)||(fC&&j.cla!==fC)){fP=fC='';$('#rk-pais').value='';$('#rk-cla').value=''}
    achK=k;tabela(1);
    var r=+els[k].getAttribute('data-r')||0,alvo=Math.max(0,r*ROW-(jan.clientHeight-ROW)/2);
    jan.scrollTo({top:alvo,behavior:CALMO?'auto':'smooth'});
    $('#rk-st').innerHTML='<b>'+j.posicao+'º</b>&nbsp;· '+esc(j.apelido)+' · '+esc(j.patente_titulo)+' · '+Number(j.pontos).toLocaleString('pt-BR')+' pontos';
  }
  var qIn=$('#rk-q'),qOl=$('#rk-achados'),tQ=0;
  function listarAchados(){var q=qIn.value.trim();
    if(!q){qOl.innerHTML='';return}
    var A=procurar(q).slice(0,5);
    qOl.innerHTML=A.length?A.map(function(j){var pn=(nomeP[j.pais]||{}).nome||String(j.pais).toUpperCase();
      return '<li><button type="button" data-k="'+ord.indexOf(j)+'" aria-haspopup="dialog" aria-label="'+esc(j.posicao+'º, '+j.apelido+', '+j.patente_titulo+', '+pn+', '+j.pontos+' pontos. Abrir no placar')+'"><b>'+j.posicao+'</b><img src="'+esc(j.bandeira)+'" alt="" loading="lazy"><span><span class="nm">'+realce(j.apelido,q)+'</span><small>'+esc(j.patente_titulo)+' · '+esc(pn)+' · '+esc(j.cla)+'</small></span><em>'+Number(j.pontos).toLocaleString('pt-BR')+'<small>'+esc(j.faixa)+(j.divisao?' '+esc(j.divisao):'')+'</small></em></button></li>'}).join('')
      :'<li class="nada">Nenhum jogador com esse nome.<span class="selo-prop">simulação</span></li>';
  }
  qIn.addEventListener('input',function(){clearTimeout(tQ);tQ=setTimeout(listarAchados,120)});
  qIn.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();clearTimeout(tQ);listarAchados();var b=$('button',qOl);if(b)b.click()}
    else if(e.key==='ArrowDown'){var b2=$('button',qOl);if(b2){e.preventDefault();b2.focus()}}});
  qOl.addEventListener('keydown',function(e){var bs=$$('button',qOl),i=bs.indexOf(document.activeElement);if(i<0)return;
    if(e.key==='ArrowDown'&&i<bs.length-1){e.preventDefault();bs[i+1].focus()}else if(e.key==='ArrowUp'){e.preventDefault();(i?bs[i-1]:qIn).focus()}});
  qOl.addEventListener('click',function(e){var b=e.target.closest('button[data-k]');if(!b)return;var j=ord[+b.getAttribute('data-k')];
    $('#rk-q2').value=j.apelido;Modal.abrir(mR,b,{aoAbrir:function(){tabela(1);setTimeout(function(){noPlacar(j)},CALMO?0:120)}})});
  var q2=$('#rk-q2'),t2=0;
  function buscarNaTabela(){var q=q2.value.trim(),A=procurar(q);
    if(!q){achK=-1;tabela(1);$('#rk-st').textContent='';return}
    if(!A.length){achK=-1;tabela(1);$('#rk-st').textContent='Nenhum jogador com esse nome (simulação).';return}
    noPlacar(A[0]);if(A.length>1)$('#rk-st').insertAdjacentHTML('beforeend',' · '+A.length+' nomes parecidos')}
  q2.addEventListener('input',function(){clearTimeout(t2);t2=setTimeout(buscarNaTabela,160)});
  q2.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();clearTimeout(t2);buscarNaTabela()}});
}

/* ---------- 9 · banda: dentro do carro elétrico. A rolagem aproxima do painel (e volta), a multimídia fala e tem o volume;
   depois a câmera vira para a janela lateral e mostra o muro com o grafite, a pichação e o cartaz da banda ---------- */
function abrirBanda(D,S){
  var B=(D.banda||{}).discreta||{},RC=(D.banda||{}).radio_carro||{},R4=(D.banda||{}).rodada4||{},CA=R4.carro||{},PN=CA.painel||{},MM=CA.multimidia||{},MU=R4.muro||{},IM=S.carro||{};
  var rot=(MM.fila_de_falas&&MM.fila_de_falas.length?MM.fila_de_falas:RC.roteiro)||[];
  if(B.link){$('#banda-link').href=B.link;$('#banda-link').textContent=B.link_texto||'Conheça a ERDOP'}
  $('#fb-texto').textContent=(B.convite_bandas||{}).texto||'';
  $('#b-fotos').innerHTML=(B.imagens||[]).map(function(im){return '<li><img'+(/\.png$/.test(im.arquivo)?' class="tag"':'')+' src="'+esc(im.arquivo)+'" alt="'+esc(im.legenda)+'" loading="lazy"><span class="mono">'+esc(im.legenda)+'</span></li>'}).join('');
  $('#banda-abrir').addEventListener('click',function(){Modal.abrir('#m-banda',this)});
  var sec=$('#carro'),palco=$('#cr-palco'),cam=$('#cr-cam'),muro=$('#cr-muro');
  if(!rot.length){sec.hidden=true;return}
  if(!PRESO)sec.appendChild(muro); /* fora do trecho preso o muro é um bloco próprio, logo abaixo do painel */
  /* a cena: a foto do painel (site.json -> carro.painel) ou, sem ela, o mesmo painel desenhado nas mesmas medidas (1376 x 768) */
  var AR=1376/768;
  if(IM.painel)cam.insertAdjacentHTML('afterbegin','<img src="'+esc(IM.painel)+'" alt="Painel de um carro elétrico parado numa rua de Praga molhada de chuva, à noite: volante, quadro de instrumentos e tela central" loading="lazy">');
  else cam.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 1376 768" preserveAspectRatio="none" role="img" aria-label="Painel de um carro elétrico, desenhado: para-brisa com a rua à noite, volante, quadro de instrumentos e tela central"><defs><linearGradient id="cr-rua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16233c"/><stop offset=".6" stop-color="#2a2f3e"/><stop offset="1" stop-color="#11131a"/></linearGradient><radialGradient id="cr-lamp"><stop offset="0" stop-color="#ffd08a"/><stop offset=".3" stop-color="#e9a352" stop-opacity=".6"/><stop offset="1" stop-color="#e9a352" stop-opacity="0"/></radialGradient></defs>'+
    '<rect width="1376" height="768" fill="#050608"/><path d="M360 86Q380 40 470 38L1376 0V390L520 372z" fill="url(#cr-rua)"/><path d="M0 40L330 96 392 380 0 420z" fill="#2c3040"/><path d="M560 372L760 150 800 150 700 372zM1376 380L1010 150 980 150 1150 372z" fill="#0c0f16" opacity=".8"/><path d="M700 372L800 150H980L1150 372z" fill="#1c2233"/>'+
    '<g fill="url(#cr-lamp)"><circle cx="700" cy="200" r="70"/><circle cx="1060" cy="205" r="80"/><circle cx="860" cy="262" r="34"/><circle cx="930" cy="268" r="30"/><circle cx="1010" cy="250" r="40"/><circle cx="150" cy="200" r="90" opacity=".5"/></g>'+
    '<path d="M0 0H1376V0L470 38Q380 40 360 86L520 372 392 380 330 96 0 40z" fill="#07080a"/><path d="M0 420L392 380 520 372 1376 380V768H0z" fill="#0a0b0e"/><path d="M0 420L392 380 520 372 1376 380" fill="none" stroke="#1d2129" stroke-width="3"/>'+
    '<rect x="800" y="40" width="216" height="110" rx="14" fill="#0b0c10"/><rect x="537" y="372" width="196" height="56" rx="10" fill="#0d0f14"/>'+
    '<ellipse cx="552" cy="462" rx="146" ry="150" fill="none" stroke="#15171c" stroke-width="30"/><path d="M430 440H674L600 520 590 600H514L504 520z" fill="#15171c"/><circle cx="552" cy="470" r="46" fill="#1b1e25"/>'+
    '<rect x="742" y="354" width="306" height="206" rx="10" fill="#111319" stroke="#23262e" stroke-width="3"/><path d="M800 560L760 768M972 560L960 768" stroke="#1a1c22" stroke-width="6"/></svg>');
  /* quadro de instrumentos e multimídia, com os dados de banda.rodada4.carro */
  $('#cr-quadro').innerHTML='<span class="v">'+esc(PN.velocidade||'0')+'<small>'+esc(PN.unidade||'km/h')+'</small></span><span class="d"><span class="m">'+(PN.marchas||['P','R','N','D']).map(function(g){return g===(PN.marcha||'P')?'<b>'+esc(g)+'</b>':'<span>'+esc(g)+'</span>'}).join('')+'</span><span class="b"><i style="--bat:'+(+PN.bateria_pct||78)+'"></i>'+(+PN.bateria_pct||78)+'%</span></span>';
  $('#mt-hora').textContent=PN.hora||'';$('#mt-onde').textContent=[PN.temperatura_externa,PN.cidade].filter(Boolean).join(' · ');$('#mt-bat').textContent=[PN.autonomia,(PN.avisos||[])[1]].filter(Boolean).join(' · ');
  $('#mt-est').textContent=MM.estacao||(RC.estacao||{}).nome||'RÁDIO';$('#mt-faixa').textContent=(MM.tocando||RC.faixa_tocando||{}).visor||'';
  $('#cr-muro-txt').textContent=MU.texto||'';if((MU.botao||{}).texto)$('#banda-abrir').textContent=MU.botao.texto;
  /* o muro pela janela: as peças da banda como o jogo as põe na parede (GasPragaCartazes) */
  if(IM.muro){$('#cr-parede').classList.add('foto');$('#cr-parede').style.backgroundImage='url("'+IM.muro+'")'}
  var LUG={graf:[30,15,42,0],tag:[9,50,19,-7],cart:[75,22,17,0],mural:[6,16,20,-1]};
  /* rodada 8: no trecho preso a ficha da banda ocupa o alto à direita do muro; o grafite recua para a esquerda e os cartazes descem */
  if(PRESO){LUG.graf=[24,14,40,0];LUG.cart=[46,60,17,0]}
  $('#cr-pecas').innerHTML=(MU.pecas||[]).map(function(p){var t=/grafite/i.test(p.tipo)?'graf':/picha/i.test(p.tipo)?'tag':/cartaz/i.test(p.tipo)?'cart':'mural',L=LUG[t],st='style="--l:'+L[0]+'%;--t:'+L[1]+'%;--w:'+L[2]+'%;--r:'+L[3]+'deg"',leg='<figcaption>'+esc(p.tipo)+'</figcaption>',alt=esc(p.o_que+': '+p.como_no_jogo);
    if(t==='tag')return '<figure class="mp tag" '+st+' title="'+alt+'"><i role="img" aria-label="'+alt+'" style="--g:url(&quot;'+esc(p.imagem)+'&quot;)"></i>'+leg+'</figure>';
    if(t==='cart')return '<figure class="mp" '+st+' title="'+alt+'"><div class="mp cartazes" style="position:static;width:100%"><img src="'+esc(p.imagem)+'" alt="'+alt+'" loading="lazy"><img src="'+esc(p.imagem)+'" alt="" loading="lazy"><img src="'+esc(p.imagem)+'" alt="" loading="lazy"></div>'+leg+'</figure>';
    return '<figure class="mp '+t+'" '+st+' title="'+alt+'"><img src="'+esc(p.imagem)+'" alt="'+alt+'" loading="lazy">'+leg+'</figure>'}).join('');
  /* câmera: três enquadramentos (o carro inteiro, o painel de perto, a janela lateral) e a rolagem passa de um ao outro, nos dois sentidos */
  var FOCO={painel:[37.5,43,78.5,76],tela:[52.5,44,78,75],lado:[0,2,29,56]},pAt=PRESO?0:.5;
  function quadro(f,bw,bh,folga){var w0=Math.max(bw,bh*AR),h0=w0/AR;
    if(!f)return {s:1,x:(bw-w0)/2,y:(bh-h0)/2,w:w0,h:h0};
    var fw=(f[2]-f[0])/100*w0,fh=(f[3]-f[1])/100*h0,s=Math.min(bw*folga/fw,bh*folga/fh),cx=(f[0]+f[2])/200*w0*s,cy=(f[1]+f[3])/200*h0*s;
    return {s:s,x:bw/2-cx,y:bh/2-cy,w:w0,h:h0}}
  function mix(a,b,t){return {s:Math.exp(Math.log(a.s)+(Math.log(b.s)-Math.log(a.s))*t),x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,w:a.w,h:a.h}}
  function suave(x){return x*x*(3-2*x)}
  /* rodada 8 (pedido do dono): "a animação que já estava feita da câmera aproximando no carro e ouvindo o rádio". É a da rodada 3:
     52 quadros do Blender (dados/carro.json -> quadros), de fora do carro até o painel, com a caixa da tela do multimídia por quadro (tela).
     Volta como entrada; sem o arquivo, segue a foto do painel com o zoom da rodada 4. Depois da escuta a cabeça GIRA 90° para a
     esquerda num cubo de CSS em perspectiva real (o painel numa face, a janela lateral com o muro na outra), e o muro mostra a banda */
  var QD=null,qImgs=[],qAt=-1,cvq=null,cxq=null,nq=0,c3=null,cubo=null,faceF=null,faceL=null,ficha=null,pecasMuro=[];
  if(PRESO){
    c3=document.createElement('div');c3.className='cr-3d';c3.setAttribute('aria-hidden','false');
    c3.innerHTML='<div class="cr-cubo"><div class="cr-face f"></div><div class="cr-face l"></div></div>';
    palco.insertBefore(c3,palco.firstChild);cubo=c3.firstChild;faceF=cubo.children[0];faceL=cubo.children[1];
    faceF.appendChild(cam);faceL.appendChild(muro);palco.classList.add('cr-3d-on');
  }
  /* a ficha da banda no muro, como cartaz colado: quem é, as faixas da trilha (a que toca no rádio marcada) e o link da ERDOP */
  var BD=D.banda||{},faixas=BD.musicas||[],tocando=String(((RC.faixa_tocando||{}).titulo)||'').toUpperCase();
  if(faixas.length||BD.texto){
    ficha=document.createElement('article');ficha.className='cr-ficha';ficha.setAttribute('aria-label','ERDOP: a banda da trilha do BESTIAL');
    var logoB=(BD.logos||[])[0]||'';logoB=typeof logoB==='string'?logoB:(logoB.arquivo||'');
    ficha.innerHTML='<p class="cf-cab"><span>A banda da trilha</span><span>Praga · temporada 0</span></p>'+
      (logoB?'<img class="cf-logo" src="'+esc(logoB)+'" alt="ERDOP" loading="lazy">':'<h3 class="cf-nome">ERDOP</h3>')+
      (BD.texto?'<p class="cf-quem">'+esc(BD.texto)+'</p>':'')+
      (faixas.length?'<p class="cf-h">Trilha do BESTIAL · '+faixas.length+' faixas</p><ol>'+faixas.map(function(f){return '<li'+(String(f).toUpperCase()===tocando?' class="toca" title="tocando agora no rádio do carro"':'')+'>'+esc(f)+'</li>'}).join('')+'</ol>':'')+
      (B.link?'<a class="botao cf-link" href="'+esc(B.link)+'" target="_blank" rel="noopener">'+esc(B.link_texto||'Conheça a ERDOP')+'</a>':'');
    if(PRESO)muro.insertBefore(ficha,$('.cr-chuva',muro));else muro.parentNode.insertBefore(ficha,muro.nextSibling); /* fora do trecho preso, logo abaixo do muro */
  }
  pecasMuro=$$('#cr-pecas .mp').concat(ficha?[ficha]:[]).concat([$('.cr-cta',muro)]);
  function pintarQuadro(k,q){
    if(!cvq)return;
    var gk=(QD.ganho||{})[k];if(gk!=null&&gk!==GANHO){GANHO=gk;pintaVol()}
    var im=null;for(var z=k;z>=0;z--){if(qImgs[z]&&qImgs[z].complete&&qImgs[z].naturalWidth){im=qImgs[z];break}}
    if(im&&MARCAS)MARCAS(z); /* o quadro DESENHADO (enquanto carrega, e' um anterior), nao o pedido */
    if(im&&k!==qAt){cxq.drawImage(im,0,0,cvq.width,cvq.height);qAt=im===qImgs[k]?k:-1}
    var t=(QD.tela||{})[k],dentro=!!t&&k>=(QD.interior_desde||30)+5,tela=$('#cr-tela');
    cam.classList.toggle('dentro',dentro);
    if(t){tela.style.left=t.x0+'%';tela.style.top=t.y0+'%';tela.style.width=(t.x1-t.x0)+'%';tela.style.height=(t.y1-t.y0)+'%';
      tela.style.fontSize=(q.w*(t.x1-t.x0)/100*.0406).toFixed(2)+'px'} /* .0406 = a proporção letra/caixa da tela do painel (rodada 4) */
  }
  function enquadrar(){
    var bw=palco.clientWidth,bh=palco.clientHeight;if(!bw||!bh)return;
    var estreito=bw<760,A=quadro(null,bw,bh),q,gi=0;
    if(QD){var ar=(QD.largura||1280)/(QD.altura||720),w0=Math.max(bw,bh*ar);q={s:1,x:(bw-w0)/2,y:(bh-w0/ar)/2,w:w0,h:w0/ar};var pn=$('#rd-paineis');if(QD.modo==='rua'&&PRESO&&pn&&getComputedStyle(pn).position==='absolute')q.y=Math.max(q.y,pn.offsetTop+pn.offsetHeight+44-.205*q.h);if(QD.modo==='rua'&&!PRESO)q.x=Math.min(0,Math.max(bw-w0,bw*.62-.7222*w0))}
    else{var Bq=quadro(estreito?FOCO.tela:FOCO.painel,bw,bh,estreito?.94:.9);q=Bq}
    if(PRESO){
      gi=suave(clamp((pAt-.62)/.22,0,1));
      /* sem os quadros, o zoom da rodada 4 aproxima do painel e, no giro, recua um pouco: a cabeça vira, não a câmera do celular */
      if(!QD){var a=suave(clamp(pAt/.42,0,1));q=gi>0?mix(Bq,A,gi*.6):mix(A,Bq,a)}
      palco.style.setProperty('--veu',(1-clamp(pAt/.14,0,1)).toFixed(3));
      if(cubo){c3.style.setProperty('--P',(bw/2).toFixed(1)+'px');cubo.style.setProperty('--giro',(-90*gi).toFixed(3)+'deg');
        faceF.style.visibility=gi>=.999?'hidden':'visible';faceL.style.visibility=gi<=.001?'hidden':'visible';
        faceF.style.setProperty('--sd',(gi*.8).toFixed(3));faceL.style.setProperty('--sd',((1-gi)*.8).toFixed(3));
        /* as peças do muro aparecem uma a uma depois que a janela chega de frente */
        var rv=clamp((pAt-.8)/.15,0,1),n=pecasMuro.length;pecasMuro.forEach(function(el,k){el.style.setProperty('--rv',suave(clamp(rv*(n+1.5)-k,0,1)).toFixed(3))})}
    }
    cam.style.width=q.w+'px';cam.style.height=q.h+'px';cam.style.setProperty('--cw',q.w+'px');
    cam.style.transform='translate('+q.x.toFixed(1)+'px,'+q.y.toFixed(1)+'px) scale('+q.s.toFixed(4)+')';
    if(QD)pintarQuadro(PRESO?Math.round(clamp(pAt/.46,0,1)*(nq-1)):nq-1,q);
  }
  /* os quadros descem seis de cada vez, na ordem da aproximação, quando a seção chega perto */
  json('dados/carro.json').then(function(C){
    if(!C||!(C.quadros||[]).length)return;
    QD=C;nq=C.quadros.length;cvq=document.createElement('canvas');cvq.className='cr-cv';cvq.width=C.largura||1280;cvq.height=C.altura||720;cvq.setAttribute('aria-hidden','true');
    cxq=cvq.getContext('2d');cam.insertBefore(cvq,cam.firstChild);cam.classList.add('quadros');
    cam.setAttribute('role','img');cam.setAttribute('aria-label',C.descricao||'A câmera se aproxima de um carro parado numa rua de Praga molhada, à noite, e entra até o painel com o rádio ligado');if(C.modo==='rua'){sec.classList.add('cr-rua');if(C.titulo)sec.setAttribute('aria-label',C.titulo);cam.parentNode.insertBefore($('#cr-tela'),cam.nextSibling);if((C.marcadores||[]).length){var mk=document.createElement('div');mk.className='cr-marcas';mk.setAttribute('aria-hidden','true');mk.innerHTML=C.marcadores.map(function(m){var e=m.dx<0;return '<div class="cm'+(e?' e':'')+'" data-id="'+esc(m.id)+'" style="--dx:'+m.dx+'px;--dy:'+m.dy+'px"><i class="cm-p"></i>'+'<svg class="cm-l" width="1" height="1"><polyline points="0,0 '+(m.dx*.55).toFixed(0)+','+m.dy+' '+m.dx+','+m.dy+'"/></svg>'+'<p class="cm-r"><b>[ '+esc(m.titulo)+' ]</b><small>'+esc(m.sub)+'</small></p></div>'}).join('');cam.appendChild(mk);var els=[].slice.call(mk.children);MARCAS=function(k){var pa=$('#rd-paineis'),cr=cam.getBoundingClientRect(),pr=palco.getBoundingClientRect(),lim=Math.max(pr.top+12,pa&&getComputedStyle(pa).position==='absolute'?pa.getBoundingClientRect().bottom+10:-1e9),ocup=[],P=C.marcadores.map(function(m){var p=m.pos[k]||m.pos[m.pos.length-1];return {x:cr.left+p[0]*cr.width,y:cr.top+p[1]*cr.height,v:p}});C.marcadores.forEach(function(m,i){var q=P[i];if(!q.v[2])return;var dz=q.v[3]||8.9,hw=m.id==='carro'?.15*cr.width*8.9/dz:m.id==='outdoor'?.085*cr.width*12.1/dz:m.id==='pedestre'?.022*cr.width*10.5/dz:10,hh=m.id==='carro'?hw*.5:m.id==='outdoor'?hw*.6:m.id==='pedestre'?hw*1.4:10;ocup.push({l:q.x-hw,r:q.x+hw,t:q.y-hh,b:q.y+hh,i:i})});function livre(R,i){if(R.l<pr.left+6||R.r>pr.right-6||R.t<lim||R.b>pr.bottom-(PRESO?112:6))return false;return !ocup.some(function(o){return o.i!==i&&R.l<o.r&&R.r>o.l&&R.t<o.b&&R.b>o.t})}C.marcadores.map(function(m,i){return i}).sort(function(a,b){return (C.marcadores[a].id==='carro'?-1:a)-(C.marcadores[b].id==='carro'?-1:b)}).forEach(function(i){var m=C.marcadores[i],q=P[i],el=els[i],x=q.x,y=q.y;el.style.left=(q.v[0]*100)+'%';el.style.top=(q.v[1]*100)+'%';if(!(q.v[2]&&y>lim&&y<pr.bottom-8&&x>pr.left+8&&x<pr.right-8)){el.classList.remove('on');return}var w=el._w||(el._w=el.querySelector('.cm-r').offsetWidth+8),h=36,ax=Math.abs(m.dx),ay=Math.abs(m.dy),cs=[[m.dx,m.dy],[-m.dx,m.dy],[m.dx,-m.dy],[-m.dx,-m.dy],[m.dx,m.dy*1.7],[-m.dx,m.dy*1.7],[m.dx,-m.dy*1.7],[-m.dx,-m.dy*1.7],[-24,ay],[24,ay],[-24,-ay],[24,-ay],[-24,ay*.6],[24,-ay*.6],[-24,ay*2.4],[24,ay*2.4],[-ax,ay*2.4]],ach=null,R;for(var c=0;c<cs.length&&!ach;c++){var dx=cs[c][0],dy=cs[c][1],l=dx<0?x+dx-6-w:x+dx+6;R={l:l,r:l+w,t:y+dy-h/2,b:y+dy+h/2,i:i};if(livre(R,i))ach=cs[c]}if(!ach){el.classList.remove('on');return}ocup.push(R);el.classList.add('on');var k2=ach.join(',');if(el._k!==k2){el._k=k2;el.classList.toggle('e',ach[0]<0);el.style.setProperty('--dx',ach[0]+'px');el.style.setProperty('--dy',ach[1]+'px');el.querySelector('polyline').setAttribute('points','0,0 '+(ach[0]*.55).toFixed(0)+','+ach[1]+' '+ach[0]+','+ach[1])}})};console.info('[carro] marcadores na cena: '+C.marcadores.map(function(m){return m.id+' '+m.pos.filter(function(p){return p[2]}).length+'/'+m.pos.length}).join(', '))}console.info('[carro] rua: '+nq+' quadros, '+C.versao+', radio do carro com ganho por quadro')}
    var io=new IntersectionObserver(function(es){if(!es[0].isIntersecting)return;io.disconnect();var prox=0;
      function um(){if(prox>=nq)return;var k=prox++,im=new Image();qImgs[k]=im;im.onload=im.onerror=function(){qAt=-1;enquadrar();um()};im.src=C.quadros[k]}
      for(var c=0;c<6;c++)um()},{rootMargin:'1400px'});
    io.observe(sec);enquadrar();
  }).catch(function(){});
  /* som: uma barra só. O rádio só começa a tocar depois do primeiro toque no alto-falante ou na barra */
  var vol=$('#mt-vol'),mudoBt=$('#mt-mudo'),barras=$$('.mt-eq i'),ligado=false,mudo=true,voz=null,chiado=null,falaAt=-1,visivel=false;
  var GANHO=1,MARCAS=null;function nivel(){return mudo?0:(+vol.value)/100*GANHO}
  function pintaVol(){vol.style.setProperty('--v',vol.value);$('#mt-vn').textContent=mudo?'mudo':vol.value;mudoBt.setAttribute('aria-pressed',mudo?'true':'false');
    mudoBt.setAttribute('aria-label',mudo?'Som do rádio: mudo. Clique para ligar.':'Som do rádio: ligado. Clique para deixar mudo.');
    if(voz)voz.volume=nivel();if(chiado)chiado.volume=nivel()*.3;$('#mt-dica').hidden=ligado}
  function tocarFala(){var f=rot[Math.max(0,falaAt)];if(voz){voz.pause();voz=null}
    if(ligado&&!mudo&&f&&f.audio){voz=new Audio(f.audio);voz.volume=nivel();var p=voz.play();if(p&&p.catch)p.catch(function(){})}}
  function som(on){
    mudo=!on;
    if(on){ligado=true;if(+vol.value===0)vol.value=(MM.volume||{}).inicial||15;
      if(!chiado&&(RC.estatica||{}).arquivo){chiado=new Audio(RC.estatica.arquivo);chiado.loop=true}
      if(chiado){chiado.volume=nivel()*.3;var p=chiado.play();if(p&&p.catch)p.catch(function(){})}
      tocarFala()}
    else{if(chiado)chiado.pause();if(voz){voz.pause();voz=null}}
    pintaVol();
  }
  mudoBt.addEventListener('click',function(){som(mudo)});
  vol.addEventListener('input',function(){if(+vol.value===0){if(!mudo)som(false);else pintaVol()}else if(mudo)som(true);else pintaVol()});
  function fala(i){if(i===falaAt)return;falaAt=i;var f=rot[i];$('#mt-quem').textContent=f.locutor+(f.audio?'':' · só texto');$('#mt-txt').textContent=f.texto;tocarFala()}
  fluxo(sec,function(p){pAt=PRESO?p:.5;enquadrar();if(PRESO)fala(clamp(Math.floor(p/.62*rot.length),0,rot.length-1))});
  naTela(sec,function(v){visivel=v;if(!v&&!mudo&&!DZ.radioTopo)som(false)});
  window.addEventListener('resize',enquadrar);
  vol.value=(MM.volume||{}).inicial||15;pintaVol();fala(0);enquadrar();
  if(!CALMO)setInterval(function(){if(!visivel||document.hidden)return;var v=ligado&&!mudo?.25+.75*nivel():.1;barras.forEach(function(b){b.style.setProperty('--h',(.1+Math.random()*.9*v).toFixed(2))})},130);
  if(!CALMO)setInterval(function(){if((PRESO?(!mudo&&!visivel):visivel)&&!document.hidden&&(!voz||voz.ended||voz.paused))fala((falaAt+1)%rot.length)},6500);
}

/* ---------- 10 · o fundo do avanço: a cripta cheia de computadores, ligados em rede. Com a foto (site.json -> cripta) o canvas só desenha
   os cabos e os pulsos por cima; sem ela desenha também os arcos, as estantes e as luzes ---------- */
function abrirCripta(D,S){
  var TE=(((D.avanco||{}).rodada4||{}).telas)||[],ul=$('#cripta-telas'),cv=$('#cripta-cv'),sec=$('#avanco'),CC=S.cripta_cibernetica||{},MON=CC.monitores_pct||[],foto=S.cripta||'';
  var COR=['#39d0e0','#ff2d3a','#63e08c','#e9a352','#9bb9de','#d06be0','#39d0e0','#ff2d3a'];
  /* rodada 10: com a cripta cibernética, cada tela ganha um monitor da foto. O rótulo mais comprido vai para o monitor mais largo */
  var mon=(CC.imagem&&MON.length>=TE.length&&TE.length)?montarMonitores():null;
  if(!mon)ul.innerHTML=TE.map(function(t,k){return '<li'+(k%3===1?' class="pisca"':'')+' style="--c:'+COR[k%8]+';--r:'+[-1.5,1,0,-1,1.5,0,-1,1][k%8]+'deg;--p:'+(30+(k*37)%60)+';animation-delay:'+(k*.7)+'s"><b>'+esc(t.rotulo)+'</b><span>'+esc(t.linha)+'</span><i></i></li>'}).join('');
  if(!TE.length)ul.hidden=true;
  if(mon)foto=CC.imagem_1200||CC.imagem;
  if(foto){var f=$('#cripta-foto');f.hidden=false;f.style.backgroundImage='url("'+foto+'")'}
  function montarMonitores(){
    var palco=$('#cripta-palco'),cena=$('#cp-cena'),ler=$('#cp-leitura'),AV=D.avanco||{},ordT=TE.map(function(t,k){return k}).sort(function(a,b){return TE[b].rotulo.length-TE[a].rotulo.length}),
      ordM=MON.map(function(m,k){return k}).sort(function(a,b){return MON[b].w-MON[a].w}),par=[];
    ordT.forEach(function(t,j){par[t]=MON[ordM[j]]});
    var TEMA={'REDE':/rede|dois jogadores|servidor|partida em/i,'MAPA':/Praga|cidade|ruas|relevo|prédio|lugares/i,'COMBATE':/corpo a corpo|tiro|defesa|ragdoll|aparar|postura|arma/i,
      'ÁUDIO':/falas|voz|rádio|ERDOP|folclore|som/i,'ARTE':/catedral|materia|estátua|3D|marcas|rosto|corpo final|retrato|guarda-roupa|acabamento/i,'IA':/bots|cerco|Inquisição|caçador/i,
      'CINEMÁTICA':/cinemática|planos|vídeo/i,'HUD':/HUD|interface|mock-up/i};
    palco.classList.add('mon');sec.classList.add('cc-foto');
    var zoom=document.createElement('div');zoom.className='cp-zoom';
    zoom.innerHTML='<img src="'+esc(CC.imagem)+'" alt="" loading="lazy" decoding="async"><span class="cp-luz"></span><span class="cp-veu"></span><span class="cp-varre"></span>'+
      TE.map(function(t,k){var m=par[k];return '<span class="cp-marca" aria-hidden="true" style="--x:'+m.x+';--y:'+m.y+';--w:'+m.w+';--h:'+m.h+';--c:'+COR[k%8]+'">'+(k+1)+'</span>'}).join('');
    cena.insertBefore(zoom,ul);zoom.appendChild(ul);
    ul.innerHTML=TE.map(function(t,k){var m=par[k],ry=((m.x+m.w/2)-50)*-.16;
      return '<li'+(k%3===1?' class="pisca"':'')+' style="--c:'+COR[k%8]+';--x:'+m.x+';--y:'+m.y+';--w:'+m.w+';--h:'+m.h+';--ry:'+ry.toFixed(1)+'deg;--p:'+(30+(k*37)%60)+';animation-delay:'+(k*.7)+'s">'+
        '<button type="button" class="cp-mon" data-k="'+k+'" data-n="'+(k+1)+'" aria-label="Tela '+(k+1)+', '+esc(t.rotulo)+': '+esc(t.linha)+'. Ampliar a tela"><b>'+esc(t.rotulo)+'</b><span>'+esc(t.linha)+'</span><i></i></button></li>'}).join('');
    /* até 700 px a lista sai da foto e fica empilhada logo abaixo dela; acima disso volta para dentro dos monitores */
    var mq=window.matchMedia('(max-width:700px)'),aberta=-1,volta=null;
    function lugar(){fechar(true);if(mq.matches){if(ul.parentNode!==palco)palco.appendChild(ul)}else if(ul.parentNode!==zoom)zoom.appendChild(ul)}
    if(mq.addEventListener)mq.addEventListener('change',lugar);else if(mq.addListener)mq.addListener(lugar);lugar();
    function conteudo(k){
      var t=TE[k],re=TEMA[t.rotulo]||new RegExp(t.rotulo,'i'),fe=(AV.feito||[]).filter(function(f){return re.test(f.titulo+' '+f.texto)}),as=(AV.a_seguir||[]).filter(function(a){return re.test(a)});
      return '<p class="cp-cab"><span>Tela '+(k+1)+' · '+esc(t.rotulo)+'</span><button type="button" class="cp-fechar">Voltar à cripta ✕</button></p><h3>'+esc(t.linha)+'</h3>'+
        (fe.length?'<p class="cp-sub">Feito</p><ul>'+fe.map(function(f){return '<li><time>'+esc(data(f.data))+'</time> · <b>'+esc(f.titulo)+'</b>. '+esc(f.texto)+'</li>'}).join('')+'</ul>':'')+
        (as.length?'<p class="cp-sub">A seguir</p><ul>'+as.map(function(a){return '<li class="w">'+esc(a)+'</li>'}).join('')+'</ul>':'')+
        (fe.length||as.length?'':'<p>Sem registro ligado a esta tela no diário do projeto.</p>');
    }
    function abrir(k,botao){
      var m=par[k],W=cena.clientWidth,H=cena.clientHeight;if(!W||!H)return;aberta=k;volta=botao;
      var mw=m.w/100*W,mh=m.h/100*H,z=mq.matches?Math.min(W*.8/mw,H*.8/mh,4):Math.min(W*.66/mw,H*.66/mh,5),cx=(m.x+m.w/2)/100*W,cy=(m.y+m.h/2)/100*H;
      zoom.style.transform='translate('+(W/2-cx*z).toFixed(1)+'px,'+(H/2-cy*z).toFixed(1)+'px) scale('+z.toFixed(3)+')';
      palco.classList.add('zoom');$$('li',ul).forEach(function(li,j){li.classList.toggle('atual',j===k)});
      ler.style.setProperty('--c',COR[k%8]);ler.innerHTML=conteudo(k);ler.hidden=false;
      if(!mq.matches){var lw=Math.max(mw*z,Math.min(W*.9,420)),lh=Math.max(mh*z,Math.min(H*.9,300));ler.style.cssText+=';left:'+((W-lw)/2)+'px;top:'+((H-lh)/2)+'px;width:'+lw+'px;height:'+lh+'px'}
      else{ler.style.left=ler.style.top=ler.style.width=ler.style.height='';palco.scrollIntoView({block:'start',behavior:CALMO?'auto':'smooth'})}
      requestAnimationFrame(function(){ler.classList.add('on')});
      ler.setAttribute('aria-label','Tela '+(k+1)+' ampliada: '+TE[k].rotulo);ler.focus({preventScroll:!mq.matches});
      if(!CALMO&&Som.ping)Som.ping(false);
    }
    function fechar(quieto){
      if(aberta<0)return;aberta=-1;zoom.style.transform='';palco.classList.remove('zoom');ler.classList.remove('on');ler.hidden=true;ler.innerHTML='';
      $$('li',ul).forEach(function(li){li.classList.remove('atual')});
      if(!quieto&&volta)volta.focus({preventScroll:true});volta=null;
    }
    ul.addEventListener('click',function(e){var b=e.target.closest('.cp-mon');if(!b)return;var k=+b.getAttribute('data-k');if(aberta===k)fechar();else abrir(k,b)});
    ler.addEventListener('click',function(e){if(e.target.closest('.cp-fechar'))fechar()});
    cena.addEventListener('click',function(e){if(aberta>=0&&!e.target.closest('.cp-mon'))fechar()});
    palco.addEventListener('keydown',function(e){if(e.key==='Escape'&&aberta>=0){e.stopPropagation();fechar()}});
    window.addEventListener('resize',function(){if(aberta>=0)fechar(true)});
    return true;
  }
  var x=cv.getContext('2d'),W=0,H=0,fundo=document.createElement('canvas'),fx=fundo.getContext('2d'),cabos=[],leds=[],vis=false,rodando=false;
  function rnd(s){var v=Math.sin(s*127.1+311.7)*43758.5453;return v-Math.floor(v)}
  function montar(){
    var b=sec.getBoundingClientRect();W=Math.round(b.width);H=Math.round(b.height);if(!W||!H)return;
    cv.width=fundo.width=W;cv.height=fundo.height=H;cabos=[];leds=[];fx.clearRect(0,0,W,H);
    var nA=Math.max(3,Math.round(W/300)),lw=W/nA,chao=H*.94;
    if(!foto){
      var g=fx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#07080b');g.addColorStop(.5,'#0b0d12');g.addColorStop(1,'#050506');fx.fillStyle=g;fx.fillRect(0,0,W,H);
      /* arcos ogivais em duas fileiras: a de trás mais clara e menor, para dar fundo */
      [[.62,.16,'rgba(110,130,165,.13)'],[1,.04,'rgba(150,170,205,.2)']].forEach(function(F,camada){
        for(var k=-1;k<=nA;k++){var x0=k*lw+(camada?0:lw/2),w=lw,topo=H*F[1],base=chao,alt=(base-topo)*F[0],y0=base-alt,pico=y0-w*.62;
          fx.strokeStyle=F[2];fx.lineWidth=camada?5:3;fx.beginPath();fx.moveTo(x0,base);fx.lineTo(x0,y0);fx.quadraticCurveTo(x0+w*.04,pico+w*.24,x0+w/2,pico);fx.quadraticCurveTo(x0+w*.96,pico+w*.24,x0+w,y0);fx.lineTo(x0+w,base);fx.stroke();
          fx.lineWidth=1.2;fx.beginPath();fx.moveTo(x0+w*.1,base);fx.lineTo(x0+w*.1,y0+w*.04);fx.quadraticCurveTo(x0+w*.14,pico+w*.32,x0+w/2,pico+w*.12);fx.quadraticCurveTo(x0+w*.86,pico+w*.32,x0+w*.9,y0+w*.04);fx.lineTo(x0+w*.9,base);fx.stroke();
          if(camada){fx.fillStyle='rgba(20,24,34,.9)';fx.fillRect(x0-9,y0-6,18,base-y0+6);fx.fillStyle='rgba(150,170,205,.16)';fx.fillRect(x0-12,y0-10,24,6)}
        }});
      /* estantes de servidor entre as colunas, com monitores acesos por cima */
      for(var k=0;k<nA;k++){var rx=k*lw+lw*.2,rw=lw*.6,rh=H*(.2+.16*rnd(k+3)),ry=chao-rh;
        fx.fillStyle='#0a0c11';fx.fillRect(rx,ry,rw,rh);fx.strokeStyle='rgba(150,170,205,.2)';fx.lineWidth=1;fx.strokeRect(rx+.5,ry+.5,rw-1,rh-1);
        for(var yy=ry+8;yy<chao-10;yy+=13){fx.fillStyle='rgba(150,170,205,.07)';fx.fillRect(rx+6,yy,rw-12,8);for(var q=0;q<5;q++)leds.push([rx+12+q*9,yy+4,rnd(k*31+yy+q)])}
        var nm=2+Math.floor(rnd(k+9)*2);for(var m=0;m<nm;m++){var mw=rw/nm-8,mh=mw*.68,mx=rx+4+m*(mw+8),my=ry-mh-6,c=COR[(k+m)%8];
          fx.fillStyle='#07090c';fx.fillRect(mx-3,my-3,mw+6,mh+6);var gm=fx.createLinearGradient(0,my,0,my+mh);gm.addColorStop(0,c);gm.addColorStop(1,'#04060a');fx.globalAlpha=.34;fx.fillStyle=gm;fx.fillRect(mx,my,mw,mh);fx.globalAlpha=.6;fx.fillStyle=c;
          for(var l=0;l<5;l++)fx.fillRect(mx+5,my+6+l*(mh-12)/5,(mw-10)*(.3+.6*rnd(k*7+m*3+l)),2);fx.globalAlpha=1}
      }
      var gc=fx.createLinearGradient(0,chao,0,H);gc.addColorStop(0,'rgba(57,208,224,.1)');gc.addColorStop(1,'rgba(0,0,0,0)');fx.fillStyle=gc;fx.fillRect(0,chao,W,H-chao);
    }
    /* os cabos: dos monitores da bancada e das estantes até o terminal, e guirlandas penduradas da abóbada */
    var tr=$('#term').getBoundingClientRect(),ty=tr.top-b.top,tcx=tr.left-b.left+tr.width/2;
    $$('li',ul).forEach(function(li,k){var r=li.getBoundingClientRect(),ax=r.left-b.left+r.width/2,ay=r.bottom-b.top,bx=tr.left-b.left+tr.width*(.08+.84*(k+.5)/Math.max(1,TE.length));
      if(ty>ay)cabos.push([ax,ay,ax,ay+(ty-ay)*.9,bx,ay+(ty-ay)*.1,bx,ty,COR[k%8]])});
    for(var k=0;k<nA+1;k++){var ax=k*lw,bx=(k+1)*lw,y=H*(.05+.05*rnd(k)),cai=H*(.07+.07*rnd(k+5));cabos.push([ax,y,ax+lw*.3,y+cai,bx-lw*.3,y+cai,bx,H*(.05+.05*rnd(k+1)),COR[(k*3)%8]])}
    for(var k=0;k<nA;k++){var sx=k*lw+lw*.5,sy=chao-H*.1;cabos.push([sx,sy,sx,chao+10,tcx+(sx-tcx)*.5,H-6,tcx,tr.bottom-b.top,COR[(k*5+2)%8]])}
    fx.lineWidth=1.4;cabos.forEach(function(c){fx.strokeStyle='rgba(155,185,222,.22)';fx.beginPath();fx.moveTo(c[0],c[1]);fx.bezierCurveTo(c[2],c[3],c[4],c[5],c[6],c[7]);fx.stroke()});
    desenhar(0);
  }
  function ponto(c,t){var u=1-t;return [u*u*u*c[0]+3*u*u*t*c[2]+3*u*t*t*c[4]+t*t*t*c[6],u*u*u*c[1]+3*u*u*t*c[3]+3*u*t*t*c[5]+t*t*t*c[7]]}
  function desenhar(t){
    x.clearRect(0,0,W,H);x.drawImage(fundo,0,0);var s=t/1000;
    leds.forEach(function(l){var on=Math.sin(s*(1.5+l[2]*5)+l[2]*40)>.2;x.fillStyle=on?(l[2]>.8?'#ff2d3a':l[2]>.4?'#63e08c':'#39d0e0'):'rgba(150,170,205,.12)';x.fillRect(l[0],l[1],3,2)});
    cabos.forEach(function(c,k){for(var j=0;j<2;j++){var tt=((s*(.16+.05*(k%4))+k*.37+j*.5)%1),p=ponto(c,tt);x.fillStyle=c[8];x.shadowColor=c[8];x.shadowBlur=12;x.beginPath();x.arc(p[0],p[1],2.4,0,7);x.fill()}});x.shadowBlur=0;
  }
  function laco(t){desenhar(t);if(vis&&!document.hidden)requestAnimationFrame(laco);else rodando=false}
  naTela(sec,function(v){vis=v;if(v&&!CALMO&&!rodando){rodando=true;requestAnimationFrame(laco)}},'200px');
  var tR=0;window.addEventListener('resize',function(){clearTimeout(tR);tR=setTimeout(montar,200)});
  montar();window.addEventListener('load',montar);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(montar);
  new ResizeObserver(function(){clearTimeout(tR);tR=setTimeout(montar,200)}).observe(sec);
}

/* ---------- 11 · a carta fechada (foto do envelope com lacre em sangue): a rolagem aproxima, o clique rompe e abre a carta antiga ---------- */
function abrirCarta(D,S){
  var LE=D.lista_de_espera||{},CV=LE.convite||{},EN=CV.envelope||{},AB=CV.aberto||{},CT=((LE.rodada4||{}).carta)||{},IM=S.convite||{},carta=$('#carta');
  if(EN.remetente)$('.ct-rem',carta).textContent=EN.remetente;
  if(EN.destinatario)$('.ct-dest',carta).textContent=EN.destinatario;
  if(EN.linha_de_fora)$('.ct-fora',carta).textContent=EN.linha_de_fora;
  if(EN.acao)$('#carta-acao').textContent=EN.acao;
  /* o envelope em camadas da mesma foto: corpo, remendo de papel sob o lacre, interior, a carta (presa na boca do envelope), a aba e o lacre */
  if(IM.envelope){var ie='<img src="'+esc(IM.envelope)+'" alt="" loading="lazy">';carta.classList.add('foto');
    carta.insertAdjacentHTML('beforeend','<span class="cf-env" aria-hidden="true">'+ie+'<span class="cf-remendo"></span><span class="cf-dentro"></span>'+
      '<span class="cf-boca"><span class="cf-folha"><i></i></span></span><span class="cf-aba">'+ie+'<span class="cf-remendo"></span></span><span class="cf-lacre">'+ie+'</span></span><span class="cf-b"></span>')}
  /* a carta aberta: papel antigo. Com a foto (site.json -> convite.carta) ela vira o fundo; sem ela, o pergaminho é desenhado em CSS */
  if(IM.carta){var pg=$('#convite');pg.classList.add('foto');pg.style.backgroundImage='url("'+IM.carta+'")'}
  if(CT.cabecalho)$('#pg-cab').textContent=CT.cabecalho;
  if(CT.saudacao)$('#c-tit').textContent=CT.saudacao;
  if((CT.corpo||[]).length)$('#pg-corpo').innerHTML=CT.corpo.map(function(t){return '<p>'+esc(t)+'</p>'}).join('');else if(AB.texto)$('#pg-corpo').innerHTML='<p>'+esc(AB.texto)+'</p>';
  if(CT.fecho)$('#pg-fecho').textContent=CT.fecho;if(CT.assinatura)$('#pg-ass').textContent=CT.assinatura;$('#pg-ps').textContent=CT.pos_escrito||'';
  if(AB.compartilhar)$('#p-abrir').textContent=AB.compartilhar;
  if(AB.botao&&JogoDados.ativo())$('#f-enviar').textContent=AB.botao;
  fluxo($('#lista .flx'),function(p){carta.style.setProperty('--p',clamp(p/.72,0,1).toFixed(3))});
  carta.addEventListener('click',function(){
    if(carta.classList.contains('rompe'))return;carta.classList.add('rompe');
    /* papel: o lacre estala, a aba vira e a carta desliza (WebAudio do módulo Som; mudo se o site estiver mudo) */
    var foto=carta.classList.contains('foto');
    if(!CALMO){Som.papel(.5,.18);setTimeout(function(){Som.papel(1,.5)},320);setTimeout(function(){Som.papel(.8,.45)},860)}
    setTimeout(function(){Modal.abrir('#m-convite',carta,{aoFechar:function(){carta.classList.remove('rompe')}})},CALMO?0:(foto?1580:820));
  });
}

/* ---------- a chamada à caçada: depois de aceitar o convite, um vídeo curto em tela cheia que não dá para pular nem fechar até o fim.
   Se o navegador barrar o som, toca mudo com o botão "ligar o som". Vídeo com erro ou movimento reduzido: o fechar já vem liberado ---------- */
function abrirChamada(D){
  var m=$('#m-chamada'),v=$('#ch-video'),fim=$('#ch-fim'),somBt=$('#ch-som'),livre=true,guarda=0;
  var txt=((((D.lista_de_espera||{}).rodada4||{}).depois_de_enviar)||{}).texto_final;if(txt)$('#ch-txt').textContent=txt;
  function soltar(){clearTimeout(guarda);livre=true;somBt.hidden=true;fim.hidden=false;$('#ch-fechar').focus({preventScroll:true})}
  v.addEventListener('timeupdate',function(){if(v.duration)$('#ch-prog').style.setProperty('--p',(v.currentTime/v.duration).toFixed(3))});
  v.addEventListener('ended',soltar);v.addEventListener('error',soltar);
  somBt.addEventListener('click',function(){v.muted=false;somBt.hidden=true});
  $('#ch-fechar').addEventListener('click',function(){Modal.fechar(m)});
  return function(gatilho){
    fim.hidden=true;somBt.hidden=true;$('#ch-prog').style.setProperty('--p',0);
    Modal.abrir(m,gatilho,{preso:function(){return !livre},
      aoAbrir:function(){
        if(CALMO){soltar();return}
        livre=false;if(!v.getAttribute('src'))v.src='media/chamada.mp4';v.currentTime=0;v.muted=false;
        var p=v.play();if(p&&p.catch)p.catch(function(){v.muted=true;somBt.hidden=false;var q=v.play();if(q&&q.catch)q.catch(soltar)});
        guarda=setTimeout(soltar,45000); /* nunca prende ninguém: se o vídeo emperrar, o fechar aparece */
      },
      aoFechar:function(){clearTimeout(guarda);v.pause();livre=true}});
  };
}

/* ---------- 10 · avanço: o log da Unreal, com o Krysa falando por cima ---------- */
function abrirLog(D,S){
  var LG=((D.avanco||{}).log)||{},tela=$('#term-tela'),filtros=$('#term-filtros'),falaEl=$('#krysa-fala'),falas=LG.krysa||[];
  var krysa=((((D.clas||{}).tregua||{}).moradores)||[]).filter(function(m){return m.id==='krysa'})[0]||{};
  $('#krysa-img').src=(S.closes||{}).krysa||krysa.rosto||'';
  $('#atualizado').textContent=data(D.atualizado_em);
  var linhas=(LG.linhas||[]).map(function(t){var m=/^\[(\d{4}\.\d\d\.\d\d-\d\d\.\d\d\.\d\d)[^\]]*\]\[[^\]]*\](\w+):\s*(\w+):\s*(.*)$/.exec(t);return m?{q:m[1],cat:m[2],nivel:m[3],msg:m[4]}:{q:'',cat:'Log',nivel:'Display',msg:t}});
  if(!linhas.length){$('#term').hidden=true;return}
  var cats=[];linhas.forEach(function(l){if(cats.indexOf(l.cat)<0)cats.push(l.cat)});
  filtros.innerHTML=['Tudo'].concat(cats).concat(['Warning']).map(function(c,k){return '<button type="button" aria-pressed="'+(k===0)+'" data-c="'+esc(c)+'">'+esc(c==='Warning'?'⚠ a seguir':c)+'</button>'}).join('');
  function html(l,texto){return '<time>['+esc(l.q)+']</time> <b>'+esc(l.cat)+'</b>: '+esc(l.nivel)+': '+esc(texto==null?l.msg:texto)}
  function p(l){var e=document.createElement('p');if(/warn/i.test(l.nivel))e.className='w';return e}
  var relogio=null,filtro='Tudo',digitou=false;
  function passa(l){return filtro==='Tudo'||(filtro==='Warning'?/warn/i.test(l.nivel):l.cat===filtro)}
  function tudo(){cancelAnimationFrame(relogio);tela.innerHTML='';linhas.filter(passa).forEach(function(l){var e=p(l);e.innerHTML=html(l);tela.appendChild(e)});tela.scrollTop=tela.scrollHeight}
  function digitar(){
    digitou=true;tela.innerHTML='';var i=0,c=0,el=null;
    (function passo(){
      if(i>=linhas.length){if(el)el.classList.remove('cur');return}
      var l=linhas[i];if(!el){el=p(l);el.classList.add('cur');tela.appendChild(el)}
      c+=5;el.innerHTML=html(l,l.msg.slice(0,c));tela.scrollTop=tela.scrollHeight;
      if(c>=l.msg.length){el.classList.remove('cur');el=null;c=0;i++}
      relogio=requestAnimationFrame(passo);
    })();
  }
  filtros.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;filtro=b.getAttribute('data-c');$$('button',filtros).forEach(function(o){o.setAttribute('aria-pressed',o===b?'true':'false')});tudo()});
  var kf=0;falaEl.textContent=falas.length?(CALMO?falas[falas.length-1]:falas[0]):'';
  if(CALMO){tudo();tela.scrollTop=0;return}
  tudo();tela.scrollTop=0;
  naTela($('#term'),function(v){if(v&&!digitou)digitar()},'-20% 0px');
  if(falas.length>1) setInterval(function(){if(document.hidden||!digitou||kf>=falas.length-1)return;kf++;falaEl.textContent=falas[kf]},5200);
}

/* ---------- montagem a partir dos dados ---------- */
function montar(D,S,M,AR,MO,X){
  $$('[data-t]').forEach(function(el){var v=pega(D,el.getAttribute('data-t'));if(v!=null)el.textContent=v});

  abrirCine(D);abrirSangue();

  abrirRevoada(D);abrirCria(D,S);abrirCampanha(D,X);
  abrirRessonancia(D,S);
  abrirBar(D,S);
  abrirEmJogo(D,S);abrirInquisicao(S);

  // cidade
  var CI=D.cidade||{};
  $('#obra').innerHTML=(CI.construcao||[]).map(function(o){return '<li><div><b>'+esc(o.titulo)+'</b>'+esc(o.texto)+'</div></li>'}).join('');
  $('#cidade-num').innerHTML=(CI.numeros||[]).map(function(n){return '<li><b>'+esc(n.valor)+'</b><span class="mono">'+esc(n.legenda)+'</span></li>'}).join('');
  $('#elenco').innerHTML=(CI.personagens_dos_contos||[]).map(function(p){return '<li><img src="'+esc(p.imagem)+'" alt="Retrato de '+esc(p.nome)+'" loading="lazy"><div><b>'+esc(p.nome)+'</b><span>'+esc(p.papel)+'</span></div></li>'}).join('');
  if(S.telhados){var t1=$('.telhados img');t1.setAttribute('data-jogo',t1.getAttribute('src'));t1.src=S.telhados} /* data-jogo: o quadro do jogo continua sendo o "em jogo" do modal do lugar */
  var est=abrirEstatuas(S.estatuas_3d||[],M||{});
  abrirSala(D,S,M||{},MO,{peca:abrirPecas(D,MO,S,est),jornal:abrirJornal(D,S,X),fone:abrirFone(D,S,(X||{}).faq)});
  $('#creditos').textContent='Estátuas reconstruídas em 3D a partir de fotos públicas. '+(CI.estatuas||[]).filter(function(e){return e.credito&&/^Foto/.test(e.credito)}).map(function(e){return e.nome+': '+e.credito.replace(/^Foto-base: /,'').replace(/ \(.*\)$/,'')}).join(' · ')+'.';

  abrirArmas(AR,D);
  abrirLoja(MO,S,D);
  abrirPasse(D,S);
  abrirRanking((X||{}).rank);
  abrirBanda(D,S);abrirCarta(D,S);Chamada=abrirChamada(D);
  abrirLog(D,S);abrirCripta(D,S);
  $('#topo-volta').addEventListener('click',function(e){e.preventDefault();window.scrollTo({top:0,behavior:CALMO?'auto':'smooth'});var a=$('.marca-topo');if(a)a.focus({preventScroll:true})});
  movimento();
  DZ.depois(D,S,AR,MO,X);
  RC.iniciar(D,S,AR,MO,X);
}

/* ---------- rodada 11 · menu por grupos (dropdown / gaveta), transições entre assuntos e revelação dos blocos ---------- */
/* o tema da travessia que o menu toca antes de cada tópico: é a mesma arte da transição que antecede o assunto na rolagem */
var TEMA_TZ={'bl-triade':'sonar','bl-tregua':'boot','loja-real':'vitrine',bandas:'dial',abertura:'alfinete',cinematica:'alfinete',sentidos:'sonar',armas:'lamina',custom:'lamina',clas:'nave',cidade:'alfinete',sala:'alfinete',subsolo:'alfinete',elenco:'alfinete',
  loja:'vitrine',passe:'vitrine',patente:'vitrine',carro:'dial','banda-fim':'dial',avanco:'boot',term:'boot',lista:'lacre'};
var Revela={esconder:function(){},mostrar:function(){}},REV_SEGURA=false; /* enquanto o véu do menu cobre a tela, a revelação espera */
function menuGrupos(){
  var nav=$('#trilho');if(!nav)return;
  var raiz=document.documentElement,bts=$$('.tr-bt',nav),gav=$('#topo-menu'),fundo=$('#tr-fundo'),aberto=null,mexeu=false;
  var LARGO=window.matchMedia('(min-width:1100px)');
  function drop(b){var id=b.getAttribute('aria-controls');return id?document.getElementById(id):null}
  function links(d){return $$('a',d)}
  function fechar(foco){if(!aberto)return;var b=aberto;aberto=null;b.setAttribute('aria-expanded','false');var d=drop(b);if(d)d.hidden=true;if(foco)b.focus()}
  function abrir(b,foco){if(aberto&&aberto!==b)fechar();var d=drop(b);if(!d)return;aberto=b;b.setAttribute('aria-expanded','true');d.hidden=false;
    if(foco){var l=links(d),k=foco==='fim'?l.length-1:0;if(l[k])l[k].focus()}}
  function gaveta(sim,foco){if(!gav)return;raiz.classList.toggle('menu-aberto',sim);gav.setAttribute('aria-expanded',sim?'true':'false');
    gav.setAttribute('aria-label',sim?'Fechar o menu de seções':'Abrir o menu de seções');if(fundo)fundo.hidden=!sim;
    if(sim){var at=bts.filter(function(b){return b.getAttribute('aria-current')==='true'})[0]||bts[0];setTimeout(function(){at.focus()},30)}
    else{fechar();if(foco)gav.focus()}}
  function alvoDe(href){var id=(href||'').replace(/^#/,'');return id?document.getElementById(id):null}
  function ir(alvo){if(!alvo)return;fechar();if(raiz.classList.contains('menu-aberto'))gaveta(false);navegar(alvo)}
  bts.forEach(function(b,i){
    b.addEventListener('click',function(){if(drop(b)){if(aberto===b)fechar();else abrir(b)}else ir(alvoDe(b.getAttribute('data-alvo')))});
    b.addEventListener('keydown',function(e){var k=e.key,n=null;
      if(k==='ArrowDown')n=bts[(i+1)%bts.length];else if(k==='ArrowUp')n=bts[(i-1+bts.length)%bts.length];
      else if(k==='Home')n=bts[0];else if(k==='End')n=bts[bts.length-1];
      else if(k==='ArrowRight'&&drop(b)){e.preventDefault();abrir(b,'ini');return}
      else if(k==='Escape'){if(aberto){e.preventDefault();fechar(true)}else if(raiz.classList.contains('menu-aberto')){e.preventDefault();gaveta(false,true)}return}
      if(n){e.preventDefault();if(aberto&&aberto!==n)fechar();n.focus()}});
  });
  $$('.tr-drop',nav).forEach(function(d){var b=$('[aria-controls="'+d.id+'"]',nav);
    d.addEventListener('keydown',function(e){var l=links(d),i=l.indexOf(document.activeElement),k=e.key,n=null;
      if(k==='ArrowDown')n=l[(i+1)%l.length];else if(k==='ArrowUp')n=l[(i-1+l.length)%l.length];else if(k==='Home')n=l[0];else if(k==='End')n=l[l.length-1];
      else if(k==='ArrowLeft'||k==='Escape'){e.preventDefault();fechar(true);return}
      if(n){e.preventDefault();n.focus()}});
    links(d).forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();ir(alvoDe(a.getAttribute('href')))})});
    if(b)b.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'&&aberto===b){e.preventDefault();fechar()}});
  });
  if(gav)gav.addEventListener('click',function(){gaveta(!raiz.classList.contains('menu-aberto'))});
  if(fundo)fundo.addEventListener('click',function(){gaveta(false,true)});
  document.addEventListener('pointerdown',function(e){if(aberto&&!aberto.parentNode.contains(e.target))fechar();
    if(raiz.classList.contains('menu-aberto')&&!nav.contains(e.target)&&!(gav&&gav.contains(e.target))&&e.target!==fundo)gaveta(false)});
  nav.addEventListener('focusout',function(e){var r=e.relatedTarget;if(!r)return;
    if(aberto&&!aberto.parentNode.contains(r))fechar();
    if(raiz.classList.contains('menu-aberto')&&!nav.contains(r)&&r!==gav)gaveta(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&raiz.classList.contains('menu-aberto')&&!nav.contains(document.activeElement))gaveta(false,true)});
  (LARGO.addEventListener?LARGO.addEventListener('change',function(){gaveta(false)}):0);
  /* tópico e grupo ativos acompanham a rolagem: vale o último alvo cujo topo passou de 45 % da altura da tela */
  var marcas=[];
  bts.forEach(function(b){var d=drop(b);if(d)links(d).forEach(function(a){var t=alvoDe(a.getAttribute('href'));if(t)marcas.push({t:t,a:a,b:b})});
    else{var t=alvoDe(b.getAttribute('data-alvo'));if(t)marcas.push({t:t,a:null,b:b})}});
  var pend=false,atual=null;
  function ativo(){pend=false;var lim=window.innerHeight*.45,mel=null,topo=-1e9;
    marcas.forEach(function(m){if(!m.t.getClientRects().length||m.t.closest('.dz-fora'))return;var y=m.t.getBoundingClientRect().top;if(y<=lim&&y>=topo){topo=y;mel=m}}); /* alvo escondido (gaveta recolhida) não conta */
    if(!mel)mel=marcas[0];if(mel===atual)return;atual=mel;
    bts.forEach(function(b){b.setAttribute('aria-current',b===mel.b?'true':'false')});
    marcas.forEach(function(m){if(m.a){if(m===mel)m.a.setAttribute('aria-current','true');else m.a.removeAttribute('aria-current')}})}
  window.addEventListener('scroll',function(){mexeu=true;if(!pend){pend=true;requestAnimationFrame(ativo)}},{passive:true});
  window.addEventListener('resize',function(){if(!pend){pend=true;requestAnimationFrame(ativo)}});ativo();
  /* endereço com #: os dados chegam depois da âncora nativa e mudam as alturas; se o visitante ainda não rolou, corrige uma vez */
  var h=location.hash&&alvoDe(location.hash);
  if(h){var corrige=function(){if(!mexeu&&h.getBoundingClientRect().top!==0){if(!DZ.ir(h))h.scrollIntoView({block:'start'})}mexeu=false};
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){requestAnimationFrame(corrige)});
    window.addEventListener('load',function(){requestAnimationFrame(corrige)})}
}
/* a travessia do menu: véu em tela cheia com a arte do assunto, salto no meio, e o bloco se revela depois */
function navegar(alvo){
  var id=alvo.id;try{history.replaceState(null,'','#'+id)}catch(e){}
  if(id==='custom'){var al=$('#a-alca');if(al&&al.getAttribute('aria-expanded')==='false')al.click()}
  var sec=alvo.closest('section')||alvo;
  function pular(){if(!DZ.ir(alvo))alvo.scrollIntoView({behavior:'auto',block:'start'})}
  function focar(){if(!alvo.hasAttribute('tabindex')){alvo.setAttribute('tabindex','-1');alvo.setAttribute('data-foco-nav','')}try{alvo.focus({preventScroll:true})}catch(e){}}
  var voo=$('#tz-voo');
  if(CALMO||!voo){pular();focar();return}
  var tema=TEMA_TZ[id]||'veu',fonte=tema!=='veu'?$('.tz[data-tz="'+tema+'"] .tz-arte'):null;
  voo.innerHTML=fonte?fonte.outerHTML.replace(/ id="[^"]*"/g,''):''; /* os gradientes continuam pela referência ao original */
  voo.setAttribute('data-tz',tema);voo.hidden=false;voo.style.opacity=0;
  Revela.esconder(sec);REV_SEGURA=true;
  var t0=performance.now(),D=1150,pulou=false;
  function passo(t){var k=Math.min(1,(t-t0)/D),op=k<.28?k/.28:k>.74?(1-k)/.26:1;
    voo.style.opacity=op.toFixed(3);voo.style.setProperty('--p',Math.min(1,k/.7).toFixed(3));
    if(!pulou&&k>=.42){pulou=true;pular()}
    if(k<1)requestAnimationFrame(passo);else{voo.hidden=true;voo.innerHTML='';REV_SEGURA=false;Revela.mostrar(sec);focar()}}
  requestAnimationFrame(passo);
}
/* transições na rolagem: --p vai de 0 (o topo da faixa entra por baixo) a 1 (a faixa já está no meio da tela); voltando, desfaz */
function transicoes(){
  var tzs=$$('.tz');if(!tzs.length||CALMO)return;
  document.documentElement.classList.add('tz-on');
  var vis=[],pend=false;
  function medir(lista){pend=false;var h=window.innerHeight;(lista||vis).forEach(function(el){var r=el.getBoundingClientRect(),p=clamp((h-r.top)/(h*.55+r.height*.5),0,1);
    if(Math.abs(p-(el._p==null?-1:el._p))>.002){el._p=p;el.style.setProperty('--p',p.toFixed(3))}})}
  if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){var k=vis.indexOf(e.target);
      if(e.isIntersecting&&k<0)vis.push(e.target);else if(!e.isIntersecting&&k>=0)vis.splice(k,1)});medir(tzs)},{rootMargin:'15% 0px'});
    tzs.forEach(function(t){io.observe(t)})}
  else vis=tzs.slice();
  window.addEventListener('scroll',function(){if(!pend&&vis.length){pend=true;requestAnimationFrame(function(){medir()})}},{passive:true});
  window.addEventListener('resize',function(){medir(tzs)});
  medir(tzs);
}
/* revelação: em cada bloco, título e objeto principal entram primeiro; texto e comandos vêm em cascata. Só opacidade e translate;
   o HTML continua inteiro para leitor de tela e sem JS. Elemento com opacidade ou translate próprios só recebe a parte que não briga. */
function revelar(){
  if(CALMO||!('IntersectionObserver' in window))return;
  var B=[['#cria',['.cria-rosto','.cria-txt .rot','.cria-txt blockquote','.cria-txt .txt']],['#leis',['article']],['#campanha',['#atos']],
    ['#armas > .env',[':scope > .rot',':scope > .tit','.a-cena',':scope > .txt','.a-minis']],
    ['#clas',['.env .rot','.env .tit','#clas-sub']], /* o bar tem a entrada própria dos moradores (.chegou) */
    ['#cidade .capa .env',['.rot','.tit']],['#cidade .obra',['.lead','#cidade-num','#obra']],['#subsolo',[':scope > div']],['#elenco',['li']],['.telhados',['figure']],
    ['#loja .lj-cab',['.rot','.tit','.txt']],['#loja .lj-regra',[':scope > *']],
    ['#passe > .env',[':scope > .rot','#passe-nome','.ps-o','.ps-oque','.ps-rec','.ps-linha','.ps-tudo']],
    ['#patente .env',[':scope > .rot',':scope > .tit','.rk-escada','.rk-top5','#rk-tudo']],
    ['#banda-fim',['.b-grade','#b-fotos']],
    ['#avanco > .env',[':scope > .rot',':scope > .tit','#cripta-palco','#term','.rodape']]];
  var blocos=[];
  B.forEach(function(d){var c=$(d[0]);if(!c)return;var els=[];
    d[1].forEach(function(s){$$(s,c).forEach(function(e){if(els.indexOf(e)<0)els.push(e)})});
    els=els.filter(function(e){var cs=getComputedStyle(e);if(cs.opacity!=='1'||!e.getClientRects().length)return false;e._soOp=cs.translate&&cs.translate!=='none';e.setAttribute('data-rvl','');return true});
    if(els.length)blocos.push({c:c,els:els,visto:false})});
  if(!blocos.length)return;
  document.documentElement.classList.add('rvl-on');
  function mostrar(b){if(b.visto)return;b.visto=true;
    b.els.forEach(function(e,i){e.classList.add('rvl-ok');
      var de=e._soOp?[{opacity:0},{opacity:1}]:[{opacity:0,translate:'0 26px'},{opacity:1,translate:'0 0'}];
      try{e.animate(de,{duration:760,delay:Math.min(i,6)*110,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'})}catch(x){}})}
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(!en.isIntersecting||REV_SEGURA)return;blocos.forEach(function(b){if(b.c===en.target)mostrar(b)})})},{rootMargin:'0px 0px -10% 0px'});
  blocos.forEach(function(b){io.observe(b.c)});
  Revela={
    esconder:function(sec){blocos.forEach(function(b){if(sec.contains(b.c)){b.visto=false;b.els.forEach(function(e){e.getAnimations&&e.getAnimations().forEach(function(a){a.cancel()});e.classList.remove('rvl-ok')})}})},
    mostrar:function(sec){var h=window.innerHeight;blocos.forEach(function(b){if(!sec.contains(b.c)||b.visto)return;var r=b.c.getBoundingClientRect();if(r.top<h*.9&&r.bottom>0)mostrar(b)})}
  };
  /* rede de segurança: nada fica invisível se o observador falhar (aba em segundo plano, impressão) */
  window.addEventListener('beforeprint',function(){blocos.forEach(mostrar)});
}

/* ---------- movimento ligado à rolagem (sempre a partir do estado visível) ---------- */
function movimento(){
  if(CALMO){var fa=document.getElementById('fumaca-anim');if(fa)fa.parentNode.removeChild(fa)}
  menuGrupos();transicoes();revelar();
  if(!TEM_GSAP||CALMO) return;
  /* rodada 11: imagens preguiçosas mudam a altura das seções; o ScrollTrigger remede depois que elas chegam (agrupado) */
  var tRef=0;document.addEventListener('load',function(e){if(e.target&&e.target.tagName==='IMG'){clearTimeout(tRef);tRef=setTimeout(function(){ScrollTrigger.refresh()},350)}},true);
  $$('[data-par]').forEach(function(im){gsap.fromTo(im,{yPercent:-5},{yPercent:5,ease:'none',scrollTrigger:{trigger:im.parentNode,start:'top bottom',end:'bottom top',scrub:true}})});
  $$('.picho').forEach(function(p){gsap.fromTo(p,{yPercent:-12},{yPercent:22,ease:'none',scrollTrigger:{trigger:p.parentNode,start:'top bottom',end:'bottom top',scrub:true}})});
  window.addEventListener('load',function(){ScrollTrigger.refresh()});
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){ScrollTrigger.refresh()});
}

/* ---------- 06/12 · DZ: o slider de abertura (tarjas vermelhas), as cascatas (amarelas), o cadastro em destaque (verde)
   e os blocos novos. Nada daqui refaz o que existia: os slides SÃO as seções antigas, e os ganchos sec._dz só trocam a fonte
   do avanço (da rolagem da janela para o próprio slide). Fora de html.preso (celular, tela baixa, movimento reduzido) não há
   slider: os cinco blocos ficam empilhados e tudo se comporta como antes. ---------- */
/* DZX: ganchos internos que precisam existir antes de o DZ ser devolvido */
var DZX={};
var DZ=(function(){
  var raiz=document.documentElement,dz=null,palco=null,slides=[],N=0,ON=false;
  var HOLD=1,TRANS=.6;            /* telas de rolagem por slide e por travessia */
  var at=0,tr=0,curso=0;
  var P={praga:0,ceu:0,carro:0};  /* avanços tocados pelo slide: a construção da maquete, a descida do céu, a câmera do carro */
  var anims={},ocioAte=0,auto=true,rolagem=null,explora=false,pronto=false,radioTopo=false;
  var MAIS={}; /* 19/12 (home em dois sliders): nao ha' mais sub aba embaixo de slide; tudo tem slide proprio ou abre por dentro (RC.interior) */
  function agora(){return performance.now()}
  function vh(){return window.innerHeight}
  function topoDz(){return dz.getBoundingClientRect().top+window.scrollY}
  /* 19/12 (UX): a CORTINA. Sangue, clas e campanha moram no meio do slider e sobem por cima do palco preso, como uma cortina: o jogador
     entende o jogo (o que e', onde, como se joga, quem ele e') antes de ver armas, passe e loja. O palco troca de slide enquanto esta' coberto.
     MC = primeiro slide depois da cortina; W = onde ela comeca dentro do #dz; G = altura dela (muda quando uma cascata abre). */
  var ct=null,MC=0;
  function cor(){if(!ct||!ON)return null;var a=dz.getBoundingClientRect().top,r=ct.getBoundingClientRect();return {W:r.top-a,G:r.height}}
  function naCortina(){var c=cor();if(!c)return false;var s=window.scrollY-topoDz();return s>c.W-vh()*.5&&s<c.W+c.G-vh()*.5}
  function yVirtual(){var s=window.scrollY-topoDz(),v=vh(),c=cor();if(!c)return s/v;
    if(s<=c.W-v)return s/v;
    if(s<c.W+Math.max(0,c.G-v)/2)return (MC-1)*(HOLD+TRANS)+HOLD;
    return MC*(HOLD+TRANS)+Math.max(0,s-c.W-c.G)/v}
  function inicio(k){var c=cor();return topoDz()+(c&&k>=MC?c.W+c.G+(k-MC)*(HOLD+TRANS)*vh():k*(HOLD+TRANS)*vh())+2}
  function irCortina(fim){var c=cor();if(c)rolar(topoDz()+(fim?c.W+c.G-vh():c.W-($('.topo')||{offsetHeight:0}).offsetHeight),1100)}
  function suave(t){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2}
  function medirFluxos(){['#sala','#carro'].forEach(function(s){var e=$(s);if(e&&e._medir)e._medir()})}

  /* animação por tempo de um dos avanços (com a barra de tempo acompanhando) */
  function tocar(nome,ate,dur,fim){
    var de=P[nome],t0=agora();anims[nome]=t0;
    if(CALMO||dur<=0){P[nome]=ate;pintarTempos();medirFluxos();if(fim)fim();return}
    (function passo(t){if(anims[nome]!==t0)return;var k=clamp((t-t0)/dur,0,1);P[nome]=de+(ate-de)*suave(k);pintarTempos();medirFluxos();
      if(k<1)requestAnimationFrame(passo);else{delete anims[nome];if(fim)fim()}})(t0);
  }
  function pintarTempos(){
    var a=$('#pg-tempo input'),b=null;
    if(a&&document.activeElement!==a)a.value=Math.round(clamp(P.praga/.72,0,1)*1000);
    if(b&&document.activeElement!==b)b.value=Math.round(P.carro*1000);
    var c3=$('.cr-3d');if(c3){var pl=P.carro>=.995;if(pl!==c3.classList.contains('cr-plano'))c3.classList.toggle('cr-plano',pl)}
    var rp=$('#rd-paineis');if(rp){var o=1-clamp((P.carro-.6)/.12,0,1);rp.style.opacity=o.toFixed(3);rp.style.visibility=o<.02?'hidden':'visible'}
  }

  /* rolagem programada (setas, pontos, avanço automático): qualquer gesto do visitante a interrompe */
  function rolar(y,dur){
    var y0=window.scrollY,t0=agora();rolagem=t0;
    if(CALMO){window.scrollTo(0,y);rolagem=null;return}
    (function passo(t){if(rolagem!==t0)return;var k=clamp((t-t0)/dur,0,1);window.scrollTo(0,y0+(y-y0)*suave(k));if(k<1)requestAnimationFrame(passo);else rolagem=null})(t0);
  }
  function irSlide(k,rapido){k=(k+N)%N;if(!ON){slides[k].scrollIntoView({block:'start',behavior:CALMO?'auto':'smooth'});return}
    if(MC&&(naCortina()||(k<MC)!==(at<MC))){rolagem=null;window.scrollTo(0,inicio(k));return} /* atravessar a cortina rolando seria um borrao de tres secoes */
    var longe=Math.abs(k-at)>1||rapido;rolar(inicio(k),longe?900:1100)}

  function pintar(){
    if(!ON)return;
    var y=clamp(yVirtual(),0,curso),passo=HOLD+TRANS,k=Math.min(N-1,Math.floor(y/passo)),u=y-k*passo;
    var t=k<N-1&&u>HOLD?(u-HOLD)/TRANS:0,mudou=k!==at;
    at=k;tr=t;
    slides.forEach(function(s,i){
      var vis=i===k||(t>0&&i===k+1);
      s.classList.toggle('on',vis);s.classList.toggle('dz-fora',!vis||(i!==k&&t<.5)||(i===k&&t>=.5));
      if(!vis){s.style.transform='';s.style.opacity='';return}
      if(t<=0){s.style.transform='';s.style.opacity='';return}
      /* a travessia lateral: quem sai recua e gira para dentro; quem entra vem de lado, em perspectiva */
      var e=suave(t),x=i===k?-e*100:(1-e)*100,ry=i===k?e*16:-(1-e)*16,z=i===k?-e*220:-(1-e)*220;
      s.style.transform='translate3d('+x.toFixed(2)+'%,0,'+z.toFixed(0)+'px) rotateY('+ry.toFixed(2)+'deg)';
      s.style.opacity=(i===k?1-e*.55:.45+e*.55).toFixed(3);
    });
    var veu=$('#dz-veu');
    if(veu){if(t>0&&t<1){var tema=slides[k+1].getAttribute('data-tz');
        /* 19/12: a travessia entre slides e' um bando de morcegos que cobre a tela e revela a cena seguinte */
        var cb=veu.firstChild;if(!cb||cb.nodeName!=='CANVAS'){veu.innerHTML='';cb=document.createElement('canvas');veu.appendChild(cb)}veu.hidden=false;veu.style.opacity=1;if(typeof RC!=='undefined'&&RC.bando)RC.bando(cb,t);veu.style.setProperty('--p',t.toFixed(3))}
      else if(!veu.hidden){veu.hidden=true}}
    var fk=t>=.5?k+1:k,dk=fk<MC?0:1;raiz.setAttribute('data-deck',dk);
    $$('#dz-pontos button').forEach(function(b,i){b.hidden=(i<MC?0:1)!==dk;var s=i===fk;b.setAttribute('aria-selected',s?'true':'false');b.tabIndex=s?0:-1});
    var foco=t>=.5?k+1:k,nome=slides[foco].getAttribute('data-dz'),m=MAIS[nome],bt=$('#dz-mais');
    if(bt)bt.hidden=true; /* pedido de 12/12 (A4): o atalho de conteudo mora dentro do slide (.dz-atalho) */
    dz.setAttribute('data-at',nome);
    var pu=$('#dz-pular');if(pu){var ant=foco<MC||!MC;if(pintar._pu!==ant){pintar._pu=ant;pu.setAttribute('href',ant?'#noite':'#bl-tregua');pu.firstChild.textContent=ant?'como se joga ':'o convite '}}
    if(pintar._pg!==foco){pintar._pg=foco;if(pintar.paginas)pintar.paginas(foco)}
    if(mudou||pintar._nome!==nome){pintar._nome=nome;chegou(nome)}
  }
  /* o slide que chega toca a sua entrada (a maquete se constrói; a câmera se aproxima do carro) */
  function chegou(nome){
    if(!pronto)return;
    ocioAte=Math.max(ocioAte,agora()+(nome==='cine'?20000:nome==='praga'||nome==='radio'?13000:8500)); /* a previa da cinematica fica 20 s antes de o slider andar sozinho */
    /* pedido de 11/12 (A6): os textos da abertura so' aparecem depois de a cidade estar construida, em ordem de relevancia, sem acao do visitante */
    if(nome==='praga'&&!explora&&P.praga<.7)tocar('praga',.72,6500,revelarAbertura);else if(nome==='praga')revelarAbertura();
    if(nome==='radio'&&P.carro<.05)tocar('carro',.3,9000); /* 13/12: para com o carro no meio da rua e a catedral, o grafite e os cartazes a' vista */
    if(nome==='cine'&&DZX.cinePrevia)DZX.cinePrevia();
    var cf=$('.ci-filme');if(cf&&nome!=='cine'&&!cf.paused){cf.pause();console.info('[cinematica] saiu do slide: filme pausado em '+cf.currentTime.toFixed(1)+' s')}
    if(nome!=='praga'&&explora){explorar(false);console.info('[sala] saiu do slide 1 com a sala aberta: sala fechada, a maquete volta ao estado do pai')}
  }
  var orb={g:0,t:0,ts:0,z:0,zs:0};
  function revelarAbertura(){var sp=$('#dz-s-praga');if(sp&&sp.classList.contains('pg-espera')){sp.classList.remove('pg-espera');sp.classList.add('pg-pronta');
      console.info('[abertura] textos revelados com a maquete em '+P.praga.toFixed(2)+' (0.72 = cidade pronta)')}}
  function salaVer(){var o=DZ.sala;if(!o)return;var tudo=!ON; /* 19/12: explorar o mapa continua em projecao; a sala de modelos simples deu lugar ao slide da sala de operacoes */o.g.visible=tudo;
    /* referencia 1: no heroi a maquete flutua num fundo infinito, sem mesa: papeis, jornal e celular so voltam ao explorar a sala */
    if(o.m)o.m.children.forEach(function(c){if(/^(papeis|jornal|celular)$/.test(c.name)){if(c.userData.dzV===undefined)c.userData.dzV=c.visible;c.visible=tudo?c.userData.dzV:false}});
    if(typeof RC!=='undefined')RC.holo(!tudo);
    o.acordar()}
  function explorar(sim){
    /* pedido de 12/12 (B9): fechar a sala a partir do quadro ou do subsolo devolvia a maquete afundada na tela (a camera ficava na vista do filho).
       Ao fechar, a sala volta primeiro para a vista da maquete; ao abrir de novo, comeca sempre por ela. */
    (function(){var g=$('#mesa-geral'),sp=$('#dz-s-praga .sala-palco'),v=sp&&sp.getAttribute('data-vista');if(g&&v&&v!=='mesa'){g.click();console.info('[sala] '+(sim?'abrindo':'fechando')+' com a vista em "'+v+'": voltou para a maquete antes')}})();
    if(!sim&&typeof RC!=='undefined'&&RC.localFechar)RC.localFechar(1);
    explora=sim;salaVer();raiz.classList.toggle('dz-sala',!!sim);if(sim)salaCtl();if(salaCtl.camada)salaCtl.camada('cidade');var s=$('#dz-s-praga');s.classList.toggle('pg-explora',sim);$('#pg-voltar').hidden=!sim;$('#pg-explorar').hidden=sim;
    tocar('praga',sim?1:.72,sim?1500:1100);tocar('ceu',sim?1:0,sim?1500:1100);ocioAte=agora()+(sim?600000:9000);
  }

  /* pedido de 12/12 (B9, B10): a sala de operacoes e' o slider FILHO. Ao explorar, o controlador troca os slides pelas opcoes da sala
     (tudo o que antes pedia clique na cena) e ganha o botao de fechar, que devolve ao pai (a maquete). Sair do slide 1 tambem fecha a sala. */
  function salaCtl(){
    if(salaCtl.ok)return;var bs=$('.dz-base');if(!bs){console.warn('[sala] controlador da sala NAO montado: falta .dz-base');return}salaCtl.ok=true;
    var OP=[['cidade','Lugares'],['subsolo','Subsolo'],['torres','Torres']],g=document.createElement('div'),inf=$('#cidade-mais');
    g.className='dz-sala-ops';g.setAttribute('role','group');g.setAttribute('aria-label','Camadas do mapa de Praga');
    g.innerHTML='<button type="button" class="ds-fechar" data-ds="fechar" aria-label="Fechar o mapa e voltar à abertura"><i aria-hidden="true">&#8630;</i><span>Voltar</span></button><b class="mono">Mapa de Praga</b>'+
      OP.map(function(o,i){return '<button type="button" data-ds="'+o[0]+'" aria-pressed="'+(i?'false':'true')+'">'+o[1]+'</button>'}).join('');
    bs.appendChild(g);
    function camada(k){$('#dz-s-praga').setAttribute('data-camada',k);if(inf)inf.scrollTop=0;$$('[data-ds]',g).forEach(function(b){if(b.getAttribute('data-ds')!=='fechar')b.setAttribute('aria-pressed',b.getAttribute('data-ds')===k?'true':'false')});
      orb.t=0;orb.z=0;if(RC.camadaHolo)RC.camadaHolo(explora?k:'cidade');if(DZ.sala)DZ.sala.acordar();console.info('[mapa] camada '+k)}
    salaCtl.camada=camada;
    g.addEventListener('click',function(e){var b=e.target.closest('[data-ds]');if(!b)return;var k=b.getAttribute('data-ds');if(k==='fechar'){if(RC.localFechar&&RC.localFechar())return;explorar(false)}else{if(RC.localFechar)RC.localFechar(1);camada(k)}});
    window.addEventListener('keydown',function(e){if(e.key==='Escape'&&explora&&!$('.modal:not([hidden])')&&!$('.dt-zoom,.dz-int:not(.dz-fora)')){explorar(false)}});
    console.info('[mapa] controlador do mapa montado com '+$$('[data-ds]',g).length+' botoes')}

  /* ---------- referencia 7: os tres boxes sao uma sanfona. Um expande e mostra o seu painel; os outros recolhem e seguem clicaveis ---------- */
  var salaSom=null;
  /* ---------- catedral em wireframe na transicao dos clas (12/12 noite) ---------- */
  setTimeout(function(){var g=document.querySelector('.tz[data-tz="nave"] .tz-arcos');if(!g){console.warn('[catedral] NAO desenhada: falta .tz[data-tz="nave"] .tz-arcos');return}
    var P=[],T=[];function p(d,k,c){P.push('<path pathLength="1" style="--k:'+k+'"'+(c?' class="'+c+'"':'')+' d="'+d+'"/>')}
    function ogiva(x0,x1,yb,ya,alt){var m=(x0+x1)/2;return 'M'+x0+' '+yb+'V'+ya+'Q'+x0+' '+(ya-alt*.62)+' '+m+' '+(ya-alt)+'Q'+x1+' '+(ya-alt*.62)+' '+x1+' '+ya+'V'+yb}
    function circ(cx,cy,r){return 'M'+(cx-r)+' '+cy+'A'+r+' '+r+' 0 1 0 '+(cx+r)+' '+cy+'A'+r+' '+r+' 0 1 0 '+(cx-r)+' '+cy}
    function rot(x,y,s){T.push('<text x="'+x+'" y="'+y+'">'+s+'</text>')}
    var B=690;
    /* eixo e niveis de construcao */
    p('M800 20V'+B,0,'cw-eixo');[560,470,300,170].forEach(function(y){p('M90 '+y+'H1510',.3,'cw-eixo')});p('M60 '+B+'H1540',0);
    /* torres: corpo, cornijas, agulha, pinaculos e janelas em ogiva */
    [[560,680],[920,1040]].forEach(function(t,i){var a=t[0],b=t[1],m=(a+b)/2;
      p('M'+a+' '+B+'V250H'+b+'V'+B,.4+i*.1);[560,430,330].forEach(function(y){p('M'+a+' '+y+'H'+b,1,'cw-fino')});
      p('M'+a+' 250L'+m+' 34L'+b+' 250',1.4+i*.1);p('M'+m+' 34V250',1.6,'cw-fino');p('M'+(a+30)+' 250L'+m+' 34L'+(b-30)+' 250',1.6,'cw-fino');
      p('M'+a+' 250V205L'+(a+9)+' 180L'+(a+18)+' 205V250',1.8,'cw-fino');p('M'+b+' 250V205L'+(b-9)+' 180L'+(b-18)+' 205V250',1.8,'cw-fino');
      p(ogiva(a+22,m-6,548,480,44),2,'cw-fino');p(ogiva(m+6,b-22,548,480,44),2,'cw-fino');
      p(ogiva(a+36,b-36,420,362,26),2.2,'cw-fino');p(ogiva(a+40,b-40,322,280,22),2.4,'cw-fino');p(ogiva(a+34,b-34,B,610,36),2.2,'cw-fino')});
    /* corpo central: portal em tres arquivoltas, rosacea e frontao */
    p('M680 300L800 170L920 300',1.2);p(ogiva(726,874,B,560,110),1.6);p(ogiva(742,858,B,568,92),1.9,'cw-fino');p(ogiva(758,842,B,576,74),2.1,'cw-fino');p('M800 '+B+'V500',2.2,'cw-fino');
    p(circ(800,372,66),1.8);p(circ(800,372,50),2,'cw-fino');p(circ(800,372,16),2.2,'cw-fino');
    for(var q=0;q<12;q++){var a2=q*Math.PI/6;p('M'+(800+Math.cos(a2)*16).toFixed(1)+' '+(372+Math.sin(a2)*16).toFixed(1)+'L'+(800+Math.cos(a2)*66).toFixed(1)+' '+(372+Math.sin(a2)*66).toFixed(1),2.3,'cw-fino')}
    p('M680 470H920',1.4,'cw-fino');p(ogiva(770,830,292,240,30),2.4,'cw-fino');
    /* naves laterais, contrafortes e arcobotantes */
    [[-1,560],[1,1040]].forEach(function(s){var d=s[0],x=s[1],e=x+d*150,c=x+d*196;
      p('M'+x+' 470L'+e+' 520V'+B,1,'');p(ogiva(Math.min(x+d*28,x+d*122),Math.max(x+d*28,x+d*122),B,600,60),2.2,'cw-fino');
      p('M'+c+' '+B+'V430L'+(c+d*14)+' 380L'+(c+d*28)+' 430V'+B,1.5);p('M'+c+' 470Q'+(x+d*110)+' 380 '+x+' 340',2.4);p('M'+c+' 520Q'+(x+d*120)+' 440 '+x+' 430',2.6,'cw-fino');
      /* a nave em corte: quatro tramos com arcada, triforio, clerestorio e abobada de nervuras */
      var x0=c+d*40;for(var k=0;k<4;k++){var a3=x0+d*k*72,b3=a3+d*60,lo=Math.min(a3,b3),hi=Math.max(a3,b3),kk=2.6+k*.25;
        p(ogiva(lo,hi,B,590,56),kk,'cw-fundo');p('M'+lo+' 520H'+hi,kk,'cw-fundo');p(ogiva(lo+12,hi-12,512,476,24),kk+.2,'cw-fundo');
        p('M'+lo+' 440Q'+lo+' 400 '+hi+' 380M'+hi+' 440Q'+hi+' 400 '+lo+' 380',kk+.3,'cw-fundo')}
      p('M'+x0+' 380H'+(x0+d*276)+'M'+x0+' 440H'+(x0+d*276),3,'cw-fundo')});
    rot(1056,60,'agulha');rot(1056,240,'torre sul');rot(884,372,'ros\u00e1cea');rot(884,640,'portal');rot(1240,372,'arcobotante');rot(1300,470,'trif\u00f3rio');rot(1300,610,'arcada da nave');rot(96,160,'eixo \u00b7 n\u00edveis');
    g.innerHTML=P.join('')+'<g class="cw-rot">'+T.join('')+'</g>';
    var vl=g.parentNode.querySelector('.tz-velas');if(vl)vl.setAttribute('class','tz-velas cw-velas');
    console.info('[catedral] wireframe desenhado na transicao dos clas: '+g.querySelectorAll('path').length+' tracos e '+T.length+' legendas de arquitetura')},0);
  /* ---------- sistema matrix feito do log do projeto (12/12 noite) ---------- */
  setTimeout(function(){var z=document.querySelector('.tz[data-tz="boot"]'),arte=z&&z.querySelector('.tz-arte');if(!arte){console.warn('[matrix] NAO montado: falta .tz[data-tz="boot"] .tz-arte');return}
    var tt=document.getElementById('term-tela'),L=tt?[].slice.call(tt.children).map(function(e){return e.textContent}).filter(Boolean):[];
    if(!L.length){L=[].slice.call(z.querySelectorAll('.tz-term p')).map(function(e){return e.textContent});console.warn('[matrix] #term-tela sem linhas: usando as '+L.length+' linhas fixas da transicao')}
    /* 19/12 (UX): o dono apontou o log repetido (a faixa matrix em cima e o painel do Krysa embaixo). Agora e' um so': a chuva roda dentro do painel do log */
    var lar=document.querySelector('#bl-tregua .tg-log');z.classList.add('mx-fora');if(lar){z=lar;arte=lar;lar.classList.add('mx-log')}
    var cv=document.createElement('canvas');cv.className='mx-chuva';cv.setAttribute('aria-hidden','true');arte.insertBefore(cv,arte.firstChild);
    var real=!!(tt&&tt.children.length>5),cx=cv.getContext('2d'),W=0,H=0,C=[],FS=13,vivo=false,ult=0,q=0,term=z.querySelector('.tz-term'),rolo=0,quadros=0;
    function medir(){var d=Math.min(2,window.devicePixelRatio||1);W=z.clientWidth;H=z.clientHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);
      var n=Math.ceil(W/(FS+3));C=[];for(var i=0;i<n;i++)C.push({y:Math.random()*H*2-H,v:40+Math.random()*90,l:L[(i*7)%L.length],o:Math.floor(Math.random()*40)})}
    function passo(t){if(!vivo)return;requestAnimationFrame(passo);var dt=Math.min(.05,(t-ult)/1000||0);ult=t;quadros++;
      cx.globalCompositeOperation='destination-out';cx.fillStyle='rgba(0,0,0,.14)';cx.fillRect(0,0,W,H);cx.globalCompositeOperation='source-over';cx.font=FS+'px ui-monospace,Consolas,monospace';
      for(var i=0;i<C.length;i++){var c=C[i];c.y+=c.v*dt;var k=Math.floor(c.y/FS),ch=c.l.charAt((k+c.o)%c.l.length)||' ';
        cx.fillStyle='rgba(255,205,200,.95)';cx.fillText(ch,i*(FS+3),c.y);cx.fillStyle='rgba(255,70,80,.6)';cx.fillText(c.l.charAt((k+c.o+c.l.length-1)%c.l.length)||' ',i*(FS+3),c.y-FS);
        if(c.y>H+60){c.y=Math.random()*-200;c.l=L[Math.floor(Math.random()*L.length)];c.v=40+Math.random()*90}}
      /* o terminal do meio rola o log de verdade, linha a linha */
      if(term&&t-rolo>(CALMO?1600:520)){rolo=t;if(!real&&tt&&tt.children.length>5){real=true;L=[].slice.call(tt.children).map(function(e){return e.textContent}).filter(Boolean);console.info('[matrix] log do projeto carregado: '+L.length+' linhas reais passam a alimentar a chuva e o terminal')}var ps=term.querySelectorAll('p');for(var j=1;j<ps.length-1;j++)ps[j].textContent=j<ps.length-2?ps[j+1].textContent:L[q++%L.length]}}
    medir();window.addEventListener('resize',medir);
    if(CALMO){cx.font=FS+'px ui-monospace,Consolas,monospace';cx.fillStyle='rgba(255,70,80,.25)';for(var y=FS,n=0;y<H;y+=FS*1.5,n++)cx.fillText(L[n%L.length],12,y);console.info('[matrix] movimento reduzido: '+L.length+' linhas do log pintadas paradas');return}
    new IntersectionObserver(function(es){var on=es[0].isIntersecting;if(on&&!vivo){vivo=true;ult=performance.now();requestAnimationFrame(passo);
        console.info('[matrix] chuva ligada: '+C.length+' colunas feitas de '+L.length+' linhas do log do projeto, tela '+Math.round(W)+'x'+Math.round(H))}
      else if(!on&&vivo){vivo=false;console.info('[matrix] chuva desligada fora da tela apos '+quadros+' quadros')}},{threshold:.05}).observe(z)},0);
  /* ---------- modal do cla (12/12 noite; G8 e G9) ----------
     A ficha do bar vira um modal grande: o video do poder e' a peca principal e a grade "Em jogo" entra na janela do seu cla.
     A logica da ficha (abrirBar) continua a mesma; aqui so' se reorganiza o que ela escreve a cada abertura */
  function modalCla(){var H=document.documentElement,P=document.getElementById('ficha-m'),palco=document.getElementById('bar-palco'),ej=document.getElementById('em-jogo');
    if(!P||!palco||!ej){console.error('[cla] modal NAO montado: falta '+(P?'':'#ficha-m ')+(palco?'':'#bar-palco ')+(ej?'':'#em-jogo'));return}
    H.classList.add('cm-um');P.setAttribute('aria-modal','true');
    var veu=document.createElement('i');veu.className='cm-veu';document.body.appendChild(veu);document.body.appendChild(P);
    function q(s){return P.querySelector(s)}
    function cartao(nome){return [].slice.call(document.querySelectorAll('#ej-grade li')).filter(function(l){var h=l.querySelector('h3');return h&&h.textContent===nome})[0]}
    function caixa(c,filhos){var d=document.createElement('div');d.className=c;filhos.forEach(function(f){if(f)d.appendChild(f)});return d}
    function monta(){if(!P.firstChild||q('.cm-esq,.fp-esq'))return;
      var nome=q('.fm-topo h3').textContent,li=cartao(nome),par=li&&li.querySelector('.ej-par'),fo=document.createElement('section');
      fo.className='cm-formas';
      if(par){fo.innerHTML='<p class="mono">Em jogo · forma humana e forma bestial</p>';fo.appendChild(par.cloneNode(true));
        [].slice.call(fo.querySelectorAll('img')).forEach(function(i){i.loading='eager'});
        var l=document.createElement('p');l.className='mono cm-leg';l.textContent=li.querySelector('.ej-leg').textContent;fo.appendChild(l)}
      else fo.innerHTML='<p class="mono">Em jogo · forma humana e forma bestial</p><p class="mono cm-leg">captura em ajuste: entra aqui quando estiver aprovada</p>';
      var nav=document.createElement('div');nav.className='cm-nav';nav.innerHTML='<button type="button" data-d="-1">← Clã anterior</button><button type="button" data-d="1">Próximo clã →</button>';
      nav.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;e.stopPropagation();var d=b.getAttribute('data-d');var s=palco.querySelector('.bar-seta[data-d="'+d+'"]');if(s)s.click();
        var n=q('.cm-nav [data-d="'+d+'"]');if(n)n.focus({preventScroll:true})});
      var pod=q('.fm-poder'),dl=q('.dl'),det=[].slice.call(P.querySelectorAll('details')),topo=q('.fm-topo'),fala=q('blockquote'),curta=q('.fm-curta');
      if(RC.ficha)RC.ficha(P,{nome:nome,par:par,legenda:(fo.querySelector('.cm-leg')||{textContent:''}).textContent,topo:topo,fala:fala,curta:curta,det:det,poder:pod,passiva:dl,nav:nav});
      else{pod.insertBefore(q('.fm-video'),pod.firstChild);P.appendChild(caixa('cm-esq',[pod,dl,nav]));P.appendChild(caixa('cm-dir',[topo,fala,curta,fo].concat(det)))}
      var v=q('video'),falhou=false;v.addEventListener('error',function(){falhou=true;console.error('[cla] video do poder falhou: '+v.currentSrc)});
      setTimeout(function(){if(!P.contains(v)||!P.classList.contains('aberta'))return;var r=v.getBoundingClientRect(),m=P.getBoundingClientRect();
        console.info('[cla] '+nome+': video '+(falhou?'FALHOU':v.paused?'PARADO':'tocando')+' em '+Math.round(r.width)+'x'+Math.round(r.height)+' ('+Math.round(r.width/m.width*100)+'% da largura do modal), formas em jogo: '+fo.querySelectorAll('img').length)},1200)}
    new MutationObserver(monta).observe(P,{childList:true});
    new MutationObserver(function(){H.classList.toggle('cm-aberto',P.classList.contains('aberta'))}).observe(P,{attributes:true,attributeFilter:['class']});
    veu.addEventListener('click',function(){var f=q('.fm-fecha');if(f)f.click()});
    P.addEventListener('keydown',function(e){if(e.key!=='Tab')return;var f=[].slice.call(P.querySelectorAll('button,summary')).filter(function(x){return x.offsetParent});if(!f.length)return;
      var a=f[0],z=f[f.length-1];if(e.shiftKey&&(document.activeElement===a||document.activeElement===P)){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
    console.info('[cla] modal pronto: grade "Em jogo" '+(ej.offsetHeight===0?'fora da pagina, dentro da janela de cada cla':'AINDA VISIVEL na pagina'))}
  setTimeout(modalCla,0);
  /* ---------- um so' convite (12/12 noite) ---------- */
  setTimeout(function(){var H=document.documentElement,cv=document.querySelector('.tg-convite'),carta=document.getElementById('carta'),trio=document.querySelector('.tg-passar');
    if(!cv||!carta){console.warn('[convite] NAO unificado: '+(cv?'':'falta .tg-convite ')+(carta?'':'falta #carta'));return}
    H.classList.add('cv-um');var CH='bestial.convite.aberto';
    function abriu(como){if(H.classList.contains('cv-aberto'))return;H.classList.add('cv-aberto');try{localStorage.setItem(CH,'1')}catch(e){}
      console.info('[convite] lacre rompido ('+como+'): "Formar trio" '+(trio&&trio.offsetHeight>0?'visivel, '+trio.offsetHeight+' px':'NAO apareceu'))}
    try{if(localStorage.getItem(CH)==='1')abriu('ja\' aberto neste aparelho')}catch(e){}
    function romper(e){if(e)e.preventDefault();carta.click();setTimeout(function(){abriu('clique no convite')},400)}
    cv.addEventListener('click',function(e){if(e.target.closest('.tg-lacre,a[href="#lista"]'))romper(e)},true);
    /* todo link que levava 'a secao antiga leva agora ao convite unico */
    document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href="#lista"]');if(!a||cv.contains(a))return;e.preventDefault();e.stopPropagation();
      /* 19/12 (UX): um toque so'. De longe vai direto, de perto rola; quando a carta esta' na tela o lacre se rompe sozinho e o cadastro abre */
      if(document.documentElement.classList.contains('menu-aberto')){var bm=document.querySelector('.menu-bt,[aria-controls="menu"]');if(bm)bm.click()}
      var longe=Math.abs(cv.getBoundingClientRect().top)>innerHeight*1.5;rolagem=null;cv.scrollIntoView({block:'center',behavior:longe||CALMO?'auto':'smooth'});
      var q=0,iv=setInterval(function(){var r=cv.getBoundingClientRect(),na=r.top<innerHeight*.8&&r.bottom>innerHeight*.2;if(++q>25||q>2&&na){clearInterval(iv);if(na&&!document.querySelector('#m-convite:not([hidden])'))romper();else if(!na)cv.scrollIntoView({block:'center'})}},200);
      cv.classList.remove('cv-chama');void cv.offsetWidth;cv.classList.add('cv-chama');
      console.info('[convite] link "'+(a.textContent||'').trim().slice(0,40)+'" levou ao convite unico')},true);
    var l=document.getElementById('lista'),z=document.querySelector('.tz[data-tz="lacre"]');
    console.info('[convite] um so\' convite: secao antiga '+(l&&l.offsetHeight===0?'fora da pagina':'AINDA VISIVEL ('+(l?l.offsetHeight:'?')+' px)')+', transicao do envelope '+(z&&z.offsetHeight===0?'fora da pagina':'AINDA VISIVEL')+', Formar trio '+(trio&&trio.offsetHeight>0?'visivel':'escondido ate\' romper o lacre'))},0);
  /* ---------- cascatas ---------- */
  function refrescar(){try{if(window.ScrollTrigger)ScrollTrigger.refresh()}catch(e){}window.dispatchEvent(new Event('resize'));window.dispatchEvent(new Event('scroll'))}
  /* 19/12: cada cascata virou um INTERIOR (recria_home.js, RC.interior): as portas fecham, abrem, e o conteudo aparece por cima da pagina, que fica onde estava */
  function abrirDobra(id,alvoId,sem){
    if(id==='dobra-loja'){window.open('loja.html#jogo','_blank','noopener');return $('#loja-real')}
    if(id==='dobra-banda'){RC.bandaAbrir();return $('#m-banda')}
    var d=document.getElementById(id);if(!d)return null;
    RC.interior(d,(alvoId&&document.getElementById(alvoId))||null,sem);
    return d;
  }
  function fecharDobra(id){var d=document.getElementById(id);if(d&&!d.classList.contains('dz-fora'))RC.interiorFechar(d)}
  /* o menu e as âncoras passam por aqui antes de pular: abre a cascata ou troca o slide. Devolve true se já rolou. */
  function ir(alvo){
    if(!alvo)return false;
    if(alvo.id==='loja'||alvo.closest('#dobra-loja')){abrirDobra('dobra-loja');return true}
    if(alvo.closest('#dz-s-loja')){window.open('loja.html','_blank','noopener');return true}
    if(alvo.closest('#guardado')){alvo=$('#dz-s-elenco');if(RC.tregua)setTimeout(RC.tregua,300)}
    if(/^(bandas|banda-mais|banda-fim|dobra-banda)$/.test(alvo.id)||alvo.closest('#m-banda')){RC.bandaAbrir();return true}
    var d=alvo.closest('.dz-dobra');if(d){if(d.classList.contains('dz-fora'))abrirDobra(d.id,alvo.id,true);else RC.interiorIr(d,alvo);return true}
    if(RC.interiorTodos)RC.interiorTodos();
    var s=alvo.closest('.dz-slide');
    if(s&&ON){var k=slides.indexOf(s);rolagem=null;window.scrollTo(0,inicio(k));
      if((alvo.id==='sala'||alvo.closest('#cidade-mais'))&&!explora)explorar(true);
      if(alvo.closest('#cidade-mais')&&salaCtl.camada)salaCtl.camada(alvo.closest('.telhados')?'torres':'subsolo');
      if(alvo.closest('.ps-gaveta')&&DZX.passeGaveta)DZX.passeGaveta(true);
      if(alvo.id==='custom'||alvo.id==='abertura'||alvo.id==='cinematica'){if(explora&&s.id!=='dz-s-praga')explorar(false)}
      return true}
    return false;
  }

  /* ---------- a Ressonância pela tecla X: abre, toca sozinha e devolve o visitante aos cartões do inimigo e do celular ---------- */
  var resTocando=null;
  function abrirRes(){
    var sec=$('#sentidos');if(!sec)return;
    pulsoX();abrirDobra('dobra-sentidos','sentidos');
    if(!PRESO||CALMO)return;
    setTimeout(function(){var d=$('#dobra-sentidos');if(!d||d.classList.contains('dz-fora'))return;
      var topo=sec.offsetTop,fim=topo+sec.offsetHeight-vh(),t0=agora(),D=30000;resTocando=t0;
      (function passo(t){if(resTocando!==t0||d.classList.contains('dz-fora'))return;var k=clamp((t-t0)/D,0,1);d.scrollTop=topo+(fim-topo)*k;if(k<1)requestAnimationFrame(passo);else resTocando=null})(t0);
    },1500);
  }
  function pulsoX(){raiz.classList.remove('x-pulso');void raiz.offsetWidth;raiz.classList.add('x-pulso');clearTimeout(pulsoX.t);pulsoX.t=setTimeout(function(){raiz.classList.remove('x-pulso')},1400)}

  function antes(){
    dz=$('#dz');if(!dz)return;palco=$('#dz-palco');
    /* pedido de 11/12 (A1): a transicao da abertura deixa de ser meia duzia de linhas e passa a ser o mapa real de Hradcany em linhas
       (mapa_wireframe.py, dos mesmos dados da cidade do jogo), com a mira de uma arma travando no alvo, a vista da cidade no visor e um clarao rapido */
    (function(){var ar=$('.tz[data-tz="alfinete"] .tz-arte');if(!ar)return;
      var tr='';for(var i=0;i<36;i++){var a=i*10*Math.PI/180,r1=i%9?104:98;tr+='M'+(120+Math.cos(a)*r1).toFixed(1)+' '+(120+Math.sin(a)*r1).toFixed(1)+'L'+(120+Math.cos(a)*110).toFixed(1)+' '+(120+Math.sin(a)*110).toFixed(1)}
      ar.innerHTML='<div class="mw"><img class="mw-mapa" src="img/mapa_praga_linhas.svg" alt="" decoding="async"><i class="mw-varre"></i>'+
        '<div class="mw-mira"><i class="mw-vista"></i><svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="92"/><path d="'+tr+'"/><path class="f" d="M120 4V70M120 170V236M4 120H70M170 120H236"/><path d="M112 120H128M120 112V128"/><path class="c" d="M18 40V18H40M200 18H222V40M222 200V222H200M40 222H18V200"/></svg>'+
        '<p class="mw-rot"><b>Alvo marcado</b><span>Praha · Hradčany</span><small>50.0909 N · 14.4005 E</small></p></div><i class="mw-flash"></i></div>'})();
/* pedido de 12/12 (B3) a cinematica foi ao ultimo slide; 13/12 o dono pediu de volta: "deve ser o primeiro slide" */
    (function(){var c=$('#cinematica'),u=$('#dz-s-radio');if(!c||!u){console.warn('[cinematica] slide final NAO criado: falta '+(c?'o slide do radio':'a caixa #cinematica'));return}
      var s=document.createElement('div');s.className='dz-slide';s.id='dz-s-cine';s.setAttribute('data-dz','cine');s.setAttribute('data-rot','Cinemática');s.setAttribute('data-tz','dial');
      s.innerHTML='<div class="ci-fundo" aria-hidden="true"><img src="img/cine_relampago.jpg" alt="" loading="lazy"></div><div class="ci-meio"><p class="dz-moldura"><span>Primeira amostra</span><i></i><span>A cinemática de abertura</span></p></div>';
      $('#dz-s-praga').before(s);s.querySelector('.ci-meio').appendChild(c);
      /* 19/12 (UX): no celular e na tela em pe' a primeira coisa a ler e' o que e' o jogo; a cinematica vem logo abaixo */
      if(!PRESO){var pr=document.createElement('div');pr.className='ci-prom';pr.innerHTML='<p class="rot ci-rot">Um jogo do universo ERDOP</p><h1>Battle royale de vampiros em Praga</h1><p class="nf-meta"><span class="nf-novo">Fase alfa</span><span>PC</span><span>Solo, duo e trio</span></p><p>A noite nunca acaba. Escolha um clã, cace pelo sangue e seja o último de pé nos telhados de uma Praga sob lei marcial.</p>';var me=s.querySelector('.ci-meio');me.insertBefore(pr,me.firstChild)}
      console.info('[cinematica] caixa movida para o PRIMEIRO slide (#dz-s-cine, pedido de 13/12); slides agora: '+$$('.dz-slide',dz).length)})();
    slides=$$('.dz-slide',dz);N=slides.length;ct=$('#dz-cortina');MC=ct?slides.indexOf($('#dz-s-armas')):0;
    if(ct&&!PRESO)slides[MC].before(ct); /* sem slider a pagina e' uma pilha: a cortina entra no lugar dela na ordem de leitura */
    ON=PRESO;raiz.classList.add(ON?'dz-on':'dz-off');
    if(!ON){slides.forEach(function(s){s.classList.add('on')});return}
    /* pedido de 12/12 (tarde): a cinematica ocupa o slide inteiro. O video fica esmaecido ao fundo (so' o cartaz, o filme de 12 MB
       so' e' pedido no play); o play acende a cena e esconde titulo, botao e controlador; pausar ou acabar devolve tudo. */
    (function(){var s=$('#dz-s-cine'),bt=$('#cine-abrir'),fd=s&&$('.ci-fundo',s);if(!s||!bt||!fd){console.warn('[cinematica] tela cheia NAO montada: falta '+(!s?'o slide':!bt?'o botao #cine-abrir':'o fundo'));return}
      var v=document.createElement('video');v.className='ci-filme';v.preload='none';v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('aria-label','A cinemática de abertura');
      var cart=$('#cine-poster');v.poster=(cart&&cart.getAttribute('src'))||'media/cinematica_poster.jpg';fd.appendChild(v);s.classList.add('ci-cheio');
      var avisou=false,assistindo=false,fic=$('#cine-ficha');
      /* 13/12, palavras do dono: "botao de player tipo da netflix", "ja' inicia o video com opacidade e ao apertar play fica visivel" */
      var hero=document.createElement('div');hero.className='nf-hero';
      hero.innerHTML='<p class="nf-selo"><b>B</b> Um jogo do universo ERDOP</p><h1 class="nf-tit">Battle royale de vampiros em Praga</h1>'+
        '<p class="nf-meta"><span class="nf-novo">Fase alfa</span><span>PC</span><span>Solo, duo e trio</span></p>'+
        '<p class="nf-sinopse">A noite nunca acaba. Escolha um clã, cace pelo sangue e seja o último de pé nos telhados de uma Praga sob lei marcial.</p>'+
        '<div class="nf-bts"><button type="button" class="nf-assistir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>Assistir<small>'+esc((fic&&fic.textContent.trim())||'a cinemática')+'</small></button>'+
        '<a class="nf-lugar" href="#lista">Garanta seu lugar</a>'+
        '<button type="button" class="nf-info"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.2v.6"/></svg>Conhecer Praga</button></div>';
      $('.ci-meio',s).appendChild(hero);
      function fonte(){if(!v.getAttribute('src')){v.src='media/cinematica_previa.mp4'}}
      function estado(){var toca=assistindo&&!v.paused&&!v.ended;s.classList.toggle('ci-tocando',toca);raiz.classList.toggle('ci-play',toca);v.controls=toca}
      /* a previa: muda e em laco, esmaecida atras do texto, so' enquanto o slide da cinematica esta' na tela */
      function previa(){if(assistindo||CALMO||(navigator.connection&&navigator.connection.saveData))return;fonte();v.muted=true;v.loop=true;
        var p=v.play();if(p&&p.then)p.then(function(){console.info('[cinematica] previa muda tocando esmaecida (opacidade '+getComputedStyle(v).opacity+')')},function(er){console.warn('[cinematica] previa NAO tocou: '+(er&&er.name))})}
      /* 19/12: a cinematica abre num modal com X, Esc e clique fora; a previa muda do fundo para enquanto isso */
      function assistir(){var m=$('#m-cine'),f=$('#filme');v.pause();DZ.segurar(600000);
        Modal.abrir(m,$('.nf-assistir',hero),{aoAbrir:function(){if(!f.getAttribute('src'))f.src=window.__cineArq();f.currentTime=0;var p=f.play();if(p&&p.catch)p.catch(function(er){console.warn('[cinematica] o play NAO comecou: '+er.name)});console.info('[cinematica] aberta no modal')},
          aoFechar:function(){f.pause();previa();DZ.segurar(9000);console.info('[cinematica] modal fechado em '+f.currentTime.toFixed(1)+' s')}})}
      DZX.cinePrevia=previa;
      $('.nf-assistir',hero).addEventListener('click',assistir);
      $('.nf-info',hero).addEventListener('click',function(){irSlide(slides.indexOf(s)+1)});
      bt.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();assistir()},true);
      ['play','pause','ended'].forEach(function(n){v.addEventListener(n,estado)});
      v.addEventListener('pause',function(){if(assistindo&&!v.ended){assistindo=false;estado();console.info('[cinematica] pausado pelo visitante em '+v.currentTime.toFixed(1)+' s: volta o cartaz')}});
      v.addEventListener('playing',function(){if(!assistindo||avisou)return;avisou=true;var r=v.getBoundingClientRect();
        console.info('[cinematica] ASSISTINDO com som no slide inteiro: video '+v.videoWidth+'x'+v.videoHeight+', '+v.duration.toFixed(1)+' s, ocupa '+Math.round(r.width)+'x'+Math.round(r.height)+' px')});
      v.addEventListener('timeupdate',function(){if(assistindo)ocioAte=agora()+9000});
      v.addEventListener('ended',function(){assistindo=false;v.currentTime=0;estado();previa()});
      v.addEventListener('error',function(){console.warn('[cinematica] o video NAO carregou: '+v.getAttribute('src'))});
      console.info('[cinematica] primeiro slide estilo Netflix: previa muda esmaecida, "Assistir" acende e liga o som')})();
    /* referencia 1: horizonte do fundo infinito (foto real de Praga a noite, linha vermelha do gas, nevoa) atras da maquete */
    (function(){var sp=$('#dz-s-praga .sala-palco');if(!sp)return;var h=document.createElement('div');h.className='pg-horiz';h.setAttribute('aria-hidden','true');
      h.innerHTML='<i class="pg-foto"></i><i class="pg-nevoa a"></i><i class="pg-gas"></i><i class="pg-nevoa b"></i>';sp.insertBefore(h,sp.firstChild)})();
    $$('.dz-moldura').forEach(function(m){var o=document.createElement('b');o.className='orn';o.setAttribute('aria-hidden','true');m.appendChild(o)});
    /* referencia 3: o seletor de acabamento desce para baixo da arma; a coluna da direita vira a comparacao de atributos */
    (function(){var cu=$('#custom'),pa=$('#a-palco'),mais=$('#dz-s-armas .a-mais');if(cu&&pa){pa.after(cu);cu.classList.remove('ag-bloco')}if(mais)mais.open=true})();
    (function(){var sp=$('#dz-s-praga');if(sp&&!CALMO){sp.classList.add('pg-espera');setTimeout(revelarAbertura,16000);
      /* 19/12 (UX): quem chega ao slide le o texto em 1,5 s, com a maquete pronta ou nao */
      var n=0,iv=setInterval(function(){if(!sp.classList.contains('pg-espera')){clearInterval(iv);return}n=$('#dz').dataset.at==='praga'?n+1:0;if(n>=5){clearInterval(iv);revelarAbertura()}},300)}})();
    curso=N*HOLD+(N-1)*TRANS;dz.style.setProperty('--dz-telas',(curso+1).toFixed(2));
    if(MC){raiz.classList.add('dz-cort');dz.style.setProperty('--ct-a',((MC-1)*(HOLD+TRANS)+HOLD).toFixed(2));dz.style.setProperty('--ct-d',((N-MC-1)*(HOLD+TRANS)+HOLD+1).toFixed(2));
      if(window.ResizeObserver)new ResizeObserver(function(){pintar()}).observe(ct);
      console.info('[cortina] entre "'+slides[MC-1].getAttribute('data-rot')+'" e "'+slides[MC].getAttribute('data-rot')+'": '+[].slice.call(ct.children).filter(function(e){return e.offsetHeight>0}).length+' blocos, '+Math.round(ct.offsetHeight)+' px')}
    var sala=$('#sala'),carro=$('#carro'),ab=$('#abertura');
    if(sala)sala._dz=function(){return P.praga};
    if(carro)carro._dz=function(){return P.carro};
    if(ab)ab._dz=function(){return P.ceu};
    slides.forEach(function(s,i){s.classList.toggle('on',i===0);s.classList.toggle('dz-fora',i!==0)});
    (function(){var bs=$('.dz-base'),pp=$('#dz-pontos'),a=$('#dz-ant'),d=$('#dz-prox');if(bs&&pp&&a&&d){bs.insertBefore(a,pp);pp.after(d)}})();
    /* pedido de 12/12 (A4): no controlador ficam so' pausa, anterior, slides, proximo e pular; o atalho de cada slide vai para junto do conteudo */
    (function(){var n=0;slides.forEach(function(s){var m=MAIS[s.getAttribute('data-dz')];if(!m)return;var b=document.createElement('button');b.type='button';b.className='dz-atalho';
        b.setAttribute('data-dz-abre',m[0]);b.setAttribute('data-dz-alvo',m[1]);b.innerHTML='<span>'+esc(m[2])+'</span><i aria-hidden="true">&#8595;</i>';s.appendChild(b);n++});
      console.info('[controlador] '+n+' atalhos de conteudo movidos para dentro dos slides; no controlador: pausa, anterior, slides, proximo, pular')})();
    /* pedido de 12/12 (A9): a atendente volta como balao fixo em todos os slides (sai de dentro da loja, que fica invisivel fora da vez) */
    (function(){var a=$('#atd-bt');if(!a){console.warn('[atendente] botao #atd-bt nao existe: balao fixo NAO ligado');return}document.body.appendChild(a);a.classList.add('atd-fixa');
      window.dispatchEvent(new Event('scroll'));console.info('[atendente] balao fixo ligado no slider; visivel='+a.classList.contains('on'))})();
    /* pedido de 12/12 (B1): os morcegos saem da lua e voam ate' o titulo do jogo, crescendo no caminho. Camada 2D por cima da cena:
       o ceu 3D fica atras da foto do horizonte e os dele saiam apagados. Para fora do slide 1, na sala de operacoes e com a aba escondida. */
    (function(){var sp=$('#dz-s-praga'),lg=$('#abertura .copy .logo');if(!sp||!lg){console.warn('[morcegos] revoada NAO ligada: falta '+(sp?'o titulo (.logo)':'o slide 1'));return}
      var cv=document.createElement('canvas');cv.className='pg-revoada';cv.setAttribute('aria-hidden','true');sp.appendChild(cv);
      var x=cv.getContext('2d'),NB=30,B=[],W=0,H=0,dpr=1,t0=0,vistos=0,avisou=false;
      for(var i=0;i<NB;i++)B.push({f:Math.random(),v:.045+Math.random()*.035,a:Math.random(),b:Math.random(),c:Math.random(),bate:9+Math.random()*6});
      function medir(){dpr=Math.min(2,window.devicePixelRatio||1);W=sp.clientWidth;H=sp.clientHeight;cv.width=W*dpr;cv.height=H*dpr}
      function asa(s,f){x.beginPath();x.moveTo(0,-.1*s);for(var k=-1;k<=1;k+=2){x.moveTo(0,-.12*s);
          x.quadraticCurveTo(k*.3*s,-.5*s*f-.08*s,k*s,-.34*s*f);x.quadraticCurveTo(k*.8*s,-.04*s*f,k*.7*s,.14*s);x.quadraticCurveTo(k*.58*s,-.02*s,k*.44*s,.2*s);
          x.quadraticCurveTo(k*.3*s,.02*s,k*.14*s,.24*s);x.lineTo(0,.3*s)}
        x.fill();x.beginPath();x.ellipse(0,.04*s,.09*s,.2*s,0,0,6.283);x.fill()}
      function quadro(ms){requestAnimationFrame(quadro);
        var vivo=sp.classList.contains('on')&&!explora&&!document.hidden;if(!vivo){if(cv._sujo){x.clearRect(0,0,cv.width,cv.height);cv._sujo=false}return}
        if(sp.clientWidth!==W||sp.clientHeight!==H)medir();
        var L=(typeof RC!=='undefined'&&RC.lua)||window.__dzLua,JN=typeof RC!=='undefined'&&RC.janelas,rs=sp.getBoundingClientRect(),rl=lg.getBoundingClientRect();if(!L||!rl.width)return;
        var t=CALMO?7.3:ms/1000,lx=L[0]*W,ly=L[1]*H,lr=Math.max(30,L[2]*H),tx=rl.left-rs.left+rl.width*.5,ty=rl.top-rs.top+rl.height*.45;
        x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);cv._sujo=true;vistos=0;
        for(var i=0;i<NB;i++){var m=B[i],u=(t*m.v+m.f)%1,v=1-u,
            jn=JN&&i%2?JN[i%JN.length]:null,ax=(jn?jn[0]*W:lx)+(m.a-.5)*lr*1.3,ay=(jn?jn[1]*H:ly)+(m.b-.5)*lr*1.1,sol=JN&&i%3,bx=sol?(m.c<.5?-.06*W:1.06*W)+(m.a-.5)*W*.2:tx+(m.c-.5)*rl.width*.9,by=sol?H*(.02+.5*m.a):ty+(m.a-.5)*rl.height*.7,
            cx=(ax+bx)*.5+(m.b-.5)*W*.22,cy=Math.min(ay,by)-H*(.06+.2*m.c),
            px=v*v*ax+2*v*u*cx+u*u*bx+Math.sin(t*1.3+m.a*40)*8,py=v*v*ay+2*v*u*cy+u*u*by+Math.cos(t*1.1+m.b*40)*6,
            dx=2*v*(cx-ax)+2*u*(bx-cx),dy=2*v*(cy-ay)+2*u*(by-cy),
            s=(5+34*u*u)*(.7+.6*m.c),al=Math.min(1,u/.07)*Math.min(1,(1-u)/.12);
          if(al<=.01)continue;vistos++;
          x.save();x.translate(px,py);x.rotate(Math.atan2(dy,dx)*.22+(dx<0?.0:0));x.globalAlpha=al;
          x.shadowColor='rgba(239,30,45,'+(.25+.5*u).toFixed(2)+')';x.shadowBlur=4+10*u;x.fillStyle='#070405';asa(s,Math.sin(t*m.bate+m.f*30));x.restore()}
        if(!avisou&&vistos){avisou=true;console.info('[morcegos] revoada no ar: '+vistos+' de '+NB+' desenhados, da lua ('+Math.round(lx)+','+Math.round(ly)+') ao titulo ('+Math.round(tx)+','+Math.round(ty)+') px')}}
      medir();requestAnimationFrame(quadro)})();
    /* as setas laterais e a atendente moram no <body>: fora do slider (pagina abaixo) as setas somem e a atendente desce para o canto */
    (function(){var ult=null;function ver(){var r=dz.getBoundingClientRect(),m=window.innerHeight*.5,den=r.top<m&&r.bottom>m&&!naCortina();if(den!==ult){ult=den;raiz.classList.toggle('dz-dentro',den)}}
      window.addEventListener('scroll',ver,{passive:true});window.addEventListener('resize',ver);setInterval(ver,1500);ver()})();
    /* pedido de 12/12 (A5): revista digital. O slide aberto e' a pagina; os outros ficam recolhidos como lombadas, os anteriores
       na esquerda e os seguintes na direita. Parar o mouse numa lombada abre aquela pagina (clique abre na hora). */
    (function(){var L=22,ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X'],cx=document.createElement('div');cx.className='dz-pgs';cx.setAttribute('role','group');cx.setAttribute('aria-label','Páginas do site, recolhidas nas laterais');
      cx.innerHTML=slides.map(function(s,i){var rot=s.getAttribute('data-rot')||'',h=$('h1,h2',s),t=h?h.textContent.replace(/\s+/g,' ').trim():'';
        return '<button type="button" class="dz-pg" data-k="'+i+'" aria-label="Abrir a página '+(i<MC?i+1:i-MC+1)+' de '+(i<MC?MC:N-MC)+': '+esc(rot)+'"><i>'+ROM[i<MC?i:i-MC]+'</i><b>'+esc(rot)+'</b>'+
          '<span class="dz-pg-mais" aria-hidden="true"><u class="dz-pg-img"></u><small>'+(i<MC?'A cidade':'O jogador')+' · '+(i<MC?i+1:i-MC+1)+' de '+(i<MC?MC:N-MC)+'</small><strong>'+esc(rot)+'</strong>'+(t&&t.toLowerCase()!==rot.toLowerCase()?'<em>'+esc(t.slice(0,90))+'</em>':'')+'</span></button>'}).join('');
      document.body.appendChild(cx);
      var bs=$$('.dz-pg',cx),espera=0,trava=0,avisou=false;
      pintar.paginas=function(foco){var e=0,d=0,A=foco<MC?0:MC,Z=foco<MC?MC:N;
        bs.forEach(function(b,i){var esq=i<foco,at2=i===foco;if(i<A||i>=Z){b.hidden=true;return}b.hidden=at2;b.classList.toggle('e',esq);b.classList.toggle('d',!esq&&!at2);
          b.style.left=esq?'calc(var(--pg-base,56px) + '+((i-A)*L)+'px)':'';b.style.right=!esq&&!at2?((Z-1-i)*L)+'px':'';if(esq)e++;else if(!at2)d++});
        raiz.style.setProperty('--pg-e',(e*L)+'px');raiz.style.setProperty('--pg-d',(d*L)+'px');
        if(!avisou){avisou=true;console.info('[paginas] revista montada: '+N+' paginas, '+e+' recolhidas na esquerda e '+d+' na direita, lombada de '+L+' px')}};
      function abrir(b,como){var k=+b.getAttribute('data-k');clearTimeout(espera);trava=agora()+1400;gesto();irSlide(k,true);b.blur();
        console.info('[paginas] pagina '+(k+1)+' aberta por '+como)}
      cx.addEventListener('click',function(e){var b=e.target.closest('.dz-pg');if(b)abrir(b,'clique')});
      /* so' o mouse em movimento arma a abertura: a lombada que se rearruma debaixo do cursor parado nao dispara outra troca */
      /* pedido de 12/12 (noite): sensibilidade. Quem mexe o mouse sobre a lombada esta' vendo a imagem: cada movimento recomeca a
         contagem. A pagina so' troca com o mouse PARADO por PARADO ms, com um fio que enche para avisar, e a troca e' a lenta */
      var PARADO=CALMO?2400:1600,desarmes=0;
      /* 12/12 noite: o botao fixo do topo so' aparece depois de pular a abertura (fora do slider); o CSS esconde, aqui fica a prova */
      (function(){var c=$('#tp-cta'),antes=null;if(!c)return;setInterval(function(){var ve=getComputedStyle(c).visibility!=='hidden';if(ve!==antes){antes=ve;
        console.info('[topo] botao "Garanta seu lugar" '+(ve?'VISIVEL':'escondido')+' (abertura '+(raiz.classList.contains('dz-dentro')?'na tela':'ja\' passou')+')')}},1200)})();
      function desarmar(){clearTimeout(espera);if(cx._arm){cx._arm.classList.remove('armando');cx._arm=null}}
      cx.style.setProperty('--pg-parado',PARADO+'ms');
      cx.addEventListener('mousemove',function(e){var b=e.target.closest('.dz-pg');if(!b||agora()<trava)return;
        var mv=Math.abs(e.clientX-(cx._x||0))+Math.abs(e.clientY-(cx._y||0));if(b===cx._arm&&mv<3)return;
        if(b===cx._arm)desarmes++;cx._x=e.clientX;cx._y=e.clientY;desarmar();cx._arm=b;void b.offsetWidth;b.classList.add('armando');var t0=agora();
        espera=setTimeout(function(){if(cx._arm===b&&b.matches(':hover')){var k=+b.getAttribute('data-k');b.classList.remove('armando');cx._arm=null;trava=agora()+1800;gesto();irSlide(k,false);b.blur();
            console.info('[paginas] pagina '+(k+1)+' aberta apos '+Math.round(agora()-t0)+' ms de mouse parado na lombada (transicao lenta; '+desarmes+' recomecos por movimento ate\' aqui)')}else desarmar()},PARADO)});
      cx.addEventListener('mouseout',function(e){var b=e.target.closest('.dz-pg');if(b&&b===cx._arm&&!b.contains(e.relatedTarget))desarmar()});
      /* a imagem da pagina so' e' pedida quando a lombada abre pela primeira vez: fixa para quatro paginas, tirada do proprio slide nas outras */
      /* 12/12 noite: closes verticais gerados no Gemini (originais em Site/referencias/gemini_12-12_lombadas) */
      var FOTO={praga:'img/lombadas/praga.webp',passe:'img/lombadas/passe.webp',armas:'img/lombadas/armas.webp',loja:'img/lombadas/loja.webp',radio:'img/lombadas/radio.webp',cine:'img/lombadas/cine.webp',sala:'img/lombadas/sala.webp',elenco:'img/lombadas/elenco.webp',patente:'img/lombadas/patente.webp'},postas=0;
      function foto(b){if(b._foto)return;b._foto=1;var s=slides[+b.getAttribute('data-k')],nome=s.getAttribute('data-dz'),src=FOTO[nome];
        if(!src){var im=$$('img',s).filter(function(i){return i.naturalWidth>=120&&i.naturalHeight>=120}).sort(function(a,b){return Math.abs(a.naturalWidth/a.naturalHeight-1)-Math.abs(b.naturalWidth/b.naturalHeight-1)})[0];src=im&&(im.currentSrc||im.src)}
        var u=$('.dz-pg-img',b);if(!src){u.hidden=true;console.warn('[paginas] lombada "'+nome+'" SEM imagem: nenhuma imagem carregada no slide');return}
        var t=new Image();t.onload=function(){u.style.backgroundImage='url("'+src+'")';u.classList.add('ok');postas++;console.info('[paginas] imagem da lombada "'+nome+'" carregada: '+src.split('/').slice(-2).join('/')+' ('+t.naturalWidth+'x'+t.naturalHeight+'); '+postas+' de '+N+' ate\' agora')};
        t.onerror=function(){u.hidden=true;console.warn('[paginas] imagem da lombada "'+nome+'" NAO carregou: '+src)};t.src=src}
      cx.addEventListener('mouseover',function(e){var b=e.target.closest('.dz-pg');if(b)foto(b)});
      cx.addEventListener('focusin',function(e){var b=e.target.closest('.dz-pg');if(b)foto(b)});
      cx.addEventListener('mouseleave',function(){clearTimeout(espera);cx._arm=null});
      cx.addEventListener('mouseout',function(e){var b=e.target.closest('.dz-pg');if(b&&b===cx._arm&&!b.contains(e.relatedTarget)){clearTimeout(espera);cx._arm=null}});
      pintar.paginas(0);
      /* a pagina aberta encolhe para caber entre as lombadas: a largura e' sempre a mesma (janela menos as cinco lombadas), so' muda o lado */
      raiz.classList.add('dz-revista');setTimeout(function(){if(!ON){console.info('[paginas] sem slider nesta tela: a pagina nao encolhe');return}window.dispatchEvent(new Event('resize'));var r=slides[at].getBoundingClientRect();
        console.info('[paginas] pagina aberta medida: '+Math.round(r.width)+' px de '+window.innerWidth+' (de '+Math.round(r.left)+' a '+Math.round(r.right)+'), lombadas somam '+(innerWidth-Math.round(r.width))+' px com a barra de rolagem')},8000)})();
    /* pedido de 12/12 (tarde): coluna propria das runas. O slider comeca depois dela, entao nenhuma runa fica por cima de botao do slide */
    (function(){var tr=$('#trilho');if(!tr||getComputedStyle(tr).display==='none'){console.info('[runas] sem trilho nesta largura: coluna e entrada nao montadas');return}
      var col=document.createElement('i');col.className='rn-col';col.setAttribute('aria-hidden','true');document.body.appendChild(col);raiz.classList.add('rn-coluna');
      var itens=$$('.tr-item',tr);
      /* pedido de 12/12 (noite): as runas como seletor. Mouse em cima: a tela embaca e as runas ganham destaque com os nomes;
         clicar numa avanca; afastar o mouse devolve a tela como estava */
      (function(){var veu=document.createElement('i');veu.className='rn-veu';veu.setAttribute('aria-hidden','true');document.body.appendChild(veu);var sai=0,aberto=false;
        /* o dono pediu na HORIZONTAL, nome embaixo, escala no mouse: a coluna abre numa fileira no meio da tela (cada runa voa ate' la') */
        var entrou=false,armado=true,mx=0,lista=$('.tr-lista',tr);
        function caixas(){return itens.map(function(li){return $('.tr-ic',li).getBoundingClientRect()})}
        function foco(liga,porque){clearTimeout(sai);sai=0;if(liga===aberto)return;if(tr.contains(document.activeElement))document.activeElement.blur(); /* sem isto a ultima runa clicada reabria grande */var de=caixas();aberto=liga;entrou=false;if(!liga)armado=mx>90;raiz.classList.toggle('rn-foco',liga);var pa=caixas();
          if(!CALMO)itens.forEach(function(li,i){if(!li.animate)return;var ic=$('.tr-ic',li),s=de[i].width/pa[i].width;
            ic.animate([{transform:'translate('+(de[i].left+de[i].width/2-pa[i].left-pa[i].width/2)+'px,'+(de[i].top+de[i].height/2-pa[i].top-pa[i].height/2)+'px) scale('+s+')'},{transform:'none'}],{duration:420,delay:i*16,easing:'cubic-bezier(.3,.7,.2,1)',fill:'backwards'})});
          if(liga)sai=setTimeout(function(){foco(false,'mouse nao foi ate\' as runas')},4000);
          var l=lista.getBoundingClientRect();
          console.info('[runas] seletor '+(liga?'ABERTO: tela embacada, '+itens.length+' runas na horizontal, de x='+Math.round(pa[0].left)+' a '+Math.round(pa[pa.length-1].right)+' de '+innerWidth+' px, desnivel '+Math.round(Math.abs(pa[0].top-pa[pa.length-1].top))+' px':'fechado ('+porque+'), runas de volta a\' coluna x='+Math.round(pa[0].left)))}
        tr.addEventListener('mouseenter',function(){if(armado&&!raiz.classList.contains('rn-entrando')&&!raiz.classList.contains('dz-dentro'))foco(true)});
        /* fecha quando o mouse sai da faixa das runas; so' rearma depois que ele deixa a coluna, para nao abrir de novo sozinho */
        document.addEventListener('mousemove',function(e){mx=e.clientX;if(!aberto){if(!armado&&e.clientX>90)armado=true;return}
          var l=lista.getBoundingClientRect(),perto=(e.clientX>l.left-60&&e.clientX<l.right+60&&e.clientY>l.top-70&&e.clientY<l.bottom+70)||(e.target.closest&&e.target.closest('.tr-drop'));
          if(perto){entrou=true;clearTimeout(sai);sai=0}else if(entrou&&!sai)sai=setTimeout(function(){foco(false,'mouse afastou')},650)},{passive:true});
        tr.addEventListener('click',function(e){if(!aberto)return;if(!e.target.closest('.tr-bt,.tr-drop')){foco(false,'clique fora');return}
          if(e.target.closest('a,.tr-bt'))setTimeout(function(){if(!tr.querySelector('.tr-bt[aria-expanded="true"]'))foco(false,'runa escolhida')},60)});
        document.addEventListener('keydown',function(e){if(e.key==='Escape'&&aberto)foco(false,'Esc')})})();
      setTimeout(function(){var s=slides[at].getBoundingClientRect(),r=tr.getBoundingClientRect(),ic=$('.tr-ic',tr).getBoundingClientRect();
        console.info('[runas] coluna propria: runas de x='+Math.round(ic.left)+' a '+Math.round(ic.right)+' px, o slide comeca em x='+Math.round(s.left)+' ('+(s.left>=ic.right?'sem sobreposicao':'SOBREPOE '+Math.round(ic.right-s.left)+' px')+')')},5200);
      /* entrada: so' as runas no centro, sob a logo; cada uma voa para o seu lugar e o slider e' revelado no fim */
      /* 13/12, palavras do dono: "nessa parte do slide show elas nao aparecam, e apos pular a abertura sim": a entrada pelo centro saiu;
         as runas surgem uma a uma quando a abertura sai da tela (CSS v43) */
      (function(){var ult=null;setInterval(function(){var d=raiz.classList.contains('dz-dentro');if(d!==ult){ult=d;console.info('[runas] '+(d?'escondidas: a abertura esta\' na tela':'VISIVEIS: a abertura ja\' passou')+' (opacidade '+getComputedStyle(tr).opacity+' logo apos a troca)')}},700)})();
      itens.forEach(function(li,i){li.style.setProperty('--ri',i)});
      if(true)return;
      var veu=document.createElement('div');veu.className='rn-intro';veu.setAttribute('aria-hidden','true');veu.innerHTML='<img src="img/bestial.png" alt="">';document.body.appendChild(veu);
      raiz.classList.add('rn-entrando');
      var n=itens.length,passo=Math.min(74,(window.innerWidth-200)/n),cx=window.innerWidth/2,cy=window.innerHeight*.56;
      itens.forEach(function(li,i){var q=$('.tr-ic',li).getBoundingClientRect(),dx=cx+(i-(n-1)/2)*passo-(q.left+q.width/2),dy=cy-(q.top+q.height/2);
        li.style.transition='none';li.style.transform='translate('+dx.toFixed(1)+'px,'+dy.toFixed(1)+'px) scale(1.9)';li.style.opacity='0'});
      void tr.offsetWidth;
      itens.forEach(function(li,i){li.style.transition='opacity .5s ease '+(i*60)+'ms';li.style.opacity='1'});
      var T0=1500,CADA=95,VOO=820;
      setTimeout(function(){itens.forEach(function(li,i){li.style.transition='transform '+VOO+'ms cubic-bezier(.6,.05,.2,1) '+(i*CADA)+'ms';li.style.transform='none'})},T0);
      var fim=T0+(n-1)*CADA+VOO;
      setTimeout(function(){veu.classList.add('some');raiz.classList.remove('rn-entrando');
        itens.forEach(function(li){li.style.transition='';li.style.transform='';li.style.opacity=''});
        var q=$('.tr-ic',itens[0]).getBoundingClientRect();
        console.info('[runas] entrada concluida em '+fim+' ms: '+n+' runas foram do centro ao canto (a primeira parou em x='+Math.round(q.left)+', y='+Math.round(q.top)+'); slider revelado');
        setTimeout(function(){veu.remove()},900)},fim+120);
      /* se algo travar, o veu nunca fica preso na frente do site */
      setTimeout(function(){if(veu.parentNode){veu.remove();raiz.classList.remove('rn-entrando');console.warn('[runas] entrada demorou demais: veu removido a forca')}},fim+4000)})();
    var pts=$('#dz-pontos');pts.innerHTML=slides.map(function(s,i){return '<button type="button" role="tab" aria-selected="'+(i?'false':'true')+'" data-k="'+i+'"><i></i><span>'+esc(s.getAttribute('data-rot'))+'</span></button>'}).join('');
    pts.addEventListener('click',function(e){var b=e.target.closest('button');if(b){gesto();irSlide(+b.getAttribute('data-k'),true)}});
    $('#dz-ant').addEventListener('click',function(){gesto();if(MC&&naCortina()){irSlide(MC-1,true);return}var c=tr>=.5?at+1:at;if(MC&&c===MC){irCortina(true);return}if(c>0)irSlide(c-1)});
    $('#dz-prox').addEventListener('click',function(){gesto();if(naCortina()){irSlide(MC,true);return}var c=tr>=.5?at+1:at;if(MC&&c===MC-1){irCortina(false);return}if(c===N-1){var tr2=$('#bl-tregua');if(tr2){tr2.scrollIntoView({behavior:CALMO?'auto':'smooth'});return}}irSlide(c+1)});
    $('#dz-nav').addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){e.preventDefault();irSlide(at-1)}else if(e.key==='ArrowRight'){e.preventDefault();irSlide(at+1)}});
    $('#dz-auto').addEventListener('click',function(){auto=!auto;this.setAttribute('aria-pressed',auto?'true':'false');
      this.setAttribute('aria-label','Avanço automático dos slides: '+(auto?'ligado. Clique para pausar.':'pausado. Clique para ligar.'));ocioAte=agora()+2500});
    var pend=false;window.addEventListener('scroll',function(){if(!pend){pend=true;requestAnimationFrame(function(){pend=false;pintar()})}},{passive:true});
    window.addEventListener('resize',pintar);
    function gesto(){rolagem=null;resTocando=null;ocioAte=agora()+12000}
    ['wheel','touchstart','pointerdown'].forEach(function(n){window.addEventListener(n,gesto,{passive:true})});
    window.addEventListener('keydown',function(e){if(e.key!=='x'&&e.key!=='X')gesto()});
    palco.addEventListener('pointermove',function(){ocioAte=Math.max(ocioAte,agora()+6000)},{passive:true});
    /* avanço automático: só anda com o visitante parado, dentro do slider, sem modal aberto e sem animação de entrada tocando */
    setInterval(function(){
      if(!auto||!pronto||document.hidden||rolagem||CALMO)return;
      if(explora||$('.modal:not([hidden])')||raiz.classList.contains('menu-aberto')){ocioAte=agora()+6000;return}
      var y=(window.scrollY-topoDz())/vh();if(y<-.05||y>(dz.offsetHeight/vh()-1)+.05||naCortina())return;
      if(at===MC-1||at===N-1){return} /* o avanco automatico nao atravessa a cortina nem volta ao comeco: dali em diante quem manda e' o visitante */
      if(agora()<ocioAte||anims.praga||anims.carro)return;
      irSlide(at+1);
    },700);
    pintar();
  }

  /* ---------- depois que os dados chegam e as seções antigas se montaram ---------- */
  function depois(D,S,AR,MO,X){
    D=D||{};S=S||{};
    document.addEventListener('click',function(e){
      var b=e.target.closest('[data-dz-abre]');if(b){e.preventDefault();abrirDobra(b.getAttribute('data-dz-abre'),b.getAttribute('data-dz-alvo'));return}
      var f=e.target.closest('[data-dz-fecha]');if(f){e.preventDefault();fecharDobra(f.getAttribute('data-dz-fecha'));return}
      var a=e.target.closest('a[href^="#"]');if(a&&!e.defaultPrevented&&a.getAttribute('href').length>1){var t=document.getElementById(a.getAttribute('href').slice(1));if(t){e.preventDefault();navegar(t)}}
    });
    /* a tecla X: fora da Ressonância ela abre a cascata (e as veias pulsam); dentro, continua sendo o sonar que já existia */
    document.addEventListener('keydown',function(e){
      if((e.key==='x'||e.key==='X')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&!emCampo(e)){pulsoX();
        var d=$('#dobra-sentidos');if(d&&d.classList.contains('dz-fora')&&!$('.modal:not([hidden])'))abrirRes()}
    });
    var tA=$('#tri-abrir');if(tA)tA.addEventListener('click',function(e){e.stopPropagation();abrirRes()});
    /* pedido de 11/12 (F5): com o coracao no meio da tela e a Ressonancia ainda fechada, o site escurece e so' o coracao fica aceso pedindo o X.
       Some ao rolar para longe, ao apertar X ou ao clicar; nao prende ninguem */
    if(tA&&window.IntersectionObserver&&!CALMO){var fo=document.createElement('div');fo.className='x-foco';fo.setAttribute('aria-hidden','true');fo.innerHTML='<b>aperte<kbd>X</kbd>para sentir o sangue</b>';document.body.appendChild(fo);
      var xVis=false,xFeito=false,xT=0;
      function xPos(){var r=tA.getBoundingClientRect();fo.style.setProperty('--fx',(r.left+r.width/2).toFixed(0)+'px');fo.style.setProperty('--fy',(r.top+r.height/2).toFixed(0)+'px')}
      function xVer(){var d=$('#dobra-sentidos'),ab=d&&!d.classList.contains('dz-fora'),on=xVis&&!xFeito&&!ab&&!$('.modal:not([hidden])');
        if(on)xPos();if(on!==raiz.classList.contains('x-chama')){raiz.classList.toggle('x-chama',on);if(on)console.info('[coracao] site escurecido, foco no coracao em '+fo.style.getPropertyValue('--fx')+','+fo.style.getPropertyValue('--fy'))}}
      new IntersectionObserver(function(es){xVis=es[es.length-1].intersectionRatio>=.85;clearTimeout(xT);xT=setTimeout(xVer,xVis?500:0)},{threshold:[0,.85,1]}).observe(tA);
      window.addEventListener('scroll',function(){if(raiz.classList.contains('x-chama'))xPos()},{passive:true});
      function xFim(){xFeito=true;xVer()}
      document.addEventListener('keydown',function(e){if(e.key==='x'||e.key==='X'||e.key==='Escape')xFim()});
      document.addEventListener('pointerdown',function(){if(raiz.classList.contains('x-chama'))xFim()},true);}
    $$('.tri-box').forEach(function(c){c.setAttribute('tabindex','0');c.setAttribute('role','button');
      function vai(e){if(e.target.closest('a'))return;var k=c.getAttribute('data-tri');if(k==='res'){abrirRes();return}
        abrirDobra(k==='inq'?'dobra-inq':'int-patente')}
      c.addEventListener('click',vai);c.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target===c){e.preventDefault();vai(e)}})});

    /* slide 1 · Praga */
    var ex=$('#pg-explorar');if(ex){ex.addEventListener('click',function(){explorar(true)});$('#pg-voltar').addEventListener('click',function(){explorar(false)});
      var cvM=$('#gl-maquete');
      /* pedido de 11/12 (A5): os botoes mandavam teclas que ninguem escutava. Agora mexem na camera de verdade (DZ.orb, lido no laco da maquete) */
      function orbitar(t){var o=orb;if(t==='ArrowLeft')o.g-=.45;else if(t==='ArrowRight')o.g+=.45;else if(t==='ArrowUp')o.t=clamp(o.t+.1,-.12,.3);else if(t==='ArrowDown')o.t=clamp(o.t-.1,-.12,.3);
        else if(t==='+')o.z=clamp(o.z+.2,0,1);else if(t==='-')o.z=clamp(o.z-.2,0,1);delete anims.praga;ocioAte=agora()+20000;if(DZ.sala)DZ.sala.acordar()}
      $('#pg-orbita').addEventListener('click',function(e){var b=e.target.closest('button');if(b)orbitar(b.getAttribute('data-tecla'))});
      $('#pg-orbita').addEventListener('pointerdown',function(e){e.stopPropagation()});
      var rg=$('#pg-tempo input');rg.addEventListener('input',function(){delete anims.praga;P.praga=(+rg.value)/1000*.72;medirFluxos();ocioAte=agora()+12000})}
    /* slide 5 · rádio: os três painéis leem os mesmos dados e comandam o MESMO rádio do carro (#mt-mudo, #mt-vol) */
    var BD=(D.banda||{}),DI=BD.discreta||{},mudo=$('#mt-mudo'),volC=$('#mt-vol');
    var fx=$('#rd-faixas');if(fx)fx.innerHTML=(BD.musicas||[]).map(function(m){return '<li>'+esc(m)+'</li>'}).join('');
    if(DI.link&&$('#rd-link')){$('#rd-link').href=DI.link;$('#rd-link').textContent=DI.link_texto||'Conheça a ERDOP'}
    if($('#rd-banda-txt'))$('#rd-banda-txt').textContent=(DI.convite_bandas||{}).texto||'';
    /* 13/12, palavras do dono: "recrie o design de 10 ... que de mais apelo visual a banda enviar o material para ter acesso ao que tem no jogo".
       O painel da banda vira vitrine: o que a ERDOP JA' tem dentro do jogo (cartaz, grafite, mural, radio) e os tres passos para a proxima banda.
       Textos do convite_bandas; imagens que ja' estavam no site. */
    /* 13/12 (tarde), layout do dono para o slide 10 (Docs/Referencias/Site_13-12/slide10_layout_rua_do_dono.webp):
       tres paineis numa faixa no topo e a rua de Praga livre embaixo, com marcadores presos ao que esta' na cena (montar.py).
       Nada foi refeito: os MESMOS elementos (#rd-faixas, #rd-play, #rd-vol, #rd-fala, lista de estacoes, #m-banda) mudam de lugar.
       ESQUERDA = trilha oficial + tocar; CENTRO = carrossel "bandas em destaque" (ERDOP + estacoes da 66,6 + a vaga da sua banda);
       DIREITA = o formulario curto, que preenche o modal de inscricao que ja' existia (e-mail e aceite continuam la'). */
    (function(){var P=$('#rd-paineis'),rt=$('.rd-trilha'),rs=$('.rd-sint'),rb=$('.rd-banda');if(!P||!rt||!rs||!rb)return;
      var CB=DI.convite_bandas||{};P.classList.add('rd-novo');
      var cab=rt.querySelector('.rot');if(cab){cab.className='rd-cab mono';cab.textContent='ERDOP · trilha oficial'}
      var linha=document.createElement('div');linha.className='rd-tocar';
      linha.innerHTML='<div class="rd-prog" aria-hidden="true"><i id="rd-prog"></i></div>';
      var pl=$('#rd-play');if(pl){pl.insertAdjacentHTML('beforeend','<span class="rd-play-t pl">Ouvir agora</span><span class="rd-play-t pa">Pausar</span>');linha.appendChild(pl)}
      if($('#rd-vol'))linha.appendChild($('#rd-vol'));
      rt.appendChild(linha);if($('.rd-fala'))rt.appendChild($('.rd-fala'));
      rs.insertAdjacentHTML('afterbegin','<p class="rd-cab mono">Bandas em destaque — Rádio 66,6 FM</p>'+
        '<div class="rd-car"><button type="button" class="rd-car-s e" aria-label="Anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>'+
        '<div class="rd-car-trilho" tabindex="0" role="group" aria-roledescription="carrossel" aria-label="Bandas e estações da rádio 66,6 FM"></div>'+
        '<button type="button" class="rd-car-s d" aria-label="Próximo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>'+
        '<div class="rd-car-pos" aria-hidden="true"><i></i></div>');
      var tri=rs.querySelector('.rd-car-trilho');
      function passo(d){tri.scrollBy({left:d*Math.max(160,tri.clientWidth*.6),behavior:'smooth'})}
      rs.querySelector('.rd-car-s.e').addEventListener('click',function(){passo(-1)});rs.querySelector('.rd-car-s.d').addEventListener('click',function(){passo(1)});
      tri.addEventListener('scroll',function(){var m=tri.scrollWidth-tri.clientWidth,i=rs.querySelector('.rd-car-pos i');i.style.width=(30+70*(m>0?tri.scrollLeft/m:0)).toFixed(1)+'%'},{passive:true});
      rb.innerHTML='<p class="rd-cab mono">Envie sua banda <i>//</i> Paredes de Praga</p>'+
        '<form class="rb-form" id="rb-form" novalidate>'+
        '<label class="rb-campo"><b>1</b><input id="rb-link" type="url" inputmode="url" maxlength="300" placeholder="Link da faixa" aria-label="Link da faixa"></label>'+
        '<label class="rb-campo"><b>2</b><input id="rb-nome" type="text" maxlength="80" placeholder="Nome da banda &amp; gênero" aria-label="Nome da banda e gênero"></label>'+
        '<button type="submit" class="rb-enviar" id="rd-banda-abrir" aria-haspopup="dialog">Enviar para curadoria</button></form>'+
        '<button type="button" class="rb-ganha mono" data-banda>O que a banda ganha ›</button>'+
        '<p class="rd-banda-txt" id="rd-banda-txt" hidden>'+esc(CB.texto||'')+'</p>';
      /* preenche ANTES do clique que abre o modal (o ouvinte do modal e' registrado logo abaixo, depois deste) */
      $('#rd-banda-abrir').addEventListener('click',function(){var l=$('#rb-link').value.trim(),n=$('#rb-nome').value.trim();
        if(l&&$('#fb-link'))$('#fb-link').value=l;if(n&&$('#fb-banda'))$('#fb-banda').value=n;
        console.info('[banda] envio pelo slide 10: link '+(l?'preenchido':'vazio')+', nome '+(n?'preenchido':'vazio')+' -> formulario de inscricao')});
      $('#rb-form').addEventListener('submit',function(e){e.preventDefault()});
      /* barra da faixa: o tempo da musica que esta' tocando (DZ.radioAudio, exposto pelas estacoes) */
      setInterval(function(){var au=DZ.radioAudio,i=$('#rd-prog');if(!i||!au)return;var d=au.duration;i.style.width=(d&&isFinite(d)?Math.min(100,au.currentTime/d*100):0).toFixed(1)+'%'},500);
      console.info('[banda] slide 10 no layout do dono: trilha '+$$('#rd-faixas li').length+' faixas, carrossel de destaque, envio em 2 campos')})();
    ['#rd-banda-abrir','#bd-banda-abrir'].forEach(function(s){var b=$(s);if(b)b.addEventListener('click',function(){RC.bandaAbrir(this)})});
    var art=$('#bd-artista-abrir');if(art)art.addEventListener('click',function(){var h=$('#fb-titulo'),v=h.textContent;h.textContent='Sua arte na próxima temporada';
      RC.bandaAbrir(this,function(){h.textContent=v})});
    var tr=$('.rd-tracos');if(tr){var s='';for(var i=0;i<=24;i++){var a=Math.PI*(1-i/24),r1=i%4?82:76;s+='<path d="M'+(110+Math.cos(a)*r1).toFixed(1)+' '+(110-Math.sin(a)*r1).toFixed(1)+'L'+(110+Math.cos(a)*90).toFixed(1)+' '+(110-Math.sin(a)*90).toFixed(1)+'"/>'}tr.innerHTML=s}
    var on=$('.rd-onda');if(on){var h='';for(var q=0;q<48;q++)h+='<i style="--k:'+q+'"></i>';on.innerHTML=h}
    function ligado(){return mudo&&mudo.getAttribute('aria-pressed')==='false'}
    function pintaRadio(){var l=ligado()||!!(RE&&RE.tocando());raiz.classList.toggle('radio-on',l);
      [['#tp-radio','Rádio FREKVENCE NOC 66,6 FM'],['#rd-play','Rádio']].forEach(function(p){var b=$(p[0]);if(b){b.setAttribute('aria-pressed',l?'true':'false');b.setAttribute('aria-label',p[1]+': '+(l?'ligado. Clique para desligar.':'desligado. Clique para ligar.'))}});
      if($('#rd-vol')&&volC&&document.activeElement!==$('#rd-vol'))$('#rd-vol').value=volC.value;
      if($('#rd-quem')){$('#rd-quem').textContent=$('#mt-quem').textContent;$('#rd-txt').textContent=$('#mt-txt').textContent}
      if(RE)RE.pinta();
      if(!l)radioTopo=false}
    var RE=null;
    if(mudo){
      new MutationObserver(pintaRadio).observe(mudo,{attributes:true,attributeFilter:['aria-pressed']});
      if($('#mt-txt'))new MutationObserver(pintaRadio).observe($('#mt-txt'),{childList:true,characterData:true,subtree:true});
      $('#tp-radio').addEventListener('click',function(){if(RE&&RE.botao(true))return;radioTopo=!ligado();DZ.radioTopo=radioTopo;mudo.click()});
      if($('#rd-play'))$('#rd-play').addEventListener('click',function(){if(RE&&RE.botao(false))return;radioTopo=!ligado();DZ.radioTopo=radioTopo;mudo.click()});
      if($('#rd-vol'))$('#rd-vol').addEventListener('input',function(){if(RE&&RE.volume(+this.value))return;volC.value=this.value;volC.dispatchEvent(new Event('input',{bubbles:true}))});
      var est=((BD.radio_carro||{}).estacao||{}).nome;if(est){var nm=est.replace(/\s*66,6.*$/,'');$('#tp-est').textContent=nm;if($('#rd-est'))$('#rd-est').textContent=nm}
      pintaRadio();
      /* estacoes (12/12 noite): dados/estacoes.json. O radio do topo liga a FAVORITA; a estrela no painel do slide escolhe qual e' */
      fetch('dados/estacoes.json').then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(estacoes)
        .catch(function(e){console.error('[radio] estacoes NAO carregadas ('+e.message+'): o radio fica so\' com as falas')});
    }else if($('#tp-radio'))$('#tp-radio').hidden=true;
    function estacoes(J){
      var CH='bestial.radio.favorita',E=J.estacoes,F=J.faixas,au=new Audio(),at=null,k=0,quer=false,subiu=false,visor=$('#mt-faixa')?$('#mt-faixa').textContent:'',ul=document.createElement('ul');au.preload='none';
      function livres(e){return (e.faixas||[]).filter(function(f){return F[f]&&F[f].liberada})}
      function toca(e){return e.tipo==='falas'||livres(e).length>0}
      function acha(id){return E.filter(function(e){return e.id===id&&toca(e)})[0]}
      function le(){try{return localStorage.getItem(CH)}catch(x){return null}}
      var fav=acha(le())||E.filter(function(e){return e.tipo!=='falas'&&toca(e)})[0]||E[0];at=fav;
      function para(){quer=false;au.pause()}
      /* 12/12 noite: entre uma musica e outra entra UMA propaganda de voz sintetica (Ferramentas/narracao/propagandas_radio.py) */
      var PR=J.propagandas||[],ad=null,pk=Math.floor(Math.random()*(PR.length||1));
      function faixa(){var l=livres(at);return ad||F[l[k%l.length]]}
      function segue(){if(!ad&&PR.length){ad=PR[pk++%PR.length]}else{ad=null;k++}musica()}
      function musica(){if(ligado())mudo.click();var f=faixa(),e=at;quer=true;
        if(!subiu){subiu=true;if(+volC.value<30)$('#rd-vol').value=volC.value=30;}
        au.volume=+$('#rd-vol').value/100;if(au.getAttribute('src')!==f.arquivo)au.src=f.arquivo;
        au.play().then(function(){console.info('[radio] NO AR: estacao '+e.nome+(e===fav?' (favorita)':'')+(f.falas?', PROPAGANDA':'')+', "'+f.titulo+'", volume '+Math.round(au.volume*100)+'%')},
          function(x){if(x.name==='AbortError'||f!==faixa()||f.falas)return;quer=false;pintaRadio();console.error('[radio] "'+f.titulo+'" NAO tocou: '+x.message)});pintaRadio()}
      function liga(e,topo){if(e!==at){k=0;ad=null;au.pause()}at=e;
        if(e.tipo==='falas'){para();if(!ligado()){radioTopo=true;DZ.radioTopo=true;mudo.click()}console.info('[radio] NO AR: estacao '+e.nome+' (falas e estatica)');pintaRadio()}else musica()}
      function desliga(){para();if(ligado())mudo.click();console.info('[radio] desligado: musica '+(au.paused?'parada':'AINDA TOCANDO')+', falas '+(ligado()?'AINDA LIGADAS':'mudas'));pintaRadio()}
      au.addEventListener('ended',segue);
      au.addEventListener('error',function(){if(!quer)return;if(ad){console.error('[radio] propaganda "'+ad.titulo+'" falhou: pulo para a musica');segue();return}quer=false;console.error('[radio] arquivo da faixa falhou: '+au.getAttribute('src'));pintaRadio()});
      /* o alto-falante do carro continua sendo das falas: ligado por la', a musica cede */
      new MutationObserver(function(){if(ligado()&&quer){para();at=E.filter(function(e){return e.tipo==='falas'})[0]||at;pintaRadio()}}).observe(mudo,{attributes:true,attributeFilter:['aria-pressed']});
      ul.className='rd-estacoes';ul.setAttribute('aria-label','Estações do rádio');
      ul.innerHTML=E.map(function(e){var l=livres(e),ok=toca(e),n=(e.faixas||[]).map(function(f){return F[f].titulo}).join(', ');
        return '<li data-e="'+esc(e.id)+'"><button type="button" class="re-nome"'+(ok?'':' disabled')+' title="'+esc(n||e.sub)+'"><b>'+esc(e.nome)+'</b><small>'+esc(ok?(l.length?l.map(function(f){return F[f].titulo}).join(' · '):e.sub):'em breve')+'</small></button>'+
          (ok?'<button type="button" class="re-fav">★</button>':'')+'</li>'}).join('');
      DZ.radioAudio=au;
      /* carrossel "bandas em destaque" do layout do dono: a ERDOP e as musicas dela em forma de logo. Clicar toca AQUELA musica */
      var LG={veneno:'l1',armadilha:'l2',cinzas_de_ouro:'l3'},ORD=['veneno','armadilha','cinzas_de_ouro'],tr=$('.rd-car-trilho');
      if(tr){var fs=Object.keys(F).filter(function(f){return F[f].liberada&&E.some(function(e){return livres(e).indexOf(f)>=0})});
        fs.sort(function(a,b){var x=ORD.indexOf(a),y=ORD.indexOf(b);return (x<0?9:x)-(y<0?9:y)});
        var lg=document.createElement('ul');lg.className='rd-logos';
        lg.innerHTML='<li><button type="button" data-f="" aria-label="Ouvir a ERDOP"><img src="img/erdop.png" alt=""></button></li>'+
          fs.map(function(f,i){return '<li><button type="button" class="'+(LG[f]||['l1','l2','l3'][i%3])+'" data-f="'+esc(f)+'" aria-label="Ouvir '+esc(F[f].titulo)+'"><span>'+esc(F[f].titulo).replace(/ (DE|NA|FUI) /,' <i>$1</i> ')+'</span></button></li>'}).join('')+
          '<li><button type="button" class="vaga" data-vaga="1"><span>Sua banda</span></button></li>';
        tr.appendChild(lg);
        lg.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;if(b.dataset.vaga){var c=$('#rb-link');if(c)c.focus();return}
          var f=b.dataset.f;if(!f){if(quer)desliga();else liga(fav.tipo==='falas'?acha('catedral')||fav:fav);return}
          if(quer&&!ad&&F[f]===faixa()){desliga();return}
          var e=livres(at).indexOf(f)>=0?at:E.filter(function(e){return livres(e).indexOf(f)>=0})[0];
          at=e;ad=null;k=livres(e).indexOf(f);musica()});
        DZ.pintaLogos=function(){$$('button[data-f]',lg).forEach(function(b){var f=b.dataset.f;b.classList.toggle('no-ar',quer&&!ad&&!!f&&F[f]===faixa())})}}
      var painel=$('.rd-sint');if(painel)painel.appendChild(ul);else console.error('[radio] falta .rd-sint: sem lista de estacoes');
      ul.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;var e=acha(b.parentNode.getAttribute('data-e'));if(!e)return;
        if(b.className==='re-fav'){fav=e;try{localStorage.setItem(CH,e.id)}catch(x){}console.info('[radio] favorita agora: '+e.nome+' (guardada: '+le()+')');if(!RE.tocando()&&!ligado())at=e;pintaRadio()}
        else if(e===at&&(quer||ligado()))desliga();else liga(e)});
      RE={tocando:function(){return quer},
        botao:function(topo){if(quer||ligado())desliga();else liga(topo?fav:at,topo);return true},
        volume:function(v){if(at.tipo==='falas')return false;volC.value=v;au.volume=v/100;return true},
        pinta:function(){if(DZ.pintaLogos)DZ.pintaLogos();var no=quer||ligado(),m=at.tipo!=='falas',mostra=no?at:fav;DZ.noAr={on:no,est:mostra.nome,faixa:quer?(ad?'Propaganda':faixa().titulo):no?'Falas da noite':''};if(DZ.visor)DZ.visor();
          if($('#tp-est'))$('#tp-est').textContent=mostra.nome;if($('#rd-est'))$('#rd-est').textContent=at.nome;
          if($('#mt-faixa'))$('#mt-faixa').textContent=quer?(ad?'PROPAGANDA — ':'ERDOP — ')+faixa().titulo:visor;
          var b=$('#tp-radio');b.setAttribute('aria-label','Rádio 66,6 FM, estação '+mostra.nome+(no?': no ar. Clique para desligar.':': desligado. Clique para ouvir a sua estação favorita.'));b.title=no?'Desligar o rádio':'Ouvir a estação favorita: '+fav.nome;
          if(m&&$('#rd-quem')){$('#rd-quem').textContent=ad?'PROPAGANDA':'ERDOP';$('#rd-txt').textContent=faixa().titulo+' · estação '+at.nome}
          $$('li',ul).forEach(function(li){var e=li.getAttribute('data-e'),s=li.querySelector('.re-fav');li.classList.toggle('no-ar',no&&e===at.id);li.classList.toggle('fav',e===fav.id);
            li.firstChild.setAttribute('aria-pressed',no&&e===at.id?'true':'false');
            if(s){s.setAttribute('aria-pressed',e===fav.id?'true':'false');s.setAttribute('aria-label',e===fav.id?'Estação favorita':'Tornar favorita')}})}};
      pintaRadio();console.info('[radio] '+E.length+' estacoes, '+E.filter(toca).length+' no ar, '+Object.keys(F).filter(function(f){return F[f].liberada}).length+' de '+Object.keys(F).length+' musicas liberadas, '+PR.length+' propagandas entre elas; favorita: '+fav.nome)}

    /* slide 2 · passe: a trilha única (prateada vira dourada) com o degrau em que o VIP se paga. Números de projeto.json. */
    var PA=D.passe||{},VR=((PA.rodada4||{}).vip_roteiro||{}).passos||[],VN={};VR.forEach(function(p){for(var k in (p.numeros||{}))VN[k]=p.numeros[k]});
    var paga=+VN.se_paga_no_degrau||53,custo=+VN.custo_tokens||790,deg=+PA.degraus||100,env=$('#passe > .env');
    if(env&&$('#ps-trilha')){
      env.insertBefore($('#ps-topo'),env.firstChild);env.insertBefore($('#ps-trilha'),$('#ps-faixa'));
      $('#ps-frase').innerHTML='<b>'+deg+' degraus.</b> No degrau '+paga+' a trilha dourada já devolveu os '+custo.toLocaleString('pt-BR')+' tokens da entrada.';
      $('#pt-barra').style.setProperty('--em',(paga/deg*100).toFixed(1));$('#pt-marco').textContent=paga;
      $('#pt-vip-s').textContent='abre por '+custo.toLocaleString('pt-BR')+' tokens';
      $('#pt-vip').textContent='Ver o VIP · '+custo.toLocaleString('pt-BR')+' tokens';
      /* pedido de 11/12 (B3): "ver o passe inteiro" nao abre mais modal: revela a cascata #dobra-passe, com as trilhas num slider so' dos itens */
      (function(){var v=$('#vip'),e2=$('#ps-int-env'),bt=$('#ps-tudo');if(!v||!e2||!bt)return;e2.appendChild(v);
        /* o slider so' dos itens: um cartao por recompensa das duas trilhas (passe.trilhas_detalhe), prata e ouro, com setas e arrasto */
        var TDx=PA.trilhas_detalhe||{},its=[];[['prateada','p'],['dourada','o']].forEach(function(q){var t=TDx[q[0]]||{};(t.da||t.da_a_mais||[]).forEach(function(x){its.push([q[1],t.nome||q[0],x])})});
        if(its.length){var bx=document.createElement('div');bx.className='ps-itens';
          bx.innerHTML='<div class="ps-int-nav"><button type="button" data-d="-1" aria-label="Itens anteriores">&#8592;</button><span class="mono">'+its.length+' itens das duas trilhas · arraste ou use as setas</span><button type="button" data-d="1" aria-label="Próximos itens">&#8594;</button></div>'+
            '<ul class="ps-it-fila" tabindex="0" aria-label="Itens do passe">'+its.map(function(x,k){var m=String(x[2]).split(':'),ti=m.length>1?m.shift():'',tx=m.join(':').trim();return '<li class="'+x[0]+'"><small>'+esc(x[1])+' · '+dois(k+1)+'</small>'+(ti?'<b>'+esc(ti)+'</b>':'')+'<span>'+esc(tx)+'</span></li>'}).join('')+'</ul>';
          v.insertBefore(bx,v.firstChild);RC.trilha(bx,$('#ps-trilha'));var fl=$('.ps-it-fila',bx);
          bx.addEventListener('click',function(ev){var q=ev.target.closest('.ps-int-nav button');if(q)fl.scrollBy({left:+q.getAttribute('data-d')*fl.clientWidth*.8,behavior:CALMO?'auto':'smooth'})});
          var ax=null,as=0;fl.addEventListener('pointerdown',function(ev){if(ev.pointerType==='mouse'){ax=ev.clientX;as=fl.scrollLeft}});
          window.addEventListener('pointermove',function(ev){if(ax!=null)fl.scrollLeft=as-(ev.clientX-ax)});window.addEventListener('pointerup',function(){ax=null})}
        /* 13/12, palavras do dono: "nao precisa abrir outra aba apenas revelar textos relevantes na janela anterior":
           o passe inteiro abre numa gaveta DENTRO do slide do passe; a cascata #dobra-passe fica vazia e escondida */
        var sl=$('#dz-s-passe'),gv=document.createElement('div');gv.className='ps-gaveta';gv.id='ps-gaveta';gv.hidden=true;gv.setAttribute('role','region');gv.setAttribute('aria-label','O passe inteiro');
        gv.innerHTML='<div class="ps-gv-cab"><p class="mono">O passe inteiro · as duas trilhas, degrau por degrau</p><button type="button" class="ps-gv-x" aria-label="Fechar o passe inteiro">Fechar ✕</button></div>';
        var sec=$('#passe-inteiro');if(sl&&sec){gv.appendChild(sec);sl.appendChild(gv);var db=$('#dobra-passe');if(db)db.hidden=true}
        function gaveta(abre,porque){if(!sl)return;gv.hidden=!abre;sl.classList.toggle('ps-aberto',abre);bt.setAttribute('aria-expanded',abre?'true':'false');
          if(abre){gv.scrollTop=0;ocioAte=agora()+600000;if(auto){var ba=$("#dz-auto");if(ba)ba.click()}}
          console.info('[passe] passe inteiro '+(abre?'ABERTO dentro do slide ('+Math.round(gv.getBoundingClientRect().height)+' px de altura, '+$$('.ps-it-fila li',gv).length+' itens)':'fechado ('+porque+')'))}
        DZX.passeGaveta=gaveta;
        bt.setAttribute('aria-haspopup','false');bt.setAttribute('aria-controls','ps-gaveta');bt.setAttribute('aria-expanded','false');
        document.addEventListener('click',function(ev){if(ev.target.closest('#ps-tudo')){ev.stopPropagation();ev.preventDefault();var s0=slides.indexOf(sl);if(at!==s0)irSlide(s0,true);gaveta(gv.hidden)}},true);
        gv.addEventListener('click',function(ev){if(ev.target.closest('.ps-gv-x'))gaveta(false,'botao fechar')});
        document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!gv.hidden)gaveta(false,'Esc')})})();
      /* pedido de 11/12 (B4): "ver o VIP" abre o modal do passe de alquimia. Textos e numeros sao os de passe.rodada4.vip_roteiro; nada de dinheiro */
      (function(){var m=document.createElement('div');m.className='modal m-alq-m';m.id='m-vip';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','alq-tit');m.hidden=true;
        var volta=+VN.devolve_tokens||1500,pecas=+VN.pecas_exclusivas||22,tit=+VN.titulos_proprios||5,tokL=+VN.tokens||400,SIM=['I','II','III','IV','V'];
        m.innerHTML='<div class="m-caixa m-alq"><button class="m-x" type="button" aria-label="Fechar" data-alq-x>&#215;</button>'+
          '<div class="alq-selo" aria-hidden="true"><i></i></div><p class="rot">Trilha dourada · VIP</p><h3 class="alq-tit" id="alq-tit">O passe selado em ouro</h3>'+
          '<ol class="alq-passos">'+VR.map(function(p2,i){return '<li style="--i:'+i+'"><i aria-hidden="true">'+SIM[i%5]+'</i><b>'+esc(p2.titulo)+'</b><span>'+esc(p2.texto)+'</span></li>'}).join('')+'</ol>'+
          '<ul class="alq-num"><li><b>'+custo.toLocaleString('pt-BR')+'</b><span>tokens para abrir</span></li><li><b>'+volta.toLocaleString('pt-BR')+'</b><span>tokens de volta</span></li><li><b>'+paga+'</b><span>degrau em que se paga</span></li><li><b>+'+pecas+'</b><span>peças só da dourada</span></li><li><b>'+tit+'</b><span>títulos próprios</span></li></ul>'+
          '<p class="alq-nota">Dá para abrir a dourada com tokens e também juntar jogando: a trilha prateada, que é de todos, rende '+tokL+' tokens por temporada.</p>'+
          '<div class="alq-acoes"><button type="button" class="botao p" data-tk-abrir><span>Adquirir os tokens</span></button><a class="botao fio p" href="#lista" data-alq-x><span>Garanta seu lugar</span></a><button type="button" class="botao fio p" data-alq-passe>Ver o passe inteiro</button></div></div>';
        document.body.appendChild(m);
        m.addEventListener('click',function(ev){if(ev.target===m||ev.target.closest('[data-alq-x]'))Modal.fechar(m);if(ev.target.closest('[data-alq-passe]')){Modal.fechar(m);if(DZX.passeGaveta){irSlide(slides.indexOf($('#dz-s-passe')),true);DZX.passeGaveta(true)}}});
        $('#pt-vip').setAttribute('aria-haspopup','dialog');$('#pt-vip').addEventListener('click',function(){Modal.abrir(m,this)})})();
      /* 13/12, palavras do dono: "deve ser um canal de checkout pra adquirir tokens do vip e ja' fazer o pagamento recebimento no paypal".
         Dados em dados/checkout_vip.json. Sem client-id publica e sem preco (pendentes do dono) o botao do PayPal fica desligado: nada se inventa. */
      json('dados/checkout_vip.json').then(function(CK){
        var PC=CK.pacotes||[],moe=CK.moeda||'BRL',cid=String(CK.paypal_client_id||'').trim(),esc2=esc;
        function reais(v){return v==null?'Preço a definir':Number(v).toLocaleString('pt-BR',{style:'currency',currency:moe})}
        var mk=document.createElement('div');mk.className='modal m-tk-m';mk.id='m-tokens';mk.setAttribute('role','dialog');mk.setAttribute('aria-modal','true');mk.setAttribute('aria-labelledby','tk-tit');mk.hidden=true;
        mk.innerHTML='<p class="tk-neon" aria-hidden="true"><b>BESTIAL</b><span>loja de Praga</span></p><div class="m-caixa m-tk"><button class="m-x" type="button" aria-label="Fechar" data-tk-x>&#215;</button>'+
          '<p class="rot">Checkout · trilha dourada</p><h3 class="tk-tit" id="tk-tit">Comprar tokens do VIP</h3>'+
          '<p class="tk-lead">O VIP abre com <b>'+(+CK.vip_tokens||790).toLocaleString('pt-BR')+' tokens</b>. Escolha o pacote e pague pelo PayPal; os tokens caem na conta do jogo ligada ao e-mail.</p>'+
          '<ol class="tk-passos"><li class="on">Pacote</li><li>Conta</li><li>Pagamento</li></ol><p class="tk-et"><b>1 ·</b> Selecionar pacote</p>'+
          '<div class="tk-pacotes" role="radiogroup" aria-label="Pacotes de tokens">'+PC.map(function(p,i){return '<label class="tk-pac"><input type="radio" name="tk-pac" value="'+i+'"'+(i?'':' checked')+'><span class="tk-moeda" aria-hidden="true"></span><b>'+(+p.tokens).toLocaleString('pt-BR')+' tokens</b><small>'+esc2(p.titulo||'')+'</small><em>'+esc2(p.texto||'')+'</em><strong class="'+(p.preco==null?'tk-pend':'')+'">'+reais(p.preco)+'</strong></label>'}).join('')+'</div>'+
          '<label class="tk-campo"><span class="tk-et"><b>2 ·</b> E-mail da conta do jogo<small>O mesmo e-mail da lista de espera.</small></span><input type="email" id="tk-mail" autocomplete="email" placeholder="o mesmo da lista de espera" required></label>'+
          '<p class="tk-et"><b>3 ·</b> Método de pagamento</p><div class="tk-met" role="radiogroup" aria-label="Método de pagamento">'+[['pix','Pix'],['paypal','PayPal'],['cartao','Cartão']].map(function(x){return '<label><input type="radio" name="tk-met" value="'+x[0]+'"'+(x[0]==='paypal'?' checked':'')+'>'+x[1]+'</label>'}).join('')+'</div>'+
          '<div class="tk-pagar"><div id="tk-paypal"></div><button type="button" class="rc-bt g tk-fim tk-pp-off" aria-describedby="tk-aviso">Finalizar compra</button>'+
          '<p class="tk-aviso mono" id="tk-aviso" role="status"></p></div>'+
          '<p class="tk-nota">Pagamento processado pelo PayPal: o site não vê nem guarda cartão ou senha.</p></div>';
        document.body.appendChild(mk);
        var av=$('#tk-aviso',mk),off=$('.tk-pp-off',mk),caixa=$('#tk-paypal',mk),mail=$('#tk-mail',mk),passos=$$('.tk-passos li',mk);
        function pac(){var r=$('input[name=tk-pac]:checked',mk);return PC[r?+r.value:0]}
        function passo(n){passos.forEach(function(li,i){li.classList.toggle('on',i<=n)})}
        function met(){return ($('input[name=tk-met]:checked',mk)||{}).value}
        function pronto(){var p=pac();return cid&&p&&p.preco!=null&&met()!=='pix'}   /* cartao passa pelo proprio PayPal; o Pix espera o servico que o dono escolher */
        function aviso(){var p=pac(),falta=[],k=met();if(k==='pix')falta.push('o serviço de Pix');else if(!cid)falta.push('a conta PayPal');if(!p||p.preco==null)falta.push('o preço');
          av.textContent=falta.length?'Pagamento em preparação: falta definir '+falta.join(' e ')+'. Deixe seu e-mail na lista de espera e avisamos quando abrir.':'';off.hidden=!falta.length;caixa.hidden=!!falta.length}
        var sdk=null;function carregar(){if(sdk)return sdk;sdk=new Promise(function(ok,er){var s=document.createElement('script');
          s.src='https://www.paypal.com/sdk/js?client-id='+encodeURIComponent(cid)+'&currency='+encodeURIComponent(moe)+'&locale=pt_BR&intent=capture';s.onload=ok;s.onerror=er;document.head.appendChild(s)});return sdk}
        function botoes(){if(!pronto()||caixa.childElementCount)return;carregar().then(function(){
          window.paypal.Buttons({style:{layout:'vertical',color:'gold',shape:'rect',label:'pay'},
            onClick:function(d,a){if(!mail.checkValidity()){mail.reportValidity();return a.reject()}passo(2);return a.resolve()},
            createOrder:function(d,a){var p=pac();return a.order.create({purchase_units:[{description:'BESTIAL · '+p.tokens+' tokens',custom_id:p.id+'|'+mail.value,amount:{currency_code:moe,value:Number(p.preco).toFixed(2)}}]})},
            onApprove:function(d,a){return a.order.capture().then(function(r){av.textContent='Pagamento recebido. Ordem '+r.id+'. Os tokens entram na conta '+mail.value+' assim que o servidor confirmar.';console.info('[checkout] PAGO: ordem '+r.id+', status '+r.status)})},
            onError:function(e){av.textContent='O PayPal não concluiu o pagamento. Nada foi cobrado; tente de novo.';console.warn('[checkout] erro do PayPal: '+e)}}).render(caixa)
        },function(){av.textContent='O PayPal não carregou. Tente de novo em instantes.';console.warn('[checkout] o SDK do PayPal NAO carregou')})}
        mk.addEventListener('change',function(ev){if(/^tk-(pac|met)$/.test(ev.target.name)){aviso();botoes()}});
        off.addEventListener('click',function(){if(!mail.checkValidity()){mail.reportValidity();return}passo(2);aviso();av.classList.remove('pulsa');void av.offsetWidth;av.classList.add('pulsa')});
        mail.addEventListener('input',function(){passo(mail.checkValidity()?1:0)});
        mk.addEventListener('click',function(ev){if(ev.target===mk||ev.target.closest('[data-tk-x]'))Modal.fechar(mk)});
        function abrir(g){aviso();Modal.abrir(mk,g);botoes();console.info('[checkout] aberto: '+PC.length+' pacote(s), PayPal '+(cid?'com client-id':'SEM client-id (pendente do dono)')+', preco '+(pac()&&pac().preco!=null?'definido':'PENDENTE do dono')+' -> botao '+(pronto()?'LIGADO':'desligado'))}
        document.addEventListener('click',function(ev){var b=ev.target.closest('[data-tk-abrir]');if(!b)return;ev.preventDefault();var mv=$('#m-vip');if(mv&&!mv.hidden)Modal.fechar(mv);abrir(b)});
        var pv=$('#pt-vip');if(pv&&!$('#pt-comprar')){var bc=document.createElement('button');bc.type='button';bc.id='pt-comprar';bc.className='pt-comprar';bc.setAttribute('data-tk-abrir','');bc.setAttribute('aria-haspopup','dialog');
          bc.innerHTML='<span class="tk-moeda" aria-hidden="true"></span>Adquirir tokens';pv.after(bc)}
        console.info('[checkout] canal de tokens pronto: '+PC.length+' pacote(s); PayPal '+(cid?'configurado':'aguardando a client-id do dono'))
      },function(){console.warn('[checkout] dados/checkout_vip.json NAO carregou: sem canal de compra')});
      var rec=$('#ps-rec'),cs=$('#pt-casas');if(cs){var tk='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        var u3=$('#pt-3d');if(u3)u3.insertAdjacentHTML('afterbegin','<li class="pr" aria-label="degrau já alcançado">'+tk+'</li><li class="pr" aria-label="degrau já alcançado">'+tk+'</li>');
        cs.innerHTML=(rec?[].slice.call(rec.children).map(function(li){var b=$('b',li),sp=$('span',li),sv=$('svg',li);return '<li class="ou"><b>'+esc(b?b.textContent:'')+'</b><span>'+esc(sp?sp.textContent:'')+'</span></li>'}).join(''):'')}
    }

    /* pedido de 11/12 (C1, C2, C4): as armas comecam deitadas sobre a bancada (contorno branco na escolha); so' a escolhida vai para o fundo preto,
       sozinha, e gira. O painel de numeros fica discreto; as skins abrem em leque; o pedido de customizacao fica guardado no navegador.
       PONTO DE INTEGRACAO: os pedidos (localStorage 'bestial_pedidos_custom') ainda nao sao enviados a nenhum servidor: o dono decide o servico. */
    (function(){var sl=$('#dz-s-armas'),mn=$('#a-minis'),pa=$('#a-palco'),cu=$('#custom');if(!sl||!mn||!pa)return;
      var barra=document.createElement('div');barra.className='ar-barra';
      barra.innerHTML='<button type="button" data-ar="banca">&#8592; Bancada</button><button type="button" data-ar="skins" aria-expanded="false">Skins</button><button type="button" data-ar="comp" aria-expanded="false">Comparar</button><button type="button" data-ar="pedir" class="pd">Pedir esta customização</button><span class="ar-msg mono" role="status" aria-live="polite"></span>';
      pa.appendChild(barra);
      var dica=document.createElement('p');dica.className='ar-dica mono';dica.textContent='escolha uma arma sobre a bancada';sl.appendChild(dica);
      function estado(foco){sl.classList.toggle('ar-foco',foco);sl.classList.toggle('ar-banca',!foco);raiz.classList.toggle('ar-gira',foco||!ON);
        if(!foco){sl.classList.remove('ar-skins','ar-comp');$$('[aria-expanded]',barra).forEach(function(x){x.setAttribute('aria-expanded','false')})}refrescar()}
      /* pedido de 12/12 (D3): "se o usuario chegar o mouse ela deve parar para nao ficar enjoativo" */
      var gz=$('.a-giro',sl)||$('#a-giro');if(gz){gz.addEventListener('pointerenter',function(){window.__arPausa=1});gz.addEventListener('pointerleave',function(){window.__arPausa=0})}
      else console.warn('[armas] nao achei o palco do giro (.a-giro): a arma nao para com o mouse');
      if(ON){estado(false);mn.addEventListener('click',function(e){if(e.target.closest('button')){estado(true);ocioAte=agora()+60000}});}else raiz.classList.add('ar-gira');
      /* pedido de 11/12, corrigido pelo dono na mesma noite: "as armas precisam respeitar as proporcoes", "defina o tamanho da mesa e
         atribua cada arma", "as armas devem estar em render no blender apos o trellis criar a base da mesh".
         A bancada e' UM RENDER do Blender (bancada_cena.py): a mesa e' a malha do Trellis com medida definida e cada arma e' o modelo 3D
         no comprimento real. O site so' poe por cima o contorno branco e a etiqueta (nome + metros) de cada arma; a arma sob o mouse
         sai do mapa de identificacao (img/bancada/ids.png). Sem o JSON, fica a bancada em imagem de antes (e o console avisa). */
      if(ON)json('dados/bancada_cena.json').then(function(B){
        var cx=document.createElement('div');cx.className='ar-cena';
        cx.innerHTML='<img class="ar-cena-img" src="'+B.imagem+'" alt="Bancada com as armas do jogo, cada uma no tamanho real" loading="lazy">';
        sl.insertBefore(cx,sl.firstChild.nextSibling);
        var pecas={},quente=null,ids=null,iw=0,ih=0,n=0,alt=0;
        function acender(z){if(z===quente)return;if(quente){quente.f.classList.remove('on');quente.et.classList.remove('on')}quente=z;if(z){z.f.classList.add('on');z.et.classList.add('on')}cx.style.cursor=z?'pointer':''}
        $$('button',mn).forEach(function(bt){var im=$('img',bt),id=im&&(/([a-z_]+)_mini\.png/.exec(im.getAttribute('src'))||[])[1],A=id&&B.armas[id];
          if(!A){console.warn('[armas] bancada: '+(id||bt.textContent.trim())+' nao esta\' no render, fica so\' na lista');return}
          var f=document.createElement('img'),et=document.createElement('span'),c=A.caixa,nome=$('span',bt)?$('span',bt).firstChild.textContent.trim():id;
          f.className='ar-fio';f.alt='';f.src=A.fio;f.style.cssText='left:'+c[0]+'%;top:'+c[1]+'%;width:'+c[2]+'%;height:'+c[3]+'%';
          et.className='ar-et mono';et.innerHTML='<b>'+esc(nome)+'</b> '+A.comp_m.toFixed(2).replace('.',',')+' m';et.style.left=(c[0]+c[2]/2)+'%';et.style.top=(c[1]+c[3])+'%';
          if(c[3]<6&&c[1]>55&&(alt++)%2){et.style.top=c[1]+'%';et.classList.add('cima')}   /* armas pequenas do tampo: etiqueta alternada em cima e embaixo para nao encavalar */
          cx.appendChild(f);cx.appendChild(et);var z={bt:bt,f:f,et:et};pecas[A.i]=z;n++;
          bt.addEventListener('focus',function(){acender(z)});bt.addEventListener('blur',function(){acender(null)})});
        var mi=new Image();mi.onload=function(){var c=document.createElement('canvas');iw=c.width=mi.naturalWidth;ih=c.height=mi.naturalHeight;var x=c.getContext('2d');x.drawImage(mi,0,0);ids=x.getImageData(0,0,iw,ih).data};mi.src=B.ids;
        cx.addEventListener('pointermove',function(e){if(!ids)return;var r=cx.getBoundingClientRect(),px=Math.floor((e.clientX-r.left)/r.width*iw),py=Math.floor((e.clientY-r.top)/r.height*ih);
          acender(px>=0&&py>=0&&px<iw&&py<ih?pecas[Math.round(ids[(py*iw+px)*4]/16)]||null:null)});
        cx.addEventListener('pointerleave',function(){acender(null)});
        cx.addEventListener('click',function(){if(quente)quente.bt.click()});
        function medir(){var H=sl.clientHeight,h=Math.max(240,H-(sl.classList.contains('tem-cab3')?268:150)),w=h*16/9;cx.style.width=w+'px';cx.style.height=h+'px'}   /* cabe entre o titulo e o controlador, inteira */
        medir();window.addEventListener('resize',medir);
        var placa=document.createElement('p');placa.className='ar-mesa mono';placa.innerHTML='Sala de arsenal · mesa <b>'+B.mesa_m[0].toFixed(2).replace('.',',')+' × '+B.mesa_m[1].toFixed(2).replace('.',',')+' m</b> · cada arma no comprimento real';sl.appendChild(placa);
        sl.classList.add('ar-render');
        console.info('[armas] bancada renderizada: mesa de '+B.mesa_m[0]+' x '+B.mesa_m[1]+' m, '+n+' armas com contorno e medida'+((B.faltam||[]).length?', fora do render: '+B.faltam.join(', '):''));
      }).catch(function(e){console.warn('[armas] bancada renderizada nao carregou ('+(e&&e.message)+'): fica a bancada em imagem')});
      barra.addEventListener('click',function(e){var b2=e.target.closest('button');if(!b2)return;var k=b2.getAttribute('data-ar');ocioAte=agora()+60000;
        if(k==='banca')estado(false);
        else if(k==='skins'||k==='comp'){var c='ar-'+k,on=!sl.classList.contains(c);sl.classList.remove('ar-skins','ar-comp');sl.classList.toggle(c,on);$$('[aria-expanded]',barra).forEach(function(x){x.setAttribute('aria-expanded',x===b2&&on?'true':'false')})}
        else if(k==='pedir'){var esc2=$$('#cu-fila button[aria-pressed="true"]').map(function(x){return x.textContent.trim()}),aba=($('#cu-abas [aria-selected="true"]')||{}).textContent||'',
            ped={arma:($('#a-nome')||{}).textContent||'',aba:aba.trim(),escolha:esc2,quando:new Date().toISOString()},L=[];
          try{L=JSON.parse(localStorage.getItem('bestial_pedidos_custom')||'[]')}catch(x){}L.push(ped);var ok=true;try{localStorage.setItem('bestial_pedidos_custom',JSON.stringify(L))}catch(x){ok=false}
          $('.ar-msg',barra).textContent=ok?'Pedido anotado neste navegador ('+L.length+'). O envio ao jogo ainda não está ligado.':'Não foi possível guardar o pedido neste navegador.';
          console.info('[armas] pedido de customizacao '+(ok?'guardado':'NAO guardado')+': '+JSON.stringify(ped))}});
      /* o leque: o angulo de cada amostra sai do numero de amostras da aba aberta */
      function leque(){var bs=$$('#cu-fila button'),n=bs.length,passo=Math.min(13,92/Math.max(1,n));bs.forEach(function(x,i){x.style.setProperty('--a',((i-(n-1)/2)*passo).toFixed(1)+'deg')})}
      var cf=$('#cu-fila');if(cf&&window.MutationObserver){new MutationObserver(leque).observe(cf,{childList:true});leque()}
      document.addEventListener('keydown',function(e){if(e.key==='Escape'&&sl.classList.contains('ar-foco')&&sl.classList.contains('on')&&!$('.modal:not([hidden])'))estado(false)});
    })();

    /* cascata · campanha: cada ato toca o seu vídeo (dados/campanha.json; composições do material do jogo) */
    json('dados/campanha.json').then(function(C){
      var vs=(C||{}).videos||[],atos=$$('#atos .ato'),filme=$('#cp-filme'),sel=-1;if(!vs.length||!filme)return;
      function escolher(k,toca){sel=k;var v=vs[k]||vs[0];atos.forEach(function(a,i){a.classList.toggle('sel',i===k);a.setAttribute('aria-pressed',i===k?'true':'false')});
        filme.pause();filme.poster=v.poster||'';filme.setAttribute('data-src',v.arquivo);filme.removeAttribute('src');filme.load();
        $('#cp-leg').textContent=v.legenda||'';$('#cp-video').classList.remove('tocando');filme.controls=false;if(toca)tocarV()}
      function tocarV(){if(!filme.getAttribute('src'))filme.src=filme.getAttribute('data-src');$('#cp-video').classList.add('tocando');filme.controls=true;var p=filme.play();if(p&&p.catch)p.catch(function(){})}
      $('#cp-play').addEventListener('click',tocarV);
      filme.addEventListener('ended',function(){$('#cp-video').classList.remove('tocando');if(sel<vs.length-1)escolher(sel+1,true)});
      atos.forEach(function(a,i){a.setAttribute('role','button');a.addEventListener('click',function(e){if(e.target.closest('a'))return;escolher(i,true)});
        a.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();escolher(i,true)}})});
      naTela($('#cp-video'),function(v){if(!v)filme.pause()});
      escolher(0,false);
    }).catch(function(){var v=$('#cp-video');if(v)v.hidden=true});

    /* cascata · o sangue e o inimigo */
    var Q=S.inquisicao||{};if($('#tri-inq-txt'))$('#tri-inq-txt').textContent=($('.inq-txt')||{}).textContent||'';
    var im=$('#tri-inq-img');if(im)im.innerHTML=(Q.armas||[]).slice(0,3).map(function(a){return '<img src="'+esc(a.img)+'" alt="" loading="lazy">'}).join('')+(Q.soldados||[]).map(function(s){return '<b>'+esc(s.nome)+'</b>'}).join('');
    var sk=$('#so-krysa');if(sk)sk.addEventListener('click',function(){var k=$('#mesa-krysa');if(k)k.click()});
    salaOps();
    /* pedido de 12/12 (B7): o quadro vira painel de detetive. Polaroid na proporcao real (moldura 88 x 107, foto quadrada), alfinete, fio vermelho
       entre as pecas da mesma categoria; clicar numa foto a traz para a frente da tela, com o fundo borrado. A ficha completa segue no mesmo dialogo. */
    (function(){var sp=$('#int-mural .im-cx'),PR=(MO||{}).props||[];if(!sp||!PR.length){console.warn('[quadro] painel de detetive NAO montado: '+(sp?'dados/moda.json sem props':'falta a sala'));return}
      var cats=[];PR.forEach(function(p){if(cats.indexOf(p.categoria)<0)cats.push(p.categoria)});
      function mini(p){return String(p.imagem||'').replace(/\.png$/,'.webp')}
      var dt=document.createElement('div');dt.className='dt';dt.setAttribute('aria-label','Painel de detetive: os objetos de cena');
      /* referencia do dono (12/12, Site/referencias/PEDIDO_DO_DONO_12-12.md): mural escuro sob uma lampada, mapa no centro, fotos em volta e fios vermelhos
         saindo de um ponto do mapa ate' cada foto; bilhetes amarelos com o nome de cada grupo. Lugares fixos (em % do mural) para nao sobrepor. */
      var ESQ=[[7,19],[17.5,23],[27.5,18],[6.5,51],[16.5,54],[7.5,82],[18.5,84],[28.5,80]],DIR=ESQ.map(function(q){return [100-q[0],q[1]]}),usoE=0,usoD=0,html='',notas='';
      var NOTA=[[28.2,50],[71.8,50],[50,90]];
      cats.forEach(function(c,ci){var its=PR.map(function(p,i){return [p,i]}).filter(function(x){return x[0].categoria===c}),lado=(ci===0&&its.length<=ESQ.length)?'e':'d';
        its.forEach(function(x,k){var q=lado==='e'?ESQ[usoE++]:DIR[usoD++];if(!q){q=lado==='e'?DIR[usoD++]:ESQ[usoE++]}if(!q)return;
          html+='<button type="button" class="dt-pol" data-p="'+x[1]+'" data-c="'+ci+'" style="left:'+q[0]+'%;top:'+q[1]+'%;--r:'+[-5,3,-2,6,-3,2,-6,4][(k+ci)%8]+'deg;--t:'+[1.12,.86,1,.92,1.16,.84,1.06,.9][(k*3+ci)%8]+'"><i class="dt-pino" aria-hidden="true"></i><img src="'+esc(mini(x[0]))+'" alt="" decoding="async"><b>'+esc(x[0].nome)+'</b></button>'});
        var n=NOTA[ci%NOTA.length];notas+='<p class="dt-nota" style="left:'+n[0]+'%;top:'+n[1]+'%;--r:'+[-4,3,-2][ci%3]+'deg"><b>'+esc(c)+'</b><span>'+its.length+' peças</span></p>'});
      var TB=((D.cidade||{}).tabloide)||{},LN=(TB.lendas||[]).filter(function(l){return l&&l.manchete}),RC=[[41,9.5,-3],[59.5,10.5,2.5],[39,88.5,2],[62,88,-2.5]],rec='';
      RC.forEach(function(q,k){var l=LN[k];if(!l)return;rec+='<button type="button" class="dt-rec" data-rec="'+k+'" style="left:'+q[0]+'%;top:'+q[1]+'%;--r:'+q[2]+'deg" aria-label="Recorte do jornal: '+esc(l.manchete)+'"><i class="dt-pino" aria-hidden="true"></i>'+
        '<small>'+esc(TB.titulo||'')+'</small><b>'+esc(l.manchete)+'</b><span>'+esc(String(l.chamada||'').split('\n')[0])+'</span></button>'});
      if(!rec)console.warn('[quadro] recortes de jornal NAO montados: dados/projeto.json sem cidade.tabloide.lendas');
      dt.innerHTML='<i class="dt-lampada" aria-hidden="true"></i><div class="dt-mural"><figure class="dt-mapa"><img src="img/mapa_praga_linhas.svg" alt="Mapa de Praga em linhas" loading="lazy"><figcaption class="mono">Praha · Hradčany · '+PR.length+' peças de cena</figcaption></figure>'+
        '<svg class="dt-fios" aria-hidden="true"></svg>'+html+notas+rec+'</div>';
      /* os fios: do alfinete de cada foto ate' um ponto no mapa (perto do centro, um pouco espalhado), medidos na tela */
      function fios(){var mu=$('.dt-mural',dt),sv=$('.dt-fios',dt),mp=$('.dt-mapa',dt);if(!mu||!mu.clientWidth)return;var r0=mu.getBoundingClientRect(),rm=mp.getBoundingClientRect(),W=r0.width,H=r0.height,s='',n=0;
        var cx=rm.left-r0.left+rm.width*.5,cy=rm.top-r0.top+rm.height*.46;
        $$('.dt-pol,.dt-rec',dt).forEach(function(b,k){var x=b.offsetLeft,y=b.offsetTop-b.offsetHeight*.5+2,tx=cx+Math.cos(k*2.4)*rm.width*.16,ty=cy+Math.sin(k*2.4)*rm.height*.2;
          s+='<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'L'+tx.toFixed(1)+' '+ty.toFixed(1)+'"/><circle cx="'+tx.toFixed(1)+'" cy="'+ty.toFixed(1)+'" r="4"/>';n++});
        sv.setAttribute('viewBox','0 0 '+W.toFixed(0)+' '+H.toFixed(0));sv.innerHTML=s;
        if(!fios.avisou){fios.avisou=true;console.info('[quadro] mural medido: '+Math.round(W)+' x '+Math.round(H)+' px, '+n+' fios do mapa ate\' as fotos e os recortes ('+$$('.dt-rec',dt).length+' recortes de jornal)')}}
      window.addEventListener('resize',function(){setTimeout(fios,60)});
      if(window.MutationObserver)new MutationObserver(function(){setTimeout(fios,80);setTimeout(fios,700)}).observe(sp,{attributes:true,attributeFilter:['data-vista']});
      sp.appendChild(dt);
      function fechar(){var z=$('.dt-zoom');if(z){z.remove();raiz.classList.remove('dt-aberto');if(fechar.de)fechar.de.focus()}}
      function abrir(i,de){fechar();var p=PR[i];if(!p)return;fechar.de=de;var z=document.createElement('div');z.className='dt-zoom';z.setAttribute('role','dialog');z.setAttribute('aria-modal','true');z.setAttribute('aria-label',p.nome);
        z.innerHTML='<figure class="dt-grande"><i class="dt-pino" aria-hidden="true"></i><img src="'+esc(mini(p))+'" alt="'+esc(p.nome)+'"><figcaption><b>'+esc(p.nome)+'</b><span class="mono">'+esc(p.categoria||'')+(p.subcategoria?' · '+esc(p.subcategoria):'')+'</span></figcaption></figure>'+
          '<div class="dt-acoes"><button type="button" class="botao p" data-dt="ficha">Abrir a ficha</button><button type="button" class="botao fio p" data-dt="x">Fechar</button></div>';
        document.body.appendChild(z);raiz.classList.add('dt-aberto');
        z.addEventListener('click',function(e){var b=e.target.closest('[data-dt]');if(b&&b.getAttribute('data-dt')==='ficha'){fechar();var q=$('#quadro-props .qp[data-p="'+i+'"]');if(q)q.click();else console.warn('[quadro] ficha de "'+p.nome+'" nao encontrada no quadro antigo');return}
          if(b||!e.target.closest('.dt-grande'))fechar()});
        var bf=$('[data-dt="ficha"]',z);if(bf)bf.focus();console.info('[quadro] foto ampliada: '+p.nome+' ('+Math.round($('.dt-grande img',z).getBoundingClientRect().width)+' px), fundo borrado')}
      dt.addEventListener('click',function(e){var b=e.target.closest('.dt-pol');if(b){abrir(+b.getAttribute('data-p'),b);return}
        var r=e.target.closest('.dt-rec');if(r){var j=$('#mesa-jornal');if(j){j.click();console.info('[quadro] recorte clicado: abre o jornal')}else console.warn('[quadro] recorte clicado, mas o botao do jornal (#mesa-jornal) nao existe')}});
      window.addEventListener('keydown',function(e){if(e.key==='Escape'&&$('.dt-zoom')){e.stopImmediatePropagation();fechar()}});
      console.info('[quadro] painel de detetive montado: '+PR.length+' polaroids em '+cats.length+' categorias')})();
    var kn=$('#fk-notif');if(kn&&kn.textContent&&$('#tri-fone-msg'))$('#tri-fone-msg').textContent=kn.textContent;

    /* cascata · modelo de combate: só texto que o site já publicava */
    var U=D.universo||{},cb=$('#cb-grade');
    if(cb)cb.innerHTML=[['Arsenal',(D.armas||{}).rack],['Ressonância',U.ressonancia_nota],['Abatido e ULTIMATE',U.ultimate]]
      .filter(function(c){return c[1]}).map(function(c){return '<article class="vidro"><h3>'+esc(c[0])+'</h3><p>'+esc(c[1])+'</p></article>'}).join('');
    /* 19/12 (UX): sentidos e cacada estavam escritos aqui e de novo no lugar deles; agora este bloco leva ate' la' */
    if(cb&&!$('.cb-liga'))cb.insertAdjacentHTML('afterend','<p class="cb-liga"><a class="botao fio p" href="#sentidos">Sentidos · segure X</a><a class="botao fio p" href="#leis">O pacto e a caçada</a><a class="botao fio p" href="#armas">Ver as armas</a></p>');

    /* cadastro · bastidores e Trégua: o log espelha as últimas linhas do Output Log; as redes são as do "passar o convite adiante" */
    var tt=$('#term-tela'),tg=$('#tg-tela');
    if(tt&&tg){var ls=[].slice.call(tt.children).slice(-9);krysaPC(tt,null)}
    var SI=S.site||{},url=squad(SI.url||location.href.split('#')[0].split('?')[0],SI.texto_de_convite),txt=SI.texto_de_convite||document.title,rd=$('#tg-redes');
    if(rd){rd.innerHTML=((S.compartilhar||{}).redes||[]).filter(function(r){return r.url}).map(function(r){
        return '<a href="'+esc(r.url.replace('{url}',encodeURIComponent(url)).replace('{texto}',encodeURIComponent(txt)))+'" target="_blank" rel="noopener" aria-label="Compartilhar no '+esc(r.nome)+'"><img src="'+esc(r.icone)+'" alt="" width="22" height="22"></a>'}).join('')+
        '<button type="button" id="tg-copiar" aria-label="Copiar o endereço do convite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h11v12H9zM5 15H4V3h11v2"/></svg></button>';
      $('#tg-copiar').addEventListener('click',function(){var e=$('#tg-estado');(navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(function(){e.textContent='Endereço copiado.'},function(){e.textContent=url})})}
    var lc=$('#tg-lacre');if(lc)lc.addEventListener('click',function(){navegar($('#lista'))});

    areaDaBanda(D);passe3D();json('dados/ornamentos3d.json').then(function(m){DZ.pecas3d=m.pecas||[]},function(){DZ.pecas3d=[]}).then(function(){convite3D();orn3D()});
    pronto=true;pintar._nome=null;if(ON)pintar();else chegou('x');
    if(!ON){P.praga=1;P.carro=.5}
  }

  /* ---------- passe: as peças em 3D (GLB gerados no TRELLIS a partir das imagens do catálogo). Cada cartão é um palco3D da própria página:
     gira sozinho, e o ponteiro arrastando gira na mão. Sem WebGL ou sem o arquivo, o cartão some e o slide segue inteiro. ---------- */
  /* sala de operacoes: as lendas das esculturas narradas na tela do celular (dados/narracoes.json: audio + trechos com tempo) */
  function salaOps(){
    var ul=$('#so-pecas');if(!ul)return;
    /* pedido de 12/12 (B11): o celular sai; cada lenda e' um banner com a imagem da escultura. Clicar toca a narracao (o trecho falado aparece no proprio banner)
       e "saber mais" abre o texto inteiro, separado em o que e' real e o que virou no jogo. */
    var IMG={nepomuk:'img/props/estatua_nepomuk.webp',leao_vermelho:'img/props/leao_vermelho.webp',judas_tadeu:'img/estatua_judas_tadeu.jpg',gargula:'img/props/gargula.webp'};
    var gr=ul.closest('.so-grade');if(gr)gr.classList.add('so-banners');
    (function(){var k=$('#so-krysa'),ac=$('.so-acoes');if(k&&ac)ac.appendChild(k)})();
    json('dados/narracoes.json').then(function(N){
      var L=(N.pecas||[]).filter(function(p){return p.arquivo&&p.trechos&&p.trechos.length}),at=-1,som=new Audio();som.preload='none';salaSom=som;
      function mmss(s){s=Math.round(s);return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
      function texto(p,campo){return p.trechos.filter(function(x){return (x.campo==='jogo')===(campo==='jogo')}).map(function(x){return esc(x.texto)}).join(' ')}
      ul.innerHTML=L.map(function(p,i){var im=IMG[p.id],real=texto(p,'real'),jogo=texto(p,'jogo');
        return '<li class="so-b" data-i="'+i+'"><button type="button" class="so-b-toca" data-i="'+i+'" aria-pressed="false" aria-label="Ouvir a lenda: '+esc(p.nome)+'">'+
          (im?'<img src="'+im+'" alt="" loading="lazy">':'<span class="so-b-sem mono">sem imagem</span>')+'<i aria-hidden="true"></i><span class="so-b-dur mono">'+mmss(p.duracao||0)+'</span></button>'+
          '<div class="so-b-txt"><p class="mono so-b-tag">lenda narrada</p><h3>'+esc(p.nome)+'</h3><p class="so-b-fala" aria-live="polite">'+esc(p.trechos[0].texto)+'</p><div class="so-b-prog" aria-hidden="true"><i></i></div>'+
          '<details class="so-b-mais"><summary>Saber mais</summary>'+(real?'<p><b class="mono">O que é real</b>'+real+'</p>':'')+(jogo?'<p><b class="mono j">No jogo</b>'+jogo+'</p>':'')+'</details></div></li>'}).join('');
      var sem=L.filter(function(p){return !IMG[p.id]}).map(function(p){return p.id});
      console.info('[lendas] '+L.length+' banners no lugar do celular'+(sem.length?'; SEM imagem: '+sem.join(', '):', todos com imagem'));
      function cartao(i){return $('.so-b[data-i="'+i+'"]',ul)}
      function marca(){$$('.so-b',ul).forEach(function(c,i){var on=i===at;c.classList.toggle('on',on);c.classList.toggle('toca',on&&!som.paused);$('.so-b-toca',c).setAttribute('aria-pressed',on&&!som.paused?'true':'false')})}
      function escolher(i){var p=L[i];if(!p)return;if(i===at){if(som.paused)som.play();else som.pause();return}
        at=i;som.src=p.arquivo;som.play().catch(function(){});marca()}
      ul.addEventListener('click',function(e){var b=e.target.closest('.so-b-toca');if(b)escolher(+b.getAttribute('data-i'))});
      ['play','pause','ended'].forEach(function(n){som.addEventListener(n,marca)});
      som.addEventListener('timeupdate',function(){var p=L[at],c=cartao(at);if(!p||!c)return;var t=som.currentTime,tr=null;p.trechos.forEach(function(x){if(t>=x.inicio-.2)tr=x});
        var fala=$('.so-b-fala',c),tag=$('.so-b-tag',c);
        if(tr){if(fala.textContent!==tr.texto)fala.textContent=tr.texto;tag.textContent=tr.campo==='jogo'?'no jogo':'o que é real';tag.classList.toggle('j',tr.campo==='jogo')}
        $('.so-b-prog i',c).style.width=(100*t/(som.duration||p.duracao||1)).toFixed(1)+'%'});
    }).catch(function(e){ul.innerHTML='<li class="mono">As lendas ainda não foram carregadas.</li>';console.warn('[lendas] dados/narracoes.json nao carregou: '+(e&&e.message))});
  }


  /* ---- referência 10 · computador do Krysa: o mesmo Output Log, agora correndo linha a linha como um tail -f ---- */
  function krysaPC(tt,tg){
    var todas=[].slice.call(tt.children).map(function(l){return l.textContent}).filter(Boolean),i=0,cmd=$('#kr-cmd'),txt='tail -f bastidores.log',c=0;
    if(cmd){var tc=setInterval(function(){cmd.textContent=txt.slice(0,++c);if(c>=txt.length)clearInterval(tc)},70)}
    if(!tg||todas.length<3||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    setInterval(function(){if(document.hidden)return;var p=document.createElement('p');p.textContent=todas[i++%todas.length];p.className='kr-nova';tg.appendChild(p);
      while(tg.children.length>9)tg.removeChild(tg.firstChild)},1700);
  }

  /* ---- referência 10 · squad de 3: você + 2 amigos. Estado só neste aparelho (localStorage).
     PONTO DE INTEGRAÇÃO: quando o dono escolher o serviço de cadastro, quem chega com ?squad=CODIGO grava o código junto do
     cadastro, e a contagem das vagas 2 e 3 vem de lá (ver Site/ARQUITETURA_DE_DADOS.md, "Squad do convite"). ---- */
  function squad(base,texto){
    var L={ler:function(k){try{return localStorage.getItem(k)}catch(e){return null}},por:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
    var cod=L.ler('bestial.squad.codigo');
    if(!cod){var abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=window.crypto&&crypto.getRandomValues?crypto.getRandomValues(new Uint8Array(6)):[1,2,3,4,5,6].map(function(){return Math.random()*256|0});
      cod=[].map.call(r,function(n){return abc[n%abc.length]}).join('');L.por('bestial.squad.codigo',cod)}
    var veio=(/[?&]squad=([A-Z0-9]{4,10})/.exec(location.search)||[])[1];
    if(veio&&veio!==cod)L.por('bestial.squad.convidado',veio);else veio=L.ler('bestial.squad.convidado');
    var eu=false;try{eu=!!localStorage.getItem('bestial.lista.rascunho')}catch(e){}
    var v=$('#sq-vagas'),c=$('#sq-cod'),n=$('#sq-nota');if(c)c.textContent=cod;
    if(v)v.innerHTML='<li class="'+(eu?'ok':'eu')+'"><b>1</b><span>Você</span><small>'+(eu?'cadastro iniciado neste aparelho':'<a href="#lista">cadastre-se na lista</a>')+'</small></li>'+
      [2,3].map(function(k){return '<li class="sq-am"><b>'+k+'</b><label class="sq-campo"><span class="so-leitor">E-mail do amigo '+(k-1)+'</span><input type="email" inputmode="email" autocomplete="off" spellcheck="false" placeholder="e-mail do amigo '+(k-1)+'" data-sq="'+k+'"></label><button type="button" class="sq-enviar" data-sq="'+k+'" aria-label="Abrir o seu e-mail com o convite para o amigo '+(k-1)+'">Convidar</button><small>vaga aberta · aguardando cadastro</small></li>'}).join('');
    /* e-mail dos amigos: fica SÓ neste aparelho (localStorage) e o envio é pelo programa de e-mail de quem convida (mailto);
       o site não manda nada a servidor nenhum. PONTO DE INTEGRAÇÃO: o serviço de cadastro passa a receber codigo + convidados. */
    if(v){var am={};try{am=JSON.parse(L.ler('bestial.squad.amigos')||'{}')||{}}catch(e){}
      $$('input[data-sq]',v).forEach(function(i){var k=i.getAttribute('data-sq');if(am[k]){i.value=am[k].e||'';if(am[k].ok)marca(i,true)}
        i.addEventListener('input',function(){am[k]={e:i.value.trim(),ok:false};L.por('bestial.squad.amigos',JSON.stringify(am));marca(i,false)})});
      $$('.sq-enviar',v).forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-sq'),i=$('input[data-sq="'+k+'"]',v),e=$('#tg-estado');
        if(!i.value.trim()||!i.checkValidity()){i.focus();if(e)e.textContent='Escreva o e-mail do amigo para preparar o convite.';return}
        var t=texto||document.title;
        am[k]={e:i.value.trim(),ok:true};L.por('bestial.squad.amigos',JSON.stringify(am));marca(i,true);
        if(e)e.textContent='Convite aberto no seu e-mail. A vaga acende quando o amigo se cadastrar.';
        location.href='mailto:'+encodeURIComponent(i.value.trim())+'?subject='+encodeURIComponent('BESTIAL · convite para o squad '+cod)+'&body='+encodeURIComponent(t+'\n\n'+base+'?squad='+cod)})})}
    function marca(i,ok){var li=i.closest('li');li.classList.toggle('env',ok);$('small',li).textContent=ok?'convite preparado · aguardando cadastro':'vaga aberta · aguardando cadastro'}
    if(veio&&n)n.textContent='Você chegou pelo convite do squad '+veio+'. O código fica guardado neste aparelho e entra no seu cadastro quando a lista de espera abrir.';
    return base+'?squad='+cod;
  }

  /* ---- referência 10 · convite em 3D (Trellis, a partir da foto do envelope). Sem o GLB, fica a foto. ---- */
  function convite3D(){
    var cv=$('#tg-3d'),bt=$('#tg-lacre');if(!cv||!bt||!window.THREE||(DZ.pecas3d||[]).indexOf('ornamentos/convite')<0)return;
    var mx=0,my=0;
    bt.addEventListener('pointermove',function(e){var r=bt.getBoundingClientRect();mx=((e.clientX-r.left)/r.width-.5)*2;my=((e.clientY-r.top)/r.height-.5)*2});
    bt.addEventListener('pointerleave',function(){mx=my=0});
    obj3D(cv,'modelos/ornamentos/convite.glb',{tam:2.1,anima:function(g,t){g.rotation.y+=((mx*.6+Math.sin(t*.5)*.25)-g.rotation.y)*.06;g.rotation.x+=((.3+my*.35)-g.rotation.x)*.06;g.position.y=Math.sin(t*.9)*.03}})
      .then(function(){bt.classList.add('tem3d')}).catch(function(){});
  }

  /* um GLB sozinho num canvas transparente, centrado e na escala pedida; anima(g,t,dt,luz) roda a cada quadro */
  function obj3D(cv,arq,o){
    o=o||{};var cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(o.fov||30,1,.05,50),g=new THREE.Group();
    cena.add(g);cena.add(new THREE.AmbientLight(0xffffff,o.amb==null?.75:o.amb));
    var l1=new THREE.DirectionalLight(o.cor1||0xffe7cf,1.5);l1.position.set(2,3,4);cena.add(l1);
    var l2=new THREE.DirectionalLight(o.cor2||0xff3343,o.int2==null?1.2:o.int2);l2.position.set(-3,1.2,-2.5);cena.add(l2);
    cam.position.set(0,0,o.dist||3.4);cam.lookAt(0,0,0);
    var P=palco3D(cv,function(dt,t,P){if(o.anima)o.anima(g,t,dt,l1);P.r.render(cena,cam);P.sujo=true},{alfa:true});
    if(!P)return Promise.reject(new Error('sem WebGL'));
    P.r.setClearColor(0,0);P.r.outputEncoding=THREE.sRGBEncoding;
    P.aoMedir=function(){cam.aspect=P.w/P.h;if(o.largo){cam.fov=2*Math.atan(Math.tan(15*Math.PI/180)*Math.max(1,o.largo/cam.aspect))*180/Math.PI}cam.updateProjectionMatrix()};
    return lerGLB(arq,{pbr:true,perto:cv,aoPintar:function(){P.acordar()}}).then(function(m){
      var b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),k=(o.tam||1.7)/Math.max(s.x,s.y,s.z,1e-4);
      m.position.sub(c);g.scale.setScalar(k);g.add(m);P.medir();P.acordar();return {g:g,m:m,P:P,cena:cena,cam:cam,tam:s};
    });
  }

  /* ---- referências 2 e 6 · o desenho gótico em 3D (TRELLIS): ponteiras e florão da moldura, placa de ouro do botão e as veias
     que pulsam em volta. Cada moldura ganha um canvas transparente por trás do texto, em câmera ortográfica (1 unidade = 1 px),
     então a peça 3D cai exatamente onde estava o PNG em relevo. Se um GLB faltar, o PNG daquela peça continua. ---- */
  function orn3D(){
    if(!document.documentElement.classList.contains('dz-on'))return;
    var cache={},tem={};(DZ.pecas3d||[]).forEach(function(n){tem[n]=window.THREE?1:0});
    function glb(n,el){return (cache[n]||(cache[n]=lerGLB('modelos/'+n+'.glb',{pbr:true,perto:el}).then(function(m){
      var b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3());m.position.sub(c);
      m.traverse(function(o){if(o.material){o.material.side=THREE.DoubleSide}});
      return {m:m,s:b.getSize(new THREE.Vector3())}}))).then(function(r){var g=new THREE.Group();g.add(r.m.clone(true));g.userData.s=r.s;return g})}
    function bat(t){var f=(t*1.15)%1;return Math.exp(-Math.pow((f-.08)/.05,2))+.6*Math.exp(-Math.pow((f-.3)/.07,2))}   /* tum-tum */
    function palco(host,cls,ref){
      var cv=document.createElement('canvas');cv.className='orn-cv '+cls;cv.setAttribute('aria-hidden','true');host.insertBefore(cv,host.firstChild);
      var cena=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,-3000,3000),S={cena:cena,anim:[],arruma:[],host:host,cv:cv,forca:1};
      cena.add(new THREE.AmbientLight(0xffffff,.5));
      var luz=new THREE.DirectionalLight(0xfff1dc,1.5);luz.position.set(-.4,.8,1);cena.add(luz);S.luz=luz;
      var l2=new THREE.DirectionalLight(0xff3343,.6);l2.position.set(.8,-.4,.5);cena.add(l2);
      var P=palco3D(cv,function(dt,t,P){luz.position.x=Math.sin(t*.55)*1.4;luz.intensity+=(1.5*S.forca-luz.intensity)*.12;
        for(var i=0;i<S.anim.length;i++)S.anim[i](t);P.r.render(cena,cam);P.sujo=true},{alfa:true});
      if(!P){cv.remove();return null}
      P.r.setClearColor(0,0);P.r.outputEncoding=THREE.sRGBEncoding;S.P=P;
      P.aoMedir=function(){cam.left=-P.w/2;cam.right=P.w/2;cam.top=P.h/2;cam.bottom=-P.h/2;cam.updateProjectionMatrix();S.arrumar()};
      S.arrumar=function(){var r=(ref||host).getBoundingClientRect(),c=cv.getBoundingClientRect();
        /* caixa do hospedeiro em coordenadas da cena (y para cima, origem no centro do canvas) */
        var B={w:r.width,h:r.height,cx:r.left+r.width/2-(c.left+c.width/2),cy:(c.top+c.height/2)-(r.top+r.height/2)};
        for(var i=0;i<S.arruma.length;i++)S.arruma[i](B)};
      S.por=function(nome,fn,aoChegar){return glb(nome,host).then(function(g){cena.add(g);S.arruma.push(function(B){fn(g,g.userData.s,B)});if(aoChegar)aoChegar(g);P.medir();P.acordar();return g}).catch(function(e){console.warn('[site] ornamento 3D '+nome+':',e.message)})};
      return S;
    }
    /* as veias: a malha do TRELLIS assada em imagem (img/veias/ramo.webp), sem gastar contexto WebGL (a pagina ja' usa muitos);
       o tum-tum e' CSS, com atraso por ramo. Cada item: x,y em % da caixa, tam em % da largura, rot em graus, esp = espelhada. */
    /* VEIAS COMO AS DO GEMINI (06/12, terceira correção do dono: "faça as veias similar ao que foi enviado do gemini").
       O traço foi medido nos recortes ampliados das duas referências:
       · referência 2 (bordas): dois a quatro FIOS LONGOS e sinuosos que correm a altura toda rente à borda, se cruzam e
         se afastam como vasos, numa faixa de ~8% da largura; poucos galhos curtos; no canto de baixo os fios abrem em
         leque até ~16%. Linha fina e de espessura quase constante, com halo vermelho macio.
       · referência 6 (campanha): RAÍZES que nascem grossas no vídeo e afinam até fio, em curva larga, com poucas forquilhas.
       Cada cena tem semente própria e cada lado também (nada é espelhado). SVG, sem WebGL. */
    function capilares(host,cls,raizes,antes){
      var NS='http://www.w3.org/2000/svg',sv=document.createElementNS(NS,'svg');
      sv.setAttribute('class','capilar '+cls);sv.setAttribute('aria-hidden','true');
      if(antes)host.insertBefore(sv,host.firstChild);else host.appendChild(sv);
      function curva(P,i0,i1){
        var d='M'+P[i0][0].toFixed(1)+' '+P[i0][1].toFixed(1),i;
        for(i=i0+1;i<i1;i++)d+='Q'+P[i][0].toFixed(1)+' '+P[i][1].toFixed(1)+' '+((P[i][0]+P[i+1][0])/2).toFixed(1)+' '+((P[i][1]+P[i+1][1])/2).toFixed(1);
        return d+'L'+P[i1][0].toFixed(1)+' '+P[i1][1].toFixed(1);
      }
      function desenhar(){
        var w=host.clientWidth,h=host.clientHeight;if(!w||!h||(w===sv._w&&h===sv._h))return;sv._w=w;sv._h=h;
        sv.setAttribute('viewBox','0 0 '+w+' '+h);
        var lista=raizes(w,h),lotes={},pulsos='',n=0;
        /* otimização: trechos da mesma espessura (em passos de 0,3 px) são somados num único path */
        function traco(d,esp,forte){var k=(forte?'f':'g')+Math.max(1,Math.round(esp/.3));if(esp<.4)k='h1';lotes[k]=(lotes[k]||'')+d}
        lista.forEach(function(R,ri){
          var sem=((R.sem||1)*7919+ri*104729)%233280;function rnd(){sem=(sem*9301+49297)%233280;return sem/233280}
          /* raiz ou galho: curva larga, afina em seis trechos da base à ponta, poucas forquilhas */
          function ramo(x,y,ang,comp,esp,nivel){
            if(comp<(nivel>8?5:14)||esp<.25)return;
            var passos=Math.max(nivel>8?2:4,Math.round(comp/(nivel>8?6:13))),P=[[x,y]],filhos=[],i,curv=(rnd()-.5)*.1,vez=rnd()<.5?-1:1;
            for(i=1;i<=passos;i++){
              curv+=(rnd()-.5)*.07;curv*=.9;ang+=curv;
              if(R.alvo&&!nivel)ang+=(Math.atan2(R.alvo[1]-y,R.alvo[0]-x)-ang)*.22;
              x+=Math.cos(ang)*comp/passos;y+=Math.sin(ang)*comp/passos;P.push([x,y]);
              if(nivel<3&&nivel<9&&filhos.length<(nivel?2:3)&&i>1&&i<passos-1&&rnd()<(nivel?.2:.3)){
                var k=1-.8*i/passos;filhos.push([x,y,ang+vez*(.4+rnd()*.45),comp*(.3+rnd()*.25),Math.max(.45,esp*k*.62)]);vez=-vez}
            }
            var T=nivel>8?2:6,j;for(j=0;j<T;j++){var i0=Math.floor(passos*j/T),i1=Math.floor(passos*(j+1)/T);if(i1>i0)traco(curva(P,i0,i1),Math.max(nivel>8?.28:.42,esp*(1-.84*j/(T-1))),!nivel)}
            if(!nivel)pulsos+='<path d="'+curva(P,0,passos)+'" pathLength="100" style="--a:'+((n++)*.47).toFixed(2)+'s"/>';
            filhos.forEach(function(f){ramo(f[0],f[1],f[2],f[3],f[4],nivel+1)});
            /* a ponta: dois a quatro fiozinhos que abrem em leque, bem fininhos (pedido do dono), e um ou dois ao longo do ramo */
            if(nivel<9){var np=2+Math.floor(rnd()*2.6),a0=ang-(np-1)*.24,q;
              for(q=0;q<np;q++)ramo(x,y,a0+q*.48+(rnd()-.5)*.22,9+rnd()*(nivel?16:26),.34,9);
              if(passos>5){var m=P[2+Math.floor(rnd()*(passos-4))];ramo(m[0],m[1],ang+(rnd()<.5?-1:1)*(.7+rnd()*.5),8+rnd()*14,.3,9)}}
          }
          if(R.pts){
            /* fio longo da borda: espessura quase constante, afinando só nas duas pontas, e alguns galhos curtos */
            var P=R.pts,m=P.length-1,c=Math.max(2,Math.round(m*.12));
            traco(curva(P,0,c),R.esp*.6,true);traco(curva(P,c,m-c),R.esp,true);traco(curva(P,m-c,m),R.esp*.55,true);
            pulsos+='<path d="'+curva(P,0,m)+'" pathLength="100" style="--a:'+((n++)*.47).toFixed(2)+'s"/>';
            var g=R.galhos||0,i;
            for(i=0;i<g;i++){var q=2+Math.floor(rnd()*(m-4)),tg=Math.atan2(P[q+1][1]-P[q-1][1],P[q+1][0]-P[q-1][0]);
              ramo(P[q][0],P[q][1],tg+(rnd()<.5?-1:1)*(.5+rnd()*.5),18+rnd()*46,R.esp*.62,2)}
            /* as duas pontas do fio também terminam em fiozinhos */
            [[P[0],P[1]],[P[m],P[m-1]]].forEach(function(z){var t0=Math.atan2(z[0][1]-z[1][1],z[0][0]-z[1][0]);ramo(z[0][0],z[0][1],t0-.3,12+rnd()*14,.34,9);ramo(z[0][0],z[0][1],t0+.32,10+rnd()*14,.32,9)});
            return;
          }
          var x0=R.x*w,y0=R.y*h,ang=R.ang,comp=R.comp;
          if(R.alvo){ang=Math.atan2(R.alvo[1]-y0,R.alvo[0]-x0)+(R.desvio||0);comp=Math.hypot(R.alvo[0]-x0,R.alvo[1]-y0)*1.02}
          ramo(x0,y0,ang,comp,R.esp||1,0);
        });
        var halo='',fios='',k;for(k in lotes){var e=k==='h1'?.34:(+k.slice(1))*.3;if(k!=='h1')halo+='<path d="'+lotes[k]+'" stroke-width="'+(e*3.2+2).toFixed(1)+'"/>';fios+='<path'+(k[0]==='f'?'':' class="fino"')+' d="'+lotes[k]+'" stroke-width="'+e.toFixed(1)+'"/>'}
        sv.innerHTML='<g class="cap-halo">'+halo+'</g><g class="cap-fio">'+fios+'</g><g class="cap-pulso">'+pulsos+'</g>';
      }
      desenhar();var tm;
      if(window.ResizeObserver)new ResizeObserver(function(){clearTimeout(tm);tm=setTimeout(desenhar,180)}).observe(host);
      if(window.IntersectionObserver)new IntersectionObserver(function(v){sv.classList.toggle('fora',!v[0].isIntersecting)}).observe(host);
      return sv;
    }
    var G=Math.PI/180;
    /* a lateral de uma cena, no desenho da referência 2: fios sinuosos de cima a baixo dentro da faixa da borda, e o
       leque do canto de baixo. A sinuosidade é a soma de três ondas com fases sorteadas pela semente da cena e do lado. */
    function lateral(cena){
      return function(w,h){
        var o=[];
        [0,1].forEach(function(lado){
          var sem=cena*131+lado*977+17;function rnd(){sem=(sem*9301+49297)%233280;return sem/233280}
          var e=lado?-1:1,bx=lado?w:0,faixa=Math.min(w*.075,120),nf=2+Math.floor(rnd()*2.4),f,y;
          for(f=0;f<nf;f++){
            var base=faixa*(.12+.3*f/Math.max(1,nf-1))+rnd()*faixa*.1,A1=faixa*(.2+rnd()*.16),A2=faixa*(.09+rnd()*.1),A3=faixa*.045,
                L1=h*(.32+rnd()*.3),L2=h*(.12+rnd()*.1),L3=h*(.05+rnd()*.03),p1=rnd()*6.28,p2=rnd()*6.28,p3=rnd()*6.28,
                y0=f?h*rnd()*.16:-8,y1=f===1?h*(.6+rnd()*.3):h+8,P=[];
            for(y=y0;y<=y1;y+=16){var d=base+A1*Math.sin(y/L1*6.28+p1)+A2*Math.sin(y/L2*6.28+p2)+A3*Math.sin(y/L3*6.28+p3);P.push([bx+e*Math.max(-4,d),y])}
            if(P.length>6)o.push({pts:P,esp:1.35-.18*f,galhos:3+Math.floor(rnd()*3),sem:sem+f*7});
          }
          /* o leque do canto de baixo: três ou quatro raízes que saem da borda e abrem pelo rodapé do slide */
          var nl=3+Math.floor(rnd()*2),i;
          for(i=0;i<nl;i++)o.push({x:lado,y:1-.02-rnd()*.2,ang:(e>0?1:-1)*(18+i*13+rnd()*8)*G+(e>0?0:Math.PI),comp:w*(.07+rnd()*.09)*(1-.12*i),sem:sem+40+i,esp:1.5});
          /* um ramo curto no canto de cima */
          o.push({x:lado,y:rnd()*.05,ang:(e>0?1:-1)*(35+rnd()*25)*G+(e>0?0:Math.PI),comp:w*(.045+rnd()*.03),sem:sem+60,esp:1.2});
        });
        return o;
      };
    }
    /* cada slide do topo ganha a sua lateral (cena 1..5); o passe leva ainda os dois ramos que descem do topo, por trás do nome */
    $$('.dz-slide').forEach(function(sl,i){
      sl.classList.add('tem-capilar');var L=lateral(i+1);
      capilares(sl,'cap-bordas',sl.id==='dz-s-passe'?function(w,h){
        return L(w,h).concat([{x:.47,y:0,ang:150*G,comp:w*.085,sem:331,esp:1.5},{x:.53,y:0,ang:30*G,comp:w*.085,sem:337,esp:1.5}])}:L,true);
    });
    /* molduras do nome (passe e loja): ponteira esquerda, a mesma espelhada à direita, florão embaixo e veias saindo das pontas */
    $$('#dz-s-passe .dz-moldura').forEach(function(m){
      if(!tem['ornamentos/ponta'])return;
      var S=palco(m,'orn-moldura');if(!S)return;
      var ok=0;function chegou(){if(++ok>=2)m.classList.add('tem3d')}
      S.por('ornamentos/ponta',function(g,s,B){var k=(B.h+30)/s.y;g.scale.setScalar(k);g.position.set(B.cx-B.w/2+3-s.x*k/2,B.cy,0)},chegou);
      S.por('ornamentos/ponta',function(g,s,B){var k=(B.h+30)/s.y;g.scale.set(-k,k,k);g.position.set(B.cx+B.w/2-3+s.x*k/2,B.cy,0)},chegou);
      if(tem['ornamentos/florao'])S.por('ornamentos/florao',function(g,s,B){var k=Math.min(B.w*.32,150)/s.x;g.scale.setScalar(k);g.position.set(B.cx,B.cy-B.h/2+2-s.y*k/2,0)},function(){m.classList.add('tem3d-f')});
      S.anim.push(function(t){S.cena.children.forEach(function(o){if(o.userData.s&&o.position.z===0)o.rotation.y=Math.sin(t*.7)*.12*(o.scale.x<0?-1:1)})});
    });
    /* botão de ouro: a placa 3D ocupa a caixa do botão; ao passar o cursor a luz sobe e a placa inclina */
    $$('.pt-vip').forEach(function(b){
      if(!tem['ornamentos/botao'])return;var S=palco(b,'orn-botao');if(!S)return;
      var alvo=0,ang=0;
      S.por('ornamentos/botao',function(g,s,B){g.scale.set((B.w+8)/s.x,(B.h+10)/s.y,(B.h+10)/s.y);g.position.set(B.cx,B.cy,0)},function(g){b.classList.add('tem3d');
        S.anim.push(function(t){ang+=(alvo-ang)*.1;g.rotation.x=ang*.32+Math.sin(t*.8)*.03})});
      b.addEventListener('pointerenter',function(){S.forca=1.9;alvo=1});b.addEventListener('pointerleave',function(){S.forca=1;alvo=0});
    });
    /* referência 6 · a campanha: as raízes saem de baixo do vídeo e descem até o topo de cada um dos quatro atos, e
       dois galhos sobem dos cantos de cima do vídeo abraçando o título */
    var cp=$('.bl-campanha .cp-video'),bl=cp&&cp.closest('.bl-campanha');
    if(bl){
      bl.classList.add('tem-capilar');
      capilares(bl,'cap-campanha',function(w,h){
        var B=bl.getBoundingClientRect(),V=cp.getBoundingClientRect(),o=[],atos=$$('.ato',bl);
        var vx=V.left-B.left,vy=V.top-B.top,vb=vy+V.height;
        atos.forEach(function(a,i){var A=a.getBoundingClientRect(),lado=i<atos.length/2?-1:1;
          o.push({x:(vx+V.width*(.5+lado*(i===0||i===atos.length-1?.1:.04)))/w,y:(vb-2)/h,alvo:[A.left-B.left+A.width*.5,A.top-B.top+3],sem:41+i*7,esp:3.6,desvio:lado*.25})});
        o.push({x:(vx+V.width*.17)/w,y:(vy+2)/h,ang:-150*G,comp:w*.156,sem:71,esp:3},
               {x:(vx+V.width*.83)/w,y:(vy+2)/h,ang:-30*G,comp:w*.156,sem:73,esp:3});
        return o;
      },true);
    }
  }

  /* ---- RODAPÉ: A RUA NUM RENDER SÓ (pedido do dono, 11/12): "essa cena deve ser renderizada no Blender para qualidade
     gráfica e não sobrepostas as peças como está no momento, porém envie a máscara para efeito de mouse".
     Antes eram quatro camadas soltas (quadro do jogo, bueiro vetorial, dois canvas 3D). Agora é uma cena do Blender
     (Ferramentas/site/reorganizar/rodape_cena.py) e o que o site empilha são PASSES da mesma câmera:
       escuro  — a rua como ela é; o cão é vulto com os olhos acesos;
       aceso   — a mesma rua sob a lanterna de quem visita, revelada só em volta do cursor (máscara radial);
       recortes — o bueiro aberto e o chão sem o rato, para os dois cliques continuarem valendo;
       máscara — R cão, G rato, B bueiro: o site lê o pixel debaixo do cursor para saber em quem ele está.
     Sem cursor (celular), um farol passa pela rua de tempos em tempos. ---- */
  function rodape(){
    var f=$('footer.fim');if(!f||$('.fim-cena',f))return;
    /* rodada 12: a rua do rodapé (0,6 MB de passes) só é pedida quando o fim da página chega perto */
    quandoPerto(f).then(function(){return json('img/rodape/rodape.json')}).then(function(R){
      var P=R.pecas||{},bu=P.bueiro,ra=P.rato;
      if(!bu||!ra)throw new Error('rodape.json sem as caixas do bueiro e do rato');
      function caixa(b){return 'left:'+b.esq+'%;top:'+b.topo+'%;width:'+b.larg+'%;height:'+b.alt+'%'}
      function camada(cls,suf){return '<div class="fc-cam '+cls+'" aria-hidden="true">'+
        '<img class="fc-base" src="img/rodape/'+(suf?'aceso':'escuro')+'.jpg" alt="" decoding="async">'+
        '<img class="fc-bu" src="img/rodape/aberto'+suf+'.jpg" alt="" style="'+caixa(bu)+'" loading="lazy">'+
        '<img class="fc-sr" src="img/rodape/semrato'+suf+'.jpg" alt="" style="'+caixa(ra)+'" loading="lazy">'+
        '<span class="fc-rt" style="'+caixa(ra)+'"><img src="img/rodape/rato'+suf+'.png" alt="" loading="lazy"></span></div>'}
      var c=document.createElement('div');c.className='fim-cena';c.style.aspectRatio=R.proporcao[0]+'/'+R.proporcao[1];
      c.innerHTML=camada('fc-esc','')+camada('fc-luz','_aceso')+
        '<button type="button" class="bu" id="fim-bueiro" aria-label="Bueiro da rua: abrir" aria-pressed="false" style="'+caixa(bu)+'"></button>'+
        '<button type="button" class="rt" id="fim-rato" aria-label="Rato da rua" style="'+caixa(ra)+'"></button>';
      f.insertBefore(c,f.firstChild);f.classList.add('tem-cena');
      var bB=$('#fim-bueiro'),bR=$('#fim-rato'),tb=0,tr=0,dentro=false,mx=50,my=60,raio=0,alvoRaio=0,t0=performance.now(),vendo=false,quadro=0,em='';
      function fechar(){c.classList.remove('aberto');bB.setAttribute('aria-pressed','false')}
      bB.addEventListener('click',function(){clearTimeout(tb);if(c.classList.contains('aberto'))fechar();else{c.classList.add('aberto');bB.setAttribute('aria-pressed','true');tb=setTimeout(fechar,5200)}});
      bR.addEventListener('click',function(){
        if(c.classList.contains('corre')||c.classList.contains('some'))return;c.classList.add('corre');clearTimeout(tr);
        tr=setTimeout(function(){c.classList.add('some');c.classList.remove('corre');setTimeout(function(){c.classList.remove('some')},900)},9000)});
      /* a máscara: lida uma vez para um canvas pequeno; depois é só consultar o pixel */
      var mk=null,im=new Image();im.onload=function(){try{var q=document.createElement('canvas');q.width=im.naturalWidth;q.height=im.naturalHeight;var k=q.getContext('2d');k.drawImage(im,0,0);
        mk={w:q.width,h:q.height,d:k.getImageData(0,0,q.width,q.height).data};
        console.info('[site] rodapé em render único: passes escuro/aceso + recortes; máscara '+mk.w+'x'+mk.h+' lida (R cão, G rato, B bueiro)')}catch(e){console.warn('[site] rodapé: máscara ilegível ('+e.message+') — a lanterna segue sem saber em quem está')}};
      im.src='img/rodape/mascara.png';
      function quem(px,py){if(!mk)return '';var x=Math.min(mk.w-1,Math.max(0,Math.round(px*mk.w))),y=Math.min(mk.h-1,Math.max(0,Math.round(py*mk.h))),i=(y*mk.w+x)*4;
        return mk.d[i]>127?'cao':mk.d[i+1]>127?'rato':mk.d[i+2]>127?'bueiro':''}
      function pintar(){quadro=0;
        var agora=performance.now(),t=(agora-t0)/1000;
        if(!dentro){var fase=(t%11)/11;mx=-15+fase*130;my=62;alvoRaio=fase<.55?1:0}       /* o farol que passa */
        raio+=(alvoRaio-raio)*.12;
        c.style.setProperty('--mx',mx.toFixed(2)+'%');c.style.setProperty('--my',my.toFixed(2)+'%');c.style.setProperty('--rl',(raio*(em?.2:.15)*c.clientWidth).toFixed(1)+'px');   /* raio em px: 'circle' não aceita porcentagem */
        if(vendo&&(!dentro||Math.abs(alvoRaio-raio)>.004))quadro=requestAnimationFrame(pintar)}
      function acordar(){if(!quadro&&vendo)quadro=requestAnimationFrame(pintar)}
      document.addEventListener('pointermove',function(e){
        if(e.pointerType==='touch')return;var r=c.getBoundingClientRect();
        if(r.bottom<0||r.top>innerHeight||e.clientY<r.top-40||e.clientY>r.bottom+40){if(dentro){dentro=false;t0=performance.now()-((mx+15)/130)*11000;acordar()}return}
        dentro=true;mx=(e.clientX-r.left)/r.width*100;my=(e.clientY-r.top)/r.height*100;alvoRaio=1;
        var q=quem(mx/100,my/100);if(q!==em){em=q;c.dataset.em=q}acordar()},{passive:true});
      if('IntersectionObserver' in window)new IntersectionObserver(function(es){vendo=es[0].isIntersecting;acordar()},{rootMargin:'80px'}).observe(c);else{vendo=true;acordar()}
      if(matchMedia('(prefers-reduced-motion:reduce)').matches){c.style.setProperty('--rl','0px');vendo=false}
    }).catch(function(er){console.warn('[site] rodapé: cena renderizada indisponível ('+er.message+') — fica o quadro antigo da rua')});
  }

  /* pedido de 12/12 (C3): "o box abaixo, temporada 1 sangue novo, briga espaco com o controlador de slide: use o texto junto aos
     outros acima e deixe essa parte livre somente pro controlador". No slider, a regra do passe sobe para debaixo da frase e o
     "ver o passe inteiro" vai para o lado do botao do VIP; a faixa de baixo some. Fora do slider (celular) nada muda. */
  (function(){var n=0,lado=0,iv=setInterval(function(){
    if(!document.documentElement.classList.contains('dz-on')){if(++n>60)clearInterval(iv);return}
    /* A2 (12/12): as setas saem da barra e vao para as laterais da tela (no <body>: a barra tem escala e prenderia o position:fixed) */
    if(!lado){lado=1;$$('.dz-base .dz-seta').forEach(function(b){b.classList.add('dz-lado');document.body.appendChild(b)})}
    var o=$('#ps-oque'),f=$('#ps-frase'),t=$('#ps-tudo'),v=$('#dz-s-passe .pt-vip'),sl=$('#dz-s-passe');
    if(!(o&&f&&t&&v&&sl&&o.textContent.trim()&&f.textContent.trim())){if(++n>60){clearInterval(iv);console.warn('[passe] a regra do passe nao subiu para o topo: falta '+(!o?'#ps-oque':!f?'#ps-frase':!t?'#ps-tudo':!v?'.pt-vip':'o texto')+'; a faixa de baixo continua')}return}
    clearInterval(iv);
    var c=o.cloneNode(true),sm=c.querySelector('small'),tit=sm?sm.textContent.trim():'';if(sm)c.removeChild(sm);
    var p=document.createElement('p');p.className='ps-regra';p.innerHTML=(tit?'<b>'+esc(tit)+'</b> ':'')+esc(c.textContent.trim());
    f.insertAdjacentElement('afterend',p);p.appendChild(t);t.classList.add('ps-tudo-topo');sl.classList.add('ps-enxuto');
    console.info('[passe] regra do passe no topo ('+p.textContent.length+' letras) e faixa de baixo livre para o controlador');
  },250)})();

  function passe3D(){
    var ul=$('#pt-3d');if(!ul||!window.THREE)return;
    json('dados/passe3d.json').then(function(L){
      (L.objetos||[]).forEach(function(o){
        var li=document.createElement('li');li.className='ob';li.innerHTML='<canvas aria-hidden="true"></canvas><b>'+esc(o.nome)+'</b><span>'+esc(o.rotulo||'')+'</span>';ul.appendChild(li);
        var cv=$('canvas',li),cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.05,50),g=new THREE.Group(),giro=0,solto=0,px=null;
        /* LUZ DRAMÁTICA (pedido do dono, 06/12): quase sem luz ambiente; uma luz quente de cima e de lado que desenha
           o volume, um contraluz vermelho que recorta a silhueta e um enchimento frio bem fraco para a sombra não fechar. */
        cena.add(g);cena.add(new THREE.AmbientLight(0x8fa0c0,.1));
        var l1=new THREE.DirectionalLight(0xffdcb4,2.5);l1.position.set(2.4,3.4,2.2);cena.add(l1);
        var l2=new THREE.DirectionalLight(0xff2338,1.2);l2.position.set(-2.6,1.3,-3);cena.add(l2);
        var l3=new THREE.DirectionalLight(0x6f8fc8,.3);l3.position.set(-2.2,-.6,3);cena.add(l3);
        cam.position.set(0,.25,4.2);cam.lookAt(0,0,0);   /* 12/12: a peca ocupava a caixa inteira ("inflada"); mais longe, sobra margem */
        var P=palco3D(cv,function(dt,t,P){if(px==null&&t>solto)giro+=dt*.7;g.rotation.y=giro;P.r.render(cena,cam);P.sujo=true},{alfa:true});
        if(!P){li.remove();return}
        P.r.setClearColor(0,0);P.r.outputEncoding=THREE.sRGBEncoding;P.aoMedir=function(){cam.aspect=P.w/P.h;cam.updateProjectionMatrix()};
        P.r.toneMapping=THREE.ACESFilmicToneMapping;P.r.toneMappingExposure=1.15;
        /* o que o metal reflete: um estúdio escuro com três faixas de luz (quente em cima, vermelha atrás, fria ao lado).
           Sem isto o aço refletia o vazio e ficava chapado; com isto o reflexo é o da própria cena. */
        try{
          var est=new THREE.Scene(),cx=new THREE.BoxGeometry(1,1,1);
          function faixa(cor,f,x,y,z,sx,sy,sz){var mm=new THREE.Mesh(cx,new THREE.MeshBasicMaterial({color:new THREE.Color(cor).multiplyScalar(f)}));mm.position.set(x,y,z);mm.scale.set(sx,sy,sz);est.add(mm)}
          est.add(new THREE.Mesh(new THREE.BoxGeometry(20,20,20),new THREE.MeshBasicMaterial({color:0x040405,side:THREE.BackSide})));
          faixa(0xffe0bd,6,3,6,2,5,.4,3);faixa(0xff2035,5,-5,2,-6,3,4,.4);faixa(0x7f9fd8,1.2,-7,0,3,.4,3,4);faixa(0xffffff,2,5,-1,5,.4,5,1.2);
          var pm=new THREE.PMREMGenerator(P.r);cena.environment=pm.fromScene(est,.03).texture;pm.dispose();
        }catch(e){console.warn('[site] ambiente das peças 3D:',e.message)}
        lerGLB(o.arquivo,{pbr:true,perto:li,aoPintar:function(){P.acordar()}}).then(function(m){
          m.traverse(function(n){if(n.isMesh&&n.material){n.material.envMapIntensity=o.reflexo==null?1:o.reflexo;n.material.needsUpdate=true}});
          var b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3()),t=b.getSize(new THREE.Vector3()),k=1.7/Math.max(t.x,t.y,t.z,1e-4);
          /* pedido de 11/12 (B1): a peca enchia a caixa inteira e, girando, a diagonal estourava a moldura (parecia inchada). Agora cabe a ESFERA
             que envolve a peca, com folga, e nao o maior lado: ela gira inteira dentro do quadro */
          k=1.36/Math.max(t.length(),1e-4);
          m.position.sub(c);g.scale.setScalar(k);g.add(m);li.classList.add('ok');P.medir();P.acordar();
        }).catch(function(e){console.warn('[site] peça 3D do passe:',e.message);li.remove()});
        cv.addEventListener('pointerdown',function(e){px=e.clientX;cv.setPointerCapture(e.pointerId)});
        cv.addEventListener('pointermove',function(e){if(px==null)return;giro+=(e.clientX-px)*.012;px=e.clientX;P.acordar()});
        ['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){px=null;solto=performance.now()/1000+2})});
      });
    }).catch(function(){});
  }

  /* ---------- área da banda (prévia): abas de perfil, do que compartilha e dos documentos. Dados locais: dados/bandas.json.
     O ponto de integração (cadastro, login, arquivo dos documentos) está descrito em Site/ARQUITETURA_DE_DADOS.md ---------- */
  function areaDaBanda(D){
    var pn=$('#bd-painel');if(!pn)return;
    var pv=null;if(pv)pv.innerHTML=/* 19/12 (UX): as mesmas quatro artes ja' estao logo acima, na galeria da ERDOP (#banda-fim); o convite as bandas aponta para la' */(((D.banda||{}).discreta||{}).imagens||[]).slice(0,4).map(function(im){return '<li><img src="'+esc(im.arquivo)+'" alt="'+esc(im.legenda)+'" loading="lazy"><span class="mono">'+esc(im.legenda)+'</span></li>'}).join('');
    json('dados/bandas.json').then(function(B){
      var b=(B.bandas||[])[0];if(!b){$('#bd-crm').hidden=true;return}
      var T={perfil:function(){return '<dl class="dl"><dt>Banda</dt><dd>'+esc(b.nome)+'</dd><dt>Cidade</dt><dd>'+esc(b.cidade)+'</dd><dt>Link</dt><dd><a href="'+esc(b.link)+'" target="_blank" rel="noopener">'+esc(b.link.replace(/^https?:\/\//,''))+'</a></dd><dt>Situação</dt><dd>'+esc(b.situacao)+'</dd></dl>'},
        envios:function(){return '<ul class="bd-lista">'+(b.compartilha||[]).map(function(e){return '<li><b>'+esc(e.titulo)+'</b><span>'+esc(e.tipo)+'</span><em>'+esc(e.estado)+'</em></li>'}).join('')+'</ul>'},
        docs:function(){return '<ul class="bd-lista">'+(B.documentos||[]).map(function(d){return '<li><b>'+esc(d.titulo)+'</b><span>'+esc(d.para)+'</span>'+(d.arquivo?'<a class="botao fio p" href="'+esc(d.arquivo)+'" download>Baixar</a>':'<em>pendente do dono</em>')+'</li>'}).join('')+'</ul><p class="nota">'+esc(B.documentos_nota||'')+'</p>'}};
      function aba(a){$$('#bd-abas button').forEach(function(x){x.setAttribute('aria-selected',x.getAttribute('data-a')===a?'true':'false')});pn.innerHTML=T[a]()}
      $('#bd-abas').addEventListener('click',function(e){var x=e.target.closest('button');if(x)aba(x.getAttribute('data-a'))});aba('perfil');
    }).catch(function(){$('#bd-crm').hidden=true});
  }

  return {antes:antes,depois:depois,ir:ir,abrirDobra:abrirDobra,fecharDobra:fecharDobra,irSlide:irSlide,radioTopo:false,sala:null,orb:orb,salaVer:salaVer,segurar:function(ms){ocioAte=Math.max(ocioAte,agora()+ms)},
    estado:function(){return {on:ON,at:at,tr:tr,P:P,explora:explora,auto:auto}}};
})();

/* ---------- 19/12 · RC: as 17 referencias de 16 a 19/12. Cada funcao monta uma secao e diz no console o que de fato montou ---------- */
var RC=(function(){
  var H=document.documentElement;
  function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
  function nuv(c,dur,volta){return '<i class="rc-nuv '+(c||'')+(volta?' volta':'')+'"'+(dur?' style="animation-duration:'+dur+'s"':'')+'></i>'}
  function modo(nome,f){try{f()}catch(e){console.error('[recria] '+nome+' FALHOU: '+e.message+' '+(e.stack||'').split('\n')[1])}}

  /* ---------- 1 · home ---------- */
  /* medidas da placa (1344x756) tiradas da imagem: janelas, velas, projetores dos cantos e o painel com o botao */
  var PL={w:1344,h:756,lua:[687,170,34],janelas:[[296,0,94,355],[503,105,56,268],[811,125,70,240],[960,75,58,288]],centro:[623,106,119,264],
    velas:[[497,325],[902,350],[1016,322],[1298,372]],cantos:[[625,366],[1086,358],[510,520],[1210,545]],alvo:[862,400],painel:[963,545,247,75],dial:[1081,566,47]};
  var luaPx=null;
  function home(){
    var sp=$('#dz-s-praga'),hz=$('#dz-s-praga .pg-horiz'),orb=$('#pg-orbita'),pal=$('#dz-s-praga .sala-palco');if(!sp||!hz||!orb)throw new Error('falta o slide, o horizonte ou o controle');
    function pc(a){return 'left:'+a[0]/PL.w*100+'%;top:'+a[1]/PL.h*100+'%;width:'+a[2]/PL.w*100+'%;height:'+a[3]/PL.h*100+'%'}
    var pl=el('div','hm-placa');
    pl.innerHTML='<img src="img/cenas/home_mesa.webp" alt="">'+
      PL.janelas.map(function(j,i){return '<div class="hm-jan" style="'+pc(j)+';clip-path:polygon(0 100%,0 30%,18% 12%,50% 0,82% 12%,100% 30%,100% 100%)">'+nuv('',i%2?38:52,i%2)+'</div>'}).join('')+
      '<div class="hm-jan centro" style="'+pc(PL.centro)+';clip-path:polygon(0 100%,0 32%,12% 14%,50% 0,88% 14%,100% 32%,100% 100%)">'+nuv('',44)+nuv('',70,1)+'</div>'+
      PL.velas.map(function(v,i){return '<i class="hm-vela" style="left:'+v[0]/PL.w*100+'%;top:'+v[1]/PL.h*100+'%;animation-delay:-'+i*.7+'s"></i>'}).join('')+
      '<svg class="hm-feixes" viewBox="0 0 '+PL.w+' '+PL.h+'" aria-hidden="true"><defs><radialGradient id="hm-g"><stop offset="0" stop-color="#7df0ff" stop-opacity=".5"/><stop offset="1" stop-color="#23b8e6" stop-opacity="0"/></radialGradient>'+
        PL.cantos.map(function(c,i){return '<linearGradient id="hm-f'+i+'" gradientUnits="userSpaceOnUse" x1="'+c[0]+'" y1="'+c[1]+'" x2="'+PL.alvo[0]+'" y2="'+PL.alvo[1]+'"><stop offset="0" stop-color="#8df4ff" stop-opacity=".62"/><stop offset="1" stop-color="#23b8e6" stop-opacity="0"/></linearGradient>'}).join('')+'</defs>'+
        PL.cantos.map(function(c,i){var t=c[1]<450?-78:-130;return '<path fill="url(#hm-f'+i+')" d="M'+c[0]+' '+c[1]+'L'+PL.alvo[0]+' '+(PL.alvo[1]+t)+'L'+PL.alvo[0]+' '+(PL.alvo[1]+46)+'Z"/>'}).join('')+
        '<ellipse cx="'+PL.alvo[0]+'" cy="'+(PL.alvo[1]+52)+'" rx="270" ry="72" fill="url(#hm-g)"/></svg>'+
      '<div class="hm-chao">'+nuv('nev',60)+nuv('nev',88,1)+'</div>';
    hz.appendChild(pl);
    var dial=el('div','hm-dial');dial.tabIndex=0;dial.setAttribute('role','slider');dial.setAttribute('aria-label','Botão da mesa: gira a cidade projetada. Arraste em círculo ou use as setas; a roda do mouse aproxima');
    dial.setAttribute('aria-valuemin','0');dial.setAttribute('aria-valuemax','360');dial.setAttribute('aria-valuenow','0');
    var dica=el('p','hm-dica','gire o botão da mesa');orb.appendChild(dial);orb.appendChild(dica);
    var TEC={ArrowUp:[.02,.02,.23,.4],ArrowDown:[.02,.5,.23,.4],ArrowLeft:[.245,.3,.07,.4],ArrowRight:[.68,.3,.07,.4],'-':[.78,.5,.2,.42],'+':[.78,.04,.2,.42]};
    Object.keys(TEC).forEach(function(k){var b=orb.querySelector('[data-tecla="'+k+'"]'),r=TEC[k];if(b)b.style.cssText='left:'+r[0]*100+'%;top:'+r[1]*100+'%;width:'+r[2]*100+'%;height:'+r[3]*100+'%'});
    var gr=0,ant=null;
    function girar(g){gr+=g;dial.style.setProperty('--g',gr.toFixed(1)+'deg');dial.setAttribute('aria-valuenow',Math.round(((gr%360)+360)%360));DZ.orb.g+=g*Math.PI/180;if(DZ.sala)DZ.sala.acordar()}
    function ang(e){var r=dial.getBoundingClientRect();return Math.atan2((e.clientY-r.top-r.height/2)/.62,e.clientX-r.left-r.width/2)*180/Math.PI}
    dial.addEventListener('pointerdown',function(e){ant=ang(e);dial.setPointerCapture(e.pointerId);e.stopPropagation();dica.textContent='a cidade gira com a sua mão'});
    dial.addEventListener('pointermove',function(e){if(ant==null)return;var a=ang(e),d=a-ant;if(d>180)d-=360;if(d<-180)d+=360;ant=a;girar(d)});
    ['pointerup','pointercancel'].forEach(function(n){dial.addEventListener(n,function(){if(ant!=null)console.info('[home] botao da mesa solto em '+Math.round(gr)+' graus');ant=null})});
    dial.addEventListener('wheel',function(e){e.preventDefault();var o=DZ.orb;o.z=clamp(o.z-e.deltaY*.0012,0,1);if(DZ.sala)DZ.sala.acordar()},{passive:false});
    dial.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();girar(e.key==='ArrowLeft'?-12:12)}});
    orb.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var t=b.getAttribute('data-tecla');if(t==='ArrowLeft'||t==='ArrowRight'){gr+=t==='ArrowLeft'?-24:24;dial.style.setProperty('--g',gr+'deg')}});
    function medir(){var W=sp.clientWidth,A=sp.clientHeight;if(!W)return;var s=Math.max(W/PL.w,A/PL.h),w=PL.w*s,h=PL.h*s,x=(W-w)/2,y=(A-h)*.6;
      pl.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
      if(!sp.classList.contains('pg-explora')){var p=PL.painel;orb.style.cssText='left:'+(x+p[0]*s)+'px;top:'+(y+p[1]*s)+'px;width:'+p[2]*s+'px;height:'+p[3]*s+'px'}
      var d=PL.dial,q=PL.painel;dial.style.cssText='left:'+(d[0]-d[2]-q[0])*s+'px;top:'+(d[1]-d[2]-q[1])*s+'px;width:'+d[2]*2*s+'px;height:'+d[2]*2*s+'px';dial.style.setProperty('--g',gr+'deg');
      RC.lua=[(x+PL.lua[0]*s)/W,(y+PL.lua[1]*s)/A,PL.lua[2]*s/A];
      RC.janelas=PL.janelas.concat([PL.centro]).map(function(j){return [(x+(j[0]+j[2]/2)*s)/W,(y+(j[1]+j[3]*.45)*s)/A]})}
    medir();window.addEventListener('resize',medir);
    console.info('[home] interior da catedral montado: '+pl.querySelectorAll('.hm-jan').length+' janelas com nuvens, '+PL.velas.length+' velas, painel da mesa com botao giratorio e '+orb.querySelectorAll('button').length+' teclas');
  }
  /* a maquete vira projecao: todo material troca por luz (facetas, linhas de varredura, sem mesa); ao explorar a sala volta o material real */
  var HM=null,troc=0;
  var CY=[0,1];  /* chao e topo da cidade projetada: a varredura que monta e desfaz os modelos anda entre os dois */
  var CX=null;   /* centro (x,z) e meia-largura da cidade: a luz se desfaz antes da borda da mesa */
  function holoMat(cor,forca){return new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,extensions:{derivatives:true},uniforms:{cor:{value:new THREE.Color(cor)},k:{value:forca||1},cx:{value:CX},ap:{value:1},y0:{value:CY[0]},y1:{value:CY[1]}},
    vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:'uniform vec3 cor;uniform float k;uniform vec4 cx;uniform float ap;uniform float y0;uniform float y1;varying vec3 w;void main(){float hq=(w.y-y0)/(y1-y0),ht=ap*1.12;if(w.y<y0-.004)discard;if(ap<.999&&hq>ht)discard;float fr=ap<.999?exp(-abs(hq-ht)*34.):0.;vec3 n=normalize(cross(dFdx(w),dFdy(w)));vec3 v=normalize(cameraPosition-w);float f=1.-abs(dot(n,v));float l=abs(dot(n,normalize(vec3(.5,.35,.8))));'+
      'vec2 q=abs((w.xz-cx.xy)/cx.zw);float b=1.-smoothstep(.74,.97,max(q.x,q.y));float s=.8+.2*sin(gl_FragCoord.y*1.6);float a=(.22+.5*l*l+.45*pow(f,2.5))*k*b;vec3 c=cor*(.18+1.25*l*l+1.1*pow(f,3.))*s;c+=fr*vec3(.75,1.1,1.2);a=max(a,fr*b*.9);gl_FragColor=vec4(c,clamp(a,0.,.95));}'})}
  function holo(sim){var o=DZ.sala;if(!o||!o.m||!window.THREE)return;
    if(!HM){var bx=new THREE.Box3();o.m.updateMatrixWorld(true);o.m.children.forEach(function(c){if(/topografia|predios/.test(c.name))bx.expandByObject(c)});
      CX=new THREE.Vector4((bx.min.x+bx.max.x)/2,(bx.min.z+bx.max.z)/2,(bx.max.x-bx.min.x)/2,(bx.max.z-bx.min.z)/2);
      CY[0]=bx.min.y;CY[1]=bx.max.y+.14;RC.hm=HM={rua:holoMat(0x2fa9d4,.85),sub:holoMat(0xff5a3a,1.5),pred:holoMat(0x41d8f5,1.1),igr:holoMat(0xd2fdff,1.5),rel:holoMat(0x0f6c8a,.55),rio:holoMat(0x0a3f66,.8),pino:holoMat(0xff3a3a,1.6)};HM.sub.uniforms.y0.value=CY[0]-.6;HM.sub.uniforms.y1.value=CY[0]+.1;HM.sub.uniforms.ap.value=0;HM.sub.depthTest=false}
    var n=0;o.m.traverse(function(c){if(!c.isMesh)return;var k=c.name,p=c;while(p.parent&&p.parent!==o.m){p=p.parent}k=p.name+'/'+c.name;
      if(!c.userData.rcO)c.userData.rcO=c.material;
      if(!sim){c.material=c.userData.rcO;return}
      c.material=/alfinete|fio_vermelho/.test(k)?HM.pino:/rio/.test(k)&&!/ig/.test(k)?HM.rio:/igrejas|marco/.test(k)?HM.igr:/topografia/.test(k)?HM.rel:/etapa2_ruas/.test(k)?HM.rua:/corte_subsolo/.test(k)?HM.sub:HM.pred;n++});
    o.m.children.forEach(function(c){if(/^(mesa|pedestal)$/.test(c.name)){if(c.userData.rcV===undefined)c.userData.rcV=c.visible;c.visible=sim?false:c.userData.rcV}});
    o.m.traverse(function(c){if(/corte_subsolo/.test(c.name))c.visible=!sim});RC.holoOn=!!sim;if(RC.camadaHolo)RC.camadaHolo();
    console.info('[home] maquete '+(sim?'em PROJECAO: '+n+' malhas em luz':'com o material real (sala de operacoes)'));o.acordar()}

  /* ---------- 3 · passe ---------- */
  function passe(){var f=$('#dz-s-passe .dz-fundo');if(!f)throw new Error('sem .dz-fundo');
    $('img',f).src='img/cenas/passe.webp';
    f.appendChild(el('div','ps-ceu',nuv()+nuv('','',1)));f.appendChild(el('div','ps-bruma',nuv('nev')+nuv('nev','',1)));f.appendChild(el('i','ps-raio'));
    for(var i=0;i<16;i++){var b=el('i','ps-brasa');b.style.cssText='left:'+(i*6.3+Math.random()*4).toFixed(1)+'%;--t:'+(9+Math.random()*9).toFixed(1)+'s;--a:-'+(Math.random()*16).toFixed(1)+'s;--dx:'+(Math.random()*160-80).toFixed(0)+'px';f.appendChild(b)}
    console.info('[passe] terraco com '+f.querySelectorAll('.rc-nuv').length+' camadas de nuvem e nevoa em movimento, clarao e brasas')}

  /* ---------- 8 · bancada ---------- */
  function bancada(){var sl=$('#dz-s-armas');if(!sl)return;var t=$('.tit',sl);
    if(t&&!$('.ar-orn',sl))t.insertAdjacentHTML('afterend','<svg class="ar-orn" viewBox="0 0 330 22" aria-hidden="true"><g fill="none" stroke="#c9151f" stroke-width="1.4"><path d="M4 11H118Q134 11 142 4Q150 11 165 1Q180 11 188 4Q196 11 212 11H326"/><path d="M118 11Q136 11 146 18Q156 12 165 21Q174 12 184 18Q194 11 212 11" opacity=".7"/></g><path fill="#ef2b36" d="M165 5l5 6-5 6-5-6z"/><circle cx="60" cy="11" r="2" fill="#ef2b36"/><circle cx="270" cy="11" r="2" fill="#ef2b36"/></svg>');
    var iv=setInterval(function(){var cx=$('.ar-cena',sl);if(!cx)return;clearInterval(iv);var s=el('div','ar-sel','<b>SELECIONADO</b>');cx.appendChild(s);
      new MutationObserver(function(){var f=$('.ar-fio.on',cx);s.classList.toggle('on',!!f);if(f)['left','top','width','height'].forEach(function(k){s.style[k]=f.style[k]})}).observe(cx,{subtree:true,attributes:true,attributeFilter:['class']});
      console.info('[armas] bancada escura com cantos dourados e etiqueta SELECIONADO')},300)}

  function iniciar(D,S,AR,MO,X){
    var on=DZ.estado().on;
    if(on){modo('home',home);modo('passe',passe);modo('bancada',bancada)}
    RC.mais.forEach(function(p){modo(p[0],function(){p[1](D,S,on,X)})});
  }
  return {iniciar:iniciar,holo:holo,holoMat:holoMat,caixa:function(){return {cx:CX,y0:CY[0],y1:CY[1]}},lua:null,janelas:null,mais:[],el:el,nuv:nuv};
})();
window.__BST={DZ:DZ,RC:RC,Modal:Modal};   /* so para conferencia no console */

/* ---------- 19/12 · a loja inteira dentro do slide: vitrine -> produto -> pedido -> registrado -> rastreio -> conta.
   Nada e' cobrado aqui: o pedido sai para o Direct da ERDOP, como na loja da banda. Tudo fica NESTE aparelho (localStorage).
   PONTO DE INTEGRACAO: RC.dadosLoja e' o unico lugar que le e grava; trocar as funcoes dele liga a loja ao servico que o dono escolher
   (proposta em Site/ARQUITETURA_DE_DADOS.md, "Conta e pedidos da loja"). Sem CPF, sem senha e sem dado de pagamento. ---------- */
RC.dadosLoja=(function(){
  function ler(k,v){try{return JSON.parse(localStorage.getItem(k))||v}catch(e){return v}}
  function gravar(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){console.warn('[loja] nao gravou '+k+': '+e.message);return false}}
  return {carrinho:function(){return ler('bestial-pedido',[])},gravarCarrinho:function(v){return gravar('bestial-pedido',v)},
    conta:function(){return ler('bestial.conta',null)},gravarConta:function(v){return gravar('bestial.conta',v)},
    pedidos:function(){return ler('bestial.pedidos',[])},gravarPedidos:function(v){return gravar('bestial.pedidos',v)},
    apagarTudo:function(){['bestial.conta','bestial.pedidos','bestial-pedido'].forEach(function(k){try{localStorage.removeItem(k)}catch(e){}})}}})();
RC.loja=function(D,S){
  var raizL=$('#loja-real'),B=$('#lj-palco'),db=RC.dadosLoja;if(!raizL||!B)throw new Error('sem #loja-real ou #lj-palco');
  return json('dados/loja_real.json').then(function(L){
    var PR=L.produtos||[],ped=db.carrinho(),cat='todos',busca='',pag=0,vista='vitrine',atual=null,tamSel={},qual=null,parado=false,msgs=$('#lr-msgs'),acoes=$('#lj-acoes');
    if(!PR.length){raizL.hidden=true;return}
    var CAT=[['camisetas','Camisetas',/^cam/],['bones','Bonés',/^bone/],['acessorios','Acessórios',/^(adesivo|chaveiro)/],['colecionaveis','Colecionáveis',/^poster/]];
    function catDe(p){if(p.categoria)return p.categoria;var c=CAT.filter(function(c){return c[2].test(p.id)})[0];return c?c[0]:'outros'}
    var ETAPAS=[['registrado','Pedido registrado','Anotado e pronto para o Direct'],['pago','Pix confirmado','A banda confirma no Direct'],['separacao','Separação','A peça sai do estoque da banda'],['transito','Em transporte','O código de rastreio aparece aqui'],['entregue','Entregue','Com você']];
    function brl(v){return 'R$ '+Number(v).toFixed(2).replace('.',',')}
    function dia(t){return new Date(t).toLocaleDateString('pt-BR')}
    function achar(id){return PR.filter(function(p){return p.id===id})[0]}
    function soma(l){return l.reduce(function(a,i){return a+i.p*i.q},0)}
    function qtd(){return ped.reduce(function(a,i){return a+i.q},0)}
    function tit(t,s,f){$('#lj-tit').innerHTML=t;$('#lj-sub').textContent=s||'';var x=$('#lj-faixa');x.textContent=f||'';x.hidden=!f}
    function fala(quem,t){var li=document.createElement('li');li.className=quem;li.innerHTML=t;msgs.appendChild(li);while(msgs.children.length>14)msgs.removeChild(msgs.firstChild);msgs.scrollTop=msgs.scrollHeight}
    function botoes(l){acoes.innerHTML=l.map(function(b){return '<button type="button" class="rc-bt'+(b[2]?'':' sec')+'" data-lj="'+b[0]+'">'+b[1]+'</button>'}).join('')}
    function selo(){var n=qtd(),b=$('#lj-n');b.textContent=n;b.hidden=!n}
    function tams(p){var t=p.tamanhos||[];if(t.length<=1)return '<p class="lj-unico">'+esc(t[0]==='único'?'tamanho único':(t[0]||''))+'</p>';var s=tamSel[p.id]||t[0];
      return '<div class="lj-tam" role="group" aria-label="Tamanho de '+esc(p.nome)+'">'+t.map(function(x){return '<button type="button" data-tam="'+esc(x)+'" data-id="'+p.id+'" aria-pressed="'+(x===s)+'">'+esc(x)+'</button>'}).join('')+'</div>'}
    function lista(){var q=busca.trim().toLowerCase();return PR.filter(function(p){return (cat==='todos'||catDe(p)===cat)&&(!q||p.nome.toLowerCase().indexOf(q)>=0)})}
    function porPag(){var w=B.clientWidth||900;return window.innerWidth<=600?99:w<700?3:4}
    function painel(c,t,h){return '<section class="rc-aco '+c+'">'+(t?'<h3>'+t+'</h3>':'')+h+'</section>'}
    /* ---- telas ---- */
    var T={
      vitrine:function(){tit('A roupa do jogo na <em>sua casa</em>','Produtos reais da loja da ERDOP · o pedido fecha pelo Direct','');
        var l=lista(),n=porPag(),np=Math.max(1,Math.ceil(l.length/n));pag=(pag+np)%np;
        B.innerHTML='<div class="lj-vit"><button type="button" class="lj-seta" data-lj="pag-" aria-label="Página anterior da vitrine"'+(np<2?' hidden':'')+'>&#8249;</button><div class="lj-cards">'+
          (l.slice(pag*n,pag*n+n).map(function(p,i){return '<article class="rc-aco lj-card" style="--i:'+i+'"><button type="button" class="lj-foto" data-lj="ver" data-id="'+p.id+'" aria-label="Ver '+esc(p.nome)+' de perto"><img src="'+esc(p.imagem)+'" alt="'+esc(p.nome)+'">'+(p.selo?'<span>'+esc(p.selo)+'</span>':'')+'<i>ver de perto</i></button>'+
            '<h3>'+esc(p.nome)+'</h3>'+tams(p)+'<p class="lj-preco">'+brl(p.preco)+'</p><button type="button" class="rc-bt" data-lj="comprar" data-id="'+p.id+'">Comprar agora</button></article>'}).join('')||'<p class="lj-vazio">Nenhuma peça com esse nome. <button type="button" data-lj="limpar-busca">Ver todas</button></p>')+
          '</div><button type="button" class="lj-seta" data-lj="pag+" aria-label="Próxima página da vitrine"'+(np<2?' hidden':'')+'>&#8250;</button></div>'+
          '<div class="lj-pontos">'+(np>1?Array.apply(0,Array(np)).map(function(_,i){return '<button type="button" data-lj="pag" data-n="'+i+'" aria-label="Página '+(i+1)+'"'+(i===pag?' aria-current="true"':'')+'></button>'}).join('')+'<b class="mono">'+(pag+1)+' / '+np+'</b>':'<b class="mono">'+l.length+(l.length===1?' peça':' peças')+'</b>')+'</div>';
        botoes(qtd()?[['pedido','Finalizar pedido · '+brl(soma(ped)),1],['tamanhos','Guia de tamanhos'],['conta','Minha conta']]:[['tamanhos','Guia de tamanhos'],['rastreio','Meus pedidos'],['conta','Minha conta']])},
      produto:function(){var p=atual,f=p.fotos&&p.fotos.length?p.fotos:[{nome:'Frente',arquivo:p.imagem}];tit(esc(p.nome),'Loja oficial da ERDOP','');
        B.innerHTML='<div class="lj-dois">'+painel('lj-gal','','<div class="lj-lupa" id="lj-lupa"><img src="'+esc(f[0].arquivo)+'" alt="'+esc(p.nome)+'" draggable="false"></div>'+
            '<div class="lj-vistas" role="group" aria-label="Vistas da peça">'+f.map(function(x,i){return '<button type="button" data-lj="foto" data-n="'+i+'" aria-pressed="'+(i===0)+'">'+esc(x.nome)+'</button>'}).join('')+'<button type="button" data-lj="detalhe" aria-pressed="false">Detalhes</button></div>'+
            '<div class="lj-zoom"><button type="button" data-lj="z+" aria-label="Aproximar">+</button><button type="button" data-lj="z-" aria-label="Afastar">&#8722;</button></div><p class="mono lj-dica">aproxime e arraste para olhar</p>')+
          '<section class="rc-aco lj-inf"><h3>'+esc(p.nome)+'</h3>'+(p.selo?'<span class="lj-tag">'+esc(p.selo)+'</span>':'')+'<p class="lj-preco g">'+brl(p.preco)+'</p><p class="lj-rot">Tamanho</p><div class="lj-linha">'+tams(p)+'<button type="button" class="lj-med" data-lj="tamanhos">Guia de medidas</button></div>'+
            '<ul class="lj-fatos"><li>Peça física da loja da ERDOP</li><li>Pagamento por Pix, combinado no Direct</li><li>Entrega combinada com a banda</li></ul>'+
            '<button type="button" class="rc-bt g" data-lj="comprar" data-id="'+p.id+'">Adicionar ao pedido</button><button type="button" class="rc-bt sec" data-lj="vitrine">&#8592; Voltar à vitrine</button></section></div>';lupa();
        botoes([['pedido','Ver pedido'+(qtd()?' · '+brl(soma(ped)):''),qtd()],['vitrine','Todas as peças']])},
      pedido:function(){tit('Seu pedido <em>na loja oficial</em>','Revise os itens e conclua','');
        B.innerHTML='<div class="lj-dois p">'+painel('lj-itens','',ped.length?'<ul>'+ped.map(function(i,k){var p=achar(i.id);return '<li><img src="'+esc(p?p.imagem:'')+'" alt=""><div><h4>'+esc(i.n)+'</h4><span class="lj-mini">'+esc(i.t||'único')+'</span><div class="lj-q"><button type="button" data-lj="q-" data-n="'+k+'" aria-label="Menos um">&#8722;</button><b>'+i.q+'</b><button type="button" data-lj="q+" data-n="'+k+'" aria-label="Mais um">+</button></div></div><strong>'+brl(i.p*i.q)+'</strong><button type="button" class="lj-lixo" data-lj="tira" data-n="'+k+'" aria-label="Tirar '+esc(i.n)+' do pedido"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg></button></li>'}).join('')+'</ul>':'<p class="lj-vazio">O pedido está vazio.<br><button type="button" data-lj="vitrine">Escolher uma peça</button></p>')+
          painel('lj-resumo','Resumo e envio','<dl><dt>Subtotal</dt><dd>'+brl(soma(ped))+'</dd><dt>Entrega</dt><dd>combinada no Direct</dd></dl><dl class="t"><dt>Total das peças</dt><dd>'+brl(soma(ped))+'</dd></dl>'+
            '<button type="button" class="rc-bt g" data-lj="concluir"'+(ped.length?'':' disabled')+'>Concluir via Direct / Pix</button><p class="lj-nota">'+esc(L.nota||'')+'</p>')+'</div>';
        botoes([['vitrine','Continuar na vitrine'],['conta','Minha conta']])},
      registrado:function(){var o=qual||db.pedidos()[0];if(!o){ir('vitrine');return}tit('Pedido <em>registrado</em>','Falta mandar no Direct: é lá que o Pix e a entrega são combinados','Pedido '+o.id);
        B.innerHTML='<div class="lj-dois p">'+painel('lj-itens m','Resumo do pedido',itensDe(o)+'<dl class="t"><dt>Total das peças</dt><dd>'+brl(o.total)+'</dd></dl>')+
          painel('lj-resumo','Andamento',trilho(o)+'<p class="lj-rot">Situação</p><p class="lj-sit">'+ETAPAS[etapa(o)][1]+'</p><button type="button" class="rc-bt g" data-lj="direct">Abrir o Direct da ERDOP</button><button type="button" class="rc-bt sec" data-lj="copiar">Copiar o pedido de novo</button>'+(db.conta()?'<button type="button" class="rc-bt sec" data-lj="rastreio">Acompanhar em Meus pedidos</button>':'<button type="button" class="rc-bt sec" data-lj="conta">Criar conta para acompanhar</button>'))+'</div>';
        botoes([['rastreio','Meus pedidos'],['vitrine','Voltar à loja']])},
      rastreio:function(){var l=db.pedidos();if(!qual||!l.some(function(o){return o.id===qual.id}))qual=l[0]||null;tit('Rastreio e <em>painel de compras</em>','Acompanhe os seus pedidos da loja oficial','');
        B.innerHTML='<div class="lj-dois r">'+painel('lj-ras','Rastreio do pedido',qual?'<p class="mono lj-cod">'+esc(qual.id)+(qual.rastreio?' · '+esc(qual.rastreio):' · sem código de rastreio ainda')+'</p><ol class="lj-etapas">'+ETAPAS.map(function(e,i){var a=etapa(qual);return '<li class="'+(i<a?'ok':i===a?'on':'')+'"><b>'+e[1]+'</b><small>'+(i===0?'Em '+dia(qual.em):e[2])+'</small></li>'}).join('')+'</ol>':'<p class="lj-vazio">Nenhum pedido neste aparelho.</p>')+
          painel('lj-hist','Painel de compras',historico(l)+'<div class="lj-par"><button type="button" class="rc-bt sec" data-lj="copiar"'+(qual?'':' disabled')+'>Copiar pedido</button><button type="button" class="rc-bt sec" data-lj="vitrine">Voltar à loja</button></div><p class="lj-nota">O andamento é atualizado pela banda. Enquanto o serviço de contas não liga, os pedidos ficam guardados só neste aparelho.</p>')+'</div>';
        botoes([['direct','Ajuda com a entrega'],['conta','Minha conta'],['vitrine','Voltar à loja']])},
      conta:function(){var tem=db.conta(),c=tem||{},l=db.pedidos();tit(tem?'Perfil do <em>comprador</em>':'Criar <em>conta</em>',tem?'Seus dados, suas compras e os avisos da loja':'Para acompanhar os pedidos da loja','');
        function campo(k,r,t,ac,ob){return '<label><span>'+r+'</span><input name="'+k+'" type="'+t+'" autocomplete="'+ac+'" value="'+esc(c[k]||'')+'"'+(ob?' required':'')+'></label>'}
        B.innerHTML='<div class="lj-tres"><form class="rc-aco lj-form" id="lj-form"><h3>Dados da conta</h3>'+campo('nome','Nome','text','name',1)+campo('email','E-mail','email','email',1)+campo('fone','WhatsApp','tel','tel')+campo('cidade','Cidade e estado','text','address-level2')+
            '<label class="lj-ac"><input type="checkbox" name="aceite" required'+(c.aceite?' checked':'')+'><span>Guardar estes dados neste aparelho para acompanhar meus pedidos.</span></label><button class="rc-bt" type="submit">'+(tem?'Salvar mudanças':'Criar conta')+'</button>'+(tem?'<button type="button" class="lj-apaga" data-lj="apagar">Apagar conta e pedidos deste aparelho</button>':'')+'</form>'+
          painel('lj-hist','Histórico de compras',historico(l)+(l.length?'<dl class="t"><dt>Total em pedidos</dt><dd>'+brl(l.reduce(function(a,o){return a+o.total},0))+'</dd></dl><button type="button" class="rc-bt sec" data-lj="rastreio">Rastrear pedido</button>':''))+
          painel('lj-avisos','Avisos','<ul>'+(l.slice(0,4).map(function(o){return '<li><b>'+dia(o.em)+' · '+esc(o.id)+'</b><span>'+ETAPAS[etapa(o)][1]+'. '+(etapa(o)===0?'Mande o pedido no Direct para combinar o Pix.':'')+'</span></li>'}).join('')||'<li><b>Tudo quieto</b><span>Os avisos dos seus pedidos aparecem aqui.</span></li>')+'</ul><p class="lj-nota">Não pedimos CPF, senha nem cartão nesta página.</p>')+'</div>';
        botoes([['rastreio','Meus pedidos'],['vitrine','Voltar à loja']])}
    };
    function etapa(o){var k=0;ETAPAS.forEach(function(e,i){if(e[0]===o.estado)k=i});return k}
    function itensDe(o){return '<ul>'+o.itens.map(function(i){var p=achar(i.id);return '<li><img src="'+esc(p?p.imagem:'')+'" alt=""><div><h4>'+esc(i.n)+'</h4><span class="lj-mini">'+i.q+' × '+esc(i.t||'único')+'</span></div><strong>'+brl(i.p*i.q)+'</strong></li>'}).join('')+'</ul>'}
    function trilho(o){var a=etapa(o);return '<ol class="lj-trilho">'+ETAPAS.map(function(e,i){return '<li class="'+(i<a?'ok':i===a?'on':'')+'">'+e[1]+'</li>'}).join('')+'</ol>'}
    function historico(l){return l.length?'<ul class="lj-compras">'+l.map(function(o){return '<li><button type="button" data-lj="abre" data-id="'+esc(o.id)+'" aria-pressed="'+!!(qual&&qual.id===o.id)+'"><b>'+esc(o.id)+' · '+brl(o.total)+'</b><em>'+ETAPAS[etapa(o)][1]+'</em><small>'+esc(o.itens.map(function(i){return i.n}).join(' + '))+'</small><time>'+dia(o.em)+'</time></button></li>'}).join('')+'</ul>':'<p class="lj-vazio">Nenhuma compra ainda.</p>'}
    function ir(v,m){vista=v;if(v!=='vitrine')DZ.segurar(300000);raizL.setAttribute('data-v',v);B.classList.remove('entra');void B.offsetWidth;T[v]();B.classList.add('entra');selo();
      $$('#lj-abas [data-cat]').forEach(function(b){b.setAttribute('aria-pressed',v==='vitrine'&&b.getAttribute('data-cat')===cat?'true':'false')});
      ['pedido','conta'].forEach(function(k){var b=$('#lj-abas [data-lj="'+k+'"]');if(b)b.setAttribute('aria-pressed',v===k?'true':'false')});
      if(m)fala('ela',m);console.info('[loja] tela "'+vista+'": '+B.querySelectorAll('.rc-aco').length+' paineis, '+qtd()+' peca(s) no pedido')}
    function texto(o){return 'Pedido '+o.id+' pelo site do BESTIAL:\n'+o.itens.map(function(i){return '- '+i.q+'x '+i.n+(i.t&&i.t!=='único'?' ('+i.t+')':'')}).join('\n')+'\nTotal das peças: '+brl(o.total)+(db.conta()?'\nNome: '+db.conta().nome:'')}
    function copiar(o){return (navigator.clipboard?navigator.clipboard.writeText(texto(o)):Promise.reject()).then(function(){fala('ela','Copiei o pedido <b>'+esc(o.id)+'</b>. É só colar no Direct da ERDOP.')},function(){fala('ela','Copie daqui e mande no Direct:<br>'+esc(texto(o)).replace(/\n/g,'<br>'))})}
    var zm={k:1,x:0,y:0};
    function lupa(){zm={k:1,x:0,y:0};var l=$('#lj-lupa');if(!l)return;var im=$('img',l),p=null;
      function por(){var m=(zm.k-1)*50;zm.x=clamp(zm.x,-m,m);zm.y=clamp(zm.y,-m,m);im.style.transform='translate('+zm.x+'%,'+zm.y+'%) scale('+zm.k+')'}
      zm.por=por;l.addEventListener('pointerdown',function(e){p=[e.clientX,e.clientY];l.setPointerCapture(e.pointerId)});l.addEventListener('pointermove',function(e){if(!p)return;zm.x+=(e.clientX-p[0])/l.clientWidth*100;zm.y+=(e.clientY-p[1])/l.clientHeight*100;p=[e.clientX,e.clientY];por()});
      ['pointerup','pointercancel'].forEach(function(n){l.addEventListener(n,function(){p=null})});l.addEventListener('dblclick',function(){zm.k=zm.k>1?1:2.2;por()})}
    function por(id){var p=achar(id),t=(p.tamanhos||[]).length>1?(tamSel[id]||p.tamanhos[0]):((p.tamanhos||[])[0]||''),j=ped.filter(function(i){return i.id===id&&i.t===t})[0];
      if(j)j.q++;else ped.push({id:id,n:p.nome,t:t,p:p.preco,q:1});db.gravarCarrinho(ped);selo();fala('eu',esc(p.nome)+(t&&t!=='único'?' · '+esc(t):''));fala('ela','Anotado. Seu pedido soma <b>'+brl(soma(ped))+'</b>.');console.info('[loja] no pedido: '+p.nome+' '+t+' -> total '+brl(soma(ped)))}
    var A={'pag-':function(){pag--;T.vitrine()},'pag+':function(){pag++;T.vitrine()},pag:function(b){pag=+b.getAttribute('data-n');T.vitrine()},
      'limpar-busca':function(){busca='';$('#lj-busca').value='';cat='todos';ir('vitrine')},
      ver:function(b){atual=achar(b.getAttribute('data-id'));ir('produto')},comprar:function(b){por(b.getAttribute('data-id'));if(vista==='produto')ir('pedido');else T.vitrine()},
      foto:function(b){var f=atual.fotos||[{arquivo:atual.imagem}];$('#lj-lupa img').src=f[+b.getAttribute('data-n')].arquivo;zm.k=1;zm.x=zm.y=0;zm.por();marca(b)},detalhe:function(b){zm.k=2.4;zm.x=0;zm.y=10;zm.por();marca(b)},
      'z+':function(){zm.k=Math.min(4,zm.k*1.35);zm.por()},'z-':function(){zm.k=Math.max(1,zm.k/1.35);zm.por()},
      'q+':function(b){ped[+b.getAttribute('data-n')].q++;db.gravarCarrinho(ped);ir('pedido')},'q-':function(b){var i=+b.getAttribute('data-n');if(--ped[i].q<1)ped.splice(i,1);db.gravarCarrinho(ped);ir('pedido')},tira:function(b){ped.splice(+b.getAttribute('data-n'),1);db.gravarCarrinho(ped);ir('pedido')},
      concluir:function(){if(!ped.length)return;var l=db.pedidos(),id;do{id='BST-'+(1000+Math.floor(Math.random()*9000))}while(l.some(function(o){return o.id===id}));
        qual={id:id,em:Date.now(),itens:ped.slice(),total:soma(ped),estado:'registrado',rastreio:''};l.unshift(qual);db.gravarPedidos(l);ped=[];db.gravarCarrinho(ped);copiar(qual);ir('registrado');console.info('[loja] pedido '+id+' registrado neste aparelho: '+qual.itens.length+' item(ns), '+brl(qual.total)+'; nada foi cobrado')},
      copiar:function(){if(qual)copiar(qual)},direct:function(){window.open(L.direct,'_blank','noopener')},
      abre:function(b){var id=b.getAttribute('data-id');qual=db.pedidos().filter(function(o){return o.id===id})[0];ir('rastreio')},
      tamanhos:function(){fala('eu','Guia de tamanhos');fala('ela',esc(L.guia_de_tamanhos||'A tabela de medidas ainda não foi publicada. A banda confirma o tamanho com você pelo Direct antes de fechar.'))},
      apagar:function(b){if(b.getAttribute('data-ok')){db.apagarTudo();ped=[];qual=null;ir('conta','Apaguei a conta e os pedidos deste aparelho.')}else{b.setAttribute('data-ok','1');b.textContent='Toque de novo para apagar de vez'}}};
    ['vitrine','pedido','rastreio','conta'].forEach(function(v){A[v]=function(){ir(v)}});
    function marca(b){$$('.lj-vistas button',B).forEach(function(x){x.setAttribute('aria-pressed',x===b)})}
    raizL.addEventListener('click',function(e){var t=e.target.closest('[data-tam]');if(t){tamSel[t.getAttribute('data-id')]=t.getAttribute('data-tam');$$('button',t.parentNode).forEach(function(b){b.setAttribute('aria-pressed',b===t)});return}
      var c=e.target.closest('[data-cat]');if(c){cat=c.getAttribute('data-cat');pag=0;ir('vitrine');return}
      var b=e.target.closest('[data-lj]');if(b&&A[b.getAttribute('data-lj')])A[b.getAttribute('data-lj')](b)});
    B.addEventListener('submit',function(e){e.preventDefault();var f=e.target,c={criada:(db.conta()||{}).criada||Date.now()};['nome','email','fone','cidade'].forEach(function(k){c[k]=f[k].value.trim()});c.aceite=f.aceite.checked;
      if(db.gravarConta(c)){ir('conta','Pronto, '+esc(c.nome.split(' ')[0])+'. Seus pedidos aparecem aqui, neste aparelho.');console.info('[loja] conta guardada neste aparelho; nada foi enviado')}else fala('ela','O navegador não deixou guardar. Veja se o modo anônimo está ligado.')});
    var bu=$('#lj-busca');bu.addEventListener('input',function(){busca=bu.value;pag=0;if(vista!=='vitrine')ir('vitrine');else T.vitrine()});
    $('#lj-abas').insertAdjacentHTML('afterbegin','<button type="button" data-cat="todos">Todos</button>'+CAT.filter(function(c){return PR.some(function(p){return catDe(p)===c[0]})}).map(function(c){return '<button type="button" data-cat="'+c[0]+'">'+c[1]+'</button>'}).join(''));
    json('dados/moda.json').then(function(M){$('#lj-marcas').innerHTML=(M.marcas||[]).filter(function(m){return m.logo}).map(function(m){return '<button type="button" data-dz-abre="dobra-loja" data-dz-alvo="loja" aria-label="Cosméticos '+esc(m.nome)+' no jogo" title="Cosméticos do jogo"><img src="'+esc(m.logo)+'" alt="'+esc(m.nome)+'"></button>'}).join('')}).catch(function(){});
    var at=(S.atendente||{}).neutra;if(at)$('#lr-retrato').innerHTML='<img src="'+esc(at)+'" alt="Kripta, a atendente virtual" loading="lazy">';
    ['pointerenter','focusin'].forEach(function(n){raizL.addEventListener(n,function(){parado=true})});raizL.addEventListener('pointerleave',function(){parado=false});
    var visto=false;naTela(raizL,function(v){visto=v});if(!CALMO)setInterval(function(){if(visto&&!parado&&!document.hidden&&vista==='vitrine'&&porPag()<99)A['pag+']()},6500);
    var larg=porPag();window.addEventListener('resize',function(){var n=porPag();if(n!==larg){larg=n;if(vista==='vitrine')T.vitrine()}});
    fala('ela',esc(L.boas_vindas||'Bem-vindo ao pedido da loja da ERDOP.'));if(ped.length)fala('ela','Você já tem um pedido começado neste aparelho: <b>'+brl(soma(ped))+'</b>.');
    ir('vitrine');RC.lojaIr=ir;
  }).catch(function(e){console.error('[loja] NAO montou: '+e.message);raizL.hidden=true});
};
RC.mais.push(['loja',function(D,S){RC.loja(D,S)}]);

/* ---------- 19/12 · seções abaixo do slider nas referencias do dono: O sangue e o inimigo, clas em projecao, ficha, log e convite, atendente e rodape.
   Regra: nada do que existia e' recriado, so' muda de lugar; os ids e os gatilhos antigos continuam valendo. ---------- */
/* ---- 16 · O sangue e o inimigo ---- */
RC.mais.push(['sangue e inimigo',function(D,S){
  var s=$('#bl-triade'),e=s&&$('.env',s);if(!e)throw new Error('sem #bl-triade');s.classList.add('sg');
  s.insertBefore(RC.el('div','sg-cena','<img src="img/cenas/cacador.webp" alt="" loading="lazy"><div class="sg-ceu">'+RC.nuv('',70)+RC.nuv('',110,1)+'</div><i class="sg-raio"></i><i class="sg-chuva"></i><i class="sg-chuva b"></i><div class="sg-nev">'+RC.nuv('nev',64)+'</div>'),s.firstChild);s.querySelector('.sg-cena').setAttribute('aria-hidden','true');
  e.insertBefore(RC.el('header','sg-cab','<p class="mono">Campanha principal <b>a caçada</b></p><h2>O sangue e o <em>inimigo</em></h2><p>Enfrente a Inquisição nas ruelas de Praga e domine o poder do sangue.</p>'),e.firstChild);
  var ecg='M0 60H42l8-14 9 14h16l6-40 12 74 9-50 7 16h26l7-12 8 12h150';
  var A={res:['desperte habilidades','Explorar poderes','<svg class="sg-ecg" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="'+ecg+'"/></svg>'+
      '<svg class="sg-frasco" viewBox="0 0 60 130" aria-hidden="true"><path class="v" d="M19 14v88a11 11 0 0 0 22 0V14z"/><path class="s" d="M21 52q9-6 18 0v50a9 9 0 0 1-18 0z"/><path class="b" d="M24 20v76"/><rect x="15" y="4" width="30" height="11" rx="2"/></svg>'],
    inq:['ameaça global','Dossiê de inimigos',''],fone:['a campanha principal','Ver as patentes','']};
  Object.keys(A).forEach(function(k){var c=$('.tri-box[data-tri="'+k+'"]');if(!c)return;var h=$('h3',c),sm=$('small',h);
    if(sm)sm.remove();h.after(RC.el('p','sg-sub mono',A[k][0]));
    var v={res:'.tri-cor',inq:'.tri-img',fone:'.tri-cel'}[k];v=$(v,c);v.classList.add('sg-arte');c.insertBefore(v,c.firstChild);if(A[k][2])v.insertAdjacentHTML('beforeend',A[k][2]);
    var velho=$('a.botao',c);if(velho)velho.hidden=true;
    var b=RC.el('button','rc-bt sg-abre',A[k][1]);b.type='button';b.tabIndex=-1;c.appendChild(b)});
  /* mapa tatico: o Vltava e as ruas, desenhados; a hora e o recado continuam os do celular */
  var f=$('#tri-fone'),ruas='';for(var i=0;i<15;i++){var y=8+i*13;ruas+='M0 '+y+'Q'+(70+i*9)+' '+(y+(i%3-1)*20)+' 150 '+(y-6+(i%4)*5)+'T300 '+(y+(i%5-2)*8)}for(i=0;i<19;i++){var x=6+i*16;ruas+='M'+x+' 0Q'+(x+(i%4-1)*16)+' 80 '+(x+(i%3)*9)+' 180'}
  if(f)f.insertAdjacentHTML('afterbegin','<svg class="sg-mapa" viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="r" d="'+ruas+'"/><path class="rio" d="M118 -5Q92 34 104 66T86 122Q78 150 110 186"/><path class="z" d="M128 34l58-12 44 34-12 58-60 18-42-40z"/><g class="p"><circle cx="152" cy="62" r="4"/><circle cx="196" cy="88" r="4"/><circle cx="72" cy="44" r="4"/></g></svg>');
  console.info('[recria] o sangue e o inimigo: '+$$('.sg-arte',s).length+' cartas com arte, '+$$('.sg-abre',s).length+' botoes')}]);

/* ---- 5 · clas em projecao ---- */
RC.mais.push(['clas em projecao',function(D,S){
  var s=$('#clas'),env=s&&$('.env',s);if(!env)throw new Error('sem #clas');s.classList.add('hl');
  var C=[['Torre sul',1180,330,1430,215],['Rosácea',1000,455,1250,395],['Arcobotante',1300,530,1485,470],['Trifório',1245,655,1500,610],['Arcada da nave',1335,725,1500,745]];
  var h=RC.el('div','hl-cena','<img class="hl-img" src="img/cenas/catedral_holo.webp" alt="" loading="lazy"><i class="hl-var"></i>'+
    '<svg class="hl-linhas" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="eixo" d="M960 20V980M120 180H1800M120 480H1800M120 780H1800"/>'+
      C.map(function(c,i){var m=c[3]-46;return '<g style="--k:'+i+'"><path pathLength="1" d="M'+c[1]+' '+c[2]+'L'+m+' '+c[4]+'H'+(c[3]-12)+'"/><circle cx="'+c[1]+'" cy="'+c[2]+'" r="5"/><text x="'+c[3]+'" y="'+(c[4]+6)+'">[ '+c[0]+'</text></g>'}).join('')+
      '<g class="atomo" transform="translate(470 290)"><g><ellipse rx="88" ry="30"/><ellipse rx="88" ry="30" transform="rotate(60)"/><ellipse rx="88" ry="30" transform="rotate(120)"/></g><circle r="9"/></g>'+
      '<g class="poli"><path d="M250 250l62 40-30 58zM1690 250l-48 70 78 22zM1780 560l-30 52 64 6zM210 640l60-22 4 62zM330 420l26 34-50 12z"/></g>'+
      '<text class="coord" x="250" y="500">N 50.0909</text><text class="coord" x="250" y="526">E 14.4005</text><text class="coord" x="250" y="552">São Vito · Praga</text></svg>'+
    '<div class="hl-nev">'+RC.nuv('nev',80)+'</div>');h.setAttribute('aria-hidden','true');
  var topo=RC.el('div','hl-topo');s.insertBefore(topo,s.firstChild);topo.appendChild(h);topo.appendChild(env);
  var p=$('.picho',s);if(p){p.removeAttribute('style');p.className='hl-picho';topo.appendChild(p)}
  var L=(D.clas||{}).lista||[],pts=$$('#bar-foto .pt'),n=0,fila=RC.el('div','hl-clas');fila.setAttribute('role','group');fila.setAttribute('aria-label','Abrir a ficha de um clã');
  L.slice(0,8).forEach(function(c){var pt=pts.filter(function(b){return (b.getAttribute('aria-label')||'').slice(-c.nome.length)===c.nome})[0];if(!pt)return;n++;
    var b=RC.el('button','','<i style="-webkit-mask-image:url(img/clas/simbolo_'+c.id+'.svg);mask-image:url(img/clas/simbolo_'+c.id+'.svg)"></i>'+esc(c.nome));b.type='button';b.style.setProperty('--c',c.cor||'#fff');b.addEventListener('click',function(){pt.click()});fila.appendChild(b)});
  topo.appendChild(fila);naTela(topo,function(v){if(v)s.classList.add('hl-liga')});
  var tz=$('.tz[data-tz="nave"]');if(tz)tz.hidden=true; /* o desenho de arame agora e' a propria secao */
  console[n===8?'info':'error']('[recria] clas em projecao: '+n+' de 8 botoes ligados na ficha, '+C.length+' legendas')}]);

/* ---- 2 · ficha do personagem: modalCla() entrega as pecas prontas e aqui elas ganham as tres colunas ---- */
RC.ficha=null;
RC.mais.push(['ficha',function(D,S){
  var CL=D.clas||{},mor=((CL.tregua||{}).moradores||[]),AR={eixos:[],perfil:{}};json('dados/arquetipos.json').then(function(a){AR=a},function(){console.error('[ficha] dados/arquetipos.json NAO carregou: sem radar')});
  function radar(v){var n=v.length,R=74;function pt(i,r){var a=-Math.PI/2+i*2*Math.PI/n;return (100+Math.cos(a)*r).toFixed(1)+','+(100+Math.sin(a)*r).toFixed(1)}
    function pol(f){return v.map(function(x,i){return pt(i,f(x))}).join(' ')}
    return '<svg class="fp-radar" viewBox="0 0 200 200" role="img" aria-label="'+esc(AR.eixos.map(function(e,i){return e+' '+v[i]+' de 5'}).join(', '))+'">'+[1,2,3,4,5].map(function(k){return '<polygon class="g" points="'+pol(function(){return R*k/5})+'"/>'}).join('')+v.map(function(x,i){return '<path class="g" d="M100,100L'+pt(i,R)+'"/>'}).join('')+'<polygon class="v" points="'+pol(function(x){return R*x/5})+'"/>'+v.map(function(x,i){var q=pt(i,R+15).split(',');return '<text x="'+q[0]+'" y="'+(+q[1]+4)+'">'+(i+1)+'</text>'}).join('')+'</svg>'}
  RC.ficha=function(P,o){
    var m=mor.filter(function(x){return x.nome===o.nome})[0]||{},c=(CL.lista||[]).filter(function(x){return x.id===m.cla})[0]||{},E=RC.el;
    var par=o.par?[].slice.call(o.par.querySelectorAll('img')).map(function(i){return i.getAttribute('src')}):[],semPar=!par.length;if(semPar)par=[m.corpo||m.rosto];
    P.classList.add('fp');
    var cab=E('p','fp-cab','<img src="img/logo.webp" alt=""><b>Ficha de personagem</b><span class="mono">'+esc(c.nome||'')+' · '+esc(m.posto||'')+'</span>');
    /* esquerda: a figura na plataforma */
    var esq=E('section','fp-esq rc-aco','<div class="fp-palco"><i class="fp-luz"></i><i class="fp-anel"></i><img class="fp-fig'+(semPar?' ilus':'')+'" src="'+esc(par[0])+'" alt="'+esc(o.nome)+', forma humana"></div>'+
      '<div class="fp-abas" role="group" aria-label="Forma do personagem"><button type="button" data-fp="0" aria-pressed="true">Forma humana</button>'+(par[1]?'<button type="button" data-fp="1" aria-pressed="false">Forma bestial</button>':'')+'<button type="button" data-fp="traje">Customizar traje</button></div>'+
      (par[1]?'<div class="fp-mini">'+par.slice(0,2).map(function(a,i){return '<button type="button" data-fp="'+i+'"><img src="'+esc(a)+'" alt=""><span>'+(i?'forma bestial':'forma humana')+'</span></button>'}).join('')+'</div>':'')+'<p class="mono fp-leg"></p>');
    $('.fp-leg',esq).textContent=o.legenda;
    esq.addEventListener('click',function(e){var b=e.target.closest('[data-fp]');if(!b)return;var k=b.getAttribute('data-fp');
      if(k==='traje'){DZ.abrirDobra('dobra-loja','loja');return}
      var im=$('.fp-fig',esq);im.src=par[+k];im.alt=o.nome+', forma '+(k==='1'?'bestial':'humana');im.classList.remove('vem');void im.offsetWidth;im.classList.add('vem');P.classList.toggle('fp-fera',k==='1');
      $$('.fp-abas [data-fp]',esq).forEach(function(x){if(x.getAttribute('data-fp')!=='traje')x.setAttribute('aria-pressed',x.getAttribute('data-fp')===k)})});
    /* meio: nome, etiquetas, fala e as sanfonas */
    var cla=$('.cla',o.topo);if(cla)cla.innerHTML=cla.textContent.split(' · ').filter(function(t){return t.trim()}).map(function(t){return '<b>'+esc(t)+'</b>'}).join('');
    var meio=E('section','fp-meio');[o.topo,o.fala,o.curta].concat(o.det).forEach(function(x){if(x)meio.appendChild(x)});
    var ir=mor.filter(function(x){var k=(CL.lista||[]).filter(function(y){return y.id===x.cla})[0]||{};x._k=k;return x.id!==m.id&&k.corte===c.corte}),riv=mor.filter(function(x){return x._k.corte!==c.corte}),nomeC=function(x){return x.nome+' ('+x._k.nome+')'},corte=((CL.cortes||[]).filter(function(x){return x.id===c.corte})[0]||{}).nome||'';
    if(corte)meio.appendChild(E('details','','<summary>Relações e alianças</summary><div class="fm-hist"><p>Na corte '+esc(corte)+', ao lado de '+esc(ir.map(nomeC).join(', '))+'.</p><p>Do outro lado da trégua: '+esc(riv.map(nomeC).join(', '))+'.</p></div>'));
    var d0=$('details',meio);if(d0)d0.open=true;
    /* direita: atributos reais do arquetipo, poderes e passiva */
    var v=AR.perfil[c.arquetipo],dir=E('section','fp-dir');
    if(v)dir.appendChild(E('section','fp-atr rc-aco','<h4>Atributos do arquétipo · '+esc(c.arquetipo)+'</h4><div>'+radar(v)+'<ol>'+AR.eixos.map(function(e,i){return '<li><span>'+esc(e)+'</span><b>'+v[i]+' / 5</b><i>'+[1,2,3,4,5].map(function(k){return '<u'+(k<=v[i]?' class="on"':'')+'></u>'}).join('')+'</i></li>'}).join('')+'</ol></div>'));
    var pd=E('section','fp-pod rc-aco');pd.appendChild(o.poder);if(o.passiva)pd.appendChild(o.passiva);dir.appendChild(pd);
    var pe=E('footer','fp-pe');pe.appendChild(o.nav);
    [cab,esq,meio,dir,pe].forEach(function(x){P.appendChild(x)});
    console.info('[ficha] '+o.nome+': '+(semPar?'ilustracao (captura em ajuste)':par.length+' formas')+', radar '+(v?v.join('/'):'SEM DADO')+', '+$$('details',meio).length+' sanfonas')};}]);

/* ---- 15 · log e convite ---- */
RC.mais.push(['log e convite',function(D,S){
  var s=$('#bl-tregua'),g=s&&$('.tg-grade',s),log=$('.tg-log',s),cv=$('.tg-convite',s),tela=$('#tg-tela'),rd=$('#tg-redes');if(!g||!log||!cv||!tela)throw new Error('faltam pecas de #bl-tregua');
  s.classList.add('lgc');var cena=RC.el('div','lg-cena','<img src="img/cenas/log.webp" alt="" loading="lazy"><i class="lg-luz"></i>');cena.setAttribute('aria-hidden','true');s.insertBefore(cena,s.firstChild);
  $('h3',log).innerHTML='Log de desenvolvimento <small>computador do Krysa</small>';
  log.insertBefore(RC.el('p','lg-sis mono','sistema: operacional · versão beta'),tela);tela.removeAttribute('aria-hidden');
  var botao=$('.botao',log);if(botao)botao.textContent='Ver o histórico completo';
  json('dados/bastidores.json').then(function(b){return b.linhas||[]},function(){console.warn('[log] dados/bastidores.json nao carregou: so o avanco do projeto');return []}).then(function(n){
    /* 19/12 (UX): aqui ficam so' as novidades; os marcos do projeto moram no historico completo, atras do botao, e nao se repetem nos dois */
    var L=n.length?n:((D.avanco||{}).feito||[]).map(function(a){return {data:a.data,area:'marco',texto:a.titulo}});
    L=L.map(function(l,i){l.i=i;return l}).sort(function(a,b){return a.data<b.data?1:a.data>b.data?-1:a.i-b.i});
    tela.innerHTML='<ol>'+L.map(function(l,i){var d=l.data.split('-');return '<li style="--i:'+Math.min(i,12)+'"'+(i?'':' class="nova"')+'><time datetime="'+l.data+'">'+d[2]+'.'+d[1]+'</time> <b>log '+esc(l.area)+':</b> '+esc(l.texto)+'</li>'}).join('')+'</ol>';tela.scrollTop=0;tela.tabIndex=0;tela.setAttribute('role','log');tela.setAttribute('aria-label','Últimas atualizações do jogo, da mais nova para a mais antiga');
    naTela(log,function(v){if(v)log.classList.add('liga')});
    console.info('[log] '+L.length+' linhas; a primeira e\' de '+L[0].data+': '+L[0].texto)});

  var bt=$('a.botao',cv);if(bt)bt.textContent='Romper o lacre e entrar na trégua'}]);

/* ---- 17 · janela da atendente ---- */
RC.mais.push(['atendente',function(D,S){
  var m=$('#m-atd'),cx=m&&$('.m-atd',m);if(!cx)throw new Error('sem #m-atd');m.removeAttribute('data-tema');m.classList.add('at');
  cx.insertBefore(RC.el('p','at-cab mono','<span>Atendimento da galeria · BESTIAL</span><span>estetas</span>'),cx.firstChild);
  var h=$$('.atd-listas h4',cx);if(h[0])h[0].textContent='Como funciona no jogo (virtual)';if(h[1])h[1].textContent='Na vida real (físico)';
  var ok=$('#atd-ok');if(ok)ok.innerHTML='Entendi e continuar <span aria-hidden="true">&#8250;</span>';
  console.info('[recria] janela da atendente: '+$$('#atd-certo li').length+' certos, '+$$('#atd-defin li').length+' em definicao')}]);

/* ---- 4 · rodape ---- */
RC.mais.push(['rodape',function(D,S){
  var f=$('footer.fim'),env=f&&$('.env',f);if(!env)throw new Error('sem footer.fim');f.classList.add('fr');
  /* 19/12: o patio fica PARADO; quem mexe e' a luz da lanterna que segue o mouse. O cao rosna quando a luz chega nele e o rato passa correndo */
  var c=RC.el('div','fr-cena','<div class="fr-plano"><img src="img/cenas/rodape.webp" alt="Pátio gótico: a estátua de um cavaleiro e um cão de olhos vermelhos" loading="lazy" draggable="false"><img class="fr-aceso" src="img/cenas/rodape.webp" alt="" loading="lazy" draggable="false"><button type="button" class="fr-cao" aria-label="O cão de guarda"></button><span class="fr-rato"><img src="img/rodape/rato.png" alt="" loading="lazy"></span></div>');
  f.insertBefore(c,f.firstChild);var tv=$('#topo-volta');if(tv)c.appendChild(tv);
  var cao=$('.fr-cao',c);function rosna(){if(c.classList.contains('rosna'))return;c.classList.add('rosna');setTimeout(function(){c.classList.remove('rosna')},1500)}cao.addEventListener('click',rosna);cao.addEventListener('pointerenter',rosna);
  c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left).toFixed(0)+'px');c.style.setProperty('--my',(e.clientY-r.top).toFixed(0)+'px');c.classList.add('luz')});c.addEventListener('pointerleave',function(){c.classList.remove('luz')});
  /* os textos que ja' existiam, agora em quatro paineis */
  var P=$$('p',env),g=RC.el('div','fr-grade');function painel(t,nos){var a=RC.el('section','rc-aco fr-p','<h3>'+t+'</h3>');nos.forEach(function(n){if(typeof n==='string')a.insertAdjacentHTML('beforeend',n);else if(n)a.appendChild(n)});g.appendChild(a)}
  painel('Sobre o jogo · BESTIAL',[$('img',env),P[0]]);painel('Créditos e dados 3D',[P[1],P[2]]);
  painel('Legal e privacidade',['<ul><li>Este site não cobra nada e não pede senha, CPF nem cartão.</li><li>Conta e pedidos da loja ficam guardados só neste aparelho; você apaga tudo em Minha conta.</li><li>Termos de uso e política de privacidade: <b>em preparação</b>.</li><li>Classificação indicativa: <b>a definir</b>.</li></ul>']);
  painel('Universo e parceiros',['<div class="fr-selos"><a href="https://erdop.com.br" target="_blank" rel="noopener"><img src="img/erdop.png" alt="ERDOP"></a><span><img src="img/logo.webp" alt="BESTIAL"></span></div><p>A trilha do jogo é da ERDOP. Marcas e nomes de moda da página são da ficção de BESTIAL.</p>']);
  env.replaceWith(g);naTela(c,function(v){c.classList.toggle('viva',v)});
  console.info('[recria] rodape: '+g.children.length+' paineis, creditos com '+($('#creditos')||{textContent:''}).textContent.length+' letras')}]);

/* ---------- 19/12 · HOME EM DOIS SLIDERS, sem sub abas ----------
   Pedido do dono: "nao ter outras sub abas", "quando for necessario insira uma transicao animada revelando o interior".
   1) RC.interior: o que era cascata embaixo do slide abre POR CIMA da pagina, atras de duas portas, e fecha no X, no Esc ou no Voltar.
   2) slides novos: sala de operacoes, personagens e ranking. 3) passe com os 100 degraus. 4) envio de banda num lugar so'.
   5) trio dentro da carta. 6) loja unica (na sua casa, no jogo, gestos). 7) celular fixo: Krysa e Kripta. ---------- */
RC.pilha=[];
RC.portas=function(meio){var p=$('#int-portas');if(!p){p=RC.el('div','int-portas','<i></i><i></i>');p.id='int-portas';p.setAttribute('aria-hidden','true');document.body.appendChild(p)}
  if(CALMO){meio();return}
  clearTimeout(p._b);p.className='int-portas fecha';setTimeout(function(){meio();p.className='int-portas abre';p._b=setTimeout(function(){p.className='int-portas'},760)},430)};
RC.acorda=function(){window.dispatchEvent(new Event('resize'));window.dispatchEvent(new Event('scroll'))};
RC.interiorAtual=function(){return RC.pilha[RC.pilha.length-1]||null};
RC.interiorIr=function(d,alvo){if(!alvo||alvo===d)return;var cab=$('.dz-dobra-cab',d),h=cab?cab.offsetHeight:0;
  d.scrollTop+=alvo.getBoundingClientRect().top-d.getBoundingClientRect().top-(alvo.id==='sentidos'?0:h+14)};
RC.interior=function(d,alvo,sem){
  if(d.parentNode!==document.body)document.body.appendChild(d);
  if(!d.classList.contains('dz-fora')){RC.interiorIr(d,alvo);return}
  var de=document.activeElement;
  function mostra(){d.classList.remove('dz-fora');d.classList.add('aberta');d._de=de;RC.pilha=RC.pilha.filter(function(x){return x!==d}).concat([d]);d.style.zIndex=70+Math.min(8,RC.pilha.length);
    document.documentElement.classList.add('com-int');DZ.segurar(6e5);d.scrollTop=0;RC.acorda();RC.interiorIr(d,alvo);
    $$('[data-dz-abre="'+d.id+'"],[aria-controls="'+d.id+'"]').forEach(function(b){b.setAttribute('aria-expanded','true')});
    var x=$('.dz-fecha',d);if(x)x.focus({preventScroll:true});setTimeout(RC.acorda,320);
    console.info('[interior] "'+d.id+'" aberto, '+d.scrollHeight+' px de conteudo'+(alvo?', em #'+alvo.id:''))}
  if(sem)mostra();else RC.portas(mostra)};
RC.interiorFechar=function(d,ja){d=d||RC.interiorAtual();if(!d)return;
  function some(){d.classList.add('dz-fora');d.classList.remove('aberta');RC.pilha=RC.pilha.filter(function(x){return x!==d});$$('audio,video',d).forEach(function(v){v.pause()});
    $$('[data-dz-abre="'+d.id+'"],[aria-controls="'+d.id+'"]').forEach(function(b){b.setAttribute('aria-expanded','false')});
    if(!RC.pilha.length){document.documentElement.classList.remove('com-int');DZ.segurar(9000)}RC.acorda();
    if(!ja&&d._de&&d._de.focus)try{d._de.focus({preventScroll:true})}catch(e){}console.info('[interior] "'+d.id+'" fechado')}
  if(ja)some();else RC.portas(some)};
RC.interiorTodos=function(){RC.pilha.slice().forEach(function(d){RC.interiorFechar(d,true)})};

/* ---- passe: todos os degraus, prata em cima e ouro embaixo (dados/passe_degraus.json, lido do codigo do jogo) ---- */
RC.trilha=function(antes,casa){
  json('dados/passe_degraus.json').then(function(J){var G=J.degraus||[],IC={
      moedas:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M9 12h6M12 9v6',tokens:'M12 3l7 5v8l-7 5-7-5V8zM12 8v8','título':'M5 5h14v10H5zM8 19h8M9 9h6','ícone':'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4 20c1-5 15-5 16 0',estandarte:'M6 3v18M6 4h12l-3 4 3 4H6',
      mochila:'M7 8h10v12H7zM9 8V5h6v3M7 13h10',gesto:'M8 12V6M11 11V4M14 11V5M17 12V8M8 12c-3 0-2 8 4 8 4 0 5-3 5-8',traje:'M8 4l-5 4 3 3v9h12v-9l3-3-5-4c-1 2-7 2-8 0',cabelo:'M6 18c-2-12 14-18 13-4-1 2-1 4 0 6M9 20c0-6 2-8 5-9',
      'máscara':'M4 8c5-3 11-3 16 0 0 7-4 10-8 10S4 15 4 8M8 11h3M13 11h3',tatuagem:'M12 3v18M7 8c5 0 5 4 5 4s0-4 5-4M7 16c5 0 5-4 5-4s0 4 5 4','coleção':'M12 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z'};
    function ic(t){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(IC[t]||IC['ícone'])+'"/></svg>'}
    function item(x){return '<div class="tp-it r-'+x[2]+'">'+ic(x[0])+'<b>'+(/^(moedas|tokens)$/.test(x[0])?Number(String(x[1]).replace(/\D/g,'')).toLocaleString('pt-BR'):esc(x[1]))+'</b><small>'+esc(x[0])+'</small></div>'}
    var bx=RC.el('section','tp','<header><div class="tp-saltos" role="group" aria-label="Pular para o degrau">'+[1,25,53,75,100].map(function(n){return '<button type="button" data-n="'+n+'">'+n+'</button>'}).join('')+'</div>'+
      '<p class="mono"><i class="p"></i>prateada, grátis <i class="o"></i>dourada, VIP</p><div><button type="button" data-d="-1" aria-label="Degraus anteriores">&#8249;</button><button type="button" data-d="1" aria-label="Próximos degraus">&#8250;</button></div></header>'+
      '<ol class="tp-fila" tabindex="0" aria-label="Os '+G.length+' degraus do passe: role para o lado">'+G.map(function(g){return '<li data-n="'+g.n+'"'+(g.n===53?' class="paga"':'')+'><div class="tp-p">'+g.prata.map(item).join('')+'</div><strong>'+g.n+(g.n===53?'<em>o VIP se paga aqui</em>':'')+'</strong><div class="tp-o">'+g.ouro.map(item).join('')+'</div></li>'}).join('')+'</ol>'+
      '<input type="range" class="tp-barra" min="0" max="1000" value="0" aria-label="Percorrer os degraus">');
    casa.insertBefore(bx,casa.firstChild);casa.classList.add('com-tp');antes.hidden=true;var tu=$('#ps-tudo');if(tu)tu.textContent='Comparar as duas trilhas';var f=$('.tp-fila',bx),r=$('.tp-barra',bx);
    function ir(n){var li=$('li[data-n="'+n+'"]',f);if(li)f.scrollTo({left:li.offsetLeft-f.clientWidth/2+li.offsetWidth/2,behavior:CALMO?'auto':'smooth'})}RC.trilhaIr=ir;
    bx.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.n)ir(+b.dataset.n);else f.scrollBy({left:+b.dataset.d*f.clientWidth*.85,behavior:CALMO?'auto':'smooth'})});
    f.addEventListener('scroll',function(){r.value=f.scrollLeft/Math.max(1,f.scrollWidth-f.clientWidth)*1000},{passive:true});
    r.addEventListener('input',function(){f.scrollLeft=r.value/1000*(f.scrollWidth-f.clientWidth)});
    f.addEventListener('wheel',function(e){if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){f.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
    var ax=null,as=0;f.addEventListener('pointerdown',function(e){e.stopPropagation();if(e.pointerType==='mouse'){ax=e.clientX;as=f.scrollLeft}});window.addEventListener('pointermove',function(e){if(ax!=null)f.scrollLeft=as-(e.clientX-ax)});window.addEventListener('pointerup',function(){ax=null});
    console.info('[passe] trilha com '+$$('li',f).length+' degraus, '+$$('.tp-p .tp-it',f).length+' itens prateados e '+$$('.tp-o .tp-it',f).length+' dourados')},function(){console.error('[passe] dados/passe_degraus.json NAO carregou: fica a lista resumida')})};

/* ---- envio de musica: o formulario e, ao lado, tudo o que a banda ganha (antes era uma sub aba) ---- */
RC.bandaAbrir=function(bt,aoFechar){var m=$('#m-banda'),cx=$('.m-form',m);
  if(!m.classList.contains('mb')){m.classList.add('mb');var l=RC.el('div','mb-lado');['#bandas','#banda-mais'].forEach(function(s){var n=$(s);if(n)l.appendChild(n);else console.error('[banda] falta '+s)});cx.appendChild(l);
    $('#fb-titulo').textContent='Envie a sua música para tocar na NOC 66,6 FM';var a=$('#bd-banda-abrir');if(a)a.hidden=true;console.info('[banda] formulario e ganhos no mesmo modal')}
  if(!m.hidden){cx.scrollTop=0;return}
  RC.interiorTodos();DZ.segurar(6e5);Modal.abrir(m,bt||document.activeElement,{aoFechar:function(){if(aoFechar)aoFechar();DZ.segurar(9000)}})};

RC.mais.push(['interiores',function(){var n=0,f=document.createDocumentFragment();
  ['dobra-sentidos','dobra-inq','dobra-jogo','dobra-combate','dobra-avanco','int-patente','int-mural','int-lugares'].forEach(function(id){var d=document.getElementById(id);if(!d){console.error('[interior] falta #'+id);return}
    d.classList.add('dz-int','dz-fora');d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');var b=$('.dz-fecha',d);if(b)b.innerHTML='Fechar <i aria-hidden="true">&#10005;</i>';
    d.addEventListener('scroll',function(){window.dispatchEvent(new Event('scroll'))},{passive:true});f.appendChild(d);n++});
  document.body.appendChild(f);
  document.addEventListener('click',function(e){var b=e.target.closest('[data-banda]');if(b){e.preventDefault();RC.bandaAbrir(b)}});
  window.addEventListener('keydown',function(e){if(e.key==='Escape'&&RC.pilha.length&&!$('.modal:not([hidden])')&&!$('.dt-zoom')&&!$('.cel.sobe')){e.stopImmediatePropagation();RC.interiorFechar()}},true);
  console.info('[interior] '+n+' interiores prontos; nenhuma cascata na pagina')}]);

/* ---- o sangue e o inimigo: coracao, frascos, guardas e sala em imagem (os vetores sairam) ---- */
RC.mais.push(['arte da triade',function(){var c=$('#tri-abrir'),f=$('#tri-fone'),i=$('#tri-inq-img');
  if(c){c.classList.add('sg-foto');c.insertAdjacentHTML('afterbegin','<img class="sg-im" src="img/cenas/coracao.webp" alt="" loading="lazy"><span class="sg-vid">'+[['sanguinea','cura'],['colerica','força'],['fleumatica','arquétipo'],['melancolica','clã']].map(function(v){return '<span><img src="img/cenas/frasco_'+v[0]+'.webp" alt="" loading="lazy"><em>'+v[1]+'</em></span>'}).join('')+'</span>')}
  if(i){i.classList.add('sg-foto');i.innerHTML='<img class="sg-im" src="img/cenas/inquisicao.webp" alt="" loading="lazy">'}
  if(f){f.classList.add('sg-foto');f.insertAdjacentHTML('afterbegin','<img class="sg-im" src="img/cenas/sala_ops.webp" alt="" loading="lazy">')}}]);

/* ---- dossie: a foto interativa dos quatro guardas ---- */
RC.mais.push(['dossie',function(D,S){var Q=(S.inquisicao||{}).soldados||[],A=(S.inquisicao||{}).armas||[],p=$('#ds-pts'),f=$('#ds-ficha'),X=[24,42,61,77],at=-1;if(!p||!Q.length)throw new Error('sem soldados');
  /* as armas de cada um, pelos indices de site.json > inquisicao.armas, na ordem do campo "armas" do soldado */
  var US={'ASSALTO':[2,0,4],'CAÇADOR':[2,1,4],'CONTROLADOR':[3,0,4],'SUPORTE':[0,4]};
  p.innerHTML=Q.map(function(s,i){return '<button type="button" style="left:'+X[i]+'%" data-i="'+i+'" aria-pressed="false"><i></i><span>'+esc(s.nome)+'</span></button>'}).join('');
  function ver(i){if(i===at)return;at=i;var s=Q[i];$$('button',p).forEach(function(b,k){b.setAttribute('aria-pressed',k===i?'true':'false')});$('#ds-foto').style.setProperty('--gx',X[i]+'%');
    f.innerHTML='<p class="mono">Guarda '+(i+1)+' de '+Q.length+'</p><h3>'+esc(s.nome)+'</h3><p>'+esc(s.papel)+'</p><ul>'+(US[s.nome]||[]).map(function(k){var a=A[k];return a?'<li><img src="'+esc(a.img)+'" alt="" loading="lazy"><span>'+esc(a.nome)+'</span></li>':''}).join('')+'</ul>';f.classList.remove('vem');void f.offsetWidth;f.classList.add('vem')}
  ['click','pointerover','focusin'].forEach(function(n){p.addEventListener(n,function(e){var b=e.target.closest('button');if(b)ver(+b.dataset.i)})});ver(0);
  console.info('[dossie] foto com '+Q.length+' guardas clicaveis')}]);

/* ---- sala de operacoes: a foto da sala dentro da catedral, com os objetos acesos pelo mouse ---- */
RC.mais.push(['sala',function(D,S){var sl=$('#dz-s-sala'),c=$('#sl-cena'),pts=$('#sl-pts'),h=$('#sl-holo');if(!sl||!c)throw new Error('sem #sl-cena');
  var P=[['mural','Mural da investigação',8,27,16,42],['nepomuk','São João Nepomuceno',31,41,8,32],['leao_vermelho','O Leão Vermelho',40.5,47,8.5,24],['judas_tadeu','São Judas Tadeu',51.5,40,7.5,30],['gargula','A gárgula de São Vito',60,43,9,29],
    ['maquete','Maquete de Praga',42,66,17,12],['fone','Celular do Krysa',50,79.5,8,9],['jornal','O Arauto da Noite',59,78,10,9],['mapa','Mapa tático',77,30,14,30],['radio','Gravador da NOC',86,62,8,11]];
  pts.innerHTML=P.map(function(p){return '<button type="button" data-p="'+p[0]+'" style="left:'+p[2]+'%;top:'+p[3]+'%;width:'+p[4]+'%;height:'+p[5]+'%"><span>'+p[1]+'</span></button>'}).join('');
  c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();c.style.setProperty('--mx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');c.style.setProperty('--my',((e.clientY-r.top)/r.height*100).toFixed(1)+'%')});
  var N=[],V=null,au=new Audio(),at=-1,GL={nepomuk:'estatua_nepomuk',leao_vermelho:'estatua_leao_vermelho',judas_tadeu:'estatua_judas_tadeu',gargula:'estatua_gargula'},pronto=json('dados/narracoes.json').then(function(J){N=(J.pecas||[]).filter(function(p){return GL[p.id]});console.info('[sala] '+N.length+' lendas narradas')});au.preload='none';DZ.lendaAudio=au;
  function fechaHolo(){au.pause();h.hidden=true;sl.classList.remove('holo');at=-1;DZ.segurar(9000)}
  function visor(cv){if(V)return V;if(!window.THREE)return null;var ce=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.05,50),g=new THREE.Group(),giro=0,px=null,tudo={};ce.add(g);cam.position.set(0,.12,4.4);cam.lookAt(0,0,0);
    var mat=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:true,uniforms:{t:{value:0},k:{value:0}},
      vertexShader:'varying vec3 w;varying vec3 nn;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;nn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:'uniform float t;uniform float k;varying vec3 w;varying vec3 nn;void main(){vec3 v=normalize(cameraPosition-w);vec3 n=normalize(nn);if(dot(n,v)<0.)n=-n;float f=1.-dot(n,v);float l=max(0.,dot(n,normalize(vec3(.5,.7,.7))));float s=.82+.18*sin(w.y*150.-t*5.);float b=1.-smoothstep(0.,.05,abs(w.y-(mod(t*.45,2.6)-1.3)));float y=smoothstep(-1.1,-.6,w.y);if(w.y>-1.1+k*2.4)discard;vec3 c=mix(vec3(.02,.3,.42),vec3(.55,.97,1.),clamp(l*.75+pow(f,2.)*.7,0.,1.))*s+vec3(.5,1.,1.)*b*.8;gl_FragColor=vec4(c,(.55+.45*pow(f,1.4))*y);}'});
    var Q=palco3D(cv,function(dt,t,Q){mat.uniforms.t.value=t;mat.uniforms.k.value=Math.min(1,mat.uniforms.k.value+dt*.55);if(px==null&&!CALMO)giro+=dt*.35;g.rotation.y=giro;Q.r.render(ce,cam);Q.sujo=true},{alfa:true});if(!Q)return null;Q.r.setClearColor(0,0);
    Q.aoMedir=function(){cam.aspect=Q.w/Q.h;cam.updateProjectionMatrix()};
    cv.addEventListener('pointerdown',function(e){e.stopPropagation();px=e.clientX;cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',function(e){if(px==null)return;giro+=(e.clientX-px)*.012;px=e.clientX;Q.acordar()});['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){px=null})});
    V={Q:Q,ver:function(id){mat.uniforms.k.value=0;Object.keys(tudo).forEach(function(q){tudo[q].visible=q===id});Q.medir();Q.acordar();if(tudo[id])return;cv.parentNode.classList.add('carrega');
      lerGLB('modelos/'+GL[id]+'.glb',{perto:cv}).then(function(m){m=m.scene||m;m.updateMatrixWorld(true);var b=new THREE.Box3().setFromObject(m),o=b.getCenter(new THREE.Vector3()),t=b.getSize(new THREE.Vector3()),k=Math.min(1.85/t.y,1.75/Math.hypot(t.x,t.z)),a=new THREE.Group();
        m.position.sub(o);a.scale.setScalar(k);a.add(m);m.traverse(function(x){if(x.isMesh)x.material=mat});tudo[id]=a;a.visible=!!N[at]&&N[at].id===id;g.add(a);mat.uniforms.k.value=0;cv.parentNode.classList.remove('carrega');Q.acordar();console.info('[sala] holograma de '+id+' no ar')}).catch(function(e){cv.parentNode.classList.remove('carrega');console.error('[sala] '+id+' NAO carregou: '+e.message)})}};return V}
  function estatua(id){pronto.then(function(){var i=N.map(function(p){return p.id}).indexOf(id);if(i<0)return;at=i;var p=N[i];DZ.segurar(6e5);
    if(!h.firstChild){h.innerHTML='<div class="sh-palco"><canvas aria-hidden="true"></canvas><i class="sh-feixe"></i><i class="sh-base"></i></div><div class="sh-txt"><p class="mono">Arquivo de lendas · história narrada</p><h3></h3><div class="sh-fala" aria-live="polite"></div><div class="sh-prog"><i></i></div><div class="sh-ctl"><button type="button" class="rc-bt" data-h="toca"></button><button type="button" class="rc-bt sec" data-h="-1" aria-label="Estátua anterior">&#8249;</button><button type="button" class="rc-bt sec" data-h="1" aria-label="Próxima estátua">&#8250;</button></div></div><button type="button" class="m-x" data-h="x" aria-label="Fechar o holograma">&#215;</button>';
      h.addEventListener('click',function(e){var b=e.target.closest('[data-h]');if(!b)return;var k=b.dataset.h;if(k==='x')fechaHolo();else if(k==='toca'){if(au.paused)au.play();else au.pause()}else estatua(N[(at+ +k+N.length)%N.length].id)});
      ['play','pause','ended'].forEach(function(n){au.addEventListener(n,function(){$('[data-h="toca"]',h).textContent=au.paused?'Ouvir a lenda':'Pausar a voz'})});
      au.addEventListener('timeupdate',function(){var q=N[at];if(!q)return;$('.sh-prog i',h).style.width=(au.currentTime/(au.duration||q.duracao)*100)+'%';var k=-1;q.trechos.forEach(function(t,j){if(au.currentTime>=t.inicio-.2)k=j});var bx=$('.sh-fala',h);$$('p',bx).forEach(function(x,j){x.classList.toggle('on',j===k);if(j===k&&!x._v){x._v=1;bx.scrollTo({top:x.offsetTop-bx.offsetTop-20,behavior:'smooth'})}})})}
    h.hidden=false;sl.classList.add('holo');$('h3',h).textContent=p.nome;$('.sh-fala',h).innerHTML=p.trechos.map(function(t){return '<p class="'+t.campo+'"><small>'+(t.campo==='jogo'?'no jogo':'na história')+'</small>'+esc(t.texto)+'</p>'}).join('');$('.sh-fala',h).scrollTop=0;
    $('.sh-prog i',h).style.width=0;var v=visor($('canvas',h));if(v)v.ver(id);au.src=p.arquivo;$('[data-h="toca"]',h).textContent='Ouvir a lenda';au.play().catch(function(e){if(e.name!=='AbortError')console.warn('[sala] a voz espera um toque: '+e.name)});$('[data-h="toca"]',h).focus({preventScroll:true})})}
  var AC={mural:function(){RC.interior($('#int-mural'))},maquete:function(){DZ.ir($('#sala'))},fone:function(){RC.celular(true)},jornal:function(){$('#mesa-jornal').click()},mapa:function(){RC.interior($('#int-lugares'))},radio:function(){$('#tp-radio').click()}};
  pts.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;e.stopPropagation();var k=b.dataset.p;console.info('[sala] '+k);if(GL[k])estatua(k);else AC[k]()});
  window.addEventListener('keydown',function(e){if(e.key==='Escape'&&!h.hidden&&!$('.modal:not([hidden])')&&!RC.pilha.length)fechaHolo()});
  setInterval(function(){if(!h.hidden&&document.documentElement.classList.contains('dz-on')&&!sl.classList.contains('on'))fechaHolo()},600);
  /* no mapa, a lista de lugares mora no painel da esquerda */
  var pl=$('#cidade-mais'),lo=$('#locais');if(pl&&lo){var lu=RC.el('div','pg-lug','<h2>Lugares com história</h2><p>Toque em um nome ou em um ponto do mapa.</p>');lu.appendChild(lo);pl.insertBefore(lu,pl.firstChild)}
  /* os doze lugares do mapa, com foto real; o cartao abre a ficha do lugar que ja' existia */
  var FO=((D.cidade||{}).sala_de_operacoes||{}).fotos_dos_alfinetes||{},cx=$('#int-lugares .im-cx'),BT=$$('#locais button'),ids=Object.keys(FO),NM={catedral:'Vito',campanario:'ampan',cripta:'ript',rua_dourada:'Dourada',fosso:'Fosso',jardim_real:'Jardim Real',praca_castelo:'Praça do Castelo',loreta:'Loreta',uvoz:'voz',nerudova:'Nerudova',mala_strana:'Malá Strana',ponte_carlos:'Ponte Carlos'};
  var AL=(S.maquete||{}).alfinetes||{},LO=((D.cidade||{}).sala_de_investigacoes||{}).locais||[],n=0;
  cx.innerHTML=ids.map(function(id){var a=AL[id]||{},l=(a.local?LO.filter(function(x){return x.nome.indexOf(a.local)===0})[0]:a)||{};var b=BT.filter(function(x){return x.textContent.indexOf(NM[id])>=0})[0];if(b)n++;
    return '<button type="button" class="lg-c" data-i="'+BT.indexOf(b)+'"><img src="'+esc(FO[id].imagem)+'" alt="'+esc(FO[id].legenda)+'" loading="lazy"><b>'+esc(b?b.textContent:a.local||id)+'</b><span>'+esc(l.linha||'')+'</span><em>'+esc(l.pista||'')+'</em><small>'+esc(FO[id].credito||'')+'</small></button>'}).join('');
  cx.addEventListener('click',function(e){var b=e.target.closest('.lg-c');if(!b)return;var t=BT[+b.dataset.i];if(t)t.click()});
  console.info('[sala] '+P.length+' objetos na sala; mapa tatico com '+ids.length+' lugares, '+n+' com ficha')}]);

/* ---- personagens: os oito jogaveis e os moradores, no mesmo palco ---- */
RC.mais.push(['personagens',function(D){var pal=$('#pe-palco'),fi=$('#pe-fila'),CL=D.clas||{},MOR=((CL.tregua||{}).moradores||[]),CN=((D.cidade||{}).personagens_dos_contos||[]),g='j',at=0,fera=0;if(!pal||!MOR.length)throw new Error('sem moradores');
  var L={j:MOR.map(function(m){var c=(CL.lista||[]).filter(function(x){return x.id===m.cla||x.nome===m.cla})[0]||{};return {n:m.nome,s:m.papel,c:c,f:m.fala,t:[].concat(m.historia||[])[0],r:m.rosto,im:['img/gemini/close_'+m.id+'.jpg','img/gemini/bestial_'+m.id+'.jpg',m.corpo||'img/cla_'+m.id+'_corpo.jpg']}}),
    n:CN.map(function(p){var q=/'([^']+)'/.exec(p.papel);return {n:p.nome,s:p.papel.replace(/:?\s*'[^']+'/,''),c:{},f:q?q[1]:'',r:p.imagem,im:[p.imagem]}})};
  function ver(i){var l=L[g];at=(i+l.length)%l.length;var p=l[at],ant=l[(at-1+l.length)%l.length],px=l[(at+1)%l.length];if(p.im.length<2)fera=0;
    $('#pe-fundo').src=p.im[fera];$('#bl-elenco').style.setProperty('--c',p.c.cor||'#b91c1c');
    pal.innerHTML='<button type="button" class="pe-l e" data-d="-1" aria-label="Anterior: '+esc(ant.n)+'"><img src="'+esc(ant.im[0])+'" alt=""></button><figure class="pe-f"><img src="'+esc(p.im[fera])+'" alt="'+esc(p.n)+'">'+(p.im.length>1?'<figcaption>'+['Humana','Bestial','Corpo inteiro'].map(function(x,k){return '<button type="button" data-f="'+k+'" aria-pressed="'+(k===fera)+'">'+x+'</button>'}).join('')+'</figcaption>':'')+'</figure><button type="button" class="pe-l d" data-d="1" aria-label="Próximo: '+esc(px.n)+'"><img src="'+esc(px.im[0])+'" alt=""></button>'+
      '<div class="pe-txt"><p class="mono">'+(p.c.nome?'Clã '+esc(p.c.nome):g==='j'?'Jogável':'Morador de Praga')+'</p><h3>'+esc(p.n)+'</h3><h4>'+esc(p.s)+'</h4>'+(p.f?'<blockquote>'+esc(p.f)+'</blockquote>':'')+(p.t?'<p>'+esc(p.t)+'</p>':'')+
      (p.c.poder_e?'<dl><dt>Poder</dt><dd>'+esc(p.c.poder_e.nome||p.c.poder_e)+'</dd>'+(typeof p.c.fuga_q==='string'||(p.c.fuga_q||{}).nome?'<dt>Fuga</dt><dd>'+esc(p.c.fuga_q.nome||p.c.fuga_q)+'</dd>':'')+'</dl>':'')+'<div class="pe-bt">'+(g==='j'?'<button type="button" class="rc-bt" data-x="ficha">Abrir a ficha</button>':'')+'</div></div>';
    $$('button',fi).forEach(function(b,k){b.setAttribute('aria-pressed',k===at?'true':'false')})}
  function grupo(k){g=k;fera=0;$$('.pe-abas button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.g===k?'true':'false')});
    fi.innerHTML=L[g].map(function(p){return '<button type="button" aria-label="'+esc(p.n)+'" style="--c:'+(p.c.cor||'#b91c1c')+'"><img src="'+esc(p.r)+'" alt="" loading="lazy"><span>'+esc(p.n.replace(/^(Lorde|Madame|O|A|Radek) /,''))+'</span></button>'}).join('');ver(0)}
  $('.pe-abas').addEventListener('click',function(e){var b=e.target.closest('button');if(b){DZ.segurar(60000);grupo(b.dataset.g)}});
  fi.addEventListener('click',function(e){var b=e.target.closest('button');if(b){DZ.segurar(60000);fera=0;ver([].indexOf.call(fi.children,b))}});
  pal.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;DZ.segurar(60000);if(b.dataset.d){fera=0;ver(at+ +b.dataset.d);return}if(b.dataset.f){fera=+b.dataset.f;ver(at);return}
    var q=L.j[at],pt=$$('#bar-foto .pt').filter(function(x){var a=x.getAttribute('aria-label')||x.textContent;return a.indexOf(q.n)>=0||(q.c.nome&&a.indexOf(q.c.nome)>=0)})[0];if(pt)pt.click();else console.error('[personagens] ficha de '+q.n+' nao encontrada')});
  grupo('j');console.info('[personagens] '+L.j.length+' jogaveis ('+L.j.filter(function(p){return p.im.length>1}).length+' com as duas formas, '+L.j.filter(function(p){return p.c.nome}).length+' com cla) e '+L.n.length+' moradores')}]);

/* ---- radio: o carro fica na rua e a chamada para as bandas ganha lugar de letreiro ---- */
RC.mais.push(['chamada das bandas',function(){var s=$('#dz-s-radio');if(!s)return;var b=RC.el('button','rd-chama','<small>Bandas e artistas</small><b>Sua música na NOC 66,6 FM</b><span>Enviar a minha música</span>');b.type='button';b.setAttribute('data-banda','');b.setAttribute('aria-haspopup','dialog');s.appendChild(b)}]);

/* ---- convite: o trio mora dentro da carta ---- */
RC.mais.push(['trio na carta',function(){var t=$('.tg-passar'),c=$('#convite'),f=$('#espera');if(!t||!c||!f)throw new Error('faltam pecas da carta');f.after(t);t.classList.add('cv-trio');var g=$('.tg-grade');if(g)g.classList.add('dois');
  var b=$('#p-abrir');if(b)b.hidden=true;['#tg-redes','#tg-estado'].forEach(function(s){var r=$(s);if(r&&!t.contains(r))t.appendChild(r)});
  t.addEventListener('click',function(ev){if(ev.target.closest('a[href="#lista"]')){ev.preventDefault();ev.stopPropagation();$('#f-apelido').focus()}},true);
  console.info('[convite] trio dentro da carta: '+$$('#sq-vagas li').length+' vagas')}]);

/* ---- loja unica: na sua casa, no jogo (a arara) e gestos ---- */
RC.lojaModo=function(){};
RC.mais.push(['loja unica',function(){var s=$('#loja-real');if(!s)return;
  return json('dados/moda.json').then(function(M){var T=[];(M.marcas||[]).forEach(function(m){if(m.id!=='beco')(m.pecas||[]).forEach(function(p){if(p.imagem_webp){p.m=m;T.push(p)}})});
    /* onde cada peca esta' na foto da arara (centro x, y, largura, altura em %) */
    var A={'JAQUETA GÓTICA':[13,52,10,42],'TOP ROCKER':[24.5,50,9,38],'VESTIDO GÓTICO':[35,54,9,48],'VESTIDO VERMELHO':[44.5,54,9,48],'JAQUETA CAÇADORA':[55.5,52,10,42],'ARMADURA DO CAVALEIRO':[66.5,53,10,44],'TRAJE FURTIVO':[77.5,53,9.5,44],'CAPA DO CAVALEIRO':[88.5,54,10,48],'BOTAS SUSSURRO':[56.5,80,7.5,9],'BOTAS EXO':[66,80,7.5,9],'GARGANTILHA':[73.5,80,6.5,8]};
    var md=RC.el('div','lj-modos',[['casa','Na sua casa'],['jogo','No jogo'],['gestos','Gestos e sprays']].map(function(m){return '<button type="button" data-m="'+m[0]+'" aria-pressed="'+(m[0]==='casa')+'">'+m[1]+'</button>'}).join(''));md.setAttribute('role','group');md.setAttribute('aria-label','O que ver na loja');s.insertBefore(md,s.firstChild);
    var j=RC.el('div','lj-jogo','<div class="lj-arara"><img src="img/cenas/arara.webp" alt="Arara com as roupas do jogo no depósito da catedral" loading="lazy">'+T.map(function(p,i){var a=A[p.nome];return a?'<button type="button" data-i="'+i+'" style="left:'+(a[0]-a[2]/2)+'%;top:'+(a[1]-a[3]/2)+'%;width:'+a[2]+'%;height:'+a[3]+'%"><span>'+esc(p.nome)+'</span></button>':''}).join('')+'</div>'+
      '<header><h2 class="tit m">A arara do <em>jogo</em></h2><p>Toque em uma peça para ver de perto.</p></header><div class="lj-tira" role="group" aria-label="Todas as peças do jogo">'+T.map(function(p,i){return '<button type="button" data-i="'+i+'" aria-label="'+esc(p.nome)+'"><img src="'+esc(p.imagem_webp)+'" alt="" loading="lazy"></button>'}).join('')+'</div><aside class="lj-ficha rc-aco" hidden aria-live="polite"></aside>');
    var BC=M.beco||{},GE=(BC.gestos||[]).concat(BC.dancas||[]);
    var q=RC.el('div','lj-gestos','<header><h2 class="tit m">Gestos e <em>sprays</em></h2><p>Provoque, dance e assine o muro. No jogo, segure T para abrir a roda de gestos.</p></header><div class="lj-gg">'+GE.map(function(x){return '<article><video muted loop playsinline preload="none" poster="'+esc(x.poster)+'" data-src="'+esc(x.video)+'"></video><h3>'+esc(x.nome)+'</h3><p>'+(x.preco?Number(x.preco).toLocaleString('pt-BR')+' moedas':'já vem com o jogo')+'</p></article>'}).join('')+'</div><ul class="lj-sp">'+(BC.sprays||[]).map(function(x){return '<li><img src="'+esc(x.imagem)+'" alt="'+esc(x.nome)+'" loading="lazy"></li>'}).join('')+'</ul>');q.id='beco-gestos';
    s.appendChild(j);s.appendChild(q);var fc=$('.lj-ficha',j),fa=-1;
    function fecha(){fc.hidden=true;fa=-1;j.classList.remove('com-ficha');$$('button[data-i]',j).forEach(function(b){b.classList.remove('on')})}
    /* recorte da foto da arara em volta da peca, sem outra imagem para baixar */
    function rec(a){var l=Math.min(100,a[2]*1.5),h=Math.min(100,a[3]*1.14),x=clamp(a[0]-l/2,0,100-l),y=clamp(a[1]-h/2,0,100-h);return 'aspect-ratio:'+(l*16/(h*9)).toFixed(3)+';background-size:'+(10000/l).toFixed(1)+'% '+(10000/h).toFixed(1)+'%;background-position:'+(x/(100-l)*100).toFixed(2)+'% '+(y/(100-h)*100).toFixed(2)+'%'}
    function abre(i){i=(i+T.length)%T.length;fa=i;if(!document.documentElement.classList.contains('dz-on'))setTimeout(function(){var y=$('.lj-ficha');if(y)y.scrollIntoView({block:'start'})},60);var p=T[i];DZ.segurar(120000);$$('button[data-i]',j).forEach(function(b){b.classList.toggle('on',+b.dataset.i===i)});
      fc.innerHTML='<button type="button" class="m-x" data-a="x" aria-label="Fechar a ficha da peça">&#215;</button><div class="lf-im">'+(A[p.nome]?'<i style="'+rec(A[p.nome])+'" role="img" aria-label="'+esc(p.nome)+'"></i><figure><img src="'+esc(p.imagem_webp)+'" alt=""><figcaption>modelo no jogo</figcaption></figure>':'<img src="'+esc(p.imagem_webp)+'" alt="'+esc(p.nome)+'">')+'</div><div class="lf-tx">'+(p.m.logo?'<img class="lf-logo" src="'+esc(p.m.logo)+'" alt="'+esc(p.m.nome)+'">':'')+'<h3>'+esc(p.nome)+'</h3><p class="lf-r">'+esc(p.raridade)+' · '+esc(p.categoria||p.tipo||'')+'</p><p>'+esc(p.m.frase||'')+'</p><p class="lf-p"><b>'+Number(p.preco).toLocaleString('pt-BR')+'</b> moedas do jogo</p><a class="rc-bt g" href="#lista">Garanta seu lugar para usar</a><div class="lf-n"><button type="button" class="rc-bt sec" data-a="-1">&#8249; Anterior</button><button type="button" class="rc-bt sec" data-a="1">Próxima &#8250;</button></div></div>';
      fc.hidden=false;j.classList.add('com-ficha');fc.classList.remove('vem');void fc.offsetWidth;fc.classList.add('vem')}
    j.addEventListener('click',function(e){var b=e.target.closest('[data-i]');if(b){abre(+b.dataset.i);return}b=e.target.closest('[data-a]');if(b){if(b.dataset.a==='x')fecha();else abre(fa+ +b.dataset.a);return}if(!fc.hidden&&!e.target.closest('.lj-ficha'))fecha()});
    window.addEventListener('keydown',function(e){if(e.key==='Escape'&&!fc.hidden&&!$('.modal:not([hidden])'))fecha()});
    var modo='casa';
    function toca(sim){$$('video',q).forEach(function(v){if(sim&&!CALMO){if(!v.src)v.src=v.dataset.src;v.play().catch(function(){})}else v.pause()})}
    RC.lojaModo=function(m){modo=m;s.setAttribute('data-modo',m);$$('button',md).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.m===m?'true':'false')});fecha();toca(m==='gestos');DZ.segurar(m==='casa'?9000:60000);console.info('[loja] modo "'+m+'"')};
    s.setAttribute('data-modo','casa');md.addEventListener('click',function(e){var b=e.target.closest('button');if(b)RC.lojaModo(b.dataset.m)});naTela(q,function(v){toca(v&&modo==='gestos')});
    /* as marcas na vitrine real levam a' arara */
    var mk=$('#lj-marcas');if(mk)mk.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;e.stopPropagation();e.preventDefault();var n=(b.getAttribute('aria-label')||'')+' '+(($('img',b)||{}).alt||'')+' '+b.textContent;if(/BECO/i.test(n)){RC.lojaModo('gestos');return}RC.lojaModo('jogo');var k=T.map(function(p){return n.toUpperCase().indexOf(p.m.nome)>=0}).indexOf(true);if(k>=0)abre(k)},true);
    console.info('[loja] unica: '+T.length+' pecas do jogo ('+$$('.lj-arara button',j).length+' na arara), '+GE.length+' gestos e '+(BC.sprays||[]).length+' sprays')},function(e){console.error('[loja] moda.json NAO carregou: '+e.message)})}]);

/* ---- celular fixo: conversa com a I.A. (Krysa, guia do jogo; Kripta, atendente da loja) ---- */
RC.celular=function(){};
RC.mais.push(['celular',function(D,S){var kr=((D.clas||{}).tregua||{}).moradores||[],k=kr.filter(function(m){return m.id==='krysa'})[0]||{},ak=$('#m-atd img'),R=document.documentElement;
  var C=[{n:'Krysa',s:'guia do jogo',t:'O jogo, os clãs e Praga',r:k.rosto,go:function(){$('#mesa-krysa').click()}},{n:'Kripta',s:'atendente da loja',t:'Pedidos, tamanhos, moedas e tokens',r:(S.atendente||{}).neutra||(ak&&ak.getAttribute('src'))||'img/banda.jpg',go:function(){$('#atd-bt').click()}}];
  var c=RC.el('aside','cel','<button type="button" class="cel-alca" aria-expanded="false" aria-controls="cel-tela" aria-label="Abrir o celular: falar com o Krysa ou com a Kripta"><i></i><b>Fale com a gente</b><span class="cel-rostos">'+C.map(function(x){return '<img src="'+esc(x.r)+'" alt="">'}).join('')+'</span></button>'+
    '<div class="cel-tela" id="cel-tela"><p class="cel-barra"><span>03:33</span><span>NOC 66,6</span></p><div class="cel-lista"><h3>Contatos</h3>'+C.map(function(x,i){return '<button type="button" data-c="'+i+'"><img src="'+esc(x.r)+'" alt=""><span><b>'+x.n+'</b><small>'+x.s+'</small><em>'+x.t+'</em></span></button>'}).join('')+'<p>As respostas são automáticas.</p></div>'+
    '<div class="cel-liga" hidden><img alt=""><b></b><p>chamando…</p><span><i></i><i></i><i></i></span><button type="button" data-c="x">Desligar</button></div></div>');
  c.setAttribute('aria-label','Celular');document.body.appendChild(c);R.classList.add('tem-cel');var al=$('.cel-alca',c),te=$('.cel-tela',c),li=$('.cel-lista',c),lg=$('.cel-liga',c),t=0;te.inert=true;
  function abre(v){clearTimeout(t);c.classList.toggle('sobe',v);te.inert=!v;al.setAttribute('aria-expanded',v?'true':'false');li.hidden=false;lg.hidden=true;if(v){DZ.segurar(60000);$('[data-c]',li).focus({preventScroll:true})}console.info('[celular] '+(v?'na mao':'guardado'))}
  RC.celular=abre;al.addEventListener('click',function(){abre(!c.classList.contains('sobe'))});
  c.addEventListener('click',function(e){var b=e.target.closest('[data-c]');if(!b)return;if(b.dataset.c==='x'){abre(true);return}var x=C[+b.dataset.c];li.hidden=true;lg.hidden=false;$('img',lg).src=x.r;$('b',lg).textContent=x.n;$('[data-c]',lg).focus();
    t=setTimeout(function(){abre(false);x.go();console.info('[celular] '+x.n+' atendeu')},CALMO?0:1500)});
  document.addEventListener('pointerdown',function(e){if(c.classList.contains('sobe')&&!c.contains(e.target))abre(false)});window.addEventListener('keydown',function(e){if(e.key==='Escape'&&c.classList.contains('sobe')){e.stopImmediatePropagation();abre(false);al.focus()}},true);
  console.info('[celular] fixo no rodape com '+C.length+' contatos')}]);

/* ---- sangue do botao: quadros renderizados no Blender (D:/WaruraseBlender/site_gota), nao mais desenho de tela ---- */
RC.mais.push(['sangue do botao',function(){var n=0;$$('#tp-cta,.nf-lugar,.b-sangue,.rg-cta .botao').forEach(function(b){if(b.classList.contains('bs'))return;b.classList.add('bs');b.appendChild(RC.el('i','bs-g'));n++});console.info('[botao] sangue renderizado em '+n+' botoes')}]);

/* ---------- 19/12 · TELAS: o mesmo site em computador, celular, TV e carro ----------
   A deteccao roda antes de tudo (montar.py, no comeco do corpo) e deixa html.tela-tv / tela-carro / tela-toque. Para conferir sem o
   aparelho: ?tela=tv, ?tela=carro, ?tela=toque (?tela=auto volta ao normal).
   TV: navegacao pelas setas do controle (duas direcoes), OK e Voltar, foco grande. Carro e tela grande de toque: alvos maiores, dedo
   passa os slides, nada toca sozinho no carro. Controle de videogame: mesmas setas em qualquer tela. */
RC.mais.push(['telas',function(D,S,on){
  var R=document.documentElement,tv=R.classList.contains('tela-tv'),carro=R.classList.contains('tela-carro'),toque=R.classList.contains('tela-toque')||carro;
  var FOC='a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"])',nav=tv,ult=null;
  function modal(){var m=$$('.modal:not([hidden])');return m[m.length-1]||$('.cel.sobe')||RC.interiorAtual()||null}
  function ve(e){if(e.disabled||e.closest('[inert],.dz-fora,[hidden]'))return null;var r=e.getBoundingClientRect();if(r.width<6||r.height<6||r.bottom<4||r.top>innerHeight-4||r.right<4||r.left>innerWidth-4)return null;
    var c=getComputedStyle(e);if(c.visibility==='hidden'||c.pointerEvents==='none'||+c.opacity===0)return null;
    var x=clamp(r.left+r.width/2,1,innerWidth-2),y=clamp(r.top+r.height/2,1,innerHeight-2),t=document.elementFromPoint(x,y);return t&&(t===e||e.contains(t)||t.contains(e)||t.closest('label'))?r:null}
  function focar(e){if(ult)ult.classList.remove('foco-tv');ult=e;if(!e.hasAttribute('tabindex')&&!/^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(e.tagName))e.tabIndex=-1;e.focus({preventScroll:true});e.classList.add('foco-tv');
    var r=e.getBoundingClientRect(),m=innerHeight*.12;if(r.top<m||r.bottom>innerHeight-m)if(!e.closest('#dz-palco')||!R.classList.contains('dz-on'))e.scrollIntoView({block:'center',behavior:CALMO?'auto':'smooth'})}
  /* o vizinho mais perto naquela direcao: distancia no eixo + desvio lateral com peso */
  /* menus fixos (topo, runas, atendente) so' entram quando nao ha' conteudo naquela direcao; de dentro deles, o foco anda neles */
  var FIXO='.topo,.trilho,.cel,.dz-lado';
  function vizinho(d,fixos){var raiz=modal()||document,a=document.activeElement,ra=a&&a!==document.body&&ve(a);
    if(!ra)ra=d==='down'?{left:innerWidth*.2,right:innerWidth*.2,top:-9,bottom:-9}:d==='up'?{left:innerWidth*.2,right:innerWidth*.2,top:innerHeight+9,bottom:innerHeight+9}:{left:innerWidth/2,right:innerWidth/2,top:innerHeight/2,bottom:innerHeight/2};
    var ax=(ra.left+ra.right)/2,ay=(ra.top+ra.bottom)/2,m=null,mp=1e9;
    $$(FOC,raiz).forEach(function(e){if(e===a)return;var fx=e.closest(FIXO);if(fx&&!fixos&&!(a&&a.closest&&a.closest(FIXO)===fx))return;var r=ve(e);if(!r)return;var x=(r.left+r.right)/2,y=(r.top+r.bottom)/2,dx=x-ax,dy=y-ay,p;
      if(d==='right'){if(r.left<ra.right-6&&dx<=6)return;if(dx<=6)return;p=dx+Math.max(0,r.top-ra.bottom,ra.top-r.bottom)*3.2}
      else if(d==='left'){if(dx>=-6)return;p=-dx+Math.max(0,r.top-ra.bottom,ra.top-r.bottom)*3.2}
      else if(d==='down'){if(dy<=6||r.top<ra.top+4)return;p=Math.max(0,r.top-ra.bottom)+Math.max(0,r.left-ra.right,ra.left-r.right)*1.7+Math.abs(dx)*.12}
      else{if(dy>=-6||r.bottom>ra.bottom-4)return;p=Math.max(0,ra.top-r.bottom)+Math.max(0,r.left-ra.right,ra.left-r.right)*1.7+Math.abs(dx)*.12}
      if(p<mp){mp=p;m=e}});return m}
  function mover(d){var v=vizinho(d),lado=d==='left'||d==='right';if(!v&&(lado||d==='up'&&scrollY<9))v=vizinho(d,true);if(v){focar(v);return}var mi=modal();if(mi){if(mi.classList.contains('dz-int')&&!lado)mi.scrollBy({top:(d==='down'?1:-1)*innerHeight*.6,behavior:CALMO?'auto':'smooth'});return}if(ult){ult.classList.remove('foco-tv');if(!lado)document.activeElement.blur()}
    var dentro=R.classList.contains('dz-dentro');
    if(dentro&&(d==='down'||d==='right')){$('#dz-prox').click();return}if(dentro&&(d==='up'||d==='left')){$('#dz-ant').click();return}
    if(d==='down'||d==='up')window.scrollBy({top:(d==='down'?1:-1)*innerHeight*.62,behavior:CALMO?'auto':'smooth'})}
  function voltar(){var m=modal();if(m){if(m.classList.contains('cel'))RC.celular(false);else if(m.classList.contains('dz-int'))RC.interiorFechar(m);else Modal.fechar(m);return true}var sh=$('#sl-holo:not([hidden])>.m-x')||$('.lj-ficha:not([hidden])>.m-x');if(sh){sh.click();return true}if(R.classList.contains('menu-aberto')){$('#topo-menu').click();return true}if(R.classList.contains('dz-sala')){var f=$('.ds-fechar');if(f){f.click();return true}}return false}
  var DIR={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'},KC={37:'left',38:'up',39:'right',40:'down'};
  window.addEventListener('keydown',function(e){if(!nav||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.keyCode===10009||e.keyCode===461||e.key==='GoBack'||e.key==='BrowserBack'){if(voltar())e.preventDefault();return}
    var d=DIR[e.key]||KC[e.keyCode],a=document.activeElement;if(!d)return;
    if(a&&(/^(TEXTAREA|SELECT)$/.test(a.tagName)||a.tagName==='INPUT'&&!/^(checkbox|radio|button|submit)$/.test(a.type))&&(d==='left'||d==='right'||a.type!=='range'&&a.tagName!=='INPUT'))return; /* campo e barra ficam com as setas deles */
    e.preventDefault();e.stopImmediatePropagation();mover(d)},true);
  function ligarNav(de){if(nav&&de!=='tv')return;nav=true;R.classList.add('nav-setas');console.info('[telas] navegacao por setas ligada ('+de+')')}
  if(tv)ligarNav('tv');
  /* controle de videogame: direcional e alavanca movem, A aciona, B volta, LB e RB passam o slide */
  (function(){if(!navigator.getGamepads)return;var viva=false,seg={};function ler(){if(!viva)return;requestAnimationFrame(ler);if(document.hidden)return;var g=[].slice.call(navigator.getGamepads()).filter(Boolean)[0];if(!g)return;
      var b=g.buttons,x=g.axes[0]||0,y=g.axes[1]||0,t=performance.now(),E={up:b[12]&&b[12].pressed||y<-.6,down:b[13]&&b[13].pressed||y>.6,left:b[14]&&b[14].pressed||x<-.6,right:b[15]&&b[15].pressed||x>.6,ok:b[0]&&b[0].pressed,volta:b[1]&&b[1].pressed,ant:b[4]&&b[4].pressed,prox:b[5]&&b[5].pressed};
      Object.keys(E).forEach(function(k){if(!E[k]){seg[k]=0;return}if(seg[k]&&(t<seg[k]||!/^(up|down|left|right)$/.test(k)))return;seg[k]=t+(seg[k]?170:420);
        if(/^(up|down|left|right)$/.test(k))mover(k);else if(k==='ok'){var a=document.activeElement;if(a&&a!==document.body)a.click()}else if(k==='volta')voltar();else if(R.classList.contains('dz-dentro'))$(k==='ant'?'#dz-ant':'#dz-prox').click()})}
    window.addEventListener('gamepadconnected',function(){ligarNav('controle de videogame');if(!viva){viva=true;requestAnimationFrame(ler)}});window.addEventListener('gamepaddisconnected',function(){viva=false})})();
  /* dedo passa os slides na tela grande de toque; o que ja' usa arrasto (arma, mapa, barras, bar) fica com o gesto dele */
  if(toque&&R.classList.contains('dz-on')){var p0=null,pal=$('#dz-palco');
    pal.addEventListener('touchstart',function(e){p0=e.touches.length===1&&!e.target.closest('input,canvas,.a-giro,.lj-tira,[role="application"],[role="slider"],.rd-car-trilho,.tp-fila,.sl-holo,.ps-gaveta,.sala-palco')?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
    pal.addEventListener('touchend',function(e){if(!p0)return;var t=e.changedTouches[0],dx=t.clientX-p0[0],dy=t.clientY-p0[1];p0=null;if(Math.abs(dx)>80&&Math.abs(dx)>2.2*Math.abs(dy))$(dx<0?'#dz-prox':'#dz-ant').click()},{passive:true})}
  if(carro){var a=$('#dz-auto');if(a&&a.getAttribute('aria-pressed')==='true')a.click();var ja=0;try{ja=sessionStorage.getItem('carro-ok')}catch(e){}
    if(!ja){var av=RC.el('div','tl-aviso','<p><b>Carro parado, por favor.</b> Este site tem vídeo e interação: use só estacionado.</p><button type="button" class="botao p">Estou estacionado</button>');av.setAttribute('role','alertdialog');document.body.appendChild(av);
      $('button',av).addEventListener('click',function(){av.remove();try{sessionStorage.setItem('carro-ok','1')}catch(e){}})}}
  console.info('[telas] '+(tv?'TV':carro?'carro':toque?'toque grande':innerWidth<900?'celular':'computador')+' · '+innerWidth+'x'+innerHeight+' · slider '+(R.classList.contains('dz-on')?'ligado':'empilhado')+' · cenas '+(window.__leve?'leves':'completas'))}]);

/* ---------- 19/12 (noite) · a maquete responde em luz: o alfinete desfaz a cidade e monta o modelo do lugar na MESMA projecao; os textos e as fotos
   ficam numa caixa de luz; "subsolo" deixa so' o relevo e os acessos; "torres" deixa so' o relevo e as igrejas. O zoom escala a projecao dentro da
   janela de luz (a camera nao anda), por isso a cidade nunca sai da area das luzes. ---------- */
RC.mais.push(['mapa em luz',function(D,S,on){
  if(!on||!window.THREE)return;var sp=$('#dz-s-praga');if(!sp)return;
  var LH={},cam='cidade',loc=null,alvo={rel:1,rio:1,rua:1,igr:1,pred:1,pino:1,sub:0},foco={x:0,z:0,s:1,y:0,ax:0,az:0,as:1,ay:0},meia=null,giro0=null,ace=null,raf=0,ant=0,cache={};
  var VE={cidade:null,subsolo:{catedral:1,cripta:1,fosso:1},torres:{catedral:1,campanario:1,mala_strana:1,loreta:1}};
  json('dados/locais_holo.json').then(function(d){LH=d.locais||{};console.info('[mapa] '+Object.keys(LH).length+' lugares com modelo proprio na projecao')},function(){console.error('[mapa] dados/locais_holo.json NAO carregou: os lugares usam o recorte da cidade')});
  var cx=RC.el('aside','lh-cx');cx.id='lh-cx';cx.hidden=true;cx.setAttribute('aria-live','polite');sp.appendChild(cx);
  function U(k){return RC.hm&&RC.hm[k]&&RC.hm[k].uniforms}
  function passo(t){raf=0;var dt=Math.min(.05,(t-ant)/1000||.016);ant=t;var vivo=false;
    Object.keys(alvo).forEach(function(k){var u=U(k);if(!u)return;var a=loc?0:alvo[k],d=a-u.ap.value;if(Math.abs(d)>.002){u.ap.value+=Math.sign(d)*Math.min(Math.abs(d),dt*(a?1.1:1.5));vivo=true}else u.ap.value=a});
    if(ace)ace.visible=cam==='subsolo'&&!loc;
    if(loc&&loc.mat){var u=loc.mat.uniforms.ap;if(u.value<1){u.value=Math.min(1,u.value+dt*.62);vivo=true}if(!CALMO&&!loc.parado)DZ.orb.g+=dt*.16}
    ['x','y','z','s'].forEach(function(k){var d=foco['a'+k]-foco[k];if(Math.abs(d)>.0008){foco[k]+=d*(1-Math.exp(-dt*5));vivo=true}else foco[k]=foco['a'+k]});
    if(DZ.sala)DZ.sala.acordar();
    if((vivo||(loc&&!CALMO&&!loc.parado))&&sp.classList.contains('on'))raf=requestAnimationFrame(passo)}
  function anda(){if(!raf){ant=performance.now();raf=requestAnimationFrame(passo)}}
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&loc)anda()});
  /* zoom: a projecao cresce em torno do foco; a janela de luz (shader) corta o que passar da mesa */
    DZ.zoomHolo=function(z){if(!RC.holoOn||!DZ.sala)return;var m=DZ.sala.m,q=RC.caixa(),f=1+clamp(z,0,1)*1.5;if(!q.cx)return;if(!meia)meia=[q.cx.z,q.cx.w];
    var s=foco.s*(loc&&loc.g?1:f);m.scale.set(s,1+(s-1)*.75,s);var ap=1-.14*clamp((s-1)/1.2,0,1);q.cx.z=meia[0]*ap;q.cx.w=meia[1]*ap;m.position.set(-foco.x*s,q.y0*(1-m.scale.y)-foco.y*m.scale.y,-foco.z*s);
    if(loc&&loc.g)loc.g.scale.setScalar(loc.esc*f)};
  DZ.pinoHolo=function(v,id,giro){if(loc||!RC.holoOn)return !loc;var V=VE[cam];if(V&&!V[id])return false;var m=DZ.sala.m,q=RC.caixa();v.set(v.x*m.scale.x+m.position.x,v.y*m.scale.y+m.position.y,v.z*m.scale.z+m.position.z);
    if(!q.cx)return true;var c=Math.cos(giro),s=Math.sin(giro),x=v.x*c+v.z*s,z=-v.x*s+v.z*c;return Math.abs(x-q.cx.x)<q.cx.z*.9&&Math.abs(z-q.cx.y)<q.cx.w*.9};
  RC.camadaHolo=function(k){if(k)cam=k;else if(!RC.holoOn)return;var s=cam==='subsolo',t=cam==='torres';
    alvo={rel:1,rio:1,rua:s||t?0:1,igr:s?0:1,pred:s||t?0:1,pino:s||t?0:1,sub:s?1:0};foco.ax=foco.az=foco.ay=0;foco.as=1;
    if(DZ.sala&&DZ.sala.m){DZ.sala.m.traverse(function(c){if(/corte_subsolo/.test(c.name)){c.visible=s;c.renderOrder=8}});if(s&&!ace)acessos()}
    if(k)console.info('[mapa] camada '+k+' na projecao: '+Object.keys(alvo).filter(function(x){return alvo[x]}).join(', '));anda()};
  /* os acessos do subsolo: um poco de luz vermelha desce de cada entrada ate' o chao da mesa, ligado pela passagem */
  function acessos(){var m=DZ.sala.m,q=RC.caixa();if(!q.cx)return;ace=new THREE.Group();ace.name='acessos';var mt=new THREE.MeshBasicMaterial({color:0xff4434,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending}),P=[];
    (RC.pinosHolo||[]).forEach(function(p){if(!VE.subsolo[p.id])return;var y=p.cabeca[1]-.05,h=y-q.y0+.02,c=new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,h,18,1,true),mt),a=new THREE.Mesh(new THREE.RingGeometry(.022,.034,28),mt),f=a.clone();
      c.position.set(p.cabeca[0],y-h/2,p.cabeca[2]);a.rotation.x=f.rotation.x=-Math.PI/2;a.position.set(p.cabeca[0],y+.004,p.cabeca[2]);f.position.set(p.cabeca[0],y-h+.004,p.cabeca[2]);ace.add(c,a,f);P.push(new THREE.Vector3(p.cabeca[0],y-h+.006,p.cabeca[2]))});
    if(P.length>1)for(var i=1;i<P.length;i++){var d=P[0].distanceTo(P[i]),t=new THREE.Mesh(new THREE.BoxGeometry(d,.006,.018),mt);t.position.copy(P[0]).lerp(P[i],.5);t.rotation.y=-Math.atan2(P[i].z-P[0].z,P[i].x-P[0].x);ace.add(t)}
    ace.traverse(function(o){o.renderOrder=9});m.add(ace);console.info('[mapa] '+P.length+' acessos do subsolo desenhados em luz')}

  function limpar(){if(loc&&loc.g&&loc.g.parent)loc.g.parent.remove(loc.g)}
  function por(peca){ /* monta a peca na projecao */
    limpar();var L=loc;L.g=null;L.mat=null;L.peca=peca;
    if(!peca||!peca.arquivo){ /* sem modelo: a propria cidade chega perto do alfinete */
      var p=(RC.pinosHolo||[]).filter(function(x){return x.id===L.d.it.id})[0];loc=null;foco.as=p?2.6:1;if(p){foco.ax=p.cabeca[0];foco.az=p.cabeca[2];foco.ay=Math.max(0,p.cabeca[1]-.09-RC.caixa().y0)}anda();return}
    (cache[peca.arquivo]||(cache[peca.arquivo]=lerGLB(peca.arquivo,{}))).then(function(g){
      if(loc!==L||L.peca!==peca)return;var q=RC.caixa(),b,mt=RC.holoMat(0x9df4ff,1.5);g.scale.setScalar(1);g.position.set(0,0,0);g.rotation.set(0,0,0);g.updateMatrixWorld(true);b=new THREE.Box3().setFromObject(g);
      var ch=peca.chao!=null?Math.max(peca.chao,b.min.y):b.min.y,c=b.getCenter(new THREE.Vector3()),w=Math.hypot(b.max.x-b.min.x,b.max.z-b.min.z),h=b.max.y-ch,e=Math.min(meia[0]*1.62/w,(peca.alto||.74)/h),w0=new THREE.Group();
      g.traverse(function(m){if(m.isMesh)m.material=mt});g.position.set(-c.x,-ch,-c.z);w0.add(g);
      var an=new THREE.Mesh(new THREE.RingGeometry(w*.53,w*.538,96),new THREE.MeshBasicMaterial({color:0x8df4ff,transparent:true,opacity:.65,side:THREE.DoubleSide,depthWrite:false}));an.rotation.x=-Math.PI/2;an.position.y=h*.004;w0.add(an);
      w0.scale.setScalar(e);w0.position.set(q.cx.x,q.y0+.012,q.cx.y);mt.uniforms.ap.value=CALMO?1:0;mt.uniforms.y0.value=q.y0;mt.uniforms.y1.value=q.y0+h*e;mt.uniforms.cx.value=new THREE.Vector4(q.cx.x,q.cx.y,meia[0]*1.25,meia[1]*1.25);
      L.g=w0;L.mat=mt;L.esc=e;DZ.sala.base.add(w0);medidas(peca,b,ch);DZ.orb.z=0;anda();
      console.info('[mapa] na projecao: '+peca.nome+', '+num(h,1)+' m de altura, escala '+e.toFixed(4))}).catch(function(x){console.error('[mapa] modelo NAO carregou: '+peca.arquivo+' '+x.message);por(null)})}
  var local=null;
  function medidas(p,b,ch){var m=p.medidas_m||[b.max.x-b.min.x,b.max.y-ch,b.max.z-b.min.z],r=p.rotulos||['largura','altura','profundidade'],e=$('.lh-med',cx);if(!e)return;
    e.innerHTML='<b>'+esc(p.nome)+'</b><dl>'+[1,0,2].map(function(k){return '<div><dt>'+esc(r[k])+'</dt><dd>'+num(m[k],1)+' m</dd></div>'}).join('')+'</dl>'+(p.fonte?'<details><summary>de onde veio a medida</summary><p>'+esc(p.fonte)+'</p></details>':'')}
  RC.localHolo=function(d){
    if(!DZ.estado().on||!sp.classList.contains('pg-explora')||!RC.holoOn)return false;
    var pc=(LH[d.kf]||LH[d.it.id]||[]).map(function(p){return p.de&&d.LUG[p.de]?{nome:p.nome||d.LUG[p.de].modelo,arquivo:d.LUG[p.de].arquivo,medidas_m:d.LUG[p.de].medidas_m,rotulos:d.LUG[p.de].rotulos,fonte:d.LUG[p.de].fonte,chao:d.LUG[p.de].chao,alto:p.alto}:p});
    if(!local)giro0=DZ.sala.base.rotation.y;limpar();loc={d:d,k:d.kf};local=loc;foco.ax=foco.az=foco.ay=0;foco.as=1;var t=document.createElement('div');t.innerHTML=d.corpo;var mm=$('.ml-modelo',t);if(mm)mm.remove();
    sp.classList.add('pg-local');cx.hidden=false;
    cx.innerHTML='<header><p class="mono">'+esc(d.cab)+'</p><h3>'+esc(d.tit.replace(/\s*\(.*\)$/,''))+'</h3></header><div class="lh-rola" tabindex="0">'+t.innerHTML+
      (pc.length>1?'<div class="lh-pecas" role="group" aria-label="Modelos deste lugar">'+pc.map(function(p,i){return '<button type="button" data-lh="'+i+'" aria-pressed="'+(i?'false':'true')+'">'+esc(p.nome)+'</button>'}).join('')+'</div>':'')+
      '<div class="lh-med">'+(pc.length?'':'<b>'+(d.it.naMesa?'Recorte da cidade':'Fora da mesa')+'</b><p>'+(d.it.naMesa?'Traçado real do OpenStreetMap, na mesma escala da maquete.':'Este lugar ainda não tem alfinete na projeção.')+'</p>')+'</div><div class="lh-fotos">'+d.fotos+(/sem-cena/.test(d.jogo)?'':d.jogo)+'</div>'+(d.hist?'<div class="lh-hist">'+d.hist+'</div>':'')+'</div>'+
      '<footer><button type="button" class="lh-ant" aria-label="Lugar anterior">&#8592;</button><span class="mono">'+dois(d.i+1)+' / '+dois(d.n)+'</span><button type="button" class="lh-prox" aria-label="Próximo lugar">&#8594;</button><button type="button" class="lh-volta">&#8630; Voltar à cidade</button></footer>';
    cx.classList.remove('vem');void cx.offsetWidth;cx.classList.add('vem');
    $('.lh-ant',cx).onclick=function(){d.passar(-1)};$('.lh-prox',cx).onclick=function(){d.passar(1)};$('.lh-volta',cx).onclick=function(){RC.localFechar()};
    $$('[data-lh]',cx).forEach(function(b){b.onclick=function(){$$('[data-lh]',cx).forEach(function(o){o.setAttribute('aria-pressed',o===b?'true':'false')});loc=local;por(pc[+b.getAttribute('data-lh')])}});
    var fo=$('[data-fone]',cx);if(fo)fo.onclick=function(){RC.localFechar();if(RC.celular)RC.celular(true)};
    setTimeout(function(){if(local&&local.d===d){if(pc.length)loc=local;por(pc[0])}},CALMO?0:480);anda();return true};
  RC.localFechar=function(q){if(!local)return false;limpar();local=loc=null;cx.hidden=true;sp.classList.remove('pg-local');foco.ax=foco.az=foco.ay=0;foco.as=1;DZ.orb.z=0;DZ.orb.g+=giro0-DZ.sala.base.rotation.y;anda();if(!q)console.info('[mapa] de volta a cidade inteira');return true};
  window.addEventListener('keydown',function(e){if(e.key==='Escape'&&local&&!$('.modal:not([hidden])')){e.stopImmediatePropagation();RC.localFechar()}},true);
  var cvM=$('#gl-maquete');cvM.addEventListener('pointerdown',function(){if(loc)loc.parado=1});
  cvM.addEventListener('wheel',function(e){if(!sp.classList.contains('pg-explora'))return;e.preventDefault();e.stopPropagation();DZ.orb.z=clamp(DZ.orb.z-e.deltaY*.0012,0,1);DZ.sala.acordar()},{passive:false});
  console.info('[mapa] pronto: lugar, subsolo e torres na propria projecao')}]);

/* ---------- 19/12 (noite) · v3: morcegos no lugar das portas e das cortinas, sala escura com lanterna e monitores vivos ---------- */
/* o bando: um desenho so', comandado por p (0 a 1). No meio (p~.5) ele cobre a tela e a cena troca por tras */
RC.bando=(function(){var B=null,asa=null;
  function forma(x,a){x.beginPath();x.moveTo(0,-5);x.lineTo(3,-12);x.lineTo(5,-6);x.quadraticCurveTo(16,-10-a*13,50,-6-a*25);x.quadraticCurveTo(42,3-a*8,44,13-a*11);x.quadraticCurveTo(34,2-a*3,28,14-a*4);x.quadraticCurveTo(19,5,13,15);x.quadraticCurveTo(6,9,0,19);
    x.quadraticCurveTo(-6,9,-13,15);x.quadraticCurveTo(-19,5,-28,14-a*4);x.quadraticCurveTo(-34,2-a*3,-44,13-a*11);x.quadraticCurveTo(-42,3-a*8,-50,-6-a*25);x.quadraticCurveTo(-16,-10-a*13,-5,-6);x.lineTo(-3,-12);x.closePath()}
  function folhas(){asa=[-1,-.4,.3,.9].map(function(a){var c=document.createElement('canvas');c.width=240;c.height=190;var x=c.getContext('2d');x.translate(120,95);x.scale(2.15,2.15);x.shadowColor='rgba(200,24,36,.55)';x.shadowBlur=7;forma(x,a);x.fillStyle='#070305';x.fill();x.shadowBlur=0;x.lineWidth=.45;x.strokeStyle='rgba(150,26,36,.4)';[[50,-6-a*25],[44,13-a*11],[28,14-a*4]].forEach(function(q){[1,-1].forEach(function(l){x.beginPath();x.moveTo(l*5,-5);x.quadraticCurveTo(l*18,-9-a*13,l*q[0],q[1]);x.stroke()})});return c});
    B=[];for(var i=0;i<190;i++){var r=function(k){var s=Math.sin(i*127.1+k*311.7)*43758.5453;return s-Math.floor(s)};B.push({d:r(1)*.34,y:r(2),s:.5+Math.pow(r(3),2.6)*3.4,f:r(4)*6,c:r(5)*.36-.18,v:.62+r(6)*.2,l:r(7)<.5?-1:1})}B.sort(function(a,b){return a.s-b.s})}
  return function(cv,p){if(!asa)folhas();var w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight,k=window.__leve?.5:.75;if(cv.width!==Math.round(w*k)){cv.width=Math.round(w*k);cv.height=Math.round(h*k)}
    var x=cv.getContext('2d'),W=cv.width,H=cv.height,e=Math.max(0,1-Math.abs(p-.5)/.2);x.clearRect(0,0,W,H);
    if(e>0){x.fillStyle='rgba(6,3,5,'+Math.min(1,e*1.5).toFixed(3)+')';x.fillRect(0,0,W,H)}
    for(var i=0;i<B.length;i+=window.__leve?3:1){var b=B[i],u=(p-b.d)/b.v;if(u<=0||u>=1)continue;var q=u*1.5-.25,sz=b.s*W/1440*(.7+u*.8),px=(b.l<0?1-q:q)*W,py=(b.y*1.16-.08+b.c*Math.sin(u*Math.PI)+Math.sin(u*9+b.f)*.012)*H,a=asa[Math.floor((u*26+b.f)%4+4)%4];
      x.save();x.translate(px,py);x.rotate((b.l<0?1:-1)*b.c*1.2*Math.cos(u*Math.PI));x.drawImage(a,-44*sz,-35*sz,88*sz,70*sz);x.restore()}}})();
RC.portas=function(meio){if(CALMO){meio();return}var c=$('#bando');if(!c){c=document.createElement('canvas');c.id='bando';c.setAttribute('aria-hidden','true');document.body.appendChild(c)}
  if(c._f)c._f();var t0=performance.now(),feito=0,id=0;c.style.display='block';function cena(){if(!feito){feito=1;meio()}}
  c._f=function(){cancelAnimationFrame(id);c._f=null;c.style.display='none';cena()};
  (function q(t){var p=(t-t0)/1500;if(p>=.5)cena();if(p>=1){c._f();return}RC.bando(c,Math.max(0,p));id=requestAnimationFrame(q)})(t0);setTimeout(function(){if(c._f&&performance.now()-t0>2600)c._f()},2700)};

/* ---- sala de operacoes no escuro: so' aparece o que tem luz (janela, velas, luminaria, celular, monitores) e o que a lanterna ilumina ---- */
RC.mais.push(['sala escura',function(){var c=$('#sl-cena');if(!c)return;var f=$('.sl-foto',c),F=f.getAttribute('src');c.classList.add('escura');
  var LZ=[['jan',[[36.9,25,6.5,27],[50,27,7,25],[63.2,25,6.5,27]]],['vela',[[17.8,8,10,17],[34.4,28,5.5,9],[65.6,28,5.5,9],[82.5,8,10,17]]],['vela b',[[44.4,67.5,8,15],[58.8,65.5,9,18]]],['lamp',[[42.6,62,11,17]]],['fone',[[54.8,82.8,5.5,7]]],['tv',[[82,52,12,24]]]];
  LZ.forEach(function(l,i){var d=RC.el('i','sl-lz '+l[0]),m=l[1].map(function(q){return 'radial-gradient(ellipse '+q[2]+'% '+q[3]+'% at '+q[0]+'% '+q[1]+'%,#000 18%,rgba(0,0,0,.55) 46%,transparent 100%)'}).join(',');d.style.cssText='background-image:url('+F+');-webkit-mask-image:'+m+';mask-image:'+m+';--i:'+i;f.after(d)});
  var la=RC.el('i','sl-lan');la.style.backgroundImage='url('+F+')';$('.sl-luz',c).before(la);
  /* seis monitores: imagens do jogo com a camera andando, hora correndo */
  /* 19/12 (v4): as telas sao montadas em recria_v4.js, recortadas no vidro de cada monitor */

  console.info('[sala] cenario escuro: '+LZ.length+' grupos de luz, lanterna')}]);

/* ---- cabecalho unico dos slides: mesmo lugar, mesma letra, mesmo tamanho, sempre centrado ---- */
RC.mais.push(['titulos',function(){
  var T=[['sala','Dentro da catedral','Sala de <em>operações</em>','Toque em um objeto: cada estátua conta a própria lenda.',['.sl-cab']],
    ['elenco','Quem caça com você','Os <em>personagens</em>','',['.pe-cab .rot','.pe-cab h2']],
    ['armas','O arsenal','Ferro para <em>marcar</em>','Toque em uma arma para trazê-la à frente.',['#armas>.env>.rot','#armas>.env>.tit','.ar-orn']],
    ['radio','Frekvence NOC 66,6 FM','ERDOP no <em>rádio</em>','',['.rd-tit','.cr-txt']],
    ['passe','Passe de batalha','Confidencial: <em>Fase Beta</em>','',['#passe>.env>.rot','#passe>.env>.tit']],
    ['patente','Ranking','A disputa <em>mundial</em>','',['#patente .env>.rot','#patente .env>.tit']],
    ['alquimia','A mesa de Ignis','Alquimia','Tudo aqui se usa na partida. Toque em um item.',[]],
    ['gestos','Roda de gestos','<em>Gestos</em>','No jogo, segure T para abrir a roda.',[]],
    ['arte','O muro é seu','Sprays e <em>arte de rua</em>','Escolha um spray e toque na parede para assinar.',[]],
    ['tatuagem','Estúdio da corte','<em>Tatuagens</em>','Nove desenhos, em qualquer parte do corpo.',[]]],n=0;
  T.forEach(function(t){var s=$('#dz-s-'+t[0]);if(!s)return;t[4].forEach(function(q){$$(q,s).forEach(function(e){e.hidden=true;e.classList.add('cab-velho')})});
    var h=RC.el('header','cab3','<p>'+t[1]+'</p><h2>'+t[2]+'</h2>'+(t[3]?'<span>'+t[3]+'</span>':''));s.appendChild(h);s.classList.add('tem-cab3');n++});
  console.info('[titulos] '+n+' slides com o mesmo cabecalho')}]);

/* ---- contorno: o destaque das armas em qualquer cena 16:9. C = dados/contornos.json ---- */
RC.contornos=json('dados/contornos.json');
RC.contorno=function(casa,J,aoTocar,rot){var NS='http://www.w3.org/2000/svg',v=document.createElementNS(NS,'svg');v.setAttribute('viewBox','0 0 1600 900');v.setAttribute('class','ctn');v.setAttribute('aria-hidden','true');
  v.innerHTML=Object.keys(J).map(function(k){return '<path data-k="'+esc(k)+'" d="'+J[k].d+'"/>'}).join('');casa.appendChild(v);
  function p(k){return $$('path',v).filter(function(x){return x.dataset.k===k})[0]}
  var r={svg:v,acende:function(k,c){$$('path',v).forEach(function(x){x.classList.toggle(c||'on',x.dataset.k===k)})},p:p};
  if(aoTocar){v.classList.add('toca');$$('path',v).forEach(function(x){x.addEventListener('click',function(e){e.stopPropagation();aoTocar(x.dataset.k)})})}
  if(rot){var L=RC.el('div','ctn-bts',Object.keys(J).map(function(k){var c=J[k].c;return '<button type="button" data-k="'+esc(k)+'" style="left:'+(c[0]+c[2]/2)+'%;top:'+c[1]+'%"><span>'+esc(rot[k]||k)+'</span></button>'}).join(''));casa.appendChild(L);
    L.addEventListener('click',function(e){var b=e.target.closest('button');if(b&&aoTocar)aoTocar(b.dataset.k)});['focusin','focusout'].forEach(function(n){L.addEventListener(n,function(e){var b=e.target.closest('button');r.acende(n==='focusin'&&b?b.dataset.k:'', 'q')})});
    v.addEventListener('pointerover',function(e){var k=e.target.dataset.k;$$('button',L).forEach(function(b){b.classList.toggle('q',b.dataset.k===k)})});v.addEventListener('pointerleave',function(){$$('button',L).forEach(function(b){b.classList.remove('q')})});
    var ac=r.acende;r.acende=function(k,c){ac(k,c);if(!c)$$('button',L).forEach(function(b){b.classList.toggle('on',b.dataset.k===k);b.setAttribute('aria-pressed',b.dataset.k===k?'true':'false')})}}
  return r};
/* o slide chegou (ou saiu): para ligar o que so' roda na tela */
RC.noSlide=function(id,fn){var s=$('#dz-s-'+id),a=null;if(!s)return;if(!document.documentElement.classList.contains('dz-on')){naTela(s,fn);return}
  function v(){var o=s.classList.contains('on')&&!$('#dz-cortina.em');if(o!==a){a=o;fn(o)}}new MutationObserver(v).observe(s,{attributes:true,attributeFilter:['class']});v()};

/* sala: contorno nos objetos, junto com os pontos que ja' existiam */
RC.mais.push(['contorno da sala',function(){return RC.contornos.then(function(C){var c=$('#sl-cena');if(!c)return;var r=RC.contorno(c,C.sala,function(k){var b=$('#sl-pts [data-p="'+k+'"]');if(b)b.click()});c.insertBefore(r.svg,$('#sl-pts'));
  $$('#sl-pts button').forEach(function(b){var k=b.dataset.p,j=C.sala[k];if(j){b.style.left=j.c[0]+'%';b.style.top=j.c[1]+'%';b.style.width=j.c[2]+'%';b.style.height=j.c[3]+'%'}['pointerenter','focus'].forEach(function(n){b.addEventListener(n,function(){r.acende(k,'q')})});['pointerleave','blur'].forEach(function(n){b.addEventListener(n,function(){r.acende('','q')})})});
  console.info('[sala] '+Object.keys(C.sala).length+' objetos com contorno')})}]);

/* dossie: contorno no guarda escolhido, e ele troca a postura de vigia pela de combate (so' a coluna dele) */
RC.mais.push(['postura dos guardas',function(){return RC.contornos.then(function(C){var f=$('#ds-foto'),p=$('#ds-pts');if(!f||!p)throw new Error('sem #ds-foto');var q=p.parentNode,im=RC.el('i','ds-comb'),ci=RC.el('div','ds-cn');q.insertBefore(im,p);q.insertBefore(ci,p);
  var r=RC.contorno(ci,C.guardas);function ver(){var i=$$('button',p).findIndex(function(b){return b.getAttribute('aria-pressed')==='true'}),c=(C.guardas['g'+i]||{}).c;if(!c)return;im.style.setProperty('--x0',(c[0]-2)+'%');im.style.setProperty('--x1',(c[0]+c[2]+2)+'%');im.classList.remove('vem');void im.offsetWidth;im.classList.add('vem');r.acende('g'+i)}
  new MutationObserver(ver).observe(p,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});ver();console.info('[dossie] quatro guardas com contorno e postura de combate')})}]);

/* ---- armas: a escolhida vem para a frente da bancada, ficha de um lado e customizacao do outro, sem sair do slide ---- */
RC.mais.push(['arma na frente',function(){var s=$('#dz-s-armas'),g=$('#a-gaveta'),pa=$('#a-palco'),m=$('.a-mais',s),id=$('.a-id',s),rs=$('#a-resumo');if(!s||!g||!m)throw new Error('faltam pecas do arsenal');
  if(!document.documentElement.classList.contains('dz-on'))return;s.classList.add('af');
  var f=RC.el('aside','af-ficha rc-aco','<p class="mono">Ficha técnica</p>');f.setAttribute('aria-label','Ficha técnica da arma');pa.appendChild(f);f.appendChild(id);f.appendChild(rs);m.open=true;var rl=$('#a-gaveta-rola');if(rl&&$('#custom'))rl.insertBefore($('#custom'),rl.firstChild);f.appendChild(m);
  var al=$('#a-alca');if(al&&al.getAttribute('aria-expanded')!=='true')al.click();
  new MutationObserver(function(){var on=s.classList.contains('ar-foco');if(on!==s._af){s._af=on;if(on){var z=$('.ar-fio.on',s)||0,x=z?parseFloat(z.style.left)+parseFloat(z.style.width)/2:50,y=z?parseFloat(z.style.top)+parseFloat(z.style.height)/2:50;s.style.setProperty('--dx',((x-50)*.6).toFixed(1)+'vw');s.style.setProperty('--dy',((y-46)*.55).toFixed(1)+'vh');DZ.segurar(120000)}}}).observe(s,{attributes:true,attributeFilter:['class']});
  console.info('[armas] ficha tecnica e customizacao no proprio slide')}]);

/* ---- personagens: a tregua. Catedral em holograma -> a camera avanca e escreve TREGUA -> os oito clas na nevoa -> o brinde -> os personagens ---- */
RC.tregua=null;
RC.mais.push(['a tregua',function(D){var e=$('#bl-elenco'),hc=$('#clas .hl-cena'),fila=$('#clas .hl-clas');if(!e||!hc||!fila)throw new Error('faltam pecas dos clas');
  var f=$('#ficha-m');if(f&&f.closest('#guardado')){var bp=f.parentNode;console.info('[tregua] ficha em .'+bp.className)}
  var t=RC.el('section','trg','<div class="trg-cam"></div><h3 class="trg-a"><small>Os clãs</small>Oito sob a <em>nave</em></h3><p class="trg-b" aria-hidden="true">'+'TRÉGUA'.split('').map(function(c,i){return '<i style="--i:'+i+'">'+c+'</i>'}).join('')+'</p><div class="trg-c"></div><figure class="trg-d"><img src="img/cenas/brinde.webp" alt="Os oito moradores da catedral erguem as taças no balcão" loading="lazy"><figcaption>Dentro da catedral ninguém luta.</figcaption></figure><button type="button" class="rc-bt sec trg-p">Pular</button>');
  t.hidden=true;t.setAttribute('aria-label','A Trégua de São Vito: os oito clãs');e.appendChild(t);$('.trg-cam',t).appendChild(hc);$('.trg-c',t).appendChild(fila);$$('button',fila).forEach(function(b,i){b.style.setProperty('--i',i)});
  var bt=RC.el('button','trg-rever','<i></i>A Trégua');bt.type='button';$('.pe-abas',e).after(bt);
  var ts=[],visto=0;function fase(k){t.setAttribute('data-f',k)}
  function fim(){ts.forEach(clearTimeout);ts=[];if(t.hidden)return;t.classList.add('sai');setTimeout(function(){t.hidden=true;t.classList.remove('sai')},CALMO?0:900);DZ.segurar(20000);console.info('[tregua] personagens na tela')}
  function toca(){ts.forEach(clearTimeout);visto=1;t.hidden=false;t.classList.remove('sai','hl-liga');setTimeout(function(){t.classList.add('hl-liga')},60);$('.trg-d img',t).loading='eager';fase('');void t.offsetWidth;if(CALMO){fase('c');return}DZ.segurar(40000);
    [['a',60],['b',2700],['c',5200],['d',10600]].forEach(function(x){ts.push(setTimeout(function(){fase(x[0])},x[1]))});ts.push(setTimeout(fim,15200));console.info('[tregua] animacao iniciada')}
  RC.tregua=toca;bt.addEventListener('click',toca);$('.trg-p',t).addEventListener('click',fim);
  fila.addEventListener('click',function(){ts.forEach(clearTimeout);ts=[];fase('c');DZ.segurar(120000)});
  if(document.documentElement.classList.contains('dz-on'))RC.noSlide('elenco',function(v){if(v&&!visto)setTimeout(function(){if($('#dz-s-elenco').classList.contains('on'))toca()},500);else if(!v&&!t.hidden){ts.forEach(clearTimeout);t.hidden=true}})}]);

/* ---------- 19/12 (noite) · slides novos e refeitos: radio, passe, patente, ranking, sonar, alquimia, gestos, arte de rua, tatuagem, log e carta ---------- */

/* ---- radio: a chamada das bandas toma o lugar do formulario curto; os objetos da rua ganham contorno ao apontar ---- */
RC.mais.push(['radio sem repeticao',function(){var s=$('#dz-s-radio'),rb=$('.rd-banda',s),ch=$('.rd-chama',s);if(!rb||!ch)throw new Error('faltam pecas do radio');
  var g=RC.el('div','rd-guarda');while(rb.firstChild)g.appendChild(rb.firstChild);g.hidden=true;rb.appendChild(ch);rb.appendChild(g);rb.classList.add('so-chama');
  var M={outdoor:[190,150,'estacoes'],pedestre:[70,190,'estacoes'],cartazes:[200,120,'banda'],picha:[170,120,'arte'],grafite:[170,120,'arte'],comercio:[150,170,'estacoes'],som:[150,170,'estacoes'],carro:[430,230,'tocar']},n=0;
  function liga(){$$('.cm',s).forEach(function(m){if(m._v3)return;m._v3=1;n++;var t=(m.dataset.id||'')+' '+m.textContent.toLowerCase(),k=Object.keys(M).filter(function(x){return t.indexOf(x)>=0})[0]||'outdoor';if(/carro/.test(t))k='carro';
      var v=M[k],b=RC.el('button','cm-sel','<i></i>');b.type='button';b.style.setProperty('--w',v[0]+'px');b.style.setProperty('--h',v[1]+'px');b.setAttribute('aria-label',($('.cm-r b',m)||m).textContent.replace(/[\[\]]/g,'').trim());m.insertBefore(b,m.firstChild);
      b.addEventListener('click',function(){if(v[2]==='banda')RC.bandaAbrir(b);else if(v[2]==='arte')DZ.ir($('#dz-s-arte'));else{var p=$('#rd-play');if(p)p.click()}})});
    var cm=$('.cr-marcas',s);if(cm)cm.removeAttribute('aria-hidden')}
  liga();new MutationObserver(liga).observe(s,{childList:true,subtree:true});console.info('[radio] chamada das bandas no painel; contorno nos objetos da rua')}]);

/* ---- passe: as pecas a vista e as duas trilhas com a compra no mesmo slide ---- */
RC.PECAS={'CASACO LONGO':'casaco','MÁSCARA':'mascara','URBANO':'urbano','LONA CRUA':'lona','MALA DO CORREIO':'correio','BORNAL DO CAÇADOR':'bornal','RELICÁRIO':'relicario','URNA DE VIAGEM':'urna','SUDÁRIO':'sudario','SIGILO':'b_olho','TARJA PRETA':'b_tarja','VAZAMENTO':'b_tarja','ARQUIVO QUEIMADO':'b_queimado','O PACTO':'b_pacto','RESSONÂNCIA':'b_coracao','O ÚLTIMO DE PÉ':'b_coroa','BRINCO':'brinco','OLHO QUE VIGIA':'selo_olho','CARIMBO VERMELHO':'carimbo'};
RC.pecaImg=function(t,n){if(t==='tatuagem')return 'img/tattoo/'+(n==='A CAÇADA'?'tat_cacada':'tat_pacto')+'.webp';if(t==='gesto')return 'media/beco/'+(n==='SAUDAÇÃO'?'gesto_saudacao':'gesto_galinha')+'.jpg';return RC.PECAS[n]?'img/passe/'+RC.PECAS[n]+'.webp':''};
RC.mais.push(['passe com pecas',function(){var t=$('#ps-trilha'),s=$('#dz-s-passe');if(!t||!s)throw new Error('sem #ps-trilha');s.classList.add('ps3');
  var v=RC.el('aside','pv','<p class="pv-d"></p><div class="pv-f"><img alt=""></div><h3></h3><p class="pv-t"></p><div class="pv-n"><button type="button" data-d="-1" aria-label="Peça anterior">&#8249;</button><button type="button" data-d="1" aria-label="Próxima peça">&#8250;</button></div>');v.setAttribute('aria-live','polite');
  var c=RC.el('div','pc','<article class="pr"><div><b>Trilha prateada</b><small>Entra sozinha para todo mundo que joga.</small></div><strong>Grátis</strong></article><article class="ou"><div><b>Trilha dourada</b><small>As duas trilhas. Paga-se no degrau 53.</small></div><strong>790 tokens</strong><button type="button" class="rc-bt" data-tk-abrir>Comprar a dourada</button></article>');
  t.parentNode.insertBefore(v,t);t.parentNode.insertBefore(c,t.nextSibling);var L=[],at=0;
  function mostra(i){if(!L.length)return;at=(i+L.length)%L.length;var p=L[at];$('img',v).src=p.im;$('img',v).alt=p.n;$('h3',v).textContent=p.n;$('.pv-d',v).textContent='Degrau '+p.g+' · trilha '+(p.o?'dourada':'prateada');$('.pv-t',v).textContent=p.t+' · '+p.r;v.className='pv r-'+p.r;void v.offsetWidth;v.classList.add('vem');v.classList.toggle('papel',p.t==='tatuagem');
    $$('.tp-it.sel',t).forEach(function(x){x.classList.remove('sel')});p.el.classList.add('sel')}
  $('.pv-n',v).addEventListener('click',function(e){var b=e.target.closest('button');if(b){mostra(at+ +b.dataset.d);RC.trilhaIr(L[at].g)}});
  var iv=setInterval(function(){var f=$('.tp-fila',t);if(!f)return;clearInterval(iv);
    $$('li',f).forEach(function(li){[['.tp-p',0],['.tp-o',1]].forEach(function(q){$$(q[0]+' .tp-it',li).forEach(function(el){var n=$('b',el).textContent,tp=$('small',el).textContent,im=RC.pecaImg(tp,n);if(!im)return;var svg=$('svg',el),g=new Image();g.src=im;g.alt='';g.loading='lazy';el.classList.add('tem-im');svg.replaceWith(g);
      L.push({el:el,n:n,t:tp,im:im,g:+li.dataset.n,o:q[1],r:(/r-(\w+)/.exec(el.className)||[])[1]||''});el.addEventListener('click',function(){mostra(L.findIndex(function(p){return p.el===el}))})})})});
    mostra(Math.max(0,L.findIndex(function(p){return p.n==='CASACO LONGO'})));console.info('[passe] '+L.length+' pecas com imagem na trilha')},200);setTimeout(function(){clearInterval(iv)},15000)}]);

/* ---- patente: o capitulo proprio ---- */
RC.mais.push(['patente',function(){var c=$('#pat-cx'),e=$('.rk-escada');if(!c||!e)throw new Error('sem #pat-cx');
  c.innerHTML='<header class="cab-i"><p>Como se sobe no jogo</p><h2>Patente: do Neófito ao <em>Ancião</em></h2><span>A patente mostra quanto você já caçou. O ranking mostra o quanto caça bem. São duas contas separadas.</span></header>';c.appendChild(e);$('#rk-escada-h').hidden=true;
  c.appendChild(RC.el('div','pat-r','<article><b>Toda partida conta</b><p>Jogar, sobreviver e derrubar rendem experiência. Ela sobe o seu nível, e o nível abre a próxima patente.</p></article><article><b>A patente para no 100</b><p>ANCIÃO é a última. O nível continua subindo depois dela.</p></article><article><b>Não se compra</b><p>Nenhuma patente está à venda. O passe e a loja só mudam a aparência.</p></article>'));
  var b=RC.el('button','rc-bt','Ver o ranking mundial');b.type='button';b.addEventListener('click',function(){DZ.ir($('#dz-s-patente'))});c.appendChild(b);console.info('[patente] escada com '+$$('#rk-escada li').length+' patentes no capitulo proprio')}]);
RC.mais.push(['terceira porta',function(){var f=$('#tri-fone');if(!f)return;var h=$('h3',f);if(h)h.textContent='Patentes';var i=$('img',f);if(i){i.src='img/cenas/trono.webp';i.alt=''}}]);

/* ---- ranking: top 5, busca, mapa do mundo e a ficha do jogador ---- */
RC.mais.push(['ranking mundial',function(){var s=$('#patente'),bl=$('.rk-bloco',s);if(!bl)throw new Error('sem .rk-bloco');
  return Promise.all([json('dados/ranking.json'),fetch('img/mapa_mundi.svg').then(function(r){return r.text()})]).then(function(z){var J=z[0].jogadores,P={},G={cz:[15.5,49.8],br:[-51,-13],jp:[138,37],it:[12.5,42.5],de:[10,51],pl:[19,52],ar:[-64,-35],us:[-98,39],se:[15,62],gb:[-1.5,53],ua:[31,49],nl:[5,52.2],pt:[-8,39.6],fr:[2.4,46.6]};
    z[0].paises.forEach(function(p){P[p.iso2]=p});var N={br:4120,us:3610,de:2380,cz:2140,jp:1980,pl:1450,fr:1320,gb:1260,it:1110,ua:870,ar:820,pt:640,nl:590,se:520},tot=Object.keys(N).reduce(function(a,k){return a+N[k]},0),mx=4120;
    var m=RC.el('section','mm','<header><b>'+tot.toLocaleString('pt-BR')+'</b><span>caçadores no mapa agora</span><i class="selo-prop">número simulado até o lançamento</i></header><div class="mm-m">'+z[1]+Object.keys(N).map(function(k){var g=G[k],x=(g[0]+170)/360*100,y=(78-g[1])/134*100;return '<button type="button" data-p="'+k+'" style="left:'+x.toFixed(2)+'%;top:'+y.toFixed(2)+'%;--r:'+(9+26*Math.sqrt(N[k]/mx)).toFixed(1)+'px;--a:-'+((x*7)%3).toFixed(1)+'s" aria-label="'+esc((P[k]||{}).nome||k)+': '+N[k].toLocaleString('pt-BR')+' jogadores, simulado"><i></i></button>'}).join('')+'</div><ol class="mm-l"></ol><p class="mm-d" aria-live="polite"></p>');
    bl.insertBefore(m,bl.firstChild);bl.classList.add('v3');
    var ord=Object.keys(N).sort(function(a,b){return N[b]-N[a]});$('.mm-l',m).innerHTML=ord.slice(0,6).map(function(k){return '<li><button type="button" data-p="'+k+'"><img src="img/bandeiras/'+k+'.svg" alt="">'+esc((P[k]||{}).nome||k)+' <b>'+N[k].toLocaleString('pt-BR')+'</b></button></li>'}).join('');
    function pais(k){$$('[data-p]',m).forEach(function(b){b.classList.toggle('on',b.dataset.p===k)});var jj=J.filter(function(j){return j.pais===k}).sort(function(a,b){return a.posicao-b.posicao});
      $('.mm-d',m).innerHTML='<img src="img/bandeiras/'+k+'.svg" alt=""> <b>'+esc((P[k]||{}).nome||k)+'</b> '+N[k].toLocaleString('pt-BR')+' jogadores'+(jj[0]?' · melhor: <button type="button" data-j="'+jj[0].posicao+'">'+esc(jj[0].apelido)+', '+jj[0].posicao+'º</button>':'')}
    m.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.j)ficha(+b.dataset.j);else pais(b.dataset.p)});m.addEventListener('pointerover',function(e){var b=e.target.closest('.mm-m button');if(b)pais(b.dataset.p)});pais('cz');
    /* a ficha do jogador, como nos rastreadores de estatistica: tudo sai do mesmo registro simulado */
    var f=RC.el('section','jgf','');f.hidden=true;f.setAttribute('role','dialog');f.setAttribute('aria-label','Ficha do jogador');$('#dz-s-patente').appendChild(f);var volta=null;
    function ficha(pos){var j=J.filter(function(x){return x.posicao===pos})[0];if(!j)return;volta=document.activeElement;var der=j.partidas-j.vitorias,top10=Math.min(j.partidas,Math.round(j.partidas*(j.taxa_vitorias_pct/100*1.5+.18))),ab=Math.round(j.partidas*j.taxa_abates),sem=j.posicao*7+j.partidas,H=[],v=j.pontos;
      for(var i=0;i<12;i++){H.unshift(v);sem=(sem*1103515245+12345)%2147483648;v-=Math.round((sem/2147483648-.36)*58)}var lo=Math.min.apply(0,H)-10,hi=Math.max.apply(0,H)+10,pt=H.map(function(y,i){return (i/11*600).toFixed(0)+','+(150-(y-lo)/(hi-lo)*140).toFixed(1)});
      var viz=J.filter(function(x){return Math.abs(x.posicao-j.posicao)<=2}).sort(function(a,b){return a.posicao-b.posicao});
      var N=J.length,CG={soberanos:'senescal',estetas:'anfitria',arcanos:'calice',ocultos:'krysa',rebeldes:'faisca',ferais:'vlk',serpentes:'confessora',andarilhos:'andarilho'}[j.cla.toLowerCase()]||'senescal',br=function(x,c){return x.toLocaleString('pt-BR',c?{minimumFractionDigits:c,maximumFractionDigits:c}:{})};
      function lug(fn){var v=fn(j);return 1+J.filter(function(x){return fn(x)>v}).length}
      function cx(n,v,fn){var l=lug(fn);return '<div><dt>'+n+'</dt><dd>'+v+'</dd><i style="--v:'+((N-l+1)/N*100).toFixed(0)+'%"></i><small>'+l+'º entre '+N+'</small></div>'}
      var FX=z[0].regras_reais.faixas,fi=FX.findIndex(function(x){return x.nome===j.faixa}),fa=FX[fi]||FX[0],nx=FX[fi+1],pr=nx?(j.pontos-fa.de)/(nx.de-fa.de)*100:100;
      /* historico: cada partida e' a diferenca entre dois pontos do grafico */
      var hs=H.slice(1).map(function(y,i){var d=y-H[i],q=((j.posicao*31+i*17+d*7)%100+100)%100,c=d>=30?1:d>=14?2+q%4:d>=0?6+q%9:16+q%34;return {d:d,c:c,k:Math.max(0,Math.round(j.taxa_abates*(d>0?1.25:.55)+(q%3)-1)),m:c<6?18+q%6:5+q%12}}).reverse().slice(0,8);
      var AR=[['fuzil','Fuzil 5.56'],['dmr','DMR 7.62'],['escopeta','Escopeta 12ga'],['smg','SMG 9mm'],['besta','Besta']],st=j.posicao%5,us=[46,31,23].map(function(p,i){return [AR[(st+i*2)%5],p]});
      f.innerHTML='<header style="--ar:url(img/gemini/close_'+CG+'.jpg)"><i class="jgf-bn"></i><img class="jgf-av" src="img/cla_'+CG+'_rosto.jpg" alt=""><div><h3>'+esc(j.apelido)+'</h3><p><img src="'+esc(j.bandeira)+'" alt=""> '+esc((P[j.pais]||{}).nome||j.pais)+'<i class="jgf-s" style="-webkit-mask-image:url(img/clas/simbolo_'+j.cla.toLowerCase()+'.svg);mask-image:url(img/clas/simbolo_'+j.cla.toLowerCase()+'.svg)"></i>'+esc(j.cla)+'</p></div><strong>'+j.posicao+'º<small>no mundo '+(j.variacao>0?'<u class="s">▲ '+j.variacao+'</u>':j.variacao<0?'<u class="d">▼ '+(-j.variacao)+'</u>':'')+'</small></strong><button type="button" class="jgf-x" aria-label="Fechar a ficha">&#215;</button></header>'+
        '<div class="jgf-g"><aside><section class="jgf-r"><h4>Faixa atual</h4><div class="fx"><img src="img/selos/'+(j.faixa==='MESTRE'?'coroa_do_anciao':'caveira')+'.svg" alt=""><p><b>'+j.faixa.charAt(0)+j.faixa.slice(1).toLowerCase()+' '+(j.divisao||'')+'</b>'+br(j.pontos)+' pontos</p></div><i class="bar" style="--v:'+pr.toFixed(0)+'%"></i><small>'+(nx?'Faltam '+br(nx.de-j.pontos)+' para '+nx.nome.toLowerCase():'Última faixa do ranking')+'</small></section>'+
        '<section><h4>Armas mais usadas</h4><ul class="jgf-a">'+us.map(function(u){return '<li><img src="img/armas/'+u[0][0]+'_mini.png" alt="" onerror="this.remove()"><p><b>'+u[0][1]+'</b>'+u[1]+'% dos abates<i class="bar" style="--v:'+u[1]+'%"></i></p></li>'}).join('')+'</ul></section>'+
        '<section><h4>Perto dele na tabela</h4><ol>'+viz.map(function(x){return '<li'+(x===j?' class="eu"':'')+'><button type="button" data-j="'+x.posicao+'"><b>'+x.posicao+'</b>'+esc(x.apelido)+'<em>'+br(x.pontos)+'</em></button></li>'}).join('')+'</ol></section></aside>'+
        '<main><section><h4>Visão geral da temporada</h4><dl class="g">'+cx('Vitórias',br(j.taxa_vitorias_pct,1)+'%',function(x){return x.taxa_vitorias_pct})+cx('Abates por partida',br(j.taxa_abates,2),function(x){return x.taxa_abates})+cx('Partidas ganhas',br(j.vitorias),function(x){return x.vitorias})+cx('Abates',br(ab),function(x){return Math.round(x.partidas*x.taxa_abates)})+'</dl>'+
        '<dl class="m">'+[['Partidas',br(j.partidas)],['Entre os 10',br(top10)],['Mortes',br(der)],['Patente',esc(j.patente_titulo)]].map(function(d){return '<div><dt>'+d[0]+'</dt><dd>'+d[1]+'</dd></div>'}).join('')+'</dl></section>'+
        '<section><h4>Pontos nas últimas 12 partidas</h4><svg viewBox="-6 0 612 156" preserveAspectRatio="none" role="img" aria-label="De '+H[0]+' a '+H[11]+' pontos"><path class="a" d="M0,156 L'+pt.join(' L')+' L600,156Z"/><path class="l" d="M'+pt.join(' L')+'" vector-effect="non-scaling-stroke"/></svg><p class="jgf-e"><span>'+br(H[0])+'</span><span>'+br(H[11])+'</span></p></section>'+
        '<section><h4>Últimas partidas</h4><ul class="jgf-h">'+hs.map(function(x){return '<li class="'+(x.c===1?'v':x.c<=10?'t':'')+'"><b>'+x.c+'º</b><span>'+(x.c===1?'Vitória':x.c<=10?'Entre os 10':'Eliminado')+'</span><span>'+x.k+(x.k===1?' abate':' abates')+'</span><span>'+x.m+' min</span><em class="'+(x.d>=0?'s':'d')+'">'+(x.d>=0?'+':'')+x.d+'</em></li>'}).join('')+'</ul></section></main></div><p class="jgf-n">Jogador e números simulados até o lançamento.</p>';f.scrollTop=0;
      f.hidden=false;DZ.segurar(120000);$('.jgf-x',f).focus({preventScroll:true});console.info('[ranking] ficha de '+j.apelido)}
    function fecha(){f.hidden=true;DZ.segurar(9000);if(volta&&volta.isConnected)volta.focus({preventScroll:true})}
    f.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.j)ficha(+b.dataset.j);else fecha()});f.addEventListener('keydown',function(e){if(e.key==='Escape'){e.stopPropagation();fecha()}});
    $$('#rk-top5 li').forEach(function(li,i){li.tabIndex=0;li.setAttribute('role','button');li.addEventListener('click',function(){ficha(i+1)});li.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();ficha(i+1)}})});
    $('#rk-achados').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;e.stopPropagation();e.preventDefault();ficha(+$('b',b).textContent)},true);
    console.info('[ranking] mapa com '+ord.length+' paises e ficha para '+J.length+' jogadores (simulados)')})}]);

/* ---- sentidos: olho branco -> o sonar em particulas -> a praca no escuro, so' a presa acesa -> o sangue raro -> coracao, veias, runas -> tabela de vantagens ---- */
RC.sonar2={q:0,v:false};
RC.mais.push(['sonar',function(D){var s=$('#sentidos'),p=s&&$('.res-palco',s),ro=$('.sent-rosto',s);if(!p||!ro)throw new Error('sem o palco dos sentidos');
  /* a tabela de vantagens (dados/projeto.json, constelacao) ocupa a cena final */
  var K=D.constelacao||{},pa=$('#p-alq');pa.className='alq van';pa.removeAttribute('role');pa.setAttribute('aria-label','O que cada ponto de Ressonância dá');
  pa.innerHTML='<header class="cab-i"><h2>O que o sangue <em>dá</em></h2><span>Cada ponto gasto na Ressonância vira uma vantagem na partida.</span></header><div class="van-g">'+(K.ramos||[]).map(function(r){var L=(K.nos||[]).filter(function(n){return n.ramo===r.id}).sort(function(a,b){return a.nivel-b.nivel});
    return '<section style="--c:'+esc(r.cor)+'"><h3><i style="-webkit-mask-image:url('+esc(r.runa)+');mask-image:url('+esc(r.runa)+')"></i>'+esc(r.nome.charAt(0)+r.nome.slice(1).toLowerCase())+'<small>'+esc(r.promessa)+'</small></h3><table><thead><tr><th>Nível</th><th>Vantagem</th><th>Pontos</th></tr></thead><tbody>'+L.map(function(n){return '<tr><td>'+n.nivel+'</td><td><b>'+esc(n.nome)+'</b>'+esc(n.efeito)+'</td><td>'+n.custo_pontos+'</td></tr>'}).join('')+'</tbody></table></section>'}).join('')+'</div>';
  if(!PRESO)return;
  var c=RC.el('div','sn2','<div class="sn2-p"></div><div class="sn2-a"></div><canvas></canvas><p class="sn2-t"><b></b><span></span></p>');c.setAttribute('aria-hidden','true');p.appendChild(c);s.classList.add('sn-v3');
  var cv=$('canvas',c),x=cv.getContext('2d'),W=1,H=1,N=1500,A=new Float32Array(N*5),on=false,ra=0,t0=0,tx=$('.sn2-t',c),fase='';
  for(var i=0;i<N;i++){var a=Math.random()*6.2832;A[i*5]=a;A[i*5+1]=Math.random();A[i*5+2]=.5+Math.random()*.9;A[i*5+3]=Math.random()*6.28;A[i*5+4]=Math.random()}
  function med(){W=c.clientWidth;H=c.clientHeight;cv.width=W;cv.height=H}
  function quadro(ms){ra=0;if(!on)return;var q=RC.sonar2.q,t=ms/1000;if(W!==c.clientWidth||H!==c.clientHeight)med();x.clearRect(0,0,W,H);
    var R=ro.getBoundingClientRect(),C=c.getBoundingClientRect(),ox=q<.42?R.left+R.width/2-C.left:W/2,oy=q<.42?R.top+R.height*.38-C.top:H*.52,Rm=Math.hypot(W,H)*.62;x.globalCompositeOperation='lighter';
    /* fumaca de sonar: tres ondas de particulas que se enrolam, como areia soprada; quanto mais longe, mais fina */
    var br=q<.08?q/.08:q<.78?1:Math.max(0,1-(q-.78)/.14);
    for(var i=0;i<N;i++){var k=i*5,f=((t*.34+A[k+1]*.16+(i%3)/3)%1),e=1-Math.pow(1-f,2.1),r=e*Rm*A[k+2],an=A[k]+Math.sin(t*1.3+A[k+3]+r*.011)*.2+e*.5,cx=Math.cos(an),sy=Math.sin(an),r0=r-10-46*(1-f),al=(1-f)*br*(q<.42?.55:.3);if(al<.02||r0<0)continue;
      x.strokeStyle=A[k+4]>.86?'rgba(255,70,80,'+al.toFixed(2)+')':'rgba('+(q<.42?'226,236,244':'170,196,214')+','+al.toFixed(2)+')';x.lineWidth=.6+1.6*(1-f);x.beginPath();x.moveTo(ox+cx*r0,oy+sy*r0*.72);x.quadraticCurveTo(ox+Math.cos(an+.05)*(r0+r)/2,oy+Math.sin(an+.05)*(r0+r)/2*.72,ox+cx*r,oy+sy*r*.72);x.stroke()}
    if(q>.62&&q<.97){var b=Math.min(1,(q-.62)/.12),pu=.6+.4*Math.sin(t*5.6),g=x.createRadialGradient(W/2,H*.54,4,W/2,H*.54,H*.3);g.addColorStop(0,'rgba(255,30,52,'+(.34*b*pu).toFixed(2)+')');g.addColorStop(1,'transparent');x.fillStyle=g;x.fillRect(0,0,W,H)}
    ra=requestAnimationFrame(quadro)}
  function texto(a,b){if(fase===a)return;fase=a;tx.classList.remove('on');if(!a)return;setTimeout(function(){$('b',tx).textContent=a;$('span',tx).textContent=b;tx.classList.add('on')},160)}
  RC.sonar2.f=function(pp,E1){var q=(pp-.044)/(E1-.044),v=q>0&&q<1.06;RC.sonar2.q=q=clamp(q,0,1.06);c.style.opacity=v?clamp(Math.min(q/.06,(1.06-q)/.1),0,1).toFixed(2):0;
    c.style.setProperty('--pr',clamp((q-.36)/.12,0,1).toFixed(3));c.style.setProperty('--al',clamp((q-.56)/.12,0,1).toFixed(3));c.style.setProperty('--zo',(1.18+clamp(q-.36,0,.7)*.5).toFixed(3));
    s.classList.toggle('sn-cena',q>.3&&q<1.02);
    texto(q>.66&&q<1?'Sangue raro':q>.4&&q<=.66?'O sonar varre a praça':'',q>.66?'Uma só no meio da multidão. É ela.':'Dezenas de corações. Quase todos comuns.');
    if(v!==on){on=v;if(on){med();if(!ra)ra=requestAnimationFrame(quadro)}}};
  console.info('[sonar] cena em particulas ligada; tabela com '+$$('.van tbody tr',s).length+' vantagens')}]);

/* ---------- 19/12 (noite) · alquimia, gestos, sprays, tatuagem, log por categoria e a carta em tres dobras ---------- */
/* cena de slide inteiro: foto 16:9, luz, e uma ficha ao lado */
RC.cena=function(casa,foto,extra){var c=RC.el('div','sl-cena','<img class="sl-foto" src="'+foto+'" alt="" loading="lazy">'+(extra||''));casa.appendChild(c);casa.appendChild(RC.el('div','sl-po'));return c};
function corR(r){return 'r-'+String(r||'comum').toLowerCase().normalize('NFD').replace(/[^a-z]/g,'')}

RC.mais.push(['slide da alquimia',function(D){var s=$('#bl-alquimia');if(!s)return;
  var R={};((D.alquimia||{}).receitas||[]).forEach(function(r){R[r.id]=r});var fr=R.frasco_rua_dourada||{};
  var I={seringa:{n:'Seringa',u:'Uso rápido · tecla G',e:'Cura na hora, pouca. Não tira ninguém do chão.',o:'baús, vans e loja da partida'},
    bolsa:{n:'Bolsa médica',u:'Uso demorado · tecla G',e:'Cura forte, mas pede tempo parado: saia da linha de tiro antes. Levanta quem está no chão.',o:'baús, vans e loja da partida'},
    colete:{n:'Colete',u:'Uso rápido · tecla G',e:'Segura parte do dano antes que ele chegue ao corpo.',o:'baús e vans'},
    fumaca:{n:'Granada de fumaça',u:'Arremesso',e:'Fecha a visão da rua para atravessar, levantar um aliado ou sumir.',o:'baús e vans'},
    frasco:{n:'Frasco da Rua Dourada',u:'Item da história',e:fr.efeito||'Sangue destilado que acalma a Besta por uma noite. Uma.',o:(fr.onde||'numa das casinhas da Zlatá ulička').replace(/\.$/,'')},
    municao:{n:'Munição',u:'Recarga · tecla R',e:'Cada arma pede a sua.',o:'baús e vans'},
    chaves:{n:'Chave da van',u:'Interagir · tecla F',e:'Abre a van trancada.',o:'pelas ruas da partida'}};
  var c=RC.cena(s,'img/cenas/alquimia.webp','<i class="al-fogo"></i><i class="al-fogo b"></i>'),f=RC.el('aside','cn-ficha','');s.appendChild(f);
  var m=(D.alquimia||{}).mestre||{};
  return RC.contornos.then(function(C){var rot={};Object.keys(I).forEach(function(k){rot[k]=I[k].n});
    var r=RC.contorno(c,C.alquimia,function(k){DZ.segurar(30000);abre(k)},rot);
    function abre(k){var i=I[k];if(!i)return;r.acende(k);f.classList.remove('vem');void f.offsetWidth;f.classList.add('vem');
      f.innerHTML='<p>'+esc(i.u)+'</p><h3>'+esc(i.n)+'</h3><p class="g">'+esc(i.e)+'</p><p>Onde achar: '+esc(i.o)+'.</p>'+(m.nome&&k==='frasco'?'<figure><img src="'+m.imagem+'" alt=""><figcaption><b>'+esc(m.nome)+'</b>, '+esc(m.papel)+': “'+esc(m.fala)+'”</figcaption></figure>':'');
      console.info('[alquimia] '+i.n)}
    abre('seringa');console.info('[alquimia] slide proprio com '+Object.keys(I).length+' itens do jogo')})}]);

/* gestos: um palco grande e a fileira embaixo */
RC.mais.push(['slide dos gestos',function(){var s=$('#bl-gestos');if(!s)return;return json('dados/moda.json').then(function(m){var b=m.beco,L=b.gestos.concat(b.dancas),n=0,ligado=0;
  s.appendChild(RC.el('div','gs-luz'));
  var p=RC.el('div','gs-palco','<video muted loop playsinline preload="none" aria-hidden="true"></video><i class="gs-chao"></i>'),f=RC.el('aside','cn-ficha','');
  var g=RC.el('div','gs-fila','<button type="button" data-g="" class="on">Todos</button>');
  var l=RC.el('div','gs-roda',L.map(function(x,i){return '<button type="button" class="'+corR(x.raridade)+'" data-i="'+i+'" aria-pressed="false"><img src="'+x.poster+'" alt="" loading="lazy"><span>'+esc(x.nome)+'</span></button>'}).join(''));
  var cs=[];L.forEach(function(x){if(cs.indexOf(x.categoria_jogo)<0)cs.push(x.categoria_jogo)});cs.forEach(function(c){var q=RC.el('button','',esc(c));q.type='button';q.dataset.g=c;g.appendChild(q)});
  s.appendChild(p);s.appendChild(f);s.appendChild(g);s.appendChild(l);var v=$('video',p);
  function vai(i,toque){n=(i+L.length)%L.length;var x=L[n];$$('button',l).forEach(function(b,k){b.classList.toggle('on',k===n);b.setAttribute('aria-pressed',k===n?'true':'false')});
    v.poster=x.poster;if(ligado){v.src=x.video;if(!CALMO){var q=v.play();if(q&&q.catch)q.catch(function(){})}}
    f.innerHTML='<p>'+esc(x.categoria_jogo)+' · '+esc(x.raridade)+'</p><h3>'+esc(x.nome)+'</h3><p class="g">Segure T na partida e escolha na roda.</p><p>'+(x.preco?x.preco.toLocaleString('pt-BR')+' moedas':'Já vem com o jogo')+'</p>'+(x.preco?'<a class="rc-bt" href="loja.html#gestos">Ver na loja</a>':'');f.className='cn-ficha '+corR(x.raridade);if(toque)DZ.segurar(30000)}
  l.addEventListener('click',function(e){var b=e.target.closest('button');if(b)vai(+b.dataset.i,1)});
  g.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;$$('button',g).forEach(function(x){x.classList.toggle('on',x===b)});var a=-1;$$('button',l).forEach(function(x,i){var o=!b.dataset.g||L[i].categoria_jogo===b.dataset.g;x.hidden=!o;if(o&&a<0)a=i});if(a>=0)vai(a,1)});
  vai(0);RC.noSlide('gestos',function(o){ligado=o;if(o)vai(n);else v.pause()});console.info('[gestos] slide proprio: '+L.length+' animacoes')})}]);

/* sprays: escolhe a lata, pinta o muro; e o convite aos artistas */
RC.mais.push(['slide dos sprays',function(){var s=$('#bl-arte');if(!s)return;return json('dados/moda.json').then(function(m){var L=m.beco.sprays,n=0,k=0;
  var c=RC.cena(s,'img/cenas/muro.webp','<i class="ma-luz"></i><i class="ma-luz d"></i><div class="ma-tela"></div>'),t=$('.ma-tela',c);
  var f=RC.el('div','ma-latas',L.map(function(x,i){return '<button type="button" data-i="'+i+'" aria-pressed="'+(i?'false':'true')+'"'+(i?'':' class="on"')+' aria-label="Spray '+esc(x.nome)+'"><img src="'+x.imagem+'" alt="" loading="lazy"></button>'}).join('')+'<button type="button" class="ma-limpa">Limpar o muro</button>');
  var a=RC.el('aside','ma-artista','<h3>Sua arte nas ruas de Praga</h3><p>Grafite, estêncil, lambe e desenho de tatuagem. As escolhidas entram no jogo com o seu nome.</p><button type="button" class="rc-bt">Enviar a minha arte</button>');
  s.appendChild(f);s.appendChild(a);
  function pinta(x,y,i,w,g){var b=RC.el('span','ma-p','<img src="'+L[i].imagem+'" alt="'+esc(L[i].nome)+'">');b.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;rotate:'+g+'deg';t.appendChild(b);while(t.children.length>14)t.removeChild(t.firstChild)}
  [[24,32,0,19,-6],[47,50,1,17,3],[71,30,3,20,5],[46,24,4,13,-3],[80,50,5,11,4]].forEach(function(p){pinta.apply(null,p)});
  t.addEventListener('click',function(e){var r=t.getBoundingClientRect();DZ.segurar(30000);pinta((e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100,n,15,Math.random()*16-8);k++;if(k===1)console.info('[sprays] muro pintado com '+L[n].nome)});
  f.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;DZ.segurar(30000);if(b.classList.contains('ma-limpa')){t.innerHTML='';return}n=+b.dataset.i;$$('[data-i]',f).forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b?'true':'false')})});
  $('.rc-bt',a).addEventListener('click',function(){var b=$('#bd-artista-abrir');if(b)b.click()});
  console.info('[sprays] '+L.length+' no muro, clique para pintar')})}]);

/* estudio de tatuagem: as nove folhas coladas na parede */
RC.mais.push(['slide das tatuagens',function(){var s=$('#bl-tatuagem');if(!s)return;
  var T=[['pacto','O PACTO','Épico',0,'Busto'],['cacada','A CAÇADA','Lendário',0,'Costas'],['asas','ASAS NEGRAS','Raro',1400,'Costas'],['revoada','REVOADA','Incomum',800,''],['brasa','BRASA NEGRA','Raro',1200,''],['garras','GARRAS','Raro',1300,''],['escritura','ESCRITURA','Incomum',700,''],['codigo','CÓDIGO','Incomum',900,''],['serie','NÚMERO DE SÉRIE','Incomum',600,'']];
  var X=[[130,290],[320,483],[517,678],[717,878],[908,1073],[1106,1268]],P=X.map(function(x){return [x[0],x[1],165,383]}).concat([[128,290,412,630],[715,882,412,630],[914,1075,412,630]]);
  var c=RC.cena(s,'img/cenas/estudio_tattoo.webp','<i class="tt-neon"></i>'),f=RC.el('aside','cn-ficha','');s.appendChild(f);
  T.forEach(function(x,i){var p=P[i],b=RC.el('button','tt '+corR(x[2]),'<img src="img/tattoo/tat_'+x[0]+'.webp" alt="" loading="lazy"><span>'+esc(x[1])+'</span>');b.type='button';b.setAttribute('aria-label','Tatuagem '+x[1]);
    b.style.cssText='left:'+(440+p[0]/3)/13.44+'%;top:'+(200+p[2]/3)/7.56+'%;width:'+(p[1]-p[0])/3/13.44+'%;height:'+(p[3]-p[2])/3/7.56+'%';c.appendChild(b);b.addEventListener('click',function(){abre(i,1)})});
  function abre(i,toque){var x=T[i];$$('.tt',s).forEach(function(b,k){b.classList.toggle('on',k===i)});if(toque)DZ.segurar(30000);f.className='cn-ficha tt-f '+corR(x[2]);void f.offsetWidth;f.classList.add('vem');
    f.innerHTML='<div class="tt-g"><img src="img/tattoo/tat_'+x[0]+'.webp" alt="Desenho da tatuagem '+esc(x[1])+'"></div><p>Tatuagem · '+x[2]+'</p><h3>'+esc(x[1])+'</h3><p class="g">'+(x[4]?x[4]+'. ':'')+'Você escolhe a parte do corpo e usa várias ao mesmo tempo.</p><p>'+(x[3]?x[3].toLocaleString('pt-BR')+' moedas':'Vem no passe de batalha')+'</p>'+(x[3]?'<a class="rc-bt" href="loja.html#tatuagens">Ver na loja</a>':'')}
  abre(0);console.info('[tatuagem] estudio com '+T.length+' desenhos na parede')}]);

/* log: rola dentro da holografia, com as categorias do historico */
RC.mais.push(['log por categoria',function(D){var log=$('.lgc .tg-log'),tela=$('#tg-tela');if(!log||!tela)return;
  return json('dados/bastidores.json').then(function(b){return b.linhas||[]},function(){return []}).then(function(n){
    var N={cidade:'Cidade',combate:'Combate',site:'Site',intro:'Intro',personagem:'Personagens',hud:'Tela de jogo',fauna:'Animais',marco:'Marcos'};
    var L=n.concat(((D.avanco||{}).feito||[]).map(function(a){return {data:a.data,area:'marco',texto:a.titulo+'. '+a.texto}})).map(function(l,i){l.i=i;return l}).sort(function(a,b){return a.data<b.data?1:a.data>b.data?-1:a.i-b.i});
    var A=[];L.forEach(function(l){if(A.indexOf(l.area)<0)A.push(l.area)});
    var f=RC.el('div','lg-filtro','<button type="button" class="on" data-a="">Tudo</button>'+A.map(function(a){return '<button type="button" data-a="'+esc(a)+'">'+esc(N[a]||a)+'</button>'}).join(''));f.setAttribute('role','group');f.setAttribute('aria-label','Categorias do log');log.insertBefore(f,tela);
    function pinta(a){var V=L.filter(function(l){return !a||l.area===a});tela.innerHTML='<ol>'+V.map(function(l,i){var d=l.data.split('-');return '<li style="--i:'+Math.min(i,12)+'"'+(i?'':' class="nova"')+'><time datetime="'+l.data+'">'+d[2]+'.'+d[1]+'</time> <b>'+esc(N[l.area]||l.area)+'</b> '+esc(l.texto)+'</li>'}).join('')+'</ol>';tela.scrollTop=0;return V.length}
    setTimeout(function(){pinta('')},600);pinta('');f.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;$$('button',f).forEach(function(x){x.classList.toggle('on',x===b)});console.info('[log] '+(b.dataset.a||'tudo')+': '+pinta(b.dataset.a)+' linhas')});
    ['wheel','touchmove'].forEach(function(t){tela.addEventListener(t,function(e){if(tela.scrollHeight>tela.clientHeight)e.stopPropagation()},{passive:true})});
    console.info('[log] rolavel: '+L.length+' linhas em '+A.length+' categorias')})}]);

/* a carta: selo com o botao em cima, simbolos acesos e velas; aberta, tres dobras lado a lado, sem rolagem */
RC.mais.push(['carta em tres dobras',function(){var s=$('#bl-tregua'),cv=s&&$('.tg-convite',s),cena=s&&$('.lg-cena',s);if(!cv||!cena)return;
  cena.appendChild(RC.el('div','lg-mag','<i class="lg-sim a"></i><i class="lg-sim b"></i><i class="lg-vela" style="--x:5.2%;--y:68%"></i><i class="lg-vela" style="--x:47.7%;--y:61%;--t:-1.1s"></i><i class="lg-vela" style="--x:96.7%;--y:62%;--t:-.6s"></i><i class="lg-vela p" style="--x:49%;--y:45%;--t:-1.7s"></i>'));
  var bt=$('a.botao',cv);if(bt){bt.classList.add('lg-selar');bt.innerHTML='<img src="img/cenas/selo.webp" alt=""><span>Romper o lacre e entrar na trégua</span>';
    /* o selo da carta fica em 73,1% x 49,6% da foto 16:9 (cover): o botao segue esse ponto */
    var im=$('img',cena),poe=function(){if(innerWidth<1000||!im.clientWidth){bt.classList.remove('posto');return}bt.classList.add('posto');var op=bt.offsetParent;if(!op)return;var a=im.getBoundingClientRect(),b=op.getBoundingClientRect(),e=b.width/op.offsetWidth||1,k=Math.max(a.width/16,a.height/9),w=k*16,h=k*9,op2=getComputedStyle(im).objectPosition.split(' ').map(parseFloat),X0=a.left+(a.width-w)*op2[0]/100,Y0=a.top+(a.height-h)*op2[1]/100;
      bt.style.setProperty('--ls',(w*.098/e).toFixed(1)+'px');bt.style.left=((X0+w*.731-b.left)/e).toFixed(1)+'px';bt.style.top=((Y0+h*.496-b.top)/e).toFixed(1)+'px';var q=$('img',bt).getBoundingClientRect(),dy=Y0+h*.496-(q.top+q.height/2),dx=X0+w*.731-(q.left+q.width/2);if(q.height){bt.style.top=(parseFloat(bt.style.top)+dy/e).toFixed(1)+'px';bt.style.left=(parseFloat(bt.style.left)+dx/e).toFixed(1)+'px'}};
    im.addEventListener('load',poe);window.addEventListener('resize',poe);new ResizeObserver(poe).observe(cena);naTela(s,function(v){if(v)poe()});poe()}
  var c=$('#convite'),cx=c&&c.closest('.m-caixa'),f=$('#espera'),t=$('#m-convite .cv-trio');if(!c||!f||!t)return;
  var A=RC.el('div','cd a'),B=RC.el('div','cd b'),C=RC.el('div','cd c'),filhos=[].slice.call(c.children);
  filhos.forEach(function(x){(x===f?B:x===t?C:A).appendChild(x)});var pr=$('.priv',A);if(pr)B.appendChild(pr);
  [[A,'1','O convite'],[B,'2','Seu nome'],[C,'3','Seu trio']].forEach(function(x){x[0].insertBefore(RC.el('p','cd-n','<b>'+x[1]+'</b>'+x[2]),x[0].firstChild);c.appendChild(x[0])});
  c.classList.add('carta3');if(cx)cx.classList.add('larga');console.info('[convite] tres dobras, '+filhos.length+' pecas guardadas')}]);

/* o mesmo formulario serve banda e artista: titulo, rotulo e botao seguem por onde se entrou */
RC.mais.push(['envio de arte',function(D,S,on,X){var m=$('#m-banda');if(!m)return;
  var t=$('#fb-titulo'),b=$('button[type=submit]',m),l=$$('label',m).filter(function(x){return /nome da banda/i.test(x.textContent)})[0];
  var no=null;if(l)[].forEach.call(l.childNodes,function(n){if(!no&&/nome da banda/i.test(n.textContent)&&!(n.querySelector&&n.querySelector('input')))no=n});
  var g={b:b?b.textContent:'',n:no?no.textContent:''};
  function modo(arte){t.textContent=arte?'Envie a sua arte para as ruas de Praga':'Envie a sua música para tocar na NOC 66,6 FM';
    if(b)b.textContent=arte?'Enviar a minha arte':g.b;if(no)no.textContent=arte?'Seu nome de artista':g.n;
    console.info('[envio] formulario de '+(arte?'arte':'musica'))}
  document.addEventListener('click',function(e){var q=e.target.closest&&e.target.closest('#bd-artista-abrir,.ma-artista .rc-bt,#bd-banda-abrir,#rd-banda-abrir');
    if(q){var arte=q.matches('#bd-artista-abrir,.ma-artista .rc-bt');setTimeout(function(){modo(arte)},30)}},true)}]);

/* ---------- 19/12 (noite) · v4: pedido do dono. Cada funcao diz no console o que de fato montou ---------- */
RC.mais.push(['visor do radio',function(){var b=$('#tp-radio');if(!b)throw new Error('sem radio no topo');
  var v=RC.el('span','tp-vis','<span class="on"><b>66,6 FM</b></span>');v.setAttribute('aria-hidden','true');b.appendChild(v);var vez=0,ult='';
  function troca(){var n=DZ.noAr||{},m=n.faixa&&n.on&&vez%2?n.faixa:'';vez++;var t=m||'66,6 FM',chave=t+(n.on?1:0);if(chave===ult)return;ult=chave;
    var a=$('.on',v),s=RC.el('span','','<b>'+esc(t)+'</b>'+(!m&&n.on?'<small>'+esc(n.est||'')+'</small>':''));v.appendChild(s);void s.offsetWidth;
    if(s.firstChild.offsetWidth>v.clientWidth-10){s.classList.add('longa');s.style.setProperty('--vd',Math.max(3.4,s.firstChild.offsetWidth/46).toFixed(1)+'s')}else if(s.lastChild!==s.firstChild&&s.scrollWidth>v.clientWidth)s.lastChild.remove();
    s.classList.add('on');if(a){a.classList.remove('on');a.classList.add('sai');setTimeout(function(){a.remove()},500)}}
  DZ.visor=function(){vez=1;troca()};setInterval(troca,4200);troca();
  console.info('[radio] visor alternando entre 66,6 FM e a musica no ar')}]);
RC.mais.push(['telas da sala',function(){var c=$('#sl-cena'),pts=$('.sl-pts',c),M=["matrix3d(0.2564067,-0.08012341,0,-9.426277e-05,0.007671655,0.5472331,0,2.327476e-06,0,0,1,0,229.15,494.995,0,1)", "matrix3d(0.1991992,-0.157015,0,-0.0002239495,-0.005335568,0.5663606,0,-2.318758e-05,0,0,1,0,382.8525,472.75,0,1)", "matrix3d(0.2346312,-0.1319445,0,-0.0001415094,0.01097437,0.5646002,0,3.174603e-05,0,0,1,0,232.2725,771.9075,0,1)", "matrix3d(0.273446,-0.05534917,0,-7.225434e-05,0,0.5992,0,0,0,0,1,0,385.94,766.0325,0,1)", "matrix3d(0.241421,-0.1009068,0,-0.0001144788,0.003905902,0.5224687,0,1.4537e-06,0,0,1,0,232.29,1037.523,0,1)", "matrix3d(0.1426882,-0.3342982,0,-0.0003338565,0.005035026,0.5610825,0,3.804632e-06,0,0,1,0,384.87,1063.805,0,1)", "matrix3d(0.171847,-0.05395603,0,-3.65294e-05,0.01326422,0.4462954,0,4.830335e-05,0,0,1,0,274.6025,250.36,0,1)"],cams=['cine_praca','cine_torres','cine_poste','lobby_nave','cine_fachada','cidade','cine_pinaculo'];if(!c||!pts)throw new Error('sem a cena da sala');
  var tv=RC.el('div','sl-tvs','<div>'+M.map(function(m,i){return '<span style="transform:'+m+';--i:'+i+'"><i style="background-image:url(img/'+cams[i]+'.jpg)"></i><b>CAM '+dois(i+1)+'</b><b class="h"></b></span>'}).join('')+'</div>'),vd=RC.el('i','sl-vidro');
  pts.before(tv);pts.before(vd);var d=tv.firstChild,hs=$$('.h',tv);
  function mede(){d.style.transform='scale('+tv.clientWidth/900+','+tv.clientHeight/1412+')'}
  new ResizeObserver(mede).observe(tv);mede();
  setInterval(function(){if(!tv.offsetParent)return;var t=new Date(),h=[t.getHours(),t.getMinutes(),t.getSeconds()].map(dois).join(':');hs.forEach(function(e){e.textContent=h})},1000);
  console.info('[sala] '+M.length+' monitores recortados no vidro, '+tv.clientWidth+'x'+tv.clientHeight+' px')}]);
/* ---- uma noite em Praga: um palco so', cinco atos. Nada aqui leva para outra secao: o que estava nas outras abas esta' dentro de cada ato ---- */
RC.mais.push(['uma noite em praga',function(D){var s=$('#noite'),U=D.universo||{},C=((D.clas||{}).lista||[]).filter(function(c){return c.simbolo}),A=D.armas||{};if(!s)throw new Error('sem #noite');
  var LG=[['catedral','Catedral de São Vito'],['telhados','Telhados da Cidade Velha'],['rua_dourada','Rua Dourada'],['fosso','Fosso dos Cervos'],['cripta','Esgotos e criptas']];
  var AT=[
    {n:'I',t:'Escolha o seu clã',im:'cenas/brinde.webp',p:'50% 34%',x:'Duas cortes rivais, quatro clãs em cada. Cada clã tem um poder na tecla E e uma fuga na tecla Q.',
     h:'<ul class="nc-cl">'+C.map(function(c){return '<li style="--c:'+esc(c.cor||'#ff5560')+'"><i style="-webkit-mask-image:url(img/clas/simbolo_'+c.id+'.svg);mask-image:url(img/clas/simbolo_'+c.id+'.svg)"></i><b>'+esc(c.nome)+'</b><span>'+esc((c.poder_e||{}).nome||'')+'</span><small>'+esc(typeof c.fuga_q==='string'?c.fuga_q:(c.fuga_q||{}).nome||'')+'</small></li>'}).join('')+'</ul>'},
    {n:'II',t:'Caia na cidade',im:'gemini/telhados_torres.jpg',p:'62% 50%',x:'Escolha onde pisar. Telhados, ruas e torres seguem o traçado real de Praga.',
     h:'<ul class="nc-lu">'+LG.map(function(l){var f=(((D.cidade||{}).sala_de_operacoes||{}).fotos_dos_alfinetes||{})[l[0]];return '<li>'+(f?'<img src="'+esc(f.imagem)+'" alt="" loading="lazy">':'<img src="img/gemini/telhados_torres.jpg" alt="" loading="lazy">')+'<b>'+l[1]+'</b></li>'}).join('')+'</ul>'},
    {n:'III',t:'Cace pelo sangue',im:'cenas/sonar_praca.webp',p:'50% 60%',x:U.sentidos||'',cl:'x',
     h:'<ul class="nc-sg">'+(U.ressonancia||[]).map(function(r){return '<li style="--c:'+esc(r.cor)+'"><i></i><b>'+esc(r.nome)+'</b><span>'+esc(r.efeito)+'</span></li>'}).join('')+'</ul><p class="nc-n">'+esc(U.ressonancia_nota||'')+'</p>'},
    {n:'IV',t:'Guarde o pacto',im:'cenas/cacador.webp',p:'70% 50%',x:U.pacto||'',
     h:'<ul class="nc-le"><li><em>Castigo</em><b>A caçada</b><span>'+esc(U.cacada||'')+'</span></li><li><em>Exceção</em><b>Presa livre</b><span>'+esc(U.presa_livre||'')+'</span></li></ul>'},
    {n:'V',t:'Seja o último de pé',im:'cenas/inquisicao_combate.webp',p:'50% 40%',x:A.rack||'',
     h:'<ul class="nc-le tres"><li><em>Vida em zero</em><b>Abatido</b><span>Você rasteja. Um aliado segurando F levanta você.</span></li><li><em>Tecla F no inimigo</em><b>Ultimate</b><span>Um inimigo segurando F termina o serviço.</span></li><li><em>Modo solo</em><b>Vida extra</b><span>Alguns mortais concedem uma segunda chance.</span></li></ul>'}];
  s.className='nc';s.innerHTML='<div class="nc-f">'+AT.map(function(a,i){return '<i class="'+(a.cl||'')+'" style="background-image:url(img/'+a.im+');background-position:'+a.p+'"></i>'}).join('')+'</div><div class="nc-bruma"></div><canvas class="nc-c" aria-hidden="true"></canvas>'+
    '<header><p>Como se joga</p><h2 class="tit m">Uma noite em <em>Praga</em></h2></header><div class="nc-p" aria-live="polite"></div>'+
    '<div class="nc-t" role="tablist" aria-label="Os cinco atos da noite">'+AT.map(function(a,i){return '<button type="button" role="tab" id="nc-t'+i+'" aria-selected="false" data-i="'+i+'"><i>'+a.n+'</i><b>'+a.t+'</b><u></u></button>'}).join('')+'</div>';
  var P=$('.nc-p',s),F=$$('.nc-f>i',s),T=$$('.nc-t button',s),at=-1,tm=0,vendo=false,DUR=9000,manual=false;s.style.setProperty('--dur',DUR+'ms');
  function ir(i,toque){i=(i+AT.length)%AT.length;if(toque)manual=true;if(i===at&&toque)return;at=i;var a=AT[i];F.forEach(function(f,k){f.classList.toggle('on',k===i)});T.forEach(function(b,k){b.setAttribute('aria-selected',k===i?'true':'false');b.tabIndex=k===i?0:-1;b.classList.toggle('foi',k<i)});
    P.className='nc-p';void P.offsetWidth;P.innerHTML='<i class="nc-num">'+a.n+'</i><h3>'+a.t+'</h3><p>'+esc(a.x)+'</p>'+a.h;P.classList.add('on');$$('li',P).forEach(function(l,k){l.style.setProperty('--k',k)});s.classList.toggle('parado',manual);conta()}
  function conta(){clearTimeout(tm);if(manual||CALMO||!vendo)return;tm=setTimeout(function(){ir(at+1)},DUR)}
  T.forEach(function(b){b.addEventListener('click',function(){ir(+b.dataset.i,1)})});
  $('.nc-t',s).addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();e.stopPropagation();ir(at+d,1);T[at].focus()}});
  /* brasas subindo e um relampago de vez em quando, so' com a cena na tela */
  var cv=$('.nc-c',s),x=cv.getContext('2d'),B=[],rq=0;function quadro(){rq=0;if(!vendo)return;var w=cv.width,h=cv.height;x.clearRect(0,0,w,h);if(B.length<46)B.push({x:Math.random()*w,y:h+6,v:.35+Math.random()*.9,r:.6+Math.random()*1.7,f:Math.random()*7});
    B=B.filter(function(b){b.y-=b.v;b.f+=.03;b.x+=Math.sin(b.f)*.45;var a=Math.min(1,(h-b.y)/90)*Math.max(0,b.y/h);x.globalAlpha=a*.85;x.fillStyle=b.r>1.5?'#ffb37a':'#ff4a3c';x.beginPath();x.arc(b.x,b.y,b.r,0,7);x.fill();return b.y>0});rq=requestAnimationFrame(quadro)}
  function mede(){cv.width=s.clientWidth;cv.height=s.clientHeight}new ResizeObserver(mede).observe(s);mede();
  new IntersectionObserver(function(e){vendo=e[0].isIntersecting;s.classList.toggle('viva',vendo);conta();if(vendo&&!CALMO&&!rq)rq=requestAnimationFrame(quadro)},{threshold:.25}).observe(s);
  ir(0);RC.ato=function(i){ir(i,1);s.scrollIntoView({block:'start',behavior:CALMO?'auto':'smooth'})};
  /* os enderecos antigos das leis e do combate continuam valendo: abrem o ato certo, sem outra janela */
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href="#leis"],a[href="#combate"]');if(!a)return;e.preventDefault();e.stopImmediatePropagation();$$('.modal:not([hidden])').forEach(function(m){Modal.fechar(m)});RC.ato(a.getAttribute('href')==='#leis'?3:4)},true);
  if(/^#(leis|combate)$/.test(location.hash)){var k=location.hash==='#leis'?3:4;setTimeout(function(){DZ.fecharDobra&&DZ.fecharDobra('dobra-combate');RC.ato(k)},900)}
  console.info('[noite] '+AT.length+' atos no mesmo palco, '+C.length+' clas e '+(U.ressonancia||[]).length+' sangues; nenhum link para outra secao')}]);

/* ---- patentes: oito brasoes ligados por uma veia que enche de sangue ate' a patente escolhida ---- */
RC.mais.push(['patentes v4',function(){var c=$('#pat-cx'),e=$('#rk-escada');if(!c||!e)throw new Error('sem a escada');
  var S=['presas','marca_da_garra','lua_de_sangue','serpente','olho_insone','caveira','morcego','coroa_do_anciao'],P=$$('li',e).map(function(l){return {n:$('b',l).textContent,v:+($('span',l).textContent.match(/\d+/)||[1])[0]}});
  var q=RC.el('section','pt4','<div class="pt4-b"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="100"/><circle class="v" cx="110" cy="110" r="100" pathLength="100"/></svg><img alt=""></div><div class="pt4-x" aria-live="polite"><p></p><h3></h3><span></span></div>'+
    '<div class="pt4-t" role="tablist" aria-label="As oito patentes"><i class="pt4-v"><u></u></i>'+P.map(function(p,i){return '<button type="button" role="tab" data-i="'+i+'" style="--i:'+i+'"><img src="img/selos/'+S[i]+'.svg" alt=""><b>'+esc(p.n)+'</b><small>'+(i?'nível '+p.v:'você começa aqui')+'</small></button>'}).join('')+'</div>'+
    '<ul class="pt4-r"><li><b>Toda partida conta</b>Jogar, sobreviver e derrubar rendem experiência.</li><li><b>Para no 100</b>Ancião é a última. O nível continua subindo depois dela.</li><li><b>Não se compra</b>O passe e a loja só mudam a aparência.</li></ul>');
  $('.rk-escada',c).hidden=true;$$('.pat-r',c).forEach(function(x){x.hidden=true});$('.cab-i',c).after(q);
  var B=$$('.pt4-t button',q),at=-1,tm=0;
  function ver(i,toque){if(toque){clearTimeout(tm);tm=0}at=i;var p=P[i],nx=P[i+1];q.style.setProperty('--em',i/(P.length-1));q.style.setProperty('--pc',p.v);q.classList.toggle('ult',!nx);B.forEach(function(b,k){b.classList.toggle('foi',k<=i);b.setAttribute('aria-selected',k===i?'true':'false')});
    var b=$('.pt4-b',q),x=$('.pt4-x',q);b.classList.remove('vem');x.classList.remove('vem');void b.offsetWidth;b.classList.add('vem');x.classList.add('vem');$('img',b).src='img/selos/'+S[i]+'.svg';
    $('p',x).textContent='Patente '+(i+1)+' de '+P.length;$('h3',x).textContent=p.n;$('span',x).textContent=nx?(i?'Chega no nível '+p.v+'. ':'Você entra na noite com ela. ')+'Mais '+(nx.v-p.v)+' níveis e você é '+nx.n+'.':'Chega no nível 100. Daqui para cima só o nível sobe.'}
  B.forEach(function(b){b.addEventListener('click',function(){ver(+b.dataset.i,1)})});
  function sobe(){clearTimeout(tm);ver(0);if(CALMO)return;var k=0;(function p(){tm=setTimeout(function(){if(++k>=P.length){tm=setTimeout(function(){ver(0)},2600);return}ver(k);p()},k?620:900)})()}
  var d=$('#int-patente'),ab=false;new MutationObserver(function(){var v=!d.classList.contains('dz-fora');if(v&&!ab)sobe();if(!v){clearTimeout(tm)}ab=v}).observe(d,{attributes:true,attributeFilter:['class']});ver(0);
  console.info('[patente] '+P.length+' brasoes na veia, subida animada ao abrir')}]);

/* ---- arma na frente: ficha pequena e discreta; os botoes de acao em destaque embaixo ---- */
RC.mais.push(['ficha da arma v4',function(){var s=$('#dz-s-armas'),pa=s&&$('.a-cena',s)||$('.af-ficha').parentNode,f=$('.af-ficha'),g=$('#a-gaveta'),barra=$('.ar-barra',s);if(!document.documentElement.classList.contains('dz-on')){console.info('[arma] tela estreita: a ficha continua na ordem da pagina');return}if(!s||!f||!g||!barra)throw new Error('faltam pecas da ficha');
  s.classList.add('f4');var d=RC.el('div','f4-dock','<button type="button" data-k="cust" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 20l5-1 10-10-4-4L5 15zM13 7l4 4"/></svg>Customizar</button><button type="button" data-k="comp" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4"/></svg>Comparar</button><button type="button" data-k="nums" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>Todos os números</button>');
  barra.insertBefore(d,barra.children[1]||null);var m=$('.a-mais',f);if(m)m.open=true;
  function modo(k){['cust','comp','nums'].forEach(function(x){s.classList.toggle('f4-'+x,x===k)});$$('button',d).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===k?'true':'false')})}
  d.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;e.stopPropagation();DZ.segurar(120000);modo(b.getAttribute('aria-pressed')==='true'?'':b.dataset.k)});
  new MutationObserver(function(){if(!s.classList.contains('ar-foco'))modo('')}).observe(s,{attributes:true,attributeFilter:['class']});modo('');
  console.info('[arma] ficha compacta e '+$$('button',d).length+' acoes em destaque')}]);

/* espera um pedaco que outro modulo ainda esta' montando; desiste em 15 s e avisa */
RC.espera=function(f){return new Promise(function(ok,no){var n=0;(function v(){var r=f();if(r)return ok(r);if(++n>75)return no(new Error('a peca esperada nao apareceu'));setTimeout(v,200)})()})};
/* ---- o muro: escolher ja' pinta. A lata percorre a parede, a tinta sai em jato, escorre e fica ---- */
RC.mais.push(['muro com tinta',function(){var s=$('#bl-arte'),t,f;if(!s)throw new Error('sem #bl-arte');return Promise.all([json('dados/moda.json'),RC.espera(function(){return $('.ma-latas',s)})]).then(function(y){var m=y[0];t=$('.ma-tela',s);f=$('.ma-latas',s);
  var G=[['beijo','Beijo na Pele',40],['olho','Olho da Vigília',44],['krev','Krev',32],['noc','Noc',30],['corvo','Corvo',21],['lilie','Lilie',13],['vlk','Vlk 13',22],['stin','Stín',22],['soumrak','Soumrak',24],['mimo','Nespi!',22]].map(function(g){return {n:g[1],im:'img/grafite/'+g[0]+'.webp',w:g[2],k:'g'}}),
    S=m.beco.sprays.map(function(x){return {n:x.nome,im:x.imagem,w:18,k:'s'}}),L=G.concat(S),at=0,nv=null,LU=[[50,30],[24,22],[77,22],[50,58],[78,46],[24,40]],lu=0,ocupado=null,fila=null;
  nv=f.cloneNode(false);nv.className='ma-latas m4';nv.innerHTML='<div class="m4-a" role="tablist"><button type="button" role="tab" data-k="g" aria-selected="true">Grafites</button><button type="button" role="tab" data-k="s" aria-selected="false">Sprays</button></div><div class="m4-l">'+L.map(function(x,i){return '<button type="button" data-i="'+i+'" data-t="'+x.k+'"'+(x.k==='s'?' hidden':'')+' aria-label="Pintar '+esc(x.n)+'"><img src="'+x.im+'" alt="" loading="lazy"></button>'}).join('')+'</div><p>Escolha e ela já vai para o muro. Ou clique onde quer pintar.</p><button type="button" class="ma-limpa">Limpar o muro</button>';f.replaceWith(nv);
  var nt=t.cloneNode(false);t.replaceWith(nt);t=nt;
  var lata=RC.el('div','m4-lata','<svg viewBox="0 0 60 130" aria-hidden="true"><defs><linearGradient id="m4g" x2="1"><stop offset="0" stop-color="#3c3f45"/><stop offset=".28" stop-color="#e9ecef"/><stop offset=".5" stop-color="#8d939b"/><stop offset="1" stop-color="#24262a"/></linearGradient></defs><rect x="22" y="2" width="16" height="13" rx="3" fill="#d8d4cc"/><rect x="18" y="6" width="5" height="4" fill="#111"/><path d="M12 30q0-14 18-14t18 14z" fill="url(#m4g)"/><rect x="7" y="29" width="46" height="97" rx="5" fill="url(#m4g)"/><rect x="7" y="44" width="46" height="62" fill="#a3121e"/><path d="M30 54q13 17 13 26a13 13 0 0 1-26 0q0-9 13-26z" fill="#f4eee2"/><rect x="7" y="44" width="10" height="62" fill="#000" opacity=".28"/><rect x="43" y="44" width="10" height="62" fill="#000" opacity=".4"/></svg>');
  function carrega(u){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=no;i.src=u})}
  function pinta(i,x,y,rapido){if(ocupado){ocupado(true)}var o=L[i];return carrega(o.im).then(function(im){
    var W=Math.min(900,im.width),H=Math.round(W*im.height/im.width),esq=120,p=RC.el('div','m4-p',''),c=document.createElement('canvas'),q=c.getContext('2d'),mk=document.createElement('canvas'),z=mk.getContext('2d'),nev=document.createElement('canvas'),n=nev.getContext('2d');
    c.width=mk.width=W;c.height=mk.height=H;nev.width=W+esq*2;nev.height=H+esq*2;nev.className='nev';nev.style.cssText='left:'+(-esq/W*100)+'%;top:'+(-esq/H*100)+'%;width:'+(nev.width/W*100)+'%';c.setAttribute('role','img');c.setAttribute('aria-label',o.n+' pintado no muro');
    p.style.cssText='left:'+x+'%;top:'+y+'%;width:'+o.w+'%;rotate:'+(Math.random()*6-3).toFixed(1)+'deg';/* quem pinta por cima cobre: o que ficaria meio tapado some aos poucos */
    var tr=t.getBoundingClientRect(),w2=o.w/200*tr.width,h2=w2*H/W,X0=x/100*tr.width,Y0=y/100*tr.height;$$('.m4-p',t).forEach(function(v){var r=v.getBoundingClientRect(),ox=Math.min(r.right-tr.left,X0+w2)-Math.max(r.left-tr.left,X0-w2),oy=Math.min(r.bottom-tr.top,Y0+h2)-Math.max(r.top-tr.top,Y0-h2);if(ox>0&&oy>0&&ox*oy>.16*r.width*r.height){v.classList.add('sai');setTimeout(function(){v.remove()},1400)}});
    p.appendChild(c);p.appendChild(nev);t.appendChild(p);while($$('.m4-p',t).length>10)$('.m4-p',t).remove();
    if(rapido||CALMO){q.drawImage(im,0,0,W,H);nev.remove();return}
    p.appendChild(lata);lata.classList.add('on');var R=H*.17,N=5,T=2600,t0=performance.now(),ult=null,pts=[],fim=false,cor='255,60,70';
    try{var a=document.createElement('canvas');a.width=a.height=8;var ax=a.getContext('2d');ax.drawImage(im,0,0,8,8);var d=ax.getImageData(0,0,8,8).data,r=0,g=0,b=0,u=0;for(var k=0;k<256;k+=4)if(d[k+3]>60){r+=d[k];g+=d[k+1];b+=d[k+2];u++}if(u)cor=[r/u|0,g/u|0,b/u|0].join(',')}catch(e){}
    /* vai e volta em cinco passadas, com a mao tremendo de leve */
    function pos(v){var k=Math.min(N-1e-6,v*N),l=Math.floor(k),u=k-l;u=u*u*(3-2*u);if(l%2)u=1-u;return [u*W*1.06-W*.03+Math.sin(v*90)*W*.006,(l+.5+(k-l)*.5)/N*H*.96+Math.cos(v*70)*H*.012]}
    function acaba(corta){if(fim)return;fim=true;ocupado=null;q.globalCompositeOperation='source-over';q.clearRect(0,0,W,H);q.drawImage(im,0,0,W,H);lata.classList.remove('on');if(corta)nev.remove();else{nev.style.opacity=0;setTimeout(function(){nev.remove()},700)}escorre()}
    function escorre(){for(var k=0;k<4;k++){var e=document.createElement('i');e.className='m4-e';e.style.cssText='left:'+(18+Math.random()*64)+'%;top:'+(68+Math.random()*16)+'%;height:'+(10+Math.random()*26)+'px;background:rgb('+cor+');animation-delay:'+(k*.14)+'s';p.appendChild(e)}}
    ocupado=acaba;
    (function quadro(h){if(fim)return;var v=Math.min(1,(h-t0)/T),P=pos(v),u=ult||P,D=Math.max(1,Math.ceil(Math.hypot(P[0]-u[0],P[1]-u[1])/(R*.28)));
      for(var k=1;k<=D;k++){var X=u[0]+(P[0]-u[0])*k/D,Y=u[1]+(P[1]-u[1])*k/D,gr=z.createRadialGradient(X,Y,0,X,Y,R*1.35);gr.addColorStop(0,'rgba(0,0,0,.85)');gr.addColorStop(.55,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');z.fillStyle=gr;z.fillRect(X-R*1.4,Y-R*1.4,R*2.8,R*2.8)}ult=P;
      for(k=0;k<26;k++){var an=Math.random()*7,ra=R*(.6+Math.random()*1.3);z.fillStyle='rgba(0,0,0,.7)';z.fillRect(P[0]+Math.cos(an)*ra,P[1]+Math.sin(an)*ra,2.2,2.2)}
      q.globalCompositeOperation='source-over';q.clearRect(0,0,W,H);q.drawImage(mk,0,0);q.globalCompositeOperation='source-in';q.drawImage(im,0,0,W,H);
      for(k=0;k<7;k++)pts.push({x:P[0]+esq,y:P[1]+esq,vx:(Math.random()-.5)*5,vy:(Math.random()-.5)*5,v:1,r:R*(.16+Math.random()*.3)});n.clearRect(0,0,nev.width,nev.height);pts=pts.filter(function(a){a.x+=a.vx;a.y+=a.vy-.3;a.v-=.045;a.r+=1.1;if(a.v<=0)return false;n.fillStyle='rgba('+cor+','+(a.v*.13).toFixed(3)+')';n.beginPath();n.arc(a.x,a.y,a.r,0,7);n.fill();return true});
      lata.style.left=P[0]/W*100+'%';lata.style.top=P[1]/H*100+'%';if(v>=1)acaba();else requestAnimationFrame(quadro)})(t0);
    console.info('[muro] pintando '+o.n)}).catch(function(){console.warn('[muro] nao abriu '+o.im)})}
  function marca(i){at=i;$$('[data-i]',nv).forEach(function(b){var v=+b.dataset.i===i;b.classList.toggle('on',v);b.setAttribute('aria-pressed',v?'true':'false')})}
  function prox(i){var p=LU[lu++%LU.length];pinta(i,p[0],p[1])}
  nv.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;DZ.segurar(40000);if(b.classList.contains('ma-limpa')){if(ocupado)ocupado(true);t.innerHTML='';lu=0;return}
    if(b.dataset.k){$$('[data-k]',nv).forEach(function(x){x.setAttribute('aria-selected',x===b?'true':'false')});$$('[data-t]',nv).forEach(function(x){x.hidden=x.dataset.t!==b.dataset.k});return}marca(+b.dataset.i);prox(+b.dataset.i)});
  t.addEventListener('click',function(e){var r=t.getBoundingClientRect();DZ.segurar(40000);pinta(at,(e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100)});
  marca(0);pinta(4,79,17,1);pinta(7,22,15,1);var ja=false;new IntersectionObserver(function(e){if(e[0].isIntersecting&&e[0].intersectionRatio>.5&&!ja){ja=true;setTimeout(function(){prox(0)},700)}},{threshold:[.5,.8]}).observe(s);
  console.info('[muro] '+G.length+' grafites e '+S.length+' sprays; escolher ja pinta')})}]);

/* ---- passe: a vitrine mostra a peca em 3D. Roupa e mochila = modelo; emblema e adesivo = medalha recortada com espessura ---- */
RC.mais.push(['passe em 3d',function(){var v=$('#dz-s-passe .pv'),q=v&&$('.pv-f',v),im=v&&$('img',v),h=v&&$('h3',v);if(!h||!window.THREE)throw new Error('sem a vitrine');return json('dados/passe3d.json').then(function(J){
  function gira(){return M[atual]&&(J.balanca||[]).indexOf(atual)<0}var M=J.trilha||{},cv=document.createElement('canvas'),cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.05,50),g=new THREE.Group(),giro=0,px=null,solto=0,ent=1,atual='',cache={};cv.className='pv-3d';cv.setAttribute('aria-hidden','true');q.appendChild(cv);cena.add(g);cam.position.set(0,.22,4);cam.lookAt(0,0,0);
  cena.add(new THREE.AmbientLight(0x9aa6c0,.35));[[0xffe6c8,2.6,2.4,3.2,2.6],[0xff2a3e,2.2,-2.8,1.2,-2.6],[0x86a4dc,.8,-2.4,.2,3]].forEach(function(l){var d=new THREE.DirectionalLight(l[0],l[1]);d.position.set(l[2],l[3],l[4]);cena.add(d)});
  var P=palco3D(cv,function(dt,t,P){if(px==null&&t>solto&&!CALMO)giro+=dt*.6*(gira()?1:0);ent=Math.min(1,ent+dt*1.6);var e=1-Math.pow(1-ent,3);g.rotation.y=(gira()||px!=null||t<solto?giro:giro=Math.sin(t*.7)*.62)+(1-e)*2.4;g.position.y=(1-e)*-.5+Math.sin(t*1.1)*.03;g.scale.setScalar(.55+.45*e);P.r.render(cena,cam);P.sujo=true},{alfa:true});if(!P){cv.remove();return}
  P.r.setClearColor(0,0);P.r.outputEncoding=THREE.sRGBEncoding;P.r.toneMapping=THREE.ACESFilmicToneMapping;P.r.toneMappingExposure=1.3;P.aoMedir=function(){cam.aspect=P.w/P.h;cam.position.z=4*Math.max(1,.84/cam.aspect);cam.updateProjectionMatrix()};
  try{var est=new THREE.Scene(),cx=new THREE.BoxGeometry(1,1,1),fx=function(c,f,x,y,z,a,b,d){var k=new THREE.Mesh(cx,new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(f)}));k.position.set(x,y,z);k.scale.set(a,b,d);est.add(k)};est.add(new THREE.Mesh(new THREE.BoxGeometry(20,20,20),new THREE.MeshBasicMaterial({color:0x0c0b0f,side:THREE.BackSide})));fx(0xffe6c8,6,3,6,2,5,.4,3);fx(0xff2a3e,5,-5,2,-6,3,4,.4);fx(0x9ab4e4,1.6,-7,0,3,.4,3,4);fx(0xffffff,2.4,5,-1,5,.4,5,1.2);var pm=new THREE.PMREMGenerator(P.r);cena.environment=pm.fromScene(est,.03).texture;pm.dispose()}catch(e){}
  function medalha(u){return new Promise(function(ok,no){new THREE.TextureLoader().load(u,function(tx){tx.encoding=THREE.sRGBEncoding;tx.anisotropy=4;var r=tx.image.width/tx.image.height,a=r>1?1.7:1.7*r,b=r>1?1.7/r:1.7,geo=new THREE.PlaneGeometry(a,b),o=new THREE.Group();
    for(var k=0;k<28;k++){var fr=k===0||k===27,mt=new THREE.MeshStandardMaterial({map:tx,alphaTest:.45,side:THREE.DoubleSide,color:fr?0xffffff:0x6a5a44,metalness:fr?.15:.85,roughness:fr?.45:.35}),me=new THREE.Mesh(geo,mt);me.position.z=(k/27-.5)*.1;if(k===0)me.scale.x=1;o.add(me)}ok(o)},undefined,no)})}
  function carrega(n){if(cache[n])return cache[n];var a=M[n],fl=RC.PECAS[n];if(a)return cache[n]=lerGLB(a,{pbr:true,perto:v,aoPintar:function(){P.acordar()}}).then(function(m){m.traverse(function(x){if(x.isMesh&&x.material){x.material.envMapIntensity=.65;x.material.needsUpdate=true}});var b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3()),t=b.getSize(new THREE.Vector3()),o=new THREE.Group();m.position.sub(c);o.add(m);o.scale.setScalar(Math.min(1.98/Math.max(t.y,1e-4),1.72/Math.max(t.x,t.z,1e-4)));return o});
    if(/^(b_|selo|carimbo)/.test(fl||''))return cache[n]=medalha('img/passe/'+fl+'.webp');return null}
  function troca(){var n=h.textContent;if(n===atual)return;atual=n;var c=carrega(n);if(!c){v.classList.remove('tem3d');return}c.then(function(o){if(atual!==n)return;while(g.children.length)g.remove(g.children[0]);g.add(o);giro=gira()?-.35:0;ent=0;v.classList.add('tem3d');P.medir();P.acordar()}).catch(function(e){if(atual===n)v.classList.remove('tem3d');console.warn('[passe] 3D de '+n+':',e&&e.message)})}
  cv.addEventListener('pointerdown',function(e){px=e.clientX;cv.setPointerCapture(e.pointerId);DZ.segurar(30000)});cv.addEventListener('pointermove',function(e){if(px==null)return;giro+=(e.clientX-px)*.012;px=e.clientX;P.acordar()});['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){px=null;solto=performance.now()/1000+2})});
  new MutationObserver(troca).observe(h,{childList:true,characterData:true,subtree:true});if(h.textContent)troca();console.info('[passe] vitrine 3D: '+Object.keys(M).length+' modelos e medalhas para o resto')})}]);

DZ.antes();
abrirCeu();
var vazio=function(){return {}};
Promise.all([json('dados/projeto.json'),json('dados/site.json').catch(vazio),json('dados/modelos.json').catch(vazio),json('dados/armas.json').catch(vazio),json('dados/moda.json').catch(vazio),json('dados/creditos.json').catch(vazio),json('dados/ranking.json').catch(vazio),json('dados/faq.json').catch(vazio)])
  .then(function(r){abrirFormularios(r[1]);montar(r[0],r[1],r[2],r[3],r[4],{cred:r[5],rank:r[6],faq:r[7]})})
  .catch(function(e){console.error('[site] dados do projeto não carregaram:',e);var av=$('#aviso-dados');av.textContent='Não foi possível carregar os dados do projeto. Recarregue a página.';av.hidden=false;abrirFormularios({})});
})();
