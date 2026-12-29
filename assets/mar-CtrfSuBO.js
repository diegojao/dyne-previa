var e=[[.24,-.97,.52,.4,.56],[-.5,-.87,.83,.25,.78],[.8,-.6,1.3,.115,.98],[-.96,-.28,1.9,.055,1.2],[.33,-.94,3.1,.026,1.6],[-.68,-.73,5.4,.011,2.2],[.93,-.37,8.7,.006,2.9],[-.2,-.98,13.1,.0035,3.6]],t=e=>{let t=(performance.timeOrigin+performance.now())/1e3-e.inicio;return{t:40+t,marea:1+.7*Math.exp(-.9*t)}},n=6,r=e=>e.toFixed(4),i=([e,t,n,i,a],o)=>`
  a = dot(q, vec2(${r(e)}, ${r(t)})) * ${r(n)} + uT * ${r(a)};
  e = exp(sin(a) - 1.) ${o?`* (1. - smoothstep(${r(.8/n)}, ${r(2.4/n)}, huella))`:``};
  h += ${r(i)} * ${o?`e`:`(e - ${r(.466)})`};
  g += vec2(${r(e)}, ${r(t)}) * (${r(i*n)} * e * cos(a));
  q -= vec2(${r(e)}, ${r(t)}) * (e * cos(a) * ${r(i*.55)});`,a=`#version 300 es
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
  ${e.slice(0,5).map(e=>i(e)).join(``)}
  h *= uMarea;
  P = vec3(x, h, z);
  vec2 s = vec2(.5 * uTam.x + uCam.x * x / z, uCam.z + uCam.x * (uCam.y - h) / z);
  gl_Position = vec4((s / uTam * vec2(2., -2.) + vec2(-1., 1.)) * z, (z / uZ.y * 1.8 - .95) * z, z);
}`,o=`#version 300 es
precision highp float;
in vec3 P;
uniform vec2 uTam, uZ;
uniform vec3 uCam;                 // foco, altura del ojo, horizonte (px)
uniform float uT, uMarea, uDpr, uDia, uSombra, uVista;
uniform vec3 uBajo, uAlto, uLuz, uHondo, uCresta, uSolC;
uniform vec2 uSol;                 // altura del centro y radio (px)
uniform vec4 uLogo;                // izquierda, base, ancho, alto (px del lienzo)
uniform float uLogoF;
uniform vec4 uOnda[${n}];      // x, z, edad, fuerza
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
  ${e.map((e,t)=>i(e,t>0)).join(``)}
  g *= uMarea;
  for (int i = 0; i < ${n}; i++) {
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
}`,s=[{en:0,uBajo:`#000a80`,uAlto:`#00023a`,uLuz:`#0a48ff`,uHondo:`#000122`,uCresta:`#0030d8`,uSolC:`#eae4d3`},{en:.42,uBajo:`#cfe0ff`,uAlto:`#2f74ff`,uLuz:`#5a5a4a`,uHondo:`#3d7dfb`,uCresta:`#7fb0ff`,uSolC:`#f1ead9`},{en:1,uBajo:`#f7f3ea`,uAlto:`#ece6d8`,uLuz:`#0a0a08`,uHondo:`#d8d0bd`,uCresta:`#26241f`,uSolC:`#dcd6c6`}].map(e=>Object.fromEntries(Object.entries(e).map(([e,t])=>[e,e===`en`?t:(e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255))(t)]))),c=Object.keys(s[0]).slice(1);async function l(e,t,n){let r=await u(e,t,n),i=`parar`;if(!r)return null;let a={medir:[t],dia:[!1],bajar:[t.scroll]};e.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),r.parar(),n(`falla`)}),e.addEventListener(`webglcontextrestored`,async()=>{r=await u(e,a.medir[0],n)??r;for(let e in a)r[e](...a[e]);r[i]()});let o=e=>(...t)=>r[e](...a[e]=t);return{medir:o(`medir`),dia:o(`dia`),bajar:o(`bajar`),onda:(...e)=>r.onda(...e),arrancar:()=>r[i=`arrancar`](),parar:()=>r[i=`parar`]()}}async function u(e,r,i){let l=e.getContext(`webgl2`,{alpha:!0,antialias:!0,powerPreference:`low-power`,failIfMajorPerformanceCaveat:!0});if(!l)return null;let u=(e,t)=>{let n=l.createShader(e);return l.shaderSource(n,t),l.compileShader(n),n},d=l.createProgram();l.attachShader(d,u(l.VERTEX_SHADER,a)),l.attachShader(d,u(l.FRAGMENT_SHADER,o)),l.linkProgram(d);let f=l.getExtension(`KHR_parallel_shader_compile`);for(;f&&!l.getProgramParameter(d,f.COMPLETION_STATUS_KHR);)await new Promise(requestAnimationFrame);if(!l.getProgramParameter(d,l.LINK_STATUS))return console.warn(`Mar sin WebGL:`,l.getProgramInfoLog(d),l.getAttachedShaders(d).map(e=>l.getShaderInfoLog(e)).join(``)),null;l.useProgram(d);let p={};for(let e=l.getProgramParameter(d,l.ACTIVE_UNIFORMS);e--;){let t=l.getActiveUniform(d,e).name;p[t.replace(`[0]`,``)]=l.getUniformLocation(d,t)}let m=Math.min(190,Math.ceil(r.ancho/7)),h=Math.min(420,Math.ceil(r.alto/2.6)),g=new Float32Array((m+1)*(h+1)*2),_=new Uint32Array(m*h*6);for(let e=0,t=0;e<=h;e++)for(let n=0;n<=m;n++)g[t++]=n/m*2-1,g[t++]=e/h;for(let e=0,t=0;e<h;e++)for(let n=0;n<m;n++){let r=e*(m+1)+n;_.set([r,r+1,r+m+1,r+1,r+m+2,r+m+1],t),t+=6}l.bindBuffer(l.ARRAY_BUFFER,l.createBuffer()),l.bufferData(l.ARRAY_BUFFER,g,l.STATIC_DRAW),l.bindBuffer(l.ELEMENT_ARRAY_BUFFER,l.createBuffer()),l.bufferData(l.ELEMENT_ARRAY_BUFFER,_,l.STATIC_DRAW),l.enableVertexAttribArray(0),l.bindAttribLocation(d,0,`p`),l.vertexAttribPointer(l.getAttribLocation(d,`p`),2,l.FLOAT,!1,0,0),l.enable(l.DEPTH_TEST),l.enable(l.SCISSOR_TEST),l.clearColor(0,0,0,0),l.bindTexture(l.TEXTURE_2D,l.createTexture()),l.pixelStorei(l.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),l.texImage2D(l.TEXTURE_2D,0,l.RGBA,l.RGBA,l.UNSIGNED_BYTE,function(e){let t=self.OffscreenCanvas?new OffscreenCanvas(1024,288):Object.assign(document.createElement(`canvas`),{width:1024,height:288}),n=t.getContext(`2d`);n.scale(1024/799.15,288/224.25),n.translate(-16.76,0),n.fillStyle=`#fff`;for(let t of e)n.fill(new Path2D(t));n.fillStyle=`#000`,n.fillRect(16.76,87,87.5,88);let r=n.createLinearGradient(23,2,111,99);return r.addColorStop(0,`#0055ff`),r.addColorStop(.55,`#4a86ff`),r.addColorStop(1,`#d9e5ff`),n.fillStyle=r,n.fillRect(16.76,0,87.5,87.5),t}(r.trazos)),l.generateMipmap(l.TEXTURE_2D),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MIN_FILTER,l.LINEAR_MIPMAP_LINEAR),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_S,l.CLAMP_TO_EDGE),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_T,l.CLAMP_TO_EDGE);let v=Math.min(1.5,Math.sqrt(28e5/(r.ancho*r.alto))),y,b=v,x=16,S=22,C=0,w=0,T=0,E=0,D=0,O=0,k=0,A=0,j=r.scroll,M=!1,N=new Float32Array(24);function P(t){var n,i,a;t&&(r=t),y=(n=r,i=520+n.ancho*.26,a=n.linea-i*2.3/21,{foco:i,ojo:2.3,lejos:21,horizonte:a,cerca:i*2.3/(n.alto-a+320)}),e.width=Math.round(r.ancho*b),e.height=Math.round(r.alto*b),l.viewport(0,0,e.width,e.height)}function F(a){D=requestAnimationFrame(F);let o=Math.min((a-E)/1e3,.05);if(!(E&&a-E<12)){if(E){let e=Math.min(150,a-E);x+=(e-x)*.08,A=Math.max(0,A+Math.min(12,(e-S)/6))}if(E=a,A>45){if(A=0,C&&x>C*.85&&x<75)b=v,S=80,P();else if(b>.6)C=x,b=Math.max(.6,b*.7),P();else if(x>100){L(),i(`falla`),M=!1,w=setTimeout(I,12e3);return}}O=Math.max(0,Math.min(1,O+Math.sign(k-O)*o/(k?2.8:1.3)));for(let e=0;e<n;e++)N[e*4+3]>0&&(N[e*4+2]+=o)>4&&(N[e*4+3]=0);(function(){let n=O,i=n<s[1].en?0:1,a=s[i],o=s[i+1],u=(n-a.en)/(o.en-a.en);for(let e of c)l.uniform3f(p[e],...a[e].map((t,n)=>t+(o[e][n]-t)*u));let{t:d,marea:f}=t(r),m=r.logo.base-Math.max(0,j);l.uniform2f(p.uTam,r.ancho,r.alto),l.uniform1f(p.uVista,r.vista-r.arriba),l.uniform2f(p.uZ,y.cerca,y.lejos),l.uniform3f(p.uCam,y.foco,y.ojo,y.horizonte),l.uniform1f(p.uT,d),l.uniform1f(p.uMarea,f),l.uniform1f(p.uDpr,b),l.uniform1f(p.uDia,Math.max(0,n*1.8-.8)),l.uniform1f(p.uSombra,Math.min(1,.62+n*1.6)),l.uniform2f(p.uSol,-r.sol*1.12*(1-Math.min(1,O*1.077))**3,r.sol),l.uniform4f(p.uLogo,r.logo.x,m,r.logo.ancho,r.logo.alto),l.uniform1f(p.uLogoF,+(m>-r.logo.alto)),l.uniform4fv(p.uOnda,N);let h=Math.max(0,j-r.suelta)-r.arriba,g=Math.min(r.alto,h+r.vista+300);l.scissor(0,Math.floor((r.alto-g)*b),e.width,Math.ceil((g-Math.max(0,h-300))*b)),l.clear(l.COLOR_BUFFER_BIT|l.DEPTH_BUFFER_BIT),l.drawElements(l.TRIANGLES,_.length,l.UNSIGNED_INT,0)})(),M||=(i(`listo`),!0)}}function I(){clearTimeout(w),D||=requestAnimationFrame(F)}function L(){clearTimeout(w),cancelAnimationFrame(D),D=E=0}return P(),{medir:P,parar:L,arrancar:I,dia:e=>{k=+!!e},bajar:e=>{j=e},onda(e,t,i){let a=y.foco*y.ojo/(t-y.horizonte);t<r.linea||a<y.cerca*.8||a>y.lejos||(N.set([(e-r.ancho/2)*a/y.foco,a,0,i],T*4),T=(T+1)%n)}}}export{l as crearMar};