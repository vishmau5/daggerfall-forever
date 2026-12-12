import{Jn as e}from"./snowCapGlsl-DVN2PSgT.js";import{t}from"./glProgram-BzEJvude.js";var n=null;function r(e){n=e&&typeof e==`object`?e:null}var i=()=>n,a=new WeakMap;function o(e,t){e&&typeof e==`object`&&t>0&&a.set(e,(a.get(e)??0)+t)}function s(e){if(!e||typeof e!=`object`)return 0;let t=a.get(e)??0;return a.delete(e),t}function c(e,t){if(!(t>0))return 0;let n=e?.entity?.health;return Number.isFinite(n)?Math.max(0,Math.min(t,Math.ceil(n)-1)):t}Object.freeze([`ashen`,`voidrend`,`pyre`,`tonal`]);var l=Object.freeze({glow:0,spark:1,shard:2,flake:3,cog:4,smoke:5,ring:6,sigil:7,disc:8,rift:9,beam:10}),u=3e3,d=Object.freeze({kill:12,event:8,place:16,mount:16}),f=.25,p=Object.freeze({ashen:.95,voidrend:.7,pyre:.8,tonal:.6}),m=Object.freeze({ashen:Object.freeze([1,.55,.2]),voidrend:Object.freeze([.72,.42,1]),pyre:Object.freeze([1,.32,.06]),tonal:Object.freeze([.5,.85,1])}),h=Object.freeze({"portal-runic-open":Object.freeze({color:[.6,1.1,1.8],range:6,life:.6}),"portal-daedric-open":Object.freeze({color:[2,.55,.2],range:8,life:.8}),"portal-aetheric-open":Object.freeze({color:[1.3,.9,1.9],range:8,life:1}),"portal-brass-open":Object.freeze({color:[.6,1.3,2],range:7,life:.7}),"fissure-wake":Object.freeze({color:[.6,1.3,2],range:14,life:1.2}),ashen:Object.freeze({color:[1.5,.75,.3],range:5,life:.5}),voidrend:Object.freeze({color:[1.1,.55,1.8],range:7,life:1.3}),pyre:Object.freeze({color:[2.2,.75,.2],range:9,life:1.6}),tonal:Object.freeze({color:[.6,1.2,2],range:7,life:.8})}),g=Math.PI*2,_=Object.freeze([0,1,0]),v=e=>1-(1-e)**3,y=(e,t,n)=>e+(t-e)*n,b=class{constructor({rng:e=Math.random,reduced:t=!1}={}){this.rng=e,this._reduced=typeof t==`function`?t:()=>!!t,this.bursts=[],this.lights=[],this.alpha=new Float32Array(u*16),this.add=new Float32Array(u*16),this.nAlpha=0,this.nAdd=0,this._dir=[0,0,0],this._light={x:0,y:0,z:0,range:0,color:[0,0,0],carried:!0}}get reduced(){return this._reduced()}r(e,t){return e+(t-e)*this.rng()}get live(){return this.bursts.length>0}start(e,t,{h:n=1.8,w:r=.8,eye:i=null,dir:a=null,pace:o=0,mane:s=!0}={}){let c=D[e];if(!c||!t||!t.every?.(Number.isFinite))return null;let l=i?Math.hypot(t[0]-i[0],t[1]-i[1],t[2]-i[2]):0;if(l>45)return null;let u=O[e],f=d[u],p=0;for(let e of this.bursts)e.pool===u&&e.fade<0&&p++;for(let e=0;p>=f&&e<this.bursts.length;e++){let t=this.bursts[e];t.pool===u&&t.fade<0&&(t.fade=0,p--)}let m=Math.max(.4,Math.min(8,Number.isFinite(n)?n:1.8)),g=Math.max(.3,Math.min(5,Number.isFinite(r)?r:.8)),_={parts:[],at:[t[0],t[1],t[2]],look:e,age:0,pool:u,fade:-1},v=a&&Number.isFinite(a[0])&&Number.isFinite(a[1])?Math.hypot(a[0],a[1]):0;c({fx:this,b:_,at:_.at,h:m,w:g,gy:t[1],n:e=>Math.max(1,Math.round(e*(l>18?.5:1))),dir:v>1e-6?[a[0]/v,a[1]/v]:[0,1],pace:o|0,mane:s!==!1}),this.bursts.push(_);let y=h[e];return y&&this.lights.push({at:[t[0],t[1]+m*.55,t[2]],color:y.color.map(e=>e*(this.reduced?.45:1)),range:y.range,life:y.life,age:0}),_}part(e,t){let n={p:[0,0,0],v:[0,0,0],age:0,life:1,s0:.1,s1:.1,rot:0,spin:0,shape:l.glow,c0:[1,1,1],c1:[1,1,1],a0:1,a1:0,add:!0,g:0,drag:0,gy:-1/0,bounce:0,rest:!1,streak:0,seed:this.rng(),heat:0,swirl:null,h0:0,h1:0,fadeIn:0,flutter:0,twin:null,...t};return e.parts.push(n),n}step(e){let t=Math.min(Math.max(Number.isFinite(e)?e:0,0),.05);if(t>0){for(let e=this.bursts.length-1;e>=0;e--){let n=this.bursts[e];if(n.age+=t,n.fade>=0&&(n.fade+=t)>=.25){this.bursts.splice(e,1);continue}let r=n.parts;for(let e=r.length-1;e>=0;e--){let n=r[e];if(n.age+=t,n.age<0)continue;if(n.age>=n.life){r.splice(e,1);continue}if(n.rot+=n.spin*t,n.rest)continue;if(n.swirl){let e=n.swirl,r=n.p[0]-e.c[0],i=n.p[1]-e.c[1],a=n.p[2]-e.c[2],o=Math.hypot(r,a),s=Math.atan2(a,r)+e.w*t*(1+1/Math.max(.15,o)),c=o*Math.exp(-e.pull*t);n.p[0]=e.c[0]+Math.cos(s)*c,n.p[2]=e.c[2]+Math.sin(s)*c,n.p[1]=e.c[1]+i*Math.exp(-e.pull*t*.8);continue}let i=Math.exp(-n.drag*t);if(n.v[0]*=i,n.v[1]*=i,n.v[2]*=i,n.v[1]-=n.g*t,n.flutter){let e=n.age*5+n.seed*9;n.v[0]+=Math.sin(e)*n.flutter*t,n.v[2]+=Math.cos(e*1.3)*n.flutter*t}n.p[0]+=n.v[0]*t,n.p[1]+=n.v[1]*t,n.p[2]+=n.v[2]*t,n.p[1]<=n.gy&&n.v[1]<0&&(n.p[1]=n.gy,n.bounce>0?(n.v[1]=-n.v[1]*n.bounce,n.v[0]*=.55,n.v[2]*=.55,n.spin*=.6,n.bounce*=.45,Math.abs(n.v[1])<.4&&(n.bounce=0)):(n.rest=!0,n.v[0]=n.v[1]=n.v[2]=0,n.spin=0))}r.length||this.bursts.splice(e,1)}for(let e=this.lights.length-1;e>=0;e--){let n=this.lights[e];n.age+=t,n.age>=n.life&&this.lights.splice(e,1)}}}shift(e){if(!e)return;let t=t=>{t[0]+=e[0],t[1]+=e[1],t[2]+=e[2]};for(let n of this.bursts){t(n.at);for(let r of n.parts)t(r.p),Number.isFinite(r.gy)&&(r.gy+=e[1]),r.swirl&&t(r.swirl.c)}for(let e of this.lights)t(e.at)}clear(){this.bursts.length=0,this.lights.length=0,this.nAlpha=0,this.nAdd=0}light(){let e=null,t=0,n=0;for(let r of this.lights){let i=(1-r.age/r.life)**1.6*Math.min(1,r.age/.04+.3);i*r.range>t&&(t=i*r.range,e=r,n=i)}if(!e)return null;let r=this._light,i=n;return r.x=e.at[0],r.y=e.at[1],r.z=e.at[2],r.range=e.range*(.5+.5*i),r.color[0]=e.color[0]*i,r.color[1]=e.color[1]*i,r.color[2]=e.color[2]*i,r}build(){this.nAlpha=0,this.nAdd=0;let e=this._dir;for(let t of this.bursts){let n=t.fade>=0?1-t.fade/f:1;for(let r of t.parts){if(r.age<0)continue;let t=Math.min(1,r.age/r.life),i=y(r.a0,r.a1,t)*(1-x(.78,1,t))*n;r.fadeIn>0&&(i*=Math.min(1,r.age/r.fadeIn));let a=y(r.s0,r.s1,v(t));r.shape===l.spark&&!r.rest&&r.streak>0?(e[0]=r.v[0]*r.streak,e[1]=r.v[1]*r.streak,e[2]=r.v[2]*r.streak):r.shape===l.ring||r.shape===l.sigil||r.shape===l.disc?(e[0]=_[0],e[1]=_[1],e[2]=_[2]):r.shape===l.rift||r.shape===l.beam?(e[0]=y(r.h0,r.h1,v(t)),e[1]=0,e[2]=0):e[0]=e[1]=e[2]=0;for(let n=0;n<(r.twin?2:1);n++){let o=n?r.twin:null,s=o?!r.add:r.add,c=o?i*o.a:i,l=o?a*o.s:a,u=s?this.nAdd:this.nAlpha;if(!(c>.003)||!(l>0)||u>=3e3)continue;let d=s?this.add:this.alpha,f=u*16,p=r.p,m=o?o.c:r.c0,h=o?o.c:r.c1;d[f]=p[0],d[f+1]=p[1],d[f+2]=p[2],d[f+3]=l,d[f+4]=r.rot,d[f+5]=r.shape,d[f+6]=y(m[0],h[0],t),d[f+7]=y(m[1],h[1],t),d[f+8]=y(m[2],h[2],t),d[f+9]=c,d[f+10]=e[0],d[f+11]=e[1],d[f+12]=e[2],d[f+13]=o?r.seed+.5:r.seed,d[f+14]=t,d[f+15]=o?o.heat??0:r.heat,s?this.nAdd++:this.nAlpha++}}}return this.nAlpha+this.nAdd}},x=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)},S=(e,t,n)=>{let r=e.r(0,g);return[Math.cos(r)*t,n,Math.sin(r)*t]},C=(e,t,n,r)=>[e.dir[1]*t+e.dir[0]*r,n,e.dir[1]*r-e.dir[0]*t],w=(e,t,n,r)=>[e.at[0]+e.dir[1]*t+e.dir[0]*r,n,e.at[2]+e.dir[1]*r-e.dir[0]*t],T=e=>{let t=(e.fx.rng()<.5?.36:-.34)*e.w,n=(e.fx.rng()<.5?-1:1)*.12;return[e.at[0]+e.dir[0]*t+e.dir[1]*n,e.gy+.05,e.at[2]+e.dir[1]*t-e.dir[0]*n]};function E(e,t,n,r){let{fx:i,b:a,at:o,h:s,w:c,dir:l}=e;for(let u=0;u<r;u++){let r=i.r(.12,.42)*c;i.part(a,{p:[o[0]+l[0]*(c*.4-r)+i.r(-.05,.05),o[1]+s*(.92-.25*r/c)+i.r(-.04,.06),o[2]+l[1]*(c*.4-r)+i.r(-.05,.05)],v:[-l[0]*.25*e.pace+i.r(-.08,.08),i.r(.4,.9),-l[1]*.25*e.pace+i.r(-.08,.08)],life:i.r(.22,.4),s0:.07,s1:.02,c0:t,c1:n,a0:.85,a1:0,heat:.8,flutter:1})}}var D=Object.freeze({ashen({fx:e,b:t,at:n,h:r,w:i,gy:a,n:o}){let s=[n[0],n[1]+r*.55,n[2]],c=p.ashen;e.part(t,{p:[...s],life:.3,s0:i*.6,s1:i*1.2,c0:[1,.86,.6],c1:[1,.5,.2],a0:e.reduced?.4:.9,heat:1});for(let s=0,u=o(70);s<u;s++){let o=s/u*c,d=n[1]+o/c*r*e.r(.85,1.05),f=S(e,e.r(.2,.9),e.r(.4,1.4)),p=e.r(.4,.62);e.part(t,{p:[n[0]+e.r(-.5,.5)*i,d,n[2]+e.r(-.5,.5)*i],v:f,age:-o,life:e.r(1.4,2.4),s0:e.r(.02,.045),s1:.02,shape:l.flake,c0:[p,p*.97,p*.93],c1:[p*.45,p*.43,p*.4],a0:.95,a1:.6,add:!1,g:.6,drag:1.6,gy:a,flutter:2.2,spin:e.r(-6,6),rot:e.r(0,g)})}for(let i=0,s=o(16);i<s;i++){let i=S(e,e.r(1.2,3.2),e.r(1.5,4));e.part(t,{p:[n[0],n[1]+r*e.r(.3,.8),n[2]],v:i,age:-e.r(0,.25),life:e.r(1.8,2.6),s0:e.r(.05,.1),s1:e.r(.04,.08),shape:l.shard,c0:[.94,.9,.82],c1:[.6,.56,.5],a0:1,a1:.85,add:!1,g:9.8,drag:.4,gy:a,bounce:.35,spin:e.r(-14,14),rot:e.r(0,g)})}for(let a=0,s=o(24);a<s;a++){let a=e.r(0,c);e.part(t,{p:[n[0]+e.r(-.4,.4)*i,n[1]+a/c*r,n[2]+e.r(-.4,.4)*i],v:S(e,e.r(.1,.5),e.r(.8,1.8)),age:-a,life:e.r(.7,1.3),s0:e.r(.012,.022),s1:.006,shape:l.spark,c0:[1,.8,.45],c1:[.8,.2,.03],a0:1,a1:.4,g:-.3,drag:1.2,streak:.05,flutter:1.5,heat:.8})}for(let r=0,s=o(12);r<s;r++){let o=r/s*g+e.r(-.2,.2),c=e.r(.9,1.6);e.part(t,{p:[n[0]+Math.cos(o)*i*.3,a+.15,n[2]+Math.sin(o)*i*.3],v:[Math.cos(o)*c,.15,Math.sin(o)*c],age:-e.r(.05,.35),life:e.r(1.5,2.2),s0:i*.35,s1:i*.9,shape:l.smoke,c0:[.55,.53,.5],c1:[.42,.4,.38],a0:.5,a1:0,add:!1,drag:1.8,fadeIn:.15,rot:e.r(0,g),spin:e.r(-.5,.5)})}e.part(t,{p:[n[0],a+.02,n[2]],life:.6,s0:i*.4,s1:i*2.6,shape:l.ring,c0:[1,.7,.4],c1:[.6,.35,.2],a0:e.reduced?.25:.55})},voidrend({fx:e,b:t,at:n,h:r,w:i,gy:a,n:o}){let s=[n[0],n[1]+r*.58,n[2]];e.part(t,{p:[...s],life:1,s0:i*.08,s1:i*.34,shape:l.rift,h0:r*.15,h1:r*.95,c0:[.03,0,.07],c1:[.02,0,.05],a0:.95,a1:.95,add:!1,fadeIn:.12,twin:{s:1.25,c:[.78,.48,1],a:e.reduced?.5:1,heat:.6}});for(let a=0,c=o(30);a<c;a++){let a=e.r(0,g),o=i*e.r(.25,.75),c=n[1]+r*e.r(.1,1);e.part(t,{p:[s[0]+Math.cos(a)*o,c,s[2]+Math.sin(a)*o],age:-e.r(.05,.4),life:e.r(.55,.85),s0:e.r(.06,.12),s1:.01,shape:l.shard,c0:[.28,.1,.45],c1:[.1,.02,.2],a0:1,a1:.9,add:!1,spin:e.r(-10,10),rot:e.r(0,g),swirl:{c:[...s],w:e.r(3,5),pull:e.r(2.4,3.6)}})}for(let n=0,a=o(36);n<a;n++){let n=e.r(0,g),a=i*e.r(.8,1.6);e.part(t,{p:[s[0]+Math.cos(n)*a,s[1]+e.r(-.5,.5)*r,s[2]+Math.sin(n)*a],age:-e.r(0,.6),life:e.r(.3,.5),s0:.018,s1:.006,shape:l.glow,c0:[.85,.65,1],c1:[.5,.2,.9],a0:1,a1:.6,swirl:{c:[...s],w:6,pull:5},heat:.5})}e.part(t,{p:[...s],age:-.95,life:.35,s0:i*.3,s1:i*1.6,c0:[.95,.85,1],c1:[.6,.3,1],a0:e.reduced?.35:1,heat:1});for(let n=0,r=o(44);n<r;n++)e.part(t,{p:[...s],v:S(e,e.r(1.5,4.5),e.r(-1.5,2.5)),age:-.95,life:e.r(.5,1),s0:e.r(.015,.03),s1:.005,shape:l.spark,c0:[.9,.75,1],c1:[.45,.15,.85],a0:1,a1:.3,drag:2.5,streak:.06,heat:.7});e.part(t,{p:[n[0],a+.02,n[2]],age:-.95,life:.7,s0:i*.5,s1:i*3.4,shape:l.ring,c0:[.85,.6,1],c1:[.4,.15,.8],a0:e.reduced?.3:.8}),e.part(t,{p:[n[0],a+.015,n[2]],life:2.6,s0:i*.6,s1:i*1,shape:l.disc,c0:[.07,0,.13],c1:[.05,0,.09],a0:.65,a1:.4,add:!1,fadeIn:.3})},pyre({fx:e,b:t,at:n,h:r,w:i,gy:a,n:o}){let s=Math.max(.8,i*1.25);e.part(t,{p:[n[0],a+.025,n[2]],life:2.4,s0:s*.2,s1:s,shape:l.sigil,c0:[1,.36,.08],c1:[.7,.08,.02],a0:1,a1:.7,spin:.35,fadeIn:.08,heat:.3}),e.part(t,{p:[n[0],a+.02,n[2]],age:-.5,life:3,s0:s,s1:s,shape:l.sigil,c0:[.06,.02,.02],c1:[.04,.02,.02],a0:.7,a1:.4,add:!1,spin:.35,rot:.175,fadeIn:.6}),e.part(t,{p:[n[0],a,n[2]],age:-.12,life:1.25,s0:i*.35,s1:i*.6,shape:l.beam,h0:r*.5,h1:r*2.4,c0:[1,.55,.18],c1:[.85,.12,.03],a0:e.reduced?.55:1,a1:.4,fadeIn:.12,heat:.7});for(let s=0,c=o(32);s<c;s++)e.part(t,{p:[n[0]+e.r(-.4,.4)*i,a+e.r(0,.4)*r,n[2]+e.r(-.4,.4)*i],v:[e.r(-.3,.3),e.r(2,4),e.r(-.3,.3)],age:-e.r(.05,.9),life:e.r(.45,.8),s0:i*e.r(.18,.3),s1:i*.05,c0:[1,.65,.22],c1:[.7,.08,.02],a0:.9,a1:.2,drag:1.2,flutter:3,heat:.4});for(let s=0,c=o(64);s<c;s++){let o=e.r(0,g),s=i*e.r(.3,1.1),c=e.r(2.5,6);e.part(t,{p:[n[0]+Math.cos(o)*s,a+e.r(0,.6)*r,n[2]+Math.sin(o)*s],v:[-Math.sin(o)*2.2+Math.cos(o)*.6,c,Math.cos(o)*2.2+Math.sin(o)*.6],age:-e.r(.1,1.2),life:e.r(.8,1.6),s0:e.r(.014,.026),s1:.005,shape:l.spark,c0:[1,.82,.4],c1:[.85,.15,.02],a0:1,a1:.3,drag:.9,g:-.5,streak:.045,flutter:2,heat:.8})}for(let s=0,c=o(14);s<c;s++)e.part(t,{p:[n[0]+e.r(-.3,.3)*i,a+r*e.r(.4,1.1),n[2]+e.r(-.3,.3)*i],v:[e.r(-.25,.25),e.r(.8,1.5),e.r(-.25,.25)],age:-e.r(.4,1.3),life:e.r(1.8,2.8),s0:i*.35,s1:i*1.3,shape:l.smoke,c0:[.1,.05,.04],c1:[.06,.05,.05],a0:.6,a1:0,add:!1,drag:.6,fadeIn:.25,rot:e.r(0,g),spin:e.r(-.4,.4)});e.part(t,{p:[n[0],a+.03,n[2]],age:-.1,life:.55,s0:s*.6,s1:s*3,shape:l.ring,c0:[1,.5,.18],c1:[.7,.1,.03],a0:e.reduced?.3:.9})},"mount-warhorse"(e){let{fx:t,b:n}=e;if(e.pace)for(let r=0;r<2;r++){let r=T(e),i=t.rng()<.5?-1:1;t.part(n,{p:r,v:[t.r(-.15,.15),t.r(.3,.7),t.r(-.15,.15)],life:t.r(.9,1.4),s0:.08,s1:.34,shape:l.smoke,c0:[.12,.1,.1],c1:[.22,.2,.2],a0:.42,a1:0,add:!1,drag:1,rot:t.r(0,g),spin:i*t.r(.3,.8)});for(let e=0;e<2;e++)t.part(n,{p:[...r],v:[t.r(-.4,.4),t.r(.6,1.4),t.r(-.4,.4)],life:t.r(.5,.9),s0:.014,s1:.004,shape:l.spark,c0:[1,.7,.3],c1:[.8,.1,.02],a0:1,a1:.2,drag:1,streak:.04,heat:.8})}e.mane&&E(e,[1,.55,.15],[.9,.1,.02],3)},"mount-spectral"(e){let{fx:t,b:n,at:r,h:i,w:a,dir:o}=e;if(e.pace){let r=T(e);t.part(n,{p:[r[0],e.gy+.012,r[2]],life:2.4,s0:.12,s1:.1,shape:l.disc,c0:[.55,.85,1],c1:[.2,.45,1],a0:.7,a1:0,fadeIn:.05,heat:.3})}for(let s=0,c=e.pace?3:1;s<c;s++){let s=t.r(-.45,.4)*a;t.part(n,{p:[r[0]+o[0]*s+t.r(-.12,.12),r[1]+i*t.r(.45,.8),r[2]+o[1]*s+t.r(-.12,.12)],v:[-o[0]*t.r(.3,.8)*e.pace,t.r(.05,.3),-o[1]*t.r(.3,.8)*e.pace],life:t.r(.8,1.3),s0:.09,s1:.03,c0:[.75,.92,1],c1:[.3,.55,1],a0:.55,a1:0,flutter:1.2,fadeIn:.1,heat:.4})}e.mane&&E(e,[.8,.95,1],[.3,.55,1],2)},"mount-dawnfire"(e){let{fx:t,b:n,at:r,h:i,w:a}=e;if(e.pace){let r=T(e);t.part(n,{p:[r[0],e.gy+.012,r[2]],life:2,s0:.13,s1:.11,shape:l.disc,c0:[1,.6,.15],c1:[.25,.08,.02],a0:.85,a1:0,heat:.6});for(let e=0;e<2;e++)t.part(n,{p:[...r],v:[t.r(-.1,.1),t.r(.6,1.2),t.r(-.1,.1)],life:t.r(.25,.45),s0:.06,s1:.015,c0:[1,.8,.35],c1:[1,.3,.05],a0:.9,a1:0,heat:.9,flutter:1})}for(let e=0;e<2;e++){let e=t.r(0,g),o=t.r(.3,.6)*a;t.part(n,{p:[r[0]+Math.cos(e)*o,r[1]+i*t.r(.2,.9),r[2]+Math.sin(e)*o],v:[0,t.r(.15,.4),0],life:t.r(1,1.6),s0:.018,s1:.006,c0:[1,.95,.6],c1:[1,.7,.2],a0:.95,a1:0,flutter:.6,heat:.7})}e.mane&&E(e,[1,.88,.45],[1,.45,.08],3)},"mount-automaton"(e){let{fx:t,b:n,at:r,h:i,w:a,dir:o}=e;if(e.pace){let r=T(e);for(let e=0;e<4;e++)t.part(n,{p:[...r],v:[t.r(-1.2,1.2),t.r(.6,1.6),t.r(-1.2,1.2)],life:t.r(.2,.45),s0:.012,s1:.004,shape:l.spark,c0:[1,.9,.55],c1:[1,.6,.2],a0:1,a1:.2,g:6,drag:1.5,streak:.035,heat:.8})}let s=[r[0]+o[0]*a*.36,r[1]+i*.55,r[2]+o[1]*a*.36];t.rng()<(e.pace?.45:.25)&&t.part(n,{p:s,v:[o[0]*.3+t.r(-.1,.1),t.r(.35,.6),o[1]*.3+t.r(-.1,.1)],life:t.r(1,1.5),s0:.08,s1:.32,shape:l.smoke,c0:[.92,.94,.96],c1:[.8,.84,.88],a0:.32,a1:0,add:!1,drag:.9,fadeIn:.1,rot:t.r(0,g),spin:t.r(-.5,.5)}),t.part(n,{p:[s[0],s[1]-.06,s[2]],life:.35,s0:.05,s1:.04,c0:[.5,.85,1],c1:[.3,.6,1],a0:.7,a1:0,heat:.8})},"portal-runic-open"(e){let{fx:t,b:n,at:r,h:i,w:a,gy:o,n:s}=e;for(let o=0,c=s(28);o<c;o++){let o=t.r(0,g);t.part(n,{p:w(e,Math.cos(o)*a*.5,r[1]+i*(.5+Math.sin(o)*.48),Math.sin(o)*a*.15),v:C(e,Math.cos(o)*t.r(.4,1.4),t.r(-.2,.8),t.r(-.4,.4)),life:t.r(.5,.9),s0:.02,s1:.006,shape:l.spark,c0:[.85,.97,1],c1:[.3,.7,1],a0:1,a1:.3,drag:1.5,streak:.04,heat:.7})}t.part(n,{p:[r[0],o+.03,r[2]],life:.6,s0:a*.3,s1:a*1.6,shape:l.ring,c0:[.7,.92,1],c1:[.3,.6,1],a0:t.reduced?.25:.6})},"portal-daedric-open"(e){let{fx:t,b:n,at:r,h:i,w:a,gy:o,n:s}=e;t.part(n,{p:[r[0],r[1]+i*.5,r[2]],life:.3,s0:a*.5,s1:a*1.4,c0:[1,.6,.3],c1:[1,.2,.05],a0:t.reduced?.35:.9,heat:1}),t.part(n,{p:[r[0],o+.025,r[2]],life:1.2,s0:a*.5,s1:a*.9,shape:l.sigil,c0:[1,.35,.08],c1:[.6,.06,.02],a0:.9,a1:.3,spin:.6,heat:.2});for(let r=0,i=s(40);r<i;r++)t.part(n,{p:w(e,t.r(-.6,.6)*a,o+.05,t.r(-.3,.3)*a),v:C(e,t.r(-.6,.6),t.r(2.5,5.5),t.r(-.6,.6)),life:t.r(.6,1.2),s0:t.r(.014,.024),s1:.005,shape:l.spark,c0:[1,.8,.4],c1:[.8,.12,.02],a0:1,a1:.3,drag:1,g:1.5,streak:.05,heat:.8});for(let r=0,i=s(8);r<i;r++)t.part(n,{p:w(e,t.r(-.7,.7)*a,o+.05,t.r(-.35,.35)*a),v:C(e,t.r(-1.5,1.5),t.r(1.5,3.5),t.r(-1.5,1.5)),life:t.r(1,1.6),s0:t.r(.04,.08),s1:.05,shape:l.shard,c0:[.22,.16,.15],c1:[.14,.1,.1],a0:1,a1:.8,add:!1,g:9.8,gy:o,bounce:.3,spin:t.r(-12,12),rot:t.r(0,g)});t.part(n,{p:[r[0],o+.03,r[2]],life:.55,s0:a*.4,s1:a*2.2,shape:l.ring,c0:[1,.45,.15],c1:[.6,.08,.02],a0:t.reduced?.3:.85})},"portal-daedric-embers"(e){let{fx:t,b:n,h:r,w:i,gy:a}=e;for(let o=0;o<3;o++){let o=t.rng()<.5?-1:1;t.part(n,{p:w(e,o*i*t.r(.55,.75),a+t.r(0,.4)*r,t.r(-.1,.1)),v:C(e,t.r(-.2,.2),t.r(.7,1.6),t.r(-.2,.2)),life:t.r(.9,1.6),s0:t.r(.012,.02),s1:.004,shape:l.spark,c0:[1,.75,.35],c1:[.8,.12,.02],a0:.9,a1:.2,drag:.6,flutter:1.5,streak:.04,heat:.6})}},"portal-aetheric-open"(e){let{fx:t,b:n,at:r,h:i,w:a,gy:o,n:s}=e,c=[r[0],r[1]+i*.5,r[2]];for(let r=0,i=s(48);r<i;r++){let r=t.r(0,g),i=t.r(.6,1.3);t.part(n,{p:w(e,Math.cos(r)*i,o+.05,Math.sin(r)*i),age:-t.r(0,.5),life:t.r(.7,1),s0:.018,s1:.006,c0:[.9,.85,1],c1:[.55,.35,1],a0:1,a1:.5,heat:.6,swirl:{c:[c[0],c[1],c[2]],w:t.r(2.5,4),pull:1.6}})}t.part(n,{p:[...c],age:-.38,life:.4,s0:a*.4,s1:a*1.5,c0:[1,.95,1],c1:[.7,.5,1],a0:t.reduced?.35:1,heat:1}),t.part(n,{p:[r[0],o+.03,r[2]],age:-.38,life:.7,s0:a*.4,s1:a*2.6,shape:l.ring,c0:[.95,.75,1],c1:[.4,.6,1],a0:t.reduced?.3:.8})},"portal-aetheric-motes"(e){let{fx:t,b:n,at:r,h:i}=e;for(let a=0;a<3;a++){let a=t.r(0,g);t.part(n,{p:w(e,Math.cos(a)*1.1,r[1]+i*t.r(.2,.9),Math.sin(a)*1.1),v:C(e,t.r(-.15,.15),t.r(.15,.45),t.r(-.15,.15)),life:t.r(1,1.6),s0:.016,s1:.004,c0:[.95,.9,1],c1:[.5,.35,1],a0:.9,a1:.2,flutter:.8,heat:.5})}},"portal-brass-open"(e){let{fx:t,b:n,at:r,h:i,w:a,gy:o,n:s}=e;for(let i=0,c=s(10);i<c;i++){let i=S(t,t.r(.8,1.8),t.r(.6,1.6));t.part(n,{p:[r[0],o+.1,r[2]],v:C(e,i[0],i[1],i[2]),life:t.r(1,1.6),s0:a*.2,s1:a*.7,shape:l.smoke,c0:[.9,.93,.95],c1:[.75,.8,.85],a0:.45,a1:0,add:!1,drag:1.6,rot:t.r(0,g),spin:t.r(-.6,.6)})}for(let o=0,c=s(24);o<c;o++){let o=t.r(0,g);t.part(n,{p:w(e,Math.cos(o)*a*.55,r[1]+i*(.5+Math.sin(o)*.5),0),v:C(e,Math.cos(o)*t.r(1,3),t.r(0,2),t.r(-.5,.5)),life:t.r(.3,.6),s0:.014,s1:.004,shape:l.spark,c0:[1,.85,.5],c1:[.6,.85,1],a0:1,a1:.3,drag:2,g:5,streak:.04,heat:.8})}t.part(n,{p:[r[0],o+.03,r[2]],life:.6,s0:a*.4,s1:a*2.2,shape:l.ring,c0:[.6,.9,1],c1:[.25,.55,1],a0:t.reduced?.3:.75})},"portal-brass-steam"(e){let{fx:t,b:n,w:r,gy:i}=e,a=t.rng()<.5?-1:1;t.part(n,{p:w(e,a*r*.45,i+.15,0),v:C(e,a*t.r(.1,.4),t.r(.5,1),t.r(-.1,.1)),life:t.r(1.2,1.8),s0:r*.15,s1:r*.5,shape:l.smoke,c0:[.92,.94,.96],c1:[.8,.84,.88],a0:.32,a1:0,add:!1,drag:.8,fadeIn:.15,rot:t.r(0,g),spin:t.r(-.5,.5)})},tonal({fx:e,b:t,at:n,h:r,w:i,gy:a,n:o}){let s=[n[0],n[1]+r*.55,n[2]];e.part(t,{p:[...s],life:.25,s0:i*.5,s1:i*1.1,c0:[.85,.95,1],c1:[.4,.75,1],a0:e.reduced?.35:.9,heat:1});for(let n=0,i=o(18);n<i;n++){let i=n<4;e.part(t,{p:[s[0],s[1]+e.r(-.3,.3)*r,s[2]],v:S(e,e.r(1.4,3.8),e.r(2,5)),life:e.r(2,2.8),s0:i?e.r(.14,.2):e.r(.06,.11),s1:i?.14:.07,shape:l.cog,c0:[.86,.66,.3],c1:[.62,.46,.2],a0:1,a1:.9,add:!1,g:9.8,drag:.3,gy:a,bounce:.45,spin:e.r(-12,12),rot:e.r(0,g)})}for(let n=0,r=o(22);n<r;n++)e.part(t,{p:[...s],v:S(e,e.r(2,5),e.r(1,4)),life:e.r(1.4,2.2),s0:e.r(.025,.05),s1:.03,shape:l.shard,c0:[.9,.72,.36],c1:[.55,.4,.18],a0:1,a1:.8,add:!1,g:9.8,drag:.5,gy:a,bounce:.3,spin:e.r(-18,18),rot:e.r(0,g)});for(let a=0,s=o(12);a<s;a++){let a=S(e,e.r(.6,1.4),e.r(1.2,2.4));e.part(t,{p:[n[0]+a[0]*.15,n[1]+r*e.r(.1,.7),n[2]+a[2]*.15],v:a,age:-e.r(0,.3),life:e.r(1.2,1.9),s0:i*.2,s1:i*.85,shape:l.smoke,c0:[.9,.93,.95],c1:[.75,.8,.85],a0:.42,a1:0,add:!1,drag:1.4,fadeIn:.1,rot:e.r(0,g),spin:e.r(-.8,.8)})}for(let n=0,r=o(28);n<r;n++)e.part(t,{p:[...s],v:S(e,e.r(2,6),e.r(-1,3)),life:e.r(.3,.6),s0:.014,s1:.004,shape:l.spark,c0:[.85,.95,1],c1:[.4,.7,1],a0:1,a1:.3,drag:2,g:4,streak:.04,heat:.8});for(let r=0;r<3;r++)e.part(t,{p:[n[0],a+.03+r*.01,n[2]],age:-r*.18,life:.9,s0:i*.4,s1:i*(2.8+r*.4),shape:l.ring,c0:[.6,.9,1],c1:[.25,.55,1],a0:(e.reduced?.35:.85)*(1-r*.2)})},"fissure-steam"({fx:e,b:t,at:n,gy:r}){for(let i=0;i<3;i++)e.part(t,{p:[n[0]+e.r(-.3,.3),r+.1,n[2]+e.r(-.3,.3)],v:[e.r(-.15,.15),e.r(1,1.8),e.r(-.15,.15)],age:-i*.35,life:e.r(2.6,3.6),s0:.35,s1:1.7,shape:l.smoke,c0:[.9,.93,.96],c1:[.78,.82,.88],a0:.36,a1:0,add:!1,drag:.5,fadeIn:.4,rot:e.r(0,g),spin:e.r(-.3,.3)});e.part(t,{p:[n[0],r+.15,n[2]],v:[0,e.r(.3,.6),0],life:e.r(1,1.6),s0:.12,s1:.05,c0:[.55,.85,1],c1:[.25,.55,1],a0:.6,a1:0,flutter:.6,heat:.6})},"fissure-wake"(e){let{fx:t,b:n,at:r,gy:i,n:a}=e;for(let r=0,o=a(12);r<o;r++)t.part(n,{p:w(e,t.r(-3,3),i+.2,t.r(-.6,.6)),v:C(e,t.r(-.5,.5),t.r(2.5,4.5),t.r(-.5,.5)),life:t.r(1.8,2.6),s0:.6,s1:2.6,shape:l.smoke,c0:[.92,.95,.98],c1:[.78,.82,.88],a0:.5,a1:0,add:!1,drag:1.2,rot:t.r(0,g),spin:t.r(-.5,.5)});for(let r=0,o=a(36);r<o;r++)t.part(n,{p:w(e,t.r(-3,3),i+.3,0),v:C(e,t.r(-2,2),t.r(2,5),t.r(-2,2)),life:t.r(.4,.8),s0:.016,s1:.004,shape:l.spark,c0:[1,.88,.5],c1:[.5,.8,1],a0:1,a1:.3,drag:1.2,g:6,streak:.04,heat:.8});t.part(n,{p:[r[0],i+.04,r[2]],life:.9,s0:1,s1:9,shape:l.ring,c0:[.6,.9,1],c1:[.25,.55,1],a0:t.reduced?.3:.8})},"tremor-dust"({fx:e,b:t,at:n,gy:r,n:i}){for(let a=0,o=i(6);a<o;a++){let i=e.r(0,g),a=e.r(1.5,6);e.part(t,{p:[n[0]+Math.cos(i)*a,r+.1,n[2]+Math.sin(i)*a],v:[e.r(-.3,.3),e.r(.3,.8),e.r(-.3,.3)],life:e.r(1.6,2.4),s0:.3,s1:1.2,shape:l.smoke,c0:[.62,.56,.46],c1:[.55,.5,.42],a0:.3,a1:0,add:!1,drag:1,fadeIn:.2,rot:e.r(0,g),spin:e.r(-.4,.4)})}for(let a=0,o=i(10);a<o;a++){let i=e.r(0,g),a=e.r(.5,5);e.part(t,{p:[n[0]+Math.cos(i)*a,r+.05,n[2]+Math.sin(i)*a],v:[e.r(-.4,.4),e.r(1,2.2),e.r(-.4,.4)],life:e.r(.8,1.2),s0:e.r(.02,.04),s1:.02,shape:l.shard,c0:[.36,.3,.24],c1:[.3,.25,.2],a0:1,a1:.8,add:!1,g:9.8,gy:r,bounce:.3,spin:e.r(-10,10),rot:e.r(0,g)})}}});Object.freeze(Object.keys(D));var O=Object.freeze({ashen:`kill`,voidrend:`kill`,pyre:`kill`,tonal:`kill`,"portal-runic-open":`event`,"portal-daedric-open":`event`,"portal-aetheric-open":`event`,"portal-brass-open":`event`,"fissure-wake":`event`,"portal-daedric-embers":`place`,"portal-aetheric-motes":`place`,"portal-brass-steam":`place`,"fissure-steam":`place`,"tremor-dust":`place`,"mount-warhorse":`mount`,"mount-spectral":`mount`,"mount-dawnfire":`mount`,"mount-automaton":`mount`}),k=`#version 300 es
precision highp float;
precision highp int;
`,A=k+`layout(location = 0) in vec2 aC;   // the quad's corner, -1..1
layout(location = 1) in vec4 iPS;  // centre, size
layout(location = 2) in vec2 iRS;  // turn, shape
layout(location = 3) in vec4 iCA;  // colour, alpha
layout(location = 4) in vec3 iD;   // a spark's streak, a ground shape's normal, a standing shape's height (x)
layout(location = 5) in vec3 iQ;   // seed, progress, heat
uniform mat4 uVP;
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
out vec2 vQ;
out vec3 vWorld;
out vec4 vCA;
out vec3 vSQ;
out float vLen;
flat out int vShape;
void main() {
  int shape = int(iRS.y + 0.5);
  float s = max(iPS.w, 1e-4);
  vec3 c = iPS.xyz, p;
  vLen = 0.0;
  if (shape >= 6 && shape <= 8) {   // lying on the ground, turned by its turn
    vec3 n = normalize(iD);
    vec3 t1 = normalize(cross(n, abs(n.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0)));
    vec3 t2 = cross(n, t1);
    float cs = cos(iRS.x), sn = sin(iRS.x);
    vec2 q = vec2(aC.x * cs - aC.y * sn, aC.x * sn + aC.y * cs);
    p = c + (t1 * q.x + t2 * q.y) * s;
    vQ = aC;
  } else if (shape >= 9) {         // standing up, its height along the world's up, turned to the eye about it
    vec3 toEye = uEye - c; toEye.y = 0.0;
    vec3 side = length(toEye) > 1e-4 ? normalize(cross(vec3(0.0, 1.0, 0.0), toEye)) : uRight;
    float hh = max(iD.x, 1e-3);
    vec3 base = shape == 10 ? c : c - vec3(0.0, hh * 0.5, 0.0);   // a beam stands on its foot, a rift about its middle
    p = base + side * (aC.x * s) + vec3(0.0, (aC.y * 0.5 + 0.5) * hh, 0.0);
    vQ = aC;
  } else if (shape == 1 && dot(iD, iD) > 1e-8) {   // a spark streaked along its flight
    vec3 d = iD;
    float len = length(d);
    vec3 a = c - d;
    vec3 mid = c - 0.5 * d;
    vec3 ax = d / len;
    vec3 sd = cross(ax, normalize(uEye - mid));
    float sl = length(sd);
    if (sl > 1e-3) {
      sd /= sl;
      float t = (aC.y * 0.5 + 0.5) * len + aC.y * s;
      p = a + ax * t + sd * (aC.x * s);
      vQ = vec2(aC.x, t / s);
      vLen = len / s;
    } else { p = c + (uRight * aC.x + uUp * aC.y) * s; vQ = aC; }
  } else {                          // facing the eye, turned by its turn
    float cs = cos(iRS.x), sn = sin(iRS.x);
    vec2 q = vec2(aC.x * cs - aC.y * sn, aC.x * sn + aC.y * cs);
    p = c + (uRight * q.x + uUp * q.y) * s;
    vQ = aC;
  }
  vShape = shape;
  vCA = iCA;
  vSQ = iQ;
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`,j=k+`in vec2 vQ;
in vec3 vWorld;
in vec4 vCA;
in vec3 vSQ;
in float vLen;
flat in int vShape;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform int uAdd;
${e}
out vec4 o;
const float TAU = 6.283185307179586;
float h12(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), f.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { return 0.5 * vnoise(p) + 0.3 * vnoise(p * 2.03 + 7.1) + 0.2 * vnoise(p * 4.01 + 3.7); }
// a triangle of three points round the centre, each its own reach off the seed - a shard's outline
float shardIn(vec2 q, float seed) {
  vec2 a = vec2(cos(seed * 6.0), sin(seed * 6.0)) * (0.75 + 0.25 * fract(seed * 13.0));
  vec2 b = vec2(cos(seed * 6.0 + 2.3), sin(seed * 6.0 + 2.3)) * (0.55 + 0.4 * fract(seed * 29.0));
  vec2 c = vec2(cos(seed * 6.0 + 4.2), sin(seed * 6.0 + 4.2)) * (0.6 + 0.4 * fract(seed * 47.0));
  float e1 = (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x);
  float e2 = (c.x - b.x) * (q.y - b.y) - (c.y - b.y) * (q.x - b.x);
  float e3 = (a.x - c.x) * (q.y - c.y) - (a.y - c.y) * (q.x - c.x);
  return min(min(e1, e2), e3);   // > 0 inside; its size how far in
}
void main() {
  vec3 col = vCA.rgb;
  float a = vCA.a, k = 0.0, heat = vSQ.z, seed = vSQ.x, u = vSQ.y;
  float r = length(vQ);
  if (vShape == 0) {            // a glow
    if (r >= 1.0) discard;
    k = exp(-r * r * 4.5);
    heat *= exp(-r * r * 18.0);
  } else if (vShape == 1) {     // a spark, streaked
    float da = max(0.0, max(-vQ.y, vQ.y - vLen));
    float rr = length(vec2(vQ.x, da));
    if (rr >= 1.0) discard;
    k = pow(1.0 - rr, 2.0);
    heat *= 1.0 - smoothstep(0.0, 0.45, rr);
  } else if (vShape == 2) {     // a shard: its outline, two faces and a lit edge
    float e = shardIn(vQ, seed);
    if (e <= 0.0) discard;
    float face = step(0.0, vQ.x * cos(seed * 11.0) + vQ.y * sin(seed * 11.0));
    col *= mix(0.62, 1.12, face);
    col += vec3(0.35) * (1.0 - smoothstep(0.0, 0.07, e));
    k = 1.0;
  } else if (vShape == 3) {     // an ash flake, ragged
    vec2 q = abs(vQ);
    float d = pow(pow(q.x, 3.0) + pow(q.y, 3.0), 1.0 / 3.0);
    if (d > 0.85 - 0.35 * vnoise(vQ * 3.0 + seed * 17.0)) discard;
    col *= 0.85 + 0.3 * vnoise(vQ * 5.0 + seed * 3.0);
    k = 1.0;
  } else if (vShape == 4) {     // a cog: its teeth, its rim, its spokes' windows, brass lit from above
    if (r >= 1.0) discard;
    float ang = atan(vQ.y, vQ.x);
    float tooth = smoothstep(0.35, 0.45, abs(fract(ang * 10.0 / TAU) - 0.5) * 2.0);
    float outer = 0.74 + 0.22 * tooth;
    if (r > outer || r < 0.2) discard;
    float win = step(0.36, r) * step(r, 0.58) * step(0.2, abs(fract(ang * 5.0 / TAU) - 0.5) * 2.0);
    if (win > 0.5) discard;
    float lit = 0.62 + 0.38 * dot(normalize(vec2(vQ.x, vQ.y) + 1e-4), normalize(vec2(-0.5, 0.8)));
    col *= lit + 0.45 * (1.0 - smoothstep(0.0, 0.06, abs(r - outer + 0.03))) + 0.25 * (1.0 - smoothstep(0.0, 0.04, abs(r - 0.6)));
    k = 1.0;
  } else if (vShape == 5) {     // a puff of smoke or dust
    if (r >= 1.0) discard;
    float nz = fbm(vQ * 1.7 + vec2(seed * 7.0, seed * 3.0) + vec2(0.0, -u * 0.8));
    k = (1.0 - smoothstep(0.15, 1.0, r)) * (0.45 + 0.75 * nz);
    col *= 0.8 + 0.35 * nz;
  } else if (vShape == 6) {     // a ring rolling out over the ground
    if (r >= 1.0) discard;
    float x = (r - 0.82) / 0.07;
    k = exp(-x * x) * (0.8 + 0.4 * vnoise(vec2(atan(vQ.y, vQ.x) * 6.0, u * 4.0)));
    k += 0.12 * (1.0 - smoothstep(0.0, 0.82, r)) * (1.0 - u);
  } else if (vShape == 7) {     // the Daedric sigil: three rings, eight blades between, runes round its rim, an eye
    if (r >= 1.0) discard;
    float ang = atan(vQ.y, vQ.x);
    // every square a product, never pow(x, 2.0): GLSL leaves pow of a negative undefined (a driver's exp2/log2 is NaN)
    float d1 = (r - 0.93) / 0.025, d2 = (r - 0.8) / 0.015, d3 = (r - 0.42) / 0.02, d4 = (r - 0.14) / 0.03;
    float ring = exp(-d1 * d1) + exp(-d2 * d2) * 0.9 + exp(-d3 * d3);
    float sect = fract(ang * 8.0 / TAU) - 0.5;
    float blade = step(0.42, r) * step(r, 0.8) * step(abs(sect), (0.8 - r) * 0.55 + 0.012);
    float rune = step(0.82, r) * step(r, 0.91) * step(0.55, h12(vec2(floor(ang * 48.0 / TAU), 3.0))) * step(0.25, abs(fract(ang * 48.0 / TAU) - 0.5) * 2.0);
    float eye = exp(-d4 * d4) + (1.0 - smoothstep(0.0, 0.08, r));
    float burn = 0.75 + 0.5 * vnoise(vec2(ang * 5.0, r * 8.0 - u * 6.0));
    k = clamp(ring + blade * 0.9 + rune * 0.8 + eye, 0.0, 1.4) * burn;
    if (k < 0.02) discard;
  } else if (vShape == 8) {     // a stain on the ground
    if (r >= 1.0) discard;
    k = pow(1.0 - r * r, 2.0) * (0.7 + 0.5 * vnoise(vQ * 4.0 + seed * 9.0));
  } else if (vShape == 9) {     // a rift: its void, or (the added layer) its burning rim
    float wob = 0.55 + 0.45 * vnoise(vec2(vQ.y * 4.0, seed * 9.0 + u * 3.0));
    float e = (vQ.x * vQ.x) / (wob * wob) + vQ.y * vQ.y;
    if (e >= 1.0) discard;
    if (uAdd == 1) { float d = (sqrt(e) - 0.82) / 0.12; k = exp(-d * d) * (0.8 + 0.6 * vnoise(vQ * 8.0 + u * 5.0)); heat *= k; }
    else k = 1.0 - smoothstep(0.6, 1.0, e);
  } else {                      // a beam of fire standing on its foot
    float x = abs(vQ.x), y = vQ.y * 0.5 + 0.5;
    float nz = fbm(vec2(vQ.x * 2.2 + seed * 5.0, y * 3.0 - u * 6.0));
    float wdt = 0.55 + 0.45 * nz;
    if (x > wdt) discard;
    k = pow(1.0 - x / wdt, 1.6) * (1.0 - smoothstep(0.45 + 0.25 * nz, 1.0, y)) * (0.6 + 0.6 * nz);
    heat *= pow(1.0 - x / wdt, 3.0) * (1.0 - y);
  }
  vec3 lit = mix(col, vec3(1.0, 0.97, 0.9), clamp(heat, 0.0, 1.0) * 0.8);
  float f = fogFactorAt(vWorld);
  if (uAdd == 1) o = vec4(lit * (k * a * f), 1.0);
  else { float al = clamp(k * a, 0.0, 1.0) * f; o = vec4(lit * al, al); }   // premultiplied: ONE, ONE_MINUS_SRC_ALPHA
}`,M=Object.freeze([[A,j]]),N=new Float32Array(8),P=u*16*4,F=class{constructor(e){this.gl=e;let[[n,r]]=M;this.prog=t(e,n,r,`kill effects`),this.u={};for(let t of[`uVP`,`uEye`,`uRight`,`uUp`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uFocus`,`uJungleHaze`,`uAdd`])this.u[t]=e.getUniformLocation(this.prog,t);this.quad=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.quad),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),e.STATIC_DRAW),this.inst=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.inst),e.bufferData(e.ARRAY_BUFFER,2*P,e.DYNAMIC_DRAW),this.vaos=[0,P].map(t=>{let n=e.createVertexArray();e.bindVertexArray(n),e.bindBuffer(e.ARRAY_BUFFER,this.quad),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindBuffer(e.ARRAY_BUFFER,this.inst);let r=(n,r,i)=>{e.enableVertexAttribArray(n),e.vertexAttribPointer(n,r,e.FLOAT,!1,64,t+i),e.vertexAttribDivisor(n,1)};return r(1,4,0),r(2,2,16),r(3,4,24),r(4,3,40),r(5,3,52),n}),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,null),this._vp=new Float32Array(16),this.drawn=0}destroy(){let e=this.gl;e.deleteBuffer(this.quad),e.deleteBuffer(this.inst);for(let t of this.vaos)e.deleteVertexArray(t);e.deleteProgram(this.prog)}draw(e,t,n,r,i=null){if(this.drawn=0,!(e.nAlpha+e.nAdd>0)||!t||!n)return 0;let a=this.gl,o=this.u,s=this._vp;for(let e=0;e<4;e++)for(let r=0;r<4;r++)s[e*4+r]=t[r]*n[e*4]+t[4+r]*n[e*4+1]+t[8+r]*n[e*4+2]+t[12+r]*n[e*4+3];return a.useProgram(this.prog),a.uniformMatrix4fv(o.uVP,!1,s),a.uniform3f(o.uEye,r[0],r[1],r[2]),a.uniform3f(o.uRight,n[0],n[4],n[8]),a.uniform3f(o.uUp,n[1],n[5],n[9]),a.uniform1i(o.uFogMode,i?.mode??0),a.uniform1f(o.uFogDensity,i?.density??0),a.uniform2fv(o.uFogRange,i?.range??[0,1]),a.uniform3fv(o.uCamPos,i?.camPos??r),o.uFocus&&a.uniform4fv(o.uFocus,i?.focus??[0,0,0,0]),o.uJungleHaze&&a.uniform4fv(o.uJungleHaze,i?.haze??N),a.bindBuffer(a.ARRAY_BUFFER,this.inst),a.enable(a.BLEND),a.depthMask(!1),a.disable(a.CULL_FACE),e.nAlpha>0&&(a.uniform1i(o.uAdd,0),a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA),a.bufferSubData(a.ARRAY_BUFFER,0,e.alpha,0,e.nAlpha*16),a.bindVertexArray(this.vaos[0]),a.drawArraysInstanced(a.TRIANGLES,0,6,e.nAlpha)),e.nAdd>0&&(a.uniform1i(o.uAdd,1),a.blendFunc(a.ONE,a.ONE),a.bufferSubData(a.ARRAY_BUFFER,P,e.add,0,e.nAdd*16),a.bindVertexArray(this.vaos[1]),a.drawArraysInstanced(a.TRIANGLES,0,6,e.nAdd)),a.bindVertexArray(null),a.bindBuffer(a.ARRAY_BUFFER,null),a.enable(a.CULL_FACE),a.depthMask(!0),a.disable(a.BLEND),this.drawn=e.nAlpha+e.nAdd,this.drawn}};export{F as a,i as c,b as i,r as l,m as n,o,M as r,c as s,p as t,s as u};