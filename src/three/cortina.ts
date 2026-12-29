import * as T from 'three'
import { RUIDO } from './marmore'
/** Cortina de veludo presa à câmera. Pregas, peso e brilho são calculados na placa de vídeo. */
const DIST = 3
const FORMA = /* glsl */ `
uniform float abre,t,lado,meia,alto,pregas;
float dobraC(float u){float a=u*6.2832*pregas;return sin(a+sin(a*.37+lado)*1.1)*.72+sin(a*2.3+1.7*lado)*.2;}
vec3 forma(vec2 q){float u=q.x,v=q.y;
#ifdef SANEFA
  float n=pregas,c=fract(u*n),k=1.-4.*(c-.5)*(c-.5);float h=alto*(.13+.15*k);
  float f=sin((v*.95+(1.-k)*.42)*30.)*.5+.5;float x=mix(-meia-.1,meia+.1,u);
  return vec3(x,alto*.5+.06-h*(1.-v)+abre*alto*.55,.30+k*.10+f*.05*smoothstep(1.,.75,v));
#else
  float o=clamp(abre*1.18-.18*(1.-v)*(1.-.35*v),0.,1.);o=o*o*(3.-2.*o);
  float larg=meia+.17,x=meia+.1-u*larg*(1.-.86*o)+o*larg*.2;
  float amp=mix(.055,.12,o)*(.72+.28*(1.-v));
  float vento=sin(u*7.+t*.8+v*2.)*.012+sin(t*.5+u*3.)*.01;float puxa=sin(clamp(abre,0.,1.)*3.1416);
  return vec3(lado*(x+puxa*.10*sin(v*3.+u*4.)*(1.-v)),mix(-alto*.5-.05,alto*.5+.1,v)+puxa*.03*(1.-v)*sin(u*20.),dobraC(u)*amp+vento*(1.-v)+puxa*.1*(1.-v));
#endif
}`
const VERT = `varying vec3 vN,vP;varying vec2 vU;varying float vF;${FORMA}
void main(){vec2 q=uv;vec3 p=forma(q);float e=.0012;vec3 a=forma(q+vec2(e,0.))-forma(q-vec2(e,0.)),b=forma(q+vec2(0.,e))-forma(q-vec2(0.,e));
vN=normalize(cross(a,b));if(vN.z<0.)vN=-vN;vU=q;vP=p;
#ifdef SANEFA
vF=.6;
#else
vF=dobraC(q.x)*.5+.5;
#endif
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`
const FRAG = `varying vec3 vN,vP;varying vec2 vU;varying float vF;uniform float meia,alto,pregas,luz;${RUIDO}
void main(){vec3 N=normalize(vN),V=normalize(vec3(0.,0.,3.)-vP);
 // Fibras do veludo
 float fi=r3(vec3(vP.xy*vec2(420.,120.),1.))*.5+r3(vec3(vP.xy*vec2(90.,24.),4.))*.5;N=normalize(N+vec3((fi-.5)*.22,0.,0.));
 vec3 Lp=vec3(-.35,alto*.75,2.1)-vP;vec3 L=normalize(Lp);float dif=max(0.,dot(N,L));vec3 R=normalize(vec3(1.4,-.6,1.2)-vP);
 vec2 f=vP.xy/vec2(max(meia*.95,.75),alto*.62);float foco=exp(-dot(f-vec2(0.,.08),f-vec2(0.,.08))*1.15);
 float borda=pow(1.-max(0.,dot(N,V)),2.4);float oc=mix(.16,1.,smoothstep(.05,.85,vF));
 vec3 base=vec3(.19,.008,.018),brilho=vec3(.70,.075,.09);
 vec3 c=base*(dif*1.35+.07)+brilho*borda*(.30+.5*dif)*.55+base*max(0.,dot(N,R))*.22;c*=.78+.44*fi;c*=oc*(.10+1.25*foco);
 // Galão e franja dourados
 #ifdef SANEFA
 float v=1.-vU.y;float faixaG=smoothstep(.80,.815,v)*(1.-smoothstep(.855,.87,v));float fr=smoothstep(.87,.88,v);
 float fio=pow(abs(sin(vP.x*150.)),.7);
 #else
 float v=1.-vU.y;float faixaG=smoothstep(.915,.92,v)*(1.-smoothstep(.945,.95,v));float fr=smoothstep(.95,.955,v);float fio=pow(abs(sin(vU.x*pregas*34.)),.7);
 #endif
 vec3 ouro=vec3(.72,.40,.12)*(dif*1.1+.1+borda*.5)*(.10+1.2*foco);
 c=mix(c,ouro*(.55+.6*r3(vec3(vP.xy*160.,2.))),faixaG);c=mix(c,ouro*(.15+.95*fio),fr);
 gl_FragColor=vec4(c*luz,1.);}`
export function criarCortina() {
  const grupo = new T.Group(); grupo.position.z = -DIST; const comum = { abre: { value: 0 }, t: { value: 0 }, meia: { value: 2 }, alto: { value: 2 }, luz: { value: 1 } }
  const pregas = { value: 11 }, festoes = { value: 5 }
  const pano = (lado: number) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1, 300, 40), new T.ShaderMaterial({ uniforms: { ...comum, pregas, lado: { value: lado } }, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide })); m.frustumCulled = false; return m }
  const sanefa = new T.Mesh(new T.PlaneGeometry(1, 1, 220, 60), new T.ShaderMaterial({ defines: { SANEFA: 1 }, uniforms: { ...comum, pregas: festoes, lado: { value: 1 } }, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide })); sanefa.frustumCulled = false
  grupo.add(pano(-1), pano(1), sanefa)
  return {
    grupo, medida(fov: number, asp: number) { const h = 2 * DIST * Math.tan((fov * Math.PI) / 360); comum.alto.value = h * 1.02; comum.meia.value = (h * asp) / 2; pregas.value = Math.max(5, Math.round(comum.meia.value * 6)); festoes.value = asp < 0.8 ? 2 : asp < 1.3 ? 3 : 5 },
    atualizar(t: number, abre: number) { comum.t.value = t; comum.abre.value = abre; grupo.visible = abre < 1 },
  }
}
