(function(){let e=[[.24,-.97,.52,.4,.56],[-.5,-.87,.83,.25,.78],[.8,-.6,1.3,.115,.98],[-.96,-.28,1.9,.055,1.2],[.33,-.94,3.1,.026,1.6],[-.68,-.73,5.4,.011,2.2],[.93,-.37,8.7,.006,2.9],[-.2,-.98,13.1,.0035,3.6]],t=()=>(performance.timeOrigin+performance.now())/1e3;function n(e){let t=520+e.ancho*.26,n=e.linea-t*2.3/21;return{foco:t,ojo:2.3,lejos:21,horizonte:n,cerca:t*2.3/(e.alto-n+320)}}let r=e=>{let n=t()-e.inicio;return{t:40+n,marea:1+.7*Math.exp(-.9*n)}},i=e=>e.toFixed(4),a=([e,t,n,r,a],o)=>`
  a = dot(q, vec2(${i(e)}, ${i(t)})) * ${i(n)} + uT * ${i(a)};
  e = exp(sin(a) - 1.) ${o?`* (1. - smoothstep(${i(.8/n)}, ${i(2.4/n)}, huella))`:``};
  h += ${i(r)} * ${o?`e`:`(e - ${i(.466)})`};
  g += vec2(${i(e)}, ${i(t)}) * (${i(r*n)} * e * cos(a));
  q -= vec2(${i(e)}, ${i(t)}) * (e * cos(a) * ${i(r*.55)});`,o=`#version 300 es
precision highp float;
in vec2 p;
uniform vec2 uTam, uZ;
uniform vec3 uCam;
uniform float uT, uMarea;
out vec3 P;
void main() {
  float z = 1. / mix(1. / uZ.x, 1. / uZ.y, p.y);
  float x = p.x * uTam.x * .54 * z / uCam.x;
  vec2 q = vec2(x, z), g = vec2(0.);
  float a, e, h = 0.;
  ${e.slice(0,5).map(e=>a(e)).join(``)}
  h *= uMarea;
  P = vec3(x, h, z);
  vec2 s = vec2(.5 * uTam.x + uCam.x * x / z, uCam.z + uCam.x * (uCam.y - h) / z);
  gl_Position = vec4((s / uTam * vec2(2., -2.) + vec2(-1., 1.)) * z, (z / uZ.y * 1.8 - .95) * z, z);
}`,s=`#version 300 es
precision highp float;
in vec3 P;
uniform vec2 uTam, uZ;
uniform vec3 uCam;                 // foco, altura del ojo, horizonte (px)
uniform float uT, uMarea, uDpr, uDia, uSombra, uVista;
uniform vec3 uBajo, uAlto, uLuz, uHondo, uCresta, uSolC;
uniform vec2 uSol;                 // altura del centro y radio (px)
uniform vec4 uLogo;                // izquierda, base, ancho, alto (px del lienzo)
uniform float uLogoF;
uniform vec4 uOnda[6];      // x, z, edad, fuerza
uniform sampler2D uTex;
out vec4 color;

vec3 cielo(vec2 r) {
  vec2 k = r / vec2(.46 * uTam.x, .3 * uTam.x + 120.) * uCam.x;
  vec3 c = mix(uBajo, uAlto, smoothstep(0., .55, r.y)) + uLuz * exp(-dot(k, k) * 2.2);
  float d = length(r * uCam.x - vec2(0., uSol.x)) - uSol.y;
  return mix(c, uSolC, 1. - smoothstep(-6., 6., d));
}

void main() {
  vec2 q = P.xz, g = vec2(0.);
  float a, e, h = 0.;
  float huella = max(length(dFdx(P.xz)), length(dFdy(P.xz)));   // cuánto mar cabe en un pixel
  ${e.map((e,t)=>a(e,t>0)).join(``)}
  g *= uMarea;
  for (int i = 0; i < 6; i++) {
    vec4 o = uOnda[i];
    if (o.w <= 0.) continue;
    vec2 v = P.xz - o.xy;
    float r = length(v) + .001, f = r - o.z * 2.1;
    g += v / r * cos(f * 5.2) * o.w * exp(-f * f * 1.1 - o.z * 1.25) * smoothstep(0., .25, r);
  }
  vec3 N = normalize(vec3(-g.x, 1., -g.y));
  vec3 V = normalize(vec3(P.x, P.y - uCam.y, P.z));
  N = normalize(N - V * max(0., .05 + dot(V, N)));       // nunca de espaldas: evita destellos sueltos
  float c = clamp(-dot(V, N), 0., 1.);
  float F = .03 + .97 * pow(1. - c, 5.);
  vec3 R = reflect(V, N);
  R.y = abs(R.y);
  vec3 agua = uHondo + uCresta * pow(clamp(P.y * 1.5 + .42, 0., 1.), 2.6);
  vec3 col = mix(agua, cielo(R.xy / max(R.z, .12)), clamp(F * 1.55, 0., 1.));

  // El logotipo es un letrero parado al fondo (z = uZ.y): se busca dónde lo toca el rayo reflejado.
  if (uLogoF > 0.) {
    vec3 M = reflect(V, normalize(vec3(-g.x * .5, 1., -g.y * .36)));
    float t = (uZ.y - P.z) / max(M.z, .2);
    vec2 px = vec2(.5 * uTam.x + uCam.x * (P.x + M.x * t) / uZ.y, uCam.x * (P.y + abs(M.y) * t) / uZ.y);
    float suelo = uCam.z + uCam.x * uCam.y / uZ.y;       // línea de agua en px; uLogo.y es el pie del logotipo
    vec2 uv = vec2((px.x - uLogo.x) / uLogo.z, 1. - (px.y - (suelo - uLogo.y)) / uLogo.w);
    vec4 l = texture(uTex, uv, 2.6 + 2.6 * clamp(t / uZ.y, 0., 1.));
    col = mix(col, l.rgb / max(l.a, .01) * vec3(.72, .84, 1.), l.a * uLogoF * (.16 + .7 * F) * (1. - smoothstep(.2, .8, t / uZ.y)));
  }
  float y = 1. - gl_FragCoord.y / uDpr / uTam.y;
  col *= mix(1., uSombra, smoothstep(.3, .95, y * uTam.y / uVista));        // más oscuro abajo: ahí va el texto
  col += uDia * (g.y * .3 + g.x * .16) * smoothstep(.12, .4, y); // relieve de las olas cercanas, detrás de los servicios
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 170.;
  float A = 1. - uDia * smoothstep(.1, 1., y);              // de día, entre más abajo menos se ve
  color = vec4(clamp(col, 0., 1.) * A, A);
}`,c=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255),l=[{en:0,uBajo:`#000a80`,uAlto:`#00023a`,uLuz:`#0a48ff`,uHondo:`#000122`,uCresta:`#0030d8`,uSolC:`#eae4d3`},{en:.42,uBajo:`#cfe0ff`,uAlto:`#2f74ff`,uLuz:`#5a5a4a`,uHondo:`#3d7dfb`,uCresta:`#7fb0ff`,uSolC:`#f1ead9`},{en:1,uBajo:`#f7f3ea`,uAlto:`#ece6d8`,uLuz:`#0a0a08`,uHondo:`#d8d0bd`,uCresta:`#26241f`,uSolC:`#dcd6c6`}].map(e=>Object.fromEntries(Object.entries(e).map(([e,t])=>[e,e===`en`?t:c(t)]))),u=Object.keys(l[0]).slice(1);function d(e){let t=self.OffscreenCanvas?new OffscreenCanvas(1024,288):Object.assign(document.createElement(`canvas`),{width:1024,height:288}),n=t.getContext(`2d`);n.scale(1024/799.15,288/224.25),n.translate(-16.76,0),n.fillStyle=`#fff`;for(let t of e)n.fill(new Path2D(t));n.fillStyle=`#000`,n.fillRect(16.76,87,87.5,88);let r=n.createLinearGradient(23,2,111,99);return r.addColorStop(0,`#0055ff`),r.addColorStop(.55,`#4a86ff`),r.addColorStop(1,`#d9e5ff`),n.fillStyle=r,n.fillRect(16.76,0,87.5,87.5),t}async function f(e,t,n){let r=await p(e,t,n),i=`parar`;if(!r)return null;let a={medir:[t],dia:[!1],bajar:[t.scroll]};e.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),r.parar(),n(`falla`)}),e.addEventListener(`webglcontextrestored`,async()=>{r=await p(e,a.medir[0],n)??r;for(let e in a)r[e](...a[e]);r[i]()});let o=e=>(...t)=>r[e](...a[e]=t);return{medir:o(`medir`),dia:o(`dia`),bajar:o(`bajar`),onda:(...e)=>r.onda(...e),arrancar:()=>r[i=`arrancar`](),parar:()=>r[i=`parar`]()}}async function p(e,t,i){let a=e.getContext(`webgl2`,{alpha:!0,antialias:!0,powerPreference:`low-power`,failIfMajorPerformanceCaveat:!0});if(!a)return null;let c=(e,t)=>{let n=a.createShader(e);return a.shaderSource(n,t),a.compileShader(n),n},f=a.createProgram();a.attachShader(f,c(a.VERTEX_SHADER,o)),a.attachShader(f,c(a.FRAGMENT_SHADER,s)),a.linkProgram(f);let p=a.getExtension(`KHR_parallel_shader_compile`);for(;p&&!a.getProgramParameter(f,p.COMPLETION_STATUS_KHR);)await new Promise(requestAnimationFrame);if(!a.getProgramParameter(f,a.LINK_STATUS))return console.warn(`Mar sin WebGL:`,a.getProgramInfoLog(f),a.getAttachedShaders(f).map(e=>a.getShaderInfoLog(e)).join(``)),null;a.useProgram(f);let m={};for(let e=a.getProgramParameter(f,a.ACTIVE_UNIFORMS);e--;){let t=a.getActiveUniform(f,e).name;m[t.replace(`[0]`,``)]=a.getUniformLocation(f,t)}let h=Math.min(190,Math.ceil(t.ancho/7)),g=Math.min(420,Math.ceil(t.alto/2.6)),_=new Float32Array((h+1)*(g+1)*2),v=new Uint32Array(h*g*6);for(let e=0,t=0;e<=g;e++)for(let n=0;n<=h;n++)_[t++]=n/h*2-1,_[t++]=e/g;for(let e=0,t=0;e<g;e++)for(let n=0;n<h;n++){let r=e*(h+1)+n;v.set([r,r+1,r+h+1,r+1,r+h+2,r+h+1],t),t+=6}a.bindBuffer(a.ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ARRAY_BUFFER,_,a.STATIC_DRAW),a.bindBuffer(a.ELEMENT_ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ELEMENT_ARRAY_BUFFER,v,a.STATIC_DRAW),a.enableVertexAttribArray(0),a.bindAttribLocation(f,0,`p`),a.vertexAttribPointer(a.getAttribLocation(f,`p`),2,a.FLOAT,!1,0,0),a.enable(a.DEPTH_TEST),a.enable(a.SCISSOR_TEST),a.clearColor(0,0,0,0),a.bindTexture(a.TEXTURE_2D,a.createTexture()),a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,d(t.trazos)),a.generateMipmap(a.TEXTURE_2D),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.LINEAR_MIPMAP_LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE);let y=Math.min(1.5,Math.sqrt(28e5/(t.ancho*t.alto))),b,x=y,S=16,C=22,w=0,T=0,E=0,D=0,O=0,k=0,A=0,j=0,M=t.scroll,N=!1,P=/* @__PURE__ */ new Float32Array(24);function F(r){r&&(t=r),b=n(t),e.width=Math.round(t.ancho*x),e.height=Math.round(t.alto*x),a.viewport(0,0,e.width,e.height)}function I(e){O=requestAnimationFrame(I);let t=Math.min((e-D)/1e3,.05);if(!(D&&e-D<12)){if(D){let t=Math.min(150,e-D);S+=(t-S)*.08,j=Math.max(0,j+Math.min(12,(t-C)/6))}if(D=e,j>45){if(j=0,w&&S>w*.85&&S<75)x=y,C=80,F();else if(x>.6)w=S,x=Math.max(.6,x*.7),F();else if(S>100){z(),i(`falla`),N=!1,T=setTimeout(R,12e3);return}}k=Math.max(0,Math.min(1,k+Math.sign(A-k)*t/(A?2.8:1.3)));for(let e=0;e<6;e++)P[e*4+3]>0&&(P[e*4+2]+=t)>4&&(P[e*4+3]=0);L(),N||=(i(`listo`),!0)}}function L(){let n=k,i=n<l[1].en?0:1,o=l[i],s=l[i+1],c=(n-o.en)/(s.en-o.en);for(let e of u)a.uniform3f(m[e],...o[e].map((t,n)=>t+(s[e][n]-t)*c));let{t:d,marea:f}=r(t),p=t.logo.base-Math.max(0,M);a.uniform2f(m.uTam,t.ancho,t.alto),a.uniform1f(m.uVista,t.vista-t.arriba),a.uniform2f(m.uZ,b.cerca,b.lejos),a.uniform3f(m.uCam,b.foco,b.ojo,b.horizonte),a.uniform1f(m.uT,d),a.uniform1f(m.uMarea,f),a.uniform1f(m.uDpr,x),a.uniform1f(m.uDia,Math.max(0,n*1.8-.8)),a.uniform1f(m.uSombra,Math.min(1,.62+n*1.6)),a.uniform2f(m.uSol,-t.sol*1.12*(1-Math.min(1,k*1.077))**3,t.sol),a.uniform4f(m.uLogo,t.logo.x,p,t.logo.ancho,t.logo.alto),a.uniform1f(m.uLogoF,+(p>-t.logo.alto)),a.uniform4fv(m.uOnda,P);let h=Math.max(0,M-t.suelta)-t.arriba,g=Math.min(t.alto,h+t.vista+300);a.scissor(0,Math.floor((t.alto-g)*x),e.width,Math.ceil((g-Math.max(0,h-300))*x)),a.clear(a.COLOR_BUFFER_BIT|a.DEPTH_BUFFER_BIT),a.drawElements(a.TRIANGLES,v.length,a.UNSIGNED_INT,0)}function R(){clearTimeout(T),O||=requestAnimationFrame(I)}function z(){clearTimeout(T),cancelAnimationFrame(O),O=D=0}return F(),{medir:F,parar:z,arrancar:R,dia:e=>{A=+!!e},bajar:e=>{M=e},onda(e,n,r){let i=b.foco*b.ojo/(n-b.horizonte);n<t.linea||i<b.cerca*.8||i>b.lejos||(P.set([(e-t.ancho/2)*i/b.foco,i,0,r],E*4),E=(E+1)%6)}}}let m;onmessage=async({data:e})=>{e.lienzo?await(m=f(e.lienzo,e.medidas,e=>postMessage(e)))||postMessage(`falla`):(await m)?.[e[0]](...e.slice(1))};let h=!1;try{h=!!self.requestAnimationFrame&&!!new OffscreenCanvas(1,1).getContext(`webgl2`,{failIfMajorPerformanceCaveat:!0})}catch{}postMessage(h?`puede`:`no`)})();