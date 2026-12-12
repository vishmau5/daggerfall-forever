import{i as e}from"./pixelifyFive-Cji23XDj.js";import{I as t}from"./input-BTj1r0vI.js";import{Rt as n,n as r,t as i}from"./enhancedStyle-ZGAt0_qa.js";import{t as a}from"./enhancedOverlays-CTcjHBXu.js";import{o}from"./navalHud-CvlM7hLs.js";var s=`dagger-naval-plunder-style`,c=8,l=n,u=`
.dfnaval-shell { position: fixed; inset: 0; z-index: 39; display: flex; align-items: center; justify-content: center; padding: 16px;
  background: rgba(4,5,7,0.42); ${e} color: #d8cfae; }
.dfnaval-win { width: min(660px, 96vw); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden; border: 2px solid ${l.stoneLit};
  background: ${l.ground}; }
.dfnaval-winhead { display: flex; align-items: flex-start; gap: 12px; padding: 12px 16px; border-bottom: 2px solid rgba(5,6,8,0.6); }
.dfnaval-flag { flex: 0 0 auto; width: 30px; height: 20px; margin-top: 3px; box-shadow: 0 0 0 1px #050608, 2px 2px 0 1px rgba(0,0,0,0.45); }
.dfnaval-flag.pirate { background: linear-gradient(45deg, transparent 44%, #e9e4d9 44% 56%, transparent 56%), linear-gradient(-45deg, transparent 44%, #e9e4d9 44% 56%, transparent 56%), #121010; }
.dfnaval-flag.merchant { background: linear-gradient(180deg, #e9c860 0 35%, #2c4f8a 35% 65%, #e9c860 65%); }
.dfnaval-flag.navy { background: linear-gradient(90deg, #9e1a16 0 38%, #f3cf86 38% 62%, #9e1a16 62%); }
.dfnaval-wintitle { flex: 1 1 auto; min-width: 0; }
.dfnaval-wintitle h2 { margin: 0; font-size: 20px; font-weight: normal; letter-spacing: 0.12em; text-transform: uppercase; color: #efe0b8; text-shadow: 2px 2px 0 #050608;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dfnaval-winsub { margin: 2px 0 0; font-size: 12px; color: #b9ab93; }
.dfnaval-note { margin: 5px 0 0; font-size: 12px; color: ${l.brassHi}; text-shadow: 1px 1px 0 #050608; }
.dfnaval-note.warn { color: #e59a8e; }
.dfnaval-note[hidden] { display: none; }
.dfnaval-claim[hidden], .dfnaval-claimnote[hidden] { display: none; }
.dfnaval-winbody { display: flex; flex-direction: column; gap: 14px; padding: 12px 16px 16px; min-height: 0; overflow: auto; }
.dfnaval-sec { display: flex; flex-direction: column; gap: 8px; }
.dfnaval-sechead { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin: 0; padding-bottom: 4px;
  border-bottom: 2px solid rgba(5,6,8,0.6); font-size: 13px; font-weight: normal; letter-spacing: 0.14em; text-transform: uppercase; color: #efe8d6; text-shadow: 1px 1px 0 #050608; }
.dfnaval-count { font-size: 11px; letter-spacing: 0.06em; color: #b3a684; text-transform: none; }
.dfnaval-holdlist { list-style: none; margin: 0; padding: 4px 10px; max-height: 176px; overflow: auto; border: 2px solid; background: rgba(4,5,7,0.55); }
.dfnaval-item { padding: 4px 0; font-size: 13px; color: #e6dccb; border-bottom: 1px solid; text-shadow: 1px 1px 0 #050608; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dfnaval-item:last-child { border-bottom-color: transparent; }
.dfnaval-item.more { color: #9a8e7c; }
.dfnaval-lede { margin: 0; font-size: 12px; color: #b9ab93; text-align: center; }
.dfnaval-acts { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
.dfnaval-btn { min-width: 136px; padding: 6px 14px; font: inherit; font-size: 14px; letter-spacing: 0.06em; color: #e9e4d9; border: 2px solid; cursor: pointer; text-shadow: 1px 1px 0 #050608; }
.dfnaval-btn:disabled { cursor: default; color: #9c937d; }
.dfnaval-choices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.dfnaval-choice { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 8px 8px 9px; font: inherit; text-align: center; color: #e9e4d9;
  border: 2px solid; background-color: ${l.groundButton}; cursor: pointer; }
.dfnaval-choice b { font-weight: normal; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #efe8d6; text-shadow: 1px 1px 0 #050608; }
.dfnaval-choice span { font-size: 11px; color: #b9ab93; }
/* AUDIT NAV1 (the presentation): a refused tile says WHY - greyed by its title and edge, never by fading the whole tile
   (its reason read 2.3:1, 3.2 even on Slate) */
.dfnaval-choice:disabled { cursor: default; background-color: rgba(8,9,12,0.6); }
.dfnaval-choice:disabled b { color: #8f8670; text-shadow: 1px 1px 0 #050608; }
.dfnaval-choice:disabled span { color: #c9bfa4; }
.dfnaval-choice.on { opacity: 1; }
.dfnaval-choice.on b { color: ${l.gold}; text-shadow: 1px 1px 0 rgb(93,77,12); }
@media (max-width: 560px) {
  .dfnaval-shell { padding: 8px; }
  .dfnaval-winhead { padding: 10px 12px; }
  .dfnaval-wintitle h2 { font-size: 17px; letter-spacing: 0.08em; }
  .dfnaval-winbody { padding: 10px 12px 12px; }
  .dfnaval-choices { grid-template-columns: 1fr; }
  .dfnaval-btn { flex: 1 1 100%; }
}
`,d=e=>`${e} ${e===1?`thing`:`things`}`;function f(e,t=null){if(!e||e.taken<=0)return e?.left>0?`You cannot carry any of it. ${d(e.left)} stay in the hold.`:`The hold is empty.`;let n=e.where===`hold`?`to your ${t??`ship`}'s hold`:`into your pack`;return e.left>0?`${d(e.taken)} moved ${n}. ${d(e.left)} will not fit and stay in the hold.`:`${d(e.taken)} moved ${n}.`}function p(e,t=e=>String(e?.name??``)){let n=e.items??[],r=e.mine?.()??null,i=n.slice(0,8).map(e=>t(e));return{title:e.name,sub:[e.classLine,e.captain?`Captain ${e.captain}`:null].filter(Boolean).join(` - `),lede:e.raid?`The raiders are beaten. Their ship is alongside and its hold is open to you.`:`The ship is yours.${r?``:` None of your ships is alongside to load anything onto.`}`,count:n.length?d(n.length):`empty`,rows:n.length>8?[...i,`and ${n.length-8} more`]:i,more:n.length>8,take:e.raid||!r?`Take all into your pack`:`Take all to your ${r.name}`,claim:e.raid?null:e.claimOffer?.()?.detail??null}}var m=(e,t=null,n=null)=>{let r=document.createElement(e);return t&&(r.className=t),n!=null&&(r.textContent=n),r},h=(e,t,n)=>{let r=m(`button`,t,e);return r.setAttribute(`type`,`button`),r.onclick=e=>{e.stopPropagation(),r.disabled||n()},r};function g(e=document){if(e.getElementById?.(`dagger-naval-plunder-style`))return;let t=e.createElement(`style`);t.id=s,t.textContent=u,(e.head??e.body).append(t)}function _(e,n){r(),i(),g(),o(document);let s=n.model,c=n.nameOf??(e=>String(e?.name??``)),l=(e=`close`)=>n.onExit?.(e),u=null,d=m(`div`,`dfnaval-shell`);d.setAttribute(`role`,`dialog`),d.setAttribute(`aria-label`,`${s.name} - plunder`);let _=m(`div`,`dfnaval-win`);d.append(_);let v=m(`header`,`dfnaval-winhead`),y=m(`i`,`dfnaval-flag ${s.faction??`pirate`}`);y.setAttribute(`aria-hidden`,`true`);let b=m(`div`,`dfnaval-wintitle`),x=m(`h2`),S=m(`p`,`dfnaval-winsub`),C=m(`p`,`dfnaval-note`);C.setAttribute(`aria-live`,`polite`),b.append(x,S,C);let w=h(s.raid?`Close`:`Leave`,`dfnaval-btn dfnaval-close`,()=>l(s.raid?`close`:`leave`));w.style.minWidth=`0`,v.append(y,b,w);let T=m(`div`,`dfnaval-winbody`),E=m(`p`,`dfnaval-lede`),D=m(`section`,`dfnaval-sec`),O=m(`h3`,`dfnaval-sechead`),k=m(`span`,`dfnaval-count`);O.append(m(`span`,null,`Hold`),k);let A=m(`ul`,`dfnaval-holdlist`),j=m(`div`,`dfnaval-acts`),M=h(`Take all`,`dfnaval-btn dfnaval-take`,()=>{let e=s.takeAll?.();u={text:f(e,s.mine?.()?.name??null),warn:!e||e.left>0},G()}),N=h(`Open hold`,`dfnaval-btn dfnaval-open`,()=>{let e=n.prepareHold?.();e?(u={text:e,warn:!0},G()):l(`hold`)});j.append(M,N),D.append(O,A,j);let P=e=>{s.fate?.(e)===!1?(u={text:`No safe return deck is available. Stay here or claim the ship first.`,warn:!0},G()):l(`fate`)},F=m(`section`,`dfnaval-sec`),I=m(`h3`,`dfnaval-sechead`);I.append(m(`span`,null,`Take`),m(`span`,`dfnaval-count`,`one, for your own ship`));let L=m(`div`,`dfnaval-choices`);F.append(I,L);let R=m(`section`,`dfnaval-sec`),z=m(`h3`,`dfnaval-sechead`);z.append(m(`span`,null,s.raid?`The voyage`:`The ship`));let B=m(`div`,`dfnaval-acts`),V=s.raid?h(`Sail on`,`dfnaval-btn dfnaval-take dfnaval-sail`,()=>{s.fate?.(`sail`),l(`fate`)}):null;V?B.append(V):B.append(h(`Scuttle`,`dfnaval-btn dfnaval-scuttle`,()=>P(`scuttle`)),h(`Cast adrift`,`dfnaval-btn dfnaval-adrift`,()=>P(`adrift`)));let H=V?null:h(`Claim`,`dfnaval-btn dfnaval-claim`,()=>{s.fate?.(`claim`)===!1?(u={text:`This ship can't be claimed.`,warn:!0},G()):l(`fate`)});H&&B.append(H);let U=m(`p`,`dfnaval-lede dfnaval-claimnote`);R.append(z,B,U),T.append(E,D,F,R),_.append(v,T);let W=!0,G=()=>{if(!W)return;let e=p(s,c);x.textContent=e.title,S.textContent=e.sub,E.textContent=e.lede,C.textContent=u?u.text:``,C.className=`dfnaval-note${u?.warn?` warn`:``}`,u?C.removeAttribute?.(`hidden`):C.setAttribute(`hidden`,``),k.textContent=e.count;for(let e of[...A.children])e.remove();e.rows.length||A.append(m(`li`,`dfnaval-item more`,`Nothing left in the hold.`)),e.rows.forEach((t,n)=>A.append(m(`li`,`dfnaval-item${e.more&&n===e.rows.length-1?` more`:``}`,t))),M.textContent=e.take,s.items?.length>0?(M.removeAttribute(`disabled`),N.removeAttribute(`disabled`)):(M.setAttribute(`disabled`,``),N.setAttribute(`disabled`,``));for(let t of[H,U])t&&(e.claim?t.removeAttribute(`hidden`):t.setAttribute(`hidden`,``));U.textContent=e.claim??``,H&&e.claim&&H.setAttribute(`title`,e.claim);let t=s.offers?.()??[];F.style.display=!s.raid&&t.length?``:`none`;let n=s.chosen?.()??null;for(let e of[...L.children])e.remove();for(let e of t){let t=h(``,`dfnaval-choice${n===e.id?` on`:``}`,()=>{s.choose?.(e.id)&&(u={text:`${e.title}: taken.`,warn:!1}),G()});t.dataset.choice=e.id,t.setAttribute(`aria-pressed`,n===e.id?`true`:`false`),t.append(m(`b`,null,e.title),m(`span`,null,n===e.id?`Taken`:e.detail)),(n||!e.useful)&&t.setAttribute(`disabled`,``),!e.useful&&!n&&t.setAttribute(`title`,e.detail),L.append(t)}};G(),e.append(d),(V??(M.disabled?w:M)).focus?.({preventScroll:!0});let K=e=>{e.metaKey||e.ctrlKey||e.altKey||t(e)===`back`&&(e.preventDefault(),e.stopPropagation(),l(`close`))};globalThis.addEventListener(`keydown`,K,{capture:!0});let q=a(d,`.dfnaval-win`,()=>l(`close`));return{repaint:()=>G(),unmount(){W&&(W=!1,globalThis.removeEventListener(`keydown`,K,{capture:!0}),q(),d.remove())}}}export{_ as a,d as c,g as i,u as n,p as o,s as r,f as s,c as t};