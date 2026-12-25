// Stockholm study, part 2: the shaders.
window.ST = window.ST || {};
{
const FULL = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,.99999,1);}`;
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DShadow;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 skyUV(vec3 d){float el=asin(clamp(d.y,0.,1.));return vec2(atan(d.x,d.z)/(2.*PI)+.5,sqrt(el/(PI*.5))*.98+.01);}
`;
// ---------- everything the world shares ----------
const WORLD = `
uniform vec3 uCam,uKey,uKeyC,uSun,uSunC;uniform float uT,uExp,uNight,uDusk,uSnow,uLeaf,uFog,uMist,uCover,uWet;uniform vec4 uPlan;uniform vec2 uPlanDir;
uniform sampler2D tS,tN;
uniform mat4 uShM;uniform sampler2DShadow tSh;uniform float uShTexel,uShOn;
uniform sampler2D tG,tL;uniform vec4 uG; // height and lamp light seen from above: centre x,z and half size
vec3 skyL(vec3 d,float l){return textureLod(tS,skyUV(d),l).rgb;}
vec3 amb(vec3 n){vec3 d=normalize(n+vec3(0,.55,0));vec3 a=textureLod(tS,vec2(atan(d.x,d.z)/(2.*PI)+.5,.70),5.).rgb,b=textureLod(tS,vec2(atan(d.x,d.z)/(2.*PI)+.5,.28),4.).rgb;vec3 c=mix(b,a,sat(n.y*.5+.5));return mix(c,vec3(dot(c,vec3(.3,.55,.15))),uCover*.35)*2.6;}
// Air: blue goes first, the haze takes the colour of the sky behind it, and mist lies on the water.
vec3 fog(vec3 c,vec3 p){vec3 v=p-uCam;float t=length(v);vec3 d=v/max(t,.001);
 float h0=max(uCam.y,0.),h1=max(p.y,0.),H=26.,dh=h1-h0,m=abs(dh)<.5?exp(-h0/H):(exp(-h0/H)-exp(-h1/H))*H/dh;
 float k=uFog*t,ms=uMist*t*m;vec3 ext=exp(-k*vec3(.72,1.,1.42)-ms);
 vec3 f=skyL(normalize(vec3(d.x,.045,d.z)),1.5);f=mix(f,vec3(dot(f,vec3(.3,.55,.15)))*vec3(.97,1.,1.05),.25*sat(ms));
 return c*ext+f*(1.-ext);}
float plan(vec3 p){return uPlan.w<.001?0.:max(sat((uPlan.x-dot(p.xz,uPlanDir))/uPlan.y),smoothstep(0.,.6,uPlan.z)*smoothstep(600.,1100.,distance(p.xz,uCam.xz)));}
const vec3 INK=vec3(.012,.040,.105),LINE=vec3(.62,.80,1.);
float shadow(vec3 p,vec3 n){if(uShOn<.5)return 1.;vec4 q=uShM*vec4(p+n*uShTexel*1.6,1.);vec3 s=q.xyz*.5+.5;if(any(greaterThan(abs(s-.5),vec3(.499))))return 1.;
#ifdef LITE
 return texture(tSh,s);
#else
 vec2 e=1./vec2(textureSize(tSh,0));float a=ign(gl_FragCoord.xy)*6.283,r=0.;vec2 u=vec2(cos(a),sin(a));for(int i=0;i<6;i++){float k=(float(i)+.5)/6.;vec2 o=u*sqrt(k)*1.9;r+=texture(tSh,vec3(s.xy+o*e,s.z));u=mat2(-.737,.675,-.675,-.737)*u;}return r/6.;
#endif
}
`;
// ---------- sky lookup: single scattering with ozone (the same air as over Cofete) ----------
const SKY = HEAD + `
out vec4 o;uniform vec3 uSun,uMoon;uniform float uNight,uCover;
const float R=6371e3,A=6471e3;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6),bO=vec3(.65e-6,1.88e-6,.085e-6);
vec2 rs(vec3 p,vec3 d,float r){float b=dot(p,d),c=dot(p,p)-r*r,q=b*b-c;return q<0.?vec2(1e9,-1e9):vec2(-b-sqrt(q),-b+sqrt(q));}
vec3 dens(float h){return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25e3)/15e3));}
void main(){
 vec2 uv=gl_FragCoord.xy/vec2(256,128);float az=(uv.x-.5)*2.*PI,v=sat((uv.y-.01)/.98),el=v*v*PI*.5;
 vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el)),p=vec3(0,R+60.,0);
 float L=rs(p,d,A).y,ds=L/20.;vec3 od=vec3(0),sR=vec3(0),sM=vec3(0),sB=vec3(0);float mie=3.2e-6;
 for(int i=0;i<20;i++){vec3 q=p+d*ds*(float(i)+.5);vec3 k=dens(length(q)-R)*ds;od+=k;
  vec2 pl=rs(q,uSun,R);if(pl.x>0.&&pl.x<1e8){sB+=k.x*exp(-(bR*od.x*.38+bO*od.z))*vec3(.62,.40,.34)*.16*smoothstep(-.07,-.005,uSun.y);continue;}
  float l=rs(q,uSun,A).y/8.;vec3 lo=vec3(0);for(int j=0;j<8;j++)lo+=dens(length(q+uSun*l*(float(j)+.5))-R)*l;
  vec3 t=exp(-(bR*(od.x+lo.x)+mie*1.1*(od.y+lo.y)+bO*(od.z+lo.z)));sR+=t*k.x;sM+=t*k.y;sB+=k.x*exp(-(bR*(od.x*.38+lo.x*.55)+mie*.5*(od.y+lo.y)+bO*(od.z+lo.z)));}
 float mu=dot(d,uSun),g=.78,g2=g*g;
 vec3 c=22.*(sR*bR*.0597*(1.+mu*mu)+sM*mie*.1194*((1.-g2)*(1.+mu*mu))/((2.+g2)*pow(1.+g2-2.*g*mu,1.5)));
 c+=22.*sB*bR*.062;
 float tow=sat(.5+.5*dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5))),lowd=pow(1.-d.y,3.);
 float low=1.-smoothstep(.02,.30,uSun.y);float ls=low*smoothstep(-.10,0.,uSun.y);c*=mix(vec3(1.),vec3(1.17,.85,.72),ls*tow*lowd);
 c*=mix(vec3(1.),vec3(.80,1.02,1.34),ls*(1.-lowd)*.85);
 // away from a low sun the horizon is rose and lavender, never yellow
 {float a=ls*(1.-smoothstep(.25,.75,tow))*lowd;float q=dot(c,vec3(.25,.6,.15));c=mix(c,q*vec3(1.22,.90,1.10),a*.88);}
 // The blue hour: light that has crossed the ozone twice, strongest when the sun stands four to eight degrees down
 float bl=smoothstep(.02,-.055,uSun.y)*smoothstep(-.24,-.10,uSun.y);float ly=dot(c,vec3(.25,.6,.15));
 c=mix(c,ly*vec3(.42,.92,2.35),bl*.88*(1.-tow*tow*lowd*.92))+vec3(.0085,.0215,.060)*bl*mix(1.,.55,lowd*tow);
 // The belt of Venus: pink above the earth's shadow, opposite the low sun
 float be=(el-.17)/.12;float anti=sat(.5-.5*dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5))),belt=exp(-be*be)*anti*smoothstep(-.10,-.015,uSun.y)*smoothstep(.10,.01,uSun.y);
 c+=vec3(.110,.046,.070)*belt*.42;
 float hz=pow(1.-d.y,5.),mm=max(dot(d,uMoon),0.);
 c+=(vec3(.0026,.0050,.0135)+vec3(.0052,.0080,.0140)*hz+vec3(.012,.016,.024)*(pow(mm,6.)*.5+pow(mm,60.)))*uNight;
 float y=dot(c,vec3(.25,.6,.15));c=mix(c,vec3(.86,.95,1.02)*y*mix(.55,.8,hz),smoothstep(.7,1.,uCover)*.8);
 o=vec4(max(c,0.),1);}`;
