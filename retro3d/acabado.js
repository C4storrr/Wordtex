// Retro 3D · el acabado de los ambientes: luz por píxel, focos con sombra, resplandor, bordes de color, viñeta, grano y corrección de color.
// Solo se usa si el guion trae «acabado» (o una luz de tipo «foco»). Sin eso, el dibujo es el de siempre, píxel por píxel.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, hypot, tan } = Math, NL = 14, NF = 8, NS = 5, LADO = 1024;   // luces, focos, focos con sombra (la capa NS es la del sol) y píxeles de cada sombra
  const BASE = { brillo: 1, contraste: 1, saturacion: 1, sombras: null, luces: null, resplandor: 0.3, umbral: 0.7, aberracion: 0, vineta: 0, grano: 0, suave: 0, cinta: 0, desenfoque: 0, enfoque: null, mirilla: 0, tubo: 0, oleo: 0, exposicion: 1, oclusion: null };
  const ACABADOS = {
    limpio: { resplandor: 0.25, vineta: 0.15 },
    ps2: { resplandor: 0.32, umbral: 0.72, contraste: 1.05, saturacion: 1.06, vineta: 0.2, grano: 0.03 },
    nostalgia: { resplandor: 0.5, contraste: 1.1, saturacion: 1.15, sombras: '#150c30', luces: '#fff0fa', vineta: 0.45, grano: 0.22, aberracion: 0.3 },
    tienda: { resplandor: 0.45, contraste: 1.14, saturacion: 1.28, sombras: '#040a24', luces: '#fff6e0', vineta: 0.3, grano: 0.12, aberracion: 0.15 },
    callejon: { resplandor: 0.35, contraste: 1.14, saturacion: 0.74, sombras: '#0a0f0a', luces: '#f8ffdc', vineta: 0.5, grano: 0.45, aberracion: 0.5 },
    calido: { resplandor: 0.6, contraste: 1.06, saturacion: 1.18, sombras: '#160e30', luces: '#ffe2b8', vineta: 0.4, grano: 0.12, suave: 0.7 },
    cinta: { resplandor: 0.5, contraste: 1.04, saturacion: 0.88, sombras: '#0c121c', vineta: 0.5, grano: 0.5, aberracion: 1, cinta: 0.6 },
    pesadilla: { resplandor: 0.4, contraste: 1.24, saturacion: 0.8, sombras: '#04060c', vineta: 0.75, grano: 0.4, aberracion: 0.7 },
    mirilla: { mirilla: 1, resplandor: 0.4, contraste: 1.15, sombras: '#04100a', vineta: 0.2, grano: 0.25, aberracion: 0.4 },
    monitor: { tubo: 1, resplandor: 0.55, contraste: 1.12, saturacion: 0.9, sombras: '#080c20', luces: '#e4ecff', vineta: 0.4, grano: 0.3, aberracion: 0.5 },
    pintado: { oleo: 1, resplandor: 0.55, contraste: 1.08, saturacion: 1.15, sombras: '#1c1008', luces: '#fff0d8', vineta: 0.35, aberracion: 0.35, suave: 0.8 },
    cine: { resplandor: 0.26, umbral: 0.8, contraste: 1.03, saturacion: 1.02, vineta: 0.24, grano: 0.05, exposicion: 0.95, oclusion: 0.85 },
    gris: { resplandor: 0.3, contraste: 1.12, saturacion: 0, vineta: 0.4, grano: 0.5 },
  };
  const FORMAS = { redondo: 0, persiana: 1, ventana: 2, reja: 3, hojas: 4 };

  const VS = `#version 300 es
    precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec2 aU;layout(location=4)in vec2 aK;
    uniform mat4 uVP,uM;uniform vec2 uRes;uniform float uTemb,uT,uOrto,uCaraSi;uniform vec3 uCara,uOjo,uF;uniform vec4 uTinte;
    out vec3 vC;out vec3 vA;out vec2 vP;flat out float vK;flat out float vE;flat out float vB;flat out float vD;out vec3 vW;out vec3 vN;out float vZ;
    void main(){vec4 w=uM*vec4(aP,1.);vN=normalize(mat3(uM)*aN);vec4 c=uVP*w;if(uTemb>0.&&c.w>.05){vec2 s=uRes*.5/uTemb;c.xy=round(c.xy/c.w*s)/s*c.w;}gl_Position=c;float mo=floor(aK.y+.5);int m=int(mo);vB=max(0.,aK.y-mo)/.45;if(m==6||m==7){float h=m==7?uM[3].x*2.1+uM[3].y*1.7:w.x*2.1+w.y*1.7;w.xyz+=(m==7?vec3(.75,.35,0.):vN)*vB*(.6+.75*sin(uT*1.5+h)+.3*sin(uT*3.7+h*1.9)+.14*sin(uT*6.1+(m==7?0.:w.z*5.)))*.22;c=uVP*w;vB=0.;if(uTemb>0.&&c.w>.05){vec2 s=uRes*.5/uTemb;c.xy=round(c.xy/c.w*s)/s*c.w;}gl_Position=c;}
      vC=mix(aC,uTinte.rgb,uTinte.a);vE=m==1?1.:0.;vec2 u=aU;vK=aK.x;if(m==2){u=uCara.yz+clamp(u,.012,.988)*uCaraSi;vK=uCara.x;}if(m==3)u+=floor(vec2(uT*.05,uT*.09)*128.)/128.;if(m==5)u+=floor(vec2(0.,uT*.5)*128.)/128.;
      vW=w.xyz;vZ=uOrto>.5?0.:c.w;float ww=max(c.w,.35);vA=vec3(u*ww,ww);vP=u;vD=m==4?dot(vN,uOrto>.5?-uF:uOjo-w.xyz):1.;}`;
  const FS = (CAPA) => `#version 300 es
    precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DArrayShadow;
    in vec3 vC;in vec3 vA;in vec2 vP;flat in float vK;flat in float vE;flat in float vB;flat in float vD;in vec3 vW;in vec3 vN;in float vZ;uniform sampler2DArray uTex;uniform sampler2DArrayShadow uSom;uniform float uAf,uNoche,uOrto,uT,uReal;uniform vec3 uNieC,uSol,uSolC,uAmb,uOjo,uF;uniform vec2 uNie;uniform int uPase,uNL,uNF;uniform vec4 uL[${NL}];uniform vec3 uLC[${NL}];
    uniform mat4 uFM[${NF}];uniform vec4 uFP[${NF}];uniform vec4 uFC[${NF}];uniform vec4 uFQ[${NF}];uniform mat4 uSM;uniform float uSS;out vec4 o;
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
    float som(vec3 p,float k){float s=0.;if(uReal<.5){for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)-.5;s+=texture(uSom,vec4(p.xy+q*${(1.3 / LADO).toFixed(6)},k,p.z));}return s*.25;}
      const vec2 P[12]=vec2[12](vec2(-.326,-.406),vec2(-.84,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.48),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));float a=hs(gl_FragCoord.xy)*6.283;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));for(int i=0;i<12;i++)s+=texture(uSom,vec4(p.xy+R*P[i]*${(2.8 / LADO).toFixed(6)},k,p.z));return s/12.;}
    float forma(int f,vec2 p,float b){if(f==1){vec2 a=abs(p);return smoothstep(.16,.24,abs(fract(p.y*8.)-.5))*(1.-smoothstep(.86,.92,a.x))*(1.-smoothstep(.9,.96,a.y))*step(.025,a.x);}
      if(f==2){vec2 a=abs(p);return (1.-smoothstep(.8,.84,max(a.x,a.y)))*smoothstep(.035,.055,min(a.x,a.y));}if(f==3)return (1.-smoothstep(.9,1.,length(p)))*smoothstep(.12,.2,abs(fract(p.x*5.)-.5));float r=1.-smoothstep(1.-b,1.,length(p));if(f==4)return r*smoothstep(.42,.6,ns(p*5.+vec2(sin(uT*.7)*.15,0.))*.7+ns(p*13.)*.3);return r;}
    void main(){if(vD<=0.)discard;vec2 u=mix(vP,vA.xy/vA.z,uAf);vec4 x=texture(uTex,vec3(u,vK));if(x.a<(uPase==1?.02:.3))discard;vec3 b=x.rgb*1.25,c=b*vC;
      if(vE<.5&&uPase!=2){vec3 n=normalize(vN),ver=normalize(uOrto>.5?-uF:uOjo-vW),l=uAmb*mix(.8+.2*n.z,.58+.42*n.z,uReal),br=vec3(0.);float fr=mix(1.,.35+2.6*pow(1.-max(0.,dot(n,ver)),5.),uReal),ns_=max(0.,mix(dot(n,uSol),(dot(n,uSol)+.12)/1.12,uReal));if(ns_>0.&&uSolC.r+uSolC.g+uSolC.b>.02){float s=1.;if(uSS>.5){vec4 q=uSM*vec4(vW+n*.05,1.);vec3 p=q.xyz*.5+.5;if(max(abs(q.x),abs(q.y))<.99&&p.z<1.)s=som(p,${NS}.);}l+=uSolC*ns_*s;br+=uSolC*s*pow(max(0.,dot(n,normalize(uSol+ver))),28.);}
        for(int i=0;i<uNL;i++){vec3 d=uL[i].xyz-vW;float q=dot(d,d)/(uL[i].w*uL[i].w);if(q<1.){d=normalize(d);float a=(1.-q)*(1.-q)*mix(1.,1.6/(1.+6.*q),uReal);l+=uLC[i]*a*mix(.25+.75*max(0.,dot(n,d)),.1+.9*max(0.,dot(n,d)),uReal);br+=uLC[i]*a*pow(max(0.,dot(n,normalize(d+ver))),28.);}}
        for(int i=0;i<uNF;i++){vec3 d=uFP[i].xyz-vW;float D=length(d),a=D/uFP[i].w;if(a>=1.)continue;d/=D;float nl=dot(n,d);vec4 q=uFM[i]*vec4(vW+n*(.004+D*uFQ[i].w),1.);if(q.w<=0.)continue;vec3 p=q.xyz/q.w;if(max(abs(p.x),abs(p.y))>=1.)continue;float f=forma(int(uFQ[i].x),p.xy,uFC[i].w)*(1.-a*a)*(1.-a*a);if(f<.002)continue;if(uFQ[i].y>=0.)f*=som(p*.5+.5,uFQ[i].y);l+=uFC[i].rgb*f*(.05+.95*max(0.,nl));br+=uFC[i].rgb*f*pow(max(0.,dot(n,normalize(d+ver))),36.);}
        c=b*vC*l+br*vB*.9*fr;
        if(uPase==0&&x.a>.6&&x.a<.9){int k=int(vK+.5);if(k==${CAPA.ventana}||k==${CAPA.fachada}||k==${CAPA.oficinas}){vec2 z=floor(u*(k==${CAPA.fachada}?vec2(4.,2.):k==${CAPA.oficinas}?vec2(8.,4.):vec2(2.)));float s=k==${CAPA.ventana}?1.:step(.42,hs(z));c=mix(c,vec3(1.,.8,.42)*(.55+.6*dot(b,vec3(.4))),uNoche*s);}else c=mix(c,b*vC,max(.55,uNoche));}}
      float ni=clamp((vZ-uNie.x)/(uNie.y-uNie.x),0.,1.);if(uPase==2){o=vec4(c*(1.-ni),1.);return;}o=vec4(mix(c,uNieC,ni),uPase==1?(x.a>.9?.5:x.a):1.);}`;
  const VSS = `#version 300 es
    precision highp float;layout(location=0)in vec3 aP;layout(location=3)in vec2 aU;layout(location=4)in vec2 aK;uniform mat4 uVP,uM;out vec2 u;flat out float k;flat out int m;void main(){gl_Position=uVP*uM*vec4(aP,1.);u=aU;k=aK.x;m=int(floor(aK.y+.5));}`;
  const FSS = `#version 300 es
    precision highp float;precision highp sampler2DArray;in vec2 u;flat in float k;flat in int m;uniform sampler2DArray uTex;void main(){if(m==1||m==4)discard;if(m!=2&&texture(uTex,vec3(u,k)).a<.3)discard;}`;
  const VSF = `#version 300 es
    out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(v,.9999,1.);}`;
  const CIELO = `#version 300 es
    precision highp float;in vec2 v;uniform vec3 uA,uH,uF,uR,uU,uAstro,uNubC;uniform vec2 uK,uD;uniform float uT,uNub,uEst,uMon,uCiu,uNoche,uPlano;uniform vec4 uQue;out vec4 o;
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+9.)*.15+ns(p*9.+1.)*.08;}
    void main(){vec2 q=v-uD;vec3 d=normalize(uF+uR*q.x*uK.x+uU*q.y*uK.y);float e=uPlano>.5?(v.y*.5+.5):d.z,a=atan(d.x,d.y);vec3 c=mix(uH,uA,smoothstep(0.,uPlano>.5?1.:.55,max(0.,e)));
      if(uPlano<.5){float tapa=0.;if(uNub>0.&&e>.015){vec2 p=d.xy/(d.z+.2)*vec2(1.5,2.6)+vec2(uT*.012,0.);float n=fb(p+fb(p*1.7)*.7);tapa=smoothstep(.74-uNub*.34,.98-uNub*.24,n)*smoothstep(.015,.14,e);}
        if(uEst>0.&&e>.01){for(int i=0;i<2;i++){float z=i==0?95.:36.;vec2 g=vec2(a*z,asin(clamp(d.z,-1.,1.))*z*1.15),k=floor(g);float s=hs(k+float(i)*17.);if(s>1.-(i==0?.1:.05)*uEst){vec2 p=fract(g)-.5-(vec2(hs(k+3.),hs(k+7.))-.5)*.5;float r=length(p),b=i==0?step(r,.2)*(.25+.5*hs(k+9.)):exp(-r*r*46.)*1.25;c+=b*mix(vec3(.75,.85,1.),vec3(1.),hs(k+5.))*smoothstep(.0,.2,e)*(.8+.2*sin(uT*2.4+s*99.))*(1.-tapa);}}}
        if(uQue.x>0.){float k=dot(d,uAstro),r=uQue.x>1.5?.9972:.9925;vec3 l=uQue.x>1.5?vec3(.95,.96,.88):vec3(1.,.9,.66);c+=l*pow(max(0.,k),uQue.x>1.5?260.:40.)*.4;if(k>r)c=l*(uQue.x>1.5?(.84+.16*step(.45,ns(q*30.)))*1.2:1.3);}
        c=mix(c,uNubC*(.7+.5*ns(d.xy/(d.z+.2)*3.)),tapa*.86);
        if(uMon>0.){float h=(ns(vec2(a*3.2,1.))*.15+ns(vec2(a*9.,4.))*.05+ns(vec2(a*31.,7.))*.014)*uMon;if(e<h)c=mix(uH,mix(uH,uA,.6)*.5,.5+.3*(h-e)/h);}
        if(uCiu>0.){float i=floor(a*30.),h=(.02+.1*hs(vec2(i,2.)))*uCiu;if(e<h){c=mix(uH,uA*.35,.86);vec2 w=vec2(a*30.*4.,e*150.);if(uNoche>.2&&hs(floor(w))>.7&&fract(w.x)>.35&&fract(w.y)>.4)c=vec3(1.,.8,.42)*uNoche;}}if(e<0.)c=uH;}
      o=vec4(c,1.);}`;
  const BRILLA = `#version 300 es
    precision highp float;in vec2 v;uniform sampler2D uImg;uniform vec2 uPx;uniform float uUmb;uniform int uEtapa;out vec4 o;
    void main(){vec2 u=v*.5+.5;if(uEtapa==0){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec3 c=min(texture(uImg,u+(vec2(i&1,i>>1)-.5)*uPx).rgb,vec3(3.));float l=max(c.r,max(c.g,c.b));s+=c*smoothstep(uUmb,uUmb+.45,l);}o=vec4(s*.25,1.);return;}
      if(uEtapa==3){vec3 s=vec3(0.);for(int i=0;i<9;i++)s+=min(texture(uImg,u+(vec2(i%3,i/3)-1.)*uPx).rgb,vec3(2.));o=vec4(s/9.,1.);return;}
      vec2 d=uEtapa==1?vec2(uPx.x,0.):vec2(0.,uPx.y);float w[5]=float[5](.227,.194,.121,.054,.016);vec3 s=texture(uImg,u).rgb*w[0];for(int i=1;i<5;i++)s+=(texture(uImg,u+d*float(i)).rgb+texture(uImg,u-d*float(i)).rgb)*w[i];o=vec4(s,1.);}`;
  const FINAL = (COMUN) => `#version 300 es
    ${COMUN}in vec2 v;uniform sampler2D uImg,uGlo,uGlo2,uBor,uPro;uniform vec2 uPx;uniform float uReal,uExp,uAO,uT,uBri,uCon,uSat,uRsp,uAbe,uVin,uGra,uCin,uDes,uEnf,uMir,uTub,uOle,uAsp;uniform vec3 uTSo,uTLu;out vec4 o;
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}float lz(vec2 p){float z=texture(uPro,p).r*2.-1.;return 2.*.1*700./(700.+.1-z*(700.-.1));}
    void main(){vec2 u=v*.5+.5;float q=floor(uT*15.),mk=1.;if(uMir>0.){vec2 a=uAsp<1.?vec2(1.,1./uAsp):vec2(uAsp,1.),p=(u-vec2(.5,uAsp<1.?.57:.5))*a*2.;float r=length(p)/.95;mk=1.-smoothstep(.9,1.02,r);u=.5+normalize(p+1e-5)*mix(r,tan(min(r,1.)*1.2)/2.572,min(1.,uMir))/a*.5;}if(uTub>0.){vec2 p=u*2.-1.;p*=1.+uTub*.055*(p.yx*p.yx);vec2 e=abs(p);mk*=1.-smoothstep(.985,1.,max(e.x,e.y));vec2 k=max(e-vec2(uAsp<1.?.9:.94,uAsp<1.?.945:.92),0.)/vec2(uAsp<1.?.1:.06,uAsp<1.?.055:.08);mk*=1.-smoothstep(.92,1.,length(k));u=p*.5+.5;mk*=1.-uTub*.17*step(mod(gl_FragCoord.y,3.),.99);}if(uCin>0.){float y=floor(u.y*240.);u.x+=(hs(vec2(y,q))-.5)*.006*uCin;float b=fract(u.y*.8+uT*.17);u.x+=smoothstep(.95,1.,b)*(hs(vec2(y,q+3.))-.3)*.05*uCin;}
      vec2 d=u-.5,k=d*uAbe*.02+vec2(uAbe*.0022,0.);vec3 c=vec3(texture(uImg,u+k).r,texture(uImg,u).g,texture(uImg,u-k).b);if(uReal>.5){vec3 W=vec3(.3,.59,.11);float ln=dot(texture(uImg,u+vec2(0.,uPx.y)).rgb,W),ls=dot(texture(uImg,u-vec2(0.,uPx.y)).rgb,W),le=dot(texture(uImg,u+vec2(uPx.x,0.)).rgb,W),lw=dot(texture(uImg,u-vec2(uPx.x,0.)).rgb,W),lc=dot(c,W),ed=max(max(ln,ls),max(max(le,lw),lc))-min(min(ln,ls),min(min(le,lw),lc));vec2 dr=vec2(ls-ln,le-lw);if(ed>.05&&dot(dr,dr)>1e-6){dr=normalize(dr)*uPx;vec3 aa=(texture(uImg,u+dr*.5).rgb+texture(uImg,u-dr*.5).rgb+texture(uImg,u+dr*1.5).rgb+texture(uImg,u-dr*1.5).rgb)*.25;c=mix(c,aa,smoothstep(.05,.22,ed)*.85);}}if(uOle>0.){float mj=1e9;vec3 z=c;for(int f=0;f<4;f++){vec2 o=vec2(f&1,f>>1)*2.-1.;vec3 m=vec3(0.),s2=vec3(0.);for(int i=0;i<9;i++){vec3 t=min(texture(uImg,u+vec2(i%3,i/3)*o*uPx*(.6+uOle*.9)).rgb,vec3(3.));m+=t;s2+=t*t;}m/=9.;s2=abs(s2/9.-m*m);float e=s2.r+s2.g+s2.b;if(e<mj){mj=e;z=m;}}c.g=z.g;c.r=mix(c.r,z.r,.85);c.b=mix(c.b,z.b,.85);}if(uDes>0.){float z=texture(uPro,u).r*2.-1.;z=2.*.1*700./(700.+.1-z*(700.-.1));float m=clamp(abs(z-uEnf)/max(uEnf,.3)*uDes*2.2-.15,0.,1.);c=mix(c,texture(uBor,u).rgb,m);}
      if(uAO>0.&&texture(uPro,u).r<.9999){float z0=lz(u),r=clamp(.5/z0,.0015,.05),oc=0.,a=hs(gl_FragCoord.xy)*6.283;for(int i=0;i<12;i++){float t=(float(i)+.5)/12.,an=a+float(i)*2.4;vec2 p=u+vec2(cos(an)/uAsp,sin(an))*r*sqrt(t);float dz=z0-lz(p);oc+=smoothstep(.02,.22,dz)*(1.-smoothstep(.7,1.8,dz));}c*=1.-uAO*.6*oc/12.;}
      c+=(texture(uGlo,u).rgb*.65+texture(uGlo2,u).rgb*.75)*uRsp;c*=uBri;float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,uSat);c=max(vec3(0.),(c-.22)*uCon+.22);g=dot(c,vec3(.3,.59,.11));c+=uTSo*(1.-smoothstep(0.,.45,g))*.55;c*=mix(vec3(1.),uTLu,smoothstep(.12,.8,g));
      if(uReal>.5){vec3 x=pow(max(c,0.),vec3(2.2))*uExp;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);c=pow(clamp(x,0.,1.),vec3(1./2.2));}else c=mix(c,.7+.3*(1.-exp(-(c-.7)/.3)),step(.7,c));c*=1.-uVin*smoothstep(.12,.95,dot(d,d)*2.);c+=(hs(gl_FragCoord.xy+vec2(q*7.3,q*3.1))-.5)*uGra*.17*(1.-.5*g);if(uCin>0.)c+=smoothstep(.985,1.,hs(vec2(floor(u.y*240.),q)))*hs(vec2(floor(u.x*60.),q))*.25*uCin;
      o=vec4(consola(c)*mk,1.);}`;

  // ── Matrices de los focos ──
  const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], uno = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function mira(p, q) { const f = uno(resta(q, p)), r = uno(cruz(f, Math.abs(f[2]) > 0.985 ? [0, 1, 0] : [0, 0, 1])), u = cruz(r, f); return { f, r, u, V: [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, p), -dot(u, p), dot(f, p), 1] }; }
  function deFoco(por, l) { const { V, f, r, u } = mira(l.p, l.q), t = tan(min(l.ang, 160) * PI / 360), n = max(0.02, l.r * 0.006), F = l.r, P = [1 / t, 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, -(F + n) / (F - n), -1, 0, 0, -2 * F * n / (F - n), 0]; return { M: por(P, V), f, r, u, t, sesgo: 2 * t / LADO * 1.6 }; }
  function delSol(por, sol, c, s) { const p = c.map((v, i) => v + sol[i] * 60), { V } = mira(p, c), n = 1, F = 140, P = [1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (F - n), 0, 0, 0, -(F + n) / (F - n), 1]; return por(P, V); }
  void sin; void cos;
  window.RetroAcabado = { BASE, ACABADOS, FORMAS, NF, NS, LADO, VS, FS, VSS, FSS, VSF, CIELO, BRILLA, FINAL, deFoco, delSol };
})();
