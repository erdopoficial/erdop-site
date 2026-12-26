/* 26/12: a nevoa da logo "osso e sangue", azulada como na arte aprovada. Uma imagem de 11 KB (img/carga/nevoa.webp) movida na placa de video
   pelo redemoinho do ar; substitui as duas folhas de 96 quadros. Um canvas na janela 960x600 em volta da logo de 640x480.
   Uso: <canvas data-nevoa="1.25"> (o numero e' a forca). 30 quadros/s, parada fora da tela, com a aba escondida ou com "menos movimento". */
(function(){
var V='attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
var F='precision highp float;varying vec2 v;uniform sampler2D m,z;uniform float t,L,G;'+
/* m = a nevoa aprovada (parada, 2,6x mais clara); W = redemoinho do ar, sem divergencia: a fumaca enrola em vez de borrar. Tudo fecha o laco em L s */
'vec2 W(vec2 p,float e,float k){return texture2D(z,vec2(p.x*e+k*3.7,p.y*e-floor(L*k+.5)/L*t)).rg*2.-1.;}'+
'vec3 fase(vec2 p,float f,float o){vec2 s=p;for(int i=0;i<8;i++){'+
's-=(vec2(.03,.16)+W(s+o,.075,.03)*.62+W(s+o,.19,.06)*.34+W(s+o,.45,.12)*.13)*f*.2;}'+
'vec2 u=(s-vec2(1.496,.64))/vec2(6.8,3.825);vec2 c=smoothstep(vec2(0.),vec2(.04),u)*smoothstep(vec2(1.),vec2(.96),u);return texture2D(m,u).rgb*c.x*c.y;}'+
'void main(){vec2 p=v*vec2(9.6,6.);float a=fract(t/8.),b=fract(t/8.+.5);'+
'vec3 x=fase(p,a-.35,0.);vec3 y=fase(p,b-.35,5.3);float w=abs(a*2.-1.);vec3 c=mix(x,y,w)/sqrt(w*w+(1.-w)*(1.-w))*.9;'+
'float d=texture2D(z,vec2(p.x*.11,p.y*.11-floor(L*.05+.5)/L*t)).b;c*=(.8+.45*d)/2.6*G;'+
'vec2 q=abs(v-.5)*2.;c*=smoothstep(1.,.86,q.x)*smoothstep(1.,.86,q.y);'+
'c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.*step(.004,c.b+c.r);'+
'float o=clamp(max(c.r,max(c.g,c.b))*1.15,0.,1.);gl_FragColor=vec4(min(c,vec3(o)),o);}';
/* ruido em azulejo de 256: R,G = giro do ar, B = manchas de densidade */
function azulejo(){var n=256,S=7;function rnd(){S=(S*16807)%2147483647;return S/2147483647}
  function campo(q){var g=[],o=new Float32Array(n*n),x,y;for(x=0;x<q*q;x++)g.push(rnd());
    for(y=0;y<n;y++)for(x=0;x<n;x++){var u=x/n*q,w=y/n*q,i=u|0,k=w|0,a=u-i,b=w-k;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);
      var i1=(i+1)%q,k1=(k+1)%q;o[y*n+x]=(g[k*q+i]*(1-a)+g[k*q+i1]*a)*(1-b)+(g[k1*q+i]*(1-a)+g[k1*q+i1]*a)*b}return o}
  var A=campo(8),B=campo(8),C=campo(19),d=new Uint8Array(n*n*4),x,y,mx=0,q=[];
  for(y=0;y<n;y++)for(x=0;x<n;x++){var c=y*n+x,X=y*n+(x+1)%n,Y=((y+1)%n)*n+x;var gx=A[Y]-A[c],gy=A[c]-A[X];q.push(gx,gy);mx=Math.max(mx,Math.abs(gx),Math.abs(gy))}
  for(x=0;x<n*n;x++){d[x*4]=127.5+127*q[x*2]/mx;d[x*4+1]=127.5+127*q[x*2+1]/mx;d[x*4+2]=255*(B[x]*.65+C[x]*.35);d[x*4+3]=255}
  return d}
window.nevoaDaLogo=function(cv,img,op){op=op||{};
  var g=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'low-power',preserveDrawingBuffer:!!op.guardar});if(!g)return null;
  function sh(k,s){var x=g.createShader(k);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)){console.warn('[nevoa] '+g.getShaderInfoLog(x));return null}return x}
  var a=sh(g.VERTEX_SHADER,V),b=sh(g.FRAGMENT_SHADER,F);if(!a||!b)return null;
  var p=g.createProgram();g.attachShader(p,a);g.attachShader(p,b);g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))return null;g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
  g.enableVertexAttribArray(0);g.bindAttribLocation(p,0,'a');g.vertexAttribPointer(g.getAttribLocation(p,'a'),2,g.FLOAT,false,0,0);
    g.bindTexture(g.TEXTURE_2D,g.createTexture());g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,256,0,g.RGBA,g.UNSIGNED_BYTE,azulejo());g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
  g.uniform1i(g.getUniformLocation(p,'m'),0);g.uniform1i(g.getUniformLocation(p,'z'),1);
  var ut=g.getUniformLocation(p,'t'),L=op.laco||40;g.uniform1f(g.getUniformLocation(p,'L'),L);g.uniform1f(g.getUniformLocation(p,'G'),op.forca||1.25);g.viewport(0,0,cv.width,cv.height);
  return {gl:g,quadro:function(s){g.uniform1f(ut,s%L);g.drawArrays(g.TRIANGLES,0,3)},fim:function(){var x=g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}};
};

function ligar(cv){
  var im=new Image();im.onload=function(){
    var N=window.nevoaDaLogo(cv,im,{forca:parseFloat(cv.getAttribute('data-nevoa'))||1.25});
    if(!N){cv.style.display='none';console.warn('[nevoa] sem WebGL: a logo fica sem a nevoa');return}
    var ve=true,ult=0,t0=performance.now();
    if('IntersectionObserver' in window)new IntersectionObserver(function(e){ve=e[e.length-1].isIntersecting}).observe(cv);
    cv.addEventListener('webglcontextlost',function(){N=null;cv.style.display='none'});
    cv.style.opacity=1;N.quadro(3);
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    (function roda(a){if(!N)return;if(!cv.isConnected){N.fim();return}requestAnimationFrame(roda);
      if(!ve||document.hidden||!a||a-ult<31)return;ult=a;N.quadro(3+(a-t0)/1000)})(0)};
  im.src='img/carga/nevoa.webp'}
[].forEach.call(document.querySelectorAll('canvas[data-nevoa]'),ligar);
})();