// ---------- clouds: marched into a small window that turns with the camera, and gathered over time ----------
const CLOUD = HEAD + `
out vec4 o;uniform vec2 uRes;uniform vec4 uWin,uWin0;uniform float uT,uFrame,uMix,uCover,uStreak,uNight,uHigh;uniform vec3 uKey,uKeyC,uHighC;uniform sampler2D tS,tH;uniform sampler3D tV;uniform vec2 uWind;
const float C0=1.7,C1=2.75;
float cloud(vec3 p,bool fine){float y=(p.y-C0)/(C1-C0);if(y<0.||y>1.)return 0.;
 vec2 w=uWind,s=vec2(dot(p.xz,w),dot(p.xz,vec2(-w.y,w.x)));s.x=s.x/mix(1.,3.4,uStreak)+uT*.0035;vec3 q=vec3(s.x,p.y,s.y);
 float n=texture(tV,q*vec3(.115,.16,.105)).r*.70+.30*texture(tV,q*vec3(.33,.40,.33)+.3).r;
 float big=texture(tV,vec3(s*.021,.37)).r;
 float sh=smoothstep(0.,.18,y)*smoothstep(1.,.30,y),d=n-(1.-uCover*.92*mix(.72,1.28,smoothstep(.32,.62,big)))*.86-(1.-sh)*.20;
 if(d<=0.)return 0.;if(fine)d-=.13*texture(tV,q*vec3(.9,1.1,.9)).g*(1.-sat(d*2.4));return sat(d*5.2);}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;float el=uv.y*uv.y*uWin.z,az=uWin.x+(uv.x-.5)*uWin.y;vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));
 float j=fract(ign(gl_FragCoord.xy)+uFrame*.61803399);vec3 c=vec3(0);float T=1.,R=6371.;
 vec3 up=textureLod(tS,vec2(.5,.75),5.).rgb*2.4,hzn=textureLod(tS,skyUV(vec3(d.x,.05,d.z)),2.).rgb;float mu=dot(d,uKey);
 if(uCover>.01&&d.y>.003){ // the layer bends down to the horizon with the earth
  float b=R*d.y,a0=-b+sqrt(b*b+2.*R*C0+C0*C0),a1=-b+sqrt(b*b+2.*R*C1+C1*C1);a1=min(a1,a0+9.);
  const int N=14;float ds=(a1-a0)/float(N),x=a0+ds*j,wd=0.;float ph=.62*(1.-.5)/pow(1.5-1.414*mu,1.5)*.42+.30+.10*(1.-mu);
  for(int i=0;i<N;i++){vec3 p=d*x;p.y=length(vec3(p.x,p.y+R,p.z))-R;float k=cloud(p,true);
   if(k>0.){vec3 l=normalize(uKey+vec3(0,.06,0));float s=cloud(p+l*.10,false)*.12+cloud(p+l*.32,false)*.30+cloud(p+l*.85,false)*.6;
    float be=exp(-s*6.5)*.78+exp(-s*1.5)*.22,y=(p.y-C0)/(C1-C0);
    // a low sun lights the undersides
    float under=mix(1.,1.35-.7*y,smoothstep(.22,.0,uKey.y));
    vec3 q=uHighC*be*ph*1.55*under+up*mix(.42,.95,y);float e=1.-exp(-k*ds*7.5);c+=T*e*q;wd+=T*e*x;T*=1.-e;if(T<.02)break;}
   x+=ds;}
  float al=1.-T;if(al>.001){float dd=wd/al,f=exp(-dd*.030);c=mix(hzn*al,c,f);float far=smoothstep(95.,38.,dd);c*=far;T=1.-al*far;}}
 if(uHigh>.01&&d.y>.02){ // high ice cloud: a thin combed sheet
  float a=7.5/(d.y+.06);vec2 p=d.xz*a,w=normalize(uWind+vec2(.35,-.2)),q=vec2(dot(p,w)*.16+uT*.0009,dot(p,vec2(-w.y,w.x)));
  float n=texture(tV,vec3(q*vec2(.10,.085),.1)).r,m=texture(tV,vec3(q*vec2(.35,.42)+n*.5,.6)).r,k=smoothstep(.47,.86,n*.72+m*.36)*uHigh*smoothstep(.02,.12,d.y);
  vec3 q2=uHighC*(.20+.5*pow(sat(mu),6.))+up*.45;c+=T*k*.62*q2;T*=1.-k*.55;}
 vec4 now=vec4(c,T);
 // the same direction in the window of the last frame
 vec2 pv=vec2(mod(az-uWin0.x+PI,2.*PI)-PI,0);pv=vec2(pv.x/uWin0.y+.5,uv.y);vec4 was=texture(tH,pv);
 float k=(pv.x<.002||pv.x>.998)?1.:uMix;o=mix(was,now,k);}`;
