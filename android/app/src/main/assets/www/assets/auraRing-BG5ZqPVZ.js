import{d as e}from"./renderTarget-ARA6ixun.js";import{n as t,t as n}from"./glProgram-BzEJvude.js";import{n as r}from"./meshReader-DvJxhGCD.js";import{d as i}from"./mat4-CuDlCH0c.js";import{t as a}from"./labGrass-DlXoDron.js";import{A as o,B as s,C as c,D as l,E as u,F as d,G as f,H as p,I as m,J as h,K as g,L as ee,M as _,O as te,P as ne,Q as re,R as ie,S as ae,T as oe,U as se,V as ce,W as le,X as ue,Y as de,Z as fe,_ as pe,at as me,b as he,c as ge,ct as _e,d as ve,dt as ye,f as be,g as xe,h as Se,it as Ce,k as we,l as Te,lt as Ee,m as De,n as Oe,ot as ke,p as Ae,q as je,r as Me,rt as Ne,s as Pe,st as Fe,t as Ie,u as Le,ut as Re,v as ze,w as Be,x as Ve,y as He,z as Ue}from"./playerBadge-ysCSdieA.js";var We=`
const float AURA_TEXEL = ${r.toFixed(4)};
const float AURA_STEPS = ${10 .toFixed(1)};
const float AURA_CARD_TEXELS = ${32 .toFixed(1)}, AURA_CLOTH_TEXELS = ${256 .toFixed(1)}, AURA_STRAND_TEXELS = ${64 .toFixed(1)};
vec2 auraCell;
// the snapped texel's side (m), 0 per pixel - a look's own lines are drawn at least this wide, so none falls between
float auraPx = 0.0;
// p snapped to n texels a unit - per pixel, the dither on the screen's, where a texel is no bigger than the pixel
vec2 auraSnap(vec2 p, vec2 n) {
  vec2 foot = abs(dFdx(p)) + abs(dFdy(p));
  auraCell = floor(gl_FragCoord.xy);
  if (any(lessThanEqual(1.0 / n, foot))) return p;
  auraCell = floor(p * n);
  return (auraCell + 0.5) / n;
}
// the count off how far the world point moves a unit of the surface; edge on, per pixel
vec2 auraTexel(vec2 p, vec3 w, float texel, vec2 least) {
  vec2 px = dFdx(p), py = dFdy(p);
  vec3 wx = dFdx(w), wy = dFdy(w);
  float det = px.x * py.y - py.x * px.y;
  auraCell = floor(gl_FragCoord.xy);
  if (abs(det) < 1e-14) return p;
  vec2 m = vec2(length(wx * py.y - wy * px.y), length(wy * px.x - wx * py.x)) / abs(det);
  vec2 n = max(exp2(max(ceil(log2(max(m, vec2(1e-6)) / texel) - 1e-6), vec2(0.0))), least);
  vec2 q = auraSnap(p, n);
  auraPx = q == p ? 0.0 : max(m.x / n.x, m.y / n.y);
  return q;
}
// a light's brightest channel to one of the two levels about it - levels the squares of tenths, the hue kept - by the
// dither at its texel, weighed in light so the mean holds (weighed by the root, a faint glow's card drew a dotted square)
vec3 auraLevels(vec3 c) {
  c = max(c, vec3(0.0));
  float l = max(max(c.r, c.g), c.b);
  if (l <= 1e-5) return vec3(0.0);
  float k = floor(sqrt(l) * AURA_STEPS), lo = k / AURA_STEPS, hi = (k + 1.0) / AURA_STEPS;
  float q = (l - lo * lo) / (hi * hi - lo * lo) + bayer4(auraCell) + 0.03125 >= 1.0 ? hi : lo;
  return c * (q * q / l);
}
vec4 auraPixel(vec4 c, bool covers) {
  if (!covers) return vec4(auraLevels(c.rgb), c.a);
  float a = clamp(c.a, 0.0, 1.0), q = min(floor(a * AURA_STEPS + bayer4(auraCell) + 0.03125) / AURA_STEPS, 1.0);
  if (a * AURA_STEPS < 1.0) return vec4(auraLevels(c.rgb), q);   // a faint cover: its light alone, the cover dithered
  return vec4(c.rgb * (q / a), q);
}
`,Ge=e+We,Ke=.85,qe=1.35,Je=.62,Ye=.05,Xe=1/8,Ze=.8,Qe=.95,$e=.78,et=.42,tt=Object.freeze([3,4,5]),nt=1.3,rt=.16,it=.26,v=Object.freeze({runes:1/40,bezel:1/60,scribe:1/8,pulse:1/4,write:1/6,mote:1/4}),at=Object.freeze({mist:.5,veil:.75}),ot=Object.freeze([25,38,51,12,19,40,61,18,33,15,52,10]),st=Object.freeze({violet:Object.freeze([.698,.302,1]),heart:Object.freeze([.925,.863,1]),abyss:Object.freeze([.302,.102,.58])}),ct=.6,lt=2.2,ut=1.15,dt=Object.freeze({pulse:1/4,rays:1/30,mote:1/6,ribbon:1/10}),ft=Object.freeze({turns:1.25,width:.07}),pt=Object.freeze({points:12,r:.42}),mt=Object.freeze({shafts:.5}),ht=Object.freeze({gold:Object.freeze([1,.741,.278]),heart:Object.freeze([.847,.812,.682])}),gt=1.88,y=1.68,_t=1.53,vt=1.43,b=1.42,yt=.27,bt=.4,xt=.15,St=.165,Ct=.14,wt=.035,Tt=.05,Et=Object.freeze({back:.1,edge:.26}),Dt=Object.freeze({shoulder:.32,hem:.1,hood:.1}),Ot=.022,kt=Object.freeze({hem:.2,chest:.13,face:.12}),At=Object.freeze({y:1.665,h:.135}),jt=1.2,Mt=Object.freeze({band:.034,tooth:.045}),Nt=.85,Pt=_.shadowfang,Ft=o.shadowfang.path,It=.98,Lt=.15,Rt=.04,zt=Object.freeze([5,6,8]),Bt=.75,Vt=.22,Ht=1.2,Ut=.17,Wt=Object.freeze({r:Object.freeze([.7,1.15]),y:Object.freeze([.3,2.1])}),Gt=Object.freeze({orbit:1/60,spin:1/10,tumble:1/6,bob:1/5}),Kt=Object.freeze({billow:1/5,wave:1/3,pulse:1/4}),x=Object.freeze({smoke:.25,hem:.5,mist:.25,swirl:.1}),qt=Object.freeze({crimson:Object.freeze([.827,.098,.235]),ember:Object.freeze([1,.36,.28]),shadow:Object.freeze([.051,.027,.035]),lining:Object.freeze([.32,.02,.06])}),Jt=.3,Yt=Object.freeze({back:.12,below:.04,apart:.07}),Xt=.25,Zt=Object.freeze([-.7,1.25]),Qt=Object.freeze([.6,1.3]),$t=Object.freeze({spread:Object.freeze([-.35,1]),reach:Object.freeze([.28,.5])}),en=Object.freeze({broad:.12,fine:.035}),S=Object.freeze({flow:1/3,wave:1/4,breathe:1/6,flutter:1/2,beat:1/8,rays:1/30}),tn=Object.freeze({down:.32,forward:.35}),C=Object.freeze({cells:8,rate:.5,fray:1.5}),nn=.04,rn=.18,an=Object.freeze([3,4,5]),on=1.2,sn=Object.freeze([.9,1.6]),cn=Object.freeze({core:Object.freeze([1,.96,.84]),gold:Object.freeze([1,.76,.32]),amber:Object.freeze([.95,.5,.14])}),ln=Object.freeze({core:Object.freeze([.88,.97,1]),gold:Object.freeze([.48,.8,1]),amber:Object.freeze([.18,.5,.95])}),un=13824,dn=.8,fn=.06,pn=.042,mn=10*fn,hn=Object.freeze({wave:61/120,counter:41/120,bounce:59/120,beat:1}),gn=Object.freeze({wave:3,counter:2}),_n=Object.freeze({purple:Object.freeze(pe.slice(0,3))}),vn=(e,t,n)=>{let r=Math.sin(e*t+n)*43758.5453;return r-Math.floor(r)};function yn(e,t){let n=Math.PI*2,r=vn(e,12.9898,4.1),i=vn(e,78.233,1.7),a=.5+.5*Math.sin(n*(t*hn.wave-e*gn.wave/48)),o=.5+.5*Math.sin(n*(t*hn.counter+e*gn.counter/48)+1.3),s=Math.abs(Math.sin(n*(t*hn.bounce+r))),c=(.5+.5*Math.cos(n*t*hn.beat))**4;return Math.max(0,Math.min(1,.08+.34*a+.28*o*s+.3*c*(.4+.6*i)))}var bn=(e,t,n=1)=>n>0?Math.ceil(yn(e,t)*Math.min(1,n)*10):0,xn=(e,t)=>_a(e)+(Number.isFinite(t)?t:0)*120;function Sn(e,t,n=1){for(let r=0;r<48;r++)e[r]=bn(r,t,n);return e}var Cn=Object.freeze({hold:.3,fall:30,step:.05}),wn=Object.freeze({reach:.32,life:.55,cover:.8}),Tn=.45;function En(e,t,n=1){if(!(n>0))return-1;let r=Cn,i=Math.min(1,n)*10,a=r.hold+Math.sqrt(10/r.fall),o=yn(e,t)*i;for(let n=Math.floor(t/r.step),s=0;;s++){let c=(n-s)*r.step,l=t-c;if(l>a)break;o=Math.max(o,yn(e,c)*i-(l>r.hold?r.fall*(l-r.hold)**2:0))}return Math.min(9,Math.ceil(o-1e-9))}function Dn(e,t,n=1){for(let r=0;r<48;r++)e[r]=En(r,t,n);return e}var On=.7,kn=.035,An=.2,jn=.07,Mn=.62,Nn=.05,Pn=Object.freeze({wheel:1/60,dial:1/120,pulse:1/4,mote:1/6}),Fn=.25,In=Object.freeze({brass:Object.freeze(d.slice(0,3)),gold:Object.freeze(ee.slice(0,3)),light:Object.freeze(ie.slice(0,3))}),Ln=.72,Rn=e=>Object.freeze(e.slice(0,3).map(e=>Math.round(e*Ln*1e3)/1e3)),zn=Object.freeze({brass:Rn(m),gold:Rn(((e,t)=>[0,1,2].map(n=>(e[n]+t[n])/2))(m,Ue)),light:Rn(Ue)}),Bn=1.8,Vn=.55,w=.9,Hn=.14,Un=.55,Wn=.12,Gn=Object.freeze({spin:1/12,pulse:1/4,surf:1/3,drop:1/6}),T=Object.freeze({caustic:.5,lace:1}),Kn=.72,qn=e=>Object.freeze(e.slice(0,3).map(e=>Math.round(e*Kn*1e3)/1e3)),Jn=Object.freeze({sea:qn(ge),tide:qn(Te),foam:qn(Pe)}),Yn=.9,Xn=.8,Zn=1.7,E=Object.freeze({kindle:1/8,pulse:1/4,mote:1/5}),Qn=.75,$n=.22,er=1.9,tr=Object.freeze({descend:1/12,flare:1/2,ember:1/4}),nr=Object.freeze({tongue:2.5,crack:.25}),rr=Object.freeze({up:.85,width:.035}),ir=.9,D=.024,ar=.14,or=.25,sr=Object.freeze([.04,.068]),cr=1.5,lr=Object.freeze([.16,.74]),ur=.024,dr=Object.freeze([.42,.24]),fr=.035,pr=.35,mr=1.9,hr=Object.freeze({sweep:1/24,breath:1/6,climb:1/12,rays:1/60,mote:1/8}),gr=Object.freeze({veil:.5}),O=Object.freeze({at:.04,step:.05,rise:.035,hold:.86,down:.97,flare:30,wave:9}),k=Object.freeze({beacon:Object.freeze(g.slice(0,3)),white:Object.freeze(je.slice(0,3)),ember:Object.freeze(re.slice(0,3)),coal:Object.freeze(h.slice(0,3)),flame:Object.freeze([0,1,2].map(e=>Math.round((re[e]+g[e])/2*1e3)/1e3)),dawn:Object.freeze(de.slice(0,3)),dawnGold:Object.freeze(ue.slice(0,3)),dawnRose:Object.freeze(fe.slice(0,3))}),_r=.78,vr=1.6,A=Object.freeze({turn:1/20,flicker:1/2,mote:1/6,breath:1/5}),yr=Object.freeze({rise:1.5,ground:1.25}),br=Object.freeze({moss:Object.freeze(Re.slice(0,3)),fire:Object.freeze(_e.slice(0,3)),glow:Object.freeze(Ee.slice(0,3)),violet:Object.freeze(ye.slice(0,3)),tallow:Object.freeze(ne.slice(0,3))}),xr=.8,Sr=.022,Cr=.1,wr=.9,Tr=.28,Er=.5,j=Object.freeze({path:`M2.6 10.2Q3.4 6.6 7.2 6.4Q8.8 6.3 9.4 5.6Q7.4 3.2 7.6 1Q7.9 0.2 8.6 0.8Q9.6 2.6 10.3 4.6Q10.2 2.4 10.9 0.7Q11.5 0.2 11.9 0.9Q12.2 3 11.6 5Q13 5.2 13.8 6.4Q14.8 7.4 14.5 8.3Q14 9.2 12.6 9.3Q12 10.6 12.4 12.6L13.4 13.6Q13.6 14.4 12.6 14.4L11.4 14.4Q10.6 12.8 9.6 13.4L10.2 14Q10.4 14.6 9.6 14.6L5 14.6Q2.6 14.4 2.2 12.2Q2 11 2.6 10.2Z`,ground:14.6,tail:Object.freeze([2.3,10.6,1.1]),eye:Object.freeze([12.6,7.05,.5]),glint:Object.freeze([12.78,6.85,.17]),nose:Object.freeze([14.45,7.95,.32]),ear:Object.freeze([11.15,1.7,11.3,4.3,.35]),lace:Object.freeze([11.3,5.05,13.2,5.5,.42]),frills:Object.freeze([Object.freeze([11.67,4.75,.3]),Object.freeze([12.34,4.91,.3]),Object.freeze([13,5.06,.3])]),band:Object.freeze([11.45,5.7,13.35,6.1,.2])}),Dr=(16-j.ground)/16,M=.45,Or=.15,kr=.14,Ar=.24,jr=.6,Mr=.4,Nr=Object.freeze([.3,.7]),Pr=3/6,Fr=Math.PI*2*6/120,Ir=.4,Lr=.08,Rr=2.4,zr=Object.freeze({breath:1/4,sparkle:1/5,twinkle:1/2}),Br=Object.freeze({amethyst:Object.freeze(Ne.slice(0,3)),lilac:Object.freeze(ke.slice(0,3)),blush:Object.freeze(Ce.slice(0,3)),frill:Object.freeze(me.slice(0,3)),plum:Object.freeze(Fe.slice(0,3))}),Vr=Fr*3/3;function Hr(e){let t=e-Math.floor(e/3)*3,n=Math.min(3,Math.floor(t/M)),r=n<3?(t-n*M)/M:0;return Fr*(n+(r>.15?(r-Or)/.85:0))-Vr*t}function Ur(e,t,n=1){let r=t+e*Pr,i=Math.floor(r/3),a=r-i*3,o=e/6*Math.PI*2+Vr*t+Hr(r),s=0,c=1,l=1;if(a<1.35){let e=a%M/M;if(e<.15)c=1-.12*Math.sin(Math.PI*e/Or);else{let t=(e-Or)/.85;s=kr*4*t*(1-t),c=1+.1*Math.sin(Math.PI*t)}}else{let t=a-3*M,n=(t-Mr)/jr;t<.12?c=1-.1*(1-t/.12):((i+e)%4+4)%4==0&&n>=0&&n<1&&(s=Ar*4*n*(1-n),c=1+.08*Math.sin(Math.PI*n),n>Nr[0]&&n<Nr[1]&&(l=-1))}let u=Math.max(0,Math.min(1,(n-e*Lr)/Ir));return{a:o,y:s-(1-u)*Tr*.5,sq:c,face:l,up:u}}var Wr=(e,t)=>xn(e,t);function Gr(e,t,n=1){for(let r=0;r<6;r++){let i=Ur(r,t,n);e[r*4]=i.a,e[r*4+1]=i.y,e[r*4+2]=i.sq,e[r*4+3]=i.face*i.up}return e}function Kr(e,t,n){let r=[];for(let i=0;i<6;i++){let a=e[i*4],o=t[0]+Math.cos(a)*xr-n[0],s=t[2]+Math.sin(a)*xr-n[2];r.push([o*o+s*s,e[i*4],e[i*4+1],e[i*4+2],e[i*4+3]])}return r.sort((e,t)=>t[0]-e[0]),r.forEach((t,n)=>{e[n*4]=t[1],e[n*4+1]=t[2],e[n*4+2]=t[3],e[n*4+3]=t[4]}),e}function qr(e,t){for(let n=0;n<6;n++){let r=t+n*Pr,i=Math.floor(r/3),a=Math.min(3,Math.floor((r-i*3)/M))-1;for(let t=0;t<3;t++){a<0&&(i--,a=2);let o=i*3+(a+1)*M;e[(n*3+t)*2]=Ur(n,o-n*Pr).a,e[(n*3+t)*2+1]=r-o,a--}}return e}var Jr=.6,Yr=.65,Xr=.5,Zr=Object.freeze([37,22,49,14,58,27,41,9,54,30]),Qr=.55,$r=.3,ei=1.25,ti=.06,ni=.6,ri=.15,ii=.5,ai=.1,oi=Object.freeze([4,5,6]),si=Object.freeze([.3,1.05]),ci=2.1,li=Object.freeze([.2,.5]),ui=.35,di=.8,fi=.62,pi=Object.freeze([.6,1.6]),N=Object.freeze({orbit:1/10,bob:1/4,sway:1/6,runes:1/40,pulse:1/3,breath:1/5}),mi=Object.freeze({ground:.25,rise:.5}),hi=Object.freeze({leaf:Object.freeze(se.slice(0,3)),glow:Object.freeze(ce.slice(0,3)),haze:Object.freeze(p.slice(0,3)),deep:Object.freeze(s.slice(0,3)),smoke:Object.freeze(le.slice(0,3))}),gi=Object.freeze({heart:Object.freeze([.2,.66,.52]),tip:Object.freeze([.66,.97,.84])}),_i=Object.freeze([8,12.4]),vi=11.7,P=(e,t)=>{let n=Math.sin(e*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)};function yi(e,t){let n=oi[e%oi.length],r=120/n,i=t/n+P(e,.5),a=Math.floor(i),o=i-a,s=(a%r+r)%r,c=P(e,s+1)*Math.PI*2+di*o*(P(e+31,s)<.5?1:-1),l=li[0]+(li[1]-li[0])*P(e+17,s)+ui*o,u=.05+ci*o*(1.4-.4*o),d=si[0]+(si[1]-si[0])*o**.7;return{x:Math.cos(c)*l,y:u,z:Math.sin(c)*l,size:d,age:o,seed:P(e+53,s)}}function bi(e,t,n=1){let r=e/5*Math.PI*2+Math.PI*2*N.orbit*t,i=Math.PI*2*(N.bob*t+e/5),a=Math.max(0,Math.min(1,(n-e*ai)/ii));return{x:Math.cos(r)*Qr,y:1+ti*Math.sin(i),z:Math.sin(r)*Qr,size:$r*a,turn:Math.cos(ni*Math.sin(Math.PI*2*N.sway*t+e*1.3)),tilt:ri*Math.cos(i)}}var xi=(e,t)=>xn(e,t);function Si(e,t,n,r,i,a){let o=[],s=Math.max(0,Math.min(1,r));for(let e=0;e<16;e++){let t=yi(e,n),r=Math.hypot(i[0]+t.x-a[0],i[1]+t.y-a[1],i[2]+t.z-a[2]),c=Math.max(0,Math.min(1,(r-pi[0])/(pi[1]-pi[0])));o.push([r,t.x,t.y,t.z,t.size,0,t.age,s*c*c*(3-2*c),t.seed])}for(let e=0;e<5;e++){let t=bi(e,n,s);o.push([Math.hypot(i[0]+t.x-a[0],i[1]+t.y-a[1],i[2]+t.z-a[2]),t.x,t.y,t.z,t.size,1,t.turn,t.tilt,0])}return o.sort((e,t)=>t[0]-e[0]),o.forEach((n,r)=>{for(let i=0;i<4;i++)e[r*4+i]=n[1+i],t[r*4+i]=n[5+i]}),e}var Ci=.6,wi=.65,Ti=.55,Ei=Object.freeze([45,18,53,26,39,12,61,33,50,21]),Di=Object.freeze([4,5,6]),Oi=Object.freeze([.35,1.15]),ki=Object.freeze([.25,.55]),Ai=.4,ji=1.1,Mi=.6,Ni=Object.freeze([.6,1.6]),Pi=Object.freeze([3,4,5]),Fi=Object.freeze([.2,.5]),Ii=2.2,Li=.24,Ri=.08,zi=Object.freeze({runes:1/40,pulse:1/3,breath:1/5,sway:1/2}),F=Object.freeze({ground:.25,rise:.5}),I=Object.freeze({lavender:Object.freeze(be.slice(0,3)),violet:Object.freeze(xe.slice(0,3)),crimson:Object.freeze(ve.slice(0,3)),blood:Object.freeze(Le.slice(0,3)),rose:Object.freeze(De.slice(0,3)),smoke:Object.freeze(Se.slice(0,3)),magenta:Object.freeze(Ae.slice(0,3))});function Bi(e,t){let n=Di[e%Di.length],r=120/n,i=t/n+P(e+211,.5),a=Math.floor(i),o=i-a,s=(a%r+r)%r,c=P(e+223,s+1)*Math.PI*2+ji*o*(P(e+227,s)<.5?1:-1),l=ki[0]+(ki[1]-ki[0])*P(e+229,s)+Ai*o,u=.05+2*o*(1.4-.4*o),d=Oi[0]+(Oi[1]-Oi[0])*o**.7;return{x:Math.cos(c)*l,y:u,z:Math.sin(c)*l,size:d,age:o,seed:P(e+233,s)}}function Vi(e,t,n=1){let r=Pi[e%Pi.length],i=120/r,a=t/r+P(e+307,.5),o=Math.floor(a),s=a-o,c=(o%i+i)%i,l=P(e+311,c+1)*Math.PI*2,u=Fi[0]+(Fi[1]-Fi[0])*P(e+313,c),d=Ri*Math.sin(Math.PI*2*(zi.sway*t+P(e+317,c))),f=Math.max(0,Math.min(1,n*1.25-e/10*.25));return{x:Math.cos(l)*u-Math.sin(l)*d,y:.04+Ii*s**.85,z:Math.sin(l)*u+Math.cos(l)*d,size:Li*f,age:s,rune:Math.min(9,Math.floor(P(e+331,c)*10))}}function Hi(e,t,n,r,i,a){let o=[],s=Math.max(0,Math.min(1,r)),c=e=>{let t=Math.max(0,Math.min(1,(e-Ni[0])/(Ni[1]-Ni[0])));return t*t*(3-2*t)};for(let e=0;e<11;e++){let t=Bi(e,n),r=Math.hypot(i[0]+t.x-a[0],i[1]+t.y-a[1],i[2]+t.z-a[2]);o.push([r,t.x,t.y,t.z,t.size,0,t.age,s*c(r),t.seed])}for(let e=0;e<10;e++){let t=Vi(e,n,s),r=Math.hypot(i[0]+t.x-a[0],i[1]+t.y-a[1],i[2]+t.z-a[2]);o.push([r,t.x,t.y,t.z,t.size,2,t.age,c(r),(t.rune+.5)/10])}return o.sort((e,t)=>t[0]-e[0]),o.forEach((n,r)=>{for(let i=0;i<4;i++)e[r*4+i]=n[1+i],t[r*4+i]=n[5+i]}),e}var Ui=1.54,Wi=Object.freeze({hem:.47,shoulder:.5,collar:.64}),Gi=Object.freeze({back:.14,edge:.34}),Ki=.85,qi=.09,Ji=.12,Yi=Object.freeze({y:1,r:.12}),Xi=Object.freeze([1.5,2,2.4]),Zi=Object.freeze([2,3,4]),Qi=Object.freeze([.1,.24]),$i=Object.freeze({wisp:.38,ember:1.25}),ea=.12,ta=.95,L=Object.freeze({wave:1/2,pulse:1/4,sigil:1/6}),R=Object.freeze({rise:1.5,veins:.75,hem:2.5}),z=Object.freeze({deep:Object.freeze(u.slice(0,3)),root:Object.freeze(te.slice(0,3)),blue:Object.freeze(Be.slice(0,3)),violet:Object.freeze(we.slice(0,3)),heart:Object.freeze(l.slice(0,3)),core:Object.freeze(oe.slice(0,3))}),na=.82,ra=.11,ia=.3,aa=1.5,oa=Object.freeze([11,21,37,13,67,25,41,7,81,35,19,73,45,29]),sa=Object.freeze({turn:1/30,write:1/5,breath:1/4,ember:1/5}),ca=Object.freeze({veil:.5}),la=Object.freeze({coal:Object.freeze(ze.slice(0,3)),crimson:Object.freeze(He.slice(0,3)),fire:Object.freeze(he.slice(0,3)),gold:Object.freeze(Ve.slice(0,3))}),ua=.62,da=2.1,fa=Object.freeze({strand:.018,brass:.024}),pa=Object.freeze({turn:1/6,run:1/3,mote:1/5}),ma=Object.freeze({deep:Object.freeze(Oe.slice(0,3)),blue:Object.freeze(Ie.slice(0,3)),glow:Object.freeze(Me.slice(0,3)),brass:Object.freeze(ae.slice(0,3)),shine:Object.freeze(c.slice(0,3)),bright:1}),ha=Object.freeze({...ma,shine:Object.freeze(f.slice(0,3)),bright:1.3}),B=Object.freeze({dagonfire:Object.freeze({kind:0,ringR:Ke,flameH:Je,glyphs:0}),oblivionward:Object.freeze({kind:1,ringR:Qe,flameH:et,glyphs:9}),radiance:Object.freeze({kind:2,ringR:ct,flameH:lt,glyphs:0}),shadowcloak:Object.freeze({kind:3,ringR:bt,flameH:gt,glyphs:5,shreds:14,mesh:`cloak`,shade:!0}),seraphwings:Object.freeze({kind:4,ringR:1,flameH:Qt[1],glyphs:25,mesh:`wings`}),resonance:Object.freeze({kind:5,ringR:dn,flameH:mn,glyphs:0,shade:!0}),turninghour:Object.freeze({kind:6,ringR:.77,flameH:Mn,glyphs:0}),firsthour:Object.freeze({kind:7,ringR:.77,flameH:Mn,glyphs:0}),maelstrom:Object.freeze({kind:8,ringR:w,flameH:Un,glyphs:0}),beaconlight:Object.freeze({kind:9,ringR:Xn,flameH:Zn,glyphs:0}),burningstair:Object.freeze({kind:10,ringR:Qn,flameH:er,glyphs:0}),firstlight:Object.freeze({kind:11,ringR:ir,flameH:mr,glyphs:0}),lilacwarren:Object.freeze({kind:12,ringR:xr,flameH:wr,glyphs:6,shade:!0}),witchfire:Object.freeze({kind:13,ringR:_r,flameH:vr,glyphs:0}),eternal:Object.freeze({kind:15,ringR:ta,flameH:Ui,glyphs:36,mesh:`cape`,shade:!0}),sagesmoke:Object.freeze({kind:14,ringR:Jr,flameH:Xr,glyphs:21,shade:!0}),dominion:Object.freeze({kind:16,ringR:na,flameH:aa,glyphs:0,shade:!0}),aetherium:Object.freeze({kind:17,ringR:ua,flameH:da,glyphs:0}),gildedcoil:Object.freeze({kind:18,ringR:ua,flameH:da,glyphs:0}),aetherwings:Object.freeze({kind:19,ringR:1,flameH:Qt[1],glyphs:25,mesh:`wings`}),vampirichaze:Object.freeze({kind:20,ringR:Ci,flameH:Ti,glyphs:21,shade:!0})}),ga=e=>typeof e==`string`&&Object.hasOwn(B,e)?B[e]:B.dagonfire,_a=e=>(e%120+120)%120;function va(e,t,n){if(n.length=0,!Array.isArray(e)||!t)return n;for(let r of e){if(!r||!r.aura||!Array.isArray(r.at))continue;let e=r.at[0]-t[0],i=r.at[1]-t[1],a=r.at[2]-t[2],o=e*e+i*i+a*a;o<=8100&&(r._d2=o,n.push(r))}return n.sort((e,t)=>e._d2-t._d2),n.length>32&&(n.length=32),n}var ya=`#version 300 es
precision highp float;
precision highp int;
`,ba=`
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoiseP(vec2 p, vec2 per) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 i0 = mod(i, per), i1 = mod(i + 1.0, per);
  return mix(mix(h21(i0), h21(vec2(i1.x, i0.y)), u.x), mix(h21(vec2(i0.x, i1.y)), h21(i1), u.x), u.y);
}
float fbmP(vec2 p, vec2 per) { float s = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { s += a * vnoiseP(p, per); p *= 2.0; per *= 2.0; a *= 0.5; } return s; }
// Dagon's fire, by heat (0 cold .. 1 white): the coal's crimson, the fire's orange, the ember's gold, white at the heart
vec3 fireRamp(float v) {
  vec3 c = mix(vec3(0.30, 0.015, 0.01), vec3(0.95, 0.20, 0.03), smoothstep(0.10, 0.45, v));
  c = mix(c, vec3(1.0, 0.62, 0.12), smoothstep(0.45, 0.75, v));
  return mix(c, vec3(1.0, 0.95, 0.78), smoothstep(0.82, 1.0, v));
}
`,V=Object.freeze({ground:1.75,rise:2.4,flicker:4.8}),H=Object.freeze({crack:.25,lick:1.5}),xa=Object.freeze({spark:1/3,flare:1/5}),U=Object.freeze({ground:18,flames:26,flicker:60}),W=e=>`vec3(${e.map(e=>e.toFixed(3)).join(`, `)})`,G=e=>e.toFixed(1),K=e=>e.toFixed(3),q=e=>{let t=Math.round(1/e);return Math.abs(t*e-1)<1e-12?`/ ${t.toFixed(1)}`:`* ${e}`},Sa=`
float wardFlightOf(float k, float t) {
  float life = ${tt[0].toFixed(1)} + mod(k, 3.0);
  return mod(floor(t / life + fract(k * 0.618034)), ${120 .toFixed(1)} / life);
}
vec4 wardFlight(float k, float t) {
  float life = ${tt[0].toFixed(1)} + mod(k, 3.0);
  float age = fract(t / life + fract(k * 0.618034));
  float h = fract(sin((k * 17.0 + wardFlightOf(k, t)) * 12.9898 + 4.1) * 43758.5453);
  float a = h * 6.283185307179586 + 0.35 * sin(age * 3.0 + k);
  float r = uRingR * (0.9 + 0.3 * age);
  float y = uLift + 0.06 + (1.0 - (1.0 - age) * (1.0 - age)) * ${nt.toFixed(2)};
  return vec4(cos(a) * r, y, sin(a) * r, age);
}
`,Ca=`
const vec3 WARD_VIOLET = ${W(st.violet)};
const vec3 WARD_HEART = ${W(st.heart)};
const vec3 WARD_ABYSS = ${W(st.abyss)};
const int WARD_SCRIPT[12] = int[12](${ot.join(`, `)});
float segD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
vec3 inked(float d, float w) {
  float heart = 1.0 - smoothstep(w * 0.35, w * 0.7, d);
  float body = 1.0 - smoothstep(w * 0.5, w * 1.15, d);
  float glow = exp(-d * d / (w * w * 9.0));
  return WARD_HEART * heart * 0.9 + WARD_VIOLET * (body * 0.95 + glow * 0.55);
}
// a rune of the script about q (m: along the ring, out from it): its baseline, its two ends, its beads, outward a comb or
// a chevron, inward a cross - by its bits
float runeD(vec2 q, int bits) {
  const float L = 0.13, B = 0.016;
  vec2 le = vec2(-L, 0.0), re = vec2(L, 0.0);
  float d = segD(q, le, re);
  d = min(d, (bits & 1) != 0 ? abs(length(q - le + vec2(B, 0.0)) - B) : segD(q, le - vec2(0.0, 0.03), le + vec2(0.0, 0.03)));
  d = min(d, (bits & 2) != 0 ? abs(length(q - re - vec2(B, 0.0)) - B) : segD(q, re - vec2(0.0, 0.03), re + vec2(0.0, 0.03)));
  if ((bits & 4) != 0) d = min(d, abs(length(q - vec2(-0.06, 0.0)) - 0.015));
  if ((bits & 8) != 0) d = min(d, abs(length(q - vec2(0.06, 0.0)) - 0.015));
  if ((bits & 16) != 0) { for (int i = -1; i <= 1; i++) d = min(d, segD(q, vec2(float(i) * 0.028, 0.012), vec2(float(i) * 0.028, 0.05))); }
  else d = min(d, min(segD(q, vec2(-0.026, 0.014), vec2(0.0, 0.046)), segD(q, vec2(0.0, 0.046), vec2(0.026, 0.014))));
  if ((bits & 32) != 0) d = min(d, min(segD(q, vec2(-0.02, -0.012), vec2(0.02, -0.048)), segD(q, vec2(0.02, -0.012), vec2(-0.02, -0.048))));
  return d;
}
// a claw hung inward from the ring (s: along it, in from it): a stem, and a crescent whose horns curve back to the ring -
// 0.088 m deep at most, clear of the runes' outward strokes (WARD_RUNE_R + 0.05) as they turn beneath it
float sigilD(vec2 s) {
  vec2 c = s - vec2(0.0, 0.05);
  float horns = c.y > 0.0 ? abs(length(c) - 0.038) : length(vec2(abs(c.x) - 0.038, c.y));
  return min(segD(s, vec2(0.0), vec2(0.0, 0.05)), horns);
}
// how much of the ward is drawn yet: round from behind the wearer (the angle's -x) as it kindles, whole once it has
float wardDrawn(float share) { return clamp((uKindle * 1.1 - share) / 0.1, 0.0, 1.0); }
vec3 wardGround(vec2 p) {
  float r = length(p), a = atan(p.y, p.x);
  if (r > uGroundR) discard;
  float R = uRingR;
  float breath = 0.85 + 0.15 * sin(uTime * TAU ${q(v.pulse)});
  // THE RING, whole: one line of light, two scribes of brighter light running round it, a halo in the stone about it
  float dr = abs(r - R);
  float scribe = pow(max(0.0, cos(2.0 * a - uTime * TAU ${q(2*v.scribe)})), 24.0);
  vec3 col = inked(dr, 0.016) * (breath + 0.8 * scribe) + WARD_VIOLET * exp(-dr * dr / 0.012) * 0.14;
  // THE BEZEL: 48 fine ticks outside it, a longer one every fourth, turning the other way
  float tu = (a + uTime * TAU ${q(v.bezel)}) / TAU * ${48 .toFixed(1)};
  float ti = floor(tu + 0.5);
  float rOut = R + 0.07 + (mod(ti, 4.0) < 0.5 ? 0.035 : 0.0);
  float dTick = length(vec2(abs(tu - ti) * TAU / ${48 .toFixed(1)} * r, max(0.0, max(R + 0.035 - r, r - rOut))));
  col += inked(dTick, 0.009) * 0.35;
  // THE RUNES: the script round a ring within it, turning against it, each lit in turn as the writing passes
  float cu = (a - uTime * TAU ${q(v.runes)}) / TAU * ${12 .toFixed(1)};
  float k = mod(floor(cu), ${12 .toFixed(1)});
  vec2 q = vec2((fract(cu) - 0.5) * TAU / ${12 .toFixed(1)} * r, r - ${$e.toFixed(3)});
  float written = 0.45 + 0.55 * pow(0.5 + 0.5 * cos(uTime * TAU ${q(v.write)} - k / ${12 .toFixed(1)} * TAU), 3.0);
  col += inked(runeD(q, WARD_SCRIPT[int(k)]), 0.011) * written;
  // THE CLAWS at the diagonals, hung from the ring
  float su = a / TAU * ${4 .toFixed(1)};   // a claw at each cell's middle: the diagonals
  col += inked(sigilD(vec2((fract(su) - 0.5) * TAU / ${4 .toFixed(1)} * r, R - r)), 0.012) * (0.6 + 0.4 * breath);
  // THE ABYSS within: the void's violet mist turning inside the runes, gone under the feet (where the angle's lattice
  // pinches to a point and would draw it as spokes)
  float u = fract(a / TAU);
  float mist = fbmP(vec2(u * 10.0 - uTime * ${at.mist.toFixed(3)}, r * 3.0), vec2(10.0, 64.0));
  col += WARD_ABYSS * mist * 0.55 * smoothstep(0.08, 0.38, r) * (1.0 - smoothstep(${.63.toFixed(3)}, ${.8.toFixed(3)}, r));
  return col * wardDrawn(fract(a / TAU + 0.5)) * (1.0 - smoothstep(uGroundR - 0.2, uGroundR, r));
}
// A FLOATING SYMBOL (uv the card's 0..1, s its age, its rune's place in the script, its number): the script's rune stood
// on end, its strokes blurring as it climbs and eaten by its dust from the edges of the noise in, faded in as it lifts off
// and out as it goes
vec3 wardSymbol(vec2 uv, vec3 s) {
  float age = s.x;
  vec2 q = (uv - 0.5) * vec2(${rt.toFixed(2)}, ${it.toFixed(2)});
  float d = runeD(vec2(q.y, q.x) / 0.75, WARD_SCRIPT[int(s.y + 0.5)]) * 0.75;
  float n = vnoiseP(uv * vec2(7.0, 11.0) + s.z * 3.7, vec2(64.0));
  float whole = smoothstep(age * 1.25 - 0.3, age * 1.25 - 0.1, n);
  float fade = smoothstep(0.0, 0.1, age) * (1.0 - age * age);
  float edge = smoothstep(0.0, 0.12, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
  return inked(d, 0.009 + 0.012 * age) * whole * fade * edge;
}
vec3 wardWall(vec2 q) {
  float u = q.x, v = q.y;
  // THE VEIL: streaks of light standing up off the ring and climbing, gone by the shins
  float n = vnoiseP(vec2(u * 72.0, v * 1.6 - uTime * ${at.veil.toFixed(3)}), vec2(72.0, ${(at.veil*120).toFixed(1)}));
  vec3 col = WARD_VIOLET * (n * n * n * pow(1.0 - v, 2.2) * 0.55 + exp(-v * 7.0) * 0.18);
  // THE MOTES, rising off the ring each at its own place and pace, dimming as they rise
  float circ = TAU * uRingR;
  for (int m = 0; m < 14; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 78.233 + 1.7) * 43758.5453), h2 = fract(sin(fm * 39.425 + 3.1) * 24634.6345);
    float mv = fract(uTime ${q(v.mote)} * (1.0 + mod(fm, 3.0)) + h2);
    vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ, (v - mv) * uFlameH);
    col += (WARD_HEART + WARD_VIOLET) * 0.6 * exp(-dot(dm, dm) / 0.0003) * (1.0 - mv);
  }
  return col * wardDrawn(fract(u + 0.5));
}
`,wa=`
const vec3 RAD_GOLD = ${W(ht.gold)};
const vec3 RAD_HEART = ${W(ht.heart)};
float radianceBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(dt.pulse)}); }
// a line hw wide either side of x0, its edges a pixel soft
float radianceLine(float x, float x0, float hw, float px) { return clamp((hw - abs(x - x0)) / px + 0.5, 0.0, 1.0); }
vec3 radianceGround(vec2 p) {
  float r = length(p), a = atan(p.y, p.x);
  if (r > uGroundR) discard;
  float R = uRingR, breath = radianceBreath();
  // THE POOL: the light the column throws, brightest at the feet and gone before the quad's edge
  vec3 col = RAD_GOLD * exp(-r * r / 0.30) * 0.42 * breath;
  // THE RING at the column's foot: a white-gold line in a golden glow
  float dr = r - R;
  col += RAD_GOLD * exp(-dr * dr / 0.0016) * 0.55 * breath + RAD_HEART * exp(-dr * dr / 0.00018) * 0.7;
  // THE RAYS out from the ring across the pool, turning slowly - a whole number round, so no seam behind the wearer
  float ray = pow(0.5 + 0.5 * cos(${12 .toFixed(1)} * (a - uTime * TAU ${q(dt.rays)})), 8.0);
  col += RAD_GOLD * ray * 0.3 * breath * smoothstep(R * 0.9, R + 0.08, r) * (1.0 - smoothstep(R + 0.15, ${ut.toFixed(3)}, r));
  // THE SUN under the feet: a star of twelve points turning against the rays, a fine ring of light round it and a
  // second just inside the column's foot - a sigil in the light, never a disc over the stone
  float sunA = a + uTime * TAU ${q(dt.rays)};
  float points = pow(0.5 + 0.5 * cos(${pt.points.toFixed(1)} * sunA), 6.0);
  float star = (1.0 - smoothstep(0.0, ${K(pt.r)}, r / (0.35 + 0.65 * points))) * smoothstep(0.03, 0.09, r);
  float px = max(max(max(length(dFdx(vWorld)), length(dFdy(vWorld))), 0.002), auraPx);   // a pixel on the ground (the Turning Hour's turnPixel, which stands after this), a texel under the pixel law
  float rings = radianceLine(r, ${K(pt.r)}, 0.006, px) + radianceLine(r, R - 0.071, 0.004, px) * 0.6;
  col += RAD_GOLD * star * 0.22 * breath + RAD_HEART * rings * 0.35 * breath;
  return col * (1.0 - smoothstep(uGroundR - 0.2, uGroundR, r));
}
vec3 radianceWall(vec2 q) {
  float u = q.x, v = q.y;
  // A GLOWING SHELL: faint where the eye looks through it (across the body), brightest where it looks along it (the
  // silhouette's two edges) - the horizontal facing of the column's surface to the eye
  float an = u * TAU;
  vec2 e = uCamPos.xz - vWorld.xz;
  float facing = dot(e, e) > 1e-8 ? abs(dot(vec2(cos(an), sin(an)), normalize(e))) : 1.0;
  float rim = 0.14 + 0.86 * pow(1.0 - facing, 2.0);
  // the shafts climbing it, and the column fading toward its top
  float shaft = vnoiseP(vec2(u * ${24 .toFixed(1)}, v * 2.5 - uTime * ${mt.shafts.toFixed(3)}), vec2(${24 .toFixed(1)}, ${(mt.shafts*120).toFixed(1)}));
  float rise = (1.0 - smoothstep(0.4, 1.0, v)) * (0.7 + 0.3 * (1.0 - v));   // whole to the chest, gone past the crown
  // never from inside it: the wearer's own first person sees no gold veil, only the motes, dimmer
  float outside = smoothstep(uRingR + 0.1, uRingR + 0.6, length(vec2(length(uCamPos.xz - uAt.xz), max(max(uAt.y - uCamPos.y, uCamPos.y - uAt.y - uFlameH), 0.0))));   // AUDIT 3: out of the column, over or under it too
  vec3 col = RAD_GOLD * rim * rise * (0.35 + 0.65 * shaft * shaft) * 0.75 * radianceBreath() * outside;
  // THE RIBBONS: two bands of light winding up the column as it turns, white-gold at their hearts, thinning toward its
  // top - seen, as the shell is, where the eye looks along the column more than through it
  float circ = TAU * uRingR, sparks = 0.0;
  float wind = fract(u * 2.0 + v * ${K(ft.turns*2)} - uTime ${q(dt.ribbon)});
  float wm = (wind - 0.5) / sqrt(4.0 / (circ * circ) + ${K((ft.turns*2)**2)} / (uFlameH * uFlameH));   // across the band, m: its step over its gradient
  float ribbon = exp(-wm * wm / ${(ft.width*ft.width).toFixed(6)}) * (1.0 - smoothstep(0.55, 0.95, v)) * smoothstep(0.0, 0.08, v);
  col += (RAD_HEART * 0.6 + RAD_GOLD * 0.5) * ribbon * (0.12 + 0.88 * rim) * radianceBreath() * outside * 0.8;
  // THE MOTES, rising the column's height each at its own place and pace, kindling off the ground and dimming as they go
  for (int m = 0; m < 18; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 63.71 + 2.3) * 43758.5453), h2 = fract(sin(fm * 27.13 + 5.9) * 24634.6345);
    float mv = fract(uTime ${q(dt.mote)} * (1.0 + mod(fm, 3.0)) + h2);
    vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ, (v - mv) * uFlameH);
    sparks += exp(-dot(dm, dm) / 0.0005) * (1.0 - mv) * smoothstep(0.0, 0.08, mv);
  }
  col += (RAD_HEART + RAD_GOLD) * 0.55 * sparks * mix(0.35, 1.0, outside);
  // kindled UP: the light rising from the feet
  return col * clamp((uKindle * 1.25 - v) / 0.15, 0.0, 1.0);
}
`,Ta=`
const vec3 RES_PURPLE = ${W(_n.purple)};
const float RES_N = ${48 .toFixed(1)};
const float RES_SQ = ${pn.toFixed(3)};
const float RES_PITCH = ${fn.toFixed(3)};
// the metres a pixel spans here, never under a few millimetres
float resPixel() { return max(max(length(dFdx(vWorld)), length(dFdy(vWorld))), 0.002); }
// the cover of a square of side RES_SQ at (x, y) from its middle (m), in a cell pitchX by pitchY: its edge a pixel wide,
// and, once the cell is a couple of pixels or less, the cell's average cover instead - so the rows do not moire far off
float resBox(vec2 q, vec2 side, float pitchX, float pitchY) {
  float px = resPixel();
  vec2 e = clamp((side * 0.5 - abs(q)) / px + 0.5, 0.0, 1.0);
  float avg = side.x * side.y / (pitchX * pitchY);
  return mix(e.x * e.y, avg, smoothstep(0.35, 0.7, px / min(pitchX, pitchY)));
}
float resCover(vec2 q, float pitchX, float pitchY) { return resBox(q, vec2(RES_SQ), pitchX, pitchY); }
vec4 resonanceWall(vec2 q) {
  float u = fract(q.x), v = q.y;
  float cu = u * RES_N, k = floor(cu);
  float pitch = TAU * uRingR / RES_N;
  float y = v * uFlameH, j = floor(y / RES_PITCH);
  int col = int(clamp(k, 0.0, RES_N - 1.0));
  float lit = uResLit[col];   // node's count for this column (resonanceLitInto)
  vec2 at = vec2((fract(cu) - 0.5) * pitch, y - (j + 0.5) * RES_PITCH);
  // AURA DETAIL: its cap - a flat square held over the column at its peak, then falling (resonanceCapInto)
  if (j >= lit) {
    if (j != uResCap[col]) return vec4(0.0);
    float c = resBox(at, vec2(RES_SQ, RES_SQ * ${Tn}), pitch, RES_PITCH);
    return vec4(RES_PURPLE * c, c);
  }
  float c = resCover(at, pitch, RES_PITCH);
  return vec4(RES_PURPLE * c, c);
}
vec4 resonanceGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  // nothing but the feet, on the ring - and never the angle at the middle, where atan(0, 0) is no number and a NaN under
  // the premultiplied blend paints the floor white (AUDIT)
  // AURA DETAIL: the beat's ripple, its squares run out from the feet and gone (RESONANCE_RIPPLE); the beat is node's,
  // on the wearer's own clock (resonanceLevel's, at each whole second of it)
  float e = fract(uTime + uSeed * ${120 .toFixed(1)}) / ${wn.life.toFixed(3)};
  float ripR = uRingR + ${wn.reach.toFixed(3)} * (1.0 - (1.0 - min(e, 1.0)) * (1.0 - min(e, 1.0)));
  bool onRing = abs(r - uRingR) <= RES_SQ, onRip = e < 1.0 && abs(r - ripR) <= RES_SQ;
  if (!onRing && !onRip) return vec4(0.0);
  float cu = fract(atan(p.y, p.x) / TAU) * RES_N;
  // each column's foot, a square lying on the ring under it
  float pitch = TAU * r / RES_N, x = (fract(cu) - 0.5) * pitch;
  float c = resCover(vec2(x, r - uRingR), pitch, RES_PITCH);
  if (onRip) c = max(c, resCover(vec2(x, r - ripR), pitch, RES_PITCH) * ${wn.cover.toFixed(2)} * (1.0 - e));
  c *= uKindle;
  return vec4(RES_PURPLE * c, c);
}
`,Ea=`
// the metres a pixel spans here, never under a few millimetres
float turnPixel() { return max(max(max(length(dFdx(vWorld)), length(dFdy(vWorld))), 0.002), auraPx); }   // a texel under the pixel law
// a band between two radii (or heights), its edges a pixel wide
float turnBand(float x, float lo, float hi, float px) { return clamp((x - lo) / px + 0.5, 0.0, 1.0) * clamp((hi - x) / px + 0.5, 0.0, 1.0); }
// the wheel's turn: a step on the second, eased over its first quarter, held the rest - forward, clockwise on the screen (turningWheelAngle)
float turningWheel() { float s = floor(uTime), e = clamp((uTime - s) / ${Fn.toFixed(3)}, 0.0, 1.0); return -TAU * (s + e * e * (3.0 - 2.0 * e)) ${q(Pn.wheel)}; }   // AUDIT SD II (SD11f): falling - clockwise as the eye sees it
float turningBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(Pn.pulse)}); }
// a tooth's face across its pitch (0..1 round from its leading edge): solid over its middle half, its flanks a pixel wide
float turningTooth(float w, float r, float px) {
  float pitch = TAU * r / ${24 .toFixed(1)}, x = fract(w / TAU * ${24 .toFixed(1)}) * pitch;
  return clamp((x - 0.2 * pitch) / px + 0.5, 0.0, 1.0) * clamp((0.7 * pitch - x) / px + 0.5, 0.0, 1.0);
}
`,Da=(e,t,n,{forward:r=!1,blaze:i=0,rays:a=0}={})=>`
const vec3 ${t}_BRASS = ${W(n.brass)};
const vec3 ${t}_GOLD = ${W(n.gold)};
const vec3 ${t}_LIGHT = ${W(n.light)};
vec3 ${e}Ground(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float px = turnPixel(), breath = turningBreath();
  // THE GOLD LIGHT the wheel stands in, brightest at the feet
  vec3 col = ${t}_GOLD * exp(-r * r / 0.22) * 0.3 * breath;
  // never the angle at the middle, where atan(0, 0) is no number (the resonance's AUDIT)
  if (r > 0.05) {
    float a = atan(p.y, p.x), w = a - turningWheel();
    // THE WHEEL: its rim, its teeth out of it, its hub and its spokes - all turning with it
    float rim = turnBand(r, ${.6399999999999999.toFixed(3)}, ${On.toFixed(3)}, px);
    float tooth = turnBand(r, ${On.toFixed(3)} - px, ${.77.toFixed(3)}, px) * turningTooth(w, r, px);
    float hub = turnBand(r, ${.17.toFixed(3)}, ${An.toFixed(3)}, px);
    float across = abs(fract(w / TAU * ${6 .toFixed(1)} + 0.5) - 0.5) * TAU * r / ${6 .toFixed(1)};
    float spoke = clamp((${(kn/2).toFixed(4)} - across) / px + 0.5, 0.0, 1.0) * turnBand(r, ${An.toFixed(3)} - px, ${.6399999999999999.toFixed(3)} + px, px);
    float brass = max(max(rim, tooth), max(hub, spoke));
    // its gleam - a light that does not turn, the teeth catching it as they pass under it
    float gleam = pow(max(0.5 + 0.5 * cos(a - 0.6), 0.0), 6.0);   // AUDIT SD II (L2 F12): never a pow of a negative (a cos a hair under -1)
    col += brass * (${t}_BRASS * 0.8 + ${t}_LIGHT * 0.45 * gleam);
    // THE DIAL outside it, turning ${r?`ON`:`BACK`}: a line of gold and the Hour's twelve marks, the Hour's own the longer
    float d = a ${r?`+`:`-`} uTime * TAU ${q(Pn.dial)};   // the dial's own angle ${r?`(firstDialAngle: it turns on - clockwise as the eye sees it)`:`(turningDialAngle: it turns back - AUDIT SD II, L2 F13: as the eye sees it)`}
    float hr = fract(d / TAU * ${12 .toFixed(1)} + 0.5) - 0.5;   // across the nearest hour's mark, in hours
    float first = 1.0 - step(0.5, mod(floor(fract(d / TAU) * ${12 .toFixed(1)} + 0.5), ${12 .toFixed(1)}));   // the Hour's own
    float markLen = ${jn.toFixed(3)} * (1.0 + first);
    float mark = clamp((0.009 - abs(hr) * TAU * r / ${12 .toFixed(1)}) / px + 0.5, 0.0, 1.0) * turnBand(r, ${1 .toFixed(3)} - markLen, ${1 .toFixed(3)}, px);
    float line = turnBand(r, ${.994.toFixed(3)}, ${1.006.toFixed(3)}, px);
    col += ${t}_GOLD * max(mark, line * 0.7) * (0.75 + 0.25 * breath);
${i?`    col += ${t}_LIGHT * first * mark * ${i.toFixed(2)} * breath;   // HOURS-FIRST: the Hour's own mark ablaze\n`:``}${a?`    // HOURS-FIRST: THE FIRST LIGHT - a ray of dawn from the wheel's teeth out to each hour's mark, turning on with the dial
    float ray = pow(max(cos(d * ${12 .toFixed(1)}), 0.0), 40.0) * turnBand(r, ${.81.toFixed(3)}, ${.97.toFixed(3)}, 0.05);
    col += ${t}_LIGHT * ray * ${a.toFixed(2)} * breath;\n`:``}  }
  return col * uKindle * (1.0 - smoothstep(uGroundR - 0.2, uGroundR, r));
}
vec3 ${e}Wall(vec2 q) {
  float u = q.x, v = q.y, y = v * uFlameH, px = turnPixel(), breath = turningBreath();
  // THE WHEEL'S EDGE, seen from the side: its teeth's faces passing round with it, a line of gold along their top
  float w = u * TAU - turningWheel();
  float edge = clamp((${Nn.toFixed(3)} - y) / px + 0.5, 0.0, 1.0) * turningTooth(w, uRingR, px);
  vec3 col = ${t}_BRASS * 0.8 * edge + ${t}_GOLD * 0.6 * edge * turnBand(y, ${.038000000000000006.toFixed(3)}, ${Nn.toFixed(3)}, px);
  // THE GOLD LIGHT rising off it, gone by the knee
  col += ${t}_GOLD * 0.16 * (1.0 - smoothstep(0.0, 0.3, y)) * breath;
  // THE MOTES, rising the wall's height each at its own place and pace
  float circ = TAU * uRingR, sparks = 0.0;
  for (int m = 0; m < 14; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 41.37 + 1.7) * 43758.5453), h2 = fract(sin(fm * 17.93 + 3.1) * 24634.6345);
    float mv = fract(uTime ${q(Pn.mote)} * (1.0 + mod(fm, 3.0)) + h2);
    vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ, (v - mv) * uFlameH);
    sparks += exp(-dot(dm, dm) / 0.0004) * (1.0 - mv) * smoothstep(0.0, 0.08, mv);
  }
  col += (${t}_LIGHT + ${t}_GOLD) * 0.5 * sparks;
  // kindled UP, as the radiance is: the light rising from the feet
  return clamp((uKindle * 1.25 - v) / 0.15, 0.0, 1.0) * col;
}
`,Oa=Ea+Da(`turning`,`TH`,In)+Da(`first`,`FH`,zn,{forward:!0,blaze:Bn,rays:Vn}),ka=`
const vec3 MS_SEA = ${W(Jn.sea)};
const vec3 MS_TIDE = ${W(Jn.tide)};
const vec3 MS_FOAM = ${W(Jn.foam)};
// the pool's turn - clockwise as the eye sees it (maelstromSpin)
float maelstromSpin() { return -TAU * uTime ${q(Gn.spin)}; }
float maelstromBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(Gn.pulse)}); }
// an arm's phase at (r, a): 0 on an arm, PI midway between two (maelstromArmAngle's spiral)
// the spiral's phase at (r, a) - maelstromArmAngle's law
float maelstromPhase(float r, float a) { return ${3 .toFixed(1)} * (a - maelstromSpin()) + ${4 .toFixed(1)} * log(max(r, 0.02) / ${w.toFixed(3)}); }
// an arm's crest at (r, a): one on it, falling away between
float maelstromArm(float r, float a) {
  return pow(max(0.5 + 0.5 * cos(maelstromPhase(r, a)), 0.0), ${6 .toFixed(1)});   // AUDIT WORLD-REWARDS D2: never a pow of a negative (a cos a hair under -1 - AUDIT SD II L2 F12's law)
}
vec3 maelstromGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float breath = maelstromBreath();
  // THE WATER the pool turns in: the sea's light, dark in the eye, gone past the lip
  vec3 col = MS_SEA * 0.22 * smoothstep(${Hn.toFixed(3)}, ${w.toFixed(3)}, r) * (1.0 - smoothstep(${w.toFixed(3)}, uGroundR, r));
  // never the angle at the middle, where atan(0, 0) is no number (the resonance's AUDIT)
  if (r > 0.05) {
    float a = atan(p.y, p.x);
    // THE ARMS of foam, wound in to the eye and turning with the pool
    float arm = maelstromArm(r, a) * smoothstep(${Hn.toFixed(3)}, ${.26.toFixed(3)}, r) * (1.0 - smoothstep(${.86.toFixed(3)}, ${.9400000000000001.toFixed(3)}, r));
    col += mix(MS_TIDE, MS_FOAM, arm) * arm * 0.7 * breath;
    // THE LIP: a ring of foam breaking round the pool, the surf running round it
    float ld = (r - ${w.toFixed(3)}) / 0.035;
    col += MS_FOAM * exp(-ld * ld) * (0.55 + 0.45 * sin(a * 7.0 + uTime * TAU ${q(Gn.surf)})) * 0.45;
    // AURA DETAIL - the water's finer work, carried round with the turn (sp, in turns) and never where an arm or the
    // midway between two stands bright or dark (the streaks' phase twice the arms' and a half turn on)
    float sp = fract((a - maelstromSpin()) / TAU), ph = maelstromPhase(r, a);
    float open = smoothstep(${Hn.toFixed(3)}, ${.29000000000000004.toFixed(3)}, r) * (1.0 - smoothstep(${.8400000000000001.toFixed(3)}, ${w.toFixed(3)}, r));
    // THE STREAKS: finer foam wound between the arms
    col += MS_FOAM * pow(max(0.5 + 0.5 * cos(2.0 * ph + 3.14159265), 0.0), 18.0) * open * 0.22 * breath;
    // THE CAUSTICS: light rippling over the pool's floor in a net, drawn in toward the eye as it turns
    float lr = log(max(r, 0.02));
    float c1 = vnoiseP(vec2(sp * 16.0, lr * 5.0 + uTime * ${T.caustic.toFixed(3)}), vec2(16.0, ${G(T.caustic*120)}));
    float c2 = vnoiseP(vec2(sp * 24.0 + 7.0, lr * 7.0 + uTime * ${(T.caustic*2).toFixed(3)}), vec2(24.0, ${G(T.caustic*2*120)}));
    float caus = pow(1.0 - abs(c1 * 2.0 - 1.0), 10.0) * 0.6 + pow(1.0 - abs(c2 * 2.0 - 1.0), 14.0) * 0.4;
    col += mix(MS_TIDE, MS_FOAM, 0.35) * caus * open * 0.3 * breath;
    // THE EYE's rim, a thin ring of foam round the open water
    float er = (r - ${Hn.toFixed(3)}) / 0.012;
    col += MS_FOAM * exp(-er * er) * 0.28 * breath;
    // THE LACE torn off the lip's foam, either side of the break
    float lace = fbmP(vec2(sp * 30.0, r * 20.0 - uTime * ${T.lace.toFixed(3)}), vec2(30.0, ${G(T.lace*120)}));
    float lb = (r - ${w.toFixed(3)}) / 0.07;
    col += MS_FOAM * smoothstep(0.55, 0.78, lace) * exp(-lb * lb) * 0.3 * breath;
  }
  return col * uKindle * (1.0 - smoothstep(uGroundR - 0.2, uGroundR, r));
}
vec3 maelstromWall(vec2 q) {
  float u = q.x, v = q.y, y = v * uFlameH, breath = maelstromBreath();
  // THE CURL at the lip, its crest riding the arms round
  float crest = ${Wn.toFixed(3)} * (0.7 + 0.3 * cos(${3 .toFixed(1)} * (u * TAU - maelstromSpin())));
  vec3 col = MS_TIDE * 0.3 * (1.0 - smoothstep(crest - 0.02, crest, y)) * clamp(y / crest, 0.0, 1.0);
  float cd = (y - crest) / 0.012;
  col += MS_FOAM * 0.6 * exp(-cd * cd);
  // AURA DETAIL - the curl's water streaked as it runs round, its crest's foam torn into lace, a mist off it
  float wu = fract(u - maelstromSpin() / TAU);
  float under = (1.0 - smoothstep(crest - 0.02, crest, y)) * clamp(y / crest, 0.0, 1.0);
  float wn = vnoiseP(vec2(wu * 40.0, y * 30.0 - uTime * ${T.lace.toFixed(3)}), vec2(40.0, ${G(T.lace*120)}));
  col += mix(MS_TIDE, MS_FOAM, 0.4) * pow(wn, 3.0) * under * 0.35;
  float cl = fbmP(vec2(wu * 50.0, y * 25.0 - uTime * ${(T.lace*2).toFixed(3)}), vec2(50.0, ${G(T.lace*2*120)}));
  float cw = (y - crest - 0.02) / 0.035;
  col += MS_FOAM * smoothstep(0.5, 0.75, cl) * exp(-cw * cw) * 0.4;
  col += mix(MS_TIDE, MS_FOAM, 0.5) * 0.06 * smoothstep(crest, crest + 0.03, y) * (1.0 - smoothstep(crest + 0.03, crest + 0.22, y)) * (0.5 + 0.5 * cl) * breath;
  // THE SPRAY: drops thrown up off the crest, each on its own arc and back down, carried round with the pool
  float circ = TAU * uRingR, spray = 0.0;
  for (int m = 0; m < 16; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 41.37 + 1.7) * 43758.5453), h2 = fract(sin(fm * 17.93 + 3.1) * 24634.6345);
    float life = fract(uTime ${q(Gn.drop)} * (1.0 + mod(fm, 3.0)) + h2);
    float hy = crest + (uFlameH * ${Yn.toFixed(2)} - crest) * 4.0 * life * (1.0 - life);   // AUDIT WORLD-REWARDS D4: the arc's top inside the strip
    vec2 dm = vec2((fract(u - h1 - maelstromSpin() / TAU + 0.5) - 0.5) * circ, y - hy);   // AUDIT WORLD-REWARDS E5: carried round WITH the pool (maelstromDropAt)
    spray += exp(-dot(dm, dm) / 0.0003) * (1.0 - smoothstep(0.7, 1.0, life));
  }
  col += mix(MS_TIDE, MS_FOAM, 0.7) * 0.55 * spray * breath;
  // kindled UP, as the wheel's light is: the spray rising from the feet
  float kindled = clamp((uKindle * 1.25 - v) / 0.15, 0.0, 1.0);
  return kindled * col;
}
`,Aa=`
const vec3 SP_BEACON = ${W(k.beacon)};
const vec3 SP_WHITE = ${W(k.white)};
const vec3 SP_EMBER = ${W(k.ember)};
const vec3 SP_COAL = ${W(k.coal)};
const vec3 SP_FLAME = ${W(k.flame)};
const vec3 SP_DAWN = ${W(k.dawn)};
const vec3 SP_DAWN_GOLD = ${W(k.dawnGold)};
float spireFade(float r) { return 1.0 - smoothstep(uGroundR - 0.2, uGroundR, r); }
// BEACONLIGHT
float beaconBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(E.pulse)}); }
vec3 beaconGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float breath = beaconBreath(), px = turnPixel();
  // THE POOL of gold-white light about the feet, and THE RING the beacons stand on - the Spire's wall seen from above:
  // a line of gold between two fine white ones, its glow about it
  float dr = r - uRingR;
  vec3 col = SP_BEACON * exp(-r * r / 0.35) * 0.18 * breath + SP_BEACON * exp(-dr * dr / 0.004) * 0.14 * breath;
  col += SP_BEACON * turnBand(dr, -0.011, 0.011, px) * 0.5 * breath;
  col += SP_WHITE * (turnBand(dr, -0.05, -0.043, px) + turnBand(dr, 0.043, 0.05, px)) * 0.2 * breath;
  // never the angle at the middle, where atan(0, 0) is no number (the resonance's AUDIT)
  if (r > 0.05) {
    // THE BEACONS: braziers of white fire on the ring, lit one after another round it (beaconLit) and fading after -
    // each a gold bowl, a white heart, and a four-pointed glint as it catches
    float a = atan(p.y, p.x), turn = fract(a / TAU);
    float k = floor(turn * ${8 .toFixed(1)} + 0.5);
    float ak = k / ${8 .toFixed(1)} * TAU;
    vec2 d = p - vec2(cos(ak), sin(ak)) * uRingR;
    float age = fract(uTime ${q(E.kindle)} - k / ${8 .toFixed(1)}), lit = exp(-age * 4.0);
    float bowl = turnBand(length(d), 0.034, 0.043, px);
    float heart = exp(-dot(d, d) / 0.0012) * (0.35 + 0.65 * lit);
    vec2 ad = abs(d);
    float glint = (exp(-ad.x * 110.0 - ad.y * 11.0) + exp(-ad.y * 110.0 - ad.x * 11.0)) * lit;
    col += SP_BEACON * bowl * 0.55 + (SP_WHITE * 0.9 + SP_BEACON * 0.4) * heart + SP_WHITE * glint * 0.9;
    col += SP_BEACON * exp(-dot(d, d) / 0.012) * 0.25 * lit;   // its light on the stone about it
    // THE LIGHT PASSING round the ring from the last beacon lit to the next: a comet on the line, its tail behind it
    float behind = fract(fract(uTime ${q(E.kindle)}) - turn);
    col += (SP_WHITE * 0.7 + SP_BEACON * 0.5) * exp(-behind * 18.0) * exp(-dr * dr / 0.0005) * 0.9;
  }
  return col * uKindle * spireFade(r);
}
vec3 beaconWall(vec2 q) {
  float u = q.x, v = q.y;
  // a faint rise of gold off the ring, gone by the knee
  vec3 col = SP_BEACON * 0.1 * (1.0 - smoothstep(0.0, 0.25, v)) * beaconBreath();
  // THE BEAMS: each beacon throws its light straight up as it is lit - a white shaft off its brazier, as high as the
  // chest when it catches and sinking as it fades, a shimmer climbing it
  float circ = TAU * uRingR;
  float k = floor(u * ${8 .toFixed(1)} + 0.5);
  float age = fract(uTime ${q(E.kindle)} - k / ${8 .toFixed(1)}), lit = exp(-age * 3.0);
  float du = (fract(u - k / ${8 .toFixed(1)} + 0.5) - 0.5) * circ;
  float reach = ${K(rr.up)} * (0.25 + 0.75 * lit);
  float shaft = exp(-du * du / ${(rr.width*rr.width).toFixed(6)}) * (1.0 - smoothstep(reach * 0.4, reach, v));
  float shimmer = 0.75 + 0.25 * sin(TAU * (v * 6.0 - uTime ${q(E.pulse)} * 4.0));
  col += (SP_WHITE * 0.55 + SP_BEACON * 0.45) * shaft * (0.12 + 0.88 * lit) * shimmer * 0.9;
  // THE MOTES: gold-white, rising off the ring past the chest, each at its own place and pace, swaying as they climb
  float motes = 0.0;
  for (int m = 0; m < 22; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 91.17 + 0.7) * 43758.5453), h2 = fract(sin(fm * 33.71 + 2.9) * 24634.6345);
    float mv = fract(uTime ${q(E.mote)} * (1.0 + mod(fm, 3.0)) + h2);
    vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ + 0.04 * sin(TAU * (mv * 2.0 + h1)), (v - mv) * uFlameH);
    motes += exp(-dot(dm, dm) / 0.0003) * (1.0 - mv) * smoothstep(0.0, 0.06, mv);
  }
  col += (SP_WHITE * 0.7 + SP_BEACON * 0.5) * motes;
  // kindled UP: the light rising from the feet
  return col * clamp(uKindle * 1.25 - v, 0.0, 0.15) / 0.15;
}
// THE BURNING STAIR
float stairFlare() { return 0.8 + 0.2 * sin(uTime * TAU ${q(tr.flare)}); }
vec3 stairGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float px = turnPixel(), flare = stairFlare();
  // THE COAL's glow under the feet, cracked: the floor within the stair burning through its seams
  vec3 col = SP_COAL * exp(-r * r / 0.3) * 0.3 * flare;
  if (r > 0.05) {
    // THE STAIR: its steps round the feet, each a little hotter than the one above it, the whole of it turning DOWN -
    // each tread a slab of stone, its lip burning, the fire showing through the cracks across it
    float a = atan(p.y, p.x), turn = fract(a / TAU);
    float s = fract(turn - uTime ${q(tr.descend)}) * ${12 .toFixed(1)};
    float k = floor(s), f = fract(s), heat = (k + 1.0) / ${12 .toFixed(1)};
    // the stair winds down as it turns: each step's inner edge a little further in than the one above it, the lowest
    // the whole tread
    float inner = uRingR - ${$n.toFixed(3)} + 0.05 * (1.0 - heat);
    float tread = turnBand(r, inner, uRingR, px);
    float riser = 1.0 - smoothstep(0.0, 0.07, f);   // the step's lip, lit, along its leading edge
    float gap = smoothstep(0.0, 0.03, f) * (1.0 - smoothstep(0.97, 1.0, f));   // and a dark line between two steps
    float across = (r - inner) / (uRingR - inner);
    float cn = vnoiseP(vec2(s * 3.0, across * 4.0 + uTime * ${K(nr.crack)}), vec2(${G(36)}, ${G(nr.crack*120)}));
    float crack = pow(1.0 - abs(cn * 2.0 - 1.0), 14.0) * smoothstep(0.08, 0.3, f);
    float stone = 0.75 + 0.25 * vnoiseP(vec2(s * 9.0, across * 7.0), vec2(${G(108)}, 7.0));
    col += mix(SP_COAL, SP_EMBER, heat) * (0.15 + 0.55 * heat) * stone * tread * gap * flare;
    col += SP_FLAME * tread * riser * 0.8 * (0.4 + 0.6 * heat) * flare;
    col += fireRamp(0.45 + 0.4 * heat) * crack * tread * gap * (0.15 + 0.85 * heat) * flare;
    // THE EMBERS' LANDING: each falling ember (stairWall's) striking the stair in a splash of sparks
    for (int m = 0; m < 20; m++) {
      float fm = float(m);
      float h1 = fract(sin(fm * 57.31 + 1.3) * 43758.5453), h2 = fract(sin(fm * 21.77 + 4.1) * 24634.6345);
      float mv = 1.0 - fract(uTime ${q(tr.ember)} * (1.0 + mod(fm, 3.0)) + h2);
      float fresh = 1.0 - smoothstep(0.0, 0.06, mv);
      if (fresh <= 0.0) continue;
      float am = (h1 + 0.05 * sin(TAU * h1) / (TAU * uRingR)) * TAU;
      vec2 dm = p - vec2(cos(am), sin(am)) * (uRingR - ${$n.toFixed(3)} * 0.5);
      col += (SP_FLAME * 0.8 + SP_EMBER * 0.5) * exp(-dot(dm, dm) / 0.0016) * fresh;
    }
  }
  return col * uKindle * spireFade(r);
}
vec3 stairWall(vec2 q) {
  float u = q.x, v = q.y, flare = stairFlare();
  // the stair's heat rising off it, gone by the knee
  vec3 col = SP_EMBER * 0.1 * (1.0 - smoothstep(0.0, 0.2, v)) * flare;
  // THE LIPS' FIRE: low tongues licking up off each step's burning lip as the stair turns down, the lower steps' taller
  float s = fract(u - uTime ${q(tr.descend)}) * ${12 .toFixed(1)};
  float k = floor(s), heat = (k + 1.0) / ${12 .toFixed(1)};
  float lipM = min(fract(s), 1.0 - fract(s)) * TAU * uRingR / ${12 .toFixed(1)};
  float tn = fbmP(vec2(s * 4.0, v * 5.0 - uTime * ${K(nr.tongue)}), vec2(${G(48)}, ${G(nr.tongue*120)}));
  float tall = 0.05 + 0.13 * heat;
  float tongue = (1.0 - smoothstep(0.0, 0.035, lipM - 0.02 * tn)) * (1.0 - smoothstep(0.0, tall, v * uFlameH - (tn - 0.5) * 0.06));   // edges in order (GLSL's smoothstep)
  col += fireRamp(0.35 + 0.5 * heat * (1.0 - v * uFlameH / max(tall, 0.01))) * tongue * 0.9 * flare;
  // THE EMBERS, FALLING from over the head, each at its own place and pace, drifting - a streak longer than it is wide,
  // cooling as it falls
  float circ = TAU * uRingR, embers = 0.0;
  for (int m = 0; m < 20; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 57.31 + 1.3) * 43758.5453), h2 = fract(sin(fm * 21.77 + 4.1) * 24634.6345);
    float mv = 1.0 - fract(uTime ${q(tr.ember)} * (1.0 + mod(fm, 3.0)) + h2);
    vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ + 0.05 * sin(TAU * (mv + h1)), (v - mv) * uFlameH * 0.35);
    embers += exp(-dot(dm, dm) / 0.0004) * (0.25 + 0.75 * mv) * smoothstep(0.0, 0.08, mv) * (1.0 - smoothstep(0.9, 1.0, mv));
  }
  col += (SP_FLAME * 0.6 + SP_EMBER * 0.6) * embers;
  // kindled DOWN: the embers' first fall, from over the head to the stair
  return col * clamp(uKindle * 1.25 - (1.0 - v), 0.0, 0.15) / 0.15;
}
// FIRSTLIGHT - SPIRE-FIRST: the climb (dawnClimb, node's law): Redoubt k taken, its spire up, and down again with the rest
const vec3 SP_DAWN_ROSE = ${W(k.dawnRose)};
float dawnBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(hr.breath)}); }
float dawnNow() { return fract(uTime ${q(hr.climb)}); }
float dawnDown(float c) { return 1.0 - smoothstep(${K(O.hold)}, ${K(O.down)}, c); }
float dawnAt(float k) { return ${K(O.at)} + k * ${K(O.step)}; }
float dawnTaken(float k, float c) { float at = dawnAt(k); return smoothstep(at, at + ${K(O.rise)}, c) * dawnDown(c); }
float dawnFlare(float k, float c) { float at = dawnAt(k); return c >= at ? exp(-(c - at) * ${G(O.flare)}) * dawnDown(c) : 0.0; }
// round the ring from the climb's start (0 .. 1): I's lozenge at a twentieth, X's at nineteen twentieths
float dawnRound(float turn) { return fract(turn + ${K(or)}); }
vec3 dawnGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float px = turnPixel(), breath = dawnBreath(), c = dawnNow(), dawn = dawnTaken(${G(9)}, c);
  float dr = r - uRingR, ri = uRingR - ${K(ar)};
  // THE POOL: pale dawn-gold about the feet, warmer once the dawn has broken
  vec3 col = SP_DAWN_GOLD * exp(-r * r / 0.3) * (0.08 + 0.06 * dawn) * breath;
  // THE DIAL: the ring, one crisp line of the dawn's white, its edge a pixel wide, in a dawn-gold glow; its inner line a
  // thinner one of gold
  float ring = turnBand(r, uRingR - ${(D/2).toFixed(3)}, uRingR + ${(D/2).toFixed(3)}, px);
  float inner = turnBand(r, ri - ${(D/4).toFixed(3)}, ri + ${(D/4).toFixed(3)}, px);
  col += SP_DAWN * ring * 0.85 + SP_DAWN_GOLD * exp(-dr * dr / 0.004) * 0.25 * breath + SP_DAWN_GOLD * inner * 0.45;
  // never the angle at the middle, where atan(0, 0) is no number (the resonance's AUDIT)
  if (r > 0.05) {
    float a = atan(p.y, p.x), s = dawnRound(a / TAU);
    // THE SUNRISE: a light circling the ring slowly, as the sun climbs round the edge of the world
    float sweep = pow(max(0.5 + 0.5 * cos(a - uTime * TAU ${q(hr.sweep)}), 0.0), 10.0);
    col += SP_DAWN * sweep * exp(-dr * dr / 0.002) * 0.6;
    // THE CLIMB'S LANE, between the lines: lit round from I to where the climb has come - it reaches each Redoubt as it
    // is taken and rests on X - its head bright while it climbs, faded in off the start so the start is no hard edge
    float lane = turnBand(r, ri + ${(D/4).toFixed(3)}, uRingR - ${(D/2).toFixed(3)}, px);
    float reach = min(${K(.5/10)} + (c - ${K(O.at)}) / ${K(O.step*10)}, ${K(1-.5/10)});
    float behind = (reach - s) * TAU * r;
    float head = exp(-behind * behind / 0.0016) * (1.0 - smoothstep(${K(1-.7/10)}, ${K(1-.5/10)}, reach));
    col += (SP_DAWN_GOLD * 0.26 * smoothstep(-0.006, 0.006, behind) + SP_DAWN * 0.9 * head) * lane * smoothstep(0.0, 0.012, s) * dawnDown(c);
    // THE TEN REDOUBTS on the ring: each a lozenge, its outline standing until it is taken, then filled with the dawn
    // and flaring as it is; X the larger, and when the dawn breaks a star of four points
    float sk = s * ${G(10)}, k = floor(sk), crown = k > ${G(8.5)} ? ${K(cr)} : 1.0;
    vec2 m = vec2((fract(sk) - 0.5) / ${G(10)} * TAU * r, dr) / (vec2(${K(sr[0])}, ${K(sr[1])}) * crown);
    float dd = abs(m.x) + abs(m.y), mpx = px / (${K(sr[0])} * crown);
    float face = clamp((1.0 - dd) / mpx + 0.5, 0.0, 1.0), outline = turnBand(dd, 0.7, 1.0, mpx);
    float tk = dawnTaken(k, c), fk = dawnFlare(k, c);
    col += SP_DAWN_GOLD * outline * 0.55 * breath + mix(SP_DAWN_GOLD, SP_DAWN, 0.6) * face * tk * 0.9 + SP_WHITE * exp(-dot(m, m) * 1.5) * fk * 1.2;
    float star = exp(-abs(m.x) * 0.35) * exp(-m.y * m.y * 60.0) + exp(-abs(m.y) * 0.35) * exp(-m.x * m.x * 60.0);
    col += SP_WHITE * star * dawn * step(${G(8.5)}, k) * 0.55 * breath;
    // THE SUNBURST past the ring, turning slowly: rays long and short by turns, gold at the ring and rose at their tips,
    // faint until the dawn breaks; and as X is taken the dawn's light runs out along them across the ground
    float past = r - uRingR - ${K(D)};
    if (past > 0.0) {
      float sr = fract(a / TAU + uTime ${q(hr.rays)}) * ${G(20)}, j = floor(sr);
      float ur = past / mix(${K(dr[1])}, ${K(dr[0])}, 1.0 - mod(j, 2.0));
      float across = (fract(sr) - 0.5) / ${G(20)} * TAU * r, w = ${K(fr)} * max(1.0 - ur, 0.0) + px * 0.5;
      float ray = exp(-across * across / (w * w)) * pow(max(1.0 - ur, 0.0), 1.5);
      float since = c - dawnAt(${G(9)}), front = uRingR + since * ${G(O.wave)};
      float wave = since >= 0.0 ? exp(-(r - front) * (r - front) / 0.0036) * exp(-since * 25.0) * dawnDown(c) : 0.0;
      col += mix(SP_DAWN_GOLD, SP_DAWN_ROSE, smoothstep(0.2, 1.0, ur)) * ray * ((0.12 + 0.3 * dawn) * breath + wave * 1.2) + SP_DAWN * wave * 0.2;
    }
  }
  return col * uKindle * spireFade(r);
}
vec3 dawnWall(vec2 q) {
  float u = q.x, v = q.y, y = v * uFlameH, px = turnPixel(), c = dawnNow(), breath = dawnBreath();
  float dawn = dawnTaken(${G(9)}, c), circ = TAU * uRingR;
  // THE VEIL: pale light rising off the ring in streaks, gone by the shin
  float yv = y / ${K(pr)}, fv = max(1.0 - yv, 0.0);
  float n = vnoiseP(vec2(u * 48.0, yv * 1.2 - uTime * ${gr.veil.toFixed(3)}), vec2(48.0, ${(gr.veil*120).toFixed(1)}));
  vec3 col = (SP_DAWN * 0.5 + SP_DAWN_GOLD * 0.5) * (n * n * fv * fv * 0.45 + exp(-yv * 6.0) * 0.15) * breath;
  // THE TEN SPIRES, one off each Redoubt, I the lowest and X the tallest: each a third of itself until its Redoubt is
  // taken, then standing whole (dawnSpireH) - rose at its foot, the dawn's gold up it and white at its point, a sunrise up
  // its height; a star at its point, and X's crowned when the dawn breaks
  float sk = dawnRound(u) * ${G(10)}, k = floor(sk), crown = k > ${G(8.5)} ? ${K(cr)} : 1.0;
  float x = (fract(sk) - 0.5) / ${G(10)} * circ, tk = dawnTaken(k, c), fk = dawnFlare(k, c);
  float h = (${K(lr[0])} + ${K(lr[1]-lr[0])} * k / ${G(9)}) * (0.3 + 0.7 * tk), yt = y / h;
  float w = ${K(ur)} * crown * max(1.0 - yt, 0.0);
  float spire = clamp((w - abs(x)) / px + 0.5, 0.0, 1.0) * (1.0 - step(1.0, yt));
  float glow = exp(-x * x / (w * w * 9.0 + 0.0004)) * max(1.0 - yt, 0.0);
  vec3 tint = mix(mix(SP_DAWN_ROSE, SP_DAWN_GOLD, smoothstep(0.0, 0.5, yt)), SP_DAWN, smoothstep(0.5, 1.0, yt));
  col += tint * (spire * 0.9 + glow * 0.25) * (0.22 + 0.78 * tk + 0.8 * fk);
  vec2 d = vec2(x, y - h);
  float tip = exp(-dot(d, d) / 0.0006) * (0.15 + 0.85 * tk) + exp(-dot(d, d) / 0.004) * fk;
  float star = (exp(-abs(d.x) / 0.06) * exp(-d.y * d.y / 0.00006) + exp(-abs(d.y) / 0.09) * exp(-d.x * d.x / 0.00006)) * dawn * step(${G(8.5)}, k);
  col += SP_WHITE * (tip + star * 0.6 * breath);
  // FIRST LIGHT: as X is taken a shaft shoots up off its point past the head, and stands faint while the dawn holds; and
  // the motes, dawn-white, rising off the ring, more once it has broken. Neither from inside the ring - the wearer's own
  // first person is never veiled by them
  float outside = smoothstep(0.5 * uRingR, 0.8 * uRingR, length(uCamPos.xz - uAt.xz));
  float since = c - dawnAt(${G(9)});
  float top = mix(h, uFlameH, clamp(since * 30.0, 0.0, 1.0));
  float shaft = since >= 0.0 && k > ${G(8.5)} ? exp(-x * x / 0.0003) * smoothstep(h, h + 0.05, y) * (1.0 - smoothstep(top - 0.1, top, y)) * (1.0 - 0.6 * v) * (0.25 * dawn + 0.9 * exp(-since * 25.0) * dawnDown(c)) : 0.0;
  float motes = 0.0;
  for (int mt = 0; mt < 12; mt++) {
    float fm = float(mt);
    float h1 = fract(sin(fm * 63.17 + 2.3) * 43758.5453), h2 = fract(sin(fm * 19.91 + 0.9) * 24634.6345);
    float mv = fract(uTime ${q(hr.mote)} * (1.0 + mod(fm, 2.0)) + h2);
    vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ + 0.05 * sin(TAU * (mv + h1)), (v - mv) * uFlameH);
    motes += exp(-dot(dm, dm) / 0.00025) * (1.0 - mv) * smoothstep(0.0, 0.06, mv);
  }
  col += (mix(SP_DAWN_GOLD, SP_WHITE, 0.5) * shaft + mix(SP_DAWN, SP_WHITE, 0.5) * motes * (0.35 + 0.65 * dawn)) * outside;
  // kindled UP: the light rising from the feet
  return col * clamp(uKindle * 1.25 - v, 0.0, 0.15) / 0.15;
}
`;function J(e,t=4){let n=String(e).match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)/g)??[],r=[],i=0,a=null,o=null,s=null,c=()=>{let t=Number(n[i++]);if(!Number.isFinite(t))throw Error(`glyphEdges: a number wanted in ${e}`);return t},l=e=>Math.round(e*1e3)/1e3,u=t=>{if(!o)throw Error(`glyphEdges: a figure must begin with M in ${e}`);(l(o[0])!==l(t[0])||l(o[1])!==l(t[1]))&&r.push([o[0],o[1],t[0],t[1]]),o=t};for(;i<n.length;)if(/[A-Za-z]/.test(n[i])&&(a=n[i++]),a===`M`)s&&u(s),o=[c(),c()],s=o,a=`L`;else if(a===`L`)u([c(),c()]);else if(a===`Q`){if(!o)throw Error(`glyphEdges: a figure must begin with M in ${e}`);let n=o,r=[c(),c()],i=[c(),c()];for(let e=1;e<=t;e++){let a=e/t,o=1-a;u([o*o*n[0]+2*o*a*r[0]+a*a*i[0],o*o*n[1]+2*o*a*r[1]+a*a*i[1]])}}else if(a===`Z`)s&&u(s),a=null;else throw Error(`glyphEdges: '${a}' is not drawn here`);return s&&u(s),r}var ja=J(Pt),Ma=J(Ft),Na=(e,t)=>`const vec4 ${e}[${t.length}] = vec4[${t.length}](${t.map(e=>`vec4(${e.map(e=>e.toFixed(3)).join(`, `)})`).join(`, `)});`,Pa=`
const float CLOAK_TAU = 6.283185307179586;
// x squared - never pow(x, 2.0), which GLSL leaves undefined for a negative x (AUDIT: a driver's exp2/log2 answers NaN)
float cloakSq(float x) { return x * x; }
float cloakHash(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
// the wearer's facing: forward is (sin, cos) in x and z (player/motor.js), the right a quarter turn from it
vec2 cloakFwd() { return vec2(sin(uYaw), cos(uYaw)); }
vec2 cloakBearing(float u) { float th = u * CLOAK_TAU; return cloakFwd() * cos(th) + vec2(cos(uYaw), -sin(uYaw)) * sin(th); }
// 0 at the front's middle, 1 down the back
float cloakBackOf(float u) { return 0.5 - 0.5 * cos(u * CLOAK_TAU); }
// where in its folds the cloth is round the body - uneven, so they read as cloth and not as fluting - and the fold
// itself: -1 in a crease .. 1 on a ridge
float cloakFoldPhase(float u) { return u * CLOAK_TAU * ${G(14)} + 0.8 * sin(u * CLOAK_TAU * 3.0); }
float cloakFoldOf(float u) { return cos(cloakFoldPhase(u)); }
// how much the cape hangs free at y: none over the shoulders, all of it toward the hem - the folds' depth and the billow
float cloakDrapeOf(float y) { return smoothstep(0.05, 0.9, 1.0 - y / ${K(b)}); }
// the radius about its axis at y (m up) on bearing u: the cape from the shoulders - narrower front to back than across,
// as a body is - falling and flaring to the hem, its back hanging further out; over the shoulders in to the neck; the
// hood round the head, narrower across than deep, closing over the crown
float cloakRadius(float u, float y) {
  float c2 = cloakSq(cos(u * CLOAK_TAU));
  if (y < ${K(b)}) {
    float s = 1.0 - y / ${K(b)};
    float squash = mix(${K(Dt.shoulder)}, ${K(Dt.hem)}, smoothstep(0.0, 0.8, s));
    return mix(${K(yt)}, ${K(bt)}, pow(s, 1.3)) * (1.0 - squash * c2) + ${K(Ct)} * cloakBackOf(u) * pow(s, 1.2);
  }
  float across = 1.0 - ${K(Dt.hood)} * (1.0 - c2);
  if (y < ${K(_t)}) return mix(${K(yt)} * (1.0 - ${K(Dt.shoulder)} * c2), ${K(xt)} * across, smoothstep(${K(b)}, ${K(_t)}, y));
  if (y < ${K(y)}) return mix(${K(xt)}, ${K(St)}, smoothstep(${K(_t)}, ${K(y)}, y)) * across;
  float s = (y - ${K(y)}) / ${K(.19999999999999996)};
  return ${K(St)} * across * sqrt(max(0.0, 1.0 - s * s));
}
// how far behind the body's middle its axis stands at y (m): the cape's on the body; the hood's behind the face, its
// peak fallen back a little further
float cloakAxisBack(float y) { return ${K(wt)} * smoothstep(${K(b)}, ${K(_t)}, y) + ${K(Tt)} * smoothstep(${K(y)}, ${K(gt)}, y); }
// the opening at the front, half its width in turns: wide at the hem, narrowing up the chest and closed at the clasp
// where its edges meet; the collar whole round the throat; the hood's face open
float cloakOpenHalf(float y) {
  float body = mix(${K(kt.hem)}, ${K(kt.chest)}, smoothstep(0.0, ${K(1.23)}, y)) * (1.0 - smoothstep(${K(1.23)}, ${K(vt)}, y));
  float fy = (y - ${K(At.y)}) / ${K(At.h)};
  return max(body, ${K(kt.face)} * sqrt(max(0.0, 1.0 - fy * fy)));
}
// a body-frame offset (x the wearer's right, y their forward, m) in the world's x and z
vec2 cloakWorldXZ(vec2 b) { return vec2(cos(uYaw), -sin(uYaw)) * b.x + cloakFwd() * b.y; }
// how far down its hang a height is: 0 at the shoulders and over them, 1 at the feet
float cloakHangOf(float y) { return clamp(1.0 - y / ${K(b)}, 0.0, 1.0); }
// THE SWING's lag on a turn at y (\`uSwing\` w, rad): the turns its bearing has fallen behind, the more the lower
float cloakTwistAt(float y) { return uSwing.w / CLOAK_TAU * pow(cloakHangOf(y), 1.2); }
// THE TEAR: how far the cloak has torn apart (0 whole .. 1 gone) - \`uTorn\` the seconds since its wearer turned beast,
// negative while they have not
float cloakRipOf() { return uTorn < 0.0 ? 0.0 : clamp(uTorn / ${K(Ht)}, 0.0, 1.0); }
`,Fa=`
const vec3 CLOAK_CRIMSON = ${W(qt.crimson)};
const vec3 CLOAK_EMBER = ${W(qt.ember)};
const vec3 CLOAK_SHADOW = ${W(qt.shadow)};
const vec3 CLOAK_LINING = ${W(qt.lining)};
float cloakBreath() { return 0.85 + 0.15 * sin(uTime * CLOAK_TAU ${q(Kt.pulse)}); }
// THE WEARER'S GLYPH (ui/playerBadge.js GLYPH_PATH.shadowfang, the Shadow Fang account's wolf's head, and its eye - GLYPH_DETAIL),
// cut into straight edges (glyphEdges) in its own 16-unit box, y down as its path is: the distance to its outline,
// negative inside (even-odd - the badge fills nonzero, the same for a path that never crosses itself, which a pin checks)
${Na(`CLOAK_GLYPH_EDGES`,ja)}
${Na(`CLOAK_EYE_EDGES`,Ma)}
float cloakSeg2(vec2 p, vec4 e) { vec2 ab = e.zw - e.xy, w = p - e.xy; vec2 q = w - ab * clamp(dot(w, ab) / dot(ab, ab), 0.0, 1.0); return dot(q, q); }
float cloakCross(vec2 p, vec4 e) { float c = step(e.y, p.y) - step(e.w, p.y); return c != 0.0 && p.x < e.x + (p.y - e.y) * (e.z - e.x) / (e.w - e.y) ? 1.0 : 0.0; }
float cloakGlyphD(vec2 p) {
  float d = 1e9, n = 0.0;
  for (int i = 0; i < ${ja.length}; i++) { d = min(d, cloakSeg2(p, CLOAK_GLYPH_EDGES[i])); n += cloakCross(p, CLOAK_GLYPH_EDGES[i]); }
  return (mod(n, 2.0) > 0.5 ? -1.0 : 1.0) * sqrt(d);
}
float cloakEyeD(vec2 p) {
  float d = 1e9, n = 0.0;
  for (int i = 0; i < ${Ma.length}; i++) { d = min(d, cloakSeg2(p, CLOAK_EYE_EDGES[i])); n += cloakCross(p, CLOAK_EYE_EDGES[i]); }
  return (mod(n, 2.0) > 0.5 ? -1.0 : 1.0) * sqrt(d);
}
// THE EMBLEM at p in its own measure (its disc's edge at 1.4, x across to the eye's right, y up; w a pixel's width in
// it): the wearer's glyph filled in crimson deepening down to the mane, its outline lit, its eye an ember; a ring about
// it and a fine ring outside that, on a disc of shadow - the light it gives (rgb) and its disc (a)
vec4 cloakEmblemAt(vec2 p, float w) {
  float l = length(p);
  if (l > 1.45) return vec4(0.0);   // past its disc, no glyph to measure
  vec2 g = vec2(8.0 + p.x * 7.0, 8.0 - p.y * 7.0);   // into the glyph's box: seven of its units to one
  float gd = cloakGlyphD(g) / 7.0;
  float fill = 1.0 - smoothstep(-w, 0.0, gd);
  float ring = 1.0 - smoothstep(0.0, w, abs(l - 1.2) - 0.035);
  float fine = 1.0 - smoothstep(0.0, w, abs(l - 1.33) - 0.014);
  vec3 col = CLOAK_CRIMSON * (fill * mix(0.2, 0.62, smoothstep(-0.9, 0.9, p.y)) + 0.5 * exp(-gd * gd / (w * w * 2.0)) + 0.1 * exp(-max(gd, 0.0) * 14.0) + ring * 0.62 + fine * 0.32);
  col = mix(col, CLOAK_EMBER, (1.0 - smoothstep(-w, 0.0, cloakEyeD(g) / 7.0)) * 0.9);
  return vec4(col * cloakBreath(), 1.0 - smoothstep(1.37, 1.42, l));
}
// THE EMBROIDERY m metres in from an edge, \`along\` it: a line at the edge, a band of wolf's teeth inside it, a fine line
// at the band's inner side
float cloakTrim(float m, float along) {
  if (m < 0.0 || m > ${K(Mt.band+.012)}) return 0.0;
  float tooth = abs(fract(along / ${K(Mt.tooth)}) - 0.5) * 2.0;
  float line = 0.009 + tooth * ${K(Mt.band-.018)};
  return exp(-cloakSq(m - 0.004) / 0.00001) + 0.7 * exp(-cloakSq(m - line) / 0.00001) + 0.45 * exp(-cloakSq(m - ${K(Mt.band)}) / 0.000006);
}
vec4 cloakWall(vec2 q) {
  float u = q.x, v = q.y, y = v * uFlameH, t = uTime;
  // KINDLED: drawn in out of smoke from the hem up - nothing past the line the kindling has reached, embers along it
  float grown = uKindle * 1.25 - 0.1 - v - (vnoiseP(vec2(u * 16.0, y * 5.0), vec2(16.0, 64.0)) - 0.5) * 0.2;
  if (grown < 0.0) discard;
  float r = max(cloakRadius(u, y), 0.04), circ = CLOAK_TAU * r;
  float su = u > 0.5 ? u - 1.0 : u;   // signed round from the front: the wearer's right positive
  // THE CLASP at the throat, where the opening's edges meet - whole over them (seen from the front: its x the eye's right)
  vec2 cp = vec2(-su * circ, y - ${K(1.418)}) * ${K(1.4/Rt)};
  float brooch = 1.0 - smoothstep(1.37, 1.42, length(cp));
  // THE OPENING at the front: metres into the cloth from its edge
  float edgeM = (abs(su) - cloakOpenHalf(y)) * circ;
  if (edgeM < 0.0 && brooch <= 0.0) discard;
  // TORN, when its wearer turns beast: seams opening across it, its pieces gone one after another, embers along every
  // tear - the cells of a warped grid round and up it, twelve round so it closes on itself
  float rip = cloakRipOf(), torn = 0.0;
  if (rip > 0.0) {
    vec2 c = vec2(u * 12.0, y * 6.0) + (vec2(vnoiseP(vec2(u * 24.0, y * 9.0), vec2(24.0, 64.0)), vnoiseP(vec2(u * 24.0 + 7.0, y * 9.0), vec2(24.0, 64.0))) - 0.5) * 0.7;
    vec2 f = fract(c);
    float seam = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) - rip * 0.3;
    if (seam < 0.0 || cloakHash(vec2(mod(floor(c.x), 12.0), floor(c.y)) + 0.5) < rip * 1.3 - 0.2) discard;
    torn = exp(-seam * seam / 0.0015);
  }
  // the cloth's facing - round the body, bent by its folds, and tilted by its lean in and out as it rises (the hood's
  // top, the shoulders) - against the eye, for its light. ITS TWO SIDES ARE TWO DRAWS (\`uSide\`): its lining (0, the
  // faces turned from the eye, culled to them) laid first and its outside (1) over it, so one row's far cloth never lies
  // over the next row's near - the side the BENT mesh's own winding says (AUDIT: the rest pose's normal misnamed up to a
  // quarter of it posed), so this facing only lights it
  float drape = cloakDrapeOf(y);
  float phase = cloakFoldPhase(u), fold = cos(phase) * drape;
  vec2 bn = cloakBearing(u + 0.02 * sin(phase) * drape + cloakTwistAt(y));
  float lean = (cloakRadius(u, y + 0.01) - cloakRadius(u, y - 0.01)) * 50.0 - (cloakAxisBack(y + 0.01) - cloakAxisBack(y - 0.01)) * 50.0 * dot(cloakFwd(), bn);
  vec3 e = uCamPos - vWorld;
  float toward = dot(normalize(vec3(bn.x, -lean, bn.y)), dot(e, e) > 1e-8 ? normalize(e) : vec3(bn.x, 0.0, bn.y));
  // never from inside it: the wearer's own first person sees no shadow over the view
  vec2 hx = cloakWorldXZ(uCapeH.xz); float outside = smoothstep(${K(Jt)}, ${K(.44999999999999996)}, distance(uCamPos, uAt + vec3(hx.x, uCapeH.y, hx.y)));   // by the hood's middle (AUDIT 2)
  float breath = cloakBreath();
  // THE HEM, longest down the back and ragged, its last hand's breadth coming apart into smoke that falls from it
  float hemM = y - mix(${K(Et.edge)}, ${K(Et.back)}, cloakBackOf(u)) - 0.035 * vnoiseP(vec2(u * 24.0, 0.5), vec2(24.0, 8.0)) - 0.05 * pow(vnoiseP(vec2(u * 9.0, 2.5), vec2(9.0, 8.0)), 3.0);
  float smoke = fbmP(vec2(u * 16.0, y * 3.0 + t * ${K(x.hem)}), vec2(16.0, ${G(x.hem*120)}));
  float fray = 1.0 - smoothstep(0.0, 0.1, hemM);
  float tear = smoke - fray * 0.8;
  if (edgeM >= 0.0 && (tear < 0.0 || hemM < 0.0)) {
    // what has come apart: smoke trailing off the hem, a hand below it at most, a crimson glow in it
    float trail = smoothstep(0.25, 0.65, smoke) * (1.0 - smoothstep(0.0, 0.12, -hemM)) * 0.55;
    if (trail <= 0.002) discard;
    return vec4(CLOAK_CRIMSON * trail * 0.05 * breath * outside, trail * outside);
  }
  float rim = pow(max(0.0, 1.0 - abs(toward)), 3.0);
  float stir = fbmP(vec2(u * 10.0, y * 2.0 - t * ${K(x.smoke)}), vec2(10.0, ${G(x.smoke*120)}));
  vec3 col;
  float shade;
  float lit = abs(toward);
  if (uSide == 1) {
    // ITS OUTSIDE: shadow, dense and dark and stirring, the folds' ridges catching a crimson sheen, a crimson rim
    // where it turns away
    shade = 0.86 + 0.08 * rim - 0.1 * stir;
    col = CLOAK_SHADOW * (0.5 + 0.5 * lit) * (0.8 + 0.2 * fold) + CLOAK_CRIMSON * (0.25 * rim + 0.06 * pow(max(fold, 0.0), 3.0) * lit) * breath;
    // THE MANTLE over the shoulders: its scalloped edge stitched in crimson, its shadow on the cape under it
    float me = y - ${K(jt)} + 0.03 * sin(3.14159265 * fract(u * ${G(16)}));
    shade += 0.06 * step(0.0, me);
    col *= 1.0 - 0.6 * exp(-cloakSq(me + 0.012) / 0.0001);
    col += CLOAK_CRIMSON * exp(-cloakSq(me - 0.005) / 0.00001) * 0.4 * breath;
    // THE EMBLEM on its back, on a disc of deeper shadow and burning through it (seen from behind: its x the eye's right)
    vec2 sp = vec2((0.5 - u) * circ, y - ${K(It)}) * ${K(1.4/Lt)};
    if (length(sp) < 1.45) {
      vec4 em = cloakEmblemAt(sp, 0.04);
      col = col * (1.0 - 0.5 * em.a) + em.rgb * (0.6 + 0.4 * lit);
      shade += 0.08 * em.a;
    }
  } else {
    // ITS LINING, seen through the opening and inside the hood: a deep red, brightest where it faces the eye
    shade = 0.86;
    col = CLOAK_LINING * (0.35 + 0.45 * lit + 0.2 * fold) + CLOAK_CRIMSON * 0.1 * rim * breath;
  }
  // THE EMBROIDERY down its front edges and round the hood's face, where it is open (the hem has none: its last hand's
  // breadth is fraying into smoke, smouldering where it tears - AUDIT: a band there was never seen)
  float trim = cloakTrim(edgeM, y) * step(0.001, cloakOpenHalf(y));
  col += CLOAK_CRIMSON * trim * 0.75 * breath * (uSide == 1 ? 1.0 : 0.6);
  // the hem's tear smouldering where it comes apart
  col += mix(CLOAK_CRIMSON, CLOAK_EMBER, 0.3) * exp(-tear * tear / 0.0008) * fray * 0.4 * breath;
  // THE CLASP: a brooch of the emblem over the meeting edges
  if (brooch > 0.0) {
    vec3 b = CLOAK_SHADOW * 0.5 + cloakEmblemAt(cp, 0.12).rgb * 1.3;
    col = edgeM < 0.0 ? b * brooch : mix(col, b, brooch);
    shade = edgeM < 0.0 ? 0.9 * brooch : mix(shade, 0.9, brooch);
  }
  // the tear's embers
  col += mix(CLOAK_CRIMSON, CLOAK_EMBER, 0.4) * torn * 0.9;
  // kindling, embers along the line it has reached
  col += (CLOAK_EMBER * 0.5 + CLOAK_CRIMSON) * exp(-grown * grown / 0.0006) * (1.0 - smoothstep(0.9, 1.0, uKindle));
  return vec4(col * outside, clamp(shade, 0.0, 0.94) * outside);
}
vec4 cloakGround(vec2 p) {
  float r = length(p);
  if (r > ${K(Nt)}) discard;   // nothing of it past its pool (AUDIT: the quad's outer ring paid for nothing)
  float a = r > 1e-6 ? atan(p.y, p.x) : 0.0;
  float u = fract(a / CLOAK_TAU), t = uTime;
  // THE SHADOW it pools under it, mist turning in it and drawn in toward the feet
  float mist = fbmP(vec2(u * 12.0 + t * ${K(x.swirl)}, r * 3.0 + t * ${K(x.mist)}), vec2(12.0, ${G(x.mist*120)}));
  float pool = 1.0 - smoothstep(0.25, ${K(Nt)}, r);
  float shade = pool * (0.5 + 0.35 * mist);
  // a dull crimson in the mist under the hem - the light of its embers on the ground
  float under = exp(-cloakSq(r - ${K(bt*.95)}) / 0.02) * smoothstep(0.5, 0.8, mist) * pool;
  vec3 col = CLOAK_CRIMSON * (pool * pool * 0.05 + under * 0.14) * cloakBreath();
  // KINDLED out from the feet; the quad's edge soft
  float vis = (1.0 - smoothstep(uKindle * 1.4 - 0.1, uKindle * 1.4, r)) * (1.0 - smoothstep(uGroundR - 0.2, uGroundR, r));
  return vec4(col * vis, clamp(shade, 0.0, 0.9) * vis);
}
// AN EMBLEM (uv its card's 0..1, s its age and its number): the wearer's emblem on its disc of shadow, drawn in out of
// smoke as it rises off the back and falling back to smoke at its end, embers where it forms and where it breaks; none
// while the cloak is still forming, and fading as it tears
vec4 cloakEmblem(vec2 uv, vec3 s) {
  vec2 p = (uv - 0.5) * 3.0;   // its measure: the disc's edge at 1.4, the card's at 1.5
  float gate = (1.0 - smoothstep(1.4, 1.5, max(abs(p.x), abs(p.y)))) * smoothstep(0.8, 1.0, uKindle) * (1.0 - cloakRipOf());
  if (gate <= 0.0) return vec4(0.0);   // a card that shows nothing works nothing out
  float life = clamp(min(s.x / 0.2, (1.0 - s.x) / 0.35), 0.0, 1.0);
  float held = life * 1.1 - 0.05 - vnoiseP(p * 2.2 + vec2(s.z * 7.1, s.z * 3.7), vec2(64.0));
  if (held < 0.0) return vec4(0.0);
  float form = smoothstep(0.0, 0.03, held);
  vec4 em = cloakEmblemAt(p, 0.05);
  float ember = exp(-held * held / 0.002) * (1.0 - smoothstep(0.85, 1.0, life)) * em.a;
  return vec4((em.rgb * form * 0.85 + mix(CLOAK_CRIMSON, CLOAK_EMBER, 0.4) * ember * 0.6) * gate, em.a * 0.82 * form * gate);
}
// A SHRED (uv its card's 0..1, s its number): a scrap torn off the cloak - shadow with a ragged edge smouldering crimson,
// some with a strip of the opening's wolf's teeth along them; dimmer from inside their ring (the beast's own eye)
vec4 cloakShred(vec2 uv, vec3 s) {
  vec2 p = (uv - 0.5) * 2.0;
  float h = cloakHash(vec2(s.z, 6.1));
  float shape = 0.74 - max(abs(p.x) * (0.75 + 0.5 * h), abs(p.y)) - (vnoiseP(p * 2.2 + s.z * 5.3, vec2(64.0)) - 0.5) * 0.55 - (vnoiseP(p * 6.0 + s.z * 3.1, vec2(64.0)) - 0.5) * 0.18;
  if (shape < -0.04) return vec4(0.0);
  float inside = smoothstep(-0.02, 0.02, shape);
  float burn = exp(-shape * shape / 0.002);
  float teeth = step(0.5, cloakHash(vec2(s.z, 3.3))) * exp(-cloakSq(p.y + 0.42 - abs(fract(p.x * 2.5) - 0.5) * 0.36) / 0.002) * inside;
  float gate = mix(0.35, 1.0, smoothstep(0.55, 1.0, length(uCamPos.xz - uAt.xz)));
  vec3 col = CLOAK_SHADOW * 0.4 * inside + (mix(CLOAK_CRIMSON, CLOAK_EMBER, 0.35) * burn * 0.7 + CLOAK_CRIMSON * teeth * 0.6) * cloakBreath();
  return vec4(col * gate, inside * 0.85 * gate);
}
`,Ia=`
// the cape's billow and a wave running down it - most at the hem and down the back, none at the shoulders
float cloakBillow(float u, float y, float t) {
  float th = u * CLOAK_TAU;
  float w = 0.035 * sin(2.0 * th + y * 2.0 + t * CLOAK_TAU ${q(Kt.billow)}) + 0.016 * sin(5.0 * th + y * 6.0 + t * CLOAK_TAU ${q(Kt.wave)});
  return w * pow(cloakDrapeOf(y), 1.5) * (0.3 + 0.7 * cloakBackOf(u));
}
// A KNEE (k, the body's frame: x right, y up, z forward, m about the feet) pressing the cloth out where a stride carries
// it past - at bearing u, radius r and height y: how far the cloth is pushed out round it
float cloakKneePush(vec3 k, float u, float r, float y) {
  float kr = length(k.xz);
  if (kr < 1e-4) return 0.0;
  return min(0.2, max(0.0, kr + 0.07 - r)) * smoothstep(0.75, 0.97, dot(vec2(sin(u * CLOAK_TAU), cos(u * CLOAK_TAU)), k.xz / kr)) * exp(-cloakSq(y - k.y) / 0.04);   // never more than a hand's tent
}
vec3 cloakPoint(vec2 q, float t) {
  float u = q.x, y = q.y * uFlameH, rip = cloakRipOf(), h = cloakHangOf(y);
  float ut = u + cloakTwistAt(y);   // lagging a turn
  // THE BODY'S POSE: hung from its shoulders where they are (\`uCapeS\`, the body's frame) - scaled between the feet and
  // them, so a crouch or a shorter or taller body carries it, and gathering out as it is pressed down; the collar
  // with the shoulders, and the hood with the head (\`uCapeH\`), turned as the head turns
  float ky = uCapeS.y / ${K(b)};
  float r = cloakRadius(u, y) * mix(uCapeS.w, 1.0, smoothstep(${K(b)}, ${K(_t)}, y)) + ${K(Ot)} * cloakFoldOf(u) * cloakDrapeOf(y) + cloakBillow(u, y, t) + rip * (0.15 + 0.35 * cloakBackOf(u)) + max(0.0, 1.0 - ky) * h * 0.3;   // as broad as the body's shoulders; bursting out as it tears; gathering as it is pressed down
  vec2 d = cloakBearing(ut) * r - cloakFwd() * cloakAxisBack(y);
  float py;
  if (y < ${K(b)}) {
    d += cloakWorldXZ(uCapeS.xz) * (1.0 - 0.5 * h);
    py = y * ky;
  } else {
    float wh = smoothstep(${K(b)}, ${K(y)}, y), a = uCapeH.w * wh;
    d = vec2(d.x * cos(a) + d.y * sin(a), -d.x * sin(a) + d.y * cos(a));
    vec3 off = mix(vec3(uCapeS.x, uCapeS.y - ${K(b)}, uCapeS.z), vec3(uCapeH.x, uCapeH.y - ${K(y)}, uCapeH.z), wh);
    d += cloakWorldXZ(off.xz);
    py = y + off.y;
  }
  // THE SWING (\`uSwing\`, auraMotionStep): trailing its wearer's motion, the more the lower, rising as a pendulum does;
  // lifting and filling as they fall
  float hang = ${K(b)} * max(ky, 0.0) * h;   // never negative (AUDIT 2: a pose at the feet)
  vec2 trail = uSwing.xy * pow(h, 1.6) * min(ky, 1.0);   // a crouched hang swings shorter
  float tl = length(trail);
  if (tl > 0.7 * hang) trail *= 0.7 * hang / tl;   // never so far the pendulum folds the hem over itself (AUDIT)
  d += cloakWorldXZ(trail) + cloakBearing(ut) * uSwing.z * h * 0.6;
  py += hang - sqrt(max(hang * hang - dot(trail, trail), 0.0)) + max(uSwing.z, 0.0) * h * h;   // a rise never drops it below the feet
  // never through the legs: below the shoulders the cloth keeps a hand off the body's axis (AUDIT - a strafe's trail)
  float keep = y < ${K(b)} ? mix(0.15, 0.22, h) : 0.0, along = dot(d, cloakBearing(ut));   // out along its own bearing, so neighbours never part across the axis (AUDIT 2)
  if (along < keep) d += cloakBearing(ut) * (keep - along);
  // the knees, where a stride carries one past the cloth
  d += cloakBearing(ut) * (cloakKneePush(uKneeL, ut, r, py) + cloakKneePush(uKneeR, ut, r, py));
  return uAt + vec3(d.x, py + rip * 0.2 * q.y, d.y);
}
// emblem k's life (s): CLOAK_EMBLEM_LIFE[k mod 3]
float cloakEmblemLife(float k) { float m = mod(k, 3.0); return m < 0.5 ? ${G(zt[0])} : m < 1.5 ? ${G(zt[1])} : ${G(zt[2])}; }
// which of emblem k's flights the clock t is in - wrapping with the clock (the lives divide its period)
float cloakEmblemOf(float k, float t) { float life = cloakEmblemLife(k); return mod(floor(t / life + fract(k * 0.618034)), ${G(120)} / life); }
// emblem k at the clock t: where it is about the feet (xyz, m) and its age (w, 0 rising off the back .. 1 gone); each
// flight rises off the back somewhere else between the shoulder blades and the shoulders, drifting out behind
vec4 cloakEmblemFlight(float k, float t) {
  float life = cloakEmblemLife(k);
  float age = fract(t / life + fract(k * 0.618034));
  float n = cloakEmblemOf(k, t);
  float u = 0.5 + (cloakHash(vec2(k * 17.0 + n, 4.1)) - 0.5) * 0.45;
  float y0 = 1.05 + cloakHash(vec2(k * 5.0 + n, 8.3)) * 0.35;
  vec2 d = cloakBearing(u) * (cloakRadius(u, y0) + 0.08 + 0.3 * age) + cloakWorldXZ(uCapeS.xz);   // off the back where the pose has it
  return vec4(d.x, y0 * uCapeS.y / ${K(b)} + (1.0 - (1.0 - age) * (1.0 - age)) * ${K(Bt)}, d.y, age);
}
// shred j, \`since\` seconds after the cloak tore: where it is about the feet (xyz, m) - torn off the cape at its own place
// and flung out, then floating round the beast at its own height and pace, either way round, bobbing - and its turn in
// its own plane (w, radians). Every rate whole over the clock, which \`since\` wraps with past the tear (auraBeastStep)
vec4 cloakShredFlight(float j, float since) {
  float u0 = 0.12 + cloakHash(vec2(j, 2.7)) * 0.76;
  float y0 = 0.35 + cloakHash(vec2(j, 5.3)) * 1.0;
  float burst = 1.0 - pow(1.0 - clamp(since / ${K(Ht)}, 0.0, 1.0), 3.0);
  float pace = (1.0 + floor(cloakHash(vec2(j, 9.1)) * 3.0)) * (mod(j, 2.0) < 0.5 ? 1.0 : -1.0);
  float r = mix(cloakRadius(u0, y0), ${K(Wt.r[0])} + cloakHash(vec2(j, 7.7)) * ${K(Wt.r[1]-Wt.r[0])}, burst);
  float y = mix(y0, ${K(Wt.y[0])} + cloakHash(vec2(j, 1.3)) * ${K(Wt.y[1]-Wt.y[0])}, burst) + 0.07 * burst * sin(since * CLOAK_TAU ${q(Gt.bob)} + j * 1.7);
  vec2 d = cloakBearing(u0 + since * pace ${q(Gt.orbit)}) * r;
  return vec4(d.x, y, d.y, since * CLOAK_TAU * (1.0 + floor(cloakHash(vec2(j, 4.4)) * 2.0)) ${q(Gt.spin)} + j);
}
`,La=`
float eternalSpan(float y) {
  return y > ${K(b)} ? mix(${K(Wi.shoulder)}, ${K(Wi.collar)}, smoothstep(${K(b)}, ${K(Ui)}, y))
    : mix(${K(Wi.hem)}, ${K(Wi.shoulder)}, smoothstep(0.0, ${K(b)}, y));
}
float eternalBearing(float u, float y) { return 0.5 + (u - 0.5) * eternalSpan(y); }
float eternalHemY(float ub) { return mix(${K(Gi.edge)}, ${K(Gi.back)}, cloakBackOf(ub)); }
`,Ra=`
vec3 eternalPoint(vec2 q, float t) {
  float y = q.y * uFlameH, ub = eternalBearing(q.x, y), h = cloakHangOf(y);
  vec2 b = cloakBearing(ub + cloakTwistAt(y));
  float wave = ${K(qi)} * h * h * (0.7 * sin(CLOAK_TAU * (ub * 2.0 + y * 1.6) - t * CLOAK_TAU ${q(L.wave)}) + 0.3 * sin(CLOAK_TAU * (ub * 5.0 - y * 3.0) - t * CLOAK_TAU ${q(L.wave*2)}));
  float flare = ${K(Ji)} * pow(h, 1.5) * cloakBackOf(ub);   // standing out behind, as a cape of fire would
  vec2 more = cloakWorldXZ(uSwing.xy) * ${K(.3999999999999999)} * pow(h, 1.6);   // and trailing further than the cloak's cloth
  more -= cloakFwd() * uWingBack;   // ETERNAL-FIT: WINGS-FIT's law - on a sprite's flat card hung as far back as its wings root
  return cloakPoint(vec2(ub, q.y), t) + vec3(b.x, 0.0, b.y) * (wave + flare) + vec3(more.x, 0.0, more.y);
}
float eternalLife(float k) {
  float m = mod(k, 3.0);
  return k < ${G(16)} ? (m < 0.5 ? ${K(Xi[0])} : m < 1.5 ? ${K(Xi[1])} : ${K(Xi[2])})
    : (m < 0.5 ? ${K(Zi[0])} : m < 1.5 ? ${K(Zi[1])} : ${K(Zi[2])});
}
// card k at the clock t: its middle in the scene (xyz) and its age (w, 0 born .. 1 gone); each flight starts somewhere
// else on the cape - a wisp on its hem, an ember anywhere on its cloth
vec4 eternalFlight(float k, float t) {
  float life = eternalLife(k), off = fract(k * 0.618034);
  float age = fract(t / life + off), n = mod(floor(t / life + off), ${G(120)} / life);
  float u = 0.18 + 0.64 * cloakHash(vec2(k * 13.0 + n, 2.3));
  bool wisp = k < ${G(16)};
  float ub = eternalBearing(u, 0.3);
  float y0 = wisp ? eternalHemY(ub) + 0.02 + 0.14 * cloakHash(vec2(k * 3.0 + n, 1.7)) : 0.25 + 0.95 * cloakHash(vec2(k * 7.0 + n, 5.9));
  vec3 p = eternalPoint(vec2(u, y0 / uFlameH), t) + vec3(cloakBearing(ub).x, 0.0, cloakBearing(ub).y) * 0.03;   // on the cloth's outside
  float rise = wisp ? ${K($i.wisp)} : ${K($i.ember)};
  vec2 trail = -cloakFwd() * ${K(ea)} * age + cloakWorldXZ(uSwing.xy) * age * (wisp ? 2.5 : 1.5);   // swept back as its wearer moves
  vec2 side = cloakBearing(ub) * 0.025 * sin(CLOAK_TAU * (age * 2.0 + off));
  return vec4(p + vec3(trail.x + side.x, (1.0 - (1.0 - age) * (1.0 - age)) * rise, trail.y + side.y), age);
}
`,za=`
const vec3 ET_DEEP = ${W(z.deep)};
const vec3 ET_ROOT = ${W(z.root)};
const vec3 ET_BLUE = ${W(z.blue)};
const vec3 ET_VIOLET = ${W(z.violet)};
const vec3 ET_HEART = ${W(z.heart)};
const vec3 ET_CORE = ${W(z.core)};
float eternalBreath() { return 0.88 + 0.12 * sin(uTime * CLOAK_TAU ${q(L.pulse)}); }
// the fire by its heat (0 cold .. 1 white): the deep into its blue or its violet - \`up\` 0 a flame's root, 1 its tip -
// into the heart, white at the core
vec3 eternalFire(float heat, float up) {
  vec3 body = mix(ET_BLUE, ET_VIOLET, clamp(up, 0.0, 1.0));
  vec3 c = mix(ET_DEEP, body, smoothstep(0.08, 0.45, heat));
  c = mix(c, mix(ET_ROOT, ET_HEART, clamp(up, 0.0, 1.0)), smoothstep(0.5, 0.82, heat));
  return mix(c, ET_CORE, smoothstep(0.86, 1.0, heat));
}
// THE ORIGIN'S MARK at p (the sigil's radius 1): a ring and a four-pointed spark, the glyph's - its light, 0..1
float eternalSigil(vec2 p) {
  float ring = exp(-cloakSq(length(p) - 1.0) / 0.006);
  float star = sqrt(abs(p.x)) + sqrt(abs(p.y));
  return ring + (1.0 - smoothstep(0.5, 0.62, star)) * 0.9 + exp(-dot(p, p) * 9.0) * 0.6;
}
vec4 eternalWall(vec2 q) {
  float u = q.x, v = q.y, y = v * uFlameH, t = uTime;
  // KINDLED from the collar down, fire along the line it has reached; TURNED BEAST, burned away from the hem up
  float grown = uKindle * 1.25 - 0.1 - (1.0 - v) - (vnoiseP(vec2(u * 12.0, y * 5.0), vec2(12.0, 64.0)) - 0.5) * 0.2;
  float rip = cloakRipOf();
  if (grown < 0.0 || v < rip * 1.15) discard;
  float ub = eternalBearing(u, y), r = max(cloakRadius(ub, y), 0.04);
  float circ = CLOAK_TAU * r * eternalSpan(y), sideM = min(u, 1.0 - u) * circ;
  // THE FIRE rising through the cloth, its cells round the cape's width; the hem's tongues faster
  float n = fbmP(vec2(u * 10.0, y * 3.0 - t * ${K(R.rise)}), vec2(10.0, ${G(R.rise*120)}));
  float tongue = fbmP(vec2(u * 16.0, y * 5.0 - t * ${K(R.hem)}), vec2(16.0, ${G(R.hem*120)}));
  float hemM = y - eternalHemY(ub);
  float edge = hemM + (tongue - 0.55) * 0.3 + (n - 0.5) * 0.08;   // the hem ragged with tongues
  float sideEdge = sideM - (tongue - 0.5) * 0.05;
  if (edge < 0.0 || sideEdge < 0.0) discard;
  float near = 1.0 - clamp(hemM / ${K(Ki)}, 0.0, 1.0);
  float sideBurn = 1.0 - smoothstep(0.0, 0.08, sideEdge);
  // THE TONGUES: tall noise rising up the cloth, thresholded by height - the hem engulfed, only the strongest climbing
  // toward the back, the cloth dark between them
  float tn = fbmP(vec2(u * 18.0, y * 2.4 - t * ${K(R.rise)}), vec2(18.0, ${G(R.rise*120)}));
  float th = 0.64 - 0.52 * pow(near, 0.8);
  float lick = max(smoothstep(th, th + 0.1, tn), sideBurn * 0.7);
  float heat = clamp(lick * (0.3 + 0.5 * smoothstep(th, th + 0.42, tn)) + n * 0.12 + (1.0 - smoothstep(0.0, 0.05, edge)) * 0.06, 0.0, 1.0);
  float fire = lick;
  // VEINS of flame through the mantle's dark, flowing up it
  float vn = fbmP(vec2(u * 14.0 + 3.0, y * 4.0 - t * ${K(R.veins)}), vec2(14.0, ${G(R.veins*120)}));
  float vein = pow(1.0 - abs(vn * 2.0 - 1.0), 10.0);
  // the cloth's facing against the eye (the cloak's way): lit where it faces, a rim where it turns away
  vec2 bn = cloakBearing(ub + cloakTwistAt(y));
  float lean = (cloakRadius(ub, y + 0.01) - cloakRadius(ub, y - 0.01)) * 50.0;
  vec3 e = uCamPos - vWorld;
  float toward = dot(normalize(vec3(bn.x, -lean, bn.y)), dot(e, e) > 1e-8 ? normalize(e) : vec3(bn.x, 0.0, bn.y));
  float lit = abs(toward), rim = pow(max(0.0, 1.0 - lit), 3.0);
  vec2 hx = cloakWorldXZ(uCapeH.xz);
  float seen = smoothstep(${K(Jt)}, ${K(.44999999999999996)}, distance(uCamPos, uAt + vec3(hx.x, uCapeH.y, hx.y)));   // as the cloak's: none from inside the collar
  float breath = eternalBreath();
  vec3 cloth = ET_DEEP * (0.45 + 0.55 * lit) * (uSide == 1 ? 1.0 : 0.7);
  vec3 col = mix(cloth, eternalFire(heat, 1.0 - near), fire) * (uSide == 1 ? 1.0 : 0.75);
  col += ET_VIOLET * vein * (1.0 - fire) * 0.55 * breath + ET_VIOLET * rim * 0.35 * breath;
  float shade = mix(0.84, 0.42, fire) * (0.6 + 0.4 * smoothstep(0.0, 0.05, edge));
  // THE COLLAR's burning band at the cape's top, and the sides' flame
  col += eternalFire(0.75, 0.6) * exp(-cloakSq(y - ${K(1.5150000000000001)}) / 0.0004) * 0.6 * breath;
  // THE ORIGIN'S MARK between the shoulder blades, burning through the outside (seen from behind: x the eye's right)
  if (uSide == 1) {
    vec2 sp = vec2((0.5 - ub) * CLOAK_TAU * r, y - ${K(Yi.y)}) / ${K(Yi.r)};
    if (dot(sp, sp) < 2.0) col += mix(ET_HEART, ET_CORE, 0.4) * eternalSigil(sp) * (0.75 + 0.25 * sin(t * CLOAK_TAU ${q(L.sigil)})) * 0.8;
  }
  // kindling, fire along the line it has reached
  col += eternalFire(0.9, 0.5) * exp(-grown * grown / 0.0006) * (1.0 - smoothstep(0.9, 1.0, uKindle));
  return vec4(col * breath * seen, clamp(shade, 0.0, 0.92) * seen);
}
vec4 eternalGround(vec2 p) {
  float r = length(p);
  if (r > ${K(ta)}) discard;
  // THE GLOW the fire throws on the ground, brightest behind its wearer where the cape hangs, wavering
  float behind = r > 1e-4 ? max(0.0, dot(p / r, -cloakFwd())) : 0.0;
  float a = r > 1e-6 ? atan(p.y, p.x) : 0.0;
  float flick = vnoiseP(vec2(fract(a / CLOAK_TAU) * 12.0, uTime * ${K(R.hem)}), vec2(12.0, ${G(R.hem*120)}));
  float pool = cloakSq(1.0 - smoothstep(0.1, ${K(ta)}, r)) * (0.45 + 0.55 * behind) * (0.75 + 0.5 * flick);
  float vis = 1.0 - smoothstep(uKindle * 1.4 - 0.1, uKindle * 1.4, r);
  float breath = eternalBreath();
  vec3 col = mix(ET_BLUE, ET_VIOLET, behind) * pool * 0.22 * breath;
  // AURA DETAIL: THE ORIGIN'S MARK burning faintly in the stone under the feet - its ring and its spark, turning slowly
  float ta = a + uTime * CLOAK_TAU ${q(L.sigil)} / 4.0;
  vec2 sp = vec2(cos(ta), sin(ta)) * r / ${K(Yi.r*3.2)};
  col += mix(ET_BLUE, ET_HEART, 0.35) * eternalSigil(sp) * 0.16 * (0.75 + 0.25 * sin(uTime * CLOAK_TAU ${q(L.sigil)})) * smoothstep(0.02, 0.06, r);
  // A RING OF ITS FIRE round the pool's middle, tongues of blue-violet light lying on the stone and running round it
  float ra = fract(a / CLOAK_TAU);
  float tn = vnoiseP(vec2(ra * 24.0, r * 6.0 - uTime * ${K(R.hem)}), vec2(24.0, ${G(R.hem*120)}));
  float rd = (r - ${K(ta*.62)}) / (0.03 + 0.05 * tn);
  col += eternalFire(0.45 + 0.35 * tn, 0.4 + 0.4 * behind) * exp(-rd * rd) * (0.35 + 0.65 * tn) * 0.3 * breath;
  return vec4(col * vis, 0.0);
}
// A CARD (uv its card's 0..1, s its age, its kind - 0 a wisp, 1 an ember - and its number): a wisp a tongue of flame,
// hot at its root and violet at its tip, guttering out; an ember a spark
vec4 eternalCard(vec2 uv, vec3 s) {
  float gate = smoothstep(0.8, 1.0, uKindle) * (1.0 - cloakRipOf());
  if (gate <= 0.0) return vec4(0.0);
  vec2 p = uv * 2.0 - 1.0;
  float fade = smoothstep(0.0, 0.12, s.x) * (1.0 - smoothstep(0.55, 1.0, s.x));
  if (s.y > 0.5) {
    float g = exp(-dot(p, p) * 10.0) * fade;
    return vec4(mix(ET_HEART, ET_CORE, 0.6) * g * 1.4 * gate, 0.0);
  }
  float up = uv.y;   // 0 its root .. 1 its tip
  float wobble = (vnoiseP(vec2(uv.x * 3.0 + s.z * 5.0, uv.y * 4.0 - uTime * 3.0), vec2(64.0)) - 0.5) * 0.5;
  float width = pow(1.0 - up, 1.3) * (0.35 + 0.65 * sin(3.14159265 * min(up * 1.8, 1.0)));
  float body = width - abs(p.x + wobble * up);
  if (body <= 0.0) return vec4(0.0);
  float heat = clamp(body * 1.6 * (1.0 - up * 0.7) * (1.0 - s.x * 0.6), 0.0, 1.0);
  vec3 col = eternalFire(heat, up) * smoothstep(0.0, 0.12, body) * fade;
  return vec4(col * 1.2 * gate, smoothstep(0.0, 0.2, body) * 0.12 * fade * gate);
}
`,Ba=`
float wingBeat(float t, float time) {
  float bp = fract(time ${q(S.beat)} - 0.06 * t);
  return smoothstep(0.0, 0.18, bp) * (1.0 - smoothstep(0.18, 0.75, bp));
}
`,Va=`
float wingHash(float n) { return fract(sin(n * 78.233 + 1.7) * 43758.5453); }
// strand k: its side (-1 the wearer's left, +1 their right), its plume's place up its fan (0 the lowest .. 1 the
// highest), which of the plume's strands (0 the broad, 1 .. 4 the fine about it) and whether a covert (1) or a primary
vec4 wingStrandOf(float k) {
  float p = floor((k + 0.5) / ${G(3)}), q = p - ${G(12)} * floor((p + 0.5) / ${G(12)});   // AUDIT 4: whole numbers kept whole (a GPU dividing by a reciprocal comes out a hair short)
  float covert = q < ${G(8)} ? 0.0 : 1.0;
  float place = covert > 0.5 ? (q - ${G(8)}) / ${G(3)} : q / ${G(7)};
  return vec4(p < ${G(12)} ? -1.0 : 1.0, place, k - ${G(3)} * p, covert);
}
// a point given along the torso (x its right, y up its spine, z out of its chest), about the shoulders' middle, in the
// body's frame
vec3 wingBack(vec3 l) { return uCapeS.xyz + cross(uTorsoU, uTorsoF) * l.x + uTorsoU * l.y + uTorsoF * l.z; }
vec3 wingPoint(float k, float t, float time) {
  vec4 s = wingStrandOf(k);
  float ph = wingHash(k) * 6.283185307179586;
  float breathe = sin(time * 6.283185307179586 ${q(S.breathe)});
  float beat = wingBeat(t, time);
  float m = s.z, off = m < 0.5 ? 0.0 : (mod(m, 2.0) > 0.5 ? 1.0 : -1.0) * ceil(m * 0.5) * 0.022;   // the fine strands either side of the broad, bundled with it as a feather
  float th = (s.w > 0.5 ? mix(${K($t.spread[0])}, ${K($t.spread[1])}, s.y) : mix(${K(Zt[0])}, ${K(Zt[1])}, s.y))
    + 0.07 * breathe - ${K(tn.down)} * beat * (0.5 + 0.5 * s.y) + off;
  float reach = (s.w > 0.5 ? mix(${K($t.reach[0])}, ${K($t.reach[1])}, s.y) : mix(${K(Qt[0])}, ${K(Qt[1])}, smoothstep(0.0, 0.8, s.y)))
    * (m > 0.5 ? 0.82 + 0.16 * wingHash(k + 3.1) : 1.0);
  vec3 root = vec3(s.x * ${K(Yt.apart)} * uCapeS.w, -${K(Yt.below)}, -${K(Yt.back)} - uWingBack);   // WINGS-FIT: a sprite's further back (uWingBack)
  float back = s.w > 0.5 ? -0.3 : -0.2;
  vec3 ctrl = root + vec3(s.x * 0.18, 0.3 + 0.25 * max(sin(th), 0.0), back) * reach;   // rising first, then out
  vec3 tip = root + vec3(s.x * cos(th), sin(th), back - 0.02 + ${K(tn.forward)} * beat) * reach;
  float u = 1.0 - t;
  vec3 l = u * u * root + 2.0 * u * t * ctrl + t * t * tip;
  l.y -= 0.16 * reach * t * t * t * (0.4 + 0.6 * s.y);   // the tips drooping as a long feather's do
  // THE FLOW: waves running out along it - up and down, back and forth, and a little in and out
  float amp = (s.w > 0.5 ? 0.04 : 0.08 + 0.01 * m) * pow(t, 1.4);
  l.y += amp * sin(6.283185307179586 * 1.3 * t - time * 6.283185307179586 ${q(S.wave)} + ph);
  l.z += amp * 0.8 * cos(6.283185307179586 * 1.0 * t - time * 6.283185307179586 ${q(S.flutter)} + ph * 1.3);
  l.x += s.x * amp * 0.4 * sin(6.283185307179586 * 0.8 * t - time * 6.283185307179586 ${q(S.wave)} + ph * 0.7);
  vec3 b = wingBack(l);
  // THE SWING (auraMotionStep): trailing the wearer's motion the further out, lifting in a fall
  float tt = pow(t, 1.5);
  b.x += uSwing.x * 1.3 * tt;
  b.z += uSwing.y * 1.3 * tt;
  b.y += uSwing.z * 1.2 * t;
  return b;
}
vec3 wingWorld(vec3 b) { vec2 d = cloakWorldXZ(b.xz); return uAt + vec3(d.x, b.y, d.y); }
vec3 wingWorldDir(vec3 b) { vec2 d = cloakWorldXZ(b.xz); return vec3(d.x, b.y, d.y); }
// a spark's flight: spark k at the clock - which strand it rides (a new one each flight), how far out along it (past
// its tip at the last), its way along it (dir, the body's frame) and its age (w, 0 .. 1); each life divides the clock
vec4 wingMoteFlight(float k, float time, out vec3 dir) {
  float m = mod(k, 3.0), life = m < 0.5 ? ${G(an[0])} : m < 1.5 ? ${G(an[1])} : ${G(an[2])};
  float age = fract(time / life + fract(k * 0.618034));
  float which = mod(floor(time / life + fract(k * 0.618034)), ${G(120)} / life);
  float strand = floor(wingHash(k * 7.0 + which * 1.31) * ${G(72)});
  float t = mix(0.25, 1.1, age), ta = min(t, 0.97);
  vec3 b = wingPoint(strand, ta, time);
  dir = wingPoint(strand, ta + 0.03, time) - b;
  b += dir * max(t - 0.97, 0.0) / 0.03 + vec3(0.0, 0.08 * age, 0.0);
  return vec4(b, age);
}
`,Ha=`
// STOREFRONT: the Aetherium Wings (kind 19) wear the same light in aetherium's blue - one palette a program, uAura a constant
vec3 wingCore() { return uAura == 19 ? ${W(ln.core)} : ${W(cn.core)}; }
vec3 wingGold() { return uAura == 19 ? ${W(ln.gold)} : ${W(cn.gold)}; }
vec3 wingAmber() { return uAura == 19 ? ${W(ln.amber)} : ${W(cn.amber)}; }
float wingBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(S.breathe)}); }
// nothing laid over an eye standing among them (the wearer's own first person)
float wingNear() { return smoothstep(0.25, 0.9, distance(uCamPos, vWorld)); }
vec3 wingStrand(vec2 p, vec3 s) {
  float a = p.x * 2.0 - 1.0, t = p.y, k = s.x, fine = s.y;
  float n = fine > 0.5 ? vnoiseP(vec2(t * ${G(C.cells)} - uTime * ${K(C.rate)}, k * 3.7), vec2(${G(C.rate*120)}, 512.0))
    : fbmP(vec2(t * ${G(C.cells)} - uTime * ${K(C.rate)}, k * 3.7), vec2(${G(C.rate*120)}, 512.0));
  float n2 = vnoiseP(vec2(t * ${G(C.cells*2.5)} - uTime * ${K(C.fray)}, k * 5.3 + a * 1.5), vec2(${G(C.fray*120)}, 1024.0));
  float edge = 1.0 - smoothstep(0.45 - 0.3 * n2, 1.0, abs(a));   // the edge fraying into wisps
  float core = exp(-a * a * (fine > 0.5 ? 22.0 : 30.0));
  float glow = exp(-a * a * (fine > 0.5 ? 4.0 : 6.0));
  float sheath = exp(-a * a * 1.8) * (1.0 - fine);   // the broad strand's soft glow about it
  float along = smoothstep(0.04, 0.22, t) * (1.0 - smoothstep(0.6 + 0.25 * n, 1.0, t));   // out of the back, and the tip frayed away
  float grown = 1.0 - smoothstep(uKindle * 1.15 - 0.15, uKindle * 1.15, t);   // unfurling from the root as it kindles
  float pulse = 0.55 + 0.45 * sin(TAU * 3.0 * t - uTime * TAU ${q(S.flow)} + k * 1.7);   // light running out along it
  float lit = (0.5 + 0.8 * n) * (0.7 + 0.3 * pulse) * along * edge * grown * wingBreath() * wingNear() * (1.0 + 0.25 * wingBeat(t, uTime));
  // WINGS-FIT: about half the light it had (0.22, 0.55, 0.6 + 0.6, 0.5; the beat's flare 0.4) - a pale gold thread with a
  // soft glow about it, not a white blaze
  vec3 col = wingGold() * sheath * 0.1 + mix(wingAmber(), wingGold(), smoothstep(0.1, 0.7, glow)) * glow * 0.32 + wingCore() * core * (0.42 + 0.28 * pulse) * smoothstep(0.0, 0.3, t);
  col += wingAmber() * smoothstep(0.7, 0.95, t) * n2 * glow * 0.25;   // the tips burning as they fray
  return col * lit * (fine > 0.5 ? 0.7 : 1.0) * (s.z > 0.5 ? 0.45 : 1.0);   // the coverts beneath the primaries, softer
}
vec3 wingsGround(vec2 p) {
  float r = length(p);
  if (r > ${K(1)}) discard;
  return wingGold() * exp(-r * r / 0.45) * 0.07 * wingBreath() * uKindle * (1.0 - smoothstep(${K(.7)}, ${K(1)}, r));
}
vec3 wingMote(vec2 p, vec3 s) {
  vec2 q = p * 2.0 - 1.0;   // x across the streak, y along it - its head at +1
  float d = length(q);
  if (d > 1.0) discard;
  float life = smoothstep(0.0, 0.15, s.x) * (1.0 - smoothstep(0.6, 1.0, s.x));
  float streak = exp(-q.x * q.x * 20.0) * exp(-q.y * q.y * 1.6) * smoothstep(-1.0, 0.5, q.y);   // brightest at its head, a tail behind
  return (wingCore() * streak * 0.65 + wingGold() * exp(-d * d * 3.5) * 0.15) * life * smoothstep(0.75, 1.0, uKindle) * wingNear();   // none till the wings have unfurled
}
// THE BACKLIGHT: a radiance behind the upper back - a soft gold glow, white at its heart, rays turning slowly in it
vec3 wingHalo(vec2 p, float away) {
  vec2 q = p * 2.0 - 1.0;
  float r = length(q);
  if (r > 1.0) discard;
  float a = r > 1e-4 ? atan(q.y, q.x) : 0.0;
  float rays = pow(max(0.5 + 0.5 * cos(14.0 * a + uTime * TAU ${q(S.rays)}), 0.0), 6.0) * 0.6 + pow(max(0.5 + 0.5 * cos(9.0 * a - uTime * TAU ${q(2*S.rays)} + 1.3), 0.0), 10.0) * 0.4;   // AUDIT 4: never a pow of a negative (a cos a hair under -1)
  float glow = exp(-r * r * 7.0) * 0.16 + exp(-r * r * 2.2) * 0.05;   // WINGS-FIT: faint (0.55, 0.16; its heart 0.25, its rays 0.32)
  vec3 col = wingCore() * exp(-r * r * 16.0) * 0.07 + wingGold() * (glow + rays * exp(-r * 2.6) * 0.1);
  return col * (1.0 - smoothstep(0.55, 1.0, r)) * wingBreath() * (1.0 + 0.25 * wingBeat(0.0, uTime)) * smoothstep(0.5, 1.0, uKindle) * wingNear() * away;
}
`,Ua=J(j.path),Y=(e,t=0)=>`vec2(${K(e[t])}, ${K(e[t+1])})`,Wa=`
const vec3 WF_MOSS = ${W(br.moss)};
const vec3 WF_FIRE = ${W(br.fire)};
const vec3 WF_GLOW = ${W(br.glow)};
const vec3 WF_VIOLET = ${W(br.violet)};
const vec3 WF_TALLOW = ${W(br.tallow)};
vec3 witchRamp(float v) { vec3 c = mix(WF_MOSS * 0.4, WF_FIRE, smoothstep(0.15, 0.6, v)); return mix(c, WF_GLOW, smoothstep(0.7, 1.0, v)); }
float witchBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(A.breath)}); }
vec3 witchGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float breath = witchBreath();
  // THE POOL: the moss's dark green under the feet
  vec3 col = WF_MOSS * exp(-r * r / 0.4) * 0.35 * breath;
  if (r > 0.05) {
    float a = atan(p.y, p.x);
    float u = fract(a / TAU + uTime ${q(A.turn)});
    // THE FIRE: a band of green flame on the ring, its noise flowing round and out
    float flow = fbmP(vec2(u * ${U.ground.toFixed(1)} + floor(uSeed * 7.0), r * 3.0 - uTime * ${yr.ground.toFixed(3)}), vec2(${U.ground.toFixed(1)}, ${(yr.ground*120).toFixed(1)}));
    float band = 1.0 - smoothstep(0.0, 0.22, abs(r - uRingR - (flow - 0.5) * 0.14));
    float heat = band * (0.35 + 0.65 * flow);
    col += witchRamp(clamp(heat, 0.0, 1.0)) * heat * 0.9 * breath;
    // THE CANDLES: tallow flames standing in the ring, each guttering on its own beat (witchCandleAt)
    float k = mod(floor(fract(a / TAU) * ${7 .toFixed(1)} + 0.5), ${7 .toFixed(1)});   // AUDIT WITCH1 E5: the first candle one candle, never two halves out of step (witchCandleAt's wrap)
    float ak = k / ${7 .toFixed(1)} * TAU;
    vec2 d = p - vec2(cos(ak), sin(ak)) * uRingR;
    float flick = 0.75 + 0.25 * sin(uTime * TAU ${q(A.flicker)} * (1.0 + mod(k, 3.0)) + k * 2.3);
    col += WF_TALLOW * exp(-dot(d, d) / 0.0016) * 1.1 * flick;
    // AURA DETAIL - THE COVEN'S CIRCLE: a seven-pointed star drawn candle to candle (each to the third on), a fine
    // ring of violet within the fire, both burning faint, and the candles' tallow pooled about their feet
    float px = max(max(max(length(dFdx(vWorld)), length(dFdy(vWorld))), 0.002), auraPx);   // a texel under the pixel law
    float star = 1e3;
    for (int j = 0; j < 7; j++) {
      float a0 = float(j) / ${7 .toFixed(1)} * TAU, a1 = float(j + 3) / ${7 .toFixed(1)} * TAU;
      vec2 e0 = vec2(cos(a0), sin(a0)) * uRingR, e1 = vec2(cos(a1), sin(a1)) * uRingR, ed = e1 - e0;
      float h = clamp(dot(p - e0, ed) / dot(ed, ed), 0.0, 1.0);
      star = min(star, length(p - e0 - ed * h));
    }
    float lines = clamp((0.006 - star) / px + 0.5, 0.0, 1.0) + exp(-star * star / 0.0006) * 0.35;
    float inner = (r - uRingR * 0.66) / 0.008;
    col += (WF_VIOLET * 0.7 + WF_FIRE * 0.3) * lines * 0.4 * breath + WF_VIOLET * exp(-inner * inner) * 0.3 * breath;
    col += WF_TALLOW * 0.25 * exp(-dot(d, d) / 0.0045) * (1.0 - exp(-dot(d, d) / 0.0012));
    // THE MOSS creeping in the pool, its veins faint green
    float mn = vnoiseP(vec2(fract(a / TAU) * 28.0, r * 9.0), vec2(28.0, 64.0));
    col += WF_MOSS * pow(1.0 - abs(mn * 2.0 - 1.0), 12.0) * (1.0 - smoothstep(uRingR * 0.6, uRingR, r)) * 0.5 * breath;
  }
  return col * uKindle * (1.0 - smoothstep(uGroundR - 0.25, uGroundR, r));
}
vec3 witchWall(vec2 q) {
  float u = fract(q.x + uTime ${q(A.turn)}), v = q.y;
  // THE TONGUES: green flame, low - gone by the knee
  float n = fbmP(vec2(u * ${U.flames.toFixed(1)} + floor(uSeed * 5.0), v * 1.6 - uTime * ${yr.rise.toFixed(3)}), vec2(${U.flames.toFixed(1)}, ${(yr.rise*120).toFixed(1)}));
  float th = 0.3 + v * 2.2;
  float body = smoothstep(th - 0.06, th + 0.1, n), core = smoothstep(th + 0.06, th + 0.22, n);
  vec3 col = (witchRamp(0.35 + 0.5 * core) * body * 0.7 + WF_GLOW * core * 0.25) * pow(max(0.0, 1.0 - v * 2.5), 1.2);
  // THE MOTES: violet, rising off the ring past the chest, each at its own place and pace, swaying as they climb
  float circ = TAU * uRingR, motes = 0.0;
  for (int m = 0; m < 18; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 73.31 + 1.3) * 43758.5453), h2 = fract(sin(fm * 29.17 + 4.1) * 24634.6345);
    float mv = fract(uTime ${q(A.mote)} * (1.0 + mod(fm, 3.0)) + h2);
    vec2 dm = vec2((fract(q.x - h1 + 0.5) - 0.5) * circ + 0.05 * sin(TAU * (mv * 2.0 + h1)), (v - mv) * uFlameH);
    motes += exp(-dot(dm, dm) / 0.00035) * (1.0 - mv) * smoothstep(0.0, 0.06, mv);
  }
  col += (WF_VIOLET * 0.8 + WF_GLOW * 0.15) * motes;
  // AURA DETAIL - THE CANDLES' FLAMES standing over their wicks: a tallow teardrop, a blue root, each guttering on its
  // own beat (the ground's own candles, witchCandleAt)
  float kc = mod(floor(q.x * ${7 .toFixed(1)} + 0.5), ${7 .toFixed(1)});
  float cu = (fract(q.x - kc / ${7 .toFixed(1)} + 0.5) - 0.5) * circ, cy = v * uFlameH;
  float gutter = 0.75 + 0.25 * sin(uTime * TAU ${q(A.flicker)} * (1.0 + mod(kc, 3.0)) + kc * 2.3);
  float fh = 0.07 * gutter, fw = 0.012 * (1.0 - smoothstep(0.0, fh, cy - 0.01)) * smoothstep(0.0, 0.02, cy);
  float drop = clamp((fw - abs(cu + 0.004 * sin(uTime * TAU ${q(A.flicker)} * 3.0 + kc))) / 0.003, 0.0, 1.0);
  col += mix(WF_TALLOW, vec3(1.0), 0.3) * drop * 0.9 + WF_VIOLET * drop * (1.0 - smoothstep(0.0, 0.02, cy - 0.005)) * 0.6;
  // kindled UP: the fire rising from the feet
  return col * clamp(uKindle * 1.25 - v, 0.0, 0.15) / 0.15;
}
`,Ga=J(_.nirnrootsage),Ka=J(o.nirnrootsage[0].path),qa=J(o.nirnrootsage[1].path),Ja=(e,t,n)=>`${Na(t,n)}
float ${e}(vec2 g) {
  float d = 1e9, n = 0.0;
  for (int i = 0; i < ${n.length}; i++) { d = min(d, cloakSeg2(g, ${t}[i])); n += cloakCross(g, ${t}[i]); }
  return (mod(n, 2.0) > 0.5 ? -1.0 : 1.0) * sqrt(d);
}`,Ya=`
const vec3 SG_LEAF = ${W(hi.leaf)};
const vec3 SG_GLOW = ${W(hi.glow)};
const vec3 SG_HAZE = ${W(hi.haze)};
const vec3 SG_DEEP = ${W(hi.deep)};
const vec3 SG_SMOKE = ${W(hi.smoke)};
const vec3 SG_TEAL = ${W(gi.heart)};
const vec3 SG_MINT = ${W(gi.tip)};
const int SAGE_SCRIPT[10] = int[10](${Zr.join(`, `)});
${Ja(`sageRootD`,`SAGE_EDGES`,Ga)}
${Ja(`sageVeinD`,`SAGE_VEIN_EDGES`,Ka)}
${Ja(`sageStemD`,`SAGE_STEM_EDGES`,qa)}
float sageBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(N.breath)}); }
// a rune's stroke lit - the ward's inked, in the nirnroot's greens: a pale heart, the glow's body, a leaf-green halo
vec3 sageInked(float d, float w) {
  float heart = 1.0 - smoothstep(w * 0.35, w * 0.7, d);
  float body = 1.0 - smoothstep(w * 0.5, w * 1.15, d);
  float glow = exp(-d * d / (w * w * 9.0));
  return SG_HAZE * heart * 0.85 + SG_GLOW * body * 0.9 + SG_LEAF * glow * 0.6;
}
vec4 sageGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float breath = sageBreath();
  // THE SHADE the smoke lays at the feet, covering - the deep green, rolling across the ground, thickest at the feet and
  // thinning out past the runes (the lattice in metres, never the angle's, which would pinch to spokes at the middle)
  float roll = fbmP(vec2(p.x * 3.0 + uTime * ${K(mi.ground)}, p.y * 3.0), vec2(${G(mi.ground*120)}, 64.0));
  float shade = exp(-r * r / 0.35) * (0.35 + 0.65 * roll) * 0.5 * uKindle;
  vec4 c = vec4(SG_DEEP * 0.6 * shade, shade);
  // THE GLOW the runes throw on the ground about them, added
  float dr = r - uRingR;
  vec3 light = SG_GLOW * exp(-dr * dr / 0.012) * 0.16 * breath;
  // never the angle at the middle, where atan(0, 0) is no number - nothing below reaches it
  if (r > 0.05) {
    float a = atan(p.y, p.x), px = turnPixel();
    // THE BAND: a fine line of the glow out from the runes and one in from them
    float lines = max(turnBand(r, uRingR + ${K(.094)}, uRingR + ${K(.10600000000000001)}, px), turnBand(r, uRingR - ${K(.10600000000000001)}, uRingR - ${K(.094)}, px));
    light += SG_GLOW * lines * 0.55 * breath;
    // THE RUNES: small, the ward's script in the Sage's words, round the feet and turning slowly; the light passing round
    // them lights each in turn
    float cu = (a - uTime * TAU ${q(N.runes)}) / TAU * ${G(10)};
    float k = mod(floor(cu), ${G(10)});
    vec2 q = vec2((fract(cu) - 0.5) * TAU / ${G(10)} * r, r - uRingR);
    float d = runeD(q / ${K(Yr)}, SAGE_SCRIPT[int(k)]) * ${K(Yr)};
    float lit = 0.45 + 0.55 * pow(0.5 + 0.5 * cos(uTime * TAU ${q(N.pulse)} - k / ${G(10)} * TAU), 3.0);
    light += sageInked(d, 0.009) * lit * breath;
    // drawn round from behind the wearer as it kindles, as the ward is
    light *= wardDrawn(fract(a / TAU + 0.5));
  }
  c.rgb += light;
  return c * (1.0 - smoothstep(uGroundR - 0.2, uGroundR, r));
}
vec4 sageWall(vec2 q) {
  float u = q.x, v = q.y;
  // faint where the eye looks through the strip (across the boots), thickest where it looks along it - the radiance's shell
  float an = u * TAU;
  vec2 e = uCamPos.xz - vWorld.xz;
  float facing = dot(e, e) > 1e-8 ? abs(dot(vec2(cos(an), sin(an)), normalize(e))) : 1.0;
  float rim = 0.3 + 0.7 * pow(1.0 - facing, 2.0);
  // THE LOW SMOKE rolling round the feet and up off the runes, covering - the runes' green on its foot, the smoke's grey
  // above, gone by the knee
  float n = fbmP(vec2(u * 24.0, v * 2.0 - uTime * ${K(mi.rise)}), vec2(24.0, ${G(mi.rise*120)}));
  float smoke = smoothstep(0.3, 0.8, n + 0.35 * (1.0 - v)) * pow(1.0 - v, 1.6) * 0.38 * rim;
  vec3 col = mix(SG_GLOW * 0.45, SG_SMOKE * 0.8, smoothstep(0.0, 0.5, v));
  vec4 c = vec4(col * smoke, smoke);
  // THE RUNES' LIGHT rising off the ring, added: a veil gone by the shin
  c.rgb += SG_GLOW * exp(-v * 7.0) * 0.16 * sageBreath();
  // kindled UP, from the feet
  return c * clamp((uKindle * 1.25 - v) / 0.15, 0.0, 1.0);
}
// A CARD (s: a puff's seed's half, its age and its cover - or 1 for a nirnroot)
vec4 sageCard(vec2 uv, vec3 s) {
  if (s.x < 0.75) {
    // A PUFF: a round billow of smoke, lumpy at its edge, lit from above - the haze on its crown, the smoke's grey under it;
    // young, the runes' green on its belly; thinning away as it climbs
    float seed = s.x * 2.0, age = s.y;
    float d = length(uv - 0.5) * 2.0;
    if (d >= 1.0) return vec4(0.0);
    float n = fbmP(uv * 3.0 + vec2(seed * 17.0, seed * 29.0 - age * 1.5), vec2(64.0));
    float body = (1.0 - smoothstep(0.3, 1.0, d + (n - 0.5) * 0.7)) * (1.0 - smoothstep(0.7, 1.0, d));   // and gone at its card's round, never cut there
    float thin = smoothstep(0.0, 0.12, age) * pow(1.0 - age, 1.3);
    float a = clamp(body * (0.5 + 0.7 * n), 0.0, 1.0) * thin * ${K(fi)} * s.z;
    vec3 col = mix(SG_SMOKE * 0.85, SG_HAZE, smoothstep(0.15, 0.85, uv.y + (n - 0.5) * 0.35));
    col = mix(col, SG_GLOW * 0.75, (1.0 - age) * (1.0 - age) * (1.0 - uv.y) * 0.5);
    return vec4(col * a, a);
  }
  // A NIRNROOT: the badge's own leaf (GLYPH_PATH.nirnrootsage, in its box with room about it, SAGE_ROOT_PAD) - teal at the
  // fan's heart out to mint at its tips (NIRN-LEAF), its veins the haze, its stem's core the deep green; its glow about
  // it, added
  vec2 g = (vec2(uv.x, 1.0 - uv.y) - 0.5) * ${K(16*ei)} + 8.0;
  float px = turnPixel() * ${K(16*ei/$r)};   // a pixel, in the box's units
  float d = sageRootD(g);
  float body = clamp(0.5 - d / px, 0.0, 1.0);
  float out1 = max(d, 0.0);
  float edge = smoothstep(0.0, 0.08, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
  vec3 halo = SG_GLOW * exp(-out1 * out1 / 2.5) * 0.35 * sageBreath() * edge;
  if (body <= 0.0) return vec4(halo, 0.0);
  vec3 col = mix(SG_TEAL, SG_MINT, smoothstep(0.05, 0.95, length(g - vec2(${K(_i[0])}, ${K(_i[1])})) / ${K(vi)}));
  col = mix(col, SG_HAZE, 0.8 * clamp(0.5 - sageVeinD(g) / px, 0.0, 1.0));
  col = mix(col, SG_DEEP, clamp(0.5 - sageStemD(g) / px, 0.0, 1.0));
  return vec4(col * body + halo * (1.0 - body), body);
}
`,Xa=`
const vec3 HZ_LAVENDER = ${W(I.lavender)};
const vec3 HZ_VIOLET = ${W(I.violet)};
const vec3 HZ_CRIMSON = ${W(I.crimson)};
const vec3 HZ_BLOOD = ${W(I.blood)};
const vec3 HZ_ROSE = ${W(I.rose)};
const vec3 HZ_SMOKE = ${W(I.smoke)};
const vec3 HZ_MAGENTA = ${W(I.magenta)};
const int HAZE_SCRIPT[10] = int[10](${Ei.join(`, `)});
float hazeBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(zi.breath)}); }
// a rune's stroke lit in the blood: a rose heart, the crimson's body, a dark blood halo
vec3 hazeInked(float d, float w) {
  float heart = 1.0 - smoothstep(w * 0.35, w * 0.7, d);
  float body = 1.0 - smoothstep(w * 0.5, w * 1.15, d);
  float glow = exp(-d * d / (w * w * 9.0));
  return HZ_ROSE * heart * 0.6 + HZ_CRIMSON * body * 1.1 + HZ_CRIMSON * glow * 0.5;
}
vec4 hazeGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float breath = hazeBreath();
  // THE SHADE the haze lays at the feet, covering - the smoke's violet, rolling, thinning out past the runes
  float roll = fbmP(vec2(p.x * 3.0 + uTime * ${K(F.ground)}, p.y * 3.0), vec2(${G(F.ground*120)}, 64.0));
  float shade = exp(-r * r / 0.35) * (0.35 + 0.65 * roll) * 0.55 * uKindle;
  vec4 c = vec4(HZ_SMOKE * 0.7 * shade, shade);
  // THE BLOOD pooling in it and bubbling up: dark crimson where the roll is deep, its bubbles' rims catching the light
  float pool = smoothstep(0.55, 0.8, fbmP(vec2(p.x * 6.0, p.y * 6.0 - uTime ${q(F.rise)}), vec2(64.0, ${G(F.rise*120)}))) * exp(-r * r / 0.2) * uKindle;
  vec3 light = HZ_CRIMSON * pool * 0.35 * breath;
  // THE GLOW the runes throw on the ground about them, added
  float dr = r - uRingR;
  light += HZ_CRIMSON * exp(-dr * dr / 0.012) * 0.18 * breath;
  if (r > 0.05) {
    float a = atan(p.y, p.x), px = turnPixel();
    float lines = max(turnBand(r, uRingR + ${K(.094)}, uRingR + ${K(.10600000000000001)}, px), turnBand(r, uRingR - ${K(.10600000000000001)}, uRingR - ${K(.094)}, px));
    light += HZ_MAGENTA * lines * 0.55 * breath;
    // THE RUNES: the ward's script in Coldharbour's words, round the feet and turning slowly, each lit in turn
    float cu = (a - uTime * TAU ${q(zi.runes)}) / TAU * ${G(10)};
    float k = mod(floor(cu), ${G(10)});
    vec2 q = vec2((fract(cu) - 0.5) * TAU / ${G(10)} * r, r - uRingR);
    float d = runeD(q / ${K(wi)}, HAZE_SCRIPT[int(k)]) * ${K(wi)};
    float lit = 0.45 + 0.55 * pow(0.5 + 0.5 * cos(uTime * TAU ${q(zi.pulse)} - k / ${G(10)} * TAU), 3.0);
    light += hazeInked(d, 0.009) * lit * breath;
    light = light * wardDrawn(fract(a / TAU + 0.5));
  }
  c.rgb += light;
  return c * (1.0 - smoothstep(uGroundR - 0.2, uGroundR, r));
}
vec4 hazeWall(vec2 q) {
  float u = q.x, v = q.y;
  float an = u * TAU;
  vec2 e = uCamPos.xz - vWorld.xz;
  float facing = dot(e, e) > 1e-8 ? abs(dot(vec2(cos(an), sin(an)), normalize(e))) : 1.0;
  float rim = 0.3 + 0.7 * (1.0 - facing) * (1.0 - facing);
  // THE LOW HAZE smouldering round the boots, covering - the blood's glow at its foot, the violet above, gone by the knee
  float n = fbmP(vec2(u * 24.0, v * 2.0 - uTime * ${K(F.rise)}), vec2(24.0, ${G(F.rise*120)}));
  float haze = smoothstep(0.3, 0.8, n + 0.35 * (1.0 - v)) * pow(1.0 - v, 1.5) * 0.42 * rim;
  vec3 col = mix(HZ_CRIMSON * 0.5, HZ_VIOLET * 0.75, smoothstep(0.0, 0.45, v));
  vec4 c = vec4(col * haze, haze);
  c.rgb += HZ_CRIMSON * exp(-v * 7.0) * 0.18 * hazeBreath();
  return c * clamp((1.25 * uKindle - v) / 0.15, 0.0, 1.0);
}
// A CARD (s: a wisp's seed's half, its age and its cover - or 2 and the rune's share for a drop of blood)
vec4 hazeCard(vec2 uv, vec3 s) {
  if (s.x < 1.5) {
    // A WISP: a ragged billow of the dark violet, wispy at its edge, the lavender on its crown; young, the blood's glow
    // smouldering on its belly; thinning away as it climbs
    float seed = s.x * 2.0, age = s.y;
    float d = length(uv - 0.5) * 2.0;
    if (d >= 1.0) return vec4(0.0);
    float n = fbmP(uv * 3.5 + vec2(seed * 17.0, seed * 29.0 - age * 1.5), vec2(64.0));
    float wisp = fbmP(uv * 7.0 + vec2(seed * 5.0 + age, seed * 11.0), vec2(64.0));
    float body = (1.0 - smoothstep(0.2, 1.0, d + (n - 0.5) * 0.9)) * (1.0 - smoothstep(0.7, 1.0, d));
    float thin = smoothstep(0.0, 0.15, age) * pow(1.0 - age, 1.2);
    float a = clamp(body * (0.35 + 0.9 * n * wisp), 0.0, 1.0) * thin * ${K(Mi)} * s.z;
    vec3 col = mix(HZ_VIOLET * 0.9, HZ_LAVENDER * 0.85, smoothstep(0.35, 1.0, uv.y + (n - 0.5) * 0.4));
    col = mix(col, HZ_SMOKE, (1.0 - uv.y) * 0.35);
    col = mix(col, HZ_CRIMSON * 0.75, (1.0 - age) * (1.0 - age) * (1.0 - uv.y) * 0.5);
    // and smouldering: a little of the violet's light added, so the haze shows over the dark it drifts in
    return vec4(col, 1.0) * a + vec4(HZ_VIOLET * a * 0.3, 0.0);
  }
  // A DROP OF BLOOD rising like an ember: a crimson bead, its heart the rose, its glow about it; past HAZE_RUNE_AT of its
  // rise it opens into a rune of the script and fades
  float age = s.y, cover = s.z;
  int k = int(clamp(floor(fract(s.x) * ${G(10)}), 0.0, ${G(9)}));
  vec2 q = (vec2(uv.x, 1.0 - uv.y) - 0.5) * ${K(Li)};
  float open = smoothstep(${K(.5)}, ${K(.7)}, age);
  float fade = 1.0 - smoothstep(0.8, 1.0, age);
  // the bead: round, drawn out below as it rises - a short tail of its own glow (q.y is down: AUDIT lane 3 F4)
  vec2 b = vec2(q.x, q.y > 0.0 ? q.y * 0.45 : q.y);
  float r2 = dot(b, b);
  float bead = 1.0 - smoothstep(0.018, 0.028, sqrt(r2));
  float heart = 1.0 - smoothstep(0.0, 0.012, length(q - vec2(-0.006, -0.007)));
  float glow = exp(-r2 / 0.003);
  vec3 drop = (HZ_CRIMSON * bead + HZ_ROSE * heart * 0.8) + HZ_CRIMSON * glow * 0.6;
  float da = bead * 0.9;
  // the rune it opens into, lit in the blood
  float d = runeD(q / 0.6, HAZE_SCRIPT[k]) * 0.6;
  vec3 rune = hazeInked(d, 0.008) + HZ_MAGENTA * exp(-dot(q, q) / 0.004) * 0.15;
  // AUDIT lane 3 F3: dark at the card's edge, so a rune's glow shows no square
  float edge = 1.0 - smoothstep(0.8, 1.0, max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 2.0);
  vec3 col = mix(drop, rune, open) * fade * cover * edge;
  float a = da * (1.0 - open) * fade * cover * edge;
  return vec4(col, a);
}
`,Za=`
const vec3 WR_AMETHYST = ${W(Br.amethyst)};
const vec3 WR_LILAC = ${W(Br.lilac)};
const vec3 WR_BLUSH = ${W(Br.blush)};
const vec3 WR_FRILL = ${W(Br.frill)};
const vec3 WR_PLUM = ${W(Br.plum)};
${Na(`WARREN_EDGES`,Ua)}
float warrenBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(zr.breath)}); }
// premultiplied: \`top\` laid over \`under\`
vec4 warrenOver(vec4 top, vec4 under) { return top + under * (1.0 - top.a); }
// the turn from b to a the short way round, -PI..PI
float warrenTurn(float a, float b) { return mod(a - b + TAU * 0.5, TAU) - TAU * 0.5; }
// A TWINKLE at q (m from its middle), s its reach: a four-pointed star - a soft core and two thin arms
float warrenStar(vec2 q, float s) {
  vec2 a = abs(q);
  return exp(-dot(q, q) / (0.08 * s * s)) + 0.8 * (exp(-a.x / (0.06 * s)) * exp(-a.y / s) + exp(-a.y / (0.06 * s)) * exp(-a.x / s));
}
// an oval's cover at q from its middle (radii rr), its edge a pixel (px) wide
float warrenOval(vec2 q, vec2 rr, float px) { return clamp(0.5 - (length(q / rr) - 1.0) * min(rr.x, rr.y) / px, 0.0, 1.0); }
vec4 warrenGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float px = turnPixel(), breath = warrenBreath(), ringR = uRingR - ${K(Cr)}, dr = r - ringR;
  // THE LIGHT, added (no cover): amethyst pooled within the ring, and its glow about the ring - the ring of light just
  // inside the rabbits' lane (uRingR)
  vec4 c = vec4(WR_AMETHYST * (exp(-r * r / 0.35) * 0.1 + exp(-dr * dr / 0.006) * 0.2) * breath, 0.0);
  // never the angle at the middle, where atan(0, 0) is no number (the resonance's AUDIT) - nothing below reaches it
  if (r > 0.05) {
    float a = atan(p.y, p.x);
    // THE TWINKLES round the ring, inside the ring of light and outside the lane by turns, each in its own time
    for (int m = 0; m < 12; m++) {
      float fm = float(m);
      vec2 tq = vec2(warrenTurn(a, (fm + 0.5) / ${12 .toFixed(1)} * TAU) * r, r - (mod(fm, 2.0) < 0.5 ? uRingR + 0.14 : ringR - 0.1));
      float tw = pow(0.5 + 0.5 * sin(TAU * (uTime ${q(zr.twinkle)} + fm * 0.37)), 6.0);
      c.rgb += mix(WR_BLUSH, WR_FRILL, 0.5) * warrenStar(tq, 0.05) * tw * 0.45;
    }
    // THE RING: a crisp line of the lilac, covering
    float ring = turnBand(r, ringR - ${K(Sr/2)}, ringR + ${K(Sr/2)}, px);
    c = warrenOver(vec4(WR_LILAC * ring, ring), c);
    // THE TRACKS: each landing's prints, fading - two long hind feet side by side ahead, two small fore feet behind them,
    // one after the other, as a rabbit's are; it hops the angle's way
    float across = r - uRingR, prints = 0.0;
    if (abs(across) < 0.08) {
      for (int i = 0; i < 18; i++) {
        vec2 pr = uWarrenPrint[i];
        float fade = 1.0 - clamp(pr.y / ${K(Rr)}, 0.0, 1.0);
        float along = warrenTurn(a, pr.x) * r;
        if (fade <= 0.0 || abs(along) > 0.12) continue;
        float hind = max(warrenOval(vec2(along - 0.03, across - 0.022), vec2(0.03, 0.011), px), warrenOval(vec2(along - 0.03, across + 0.022), vec2(0.03, 0.011), px));
        float fore = max(warrenOval(vec2(along + 0.03, across), vec2(0.011), px), warrenOval(vec2(along + 0.065, across), vec2(0.011), px));
        prints = max(prints, max(hind, fore) * fade);
      }
    }
    c = warrenOver(vec4(WR_LILAC * 0.8 * prints, 0.8 * prints), c);
  }
  // THE SHADOWS under the rabbits - softer as each leaps, and none of one not yet up
  float shadow = 0.0;
  for (int k = 0; k < 6; k++) {
    vec4 b = uWarren[k];
    vec2 d = p - vec2(cos(b.x), sin(b.x)) * uRingR;
    float along = dot(d, vec2(-sin(b.x), cos(b.x))), side = dot(d, vec2(cos(b.x), sin(b.x)));
    shadow = max(shadow, exp(-(along * along / 0.0036 + side * side / 0.0012)) * clamp(1.0 - max(b.y, 0.0) / 0.35, 0.0, 1.0) * abs(b.w));
  }
  c = warrenOver(vec4(0.0, 0.0, 0.0, 0.35 * shadow), c);
  return c * uKindle * (1.0 - smoothstep(uGroundR - 0.2, uGroundR, r));
}
vec4 warrenWall(vec2 q) {
  float u = q.x, v = q.y;
  // THE VEIL, low and amethyst, gone by the shin
  vec3 col = WR_AMETHYST * exp(-v * 7.0) * 0.12 * warrenBreath();
  // THE SPARKLES: lilac, blush and white by turns, rising off the ring to the waist, each at its own place and pace,
  // swaying and twinkling as they climb
  float circ = TAU * uRingR;
  for (int m = 0; m < 18; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 47.13 + 0.9) * 43758.5453), h2 = fract(sin(fm * 13.97 + 2.3) * 24634.6345);
    float mv = fract(uTime ${q(zr.sparkle)} * (1.0 + mod(fm, 3.0)) + h2);
    vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ + 0.03 * sin(TAU * (mv * 2.0 + h1)), (v - mv) * uFlameH);
    vec3 hue = mod(fm, 3.0) < 0.5 ? WR_LILAC : mod(fm, 3.0) < 1.5 ? WR_BLUSH : WR_FRILL;
    col += hue * warrenStar(dm, 0.04 * (0.6 + 0.4 * sin(TAU * (mv * 3.0 + h1)))) * smoothstep(0.0, 0.08, mv) * (1.0 - mv) * 0.8;
  }
  // added - no cover; kindled UP, from the feet
  return vec4(col * clamp((uKindle * 1.25 - v) / 0.15, 0.0, 1.0), 0.0);
}
// THE RABBIT'S OUTLINE (WARREN_BUNNY.path, cut into edges) at g in its box: the distance, negative inside (even-odd)
float warrenD(vec2 g) {
  float d = 1e9, n = 0.0;
  for (int i = 0; i < ${Ua.length}; i++) { d = min(d, cloakSeg2(g, WARREN_EDGES[i])); n += cloakCross(g, WARREN_EDGES[i]); }
  return (mod(n, 2.0) > 0.5 ? -1.0 : 1.0) * sqrt(d);
}
float warrenDisc(vec2 g, vec3 c, float px) { return clamp(0.5 - (length(g - c.xy) - c.z) / px, 0.0, 1.0); }
float warrenCapsule(vec2 g, vec2 a, vec2 b, float r, float px) { return clamp(0.5 - (segD(g, a, b) - r) / px, 0.0, 1.0); }
// A RABBIT (uv its card's 0..1, s.x its facing: +1 its box's way, -1 turned, 0 not yet up): the lilac coat lit from above
// and an amethyst line round it, its ear's inside, the maid's headdress - its plum band, its white lace - its eye and its
// glint, its nose, and its cotton tail
vec4 warrenBunny(vec2 uv, vec3 s) {
  if (abs(s.x) < 0.5) discard;
  vec2 g = vec2(s.x > 0.0 ? uv.x : 1.0 - uv.x, 1.0 - uv.y) * 16.0;
  float px = turnPixel() * ${K(16/Tr)};   // a pixel, in the box's units
  float d = warrenD(g);
  float body = clamp(0.5 - d / px, 0.0, 1.0);
  float tail = warrenDisc(g, ${W(j.tail)}, px);
  float lace = warrenCapsule(g, ${Y(j.lace)}, ${Y(j.lace,2)}, ${K(j.lace[4])}, px);
  ${j.frills.map(e=>`lace = max(lace, warrenDisc(g, ${W(e)}, px));`).join(` `)}   // its scallops
  float cover = max(max(body, tail), lace);
  if (cover <= 0.0) return vec4(0.0);
  vec3 col = WR_LILAC * mix(0.8, 1.06, 1.0 - smoothstep(3.0, 14.0, g.y));   // lit from above - never a reversed smoothstep, which GLSL leaves undefined (SD20c V14)
  col = mix(col, WR_AMETHYST * 0.85, clamp(0.5 + (d + 0.75) / px, 0.0, 1.0) * (1.0 - smoothstep(0.75, 1.75, px)));   // the line, gone once a pixel is wider than it
  col = mix(col, WR_BLUSH, warrenCapsule(g, ${Y(j.ear)}, ${Y(j.ear,2)}, ${K(j.ear[4])}, px));
  col = mix(col, WR_PLUM, warrenCapsule(g, ${Y(j.band)}, ${Y(j.band,2)}, ${K(j.band[4])}, px));
  col = mix(col, WR_FRILL, lace);
  col = mix(col, WR_PLUM, warrenDisc(g, ${W(j.eye)}, px));
  col = mix(col, WR_FRILL, warrenDisc(g, ${W(j.glint)}, px));
  col = mix(col, WR_BLUSH, warrenDisc(g, ${W(j.nose)}, px));
  col = mix(col, WR_FRILL, tail);
  return vec4(col * cover, cover);
}
`,X=.07,Z=.065,Qa=`
const vec3 DM_COAL = ${W(la.coal)};
const vec3 DM_CRIMSON = ${W(la.crimson)};
const vec3 DM_FIRE = ${W(la.fire)};
const vec3 DM_GOLD = ${W(la.gold)};
const int DOMINION_SCRIPT[14] = int[14](${oa.join(`, `)});
float dominionBreath() { return 0.85 + 0.15 * sin(uTime * TAU ${q(sa.breath)}); }
float dominionSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
// a letter (p metres in its box: x along the ring, y out from it) - the distance to its nearest stroke, by its code's bits
float dominionLetter(vec2 p, int code) {
  float d = 1e3;
  vec2 T = vec2(0.0, ${K(Z)}), B = vec2(0.0, -${K(Z)}), TL = vec2(-${K(X)}, ${K(Z)}), TR = vec2(${K(X)}, ${K(Z)});
  vec2 BL = vec2(-${K(X)}, -${K(Z)}), BR = vec2(${K(X)}, -${K(Z)});
  if ((code & 1) != 0) d = min(d, dominionSeg(p, B, T));
  if ((code & 2) != 0) d = min(d, dominionSeg(p, TL, TR));
  if ((code & 4) != 0) d = min(d, dominionSeg(p, BL, BR));
  if ((code & 8) != 0) d = min(d, dominionSeg(p, BL, TR));
  if ((code & 16) != 0) d = min(d, dominionSeg(p, TL, BR));
  if ((code & 32) != 0) d = min(d, dominionSeg(p, vec2(0.0), vec2(${K(X)}, ${K(Z*.5)})));
  if ((code & 64) != 0) d = min(d, dominionSeg(p, vec2(-${K(X)}, -${K(Z*.5)}), vec2(-${K(X)}, ${K(Z*.5)})));
  return d;
}
vec4 dominionGround(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float px = turnPixel(), breath = dominionBreath(), across = r - uRingR;
  // THE DOMINION'S SHADOW from the feet to past the band, its edge soft; the band itself near black
  float band = 1.0 - smoothstep(${K(.1)}, ${K(.125)}, abs(across));
  float cover = max(0.55 * (1.0 - smoothstep(${K(ra)}, ${K(.41)}, across)), 0.9 * band);
  vec3 col = DM_COAL * band * 0.8;   // the band's black, a coal's red in it
  // never the angle at the middle, where atan(0, 0) is no number (the resonance's AUDIT)
  if (r > 0.05) {
    float a = atan(p.y, p.x), cell = TAU / ${G(14)};
    float turn = a - uTime * TAU ${q(sa.turn)};
    float k = floor(turn / cell + 0.5), ki = mod(k, ${G(14)});
    float d = dominionLetter(vec2((turn - k * cell) * uRingR, across), DOMINION_SCRIPT[int(ki)]);
    // THE SCRIPT: each letter crimson fire, one burning bright after another round the ring as if being written
    float ink = clamp((${K(.0085)} - d) / px + 0.5, 0.0, 1.0);
    float burn = 0.45 + 0.55 * exp(-fract(uTime ${q(sa.write)} - ki / ${G(14)}) * 4.0);
    col += (DM_CRIMSON + DM_FIRE * 0.6 * burn) * ink * burn * breath + DM_FIRE * exp(-d * d / 0.0005) * 0.3 * burn * band;
    // THE BAND'S EDGES, a line of crimson either side
    col += DM_CRIMSON * turnBand(abs(across), ${K(.103)}, ${K(.113)}, px) * 0.8 * breath;
    // THE THORNS: black spikes out from the band, tapering to their tips, an ember line up each
    float sa = (fract(a / TAU * ${G(7)} + 0.5) - 0.5) * TAU * r / ${G(7)};
    float reach = (across - ${K(ra)}) / ${K(ia)};
    float thorn = reach > 0.0 && reach < 1.0 ? clamp((0.05 * (1.0 - reach) - abs(sa)) / px + 0.5, 0.0, 1.0) : 0.0;
    cover = max(cover, 0.9 * thorn);
    col += DM_FIRE * 0.35 * thorn * clamp((0.006 - abs(sa)) / px + 0.5, 0.0, 1.0) * breath;
    // FIRE THROUGH THE BLACK within the band: thin seams of it, faint
    float c1 = vnoiseP(vec2(fract(a / TAU) * 24.0 + floor(uSeed * 7.0), r * 9.0), vec2(24.0, 64.0));
    col += DM_FIRE * pow(1.0 - abs(c1 * 2.0 - 1.0), 14.0) * (1.0 - smoothstep(uRingR - 0.25, uRingR - 0.08, r)) * smoothstep(0.12, 0.3, r) * 0.35 * breath;
  }
  return vec4(col, cover) * uKindle * (1.0 - smoothstep(uGroundR - 0.2, uGroundR, r));
}
vec4 dominionWall(vec2 q) {
  float u = q.x, v = q.y, y = v * uFlameH;
  // THE VEIL: a dark-red smoke rolling off the band, gone by the knee
  float n = fbmP(vec2(u * ${U.flames.toFixed(1)} + floor(uSeed * 5.0), v * 3.0 - uTime * ${ca.veil.toFixed(3)}), vec2(${U.flames.toFixed(1)}, ${(ca.veil*120).toFixed(1)}));
  float veil = (1.0 - smoothstep(0.0, 0.4, y)) * smoothstep(0.35, 0.7, n);
  vec3 col = DM_CRIMSON * 0.3 * veil;
  // THE EMBERS rising off the script past the chest, each at its own place and pace, swaying as they climb
  float circ = TAU * uRingR, embers = 0.0;
  for (int m = 0; m < 22; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 61.17 + 2.3) * 43758.5453), h2 = fract(sin(fm * 23.71 + 5.9) * 24634.6345);
    float mv = fract(uTime ${q(sa.ember)} * (1.0 + mod(fm, 3.0)) + h2);
    vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ + 0.06 * sin(TAU * (mv * 2.0 + h1)), (v - mv) * uFlameH);
    embers += exp(-dot(dm, dm) / 0.0003) * (1.0 - mv) * smoothstep(0.0, 0.06, mv);
  }
  col += (DM_FIRE * 0.9 + DM_GOLD * 0.35) * embers;
  // kindled UP: the veil and the embers rising from the feet
  return vec4(col, 0.45 * veil) * clamp((uKindle * 1.25 - v) / 0.15, 0.0, 1.0);
}
`,$a=`
const float HELIX_STRAND = ${K(fa.strand)}, HELIX_BRASS = ${K(fa.brass)};
float helixAcross(float u, float v, float phase) {
  float circ = TAU * uRingR, along = ${G(3)} * circ;
  float du = fract(u - v * ${G(3)} - uTime ${q(pa.turn)} + phase + 0.5) - 0.5;
  return du * circ * uFlameH / sqrt(uFlameH * uFlameH + along * along);
}
float helixRun(float v) { return 0.7 + 0.3 * sin(TAU * (v * 2.0 - uTime ${q(pa.run)})); }
`,eo=(e,t,n,{gold:r=!1}={})=>`
const vec3 ${t}_BLUE = ${W(n.blue)};
const vec3 ${t}_GLOW = ${W(n.glow)};
const vec3 ${t}_BRASS = ${W(n.brass)};
const vec3 ${t}_SHINE = ${W(n.shine)};
const float ${t}_BRIGHT = ${K(n.bright)};
vec3 ${e}Ground(vec2 p) {
  float r = length(p);
  if (r > uGroundR) discard;
  float px = turnPixel();
  // THE POOL of blue the coil throws, brightest at the feet; THE COIL'S FOOT, a ring of brass with the light inside it
  vec3 col = ${t}_BLUE * exp(-r * r / 0.35) * 0.28;
  col += ${t}_BRASS * turnBand(r, uRingR - 0.018, uRingR + 0.018, px) * 0.75;
  float glowAt = (r - uRingR + 0.045) / 0.012;   // squared as a product: pow of a negative is undefined in GLSL
  col += ${t}_GLOW * exp(-glowAt * glowAt) * 0.45 * helixRun(0.0);
  if (r > 0.05) {
    // where the strand and the brass leave the ground, turning with the coil
    float a = atan(p.y, p.x), circ = TAU * uRingR, rr = r - uRingR;
    float s1 = (fract(a / TAU - uTime ${q(pa.turn)} + 0.5) - 0.5) * circ, s2 = (fract(a / TAU - uTime ${q(pa.turn)}) - 0.5) * circ;
    col += ${t}_GLOW * exp(-(s1 * s1 + rr * rr) / 0.0012) * 0.9 + ${t}_SHINE * exp(-(s2 * s2 + rr * rr) / 0.0012) * 0.6;
  }
  return col * ${t}_BRIGHT * uKindle * (1.0 - smoothstep(uGroundR - 0.25, uGroundR, r));
}
vec3 ${e}Wall(vec2 q) {
  float u = q.x, v = q.y, d1 = helixAcross(u, v, 0.0), d2 = helixAcross(u, v, 0.5);
  // THE STRAND: a white-blue core in its glow, the light running up it
  float w2 = HELIX_STRAND * HELIX_STRAND;
  vec3 col = (${t}_GLOW * exp(-d1 * d1 / w2) * 0.85 + ${t}_BLUE * exp(-d1 * d1 / (9.0 * w2)) * 0.4) * helixRun(v);
  // THE BRASS wound with it: a ribbon, its middle catching the light
  float ribbon = clamp((HELIX_BRASS - abs(d2)) / 0.004 + 0.5, 0.0, 1.0);
  col += (${t}_BRASS * 0.55 + ${t}_SHINE * 0.35 * pow(max(1.0 - abs(d2) / HELIX_BRASS, 0.0), 3.0)) * ribbon;
  // its two ends fading out at the feet and over the crown
  col *= smoothstep(0.0, 0.12, v) * (1.0 - smoothstep(0.85, 1.0, v));
  // THE MOTES rising through it, each at its own place and pace
  float circ = TAU * uRingR, motes = 0.0;
  for (int m = 0; m < 18; m++) {
    float fm = float(m);
    float h1 = fract(sin(fm * 37.91 + 1.1) * 43758.5453), h2 = fract(sin(fm * 19.37 + 2.7) * 24634.6345);
    float mv = fract(uTime ${q(pa.mote)} * (1.0 + mod(fm, 2.0)) + h2);
    vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ, (v - mv) * uFlameH);
    motes += exp(-dot(dm, dm) / 0.00025) * (1.0 - mv) * smoothstep(0.0, 0.06, mv);
  }
  col += ${r?`${t}_SHINE * 0.95`:`${t}_GLOW * 0.45`} * motes;
  // kindled UP: the coil wound up from the feet
  return col * ${t}_BRIGHT * clamp((uKindle * 1.25 - v) / 0.15, 0.0, 1.0);
}
`,to=$a+eo(`helix`,`HX`,ma)+eo(`gilded`,`GX`,ha,{gold:!0}),no=ya+`layout(location = 0) in vec2 aP;   // the ground: a corner -1..1; the flames: x the step round 0..1, y up 0..1; a symbol: x its number * 2 + the corner's u, y its v
uniform mat4 uVP;
uniform int uKind;      // 0 the ground, 1 the flames, 2 the ward's floating symbols (AEGIS)
uniform int uAura;      // SHADOW-CLOAK: the cloak's wall is its own mesh, and its third draw its emblems
uniform vec3 uAt;       // the feet
uniform float uGroundR, uRingR, uFlameH, uLift;
uniform float uTime;    // AEGIS: a symbol's flight
uniform float uYaw;     // SHADOW-CLOAK: the wearer's facing
uniform float uTorn;    // SHADOW-CLOAK: the seconds since the wearer turned beast (negative while not) - the tear, the shreds
uniform vec4 uSwing;    // SHADOW-CLOAK: the swing (auraMotionStep) - its trail along the body's right and forward (m), its lift (m), its lag on a turn (rad)
uniform vec4 uCapeS;    // SHADOW-CLOAK: the shoulders' middle in the body's frame (x right, y up, z forward, m about the feet) - the pose it hangs from - and (w) its scale across them
uniform vec4 uCapeH;    // SHADOW-CLOAK: the head's middle in the same frame, and (w) its turn from the body's (rad)
uniform vec3 uKneeL, uKneeR;   // SHADOW-CLOAK: the knees, in the same frame
uniform vec3 uTorsoU, uTorsoF;   // SERAPH-WINGS: the torso's up (along its spine) and forward (out of its chest) in the same frame (auraCapePose) - the back the wings grow from
uniform float uWingBack;   // WINGS-FIT: how much further back the wings root (m) - a sprite's flat card (WING_SPRITE_BACK), else 0
uniform vec4 uWarren[6];   // WIKIMAID: each rabbit - its angle, its feet's height, its stretch, its facing times how far it has come up (warrenBunniesInto, farthest first)
uniform vec4 uSage[21];   // NIRNROOT-SAGE: each card - its place about the feet and its size (sageCardsInto, farthest first)
uniform vec4 uSageLook[21];   // NIRNROOT-SAGE: what each is - a puff (0, its age, its cover, its seed) or a nirnroot (1, its turn, its tilt, 0)
uniform vec3 uCamPos;   // AEGIS: the eye a symbol faces
out vec2 vP;            // the ground: metres about the feet; the flames: (the angle's share, the height's); a symbol: its card's uv
out vec3 vWorld;
out vec3 vS;            // AEGIS: a symbol's age, its rune's place in the script and its number
${Sa}${Pa}${Ia}${La}${Ra}${Ba}${Va}
void main() {
  vec3 w;
  vS = vec3(0.0);
  if (uKind == 0) {
    vP = aP * uGroundR;
    w = uAt + vec3(vP.x, uLift, vP.y);
  } else if (uKind == 1 && uAura == 3) {
    // SHADOW-CLOAK: the cloak's cloth, (u round from the front, v up) on its own mesh
    vP = aP;
    w = cloakPoint(aP, uTime);
  } else if (uKind == 1 && uAura == 15) {
    // SHOP: Eternal's cape, (u across its width, v up) on the cloak's mesh
    vP = aP;
    w = eternalPoint(aP, uTime);
  } else if (uKind == 1 && (uAura == 4 || uAura == 19)) {
    // SERAPH-WINGS: A STRAND, (its number * 2 + across 0..1, along 0..1) - laid along its curve, turned to the eye along
    // its length, its width growing out of the back and narrowing to the tip
    float k = floor(aP.x * 0.5), across = aP.x - k * 2.0, t = aP.y;
    vec4 st = wingStrandOf(k);
    float fine = st.z > 0.5 ? 1.0 : 0.0;
    vec3 c = wingWorld(wingPoint(k, t, uTime));
    vec3 along = t < 0.99 ? wingWorld(wingPoint(k, t + 0.01, uTime)) - c : c - wingWorld(wingPoint(k, t - 0.01, uTime));   // AUDIT 4: forward at the tip too (backward, the last segment twisted into a bowtie)
    vec3 side = cross(along, uCamPos - c);
    float sl = length(side);
    side = sl > 1e-6 ? side / sl : vec3(0.0, 1.0, 0.0);
    float width = mix(${K(en.broad)} * (st.w > 0.5 ? 0.6 : 1.0), ${K(en.fine)}, fine) * (0.3 + 0.7 * smoothstep(0.0, 0.25, t)) * (1.0 - 0.55 * t * t);
    w = c + side * (across - 0.5) * width;
    vP = vec2(across, t);
    vS = vec3(k, fine, st.w);
  } else if (uKind == 1) {
    float a = aP.x * 6.283185307179586;
    vP = aP;
    w = uAt + vec3(cos(a) * uRingR, uLift + aP.y * uFlameH, sin(a) * uRingR);
  } else if (uAura == 3) {
    // SHADOW-CLOAK: AN EMBLEM - its card at its flight's place, upright, turned round the vertical to the eye and
    // turning a little either way of it as it climbs, as a medal hung on a thread does; past the emblems, A SHRED of the
    // torn cloak - turning in its own plane and tumbling
    float k = floor(aP.x * 0.5);
    vP = vec2(aP.x - k * 2.0, aP.y);
    vec4 f;
    vec2 o;
    if (k < ${G(5)}) {
      f = cloakEmblemFlight(k, uTime);
      o = (vP - 0.5) * ${K(Vt)} * (0.85 + 0.3 * f.w);
      o.x *= cos(0.55 * sin(f.w * CLOAK_TAU + k * 1.3));
      vS = vec3(f.w, 0.0, k);
    } else {
      float j = k - ${G(5)}, since = max(uTorn, 0.0);
      f = cloakShredFlight(j, since);
      o = (vP - 0.5) * ${K(Ut)};
      o = vec2(o.x * cos(f.w) - o.y * sin(f.w), o.x * sin(f.w) + o.y * cos(f.w));
      o.x *= cos(since * CLOAK_TAU ${q(Gt.tumble)} + j);
      vS = vec3(0.0, 1.0, j);
    }
    vec3 c = uAt + f.xyz;
    vec2 toEye = uCamPos.xz - c.xz;
    toEye = dot(toEye, toEye) > 1e-8 ? normalize(toEye) : vec2(0.0, 1.0);
    // the card's x the eye's own right as the frame shows it (world/mat4.js HANDEDNESS: world +x on screen right), so
    // the glyph faces the way the badge's does
    w = c + vec3(-toEye.y, 0.0, toEye.x) * o.x + vec3(0.0, o.y, 0.0);
  } else if (uAura == 15) {
    // SHOP: ETERNAL'S CARD - a wisp or an ember at its flight's place, square to the eye, a wisp's card taller than wide
    // and growing as it climbs
    float k = floor(aP.x * 0.5);
    vP = vec2(aP.x - k * 2.0, aP.y);
    vec4 f = eternalFlight(k, uTime);
    bool wisp = k < ${G(16)};
    float size = wisp ? mix(${K(Qi[0])}, ${K(Qi[1])}, cloakHash(vec2(k, 8.8))) * (0.6 + 0.6 * f.w) : 0.035;
    vec3 e = uCamPos - f.xyz;
    float el = length(e);
    e = el > 1e-6 ? e / el : vec3(0.0, 0.0, 1.0);
    vec3 r = cross(vec3(0.0, 1.0, 0.0), e);
    float rl = length(r);
    r = rl > 1e-6 ? r / rl : vec3(1.0, 0.0, 0.0);
    vec2 o = (vP - vec2(0.5, wisp ? 0.12 : 0.5)) * size * vec2(wisp ? 0.45 : 1.0, wisp ? 1.3 : 1.0);
    w = f.xyz + r * o.x + cross(e, r) * o.y;
    vS = vec3(f.w, wisp ? 0.0 : 1.0, k);
  } else if (uAura == 4 || uAura == 19) {
    // SERAPH-WINGS: A SPARK - a streak of light riding a strand out, its length along its way as the eye sees it; past
    // the sparks, THE BACKLIGHT - one card of radiance behind the upper back, square to the eye
    float k = floor(aP.x * 0.5);
    vP = vec2(aP.x - k * 2.0, aP.y);
    if (k < ${G(24)}) {
      vec3 way;
      vec4 f = wingMoteFlight(k, uTime, way);
      vec3 c = wingWorld(f.xyz);
      vec3 e = uCamPos - c;
      float el = length(e);
      e = el > 1e-6 ? e / el : vec3(0.0, 0.0, 1.0);
      vec3 dw = wingWorldDir(way);
      vec3 along = dw - e * dot(dw, e);
      float al = length(along);
      along = al > 1e-6 ? along / al : vec3(0.0, 1.0, 0.0);
      vec3 across = cross(e, along);
      vec2 o = (vP - 0.5) * vec2(${K(nn)}, ${K(rn)}) * (1.0 - 0.4 * f.w);
      w = c + across * o.x + along * o.y;
      vS = vec3(f.w, 0.0, k);
    } else {
      vec3 c = wingWorld(wingBack(vec3(0.0, 0.12, -0.32 - uWingBack)));   // WINGS-FIT: behind the roots, wherever they are
      vec3 e = uCamPos - c;
      float el = length(e);
      e = el > 1e-6 ? e / el : vec3(0.0, 0.0, 1.0);
      vec3 r = cross(vec3(0.0, 1.0, 0.0), e);
      float rl = length(r);
      r = rl > 1e-6 ? r / rl : vec3(1.0, 0.0, 0.0);
      vec2 o = (vP - 0.5) * ${K(on)};
      w = c + r * o.x + cross(e, r) * o.y;
      vS = vec3(smoothstep(${K(sn[0])}, ${K(sn[1])}, el), 2.0, k);   // AUDIT 4: gone with the eye near its middle (the wearer's own first person, looking down: it washed the floor gold)
    }
  } else if (uAura == 12) {
    // WIKIMAID: A RABBIT - its card where node's law has it (uWarren), its feet on the ground at its hop's height,
    // stretched up as it flies and squashed as it lands (its width the inverse root, so it keeps its bulk), half its size
    // while it comes up out of the ground; upright and square to the eye about the vertical, and facing the way it hops
    // round as the eye sees it - the card's x the eye's own right, as the cloak's emblem's is - turned about in a binky
    float k = floor(aP.x * 0.5);
    vP = vec2(aP.x - k * 2.0, aP.y);
    vec4 b = uWarren[int(k)];
    vec3 c = uAt + vec3(cos(b.x) * uRingR, uLift + b.y, sin(b.x) * uRingR);
    vec2 toEye = uCamPos.xz - c.xz;
    toEye = dot(toEye, toEye) > 1e-8 ? normalize(toEye) : vec2(0.0, 1.0);
    vec2 right = vec2(-toEye.y, toEye.x);
    vec2 o = (vP - vec2(0.5, ${Dr.toFixed(4)})) * ${K(Tr)} * mix(0.5, 1.0, abs(b.w)) * vec2(inversesqrt(max(b.z, 0.05)), b.z);
    // leaned back toward the eye about its feet by a share of the eye's height over it (WARREN_LEAN)
    float lean = ${K(Er)} * atan(max(uCamPos.y - c.y, 0.0), max(length(uCamPos.xz - c.xz), 1e-4));
    w = c + vec3(right.x, 0.0, right.y) * o.x + (vec3(0.0, cos(lean), 0.0) + vec3(toEye.x, 0.0, toEye.y) * sin(lean)) * o.y;
    vS = vec3(sign(b.w) * (dot(vec2(-sin(b.x), cos(b.x)), right) >= 0.0 ? 1.0 : -1.0), k, 0.0);
  } else if (uAura == 20) {
    // BLOOD-OF-COLDHARBOUR: A WISP of the haze or A DROP of blood - its card where node's law has it (uSage, farthest
    // first), square to the eye about its middle; a wisp turned in its own plane as it billows, a drop upright
    float k = floor(aP.x * 0.5);
    vP = vec2(aP.x - k * 2.0, aP.y);
    vec4 c = uSage[int(k)], l = uSageLook[int(k)];
    vec3 at = uAt + c.xyz;
    vec2 o = (vP - 0.5) * c.w;
    vec3 e = uCamPos - at;
    float el = length(e);
    e = el > 1e-6 ? e / el : vec3(0.0, 0.0, 1.0);
    vec3 r = cross(vec3(0.0, 1.0, 0.0), e);
    float rl = length(r);
    r = rl > 1e-6 ? r / rl : vec3(1.0, 0.0, 0.0);
    float turn = l.x > 1.5 ? 0.0 : l.w * 6.283185307179586 + l.y * (l.w > 0.5 ? 1.2 : -1.2);
    o = vec2(o.x * cos(turn) - o.y * sin(turn), o.x * sin(turn) + o.y * cos(turn));
    w = at + r * o.x + cross(e, r) * o.y;
    vS = l.x > 1.5 ? vec3(2.0 + l.w, l.y, l.z) : vec3(l.w * 0.5, l.y, l.z);
  } else if (uAura == 14) {
    // NIRNROOT-SAGE: A PUFF of the smoke or A NIRNROOT - its card where node's law has it (uSage, farthest first), about its
    // middle
    float k = floor(aP.x * 0.5);
    vP = vec2(aP.x - k * 2.0, aP.y);
    vec4 c = uSage[int(k)], l = uSageLook[int(k)];
    vec3 at = uAt + c.xyz;
    vec2 o = (vP - 0.5) * c.w;
    if (l.x < 0.5) {
      // a puff: square to the eye, turned in its own plane as it billows - one way or the other by its seed
      vec3 e = uCamPos - at;
      float el = length(e);
      e = el > 1e-6 ? e / el : vec3(0.0, 0.0, 1.0);
      vec3 r = cross(vec3(0.0, 1.0, 0.0), e);
      float rl = length(r);
      r = rl > 1e-6 ? r / rl : vec3(1.0, 0.0, 0.0);
      float turn = l.w * 6.283185307179586 + l.y * (l.w > 0.5 ? 1.2 : -1.2);
      o = vec2(o.x * cos(turn) - o.y * sin(turn), o.x * sin(turn) + o.y * cos(turn));
      w = at + r * o.x + cross(e, r) * o.y;
      vS = vec3(l.w * 0.5, l.y, l.z);
    } else {
      // a nirnroot: upright and square to the eye about the vertical - its x the eye's own right, as the warren's rabbits'
      // - swaying about its stem (its width its turn) and tilting as it bobs
      vec2 toEye = uCamPos.xz - at.xz;
      toEye = dot(toEye, toEye) > 1e-8 ? normalize(toEye) : vec2(0.0, 1.0);
      o.x *= l.y;
      o = vec2(o.x * cos(l.z) - o.y * sin(l.z), o.x * sin(l.z) + o.y * cos(l.z));
      w = at + vec3(-toEye.y, 0.0, toEye.x) * o.x + vec3(0.0, o.y, 0.0);
      vS = vec3(1.0, 0.0, 0.0);
    }
  } else {
    // AEGIS: A FLOATING SYMBOL - its card at its flight's place, upright and turned round the vertical to face the eye,
    // tilting a little as it climbs and growing as it fades
    float k = floor(aP.x * 0.5);
    vP = vec2(aP.x - k * 2.0, aP.y);
    vec4 f = wardFlight(k, uTime);
    vec3 c = uAt + f.xyz;
    vec2 d = uCamPos.xz - c.xz;
    d = dot(d, d) > 1e-8 ? normalize(d) : vec2(0.0, 1.0);
    float tilt = 0.22 * sin(f.w * 5.0 + k * 1.7);
    vec2 o = (vP - 0.5) * vec2(${rt.toFixed(2)}, ${it.toFixed(2)}) * (1.0 + 0.35 * f.w);
    o = vec2(o.x * cos(tilt) - o.y * sin(tilt), o.x * sin(tilt) + o.y * cos(tilt));
    w = c + vec3(d.y, 0.0, -d.x) * o.x + vec3(0.0, o.y, 0.0);
    vS = vec3(f.w, mod(k * 5.0 + wardFlightOf(k, uTime), ${12 .toFixed(1)}), k);
  }
  vWorld = w;
  gl_Position = uVP * vec4(w, 1.0);
}`,ro=Object.values(B).filter(e=>`shade`in e&&e.shade).map(e=>`uAura == ${e.kind}`).join(` || `)||`false`,io=Object.freeze([B.resonance.kind]),ao=ya+`in vec2 vP;
in vec3 vWorld;
in vec3 vS;             // AEGIS: a floating symbol's age, rune and number
uniform int uKind;
uniform int uAura;      // AEGIS: 0 Dagon's Fire, 1 the Oblivion Ward, 2 the Golden Radiance (AURA_LOOK - PRIMARCH), 3 the Holo Shadow Cloak (SHADOW-CLOAK), 4 the Seraph Wings (SERAPH-WINGS), 5 the Crystal Resonance (CRYSTAL-FIST), 6 The Turning Hour (SD9c), 7 The First Hour (HOURS-FIRST), 8 The Maelstrom (SERPENT5), 9 Beaconlight, 10 The Burning Stair, 11 Firstlight (EG-E2), 12 the Lilac Warren (WIKIMAID), 13 Witchfire (WITCH1), 14 Sage's Smoke (NIRNROOT-SAGE), 15 Eternal (SHOP), 16 the Daedric Dominion, 17 the Aetherium Coil, 18 the Gilded Coil (STOREFRONT), 19 the Aetherium Wings (the Seraph Wings in blue)
uniform vec3 uAt;       // PRIMARCH: the feet - the axis the radiance's column stands on
uniform float uYaw;     // SHADOW-CLOAK: the wearer's facing - the cloak's opening is at their front
uniform int uSide;      // SHADOW-CLOAK: which side of the cloth this draw lays - 0 its lining (front faces culled), 1 its outside (back faces culled)
uniform float uTorn;    // SHADOW-CLOAK: the seconds since the wearer turned beast (negative while not)
uniform vec4 uSwing, uCapeH;   // SHADOW-CLOAK: the swing - its lag on a turn (w) turns the cloth's facing too; the head's middle (uCapeH) - the hood an eye can stand inside
uniform float uTime, uSeed, uKindle, uRingR, uGroundR, uFlameH;
uniform float uResLit[48];   // CRYSTAL-FIST AUDIT: each column's lit squares, node's count (resonanceLitInto)
uniform float uResCap[48];   // AURA DETAIL: each column's cap, its row - -1 none (resonanceCapInto)
uniform vec4 uWarren[6];   // WIKIMAID: the rabbits (warrenBunniesInto) - their shadows on the ground
uniform vec2 uWarrenPrint[18];   // WIKIMAID: their tracks - each landing's angle and its age (warrenPrintsInto)
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform float uPixel;   // 1 the look in Daggerfall's pixels, 2 the levels alone (a probe's) - the pass sets it; 0 per pixel
out vec4 o;
${a}${ba}${Ge}
const float TAU = 6.283185307179586;
${Ca}${wa}${Ta}${Oa}${ka}${Aa}${Pa}${Fa}${La}${za}${Ba}${Ha}${Za}${Wa}${Ya}${Xa}${Qa}${to}
void auraLook(vec2 vP) {   // vP the surface's point the look answers - its texel's middle, or the fragment's
  if (uAura == 16) { vec4 c = uKind == 0 ? dominionGround(vP) : dominionWall(vP); float f = fogFactorAt(vWorld); o = vec4(c.rgb * f, c.a * f); return; }   // STOREFRONT: the Daedric Dominion, premultiplied (AURA_LOOK shade), kindled within
  if (uAura == 17) { vec3 c = uKind == 0 ? helixGround(vP) : helixWall(vP); o = vec4(c * fogFactorAt(vWorld), 1.0); return; }   // STOREFRONT: the Aetherium Coil, added whole, kindled within
  if (uAura == 18) { vec3 c = uKind == 0 ? gildedGround(vP) : gildedWall(vP); o = vec4(c * fogFactorAt(vWorld), 1.0); return; }   // STOREFRONT: the Gilded Coil, as the Aetherium Coil is drawn
  if (uAura == 15) { vec4 c = uKind == 0 ? eternalGround(vP) : uKind == 1 ? eternalWall(vP) : eternalCard(vP, vS); float f = fogFactorAt(vWorld); o = vec4(c.rgb * f, c.a * f); return; }   // SHOP: Eternal, premultiplied (AURA_LOOK shade), kindled within
  if (uAura == 20) { vec4 c = uKind == 0 ? hazeGround(vP) : uKind == 1 ? hazeWall(vP) : hazeCard(vP, vS); float f = fogFactorAt(vWorld); o = vec4(c.rgb * f, c.a * f); return; }   // BLOOD-OF-COLDHARBOUR: premultiplied (AURA_LOOK shade), fogged
  if (uAura == 14) { vec4 c = uKind == 0 ? sageGround(vP) : uKind == 1 ? sageWall(vP) : sageCard(vP, vS); float f = fogFactorAt(vWorld); o = vec4(c.rgb * f, c.a * f); return; }   // NIRNROOT-SAGE: premultiplied (AURA_LOOK shade), fogged to nothing; kindled within (the shade and the runes fade in, the low smoke rises, the puffs and the nirnroots by node's law)
  if (uAura == 13) { vec3 c = uKind == 0 ? witchGround(vP) : witchWall(vP); o = vec4(c * fogFactorAt(vWorld), 1.0); return; }   // WITCH1: Witchfire, added whole, kindled within
  if (uAura == 12) { vec4 c = uKind == 0 ? warrenGround(vP) : uKind == 1 ? warrenWall(vP) : warrenBunny(vP, vS); float f = fogFactorAt(vWorld); o = vec4(c.rgb * f, c.a * f); return; }   // WIKIMAID: premultiplied (AURA_LOOK shade), fogged to nothing; kindled within (the ground fades in, the sparkles rise, the rabbits come up - node's law)
  if (uAura == 4 || uAura == 19) { vec3 wl = uKind == 0 ? wingsGround(vP) : uKind == 1 ? wingStrand(vP, vS) : vS.y > 1.5 ? wingHalo(vP, vS.x) : wingMote(vP, vS); o = vec4(wl * fogFactorAt(vWorld), 1.0); return; }   // SERAPH-WINGS: added whole; kindled within (the strands unfurl)
  if (uAura == 3) {   // SHADOW-CLOAK: premultiplied - the light it adds, and how much the shadow covers; both fogged
    vec4 c = uKind == 0 ? cloakGround(vP) : uKind == 1 ? cloakWall(vP) : vS.y > 0.5 ? cloakShred(vP, vS) : cloakEmblem(vP, vS);
    float f = fogFactorAt(vWorld) * uKindle;
    o = vec4(c.rgb * f, c.a * f);
    return;
  }
  if (uAura == 5) { vec4 c = uKind == 0 ? resonanceGround(vP) : resonanceWall(vP); float f = fogFactorAt(vWorld); o = vec4(c.rgb * f, c.a * f); return; }   // CRYSTAL-FIST: premultiplied (AURA_LOOK shade), fogged to nothing; AUDIT: the columns rise as it kindles by node's counts (uResLit), the feet by uKindle
  if (uAura == 6) { vec3 c = uKind == 0 ? turningGround(vP) : turningWall(vP); o = vec4(c * fogFactorAt(vWorld), 1.0); return; }   // SD9c: added whole, kindled within (the ground fades in, the strip rises)
  if (uAura == 7) { vec3 c = uKind == 0 ? firstGround(vP) : firstWall(vP); o = vec4(c * fogFactorAt(vWorld), 1.0); return; }   // HOURS-FIRST: The First Hour, as The Turning Hour is drawn
  if (uAura == 8) { vec3 c = uKind == 0 ? maelstromGround(vP) : maelstromWall(vP); o = vec4(c * fogFactorAt(vWorld), 1.0); return; }   // SERPENT5: added whole, kindled within (the pool fades in, the spray rises)
  if (uAura == 9) { vec3 c = uKind == 0 ? beaconGround(vP) : beaconWall(vP); o = vec4(c * fogFactorAt(vWorld), 1.0); return; }   // EG-E2: Beaconlight, added whole, kindled within
  if (uAura == 10) { vec3 c = uKind == 0 ? stairGround(vP) : stairWall(vP); o = vec4(c * fogFactorAt(vWorld), 1.0); return; }   // EG-E2: The Burning Stair
  if (uAura == 11) { vec3 c = uKind == 0 ? dawnGround(vP) : dawnWall(vP); o = vec4(c * fogFactorAt(vWorld), 1.0); return; }   // EG-E2: Firstlight
  if (uAura == 2) { vec3 rad = uKind == 0 ? radianceGround(vP) : radianceWall(vP); o = vec4(rad * uKindle * fogFactorAt(vWorld), 1.0); return; }   // PRIMARCH
  if (uAura == 1) { vec3 ward = uKind == 0 ? wardGround(vP) : uKind == 1 ? wardWall(vP) : wardSymbol(vP, vS); o = vec4(ward * uKindle * fogFactorAt(vWorld), 1.0); return; }   // AEGIS
  // every rate a whole number of cycles over the clock, in turns a second times TAU - never a rounded radian rate, which
  // drifts off whole by its rounding times the period and steps the picture at the wrap
  float turn = uTime * TAU * ${Xe.toFixed(3)};   // the ring's own turn
  vec3 col;
  if (uKind == 0) {
    float r = length(vP), a = atan(vP.y, vP.x);
    if (r > uGroundR) discard;
    float u = fract((a + turn) / TAU);            // the angle, carried round with the turn
    // the fire in the band: noise flowing round the ring and outward, broken into tongues
    float flow = fbmP(vec2(u * ${U.ground.toFixed(1)} + floor(uSeed * 7.0), r * 3.2 - uTime * ${V.ground.toFixed(3)}), vec2(${U.ground.toFixed(1)}, ${(V.ground*120).toFixed(1)}));
    float band = 1.0 - smoothstep(0.0, 0.26, abs(r - uRingR - (flow - 0.5) * 0.16));   // edges in order: GLSL leaves smoothstep's reversed edges undefined
    float crest = 0.55 + 0.45 * sin(u * TAU * 7.0 - uTime * TAU * 1.5);   // bright crests chasing about it
    float heat = band * (0.35 + 0.65 * flow) * (0.7 + 0.3 * crest);
    // the embers: ten sparks circling in the band, each at a whole multiple of the turn and its own wander
    float ember = 0.0;
    for (int k = 0; k < 10; k++) {
      float fk = float(k), s = fract(sin(fk * 91.7 + uSeed * 13.1) * 43758.5);
      float ea = fk / 10.0 * TAU + turn * (1.0 + floor(s * 3.0)) + s * TAU;
      float er = uRingR + 0.12 * sin(uTime * TAU * 0.25 * (1.0 + fk * 0.5) + fk);
      vec2 ep = vec2(cos(ea), sin(ea)) * er;
      float d = length(vP - ep);
      ember += exp(-d * d * 900.0) * (0.6 + 0.4 * sin(uTime * TAU * 1.5 + fk * 3.0));
    }
    // the glow in the stone within, and the ring's edge soft
    float inner = 0.22 * (1.0 - smoothstep(0.0, uRingR, r)) * (0.8 + 0.2 * sin(uTime * TAU / 3.0 + uSeed));
    float edge = 1.0 - smoothstep(uGroundR - 0.35, uGroundR, r);
    // THE DEADLANDS' STONE within: cracked, the fire showing through its seams - two orders of crack, the finer
    // between the greater, brightest toward the band and dark under the feet, their fire flowing
    float within = smoothstep(0.1, 0.3, r) * (1.0 - smoothstep(uRingR - 0.06, uRingR + 0.02, r));
    float c1 = vnoiseP(vec2(u * 20.0 + floor(uSeed * 7.0), r * 6.0 - uTime * ${H.crack.toFixed(3)}), vec2(20.0, ${(H.crack*120).toFixed(1)}));
    float c2 = vnoiseP(vec2(u * 44.0 + 3.0, r * 13.0 + uTime * ${H.crack.toFixed(3)}), vec2(44.0, ${(H.crack*120).toFixed(1)}));
    float seam = max(pow(1.0 - abs(c1 * 2.0 - 1.0), 16.0), 0.55 * pow(1.0 - abs(c2 * 2.0 - 1.0), 22.0));
    float seamHeat = seam * within * (0.3 + 0.7 * smoothstep(0.15, uRingR, r)) * (0.75 + 0.25 * crest);
    // THE LICKS spreading out over the ground past the band, flowing outward, thinning as they go
    float lk = fbmP(vec2(u * 36.0 + floor(uSeed * 3.0), r * 5.0 - uTime * ${H.lick.toFixed(3)}), vec2(36.0, ${(H.lick*120).toFixed(1)}));
    float out1 = (r - uRingR - 0.1) / 0.3;
    float licks = smoothstep(0.42 + 0.35 * clamp(out1, 0.0, 1.0), 0.75, lk) * step(0.0, out1 + 0.3) * (1.0 - smoothstep(0.0, 1.0, out1));
    col = fireRamp(clamp(heat * 1.05, 0.0, 1.0)) * heat * 0.95 + vec3(1.0, 0.72, 0.30) * ember * 1.2 + vec3(0.55, 0.08, 0.02) * inner;
    col += fireRamp(0.42 + 0.35 * seamHeat) * seamHeat * 0.55 + fireRamp(0.35 + 0.3 * licks) * licks * 0.35;
    col *= edge;
  } else {
    float u = fract(vP.x + turn / TAU), v = vP.y;
    // TONGUES: noise stretched up the wall and scrolled up and round, swaying; a flame stands where the noise clears a
    // threshold rising with the height, so the tongues thin and part toward their tips, a hot heart where it clears most
    float sway = 0.012 * sin(v * 9.0 + uTime * TAU * 1.5 + u * TAU * 5.0);
    float n = fbmP(vec2((u + sway) * ${U.flames.toFixed(1)} + floor(uSeed * 5.0), v * 1.3 - uTime * ${V.rise.toFixed(3)}), vec2(${U.flames.toFixed(1)}, ${(V.rise*120).toFixed(1)}));
    float n2 = vnoiseP(vec2(u * ${U.flicker.toFixed(1)}, v * 3.0 - uTime * ${V.flicker.toFixed(3)}), vec2(${U.flicker.toFixed(1)}, ${(V.flicker*120).toFixed(1)}));
    float f = n * 0.8 + n2 * 0.25;
    // THE FLARES: at AURA_FLARES places round the ring the fire leaps now and then, its tongues standing taller
    float flare = 0.0;
    for (int k = 0; k < 5; k++) {
      float fk = float(k), h = fract(sin(fk * 47.3 + uSeed * 11.0) * 43758.5);
      float du = fract(u - (fk + 0.35 * h) / ${5 .toFixed(1)} + 0.5) - 0.5;
      float beat = pow(max(0.5 + 0.5 * sin(TAU * (uTime ${q(xa.flare)} * (1.0 + mod(fk, 2.0)) + h)), 0.0), 10.0);
      flare = max(flare, beat * exp(-du * du * 900.0));
    }
    float th = 0.28 + v * 0.62 - flare * 0.12;
    float body = smoothstep(th - 0.06, th + 0.10, f);
    float core = smoothstep(th + 0.06, th + 0.25, f);
    float fade = pow(1.0 - v, 1.3);
    float root = 1.0 - smoothstep(0.0, 0.16, v);   // white-hot where the tongues leave the ground
    col = (fireRamp(0.3 + 0.45 * core + 0.12 * root) * body * (0.8 + 0.1 * root) + vec3(1.0, 0.8, 0.45) * core * 0.3) * fade;
    // THE SPARKS thrown up off the flames, each its own place and pace, swirling a little as it climbs and dimming
    float circ = TAU * uRingR, sparks = 0.0;
    for (int m = 0; m < 24; m++) {
      float fm = float(m);
      float h1 = fract(sin(fm * 73.13 + uSeed * 7.0) * 43758.5453), h2 = fract(sin(fm * 29.71 + 1.9) * 24634.6345);
      float mv = fract(uTime ${q(xa.spark)} * (1.0 + mod(fm, 3.0)) + h2);
      vec2 dm = vec2((fract(u - h1 + 0.5) - 0.5) * circ + 0.05 * sin(TAU * (mv * 1.5 + h1)), (v - mv * 0.85) * uFlameH * 0.6);
      sparks += exp(-dot(dm, dm) / 0.00012) * (1.0 - mv) * smoothstep(0.0, 0.1, mv);
    }
    col += vec3(1.0, 0.62, 0.18) * sparks * 1.1;
  }
  o = vec4(col * uKindle * fogFactorAt(vWorld), 1.0);
}
// whether the look covers (premultiplied, AURA_LOOK shade) - its cover cut to the levels, its colour kept
bool auraCovers() { return ${ro}; }
bool auraOwnPixels() { return ${io.map(e=>`uAura == ${e}`).join(` || `)}; }
// a card, the cloth and a wing's strand at their own counts (auraPixel.js); the rest measured
vec2 auraSnapOf() {
  if (uKind == 2) return auraTexel(vP, vWorld, AURA_TEXEL, vec2(AURA_CARD_TEXELS));   // at least, a big glow measured
  if (uKind == 1 && (uAura == 3 || uAura == 15)) return auraSnap(vP, vec2(AURA_CLOTH_TEXELS));
  if (uKind == 1 && (uAura == 4 || uAura == 19)) return vec2(vP.x, auraSnap(vP, vec2(1.0, AURA_STRAND_TEXELS)).y);
  return auraTexel(vP, vWorld, AURA_TEXEL, vec2(1.0));
}
void main() {
  if (uPixel > 0.5) {
    vec2 t = vP;
    auraCell = floor(gl_FragCoord.xy);
    if (uPixel < 1.5) t = auraSnapOf();   // a probe's 2 cuts the levels alone, so it can tell the snap's blocks apart
    auraLook(auraOwnPixels() ? vP : t);
    o = auraPixel(o, auraCovers());
  } else auraLook(vP);
}`,oo=new Float32Array([0,1]),so=new Float32Array(4),co=new Float32Array(8);function lo(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}function uo(){let e=[];for(let t=0;t<48;t++){let n=t/48,r=(t+1)/48;e.push(n,0,r,0,r,1,n,0,r,1,n,1)}return new Float32Array(e)}function fo(e){let t=[];for(let n=0;n<e;n++)for(let[e,r]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])t.push(n*2+e,r);return new Float32Array(t)}function po(){let e=[];for(let t=0;t<48;t++){let n=t/48,r=(t+1)/48;for(let t=0;t<48;t++){let i=t/48,a=(t+1)/48;e.push(i,n,a,n,a,r,i,n,a,r,i,r)}}return new Float32Array(e)}function mo(){let e=[];for(let t=0;t<72;t++){let n=t*2,r=t*2+1;for(let t=0;t<32;t++){let i=t/32,a=(t+1)/32;e.push(n,i,r,i,r,a,n,i,r,a,n,a)}}return new Float32Array(e)}var ho=Math.max(...Object.values(B).map(e=>e.glyphs+(`shreds`in e?e.shreds:0))),Q=Object.freeze({shoulders:Float32Array.of(0,b,0,1),head:Float32Array.of(0,y,0,0),kneeL:new Float32Array(3),kneeR:new Float32Array(3),torso:Float32Array.of(0,1,0,0,0,1),wingBack:0}),go=Object.freeze({...Q,wingBack:Xt}),_o=e=>e&&e!==Q&&e!==go?e:null,vo=Object.freeze([`bip01 l upperarm`,`bip01 r upperarm`,`bip01 neck`,`bip01 head`,`bip01 l calf`,`bip01 r calf`,`bip01 spine2`]),yo=.2,bo=Object.freeze([.8,1.25]),xo=.09;function So(e,t=null){let n=e?.[`bip01 l upperarm`],r=e?.[`bip01 r upperarm`],i=e?.[`bip01 neck`],a=e?.[`bip01 head`];if(!n||!r||!a)return null;let o=t??{shoulders:new Float32Array(4),head:new Float32Array(4),kneeL:new Float32Array(3),kneeR:new Float32Array(3),torso:new Float32Array(6)},s=Math.hypot(n[0]-r[0],n[1]-r[1],n[2]-r[2])/2,c=o.shoulders,l=o.head;c[0]=(n[0]+r[0])/2,c[1]=Math.max((n[1]+r[1])/2,b*.4),c[2]=(n[2]+r[2])/2,c[3]=Math.max(bo[0],Math.min(bo[1],s/yo));let u=i?a[0]-i[0]:0,d=i?a[1]-i[1]:1,f=i?a[2]-i[2]:0,p=Math.hypot(u,d,f)||1;return l[0]=a[0]+u/p*xo,l[1]=Math.max(a[1]+d/p*xo,c[1]+.18),l[2]=a[2]+f/p*xo,l[3]=0,o.kneeL.set(e[`bip01 l calf`]??[0,0,0]),o.kneeR.set(e[`bip01 r calf`]??[0,0,0]),Co(n,r,e[`bip01 spine2`]??null,i??null,a,o.torso??=new Float32Array(6)),o.sunk=e.sunk===!0,o.wingBack=Number.isFinite(e.wingBack)?e.wingBack:0,o}function Co(e,t,n,r,i,a){let o=n&&r?n:r,s=n&&r?r:i,c=o?s[0]-o[0]:0,l=o?s[1]-o[1]:1,u=o?s[2]-o[2]:0,d=t[0]-e[0],f=t[1]-e[1],p=t[2]-e[2],m=f*u-p*l,h=p*c-d*u,g=d*l-f*c,ee=Math.hypot(m,h,g);if(!(ee>1e-6)||!(Math.hypot(c,l,u)>1e-6))return a.set(Q.torso),a;m/=ee,h/=ee,g/=ee,c=h*p-g*f,l=g*d-m*p,u=m*f-h*d;let _=Math.hypot(c,l,u);return!(_>1e-6)||l/_<.2?(a.set(Q.torso),a):(a[0]=c/_,a[1]=l/_,a[2]=u/_,a[3]=m,a[4]=h,a[5]=g,a)}var $=Object.freeze({mpp:.019,shoulder:86,neck:91,head:96,spine:75,beast:.68});function wo(e){if(!e||!Number.isFinite(e.base)||!(e.mpp>0))return null;let t=e.mpp*(e.beast===!0?$.beast:1)*(e.marks?.art>0?e.marks.art:1),n=n=>e.base+n*t,r=yo*t/$.mpp;return{"bip01 l upperarm":[-r,n($.shoulder),0],"bip01 r upperarm":[r,n($.shoulder),0],"bip01 neck":[0,n($.neck),0],"bip01 head":[0,n($.head),0],"bip01 spine2":[0,n($.spine),0],"bip01 l calf":null,"bip01 r calf":null,sunk:n($.shoulder)<b*.4,wingBack:Xt*t/$.mpp}}var To=e=>e&&e.mpp>0?(Number.isFinite(e.shift)?e.shift:0)+(e.marks?.chest??e.marks?.head??0)*e.mpp:0;function Eo(e,t,n){for(let r of e){let e=Number.isFinite(r?.across)?r.across*n:0;e&&(r.at[0]+=t[0]*e,r.at[2]+=t[2]*e)}return e}var Do=(e,t,n=null)=>t||n?{feet:e.at,yaw:n?n.yaw:e.yaw,turn:n?n.turn:null,bones:t?wo(t):null,card:!t&&n?.card===!0,front:!t&&n?.front===!0}:null,Oo=Object.freeze({range:4.5,rgb:Object.freeze([.7,.53,.24]),lift:.15,back:.35,max:3,reach:40}),ko=Object.freeze([.3,.55,.78]);function Ao(e,t,n){if(n.length=0,!Array.isArray(e)||!t)return n;let r=Oo;for(let i of e){if(!i||ga(i.aura).mesh!==`wings`||!Array.isArray(i.at)||i.cape?.sunk===!0)continue;let e=Number.isFinite(i.kindle)?Math.max(0,Math.min(1,i.kindle)):1;if(!(e>0))continue;let a=Number.isFinite(i.yaw)?i.yaw:0,o=Math.cos(a),s=Math.sin(a),c=i.cape??Q,l=c.shoulders,u=r.back+(Number.isFinite(c.wingBack)?c.wingBack:0),d=i.at[0]+o*l[0]+s*(l[2]-u),f=i.at[1]+l[1]+r.lift,p=i.at[2]-s*l[0]+o*(l[2]-u),m=Math.hypot(d-t[0],f-t[1],p-t[2]);if(!(m<=r.reach))continue;let h=i.aura===`aetherwings`?ko:r.rgb;n.push({x:d,y:f,z:p,range:r.range*(.5+.5*e),color:[h[0]*e,h[1]*e,h[2]*e],carried:!0,aura:!0,_d:m})}return n.sort((e,t)=>e._d-t._d),n.length>r.max&&(n.length=r.max),n}var jo=.81;function Mo(e,t,n=1){t?.feet&&Number.isFinite(t.yaw)&&(e.at[0]=t.feet[0],e.at[1]=t.feet[1],e.at[2]=t.feet[2],e.yaw=t.yaw),e.turnYaw=Number.isFinite(t?.turn)?t.turn:null,e.front=t?.front===!0;let r=t?.bones?So(t.bones,_o(e.cape)):null;if(r)return e.cape=r,e;let i=Number.isFinite(n)?Math.max(.4,Math.min(1,n)):1,a=e.mounted===!0?jo:0,o=t?.card===!0;if(i>=1&&!a)return e.cape=o?go:Q,e;let s=_o(e.cape)??{shoulders:new Float32Array(4),head:new Float32Array(4),kneeL:new Float32Array(3),kneeR:new Float32Array(3),torso:new Float32Array(6)};return s.shoulders.fill(0),s.shoulders[1]=b*i+a,s.shoulders[3]=1,s.head.fill(0),s.head[1]=y*i+a,s.kneeL.fill(0),s.kneeR.fill(0),s.sunk=!1,s.wingBack=o?Xt:0,(s.torso??=new Float32Array(6)).set(Q.torso),e.cape=s,e}function No(e,t){let n=ga(e?.aura).mesh;if(n!==`cloak`&&n!==`cape`||e.mounted===!0||!Array.isArray(e.at)||!t)return!1;let r=Number.isFinite(e.yaw)?e.yaw:0;return(t[0]-e.at[0])*Math.sin(r)+(t[2]-e.at[2])*Math.cos(r)<0}var Po=Object.freeze({trail:.05,trailMax:.42,lift:.04,liftMax:.25,twist:.12,twistMax:.6,hz:1.2,damp:.45,smooth:.1,snap:.5,snapV:30}),Fo=(e,t,n)=>Math.max(t,Math.min(n,e));function Io(e,t){let n=Po,r=e.motion??={t:null,at:[0,0,0],yaw:0,v:[0,0,0],yr:0,p:[0,0,0,0],q:[0,0,0,0],goal:[0,0,0,0]},a=Number.isFinite(e.turnYaw)?e.turnYaw:Number.isFinite(e.yaw)?e.yaw:0,o=e.at,s=r.t===null?0:t-r.t,c=Math.hypot(o[0]-r.at[0],o[1]-r.at[1],o[2]-r.at[2]);if(r.t!==null&&s===0)return e;if(r.t===null||!(s>0)||s>.5)r.v.fill(0),r.yr=0,r.p.fill(0),r.q.fill(0);else{let e=1-Math.exp(-s/n.smooth);if(c<=Math.max(n.snap,n.snapV*s)){for(let t=0;t<3;t++)r.v[t]+=((o[t]-r.at[t])/s-r.v[t])*e;r.yr+=(i(a-r.yaw)/s-r.yr)*e}let t=r.v[0]*Math.sin(a)+r.v[2]*Math.cos(a),l=r.v[0]*Math.cos(a)-r.v[2]*Math.sin(a),u=r.goal;u[0]=Fo(-l*n.trail,-n.trailMax,n.trailMax),u[1]=Fo(-t*n.trail,-n.trailMax,n.trailMax),u[2]=Fo(-r.v[1]*n.lift,-.05,n.liftMax),u[3]=Fo(-r.yr*n.twist,-n.twistMax,n.twistMax);let d=(2*Math.PI*n.hz)**2,f=2*n.damp*2*Math.PI*n.hz;for(let e=Math.ceil(s/(1/60)),t=s/e;e>0;e--)for(let e=0;e<4;e++)r.q[e]+=(d*(u[e]-r.p[e])-f*r.q[e])*t,r.p[e]+=r.q[e]*t}r.t=t,r.at[0]=o[0],r.at[1]=o[1],r.at[2]=o[2],r.yaw=a;let l=e.swing??={x:0,z:0,lift:0,twist:0};return l.x=r.p[0],l.z=r.p[1],l.lift=r.p[2],l.twist=r.p[3],e}function Lo(e,t){let n=e.swing,r=n?.x||0,i=n?.z||0,a=Number.isFinite(e.yaw)?e.yaw:0,o=Number.isFinite(e.turnYaw)?e.turnYaw-a:0,s=Math.cos(o),c=Math.sin(o),l=-r*c+i*s;return t[0]=r*s+i*c,t[1]=e.front===!0?-Math.abs(l):l,t[2]=n?.lift||0,t[3]=n?.twist||0,t}function Ro(e,t,n){if(e.beastAt===void 0&&(e.beastAt=t?n-Ht:null),t){e.beastAt===null&&(e.beastAt=n);let t=Math.max(0,n-e.beastAt);e.torn=t<=1.2?t:Ht+(t-Ht)%120}else e.beastAt!==null&&(e.beastAt=null,e.since=n),e.torn=-1;return e}var zo=Object.freeze([...new Set(Object.values(B).map(e=>e.kind))]),Bo=Object.freeze(`uVP.uKind.uAt.uGroundR.uRingR.uFlameH.uLift.uTime.uSeed.uKindle.uFogMode.uFogDensity.uFogRange.uCamPos.uFocus.uJungleHaze.uYaw.uSide.uTorn.uSwing.uCapeS.uCapeH.uKneeL.uKneeR.uTorsoU.uTorsoF.uWingBack.uResLit.uResCap.uWarren.uWarrenPrint.uSage.uSageLook.uPixel`.split(`.`)),Vo=new Map;function Ho(e){let t=Vo.get(e);if(!t){let n=t=>{if(t.split(`uniform int uAura;`).length!==2)throw Error(`aura ring: uAura not declared exactly once`);return t.replace(`uniform int uAura;`,`const int uAura = ${e|0};`)};Vo.set(e,t=Object.freeze([Object.freeze([n(no),n(ao)])]))}return t}var Uo=Object.freeze(zo.flatMap(e=>Ho(e)));function Wo(e,t){let n=Number.isFinite(e.yaw)?e.yaw:0,r=(e.cape??Q).head,i=Math.cos(n),a=Math.sin(n),o=t[0]-e.at[0],s=t[2]-e.at[2];return Math.hypot(o-i*r[0]-a*r[2],t[1]-e.at[1]-r[1],s+a*r[0]-i*r[2])<Jt}var Go=class{constructor(e){this.gl=e,this._looks=new Map,this._frame=0,this.quadVao=e.createVertexArray(),e.bindVertexArray(this.quadVao),this.quadBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.quadBuf),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),this.flameVao=e.createVertexArray(),e.bindVertexArray(this.flameVao),this.flameBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.flameBuf),e.bufferData(e.ARRAY_BUFFER,uo(),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),this.glyphVao=e.createVertexArray(),e.bindVertexArray(this.glyphVao),this.glyphBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.glyphBuf),e.bufferData(e.ARRAY_BUFFER,fo(ho),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),this.cloakVao=e.createVertexArray(),e.bindVertexArray(this.cloakVao),this.cloakBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.cloakBuf),e.bufferData(e.ARRAY_BUFFER,po(),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),this.wingsVao=e.createVertexArray(),e.bindVertexArray(this.wingsVao),this.wingsBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.wingsBuf),e.bufferData(e.ARRAY_BUFFER,mo(),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null),this._vp=new Float32Array(16),this._swing=[0,0,0,0],this._resLit=new Float32Array(48),this._resCap=new Float32Array(48),this._warren=new Float32Array(24),this._warrenPrints=new Float32Array(36),this._sage=new Float32Array(84),this._sageLook=new Float32Array(84),this.drawn=0,this.pixel=!0}programOf(e,r=!1){let i=this._looks.get(e);if(!i){let r=this.gl;i=t(r,Ho(e),()=>{let[[t,i]]=Ho(e),a=n(r,t,i,`aura ring`),o={};for(let e of Bo)o[e]=r.getUniformLocation(a,e);return{prog:a,u:o,frame:-1}},t=>console.warn(`[aura] look ${e} would not build`,t?.message??t)),this._looks.set(e,i)}return i(r)}kindOf(e){for(let[t,n]of this._looks)if(n.settled&&n()?.prog===e)return t;return null}_bind(e,t,n,r){let i=this.gl,a=e.u;i.useProgram(e.prog),e.frame!==this._frame&&(e.frame=this._frame,i.uniformMatrix4fv(a.uVP,!1,this._vp),i.uniform1f(a.uTime,_a(n)),i.uniform1f(a.uGroundR,qe),i.uniform1f(a.uLift,Ye),i.uniform1i(a.uFogMode,r?r.mode:0),i.uniform1f(a.uFogDensity,r?.density??0),i.uniform2fv(a.uFogRange,r?.range??oo),i.uniform3fv(a.uCamPos,r?.camPos??t),a.uFocus&&i.uniform4fv(a.uFocus,r?.focus??so),a.uJungleHaze&&i.uniform4fv(a.uJungleHaze,r?.haze??co),a.uPixel&&i.uniform1f(a.uPixel,this.pixel===!1?0:this.pixel===`levels`?2:1))}draw(e,t,n,r,i,a=null){if(this.drawn=0,!Array.isArray(e)||!e.length)return;let o=this.gl;lo(this._vp,t,n),this._frame++,o.enable(o.BLEND),o.blendFunc(o.ONE,o.ONE),o.depthMask(!1),o.disable(o.CULL_FACE),o.enable(o.POLYGON_OFFSET_FILL),o.polygonOffset(-1,-4);let s=a?.camPos??r,c=null;try{for(let t=e.length-1;t>=0;t--){let n=e[t];if(!n||!Array.isArray(n.at))continue;let l=ga(n.aura),u=this.programOf(l.kind);if(!u)continue;u!==c&&(this._bind(u,r,i,a),c=u);let d=u.u;o.uniform3f(d.uAt,n.at[0],n.at[1],n.at[2]),o.uniform1f(d.uSeed,Number.isFinite(n.seed)?n.seed:0),o.uniform1f(d.uKindle,Math.max(0,Math.min(1,Number.isFinite(n.kindle)?n.kindle:1))),o.uniform1f(d.uRingR,l.ringR),o.uniform1f(d.uFlameH,l.flameH),o.uniform1f(d.uYaw,Number.isFinite(n.yaw)?n.yaw:0);let f=Number.isFinite(n.torn)?n.torn:-1;o.uniform1f(d.uTorn,f);let p=Lo(n,this._swing),m=n.cape??Q;o.uniform4f(d.uSwing,p[0],p[1],p[2],p[3]),o.uniform4fv(d.uCapeS,m.shoulders),o.uniform4fv(d.uCapeH,m.head),o.uniform3fv(d.uKneeL,m.kneeL),o.uniform3fv(d.uKneeR,m.kneeR);let h=m.torso??Q.torso;if(o.uniform3f(d.uTorsoU,h[0],h[1],h[2]),o.uniform3f(d.uTorsoF,h[3],h[4],h[5]),o.uniform1f(d.uWingBack,Number.isFinite(m.wingBack)?m.wingBack:0),l===B.resonance){let e=xn(i,n.seed),t=Math.max(0,Math.min(1,Number.isFinite(n.kindle)?n.kindle:1));o.uniform1fv(d.uResLit,Sn(this._resLit,e,t)),o.uniform1fv(d.uResCap,Dn(this._resCap,e,t))}if(l===B.lilacwarren){let e=Wr(i,n.seed);o.uniform4fv(d.uWarren,Kr(Gr(this._warren,e,Math.max(0,Math.min(1,Number.isFinite(n.kindle)?n.kindle:1))),n.at,s)),o.uniform2fv(d.uWarrenPrint,qr(this._warrenPrints,e))}if(l===B.sagesmoke&&(Si(this._sage,this._sageLook,xi(i,n.seed),Math.max(0,Math.min(1,Number.isFinite(n.kindle)?n.kindle:1)),n.at,s),o.uniform4fv(d.uSage,this._sage),o.uniform4fv(d.uSageLook,this._sageLook)),l===B.vampirichaze&&(Hi(this._sage,this._sageLook,xi(i,n.seed),Math.max(0,Math.min(1,Number.isFinite(n.kindle)?n.kindle:1)),n.at,s),o.uniform4fv(d.uSageLook,this._sageLook),o.uniform4fv(d.uSage,this._sage)),l.shade&&o.blendFunc(o.ONE,o.ONE_MINUS_SRC_ALPHA),o.uniform1i(d.uKind,0),o.bindVertexArray(this.quadVao),o.drawArrays(o.TRIANGLES,0,6),l.mesh===`cloak`)this._drawCloak(n,l,f,s,d);else if(l.mesh===`cape`)this._drawCape(n,l,f,s,d);else{let e=l.mesh===`wings`,t=e&&m.sunk===!0;e&&o.disable(o.POLYGON_OFFSET_FILL),o.uniform1i(d.uKind,1),o.bindVertexArray(e?this.wingsVao:this.flameVao),t||o.drawArrays(o.TRIANGLES,0,e?un:288),l.glyphs&&!t&&n.mounted!==!0&&(o.uniform1i(d.uKind,2),o.bindVertexArray(this.glyphVao),o.drawArrays(o.TRIANGLES,0,l.glyphs*6)),e&&o.enable(o.POLYGON_OFFSET_FILL)}l.shade&&o.blendFunc(o.ONE,o.ONE),this.drawn++}}finally{o.bindVertexArray(null),o.cullFace(o.BACK),o.disable(o.POLYGON_OFFSET_FILL),o.enable(o.CULL_FACE),o.depthMask(!0),o.blendFunc(o.ONE,o.ONE),o.disable(o.BLEND)}}_drawCape(e,t,n,r,i){let a=this.gl,o=a.POLYGON_OFFSET_FILL;if(!(e.mounted===!0||e.cape?.sunk===!0||n>=1.2)){if(a.disable(o),!Wo(e,r)){a.uniform1i(i.uKind,1),a.bindVertexArray(this.cloakVao),a.enable(a.CULL_FACE);for(let e of[0,1])a.uniform1i(i.uSide,e),a.cullFace(e?a.BACK:a.FRONT),a.drawArrays(a.TRIANGLES,0,13824);a.disable(a.CULL_FACE),a.cullFace(a.BACK)}a.uniform1i(i.uKind,2),a.bindVertexArray(this.glyphVao),a.drawArrays(a.TRIANGLES,0,t.glyphs*6),a.enable(o)}}_drawCloak(e,t,n,r,i){let a=this.gl,o=e.mounted===!0||e.cape?.sunk===!0,s=r[0]-e.at[0],c=r[2]-e.at[2],l=Number.isFinite(e.yaw)?e.yaw:0,u=Math.cos(l),d=s*Math.sin(l)+c*u>0,f=!o&&d&&n<1.2;if(a.disable(a.POLYGON_OFFSET_FILL),f&&(a.uniform1i(i.uKind,2),a.bindVertexArray(this.glyphVao),a.drawArrays(a.TRIANGLES,0,t.glyphs*6)),n<1.2&&!o&&!Wo(e,r)){a.uniform1i(i.uKind,1),a.bindVertexArray(this.cloakVao),a.enable(a.CULL_FACE);for(let e=0;e<2;e++)a.uniform1i(i.uSide,e),a.cullFace(e===0?a.FRONT:a.BACK),a.drawArrays(a.TRIANGLES,0,13824);a.disable(a.CULL_FACE),a.cullFace(a.BACK)}let p=f||n>=1.2?t.glyphs:0,m=t.glyphs+(n>=0?t.shreds:0);!o&&m>p&&(a.uniform1i(i.uKind,2),a.bindVertexArray(this.glyphVao),a.drawArrays(a.TRIANGLES,p*6,(m-p)*6)),a.enable(a.POLYGON_OFFSET_FILL)}};export{Do as C,Ge as E,wo as S,Ao as T,No as _,jo as a,Eo as b,xo as c,b as d,$ as f,_a as g,Mo as h,Uo as i,Q as l,Ro as m,B as n,Go as o,z as p,ba as r,vo as s,Ze as t,yo as u,ga as v,va as w,To as x,Io as y};