// ---------- geometry ----------
const GEOV = `#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aUV;layout(location=3) in uvec2 aS;layout(location=4) in vec4 aE;
layout(location=5) in vec4 iP;layout(location=6) in vec4 iR; // instance: x,y,z,height | sin,cos,seed,lean
uniform mat4 uVP,uM;uniform float uInst,uT,uLeaf,uWind,uGrow,uGrowOn;uniform highp sampler2D tY;
out vec3 vP,vN;out vec2 vUV,vE;flat out int vS;flat out float vR,vEk;out float vA,vI;
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
void main(){
 vec3 p=aP,n=aN.xyz;float sd=float(aS.y)/65536.;vS=int(aS.x);vR=sd;vI=0.;
 if(uInst>.5){
  vI=iR.z;float kd=texelFetch(tY,ivec2(0,vS),0).w;
  if(kd>2.5&&kd<3.5&&fract(sd*7.31+iR.z*3.7)>uLeaf){gl_Position=vec4(2,2,2,1);return;}
  p*=iP.w;p.x+=p.y*p.y/iP.w*iR.w;
  float g=uT*1.1+iP.x*.05+iP.z*.04;p.xz+=vec2(sin(g)+.4*sin(g*2.7+sd*9.),cos(g*.8)*.6)*aE.w*uWind*iP.w*.012+aE.w*uWind*.03*vec2(sin(uT*3.1+sd*60.),cos(uT*2.7+sd*40.));
  p=vec3(p.x*iR.y+p.z*iR.x,p.y,-p.x*iR.x+p.z*iR.y)+iP.xyz;n=vec3(n.x*iR.y+n.z*iR.x,n.y,-n.x*iR.x+n.z*iR.y);vR=fract(sd+iR.z);
 }
 
 vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*n;vUV=aUV;vE=aE.xy;vEk=aE.z;vA=aN.w;
 gl_Position=uVP*w;
}`;
const GEOF = HEAD + `
in vec3 vP,vN;in vec2 vUV,vE;flat in int vS;flat in float vR,vEk;in float vA,vI;out vec4 o;
uniform highp sampler2D tY;uniform float uClip,uLit,uGrow,uGrowOn;
` + WORLD + `
struct Mat{vec3 a;vec3 n;float rough,F0,ao,sh;vec3 e;float line;float gloss;};
vec4 Y(int i){return texelFetch(tY,ivec2(i,vS),0);}
float bx(vec2 q,vec2 h){vec2 d=abs(q)-h;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float op(vec2 q,vec2 h,float arch){float d=bx(q,h);if(arch>.01){float r=h.x/max(arch,.3),cy=h.y-h.x*arch;float dc=length(vec2(q.x,q.y-(h.y-r)))-r;if(q.y>cy)d=max(d,dc);}return d;}
vec3 lines(vec3 v){return v;}
float brick(vec2 u,float px,out float id){vec2 s=vec2(.26,.085);float r=floor(u.y/s.y);u.x+=mod(r,2.)*s.x*.5;vec2 f=fract(u/s),i=floor(u/s);id=h21(i);float m=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y);float k=smoothstep(.004-px*.5,.009+px*.6,m);return mix(k,.86,smoothstep(.02,.07,px));}
void main(){
 if(uClip>.5&&vP.y<-.05)discard;float cut=1e3;if(uGrowOn>.5){cut=uGrow*40.+2.6-vP.y;if(cut<0.)discard;}
 vec3 N=normalize(vN),V=normalize(uCam-vP);if(!gl_FrontFacing&&dot(N,V)<0.)N=-N;
 vec4 y0=Y(0),y1=Y(1);int kind=int(y0.w+.5);float dist=length(uCam-vP);
 Mat m;m.a=y0.rgb;m.n=N;m.rough=y1.w;m.F0=.04;m.ao=vA;m.sh=1.;m.e=vec3(0);m.line=0.;m.gloss=0.;
 vec2 fw=fwidth(vUV);float px=max(max(fw.x,fw.y),1e-4);vec4 y6=Y(6),y7=Y(7),y5=Y(5);float tex=floor(y7.w/100.+.001),power=y7.w-tex*100.;float metal=y6.z,snowK=y6.w;
 vec4 nz=texture(tN,vec2(dot(vP.xz,vec2(.71,.70)),vP.y)*.045+vR);
 float lamps=1.;float wallish=smoothstep(.5,.2,abs(N.y));
 if(kind==1||kind==7){ // walls with windows, and curtain walls
  vec4 y2=Y(2),y3=Y(3),y4=Y(4);float bay=y2.x,fl=y2.y,base=y6.x,gr=y6.y;
  vec3 T=normalize(cross(vec3(0,1,0),N)+vec3(1e-4,0,0)),B=vec3(0,1,0);vec3 vt=vec3(dot(V,T),dot(V,B),max(dot(V,N),.12)),lt=vec3(dot(uKey,T),dot(uKey,B),max(dot(uKey,N),.02));
  bool g=vUV.y<base;float fh=g?base:fl,fy=g?vUV.y:mod(vUV.y-base,fl),fid=g?-1.:floor((vUV.y-base)/fl),cx=floor(vUV.x/bay);
  vec2 q=vec2(vUV.x-(cx+.5)*bay,fy),h=y2.zw*.5;float sill=y3.x,arch=y5.x,sw=y5.y;float shop=0.;
  if(g){sill=min(sill+.25,base*.4);if(gr>2.5){h=vec2(bay*.36,base*.37);sill=.55;arch=.35;shop=1.;}else if(gr>1.5){h=vec2(min(bay*.30,1.15),base*.40);sill=.12;arch=1.;}h.y=min(h.y,(base-sill-.2)*.5);}
  q.y-=sill+h.y;float d=op(q,h,arch);
  if(g&&gr<.5)d=1e3;
  float cov=sat(.5-d/px);
  float idh=h21(vec2(cx,fid)+vR*517.),id2=fract(idh*17.7),id3=fract(idh*91.3);
  // --- wall ---
  vec3 a=m.a;float big=texture(tN,vUV*.021+vR).r;
  if(tex==1.)a*=.86+.28*big*(.7+.6*nz.r);
  if(tex==2.){float bi;float k=brick(vUV,px,bi);a*=mix(.62,1.,k)*(.78+.44*mix(bi,.5,smoothstep(.03,.12,px)))*(.80+.4*big);}
  if(tex==3.){vec2 s=vec2(1.1,.46),u=vUV;float r=floor(u.y/s.y);u.x+=mod(r,2.)*.55;vec2 f=fract(u/s);float e=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y);a*=mix(.62,1.,smoothstep(.0,.03+px,e))*(.85+.3*h21(floor(u/s)));}
  if(tex==4.){float f=fract(vUV.x/.22);a*=mix(.7,1.,smoothstep(0.,.12+px*3.,min(f,1.-f)))*(.88+.24*h11(floor(vUV.x/.22)+vR*99.));}
  // rain marks under the sills, soot near the street
  a*=1.-.16*smoothstep(.0,-1.4,q.y+h.y)*step(q.y,-h.y)*smoothstep(h.x,h.x*.6,abs(q.x))*nz.g;
  a*=mix(.80,1.,smoothstep(.0,2.2,vUV.y));
  vec3 tr=y1.rgb;float tm=0.;
  if(sw>.001&&d<1e2){tm=sat(.5-(d-sw)/px);float sl=step(abs(q.x),h.x+sw*1.6)*step(abs(q.y+h.y+.09),.10);tm=max(tm,sl);
   if(y5.z>.5&&!g){float py=q.y-h.y-.30;float tri=max(abs(q.x)*.42+py-.42,-py);if(y5.z>1.5&&mod(fid,2.)<.5)tri=max(abs(q.x)-h.x-.25,abs(py-.05)-.12);tm=max(tm,sat(.5-tri/px)*step(fid,1.5));}}
  float bd=y5.w;if(bd>.001){float e=g?base-vUV.y:fy;if(!g||gr>.5)tm=max(tm,sat(.5-(abs(e)-bd)/px)*(fid<.5?1.:.55));}
  a=mix(a,tr*(.88+.2*big),tm);
  float shade=1.-.30*sat(.5-(abs(d-sw-.05)-.05)/px)*step(q.y,0.)*(1.-tm); // small shadow under the trim
  m.a=a*shade;
  // --- window ---
  if(cov>.001){float r=y3.y;if(shop>.5)r*=1.6;vec2 g2=q-vt.xy/vt.z*r;
#ifdef LITE
   g2=q;
#endif
   float dg=op(g2,h,arch);float lit=step(h21(vec2(cx*1.7,fid*3.1)+vR*91.),y3.z*(g?1.35:1.))*uLit;
   if(dg>0.){ // the reveal
    vec3 rn=abs(g2.x)/h.x>abs(g2.y)/h.y?-sign(g2.x)*T:vec3(0,-sign(g2.y),0);float up=rn.y>.5?1.:0.;
    vec3 ra=mix(a,tr,.5)*mix(.55,1.,up);m.a=mix(m.a,ra,cov);m.n=normalize(mix(N,rn,.85*cov));m.ao*=mix(1.,.55,cov);m.e+=cov*lit*y3.w*vec3(1.,.55,.22)*.10;
   }else{
    float ew=.075,e=-dg;float bar=sat(.5-(e-ew)/px);int pn=int(y4.w+.5);float bw=.028;
    if(shop<.5&&kind==1){if(pn==1){bar=max(bar,sat(.5-(abs(g2.x)-bw)/px));bar=max(bar,sat(.5-(abs(g2.y-h.y*.36)-bw)/px));}
     if(pn==2){vec2 c=abs(fract(vec2(g2.x/(h.x),g2.y/(h.y*.667))+vec2(0.,.5))-.0);bar=max(bar,sat(.5-(abs(g2.x)-bw)/px));bar=max(bar,sat(.5-(min(abs(g2.y-h.y*.34),abs(g2.y+h.y*.34))-bw)/px));}
     if(pn==3){float s=h.x*2./3.;bar=max(bar,sat(.5-(abs(mod(g2.x+h.x,s)-s*.5)-.5*s+bw)*-1./px)*step(e,99.)*step(ew,e));}}
    if(shop>.5){bar=max(bar,sat(.5-(abs(g2.x-h.x*.36)-.04)/px));bar=max(bar,sat(.5-(abs(g2.y-h.y*.52)-.05)/px));}
    // glass: dark room, curtains, lamp light, and the sky in the pane
    float sh=1.;
#ifndef LITE
    vec2 ql=g2+lt.xy/lt.z*r;sh=smoothstep(.05,-.05,op(ql,h,arch));
#endif
    float cur=smoothstep(h.x*(.30+.5*id2),h.x*(.42+.5*id2),abs(g2.x))*step(.35,id3);float bl=step(h.y*(.2+id3*.7),g2.y)*step(id2,.28);cur=max(cur,bl);
    vec3 room=mix(vec3(.010,.012,.014),vec3(.16,.145,.12)*(.7+.3*sin(g2.x*42.)*step(px,.05)),cur*.8);
    vec3 warm=mix(vec3(1.,.40,.11),vec3(1.,.62,.29),id2);if(id3>.975)warm=vec3(.45,.65,1.);
    float lamp=(.45+.55*smoothstep(-h.y,h.y,g2.y))*(.55+.9*id3)*mix(1.,.62,cur);float star=0.;
    // a paper star or a candle arch in some windows, as every winter in Sweden
    if(uSnow>.05&&idh>.55&&!g){float cd=length(vec2(g2.x,(g2.y+h.y*.72)*2.2))-h.x*.55;star=smoothstep(.10,.0,abs(cd))*step(-h.y*.80,g2.y)*uSnow;}
    vec3 gn=normalize(N+T*(id2-.5)*.035+B*(id3-.5)*.03);vec3 R=reflect(-V,gn);float ndv=sat(dot(gn,V)),F=.05+.95*pow(1.-ndv,5.);if(kind==7)F=max(F,.22);
    vec3 rc=skyL(vec3(R.x,abs(R.y)*step(0.,R.y)+.02,R.z),kind==7?1.:2.);if(R.y<0.)rc*=.45;
    float open=textureLod(tG,((vP+R*26.).xz-uG.xy)/uG.z*.5+.5,1.).r;rc*=mix(1.,.28,smoothstep(0.,10.,open-(vP.y+R.y*26.)));
    vec3 gl=room*(amb(N)*.8+uKeyC*sat(dot(N,uKey))*sh*.6)+rc*F*1.15;gl+=(warm*lamp*lit*1.5+vec3(1.,.62,.28)*star*2.2*uLit)*y3.w;
    vec3 fr=y4.rgb;m.a=mix(m.a,mix(vec3(0),fr,bar),cov);m.e+=gl*cov*(1.-bar)+fr*bar*cov*lit*.12*warm;m.sh=mix(1.,sh,cov);m.ao*=mix(1.,.8,cov*bar);
    m.gloss=cov*(1.-bar);}
  }
  float far=smoothstep(.35,1.1,px/max(h.x,.2));m.line=max(sat(1.4-abs(d)/px)*(1.-far),sat(1.2-abs(g?base-vUV.y:fy)/px)*.5*(1.-far));
  if(power>.01)m.e+=m.a*y7.rgb*power*uLit*exp(-max(vP.y-1.,0.)*.055)*(.6+.4*pow(abs(cos(vUV.x/bay*PI)),4.));
 }else if(kind==2||kind==9){ // standing seams or clay tiles
  float s=kind==2?.62:.30,f=abs(fract(vUV.x/s)-.5)*s,k=smoothstep(.035+px*.7,.0,f)*smoothstep(.5,.12,px);
  float r=h21(vec2(floor(vUV.x/s),floor(vUV.y/(kind==2?2.4:.34))));m.a*=(.80+.4*nz.r)*(.90+.2*r);
  if(kind==9){float t=fract(vUV.y/.34);m.a*=mix(1.,mix(.6,1.08,t),smoothstep(.2,.05,px));}
  m.a*=1.-.35*k;vec3 T=normalize(cross(vec3(0,1,0),N)+1e-4);m.n=normalize(N+T*k*.35*(fract(vUV.x/s)>.5?1.:-1.));m.line=k*.5;m.F0=.08;
  if(metal>.5){ // old copper: verdigris runs down in streaks
   float st=texture(tN,vec2(vUV.x*.11+vR,vUV.y*.018)).r;m.a*=mix(vec3(1.),vec3(.50,.42,.36),smoothstep(.55,.85,st)*.8);}
 }else if(kind==3){ // leaves
  float u=fract(vR*13.7);vec3 g=m.a*(.72+.6*u);
  g*=mix(vec3(1.),vec3(1.12,.97,.86),sin(vI*40.)*.5+.5);m.a=g;
  m.gloss=-1.;m.rough=.7;
 }else if(kind==4){ // granite and gneiss, ground smooth by the ice
  vec3 w=abs(N);vec2 u=w.y>.6?vP.xz:(w.x>w.z?vP.zy:vP.xy);vec4 a=texture(tN,u*.055),b=texture(tN,u*.31),c=texture(tN,u*vec2(.017,.05)+.4);
  float cr=smoothstep(.10,.02,abs(c.r-.5))*smoothstep(.4,.7,a.r);m.a*=(.62+.55*a.r+.32*(b.r-.5));m.a=mix(m.a,y1.rgb,smoothstep(.52,.74,a.g*.5+c.r*.6)*.7);m.a*=1.-.5*cr;
  float wet=smoothstep(1.1,.15,vP.y+(b.r-.5)*.5);m.a*=mix(1.,.38,wet);m.a=mix(m.a,vec3(.42,.36,.30),smoothstep(.45,.15,abs(vP.y-1.35-(b.r-.5)*.5))*.35*step(.0,y5.w));m.rough=mix(m.rough,.35,wet);
  vec3 bn=vec3(b.b-.5,0,b.a-.5);m.n=normalize(N+bn*.55/(1.+px*8.));
 }else if(kind==5){ // grass
  vec4 a=texture(tN,vP.xz*.03),b=texture(tN,vP.xz*.37);m.a*=(.70+.4*a.r+.35*(b.r-.4));m.a=mix(m.a,y1.rgb,smoothstep(.45,.7,a.g*.6+b.r*.45)*.6);
 }else if(kind==8){ // paving
  vec2 s=vec2(.62,.42),u=vP.xz;float r=floor(u.y/s.y);u.x+=mod(r,2.)*.3;vec2 f=fract(u/s);float e=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y);float p2=max(fwidth(vP.x),fwidth(vP.z));
  m.a*=mix(mix(.62,1.,smoothstep(0.,.03+p2,e))*(.84+.3*h21(floor(u/s))),.95,smoothstep(.1,.4,p2))*(.8+.35*texture(tN,vP.xz*.05).r);
 }else if(kind==6){m.e=y7.rgb*power*uLit*.16;m.a*=.8;m.F0=.06;m.gloss=.0;
 }else{
  if(tex==1.)m.a*=.84+.32*nz.r;if(tex==2.){float bi;float k=brick(vUV,px,bi);m.a*=mix(.62,1.,k)*(.78+.44*mix(bi,.5,smoothstep(.03,.12,px)));}
  if(tex==3.){vec2 s=vec2(1.5,.55),u=vUV;float r=floor(u.y/s.y);u.x+=mod(r,2.)*.75;vec2 f=fract(u/s);float e=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y);m.a*=mix(mix(.55,1.,smoothstep(.0,.035+px,e))*(.82+.34*h21(floor(u/s))),.93,smoothstep(.2,.6,px))*(.8+.4*nz.r);}
  if(tex==4.){float f=fract(vUV.y/.24);m.a*=mix(.72,1.,smoothstep(0.,.10+px*3.,f))*(.88+.24*h11(floor(vUV.y/.24)+vR*77.));}
  if(tex==0.)m.a*=.94+.12*nz.r;
 }
 // plan drawing: a hairline of constant width on every edge
 vec2 ew=fwidth(vE);vec2 ed=min(vE,1.-vE)/max(ew,1e-5);float le=sat(1.3-min(ed.x,ed.y))*vEk*smoothstep(.45,.12,max(ew.x,ew.y));
 float P=plan(vP);
 // snow settles on what looks up
 float sn=0.;if(uSnow>.001&&snowK>.001){float f=kind==3?.35:0.;float w=texture(tN,vP.xz*.09).r*.5+texture(tN,vP.xz*.6).r*.25;sn=smoothstep(.95-uSnow*.75,1.12-uSnow*.62,N.y+f+w*.42-.14)*snowK*sat(uSnow*1.6);
  sn=max(sn,snowK*uSnow*.5*smoothstep(.62,.72,w+.25)*smoothstep(1.2,0.,vP.y)*step(kind==0?.5:2.,float(kind)+.6)*0.);
  m.a=mix(m.a,vec3(.80,.84,.90),sn);m.rough=mix(m.rough,.85,sn);m.n=normalize(mix(m.n,N,sn));m.ao=mix(m.ao,1.,sn*.3);m.F0*=1.-.7*sn;}
 // ----- light -----
 vec3 n=m.n;float nl=sat(dot(n,uKey)),sh=shadow(vP,N)*m.sh;float sssv=0.;
 // open sky above, from the city seen from above
 float oc=0.;vec2 gu=(vP.xz-uG.xy)/uG.z*.5+.5;float inG=step(max(abs(gu.x-.5),abs(gu.y-.5)),.497);
#ifndef LITE
 {float s=.5/uG.z;for(int i=0;i<5;i++){float a=float(i)*1.2566+vR*0.+.3,r=i<3?5.:14.;vec2 dv=vec2(cos(a),sin(a))*r+N.xz*r*.85;float hh=textureLod(tG,gu+dv*s,i<3?1.:2.5).r-vP.y-.4;oc+=sat(hh/(r*1.5));}oc=oc/5.*inG;}
#else
 oc=.25*inG;
#endif
 float ao=m.ao*(1.-.72*oc);if(kind==1||kind==7)ao*=mix(.66,1.,smoothstep(0.,7.,vUV.y));
 vec3 A=amb(n)*ao;vec3 bounce=uKeyC*sat(uKey.y+.12)*vec3(.20,.18,.15)*(.6-.4*n.y)*.35*ao;
 vec3 dif;if(kind==3&&sn<.5){float tr=sat(dot(-V,uKey))*.5+.5;float w=sat(dot(n,uKey)*.62+.38);dif=uKeyC*sh*(w*.85+pow(tr,3.)*.55*vec3(1.1,1.05,.55));A*=.72;}else dif=uKeyC*nl*sh;
 vec3 c=m.a*(dif+A+bounce);
 // street lamps
 if(uLit>.01){vec4 L4=textureLod(tL,(vP.xz+N.xz*1.6-uG.xy)/uG.z*.5+.5,0.);vec3 L=L4.rgb*inG;float yl=L4.a/max(L4.r+L4.g+L4.b,1e-4);float vf=exp(-pow(max(vP.y-yl+3.4,0.)*.16,1.3))*exp(-max(yl-vP.y-9.,0.)*.16)*mix(1.,.55,sat(-N.y));vec3 lp=m.a*L*uLit*vf*mix(1.,.85,wallish)*(kind==3?.8:1.)*mix(1.,.45,sn);c+=lp/(1.+max(lp.r,max(lp.g,lp.b))*uExp*.55*sn);}
 // highlights
 {vec3 H=normalize(uKey+V);float a=max(m.rough*m.rough,.02),nh=sat(dot(n,H)),D=a*a/(PI*pow(nh*nh*(a*a-1.)+1.,2.)),F=m.F0+(1.-m.F0)*pow(1.-sat(dot(H,V)),5.);if(kind!=3)c+=uKeyC*nl*sh*min(D*F*.25,4.)*(1.-m.gloss);
  if(metal>.01||m.rough<.55){vec3 R=reflect(-V,n);float Fv=(m.F0+(1.-m.F0)*pow(1.-sat(dot(n,V)),5.))*(1.-m.rough*.8);vec3 rc=skyL(vec3(R.x,max(R.y,.02),R.z),1.+m.rough*4.);c+=rc*mix(vec3(Fv),m.a*.8,metal*.5)*ao*(1.-m.gloss)*(1.-sn);}}
 c+=m.e*(1.-sn);
 c=fog(c,vP);
 if(P>0.){float ln=max(max(le*.95,m.line*.42),exp(-cut*2.2)*step(cut,99.)*1.6*(1.-smoothstep(.5,.8,abs(N.y))));float cont=0.;if(kind==4||kind==5||kind==8){float ch=(vP.y-.7)/3.;cont=sat(1.1-abs(fract(ch+.5)-.5)/max(fwidth(ch),1e-4))*.26*smoothstep(.4,.1,fwidth(ch));}
  if(kind==3)ln=.015+.02*vR;float fd=exp(-dist*.0011);vec3 b=INK*(kind==3?1.25:1.+.9*sat(dot(N,normalize(vec3(-.4,.8,.45)))))+LINE*(ln+cont)*fd*1.0;
  float edge=smoothstep(0.,.04,P)*smoothstep(1.,.55,P);c=mix(c*uExp,b,smoothstep(.12,.5,P))+LINE*edge*.25*step(.001,uPlan.w);o=vec4(max(c,0.),1);return;}
 o=vec4(min(c*uExp,vec3(14.)),1);}`;
const SHADOWF = `#version 300 es
precision mediump float;void main(){}`;
// ---------- maps seen from above ----------
const TOPF = `#version 300 es
precision highp float;in vec3 vP,vN;in vec2 vUV,vE;flat in int vS;flat in float vR,vEk;in float vA,vI;out vec4 o;void main(){o=vec4(max(vP.y,0.),0,0,1);}`;
const LAMPV = `#version 300 es
precision highp float;layout(location=0) in vec4 aL;layout(location=1) in vec4 aC;uniform vec4 uG;out vec2 vQ;out vec4 vC;out float vY;
void main(){vY=aL.y;vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=q;vC=aC;gl_Position=vec4((aL.xz+q*aL.w*2.6-uG.xy)/uG.z,0,1);}`;
const LAMPF = `#version 300 es
precision highp float;in vec2 vQ;in vec4 vC;in float vY;out vec4 o;void main(){float r=length(vQ)*2.6;if(r>2.6)discard;float k=1./(1.+r*r*3.2)*smoothstep(2.6,1.2,r);vec3 c=vC.rgb*vC.w*k*1.35;o=vec4(c,(c.r+c.g+c.b)*vY);}`;
// ---------- glows of lamps, drawn as soft points so a far lamp never flickers ----------
const GLOWV = `#version 300 es
precision highp float;layout(location=0) in vec4 aL;layout(location=1) in vec4 aC;layout(location=2) in float aZ;uniform mat4 uVP;uniform vec3 uCam;uniform float uPx,uLit,uExp,uFog,uMist,uMinPx;out vec3 vC;
void main(){vec4 p=uVP*vec4(aL.xyz,1);float d=length(aL.xyz-uCam);gl_Position=p;gl_Position.z-=.0006*p.w;float s=1.5*aZ*uPx/max(p.w,1.);float z=max(s,uMinPx);gl_PointSize=min(z,64.);vC=aC.rgb*aC.w*uLit*uExp*.16*min(1.,s*s/(z*z)+.10)*exp(-d*(uFog+uMist*.6));if(aZ<.01||uLit<.01)gl_Position=vec4(2,2,2,1);}`;
const GLOWF = `#version 300 es
precision highp float;in vec3 vC;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float k=exp(-r*r*9.)*1.+.10*max(0.,1.-r);if(r>1.)discard;o=vec4(vC*k*2.6,1);}`;
// ---------- the sky behind everything ----------
const BACK = `
uniform sampler2D tC;uniform vec4 uWin;uniform vec3 uMoon;uniform float uAur;
vec4 clouds(vec3 d){float az=mod(atan(d.x,d.z)-uWin.x+PI,2.*PI)-PI,el=asin(clamp(d.y,0.,1.));vec2 u=vec2(az/uWin.y+.5,sqrt(el/uWin.z));vec4 c=texture(tC,clamp(u,vec2(.002),vec2(.998)));float k=smoothstep(.5,.485,abs(u.x-.5))*smoothstep(1.,.93,u.y);return mix(vec4(0,0,0,1),c,k);}
vec3 heaven(vec3 d,float px,float soft){d.y=max(d.y,.0008);vec3 c=skyL(d,0.);
 if(uNight>.01){ // stars
  vec3 e=vec3(0);float a=.6;vec3 q=d;q.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xy;for(int k=0;k<2;k++){float S=k==0?60.:130.;vec2 u=vec2(atan(q.x,q.z)*cos(asin(q.y)),asin(q.y))*S,i=floor(u),r=h22(i+float(k)*91.);float m=pow(h21(i+17.),k==0?95.:38.)*(k==0?2.6:.55),l=length(fract(u)-.2-.6*r);e+=mix(vec3(1.,.82,.66),vec3(.70,.82,1.),r.x)*m*exp(-l*l*(k==0?430.:170.))*(k==0?.6:1.)*(.8+.2*sin(uT*(2.+3.*r.y)+r.x*40.));}
  c+=e*uNight*smoothstep(.02,.2,d.y)*.34*(1.-soft);
  if(uAur>.01&&d.y>.03){ // northern lights: a few thin curtains, lit from the lower edge up
   vec3 g=vec3(0);float az=mod(atan(d.x,d.z)-uWin.x+PI,2.*PI)-PI,el=asin(d.y);
   for(int i=0;i<3;i++){float f=float(i),w=az*(1.5+.5*f)+f*2.1,n=texture(tN,vec2(az*.11+f*.37+uT*.0011,uT*.0007+f*.2)).r-.5;
    float e=.13+.085*f+.055*sin(w+uT*.03)+.22*n,h=el-e;float ray=textureLod(tN,vec2(az*(.8+.3*f)+n*.7+uT*.0016,f*.31+uT*.002),1.).r*.6+textureLod(tN,vec2(az*2.6+n*1.7-uT*.003,f*.17+.5),1.).r*.4;
    ray=smoothstep(.30,.78,ray);float len=.06+.17*ray,body=smoothstep(-.014,.014,h)*exp(-max(h,0.)/len),gate=smoothstep(.30,.68,textureLod(tN,vec2(az*.13+f*.23-uT*.0008,.8),3.).r);
    vec3 col=mix(vec3(.10,1.,.46),vec3(.46,.24,.95),smoothstep(.02,.24,h));g+=col*body*(.25+.95*ray)*gate*(1.-.25*f)+vec3(.05,.42,.22)*exp(-abs(h)*9.)*gate*.16;}
   c+=g*uAur*uNight*.055*smoothstep(.02,.10,d.y);}
 }
 vec4 k=clouds(d);float sd=dot(d,uSun);vec3 s=uSunC*(1.-uNight);
 float disc=smoothstep(.99990,.99996,sd)*step(-.02,uSun.y);
 c=c*k.a+k.rgb+s*((disc*42.*(1.-soft)+soft*1.1*exp((sd-1.)*420.))*k.a*k.a+.045*exp((sd-1.)*900.)*k.a+.008*exp((sd-1.)*70.));
 float md=dot(d,uMoon);c+=vec3(.05,.058,.078)*(exp((md-1.)*900.)*1.2+step(.99994,md)*6.)*uNight*k.a;
 return c;}
`;
const SKYV = `#version 300 es
precision highp float;uniform mat4 uIVP;out vec3 vD;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,.99999,1);vec4 a=uIVP*vec4(p,1,1),b=uIVP*vec4(p,-1,1);vD=a.xyz/a.w-b.xyz/b.w;}`;
const SKYF = HEAD + `in vec3 vD;out vec4 o;` + WORLD + BACK + `
void main(){vec3 d=normalize(vD);vec3 c=heaven(d,1.,0.)*uExp;if(uPlan.w>.001){float P=smoothstep(.0,.6,uPlan.z);vec3 b=INK*(1.15-.5*sat(d.y*2.));c=mix(c,b,P);}o=vec4(min(c,vec3(30.)),1);}`;
// ---------- water and ice ----------
const SEAV = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uCam;out vec3 vP;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 p=vec3(uCam.x+q.x*9000.,0,uCam.z+q.y*9000.);vP=p;gl_Position=uVP*vec4(p,1);}`;
const SEAF = HEAD + `in vec3 vP;out vec4 o;` + WORLD + BACK + `
uniform sampler2D tR;uniform vec2 uRes;uniform float uFocal,uWave,uLong,uIce,uLit;uniform vec3 uRight,uFwd;uniform vec4 uShip[3];uniform float uShipV[3];uniform vec4 uLead;
vec3 wav(vec2 p,float px){ // slope x, slope z, and the roughness that is too small to see
 vec2 g=vec2(0);float r=0.;float w=uWave;
 const vec4 K[5]=vec4[5](vec4(.011,.7,.6,.16),vec4(.031,-.5,1.1,.24),vec4(.083,.9,1.9,.30),vec4(.21,-1.1,3.1,.26),vec4(.52,.4,4.6,.20));
 for(int i=0;i<5;i++){float a=float(i)*1.9+.35;mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 u=R*p*K[i].x*vec2(1.,1.55)+vec2(uT*K[i].x*K[i].z*.55,uT*K[i].x*K[i].y*.3);
  float vis=sat(1.25-px*K[i].x*22.);vec2 s=texture(tN,u).ba-.5;s=s*R;g+=s*K[i].w*vis;r+=K[i].w*K[i].w*(1.-vis);}
 return vec3(g*w,r*w*w);}
float worl(vec2 p,out float id){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+h22(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h21(i+g);}else b=min(b,d);}return sqrt(b)-sqrt(a);}
void main(){
 vec3 v=vP-uCam;float t=length(v);vec3 d=v/t;float gz=max(-d.y,1e-4),px=t/uFocal/gz*.35+t/uFocal;
 vec2 suv=gl_FragCoord.xy/uRes;vec3 w=wav(vP.xz,px);
 // wakes
 float churn=0.;for(int i=0;i<3;i++){if(uShipV[i]<.01)continue;vec2 h=uShip[i].zw,r=vP.xz-uShip[i].xy;float x=-dot(r,h),y=dot(r,vec2(-h.y,h.x));if(x>-14.&&x<420.){float a=abs(y)-(max(x+10.,0.)*.30+3.);float k=exp(-max(x,0.)*.008)*uShipV[i];w.xy+=vec2(-h.y,h.x)*sign(y)*cos(a*.75-uT*1.2)*exp(-abs(a)*.16)*.055*k;churn+=exp(-y*y*.05)*exp(-max(x,0.)*.02)*k*smoothstep(-14.,0.,x);w.z+=.0006*churn;}}
 vec3 n=normalize(vec3(-w.x,1.,-w.y));
 float ndv=sat(dot(-d,n)),F=.02+.98*pow(1.-max(ndv,.0),5.);F=mix(F,.02+.98*pow(1.-sat(gz+sqrt(w.z)*.8+.012),5.),.6);
 // the mirrored world, bent by the slopes. A mirror tilted by a small slope moves the image twice as far; at a flat angle almost only up and down.
 float along=dot(w.xy,normalize(d.xz)),cross_=dot(w.xy,uRight.xz);
 vec2 of=vec2(cross_*gz*2.2+cross_*.10,-abs(along)*.45-along*.9)*uFocal/uRes;
 float sig=(sqrt(w.z)*.45+uLong*.5)*uFocal/uRes.y;
 vec3 rc=vec3(0);float ra=0.,W=0.;float jj=ign(gl_FragCoord.xy)-.5;
 for(int i=0;i<13;i++){float k=(float(i)-6.+jj)/6.,g=exp(-k*k*2.2);vec2 u=suv+of+vec2(0.,-abs(k)*.0+k*sig-sig*.25);u.y=min(u.y,.999);vec4 s=textureLod(tR,clamp(u,.001,.999),log2(1.+sig*uRes.y*.075));rc+=s.rgb*g;ra+=s.a*g;W+=g;}
 rc/=W;ra/=W;
 vec3 R=reflect(d,normalize(mix(vec3(0,1,0),n,.75)));R.y=abs(R.y)+.004+sig*.02;R=normalize(R);
 vec3 sk=heaven(R,1.,1.)*uExp;vec3 mir=rc+sk*(1.-ra);
 vec3 up=amb(vec3(0,1,0));float sh=shadow(vP,vec3(0,1,0));
 vec3 deep=vec3(.0040,.0225,.034),light=uKeyC*sat(uKey.y)*(.25+.75*sh)+up*.9;vec3 body=deep*light*uExp;body+=vec3(.010,.030,.034)*light*uExp*sat(along*3.+.25)*.35;
 float gh=textureLod(tG,(vP.xz-uG.xy)/uG.z*.5+.5,2.).r;
 vec3 c=mix(body,mir,F);
 // sun or moon on the ripples
 {vec3 h=normalize(uKey-d);float a2=.0009+w.z*2.2+uWave*.0016,ch=sat(dot(n,h)),tn=(1.-ch*ch)/(ch*ch+1e-5),D=exp(-tn/a2)/(PI*a2*pow(ch,4.)+1e-6),fs=.02+.98*pow(1.-sat(dot(h,-d)),5.);c+=uKeyC*uExp*sh*min(D*fs/(4.*max(gz,.05)),22.)*.5*smoothstep(-.02,.04,uKey.y)*smoothstep(.09,.40,uWave)*(1.-ra);}
 c=mix(c,vec3(.75,.8,.85)*light*uExp,sat(churn*.55*texture(tN,vP.xz*.21+uT*.01).g*1.6)*.55);
 // ----- ice grows out from the shore; a lead of open water stays -----
 if(uIce>.001){vec2 p=vP.xz;float a=texture(tN,p*.0031).r,b=texture(tN,p*.017).r,e=texture(tN,p*.11).r;
  vec2 gu=(p-uG.xy)/uG.z*.5+.5;float near=0.;if(max(abs(gu.x-.5),abs(gu.y-.5))<.49)near=sat(textureLod(tG,gu,5.5).r*.16);
  float f=a*.62+b*.24+e*.07+near*.34-.03;if(uLead.w>.001){vec2 q=p-uLead.xy,dr=vec2(sin(uLead.z),cos(uLead.z));float l=dot(q,dr),sd=dot(q,vec2(-dr.y,dr.x)),bend=26.*sin(l*.021+.6)+15.*sin(l*.053)+(b-.5)*34.+(a-.5)*50.;f+=uLead.w*(.20-.72*smoothstep(61.,43.,abs(sd-bend)));}
  float th=1.-uIce*.80,k=f-th;float ice=smoothstep(-.002,.004+px*.002,k);
  if(ice>.001){float id,c1=worl(p*.045+b*1.2,id),id2,c2=worl(p*.19+e,id2);float cr=smoothstep(.03+px*.02,.0,c1)*.8+smoothstep(.02+px*.06,.0,c2)*.25*step(.4,id);
   float dust=smoothstep(.30,.62,texture(tN,p*vec2(.013,.028)).r*.6+e*.3+id*.18+uSnow*.12-.06);
   vec3 al=mix(vec3(.10,.17,.23),vec3(.73,.76,.81),dust*.9+.06);al=mix(al,vec3(.82,.88,.94),cr*.35);
   vec2 bn=(texture(tN,p*.043+b*.4).ba-.5)*.26+(texture(tN,p*.61).ba-.5)*.18/(1.+px*9.);vec3 ni=normalize(vec3(-bn.x*.5,1.,-bn.y*.5));
   float nl=sat(dot(ni,uKey))+.02;vec3 L=uKeyC*nl*sh+amb(ni)*.95;vec3 lm=textureLod(tL,gu,0.).rgb*uLit*step(max(abs(gu.x-.5),abs(gu.y-.5)),.497);
   lm*=.45;lm/=1.+max(lm.r,max(lm.g,lm.b))*uExp*.55;vec3 ci=al*(L+lm)*uExp;
   // half-blind mirror
   vec3 r2=vec3(0);float a2=0.,w2=0.;for(int i=0;i<7;i++){float q=(float(i)-3.+jj)/3.,g=exp(-q*q*1.6);vec4 s=textureLod(tR,clamp(suv+vec2(bn.x*.02,q*.045-.02),.001,.999),3.);r2+=s.rgb*g;a2+=s.a*g;w2+=g;}r2/=w2;a2/=w2;
   vec3 mi=r2+skyL(normalize(vec3(d.x,abs(d.y)+.06,d.z)),2.5)*uExp*(1.-a2);float Fi=(.035+.6*pow(1.-gz,6.))*mix(1.,.30,dust);ci=mix(ci,mi,Fi);
   float rim=smoothstep(.022,.0,k);ci=mix(ci,vec3(.86,.92,.98)*(L+lm)*uExp*.9,rim*.55*smoothstep(3.,.3,px));
   c=mix(c,ci,ice);}
  else c*=1.-.35*smoothstep(-.02,.0,k)*0.;}
 vec3 cf=fog(c/uExp,vP)*uExp;c=mix(cf,skyL(vec3(d.x,.012,d.z),0.)*uExp,smoothstep(3500.,9000.,t));
 if(uPlan.w>.001){float P=plan(vP);if(P>0.){vec2 g=abs(fract(vP.xz/10.+.5)-.5)*10.,g5=abs(fract(vP.xz/50.+.5)-.5)*50.;float f=max(fwidth(vP.x),fwidth(vP.z));float l=sat(1.-min(g.x,g.y)/f)*.10*smoothstep(3.,.6,f)+sat(1.-min(g5.x,g5.y)/f)*.20*smoothstep(12.,3.,f);vec3 b=INK*.92+LINE*l*exp(-t*.0016);float edge=smoothstep(0.,.04,P)*smoothstep(1.,.55,P);c=mix(c,b,smoothstep(.12,.5,P))+LINE*edge*.18;}}
 o=vec4(min(max(c,0.),vec3(30.)),1);}`;
// ---------- things in the air: snow, leaves, seeds ----------
const AIRV = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uCam;uniform float uT,uPx,uKind,uAmt,uExp;uniform vec2 uGust;out float vA;out float vR;flat out float vK;
vec3 h(float n){vec3 p=fract(vec3(n)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.xxy+p.yzz)*p.zyx);}
void main(){float i=float(gl_VertexID);vec3 r=h(i+1.),q=h(i*1.7+31.);vec3 B=uKind<.5?vec3(90,46,90):vec3(70,34,70);
 float fall=uKind<.5?1.5+r.x*1.3:uKind<1.5?.9+r.x*.5:-.05+.1*r.x;vec3 p=r*B;p.y-=uT*fall;p.xz+=uGust*uT*(.7+.6*q.x);p.x+=sin(uT*(.7+q.y)+q.z*6.28)*(.5+q.x);p.z+=cos(uT*(.6+q.x)+q.y*6.28)*.6;
 p=mod(p-uCam,B)-B*.5+uCam;vec4 c=uVP*vec4(p,1);float d=max(c.w,.1);float s=(uKind<.5?.055+.05*q.y:uKind<1.5?.10:.03)*uPx/d;gl_PointSize=clamp(s,1.2,26.);gl_Position=c;
 vA=min(1.,s*s/1.4)*smoothstep(uKind<.5?.6:9.,uKind<.5?3.:16.,d)*smoothstep(45.,20.,length(p-uCam))*step(q.z,uAmt)*step(.05,p.y);vR=q.x*6.28+uT*(1.+q.y*2.);vK=q.x;if(vA<.01)gl_Position=vec4(2,2,2,1);}`;
const AIRF = `#version 300 es
precision highp float;in float vA,vR;flat in float vK;uniform vec3 uCol;uniform float uKind;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float k;vec3 c=uCol;if(uKind>.5&&uKind<1.5){float s=sin(vR),u=cos(vR);q=mat2(u,-s,s,u)*q;q.y/=.25+.6*abs(sin(vR*1.3));k=smoothstep(1.,.7,length(q));c*=mix(vec3(1.,.55,.10),vec3(.9,.22,.06),vK);}else k=smoothstep(1.,.15,length(q));o=vec4(c*k*vA,k*vA);}`;
// ---------- after the picture is drawn ----------
const DOWN = HEAD + `out vec4 o;uniform sampler2D tA;uniform float uTh;
void main(){vec2 e=1./vec2(textureSize(tA,0)),v=gl_FragCoord.xy*e*2.;vec3 c=vec3(0);float W=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 s=textureLod(tA,v+vec2(x,y)*e*1.4,0.).rgb;float w=(2.-abs(float(x)))*(2.-abs(float(y)));if(uTh>0.){w/=1.+max(s.r,max(s.g,s.b))*.5;}c+=s*w;W+=w;}c/=W;if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh*.5,uTh*1.8,l);}o=vec4(c,1);}`;
const UP = HEAD + `out vec4 o;uniform sampler2D tA;uniform vec2 uRes;uniform float uK;
void main(){vec2 v=gl_FragCoord.xy/uRes,e=1./vec2(textureSize(tA,0));vec3 c=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=textureLod(tA,v+vec2(x,y)*e,0.).rgb*(2.-abs(float(x)))*(2.-abs(float(y)));o=vec4(c/16.*uK,1);}`;
const POST = HEAD + `out vec4 o;uniform sampler2D tA,tB;uniform vec2 uRes;uniform float uT,uGlow,uVig,uSat,uFade;uniform vec3 uTint;
vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x;}
void main(){vec2 v=gl_FragCoord.xy/uRes,e=1./vec2(textureSize(tA,0));vec3 m=textureLod(tA,v,0.).rgb;
 vec3 k=(textureLod(tA,v+vec2(e.x,0),0.).rgb+textureLod(tA,v-vec2(e.x,0),0.).rgb+textureLod(tA,v+vec2(0,e.y),0.).rgb+textureLod(tA,v-vec2(0,e.y),0.).rgb)*.25;
 vec3 c=max(m+clamp((m-k)*.28,-.06,.06),0.);c=mix(c,textureLod(tB,v,0.).rgb,uGlow);
 c=aces(c*1.12*uTint);c=pow(max(c,0.),vec3(1./2.2));float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,uSat);c=mix(c,c*c*(3.-2.*c),.22);
 vec2 q=v-.5;c*=1.-dot(q,q)*uVig;c*=1.-uFade;c+=(h21(gl_FragCoord.xy+fract(uT)*311.)-.5)*.014;o=vec4(c,1);}`;
const BIRDV = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec4 uFlock;uniform float uT;out float vL;
float h(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
void main(){int b=gl_VertexID/12,k=gl_VertexID%12;float i=float(b),r=h(i+3.),q=h(i*2.3+7.),a=uT*(.10+.05*r)*(q>.5?1.:-1.)+r*6.283,R=uFlock.w*(.35+.75*q);
 vec3 c=uFlock.xyz+vec3(cos(a)*R,(h(i*5.1)-.5)*22.+sin(uT*.4+r*9.)*2.,sin(a)*R*.7),f=normalize(vec3(-sin(a),0,cos(a)*.7)*(q>.5?1.:-1.)),s=normalize(cross(vec3(0,1,0),f));
 float gl=smoothstep(.1,.5,sin(uT*.35+r*20.)),w=sin(uT*(5.5+2.*r)+r*30.)*mix(.55,.10,gl)+.12;float side=k<6?1.:-1.;int j=k%6; // two triangles a wing: body, elbow, tip
 vec3 A=f*.28,B=-f*.22,E=s*side*.42+vec3(0,w*.42,0)+f*.10,E2=E-f*.24,Tp=s*side*1.05+vec3(0,w*.42-w*.35+.05,0)-f*.22;vec3 v[6]=vec3[6](A,B,E,E,E2,Tp);if(j==1)v[1]=B;
 vec3 p=c+v[j]*1.15;vL=j==5?.25:1.;gl_Position=uVP*vec4(p,1);}`;
const BIRDF = `#version 300 es
precision highp float;in float vL;uniform vec3 uCol;out vec4 o;void main(){o=vec4(uCol*vL,1);}`;
window.ST.GL = { FULL, SKY, CLOUD, GEOV, GEOF, GEOL: GEOF.replace('precision highp float;', '#define LITE\nprecision highp float;'), SHADOWF, TOPF, LAMPV, LAMPF, GLOWV, GLOWF, SKYV, SKYF, SEAV, SEAF, AIRV, AIRF, DOWN, UP, POST, BIRDV, BIRDF, HEAD };
}
