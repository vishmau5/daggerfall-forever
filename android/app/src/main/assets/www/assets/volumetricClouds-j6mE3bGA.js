import{f as e,i as t,l as n,m as r,n as i,o as a,r as o,s,t as c}from"./renderTarget-ARA6ixun.js";import{t as l}from"./glProgram-BzEJvude.js";import{g as u,r as d,x as f}from"./gameDate-ewXOTlQ1.js";import{i as p,r as m,s as ee}from"./worldClock-DWZ_GadU.js";import{i as te,t as ne}from"./sdBrassSky-CMnRktzQ.js";import{a as re,f as ie,o as h,u as ae}from"./enhancedSky-BXUqM8eY.js";Object.freeze({title:`Dynamic Skies`,version:`2.3.4`,author:`BadLuckBurt and carademono`,contact:`Lysandus' Tomb Discord server`,guid:`53a9b8f5-6271-4f74-9b8b-9220dd105a04`,vendor:`dynamic-skies`});var oe=Object.freeze({sunny:`SkyboxSunny`,cloudy:`SkyboxCloudy`,overcast:`SkyboxOvercast`,fog:`SkyboxFog`,rain:`SkyboxRain`,thunder:`SkyboxThunder`,snow:`SkyboxSnow`,sandstorm:`SkyboxFog`,ashfall:`SkyboxOvercast`}),se=Object.freeze({sunny:`FogSunny`,cloudy:`FogSunny`,overcast:`FogOvercast`,fog:`FogHeavyFog`,rain:`FogRainy`,thunder:`FogRainy`,snow:`FogSnowy`,sandstorm:`FogHeavyFog`,ashfall:`FogSnowy`}),g=.0833,ce=Object.freeze({1:`linear`,2:`exp`,3:`exp2`});function _(e){if(typeof e!=`string`)return null;let t=/^#?([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(e.trim());if(!t)return null;let n=t[1]+(t[2]??`FF`);return[0,1,2,3].map(e=>parseInt(n.slice(e*2,e*2+2),16)/255)}function v(e){return e<=.04045?e/12.92:((e+.055)/1.055)**2.4}function le(e){return e<=.0031308?e*12.92:1.055*e**(1/2.4)-.055}var y=e=>Math.max(0,Math.min(1,e)),b=(e,t)=>typeof e?.[t]==`number`?e[t]:0,x=(e,t)=>typeof e?.[t]==`string`?e[t]:null,S=(e,t)=>{let n=e?.[t];return n&&typeof n==`object`?[b(n,`x`),b(n,`y`),b(n,`z`),b(n,`w`)]:[0,0,0,0]};function C(e){return{CloudsTextureFile:x(e,`CloudsTextureFile`),CloudsNormalTextureFile:x(e,`CloudsNormalTextureFile`),TilingX:b(e,`TilingX`),TilingY:b(e,`TilingY`),OffsetX:b(e,`OffsetX`),OffsetY:b(e,`OffsetY`),DayColor:x(e,`DayColor`),NightColor:x(e,`NightColor`),AlphaTreshold:b(e,`AlphaTreshold`),AlphaMax:b(e,`AlphaMax`),ColorBoost:b(e,`ColorBoost`),NormalEffect:b(e,`NormalEffect`),NormalSpeed:b(e,`NormalSpeed`),Opacity:b(e,`Opacity`),Speed:b(e,`Speed`),Direction:b(e,`Direction`),Bending:b(e,`Bending`),BlendSpeed:b(e,`BlendSpeed`),BlendScale:b(e,`BlendScale`),BlendLB:b(e,`BlendLB`),BlendUB:b(e,`BlendUB`),SunColorScale:b(e,`SunColorScale`),SunColorLerpScale:b(e,`SunColorLerpScale`),SunColor:x(e,`SunColor`)}}function ue(e){return{StarsTextureFile:x(e,`StarsTextureFile`),StarsTilingX:b(e,`StarsTilingX`),StarsTilingY:b(e,`StarsTilingY`),StarsOffsetX:b(e,`StarsOffsetX`),StarsOffsetY:b(e,`StarsOffsetY`),StarBending:b(e,`StarBending`),StarsTwinkleTextureFile:x(e,`StarsTwinkleTextureFile`),TwinkleTextureFile:x(e,`TwinkleTextureFile`),TwinkleTilingX:b(e,`TwinkleTilingX`),TwinkleTilingY:b(e,`TwinkleTilingY`),TwinkleOffsetX:b(e,`TwinkleOffsetX`),TwinkleOffsetY:b(e,`TwinkleOffsetY`),TwinkleBoost:b(e,`TwinkleBoost`),TwinkleSpeed:b(e,`TwinkleSpeed`)}}function w(e){return{MoonColor:x(e,`MoonColor`),MoonTextureFile:x(e,`MoonTextureFile`),TilingX:b(e,`TilingX`),TilingY:b(e,`TilingY`),OffsetX:b(e,`OffsetX`),OffsetY:b(e,`OffsetY`),MinSize:b(e,`MinSize`),MaxSize:b(e,`MaxSize`),OrbitAngle:S(e,`OrbitAngle`),OrbitOffset:b(e,`OrbitOffset`),OrbitSpeed:b(e,`OrbitSpeed`),SemiMinAxis:b(e,`SemiMinAxis`),SemiMajAxis:b(e,`SemiMajAxis`),AutoPhase:b(e,`AutoPhase`),Phase:S(e,`Phase`),Spin:b(e,`Spin`),TidalAngle:S(e,`TidalAngle`),SpinSpeed:S(e,`SpinSpeed`)}}function de(e){let t=JSON.parse(e),n=e=>typeof t[e]==`string`?JSON.parse(t[e]):{};return{SunSize:b(t,`SunSize`),SunSizeConvergence:Math.trunc(b(t,`SunSizeConvergence`)),AtmosphereLerpDuration:b(t,`AtmosphereLerpDuration`),AtmosphereNormalThickness:b(t,`AtmosphereNormalThickness`),AtmosphereDawnDuskThickness:b(t,`AtmosphereDawnDuskThickness`),AtmosphereLerp:b(t,`AtmosphereLerp`),SkyTint:x(t,`SkyTint`),GroundColor:x(t,`GroundColor`),AmbientColor:x(t,`AmbientColor`),AmbientIntensity:b(t,`AmbientIntensity`),Exposure:b(t,`Exposure`),NightStartHeight:b(t,`NightStartHeight`),NightEndHeight:b(t,`NightEndHeight`),SkyFadeStart:b(t,`SkyFadeStart`),SkyEndStart:b(t,`SkyEndStart`),stepSize:b(t,`stepSize`),FogDayColor:x(t,`FogDayColor`),FogNightColor:x(t,`FogNightColor`),FogDistance:b(t,`FogDistance`),MoonNightColor:x(t,`MoonNightColor`),CloudFadeHeight:b(t,`CloudFadeHeight`),TopClouds:C(n(`TopCloudsFlat`)),BottomClouds:C(n(`BottomCloudsFlat`)),Stars:ue(n(`StarsFlat`)),Masser:w(n(`MasserFlat`)),Secunda:w(n(`SecundaFlat`))}}function fe(e){let t=JSON.parse(e);return{FogModeInt:Math.trunc(b(t,`FogModeInt`)),Density:b(t,`Density`),StartDistance:b(t,`StartDistance`),EndDistance:b(t,`EndDistance`),ExcludeSkybox:t.ExcludeSkybox===!0}}function pe(e){let t=JSON.parse(e),n=Array.isArray(t.times)?t.times:[],r=Array.isArray(t.values)?t.values:[];return n.map((e,t)=>[Number(e),Number(r[t]??0),0,0])}function me(e,t=1){let n=Math.trunc(Number(t)||1),r=t=>{let r=fe(e[t]);return Object.freeze({mode:ce[r.FogModeInt]??`off`,density:r.Density/(11-n),start:r.StartDistance,end:r.EndDistance,excludeSky:r.ExcludeSkybox})};return Object.freeze({sunny:r(`FogSunny`),overcast:r(`FogOvercast`),rainy:r(`FogRainy`),snowy:r(`FogSnowy`),heavy:r(`FogHeavyFog`)})}function he(e){switch(se[e]??`FogSunny`){case`FogOvercast`:return`overcast`;case`FogHeavyFog`:return`heavy`;case`FogRainy`:return`rainy`;case`FogSnowy`:return`snowy`;default:return`sunny`}}var T=Object.freeze({_SunSize:.1,_SunSizeConvergence:10,_AtmosphereLerpDuration:.66,_AtmosphereNormalThickness:.75,_AtmosphereDawnDuskThickness:1.5,_AtmosphereLerp:1,_SkyTint:[.3803922,.4627451,.8627451,1],_GroundColor:[.2980392,.2980392,.2980392,1],_Exposure:1.5,_NightStartHeight:.01,_NightEndHeight:-.01,_SkyFadeStart:-.01,_SkyFadeEnd:-.04,_stepSize:.015,_FogColor:[.116297,.1280244,.1788433,1],_FogDayColor:[.4666667,.5137255,.7176471,1],_FogNightColor:[0,0,0,1],_FogDistance:1500,_MoonNightColor:[0,0,.1529412,1],_CloudFadeHeight:.2,_CloudTopColor:[.7803922,.7803922,.7803922,1],_CloudTopNightColor:[.1882353,.1882353,.1882353,1],_CloudTopAlphaCutoff:.02,_CloudTopAlphaMax:.757,_CloudTopColorBoost:.665,_CloudTopNormalEffect:.329,_CloudTopOpacity:.797,_CloudTopBending:0,_CloudTopSunScale:1,_CloudTopSunLerpScale:1,_CloudTopSunColor:[.09803922,.09803922,.09803922,1],_CloudColor:[.7803922,.7803922,.7803922,1],_CloudNightColor:[.1372549,.1372549,.1607843,1],_CloudAlphaCutoff:.02,_CloudAlphaMax:.757,_CloudColorBoost:.665,_CloudNormalEffect:.665,_CloudNormalSpeed:0,_CloudOpacity:.557,_CloudSpeed:104125e-9,_CloudDirection:0,_CloudBending:.15,_CloudBlendSpeed:0,_CloudBlendScale:0,_CloudBlendLB:0,_CloudBlendUB:0,_CloudSunScale:1,_CloudSunLerpScale:1,_CloudSunColor:[.1019608,.1019608,.1019608,1],_StarBending:1,_TwinkleBoost:1,_TwinkleSpeed:.004165,_MoonColor:[.6705883,.6705883,.6705883,1],_MoonMaxSize:.11,_MoonMinSize:.11,_MoonOrbitAngle:[270,90,18.21058,0],_MoonOrbitOffset:65.57854,_MoonOrbitSpeed:725e-7,_MoonSemiMajAxis:1,_MoonSemiMinAxis:1,_MoonPhaseOption:0,_MoonPhase:[-114.4215,0,0,0],_MoonSpinOption:0,_MoonTidalAngle:[0,300,0,0],_MoonSpinSpeed:[.00833,0,0,0],_SecundaColor:[.6705883,.6705883,.6705883,1],_SecundaMaxSize:.07,_SecundaMinSize:.07,_SecundaOrbitAngle:[270,90,29.38951,0],_SecundaOrbitOffset:101.5785,_SecundaOrbitSpeed:725e-7,_SecundaSemiMajAxis:.6,_SecundaSemiMinAxis:.9,_SecundaPhaseOption:0,_SecundaPhase:[-78.42146,0,0,0],_SecundaSpinOption:0,_SecundaTidalAngle:[30,160,-30,0],_SecundaSpinSpeed:[.1,0,0,0],_WorldTime:0,_CloudTopDiffuse:`CdMSunny`,_CloudTopDiffuse_ST:[.2,.2,0,0],_CloudTopNormal:`CdMCloudsNormal`,_CloudTopNormal_ST:[1,1,0,0],_CloudDiffuse:`CdMSunny2`,_CloudDiffuse_ST:[.25,.25,.5,0],_CloudNormal:`CdMCloudsNormal`,_CloudNormal_ST:[1,1,0,0],_StarTex:`VanillaStars`,_StarTex_ST:[.25,.25,0,0],_StarTwinkleTex:`VanillaStarsTwinkleMask`,_StarTwinkleTex_ST:[.25,.25,0,0],_TwinkleTex:`NLstarsHighlight`,_TwinkleTex_ST:[1,1,0,0],_MoonTex:`PixelMars`,_MoonTex_ST:[0,0,0,0],_SecundaTex:`PixelEnceladus`,_SecundaTex_ST:[0,0,0,0]});function ge(e=0){let t={...T};return t._AtmosphereNormalThickness=.75,t._AtmosphereDawnDuskThickness=.75,t._AtmosphereLerp=0,t._SkyTint=[.5294118,.8078431,.9215686,1],t._SunSize=.04,t._SunSizeConvergence=2,t._SkyFadeStart=-.01,t._SkyFadeEnd=-.04,t._NightStartHeight=.01,t._NightEndHeight=-.01,t._CloudDirection=e,t}function _e(e,t){let n=(t,n)=>{let r=_(n);r&&(e[t]=r)};return e._SunSize=t.SunSize,e._SunSizeConvergence=Math.trunc(t.SunSizeConvergence),e._AtmosphereLerpDuration=t.AtmosphereLerpDuration,e._AtmosphereLerp=t.AtmosphereLerp,e._AtmosphereNormalThickness=t.AtmosphereNormalThickness,e._AtmosphereDawnDuskThickness=t.AtmosphereDawnDuskThickness,n(`_SkyTint`,t.SkyTint),n(`_GroundColor`,t.GroundColor),e._Exposure=t.Exposure,e._NightStartHeight=t.NightStartHeight,e._NightEndHeight=t.NightEndHeight,e._SkyFadeStart=t.SkyFadeStart,e._SkyFadeEnd=t.SkyEndStart,e._stepSize=t.stepSize,n(`_FogDayColor`,t.FogDayColor),n(`_FogNightColor`,t.FogNightColor),e._FogDistance=t.FogDistance,n(`_MoonNightColor`,t.MoonNightColor),e._CloudFadeHeight=t.CloudFadeHeight,n(`_CloudTopColor`,t.TopClouds.DayColor),n(`_CloudTopNightColor`,t.TopClouds.NightColor),e._CloudTopAlphaCutoff=t.TopClouds.AlphaTreshold,e._CloudTopAlphaMax=t.TopClouds.AlphaMax,e._CloudTopColorBoost=t.TopClouds.ColorBoost,e._CloudTopOpacity=t.TopClouds.Opacity,e._CloudTopNormalEffect=t.TopClouds.NormalEffect,e._CloudTopBending=t.TopClouds.Bending,e._CloudTopSunScale=t.TopClouds.SunColorScale,e._CloudTopSunLerpScale=t.TopClouds.SunColorLerpScale,n(`_CloudTopSunColor`,t.TopClouds.SunColor),n(`_CloudColor`,t.BottomClouds.DayColor),n(`_CloudNightColor`,t.BottomClouds.NightColor),e._CloudAlphaCutoff=t.BottomClouds.AlphaTreshold,e._CloudAlphaMax=t.BottomClouds.AlphaMax,e._CloudColorBoost=t.BottomClouds.ColorBoost,e._CloudNormalEffect=t.BottomClouds.NormalEffect,e._CloudOpacity=t.BottomClouds.Opacity,e._CloudSpeed=t.BottomClouds.Speed*g,e._CloudDirection=t.BottomClouds.Direction,e._CloudBending=t.BottomClouds.Bending,e._CloudBlendSpeed=t.BottomClouds.BlendSpeed*g,e._CloudBlendScale=t.BottomClouds.BlendScale,e._CloudBlendLB=t.BottomClouds.BlendLB,e._CloudBlendUB=t.BottomClouds.BlendUB,e._CloudSunScale=t.TopClouds.SunColorScale,e._CloudSunLerpScale=t.BottomClouds.SunColorLerpScale,n(`_CloudSunColor`,t.BottomClouds.SunColor),e._CloudTopDiffuse=t.TopClouds.CloudsTextureFile,e._CloudTopNormal=t.TopClouds.CloudsNormalTextureFile,e._CloudTopDiffuse_ST=[t.TopClouds.TilingX,t.TopClouds.TilingY,t.TopClouds.OffsetX,t.TopClouds.OffsetY],e._CloudDiffuse=t.BottomClouds.CloudsTextureFile,e._CloudNormal=t.BottomClouds.CloudsNormalTextureFile,e._CloudDiffuse_ST=[t.BottomClouds.TilingX,t.BottomClouds.TilingY,t.BottomClouds.OffsetX,t.BottomClouds.OffsetY],e._StarTex=t.Stars.StarsTextureFile,e._StarTex_ST=[t.Stars.StarsTilingX,t.Stars.StarsTilingY,t.Stars.StarsOffsetX,t.Stars.StarsOffsetY],e._StarTwinkleTex=t.Stars.StarsTwinkleTextureFile,e._StarTwinkleTex_ST=[t.Stars.StarsTilingX,t.Stars.StarsTilingY,t.Stars.StarsOffsetX,t.Stars.StarsOffsetY],e._TwinkleTex=t.Stars.TwinkleTextureFile,e._TwinkleTex_ST=[t.Stars.TwinkleTilingX,t.Stars.TwinkleTilingY,t.Stars.StarsOffsetX,t.Stars.StarsOffsetY],e._MoonTex=t.Masser.MoonTextureFile,e._MoonTex_ST=[t.Masser.TilingX,t.Masser.TilingY,t.Masser.OffsetX,t.Masser.OffsetY],e._SecundaTex=t.Secunda.MoonTextureFile,e._SecundaTex_ST=[t.Secunda.TilingX,t.Secunda.TilingY,t.Secunda.OffsetX,t.Secunda.OffsetY],e._StarBending=t.Stars.StarBending,e._TwinkleBoost=t.Stars.TwinkleBoost,e._TwinkleSpeed=t.Stars.TwinkleSpeed*g,n(`_MoonColor`,t.Masser.MoonColor),e._MoonMinSize=t.Masser.MinSize,e._MoonMaxSize=t.Masser.MaxSize,e._MoonSemiMinAxis=t.Masser.SemiMinAxis,e._MoonSemiMajAxis=t.Masser.SemiMajAxis,e._MoonPhaseOption=t.Masser.AutoPhase,e._MoonSpinOption=t.Masser.Spin,e._MasserTidalAngle=[...t.Masser.TidalAngle],e._MoonSpinSpeed=t.Masser.SpinSpeed.map(e=>e*g),n(`_SecundaColor`,t.Secunda.MoonColor),e._SecundaMinSize=t.Secunda.MinSize,e._SecundaMaxSize=t.Secunda.MaxSize,e._SecundaSemiMinAxis=t.Secunda.SemiMinAxis,e._SecundaSemiMajAxis=t.Secunda.SemiMajAxis,e._SecundaSpinOption=t.Secunda.Spin,e._SecundaTidalAngle=[...t.Secunda.TidalAngle],e._SecundaSpinSpeed=[...t.Secunda.SpinSpeed],e}var E=Object.freeze([`_CloudTopDiffuse`,`_CloudTopNormal`,`_CloudDiffuse`,`_CloudNormal`,`_StarTex`,`_StarTwinkleTex`,`_TwinkleTex`,`_MoonTex`,`_SecundaTex`]),ve=Object.freeze({CdMSunny:{filter:`point`,mips:!0,srgb:!0},CdMSunny2:{filter:`point`,mips:!0,srgb:!0},CdMCloudsNormal:{filter:`bilinear`,mips:!1,srgb:!1,normal:!0},CdMCloudy:{filter:`point`,mips:!0,srgb:!0},CdMRain:{filter:`point`,mips:!0,srgb:!0},CdMOvercast2:{filter:`point`,mips:!0,srgb:!0},CdMThunder:{filter:`point`,mips:!0,srgb:!0},CdMSnow:{filter:`point`,mips:!0,srgb:!0},VanillaStars:{filter:`bilinear`,mips:!0,srgb:!0},VanillaStarsTwinkleMask:{filter:`point`,mips:!0,srgb:!0},NLstarsHighlight:{filter:`point`,mips:!0,srgb:!0},DefaultStars:{filter:`bilinear`,mips:!1,srgb:!0},DefaultStarsTwinkleMask:{filter:`point`,mips:!1,srgb:!1},DefaultStarsTwinkleNoise:{filter:`point`,mips:!0,srgb:!0},NLStarsBlack:{filter:`bilinear`,mips:!0,srgb:!0},NLStarsThiefTwinkleMask:{filter:`point`,mips:!0,srgb:!0},PixelMars:{filter:`point`,mips:!1,srgb:!0},PixelEnceladus:{filter:`point`,mips:!0,srgb:!0},PixelSnow:{filter:`point`,mips:!1,srgb:!0}}),ye=Object.freeze({_CloudTopDiffuse:[0,0,0,255],_CloudTopNormal:[128,128,255,128],_CloudDiffuse:[0,0,0,255],_CloudNormal:[128,128,255,128],_StarTex:[0,0,0,255],_StarTwinkleTex:[0,0,0,255],_TwinkleTex:[0,0,0,255],_MoonTex:[255,255,255,255],_SecundaTex:[255,255,255,255]}),D=Object.freeze({None:0,Dawn:1,DawnEnd:2,Morning:3,Midday:4,Dusk:5,DuskEnd:6,Evening:7,Night:8});function be(e){return e>=4&&e<6?D.Dawn:e===6?D.DawnEnd:e>=16&&e<18?D.Dusk:e===18?D.DuskEnd:e>=0&&e<4?D.Night:e>=7&&e<12?D.Morning:e>=12&&e<16?D.Midday:e>=19?D.Evening:D.None}function xe(e){return+(e===D.Evening||e===D.Night)}function Se(e){return e===D.DawnEnd||e===D.Dusk||e===D.Morning||e===D.Midday}var O=Object.freeze({[d.New]:180,[d.OneWax]:135,[d.HalfWax]:90,[d.ThreeWax]:45,[d.Full]:0,[d.ThreeWane]:-45,[d.HalfWane]:-90,[d.OneWane]:-135});function Ce(e){switch(e){case d.Full:return 1;case d.New:return 1;case d.ThreeWane:return 5;case d.HalfWane:return 5;case d.OneWane:return 5;case d.OneWax:return 6;case d.HalfWax:return 6;case d.ThreeWax:return 3;default:return 1}}function we(e){return e===0||e===16?0:e<=5?e-1:e<=10?e-6:e<=15?e-11:e<=22?e-17:e<=28?e-23:e<=31?e-29:0}function Te(e){switch(e){case d.New:return d.OneWax;case d.OneWax:return d.HalfWax;case d.HalfWax:return d.ThreeWax;case d.ThreeWax:return d.Full;case d.Full:return d.ThreeWane;case d.ThreeWane:return d.HalfWane;case d.HalfWane:return d.OneWane;case d.OneWane:return d.New;default:return d.None}}function Ee(e,t,n){let r=t-e;return r>180?r-=360:r<-180&&(r+=360),e+n*r}function k(e,t){let n=f(e,{masser:t}),r=86400,i=e.hour*3600+e.minute*60+Math.trunc(e.second),a=Ce(n),o=(u(e)+e.year*12*30+(t?3:-1))%32,s=we(o),c=a*r,l=(s*r+i)/c,d=0,p=O[n],m=O[Te(n)];return p!==void 0&&m!==void 0&&(d=Ee(p,m,l)),{phase:n,progress:l,interpolatedX:d,moonRatio:o}}function De(e,t){let n=725e-7,r=e.interpolatedX+180,i=t.interpolatedX+180;e.phase===d.OneWane?r+=15*e.progress:e.phase===d.New&&(r-=5),t.phase===d.OneWane?i+=20*t.progress:t.phase===d.New&&(i-=5);let a=Math.PI/180,o=-20*Math.sin(a*e.interpolatedX),s=-30*Math.sin(a*t.interpolatedX);return e.phase===d.OneWane&&(o+=15*e.progress),t.phase===d.OneWane&&(s+=20*t.progress),{_MoonOrbitAngle:[270,90,o,0],_MoonOrbitSpeed:n,_MoonOrbitOffset:r,_SecundaOrbitAngle:[270,90,s,0],_SecundaOrbitSpeed:n,_SecundaOrbitOffset:i,_MoonPhase:[e.interpolatedX,0,0,0],_SecundaPhase:[t.interpolatedX,0,0,0]}}function Oe(e,t){let n=k(t,!0),r=k(t,!1);return Object.assign(e,De(n,r)),{masser:n,secunda:r}}var A=e=>{let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]},ke=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],j=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2];function Ae(e,t){let[n,r,i]=t,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i),d=[s*l,-s*u,c],f=[a*u+o*c*l,a*l-o*c*u,-o*s],p=[o*u-a*c*l,o*l+a*c*u,a*s];return[j(d,e),j(f,e),j(p,e)]}function je(e,t){return A([e[0]*Math.cos(t),0,e[1]*Math.sin(t)])}function Me(e,t,n){let r=Math.PI/180;return Ae(je(t,n),[e[0]*r,e[1]*r,e[2]*r])}function Ne(e,t,n){let r=t*Math.PI/180,i=Math.cos(r),a=Math.sin(r),o=1-i,[s,c,l]=n,u=[i+s*s*o,s*c*o-l*a,s*l*o+c*a],d=[c*s*o+l*a,i+c*c*o,c*l*o-s*a],f=[l*s*o-c*a,l*c*o+s*a,i+l*l*o];return[j(u,e),j(d,e),j(f,e)]}function Pe(e,t,n=e._WorldTime){let r=n*e[`_${t}OrbitSpeed`],i=[e[`_${t}SemiMajAxis`],e[`_${t}SemiMinAxis`]],a=e[`_${t}OrbitAngle`],o=Me(a,i,r),s=A(ke(o,Me(a,i,r-1)));return A(Ne(o,e[`_${t}OrbitOffset`],s))}function Fe(e){return(e%1440+1440)%1440*60}function Ie(e){let t=(Math.floor((e%1440+1440)%1440)-360)/720;return[Math.cos(Math.PI*t),Math.sin(Math.PI*t),0]}function Le(e){return(Math.floor((e%1440+1440)%1440)-360)/720}function Re(e,t,n=1){let r=Math.max(0,Math.min(1,Le(e))),i=p*ee(t,r)*n;return[v(m[0])*i,v(m[1])*i,v(m[2])*i]}function ze(e,t,n){return n=y(n),n=-2*n*n*n+3*n*n,t*n+e*(1-n)}function Be(e,t,n){let r=_(e.FogDayColor);if(!r)return null;let i=ze(t,0,n);i=y(i/.66);let a=y(i*i);return[r[0]*(1-a),r[1]*(1-a),r[2]*(1-a)]}var Ve=1/3,He=class{constructor(e=Math.random,{flashDuration:t=.2,timeScale:n=1}={}){this.rng=e,this.flashDuration=t,this.timeScale=n,this.light={x:0,y:0,z:0,range:0,color:[1,1,1],intensity:0},this.enabled=!1,this._routines=[]}_range(e,t){return e+this.rng()*(t-e)}startFlash(e){if(!e)return!1;if(this.rng()<.5/this.timeScale){if(this.rng()<.33/this.timeScale){let t=this.flashDuration*this.timeScale/2;this._routines.push({t:0,steps:[[`on`,t],[`gap`,.1*this.timeScale],[`on`,t]],step:-1,playerPos:[...e]})}else this._routines.push({t:0,steps:[[`on`,this.flashDuration*this.timeScale]],step:-1,playerPos:[...e]});return!0}return!1}_flashOnce(e){let t=this.light;t.color=[this._range(.8,1),this._range(.8,1),this._range(.8,1)],t.intensity=this._range(.5,1.5),t.range=this._range(500,1e3),t.x=e[0]+this._range(-10,10),t.y=e[1]+this._range(20,40),t.z=e[2]+this._range(-10,10),this.enabled=!0}tick(e,t=null){this._livePos=t;for(let t of this._routines)if(t.step===-1)t.step=0,t.t=0,this._enter(t);else for(t.t+=e;t.step<t.steps.length&&t.t>=t.steps[t.step][1];)t.t-=t.steps[t.step][1],t.steps[t.step][0]===`on`&&(this.enabled=!1),t.step++,t.step<t.steps.length&&this._enter(t);if(this._routines=this._routines.filter(e=>e.step<e.steps.length),!this.enabled)return null;let n=this.light;return{x:n.x,y:n.y,z:n.z,range:n.range,color:[n.color[0]*n.intensity,n.color[1]*n.intensity,n.color[2]*n.intensity]}}_enter(e){e.steps[e.step][0]===`on`&&this._flashOnce(this._livePos??e.playerPos)}stopAll(){this._routines.length=0,this.enabled=!1}};function Ue(e=Math.random){return e()*360}function We({MinParticleSize:e=100,MaxParticleSize:t=300,MaxParticles:n=20}={}){return{minParticleSize:e/1e5,maxParticleSize:t/1e5,maxParticles:Math.trunc(n*1e3)}}var Ge=Object.freeze([`_SkyTint`,`_GroundColor`,`_FogColor`,`_FogDayColor`,`_FogNightColor`,`_MoonNightColor`,`_CloudTopColor`,`_CloudTopNightColor`,`_CloudTopSunColor`,`_CloudColor`,`_CloudNightColor`,`_CloudSunColor`,`_MoonColor`,`_SecundaColor`]),Ke=new Set([`_SkyTint`,`_GroundColor`,`_FogColor`,`_FogDayColor`,`_FogNightColor`,`_CloudTopColor`,`_CloudTopNightColor`,`_CloudTopSunColor`,`_CloudColor`,`_CloudNightColor`,`_CloudSunColor`]),qe=new Set([`_MoonNightColor`,`_MoonColor`,`_SecundaColor`]),Je=new Set([`_MoonOrbitAngle`,`_SecundaOrbitAngle`]),Ye=new Set([`_MoonTidalAngle`,`_SecundaTidalAngle`,`_MoonSpinSpeed`,`_SecundaSpinSpeed`,`_MoonPhase`,`_SecundaPhase`]),Xe=Object.freeze(`_Exposure._SunSize._SunSizeConvergence._AtmosphereLerpDuration._AtmosphereNormalThickness._AtmosphereDawnDuskThickness._AtmosphereLerp._NightStartHeight._NightEndHeight._SkyFadeStart._SkyFadeEnd._stepSize._FogDistance._WorldTime._CloudFadeHeight._CloudTopNormalEffect._CloudTopOpacity._CloudTopAlphaMax._CloudTopAlphaCutoff._CloudTopBending._CloudTopSunScale._CloudTopSunLerpScale._CloudSpeed._CloudColorBoost._CloudBlendSpeed._CloudNormalEffect._CloudOpacity._CloudAlphaMax._CloudAlphaCutoff._CloudBending._CloudDirection._CloudBlendScale._CloudBlendLB._CloudBlendUB._CloudNormalSpeed._CloudSunScale._CloudSunLerpScale._StarBending._TwinkleBoost._TwinkleSpeed._MoonMaxSize._MoonMinSize._MoonOrbitSpeed._MoonOrbitOffset._MoonSemiMajAxis._MoonSemiMinAxis._SecundaMaxSize._SecundaMinSize._SecundaOrbitSpeed._SecundaOrbitOffset._SecundaSemiMajAxis._SecundaSemiMinAxis`.split(`.`)),Ze=E.map(e=>e+`_ST`),Qe=Object.freeze([`uYaw`,`uPitch`,`uTanHalfFov`,`uAspect`,`uBandDither`,`uDread`,`uBrass`,`uHazeSky`,`_WorldSpaceLightPos0`,`_LightColor0`,`_CloudTopColorBoost`,...Xe,...Ge,...Je,...Ye,...E,...Ze]),$e=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vNdc;
void main() { vNdc = aPos; gl_Position = vec4(aPos, 1.0, 1.0); }`,et=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vNdc;
out vec4 outColor;

// the host's view (the same ray the enhanced sky builds)
uniform float uYaw, uPitch, uTanHalfFov, uAspect;
uniform float uBandDither;  // PS3: 1 = the mod's colour reduction gets an ordered dither; 0 = its raw ceil, 1:1
uniform float uDread;       // EVENT1: the live event's grade over the encoded dome, 0 = none
uniform float uBrass;       // AUDIT SD III (V8): the brass air's, 0 = none
${te}
${ne}
${n}
// Unity's per-frame light globals for the skybox pass
uniform vec3 _WorldSpaceLightPos0;   // toward the sun (SunlightManager's rotation, unclamped)
uniform vec3 _LightColor0;           // SunLight colour x intensity, linear
// the host's fog over the dome (post-process fog with excludeSkybox false)

// ── Properties, as the shader declares them ──────────────────────
uniform float _Exposure;
uniform vec3 _GroundColor;
uniform float _SunSize;
uniform float _SunSizeConvergence;
uniform vec3 _SkyTint;
uniform float _AtmosphereLerpDuration;
uniform float _AtmosphereNormalThickness;
uniform float _AtmosphereLerp;
uniform float _AtmosphereDawnDuskThickness;
uniform float _NightStartHeight, _NightEndHeight;
uniform float _SkyFadeStart, _SkyFadeEnd;
uniform float _stepSize;

uniform vec3 _FogColor;
uniform vec3 _FogDayColor;
uniform vec3 _FogNightColor;
uniform float _FogDistance;
uniform vec4 _MoonNightColor;

uniform float _WorldTime;

uniform float _CloudFadeHeight;

uniform sampler2D _CloudTopDiffuse, _CloudTopNormal;
uniform vec4 _CloudTopDiffuse_ST, _CloudTopNormal_ST;
uniform vec3 _CloudTopColorBoost, _CloudTopColor, _CloudTopNightColor;   // QUIRK: float3 fed by a float - stays zero, the boost inert (the readme's "broken")
uniform float _CloudTopNormalEffect, _CloudTopOpacity;
uniform float _CloudTopAlphaMax, _CloudTopAlphaCutoff;
uniform float _CloudTopBending, _CloudTopSunScale, _CloudTopSunLerpScale;
uniform vec3 _CloudTopSunColor;

uniform sampler2D _CloudDiffuse, _CloudNormal;
uniform vec4 _CloudDiffuse_ST, _CloudNormal_ST;
uniform float _CloudSpeed, _CloudColorBoost, _CloudBlendSpeed;
uniform vec3 _CloudColor, _CloudNightColor;
uniform float _CloudNormalEffect, _CloudOpacity;
uniform float _CloudAlphaMax, _CloudAlphaCutoff;
uniform float _CloudBending;
uniform float _CloudDirection, _CloudBlendScale, _CloudBlendLB, _CloudBlendUB, _CloudNormalSpeed;
uniform float _CloudSunScale, _CloudSunLerpScale;
uniform vec3 _CloudSunColor;

uniform sampler2D _StarTex, _StarTwinkleTex, _TwinkleTex;
uniform vec4 _StarTex_ST, _StarTwinkleTex_ST, _TwinkleTex_ST;
uniform float _StarBending;
uniform float _TwinkleBoost, _TwinkleSpeed;

uniform sampler2D _MoonTex;
uniform vec4 _MoonTex_ST;
uniform vec4 _MoonColor;
uniform vec4 _MoonOrbitAngle;
uniform float _MoonMaxSize, _MoonMinSize;
uniform float _MoonOrbitSpeed, _MoonOrbitOffset, _MoonSemiMajAxis, _MoonSemiMinAxis;
uniform vec3 _MoonSpinSpeed, _MoonTidalAngle;
uniform vec3 _MoonPhase;

uniform sampler2D _SecundaTex;
uniform vec4 _SecundaTex_ST;
uniform vec4 _SecundaColor;
uniform vec4 _SecundaOrbitAngle;
uniform float _SecundaMaxSize, _SecundaMinSize;
uniform float _SecundaOrbitSpeed, _SecundaOrbitOffset, _SecundaSemiMajAxis, _SecundaSemiMinAxis;
uniform vec3 _SecundaSpinSpeed, _SecundaTidalAngle;
uniform vec3 _SecundaPhase;

// ── HLSL intrinsics ──────────────────────────────────────────────
float saturate(float x) { return clamp(x, 0.0, 1.0); }
vec3 saturate(vec3 x) { return clamp(x, 0.0, 1.0); }
// HLSL smoothstep: saturate((x - a) / (b - a)), then the cubic
float hsmoothstep(float a, float b, float x) { float t = saturate((x - a) / (b - a)); return t * t * (3.0 - 2.0 * t); }
#define UNITY_PI 3.14159265359
#define UNITY_TWO_PI 6.28318530718
float radiansOf(float deg) { return deg * 0.01745329252; }

// UnityCG UnpackNormal, the desktop (DXT5nm-style) arm: x rides R * A.
vec3 UnpackNormal(vec4 packednormal) {
  packednormal.x *= packednormal.w;
  vec3 n;
  n.xy = packednormal.xy * 2.0 - 1.0;
  n.z = sqrt(1.0 - saturate(dot(n.xy, n.xy)));
  return n;
}
// UnityStandardUtils BlendNormals
vec3 BlendNormals(vec3 n1, vec3 n2) { return normalize(vec3(n1.xy + n2.xy, n1.z * n2.z)); }

// ── Includes/MoonFunctions.cginc ─────────────────────────────────
// float3x3 written in rows; mul(rotMat, position) = rows dot position
vec3 RotateWorldPosition(vec3 position, vec3 axis) {
  vec3 rot = axis;
  vec3 r0 = vec3(cos(rot.y) * cos(rot.z), -cos(rot.y) * sin(rot.z), sin(rot.y));
  vec3 r1 = vec3((cos(rot.x) * sin(rot.z)) + (sin(rot.x) * sin(rot.y) * cos(rot.z)), (cos(rot.x) * cos(rot.z)) - (sin(rot.x) * sin(rot.y) * sin(rot.z)), -sin(rot.x) * cos(rot.y));
  vec3 r2 = vec3((sin(rot.x) * sin(rot.z)) - (cos(rot.x) * sin(rot.y) * cos(rot.z)), (sin(rot.x) * cos(rot.z)) + (cos(rot.x) * sin(rot.y) * sin(rot.z)), cos(rot.x) * cos(rot.y));
  return vec3(dot(r0, position), dot(r1, position), dot(r2, position));
}
vec3 ElipsePosition(vec2 MajMinAxis, float angle) {
  vec3 orbitPos;
  orbitPos.x = (MajMinAxis.x * cos(angle));
  orbitPos.y = 0.0;
  orbitPos.z = (MajMinAxis.y * sin(angle));
  return normalize(orbitPos);
}
vec3 GetOrbitPosition(vec3 orbitOffsetAngles, vec2 MajMinAxis, float angle) {
  vec3 p = ElipsePosition(MajMinAxis, angle);
  p = RotateWorldPosition(p, vec3(radiansOf(orbitOffsetAngles.x), radiansOf(orbitOffsetAngles.y), radiansOf(orbitOffsetAngles.z)));
  return p;
}
float GetMoonDistance(float Min, float Max, vec2 MajMinAxis, float angle) {
  vec3 pos = ElipsePosition(MajMinAxis, angle);
  float lerpFactor = abs(dot(pos, vec3(0.0, 0.0, 1.0)));
  float dist = mix(Min, Max, hsmoothstep(0.0, 1.0, lerpFactor));
  return dist;
}
float SphereIntersect(vec3 rayOrigin, vec3 rayDirection, vec3 spherePos, float sphereRadius) {
  vec3 originToCenter = rayOrigin - spherePos;
  float b = dot(originToCenter, rayDirection);
  float c = dot(originToCenter, originToCenter) - sphereRadius * sphereRadius;
  float h = b * b - c;
  if (h < 0.0) return -1.0;
  h = sqrt(h);
  return -b - h;
}
vec3 RotateArbitraryAxis(vec3 v, float angle, vec3 axis) {
  float rads = radiansOf(angle);
  vec3 r0 = vec3(cos(rads) + dot(axis.x, axis.x) * (1.0 - cos(rads)), axis.x * axis.y * (1.0 - cos(rads)) - axis.z * sin(rads), axis.x * axis.z * (1.0 - cos(rads)) + axis.y * sin(rads));
  vec3 r1 = vec3(axis.y * axis.x * (1.0 - cos(rads)) + axis.z * sin(rads), cos(rads) + dot(axis.y, axis.y) * (1.0 - cos(rads)), axis.y * axis.z * (1.0 - cos(rads)) - axis.x * sin(rads));
  vec3 r2 = vec3(axis.z * axis.x * (1.0 - cos(rads)) - axis.y * sin(rads), axis.z * axis.y * (1.0 - cos(rads)) + axis.x * sin(rads), cos(rads) + dot(axis.z, axis.z) * (1.0 - cos(rads)));
  return vec3(dot(r0, v), dot(r1, v), dot(r2, v));
}

// ── Includes/Scattering.cginc (linear colour space arm) ──────────
const vec3 kDefaultScatteringWavelength = vec3(.65, .57, .475);
const vec3 kVariableRangeForScatteringWavelength = vec3(.15, .15, .15);
#define OUTER_RADIUS 1.025
const float kOuterRadius = OUTER_RADIUS;
const float kOuterRadius2 = OUTER_RADIUS * OUTER_RADIUS;
const float kInnerRadius = 1.0;
const float kInnerRadius2 = 1.0;
const float kCameraHeight = 0.0001;
#define kMIE 0.0010
#define kSUN_BRIGHTNESS 20.0
#define kMAX_SCATTER 50.0
const float kHDSundiskIntensityFactor = 15.0;
const float kSimpleSundiskIntensityFactor = 27.0;
const float kSunScale = 400.0 * kSUN_BRIGHTNESS;
const float kKmESun = kMIE * kSUN_BRIGHTNESS;
const float kKm4PI = kMIE * 4.0 * 3.14159265;
const float kScale = 1.0 / (OUTER_RADIUS - 1.0);
const float kScaleDepth = 0.25;
const float kScaleOverScaleDepth = (1.0 / (OUTER_RADIUS - 1.0)) / 0.25;
const float kSamples = 2.0;
#define MIE_G (-0.990)
#define MIE_G2 0.9801
#define SKY_GROUND_THRESHOLD 0.01

float getRayleighPhase(float eyeCos2) { return 0.75 + 0.75 * eyeCos2; }
float getRayleighPhase(vec3 light, vec3 ray) { float eyeCos = dot(light, ray); return getRayleighPhase(eyeCos * eyeCos); }
float scale(float inCos) {
  float x = 1.0 - inCos;
  return 0.25 * exp(-0.00287 + x * (0.459 + x * (3.83 + x * (-6.80 + x * 5.25))));
}
float getMiePhase(float eyeCos, float eyeCos2, float SunSize) {
  float temp = 1.0 + MIE_G2 - 2.0 * MIE_G * eyeCos;
  temp = pow(temp, pow(SunSize, 0.65) * 10.0);
  temp = max(temp, 1.0e-4);
  temp = 1.5 * ((1.0 - MIE_G2) / (2.0 + MIE_G2)) * (1.0 + eyeCos2) / temp;
  return temp;
}
// SKYBOX_SUNDISK_HQ
float calcSunAttenuation(vec3 lightPos, vec3 ray, float SunSize, float SunSizeConvergence) {
  float focusedEyeCos = pow(saturate(dot(lightPos, ray)), SunSizeConvergence);
  return getMiePhase(-focusedEyeCos, focusedEyeCos * focusedEyeCos, SunSize);
}

float Remap(float In, vec2 InMinMax, vec2 OutMinMax) {
  return OutMinMax.x + (In - InMinMax.x) * (OutMinMax.y - OutMinMax.x) / (InMinMax.y - InMinMax.x);
}

// ── vert, per pixel ──────────────────────────────────────────────
struct V2F { vec3 vertex; vec3 groundColor; vec3 skyColor; vec3 sunColor; vec3 fogColor; };

V2F vert(vec3 eyeRay) {
  V2F OUT;
  vec3 normalSunPos = normalize(_WorldSpaceLightPos0.xyz);
  float lerpScale = saturate(hsmoothstep(-_AtmosphereLerpDuration, 0.0, -normalSunPos.y) / _AtmosphereLerp);
  float _AtmosphereThickness = mix(_AtmosphereNormalThickness, _AtmosphereDawnDuskThickness, lerpScale);
  float kRAYLEIGH = mix(0.0, 0.0025, pow(_AtmosphereThickness, 2.5));

  vec3 tintedSky = mix(_SkyTint, vec3(1.0, 1.0, 1.0), saturate(sqrt(lerpScale)));
  // kSkyTintInGammaSpace = COLOR_2_GAMMA(tintedSky) is computed and unused

  vec3 kScatteringWavelength = mix(
    kDefaultScatteringWavelength - kVariableRangeForScatteringWavelength,
    kDefaultScatteringWavelength + kVariableRangeForScatteringWavelength,
    vec3(1.0, 1.0, 1.0) - tintedSky);
  vec3 kInvWavelength = 1.0 / pow(kScatteringWavelength, vec3(4.0));

  float kKrESun = kRAYLEIGH * kSUN_BRIGHTNESS;
  float kKr4PI = kRAYLEIGH * 4.0 * 3.14159265;

  vec3 cameraPos = vec3(0.0, kInnerRadius + kCameraHeight, 0.0);

  float far = 0.0;
  vec3 cIn, cOut;

  if (eyeRay.y >= 0.0) {
    far = 0.5 * (sqrt(kOuterRadius2 + kInnerRadius2 * eyeRay.y * eyeRay.y - kInnerRadius2) - kInnerRadius * eyeRay.y);
    float height = kInnerRadius + kCameraHeight;
    float depth = exp(kScaleOverScaleDepth * (-kCameraHeight));
    float startAngle = dot(eyeRay, cameraPos) / height;
    float startOffset = depth * scale(startAngle);

    float sampleLength = far / kSamples;
    float scaledLength = sampleLength * kScale;
    vec3 sampleRay = eyeRay * sampleLength;
    vec3 samplePoint = cameraPos + sampleRay * 0.5;

    vec3 frontColor = vec3(0.0, 0.0, 0.0);
    {
      float height2 = length(samplePoint);
      float depth2 = exp(kScaleOverScaleDepth * (kInnerRadius - height2));
      float lightAngle = dot(_WorldSpaceLightPos0.xyz, samplePoint) / height2;
      float cameraAngle = dot(eyeRay, samplePoint) / height2;
      float scatter = (startOffset + depth2 * (scale(lightAngle) - scale(cameraAngle)));
      vec3 attenuate = exp(-clamp(scatter, 0.0, kMAX_SCATTER) * (kInvWavelength * kKr4PI + kKm4PI));
      frontColor += attenuate * (depth2 * scaledLength);
      samplePoint += sampleRay;
    }
    {
      float height2 = length(samplePoint);
      float depth2 = exp(kScaleOverScaleDepth * (kInnerRadius - height2));
      float lightAngle = dot(_WorldSpaceLightPos0.xyz, samplePoint) / height2;
      float cameraAngle = dot(eyeRay, samplePoint) / height2;
      float scatter = (startOffset + depth2 * (scale(lightAngle) - scale(cameraAngle)));
      vec3 attenuate = exp(-clamp(scatter, 0.0, kMAX_SCATTER) * (kInvWavelength * kKr4PI + kKm4PI));
      frontColor += attenuate * (depth2 * scaledLength);
      samplePoint += sampleRay;
    }
    cIn = frontColor * (kInvWavelength * kKrESun);
    cOut = frontColor * kKmESun;
  } else {
    far = (-kCameraHeight) / (min(-0.001, eyeRay.y));
    vec3 pos = cameraPos + far * eyeRay;
    float depth = exp((-kCameraHeight) * (1.0 / kScaleDepth));
    float cameraAngle = dot(-eyeRay, pos);
    float lightAngle = dot(_WorldSpaceLightPos0.xyz, pos);
    float cameraScale = scale(cameraAngle);
    float lightScale = scale(lightAngle);
    float cameraOffset = depth * cameraScale;
    float temp = (lightScale + cameraScale);

    float sampleLength = far / kSamples;
    float scaledLength = .9 * sampleLength * kScale;
    vec3 sampleRay = 1.5 * eyeRay * sampleLength;
    vec3 samplePoint = cameraPos + sampleRay * 0.5;

    vec3 frontColor = vec3(0.0, 0.0, 0.0);
    vec3 attenuate;
    {
      float height2 = length(samplePoint);
      float depth2 = exp(kScaleOverScaleDepth * (kInnerRadius - height2));
      float scatter = depth2 * temp - cameraOffset;
      attenuate = exp(-clamp(scatter, 0.0, kMAX_SCATTER) * (kInvWavelength * kKr4PI + kKm4PI));
      frontColor += attenuate * (depth2 * scaledLength);
      samplePoint += sampleRay;
    }
    cIn = frontColor * (kInvWavelength * kKrESun + kKmESun);
    cOut = clamp(attenuate, 0.0, 1.0);
  }

  OUT.vertex = -eyeRay;
  OUT.groundColor = _FogColor;
  OUT.fogColor = (cIn * .1) + _FogColor;
  OUT.skyColor = _Exposure * (cIn * getRayleighPhase(_WorldSpaceLightPos0.xyz, -eyeRay));

  float lightColorIntensity = clamp(length(_LightColor0.xyz), 0.25, 1.0);
  OUT.sunColor = kHDSundiskIntensityFactor * saturate(cOut) * _LightColor0.xyz / lightColorIntensity;
  return OUT;
}

// ── the mesh's vertex rows below the horizon (translation 1) ────
#define MESH_ROW 0.0625
vec3 rayAtHeight(vec3 dir, float y) {
  float h = sqrt(max(1.0 - y * y, 0.0));
  float l = length(dir.xz);
  vec2 xz = l > 1e-6 ? dir.xz / l * h : vec2(h, 0.0);
  return vec3(xz.x, y, xz.y);
}
V2F vertAsMesh(vec3 dir) {
  if (dir.y >= 0.0) return vert(dir);
  float t = -dir.y / MESH_ROW;
  float rowHi = floor(t);
  float f = t - rowHi;
  V2F a = vert(rayAtHeight(dir, -rowHi * MESH_ROW));          // the row above the ray (y = 0 is the sky arm)
  V2F b = vert(rayAtHeight(dir, -(rowHi + 1.0) * MESH_ROW));  // the row below
  V2F o;
  o.vertex = -dir;
  o.groundColor = mix(a.groundColor, b.groundColor, f);
  o.skyColor = mix(a.skyColor, b.skyColor, f);
  o.sunColor = mix(a.sunColor, b.sunColor, f);
  o.fogColor = mix(a.fogColor, b.fogColor, f);
  return o;
}

// ── frag ─────────────────────────────────────────────────────────
float linearToSrgb(float c) { return c <= 0.0031308 ? c * 12.92 : 1.055 * pow(c, 1.0 / 2.4) - 0.055; }

${r}
void main() {
  // the host's ray: the enhanced sky's own construction, so both passes
  // agree with the same yaw and pitch
  vec3 ray0 = normalize(vec3(vNdc.x * uTanHalfFov * uAspect, vNdc.y * uTanHalfFov, 1.0));
  float cp = cos(uPitch), sp = sin(uPitch);
  vec3 r1 = vec3(ray0.x, ray0.y * cp + ray0.z * sp, -ray0.y * sp + ray0.z * cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  vec3 worldPos = normalize(vec3(r1.x * cy + r1.z * sy, r1.y, -r1.x * sy + r1.z * cy));
  vec3 dir = worldPos;   // PS3's dither names a world-fixed cell off it below

  V2F IN = vertAsMesh(worldPos);

  vec4 col = vec4(0.0, 0.0, 0.0, 0.0);

  vec3 normWorldPos = normalize(worldPos);

  float dotWorldPos = dot(normWorldPos, vec3(0.0, 1.0, 0.0));
  float horizonValue = 1.0 - saturate(Remap(dotWorldPos, vec2(_SkyFadeStart, _SkyFadeEnd), vec2(0.0, 1.0)));

  vec3 sunPos = _WorldSpaceLightPos0.xyz;
  vec3 normSunWorldPos = normalize(sunPos);
  float lerpScale;

  if (normSunWorldPos.y >= -0.333) {
    if (normSunWorldPos.y <= 0.333) {
      col.rgb = mix(col.rgb, vec3(0.2), 0.5);   // (0.2, 0.2, 0.2) is a comma expression: the scalar 0.2
    }
  }
  float sunDotUp = dot(sunPos, vec3(0.0, 1.0, 0.0));
  float night = saturate(Remap(sunDotUp, vec2(_NightStartHeight, _NightEndHeight), vec2(0.0, 1.0)));
  float night_clamp = clamp(night, 0.0, 0.5);
  float day = saturate(Remap(sunDotUp, vec2(_NightEndHeight, _NightStartHeight), vec2(0.0, 1.0)));
  float day_clamp = clamp(day, 0.0, 0.6);

  // Moons
  float orbitAngle = _WorldTime * _MoonOrbitSpeed;
  float SecundaOrbitAngle = _WorldTime * _SecundaOrbitSpeed;

  vec2 MajMinAxis = vec2(_MoonSemiMajAxis, _MoonSemiMinAxis);
  vec2 SecundaMajMinAxis = vec2(_SecundaSemiMajAxis, _SecundaSemiMinAxis);

  vec3 currentMoonPos = GetOrbitPosition(_MoonOrbitAngle.xyz, MajMinAxis, orbitAngle);
  vec3 SecundaCurrentMoonPos = GetOrbitPosition(_SecundaOrbitAngle.xyz, SecundaMajMinAxis, SecundaOrbitAngle);

  vec3 prevMoonPos = GetOrbitPosition(_MoonOrbitAngle.xyz, MajMinAxis, orbitAngle - 1.0);
  vec3 moonUp = normalize(cross(currentMoonPos, prevMoonPos));
  vec3 SecundaPrevMoonPos = GetOrbitPosition(_SecundaOrbitAngle.xyz, SecundaMajMinAxis, SecundaOrbitAngle - 1.0);
  vec3 SecundaMoonUp = normalize(cross(SecundaCurrentMoonPos, SecundaPrevMoonPos));

  currentMoonPos = RotateArbitraryAxis(currentMoonPos, _MoonOrbitOffset, moonUp);
  SecundaCurrentMoonPos = RotateArbitraryAxis(SecundaCurrentMoonPos, _SecundaOrbitOffset, SecundaMoonUp);

  float radius = GetMoonDistance(_MoonMinSize, _MoonMaxSize, MajMinAxis, orbitAngle);
  float sphere = SphereIntersect(vec3(0.0, 0.0, 0.0), normWorldPos, currentMoonPos, radius);
  float SecundaRadius = GetMoonDistance(_SecundaMinSize, _SecundaMaxSize, SecundaMajMinAxis, SecundaOrbitAngle);
  float SecundaSphere = SphereIntersect(vec3(0.0, 0.0, 0.0), normWorldPos, SecundaCurrentMoonPos, SecundaRadius);

  vec3 moonFragPos = normWorldPos * sphere + vec3(0.0, 0.0, 0.0);
  vec3 moonFragNormal = normalize(moonFragPos - currentMoonPos);
  vec3 SecundaMoonFragPos = normWorldPos * SecundaSphere + vec3(0.0, 0.0, 0.0);
  vec3 SecundaMoonFragNormal = normalize(SecundaMoonFragPos - SecundaCurrentMoonPos);

  vec3 moonForward = normalize(-currentMoonPos);
  vec3 moonTangent = cross(moonForward, moonUp);
  vec3 SecundaMoonForward = normalize(-SecundaCurrentMoonPos);
  vec3 SecundaMoonTangent = cross(SecundaMoonForward, SecundaMoonUp);

  // float3x3 worldToObject = float3x3(moonTangent, moonUp, moonForward): rows
  vec3 phaseNormal = vec3(dot(moonTangent, moonFragNormal), dot(moonUp, moonFragNormal), dot(moonForward, moonFragNormal));
  vec3 SecundaPhaseNormal = vec3(dot(SecundaMoonTangent, SecundaMoonFragNormal), dot(SecundaMoonUp, SecundaMoonFragNormal), dot(SecundaMoonForward, SecundaMoonFragNormal));

  float NDotL = dot(sunPos, moonFragNormal);
  float SecundaNDotL = dot(sunPos, SecundaMoonFragNormal);

  float moonBlocking = max(sphere * saturate(NDotL), SecundaSphere * saturate(SecundaNDotL));

  // Start of Unity code (SKYBOX_SUNDISK_HQ)
  vec3 ray = normalize(IN.vertex.xyz);
  float y = ray.y / SKY_GROUND_THRESHOLD;

  vec3 tmp = mix(IN.fogColor, _FogNightColor, night);
  col.rgb = mix(IN.skyColor, tmp, saturate(y));

  float sunAttenuation = 0.0;
  if (y <= 1.0) {
    sunAttenuation = calcSunAttenuation(sunPos, -ray, _SunSize, _SunSizeConvergence);
    if (moonBlocking <= 0.0) {
      col.rgb += IN.sunColor * sunAttenuation;
    }
  }
  // (UNITY_COLORSPACE_GAMMA is not defined: no LINEAR_2_OUTPUT here)
  // End of Unity Code

  // Stars
  // PERF-SKY1 (2026-10-10, the stars' part alone): THE STARS ARE A NIGHT'S. Their weight below is night * horizonValue,
  // and by day night is 0: mix(col, stars, 0) is col exactly for any stars a texture gives (saturated, so finite) - yet
  // every sky pixel paid three taps and the twinkle to be multiplied by nothing. night is the sun's light position's
  // alone, so the branch is the same in every fragment of the draw (dynamically the same: the taps' implicit
  // derivatives stay defined), and the picture is the mod's to the bit.
  vec3 stars = vec3(0.0);
  if (night > 0.0) {
  vec2 starsUV = normWorldPos.xz / (normWorldPos.y + _StarBending);
  stars = texture(_StarTex, starsUV * _StarTex_ST.xy + _StarTex_ST.zw).rgb;
  float starsAlpha = texture(_StarTwinkleTex, (starsUV * _StarTwinkleTex_ST.xy) + _StarTwinkleTex_ST.zw).r;

  float twinkle = texture(_TwinkleTex, (starsUV * _TwinkleTex_ST.xy) + _TwinkleTex_ST.zw + vec2(1.0, 0.0) * _WorldTime * _TwinkleSpeed).r;
  twinkle *= starsAlpha;
  twinkle *= _TwinkleBoost;
  stars.rgb -= twinkle;
  stars = saturate(stars);
  }

  vec3 finalStarsColor;
  if (normWorldPos.y > 0.0) {
    finalStarsColor = mix(col.rgb, stars, night * horizonValue);
    finalStarsColor.rgb = max(finalStarsColor.rgb, _MoonNightColor.rgb);
  } else {
    finalStarsColor = mix(col.rgb, stars, night * horizonValue);
  }
  col.rgb = finalStarsColor;
  // End of Stars

  // _MOONSPINOPTION_TIDAL_LOCK
  moonFragNormal = phaseNormal;
  moonFragNormal = RotateWorldPosition(moonFragNormal, vec3(radiansOf(_MoonTidalAngle.x), radiansOf(_MoonTidalAngle.y), radiansOf(_MoonTidalAngle.z)));
  // _SECUNDASPINOPTION_TIDAL_LOCK
  SecundaMoonFragNormal = SecundaPhaseNormal;
  SecundaMoonFragNormal = RotateWorldPosition(SecundaMoonFragNormal, vec3(radiansOf(_SecundaTidalAngle.x), radiansOf(_SecundaTidalAngle.y), radiansOf(_SecundaTidalAngle.z)));

  float u = atan(moonFragNormal.z, moonFragNormal.x) / UNITY_TWO_PI;
  float fracU = fract(u);
  vec2 moonUV = vec2(
    fwidth(u) < fwidth(fracU) - 0.001 ? u : fracU,
    acos(-moonFragNormal.y) / UNITY_PI
  );

  float SecundaU = atan(SecundaMoonFragNormal.z, SecundaMoonFragNormal.x) / UNITY_TWO_PI;
  float SecundaFracU = fract(SecundaU);
  vec2 SecundaMoonUV = vec2(
    fwidth(SecundaU) < fwidth(SecundaFracU) - 0.001 ? SecundaU : SecundaFracU,
    acos(-SecundaMoonFragNormal.y) / UNITY_PI
  );

  vec3 SecundaMoonTex;
  vec3 tmpCol = vec3(0.0);   // (0.0, 0.0, 0.0) is a comma expression: the scalar 0.0
  float NDotScale = 1.0;

  if (normWorldPos.y > 0.0) {
    if (SecundaSphere >= 0.0) {
      SecundaMoonTex = texture(_SecundaTex, SecundaMoonUV).rgb * _SecundaColor.rgb;
      vec3 minColor = _MoonNightColor.rgb;
      tmpCol = day * 0.99 * IN.skyColor.rgb;
      tmpCol = max(tmpCol, minColor);
      SecundaMoonTex = mix(tmpCol, SecundaMoonTex, max(0.0, saturate(SecundaNDotL * NDotScale) - 0.0));
      col.rgb = SecundaMoonTex;
    } else if (sphere >= 0.0) {
      vec3 moonTex = texture(_MoonTex, moonUV).rgb * _MoonColor.rgb;
      vec3 minColor = _MoonNightColor.rgb;
      tmpCol = day * 0.99 * IN.skyColor.rgb;
      tmpCol = max(tmpCol, minColor);
      moonTex = mix(tmpCol, moonTex, max(0.0, saturate(NDotL * NDotScale) - 0.0));
      col.rgb = moonTex;
    }
  }
  // End of moons

  // Clouds
  vec2 cloudDir = vec2(1.0, 1.0);
  cloudDir.x = cloudDir.x * cos(radiansOf(_CloudDirection));
  cloudDir.y = cloudDir.y * sin(radiansOf(_CloudDirection));

  float cloudSpeedMultiplier = 0.75;
  vec2 cloudTopUV = normWorldPos.xz / (normWorldPos.y + _CloudTopBending);

  float newFadeStart = _CloudFadeHeight;
  float newFadeEnd = -0.01;
  float cloudFadeHeight = 1.0 - saturate(Remap(dotWorldPos, vec2(newFadeStart, newFadeEnd), vec2(0.0, 1.0)));

  // PERF-EXT30 (2026-09-25; two players via Mac, "fps issues in the
  // exterior but fine in the interior" and "me too my friend.. don't
  // know why. I got a RX6600"): A SHEET WHOSE WEIGHT IS 0 IS NOT DRAWN.
  // Under the volumetric clouds - the default, DS2 - draw() uploads
  // _CloudTopOpacity and _CloudOpacity as 0, and each sheet ends in
  // mix(col.rgb, sheet, x * 0): the col it was handed. Every sky pixel
  // still paid for both - eight taps (a diffuse pair and a normal pair
  // each), four UnpackNormal, two BlendNormals, the remaps and the sun's
  // rim - to multiply the answer by nothing. A sheet runs now only while
  // its opacity is above 0. It is a SKIP THAT CHANGES NO OUTPUT, not a
  // change to the mod: mix(c, s, 0) is c exactly for any finite s, and
  // every shipped preset's sheet is finite (AlphaMax above AlphaCutoff in
  // all seven, the top boost's divide by 1, the Cloudy boost's divide by
  // 0 saturated to 1). The mod's lines inside are its own to the
  // character, left at their indentation so they still read against the
  // vendored source; the three locals both sheets write are declared
  // above the pair, where the second can see them. The gate is a
  // uniform's, so every fragment of the draw takes the same arm and the
  // taps' implicit derivatives stay defined. ?clouds=off gives a sheet
  // its preset's opacity (0.25 to 1.0 across the seven) and both run as
  // they always did.
  float cloudThickness;
  float pos;
  float cloudLerpValue;
  if (_CloudTopOpacity > 0.0) {
  float cloudTop1 = texture(_CloudTopDiffuse, cloudTopUV * _CloudTopDiffuse_ST.xy + _CloudTopDiffuse_ST.zw + _WorldTime * (_CloudSpeed * cloudSpeedMultiplier) * cloudDir).x * cloudFadeHeight;
  float cloudTop2 = texture(_CloudTopDiffuse, cloudTopUV * _CloudTopDiffuse_ST.xy * _CloudBlendScale + _CloudTopDiffuse_ST.zw - _WorldTime * (_CloudBlendSpeed * cloudSpeedMultiplier) * cloudDir + vec2(.373, .47)).x * cloudFadeHeight;

  cloudTop2 = Remap(cloudTop2, vec2(0.0, 1.0), vec2(_CloudBlendLB, _CloudBlendUB));
  float cloudsTop = cloudTop1 - cloudTop2;

  cloudsTop = hsmoothstep(_CloudTopAlphaCutoff, _CloudTopAlphaMax, cloudsTop);

  vec3 cloudTopNormal1 = UnpackNormal(texture(_CloudTopNormal, cloudTopUV * _CloudTopDiffuse_ST.xy + _CloudTopDiffuse_ST.zw + _WorldTime * (_CloudSpeed * cloudSpeedMultiplier) * cloudDir));
  vec3 cloudTopNormal2 = UnpackNormal(texture(_CloudTopNormal, cloudTopUV * _CloudTopDiffuse_ST.xy * _CloudBlendScale + _CloudTopDiffuse_ST.zw - _WorldTime * _CloudBlendSpeed * _CloudNormalSpeed * cloudDir + vec2(.373, .47)));

  vec3 cloudTopNormal = BlendNormals(cloudTopNormal1, cloudTopNormal2);

  float NdotUpTop = dot(cloudTopNormal, vec3(0.0, 1.0, 0.0));

  vec3 cloudTopColor = mix(_CloudTopColor, _CloudTopNightColor, night);

  cloudTopColor = saturate(cloudTopColor / (1.0 - _CloudTopColorBoost));

  NdotUpTop = Remap(NdotUpTop, vec2(-1.0, 1.0), vec2(1.0 - _CloudTopNormalEffect, 1.0));

  if (normWorldPos.y > _SkyFadeEnd) {
    if (cloudsTop > 0.0) {
      vec3 normalSunPos = normalize(_WorldSpaceLightPos0.xyz);
      float lerpScale2 = saturate(hsmoothstep(-_AtmosphereLerpDuration, 0.0, -normalSunPos.y) / _AtmosphereLerp);
      cloudThickness = cloudsTop * (1.0 - night);
      pos = saturate(1.0 + normSunWorldPos.y);
      cloudLerpValue = sqrt(lerpScale2) * pos;
      cloudTopColor = mix(cloudTopColor, (IN.sunColor + _CloudTopSunColor) * (_CloudTopSunScale * NdotUpTop), cloudLerpValue * _CloudTopSunLerpScale);
    }
  }

  cloudTopColor = cloudTopColor * NdotUpTop;

  col.rgb = mix(col.rgb, cloudTopColor, cloudsTop * _CloudTopOpacity);
  }

  // PERF-EXT30: the low sheet, the same skip
  if (_CloudOpacity > 0.0) {
  vec2 cloudUV = normWorldPos.xz / (normWorldPos.y + _CloudBending);

  float cloud1 = texture(_CloudDiffuse, cloudUV * _CloudDiffuse_ST.xy + _CloudDiffuse_ST.zw + _WorldTime * _CloudSpeed * cloudDir).x * cloudFadeHeight;
  float cloud2 = texture(_CloudDiffuse, cloudUV * _CloudDiffuse_ST.xy * _CloudBlendScale + _CloudDiffuse_ST.zw - _WorldTime * _CloudBlendSpeed * cloudDir + vec2(.373, .47)).x * cloudFadeHeight;

  cloud2 = Remap(cloud2, vec2(0.0, 1.0), vec2(_CloudBlendLB, _CloudBlendUB));

  float clouds = cloud1 - cloud2;

  clouds = hsmoothstep(_CloudAlphaCutoff, _CloudAlphaMax, clouds);

  vec3 cloudNormal1 = UnpackNormal(texture(_CloudNormal, cloudUV * _CloudDiffuse_ST.xy + _CloudDiffuse_ST.zw + _WorldTime * _CloudSpeed * cloudDir));
  vec3 cloudNormal2 = UnpackNormal(texture(_CloudNormal, cloudUV * _CloudDiffuse_ST.xy * _CloudBlendScale + _CloudDiffuse_ST.zw - _WorldTime * _CloudBlendSpeed * _CloudNormalSpeed * cloudDir + vec2(.373, .47)));

  vec3 cloudNormal = BlendNormals(cloudNormal1, cloudNormal2);

  float NdotUp = dot(cloudNormal, vec3(0.0, 1.0, 0.0));
  NdotUp = Remap(NdotUp, vec2(-1.0, 1.0), vec2(1.0 - _CloudNormalEffect, 1.0));
  vec3 cloudColor = mix(_CloudColor, _CloudNightColor, night);

  cloudColor = saturate(cloudColor / (1.0 - _CloudColorBoost));

  if (normWorldPos.y > _SkyFadeEnd) {
    if (clouds > 0.0) {
      vec3 normalSunPos = normalize(_WorldSpaceLightPos0.xyz);
      float lerpScale3 = saturate(hsmoothstep(-_AtmosphereLerpDuration, 0.0, -normalSunPos.y) / _AtmosphereLerp);
      cloudThickness = clouds * (1.0 - night);
      pos = saturate(1.0 - normSunWorldPos.y);
      cloudLerpValue = sqrt(sqrt(sqrt(lerpScale3))) * pos;
      cloudColor = mix(cloudColor, (IN.sunColor + _CloudSunColor) * (_CloudSunScale * NdotUp), cloudLerpValue * _CloudSunLerpScale);
    }
  }

  cloudColor = cloudColor * NdotUp;

  col.rgb = mix(col.rgb, cloudColor, clouds * _CloudOpacity);
  }

  // REDUCE_COLOR
  {
    vec3 normalSunPos = normalize(_WorldSpaceLightPos0.xyz);
    lerpScale = saturate(hsmoothstep(-_AtmosphereLerpDuration, 0.0, -normalSunPos.y) / _AtmosphereLerp);
    float lerpScale_pow = pow(lerpScale, 5.0);

    // PS3 (2026-09-12, Mac: "there's these progressing circles in the sky
    // when I want it to be a smooth sky transition"). THE CIRCLES ARE
    // THIS BLOCK. It quantizes each channel with a bare ceil() and no
    // dither, in LINEAR light, at a step the sun's height drives - so
    // the sky's iso-luminance contours, which around the sun are
    // concentric rings, become hard-edged bands, and the step changing
    // with the sun walks them across the sky. Measured on the shipped
    // Sunny preset (stepSize 0.015) with the sun high: FIFTY flat
    // plateaus through the halo, the worst of them a 0.033 sRGB edge -
    // some eight levels of 255, several times the threshold at which a
    // smooth gradient shows a contour.
    //
    // The port's answer is the one ES1e already applies to its own dome:
    // an ORDERED dither, the same Bayer cell, half a step either way, so
    // the quantizer's threshold moves per cell and the contours dissolve
    // into a stipple. The palette and the mod's upward ceil() bias are
    // untouched - the mean of a symmetric half-step offset is the value
    // it replaced - and the same sweep yields 577 distinct levels
    // instead of 50. Indexed by a world-fixed cell, so it is fine grain
    // that stays put (FT3 removed the pixelated arm that indexed the
    // sky's own pixel instead).
    // uBandDither 0 restores the mod's raw ceil, bug for bug: ?bands=raw.
    float bandStep = _stepSize - (lerpScale_pow * _stepSize) + 0.001;
    // THE DITHER MUST BE WORLD-FIXED. Indexed by gl_FragCoord it is locked
    // to the screen while the sky slides beneath it, so it CRAWLS as the
    // camera turns - and half of the mod's band is 7/255 in the darks, not
    // the half-LSB the dome's smooth pass dithers with and calls "never
    // itself visible". The index is a cell about a third of a degree
    // across, so the stipple sits near the screen's own pixel and still
    // stays put when you look around.
    vec2 fineCell; ringSnap(dir, 0.00204531, fineCell); vec2 bandCell = floor(fineCell);
    // ...and ZERO-MEAN (bayer4 averages 7.5/16, not 8/16), so the mod's
    // upward ceil() bias is the one it always had, to the bit.
    float bandB = uBandDither * (bayer4(bandCell) - ${e});
    col.r = ceil(col.r / bandStep - bandB) * bandStep;
    col.g = ceil(col.g / bandStep - bandB) * bandStep;
    col.b = ceil(col.b / bandStep - bandB) * bandStep;
  }

  // NO HOST FOG OVER THE DOME (MODS AUDIT). The mod's pass applies none:
  // UNITY_CALC_FOG_FACTOR_RAW(_FogDistance) is computed at :872 and every
  // consumer of unityFogFactor is commented out (:874-879), and
  // BLBSkybox.LateUpdate (:320-335) forces the camera's clearFlags back
  // to Skybox every outdoor frame - so under heavy fog (the one preset
  // with ExcludeSkybox false) the player sees the mod's own Fog preset,
  // never DFU's fog colour in the sky's place. The port used to mix the
  // world's fog over the encoded dome here; the host still writes
  // fogMix on whichever pass it holds, and this pass has nothing to
  // apply it to.
  vec3 lin = clamp(col.rgb, 0.0, 1.0);
  vec3 enc = vec3(linearToSrgb(lin.r), linearToSrgb(lin.g), linearToSrgb(lin.b));
  outColor = vec4(brassGrade(dreadGrade(enc, uDread), uBrass), 1.0);   // EVENT1: graded where the port's own dome grades - on the colour shown; AUDIT SD III (V8): the brass air's after it
  outColor.rgb = hazeSky(outColor.rgb, dir);   // BANTHA1: the jungle's haze toward the horizon - the port's ground haze, in front of the mod's skybox (it takes no fog of its own); AUDIT BANTHA1 HAZE-8: after the grades
}`,tt=Object.freeze([[$e,et]]),nt=class{constructor(e){this.gl=e;let t=l(e,...tt[0]);this.program=t,this.u={};for(let n of Qe)this.u[n]=e.getUniformLocation(t,n);this.vao=e.createVertexArray(),e.bindVertexArray(this.vao);let n=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,n),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null),this.defaults={};for(let t of E){let n=e.createTexture();e.bindTexture(e.TEXTURE_2D,n),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(ye[t])),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),this.defaults[t]=n}e.bindTexture(e.TEXTURE_2D,null),this.textures=new Map,this.dread=0,this.brass=0,this.hazeSky=new Float32Array(4),this.bandDither=!0,this.cloudsExternal=!1,this.fogMix=0,this.fogColor=new Float32Array([.5,.5,.5]),this.clearColor=new Float32Array([.4667,.5137,.7176]),this.fillColor=new Float32Array([.4667,.5137,.7176]),this.state=null,this._c3=new Float32Array(3),this._c4=new Float32Array(4)}setTexture(e,t){let n=this.gl,r=ve[e]??{filter:`point`,mips:!0,srgb:!0},i=n.createTexture();n.bindTexture(n.TEXTURE_2D,i),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!0),n.texImage2D(n.TEXTURE_2D,0,r.srgb?n.SRGB8_ALPHA8:n.RGBA8,n.RGBA,n.UNSIGNED_BYTE,t),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1);let a=r.filter===`bilinear`;r.mips?(n.generateMipmap(n.TEXTURE_2D),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,a?n.LINEAR_MIPMAP_NEAREST:n.NEAREST_MIPMAP_NEAREST)):n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,a?n.LINEAR:n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,a?n.LINEAR:n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.REPEAT),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.REPEAT),n.bindTexture(n.TEXTURE_2D,null);let o=this.textures.get(e);o&&n.deleteTexture(o),this.textures.set(e,i)}setState(e){this.state=e,e.clearColor&&(this.clearColor[0]=e.clearColor[0],this.clearColor[1]=e.clearColor[1],this.clearColor[2]=e.clearColor[2],this.fillColor.set(this.clearColor))}_color3(e,t){let n=this._c3;n[0]=v(t[0]),n[1]=v(t[1]),n[2]=v(t[2]),this.gl.uniform3fv(e,n)}_color4(e,t){let n=this._c4;n[0]=v(t[0]),n[1]=v(t[1]),n[2]=v(t[2]),n[3]=t[3]??1,this.gl.uniform4fv(e,n)}draw(e,t,n,r){let i=this.state;if(!i)return;let a=this.gl,o=this.u,s=i.mat;a.useProgram(this.program),a.depthMask(!1),a.enable(a.DEPTH_TEST),a.depthFunc(a.LEQUAL),a.uniform1f(o.uYaw,e),a.uniform1f(o.uPitch,t),a.uniform1f(o.uTanHalfFov,Math.tan(n/2)),a.uniform1f(o.uAspect,r),a.uniform1f(o.uBandDither,+!!this.bandDither),a.uniform1f(o.uDread,this.dread),a.uniform1f(o.uBrass,this.brass),a.uniform4fv(o.uHazeSky,this.hazeSky),a.uniform3f(o._WorldSpaceLightPos0,i.sunDir[0],i.sunDir[1],i.sunDir[2]),a.uniform3f(o._LightColor0,i.lightColor[0],i.lightColor[1],i.lightColor[2]);for(let e of Xe)a.uniform1f(o[e],this.cloudsExternal&&(e===`_CloudTopOpacity`||e===`_CloudOpacity`)?0:s[e]??T[e]??0);for(let e of Ge){let t=s[e]??T[e];Ke.has(e)?this._color3(o[e],t):qe.has(e)&&this._color4(o[e],t)}for(let e of Je){let t=s[e]??T[e];a.uniform4f(o[e],t[0],t[1],t[2],t[3]??0)}for(let e of Ye){let t=s[e]??T[e];a.uniform3f(o[e],t[0],t[1],t[2])}a.uniform3f(o._CloudTopColorBoost,0,0,0);for(let e=0;e<E.length;e++){let t=E[e],n=s[t+`_ST`]??T[t+`_ST`];a.uniform4f(o[t+`_ST`],n[0],n[1],n[2],n[3]),a.activeTexture(a.TEXTURE0+e),a.bindTexture(a.TEXTURE_2D,this.textures.get(s[t])??this.defaults[t]),a.uniform1i(o[t],e)}a.activeTexture(a.TEXTURE0),a.disable(a.CULL_FACE),a.bindVertexArray(this.vao),a.drawArrays(a.TRIANGLES,0,3),a.bindVertexArray(null),a.enable(a.CULL_FACE),a.depthFunc(a.LESS),a.depthMask(!0)}},rt=`
vec3 hash33(vec3 p) {
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yxz + 19.19);
  return fract((p.xxy + p.yxx) * p.zyx);
}
// gradient noise on a lattice of period cells, in [0,1]
float perlin3(vec3 x, float period) {
  vec3 p = x * period;
  vec3 pi = floor(p), pf = p - pi;
  vec3 w = pf * pf * pf * (pf * (pf * 6.0 - 15.0) + 10.0);
  float n = 0.0;
  for (int k = 0; k < 8; k++) {
    vec3 c = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1));
    vec3 g = hash33(mod(pi + c, period)) * 2.0 - 1.0;
    vec3 wt = mix(1.0 - w, w, c);
    n += dot(g, pf - c) * wt.x * wt.y * wt.z;
  }
  return clamp(n * 0.7 + 0.5, 0.0, 1.0);
}
// inverted Worley (1 at a cell feature point, 0 far from every one) on cells cells
float worley3(vec3 x, float cells) {
  vec3 q = x * cells;
  vec3 qi = floor(q), qf = q - qi;
  float d = 1e9;
  for (int z = -1; z <= 1; z++)
  for (int y = -1; y <= 1; y++)
  for (int xx = -1; xx <= 1; xx++) {
    vec3 o = vec3(float(xx), float(y), float(z));
    vec3 r = o + hash33(mod(qi + o, cells)) - qf;
    d = min(d, dot(r, r));
  }
  return 1.0 - clamp(sqrt(d), 0.0, 1.0);
}
float perlinFbm(vec3 x, float period) {
  return (perlin3(x, period) * 0.5 + perlin3(x, period * 2.0) * 0.25 + perlin3(x, period * 4.0) * 0.125 + perlin3(x, period * 8.0) * 0.0625) / 0.9375;
}
float worleyFbm(vec3 x, float cells) {
  return worley3(x, cells) * 0.625 + worley3(x, cells * 2.0) * 0.25 + worley3(x, cells * 4.0) * 0.125;
}
float remap(float v, float lo, float hi, float nlo, float nhi) {
  return nlo + (v - lo) / (hi - lo) * (nhi - nlo);
}
`,M=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() { vUV = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`,it=`#version 300 es
precision highp float;
uniform float uZ;      // this layer's centre, (z + 0.5) / size
uniform float uSize;   // the face's texel count
out vec4 outColor;
${rt}
void main() {
  vec3 p = vec3(gl_FragCoord.xy / uSize, uZ);
  float perlin = perlinFbm(p, 4.0);
  float w4 = worleyFbm(p, 4.0);
  float pw = clamp(remap(perlin, 0.0, 1.0, w4, 1.0), 0.0, 1.0);   // Perlin-Worley: the billows dilated by the cells (Schneider), in [w4, 1]
  outColor = vec4(pw, worleyFbm(p, 8.0), worleyFbm(p, 16.0), worleyFbm(p, 32.0));
}`,at=`#version 300 es
precision highp float;
uniform float uZ;
uniform float uSize;
out vec4 outColor;
${rt}
void main() {
  vec3 p = vec3(gl_FragCoord.xy / uSize, uZ);
  outColor = vec4(worleyFbm(p, 4.0), worleyFbm(p, 8.0), worleyFbm(p, 16.0), 1.0);
}`,ot=Object.freeze([[M,it],[M,at],[M,`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUV;
uniform sampler3D uVolume;
uniform float uZ;
uniform float uTiles;
uniform int uChannel;   // 0 r, 1 g, 2 b, 3 a, 4 rgb
out vec4 outColor;
void main() {
  vec4 t = texture(uVolume, vec3(vUV * uTiles, uZ));
  vec3 c = uChannel == 0 ? t.rrr : uChannel == 1 ? t.ggg : uChannel == 2 ? t.bbb : uChannel == 3 ? t.aaa : t.rgb;
  outColor = vec4(c, 1.0);
}`]]),st=class{constructor(e,t){this.gl=e,this.vao=e.createVertexArray(),e.bindVertexArray(this.vao);let n=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,n),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null);let[r,a,o]=ot;this.shapeProgram=l(e,...r),this.detailProgram=l(e,...a),this.sliceProgram=l(e,...o),this.su={uZ:e.getUniformLocation(this.shapeProgram,`uZ`),uSize:e.getUniformLocation(this.shapeProgram,`uSize`)},this.du={uZ:e.getUniformLocation(this.detailProgram,`uZ`),uSize:e.getUniformLocation(this.detailProgram,`uSize`)},this.lu={};for(let t of[`uVolume`,`uZ`,`uTiles`,`uChannel`])this.lu[t]=e.getUniformLocation(this.sliceProgram,t);this.shape=i(e,128),this.detail=i(e,32),this._fill(this.shape,this.shapeProgram,this.su,t),this._fill(this.detail,this.detailProgram,this.du,t)}_fill(e,t,n,r){let i=this.gl;i.useProgram(t),i.disable(i.DEPTH_TEST),i.depthMask(!1),i.disable(i.CULL_FACE),i.disable(i.BLEND),i.uniform1f(n.uSize,e.size),i.bindVertexArray(this.vao);for(let t=0;t<e.size;t++)s(i,e,t,()=>{i.uniform1f(n.uZ,(t+.5)/e.size),i.drawArrays(i.TRIANGLES,0,3)});i.bindVertexArray(null),o(i,e,r),i.depthMask(!0),i.enable(i.DEPTH_TEST),i.enable(i.CULL_FACE)}drawSlice(e,t,n,r=1){let i=this.gl,a=this.lu,o=e===`detail`?this.detail:this.shape;i.useProgram(this.sliceProgram),i.disable(i.DEPTH_TEST),i.depthMask(!1),i.disable(i.CULL_FACE),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_3D,o.tex),i.uniform1i(a.uVolume,0),i.uniform1f(a.uZ,t),i.uniform1f(a.uTiles,r),i.uniform1i(a.uChannel,n),i.bindVertexArray(this.vao),i.drawArrays(i.TRIANGLES,0,3),i.bindVertexArray(null),i.bindTexture(i.TEXTURE_3D,null),i.depthMask(!0),i.enable(i.DEPTH_TEST),i.enable(i.CULL_FACE)}},N=e=>Number.isInteger(e)?`${e}.0`:String(e),P=819.2,F=Object.freeze({lo:Object.freeze({width:512,height:128,steps:32,light:4,shadow:256,shadowSteps:8,cells:3}),default:Object.freeze({width:1024,height:256,steps:56,light:5,shadow:512,shadowSteps:12,cells:8}),hi:Object.freeze({width:2048,height:512,steps:80,light:6,shadow:1024,shadowSteps:16,cells:8})}),I=.35,ct=.15;function lt(e,t){let n=h.sunny.cover,r=h.cloudy.cover,i=Math.min(1,Math.max(0,((Number(e)||0)-n)/(r-n)));return(1+i*i*(3-2*i))*(1+ct*Math.max(0,t|0))}function ut(e,t){let n=Math.max(0,Math.round(Math.log2(lt(e,t))));return Math.min(32,8*2**n)}var L=6371e3,R=e=>Math.sqrt(2*Math.max(0,e)/L),z=1/.0038,B=P*15,V=P,dt=P*80,ft=P*5,pt=P*1,H=P*240,U=e=>e-Math.floor(e/H)*H,mt=.006,W=.5,G=.35,ht=.5,gt=()=>{let e=1,t=0;for(let n=0;n<3;n++)t+=e,e*=W;return t},_t=.35,vt=.15,yt=.35,bt=.65,xt=.4,St=.95,Ct=.07,wt=.55,Tt=.55,Et=6e-4,Dt=.4,Ot=.6,kt=.12,At=4e4,jt=Object.freeze({rain:Object.freeze([1,0]),thunder:Object.freeze([1.3,0]),snow:Object.freeze([.7,1]),ashfall:Object.freeze([.9,0])}),Mt=.02,K=9e3,Nt=.6,Pt=.35,Ft=.66,It=.24,Lt=.18,Rt=2500,zt=5*Math.hypot(...h.sunny.wind)*5*z,Bt=12e4,Vt=.7,Ht=.8,Ut=.6,Wt=.45,Gt=Object.freeze({sunny:.45,cloudy:.5,overcast:.5,fog:.3,rain:.5,snow:.45,thunder:.6,sandstorm:.15,ashfall:.15}),Kt=.5,q=P*16,J=Object.freeze({sunny:Object.freeze({base:1400,top:3200,density:.6,dark:0,flat:.1,shear:.35,vary:.5}),cloudy:Object.freeze({base:1200,top:3e3,density:.7,dark:.1,flat:.35,shear:.4,vary:.45}),overcast:Object.freeze({base:800,top:1600,density:.8,dark:.3,flat:.9,shear:.2,vary:.15}),fog:Object.freeze({base:150,top:600,density:1,dark:.2,flat:1,shear:.05,vary:0}),rain:Object.freeze({base:600,top:2600,density:.9,dark:.5,flat:.7,shear:.3,vary:.25}),snow:Object.freeze({base:600,top:2e3,density:.8,dark:.3,flat:.85,shear:.2,vary:.2}),thunder:Object.freeze({base:500,top:4200,density:1,dark:.7,flat:.5,shear:.5,vary:.4}),sandstorm:Object.freeze({base:0,top:900,density:1,dark:.35,flat:.95,shear:.05,vary:0}),ashfall:Object.freeze({base:450,top:3400,density:.95,dark:.6,flat:.8,shear:.25,vary:.15})}),qt=Math.min(...Object.values(J).map(e=>e.vary).filter(e=>e>0)),Jt=Object.freeze({sandstorm:Object.freeze([.88,.72,.46]),ashfall:Object.freeze([.66,.6,.56])}),Yt=[`base`,`top`,`density`,`dark`,`flat`,`shear`,`vary`],Xt=[...Yt,`cover`,`grey`,`fall`],Zt=.6,Qt=1/1440,$t=Object.freeze([`sunny`,`cloudy`]),en=.4,tn=e=>Math.max(0,ie(((e-150)%1440+1440)%1440)[1]),nn=(()=>{let e=0;for(let t=0;t<1440;t++)e=Math.max(e,tn(t));return e})();function rn(e){return{depth:en+.6*tn(e)/nn}}function an(e,t){return!e||!t||!$t.includes(e.word)?e:{...e,top:e.base+(e.top-e.base)*t.depth}}function on(e,t,n){return t?{base:e.base,top:e.base+(e.top-e.base)*(1-n*(1-t.depth))}:{base:e.base,top:e.top}}var Y=Object.freeze({cover:.5,depth:.45,density:.7});function sn(e,t){if(!e||t==null||t>=1)return e;let n=Math.max(0,t),r=e=>e+(1-e)*n;return{...e,cover:e.cover*r(Y.cover),top:e.base+(e.top-e.base)*r(Y.depth),density:e.density*r(Y.density),fall:(e.fall??0)*n}}function X(e,t){let n=(e,t)=>e-Math.floor(e/t)*t;return{evolve:[n(e*120,B),n(e*300,V),n(e*Qt,1)],coverDrift:[U(t[0]*Zt),U(t[1]*Zt)],cirrus:U(e*zt),cirrusBoil:n(e*120*.5,B)/B}}function Z(e,t,n,r){let i=J[e];if(!i)return null;let a=jt[e];return{x:t,z:n,r,edge:r*I,...i,word:e,cover:h[e]?.cover??1,grey:h[e]?.grey??0,fall:a?a[0]:0,fallKind:a?a[1]:0,...Jt[e]?{tint:Jt[e]}:{}}}function cn(e,t){let[n,r]=t(e.x,e.z),i;if(e.snow!=null&&(e.raw===`rain`||e.raw===`thunder`||e.raw===`snow`)){let t=e.raw===`snow`?`rain`:e.raw,a=Math.min(1,Math.max(0,e.snow));i=Z(t,n,r,e.r);let o=Z(`snow`,n,r,e.r);for(let e of Xt)i[e]=i[e]+(o[e]-i[e])*a;i.fallKind=a}else i=Z(e.word,n,r,e.r);let a=sn(i,e.env);if(!a||e.imp==null)return a;let o={...a,imp:e.imp,rank:e.rank};return e.shape&&(o.shape=e.shape),e.clip&&(o.clip=[...t(e.clip[0],e.clip[1]),e.clip[2],e.clip[3]??null]),o}function ln(e){return e?e[0]*(2*Math.hypot(e[1],e[2])+3*Math.hypot(e[3],e[4])+4*Math.hypot(e[5],e[6])):0}function Q(e,t,n={c:new Float32Array(32),a:new Float32Array(32),b:new Float32Array(32),t:new Float32Array(32),k:new Float32Array(32)}){let r=Math.min(e?.length??0,t,8);n.t??=new Float32Array(32),n.k??=new Float32Array(32);for(let e of[`s`,`u`,`ks`,`ku`])n[e]??=new Float32Array(32);n.f??=new Float32Array(32);let i=(e,t,n,r)=>{t[r]=e?e[0]:1,t[r+1]=e?e[1]:0,t[r+2]=e?e[2]:0,t[r+3]=e?e[3]:0,n[r]=e?e[4]:0,n[r+1]=e?e[5]:0,n[r+2]=e?e[6]:0,n[r+3]=ln(e)};for(let t=0;t<r;t++){let r=e[t],a=t*4;n.c[a]=r.x,n.c[a+1]=r.z,n.c[a+2]=r.r,n.c[a+3]=Math.max(1,r.edge??r.r*.35),n.a[a]=r.base,n.a[a+1]=r.top,n.a[a+2]=r.density,n.a[a+3]=r.flat,n.b[a]=r.dark,n.b[a+1]=r.shear,n.b[a+2]=r.cover,n.b[a+3]=r.grey??0;let o=r.tint??[1,1,1];n.t[a]=o[0],n.t[a+1]=o[1],n.t[a+2]=o[2],n.t[a+3]=r.vary??0,r.clip?(n.k[a]=r.clip[0],n.k[a+1]=r.clip[1],n.k[a+2]=r.clip[2],n.k[a+3]=n.c[a+3]):(n.k[a]=0,n.k[a+1]=0,n.k[a+2]=-1,n.k[a+3]=1),i(r.shape,n.s,n.u,a),i(r.clip?.[3],n.ks,n.ku,a),n.f[a]=r.fall??0,n.f[a+1]=r.fallKind??0,n.f[a+2]=0,n.f[a+3]=0}return n.count=r,n}function un(e,t){let n=e??[];return n.some(e=>e.imp!=null)?[...n].sort((e,t)=>(t.imp??0)-(e.imp??0)).slice(0,t).sort((e,t)=>(t.rank??0)-(e.rank??0)||t.r-e.r):n.slice(0,t)}var dn=(J.thunder.base+J.thunder.top)/2;function fn({x:e,z:t,r:n,strength:r},i){let a=e-i[0],o=t-i[1],s=Math.hypot(Math.max(1,Math.hypot(a,o)),dn),c=Math.min(Math.PI/3,Math.atan2(n*1.3,s));return{dir:[a/s,dn/s,o/s],cos:Math.cos(c),strength:Math.max(0,Math.min(1,r))}}function pn(e,t){if(!e||!t)return null;let[n,r=`6000`,i=`3000`]=String(e).split(`,`),a=Number(r),o=Number(i);return!J[n]||!Number.isFinite(a)||!(o>0)?null:Z(n,t[0]+a,t[2],o)}function mn(e,t,n,r=re){return e==null?t:e+(t-e)*(r<=0?1:1-Math.exp(-Math.max(0,n)/r))}function hn(e,t,n,r=re){if(!e)return{...t};let i=r<=0?1:1-Math.exp(-Math.max(0,n)/r),a={};for(let n of Yt)a[n]=e[n]+(t[n]-e[n])*i;return a}function gn(e,t=null){let n=t?(t.base+t.top)/2:2300,r=Math.min(1,Math.max(0,(e.sunDir[1]+R(n))/.025)),i=[e.masser,e.secunda].filter(e=>e&&e.dir[1]>.02&&e.vis>0),a=i.length?i.reduce((e,t)=>e.vis*e.color[0]>=t.vis*t.color[0]?e:t):null,o=a?[a.color[0]*.12*a.vis,a.color[1]*.12*a.vis,a.color[2]*.14*a.vis]:[0,0,0];return r>0?{dir:e.sunDir,color:[e.sun[0]*r+o[0]*(1-r),e.sun[1]*r+o[1]*(1-r),e.sun[2]*r+o[2]*(1-r)],day:r}:{dir:a?a.dir:[0,1,0],color:o,day:0}}function _n(e){let t=gn(e,{base:K,top:K});if(t.day<=0)return t;let n=(e.elevDeg??Math.asin(Math.max(-1,Math.min(1,e.sunDir[1])))*180/Math.PI)+R(K)*180/Math.PI,r=ae(n).sun,i=t.day;return{dir:t.dir,color:[0,1,2].map(n=>r[n]*i+(t.color[n]-e.sun[n]*i)),day:i}}function vn(e,t){let n=Math.min(1,Math.max(0,(.3-e)/.33));return t*n*n*(3-2*n)}function yn(e,t,n=q,r=P){return[Math.floor(e/r)*r-n/2+r/2,Math.floor(t/r)*r-n/2+r/2]}var $=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vNdc;
void main() { vNdc = aPos; gl_Position = vec4(aPos, 1.0, 1.0); }`,bn=`
uniform sampler3D uShape;
uniform sampler3D uDetail;
uniform float uCover;
uniform float uSoft;
uniform float uBase;
uniform float uTop;
uniform float uDensity;
uniform float uFlat;
uniform float uShear;
uniform float uDark;
uniform float uVary;      // VC6a: how much the cloud's TYPE changes across the zone
uniform int uCellCount;   // WEATHER2c: the cells, in the host's world metres
uniform vec4 uCell[8];    // x, z, radius, the rim's width
uniform vec4 uCellA[8];   // base, top, density, flat
uniform vec4 uCellB[8];   // dark, shear, cover, grey
uniform vec4 uCellC[8];   // WEATHER2d: the tint on the zone's cloud colours (rgb); VC6a: w the cell's own vary
uniform vec4 uCellK[8];   // WEATHER3g: the disc a storm cell paints within (its front's core): x, z, radius (-1 none), rim
uniform vec4 uCellS[8];   // WEATHER3h: a cell's shape, n c2 s2 c3 | s3 c4 s4 - weatherMap.js shapeFactor's polynomial
uniform vec4 uCellU[8];   // ...w (AUDIT-VC7) how fast its outline turns: the most its reach changes a radian
uniform vec4 uCellKS[8];  // WEATHER3h: its clip's shape (its front's)
uniform vec4 uCellKU[8];
uniform vec2 uDrift;      // world metres
uniform vec3 uEvolve;     // VC7a: the shape's and the detail's reading offset up their volumes (metres), the coverage slice's turn
uniform vec2 uCoverDrift; // VC7a: the coverage field's own drift - a share of the air's, so cover builds and dissolves in it
uniform vec2 uShift;      // the floating origin's recenters, accumulated - added to every position so the field is sampled where it ABSOLUTELY is
uniform vec2 uCamXZ;      // the camera's world position, the sky map's own origin
const float EXT = ${mt.toFixed(4)};
const float SHAPE_M = ${B.toFixed(1)};
const float DETAIL_M = ${V.toFixed(1)};
const float VARIATION_M = ${dt.toFixed(1)};
const float MOTTLE_M = ${ft.toFixed(1)};
const float WARP_M = ${pt.toFixed(1)};
float remap(float v, float lo, float hi, float nlo, float nhi) { return nlo + (v - lo) / (hi - lo) * (nhi - nlo); }
// WEATHER3h: m(theta) of a shape along the unit direction u - cos and sin of 2, 3 and 4 theta by the multiple-angle
// identities, as weatherMap.js shapeFactor reads them; a point's distance in the shape's own measure is its distance
// over this
float shapeF(vec4 a, vec4 b, vec2 u) {
  float c = u.x, s = u.y;
  float c2 = c * c - s * s, s2 = 2.0 * c * s, c3 = c * (4.0 * c * c - 3.0), s3 = s * (3.0 - 4.0 * s * s), c4 = 2.0 * c2 * c2 - 1.0, s4 = 2.0 * s2 * c2;
  return a.x * (1.0 + a.y * c2 + a.z * s2 + a.w * c3 + b.x * s3 + b.y * c4 + b.z * s4);
}
float shapedDist(vec2 v, vec4 a, vec4 b) { float l = length(v); return l / shapeF(a, b, v / max(l, 1e-3)); }
// VC7c / AUDIT-VC7 (R4): WHETHER A STRIDE'S DISC - reach metres about v - lies wholly inside an outline's band
// (x: every point under inner in the shape's measure) or wholly outside it (y: every point past outer). The disc spans
// bearings within asin(reach / |v|) of v's, and over them the outline's reach moves at most its turn a radian (b.w,
// packCells), never past its bounds whatever the bearing - so the answer is the shape's own, not a circle's.
vec2 rimReach(vec2 v, vec4 a, vec4 b, float inner, float outer, float reach) {
  float l = length(v);
  float m = shapeF(a, b, v / max(l, 1e-3));
  float spread = a.x * (length(a.yz) + length(vec2(a.w, b.x)) + length(b.yz));
  float turn = l > reach ? asin(reach / l) * b.w : spread;
  float lo = max(m - turn, a.x - spread), hi = min(m + turn, a.x + spread);
  return vec2(l + reach < inner * lo ? 1.0 : 0.0, l - reach > outer * hi ? 1.0 : 0.0);
}
// SLAB-SPAN: WHERE A RAY CAN MEET CLOUD - the parts of o + d t (d.y > 0) inside the zone's slab, or inside a cell's
// column: the disc its outline can reach (shapeF is never past n + spread), between the lowest base and the highest
// top its weight can blend a column to. Sorted by entry and merged, so spanA/spanB hold disjoint spans in order;
// the return is their length. Both marches walk these and nothing else: the union slab they walked before
// (WEATHER2c) took every cell's reach for every ray, so a low cell anywhere in the sky started every ray under the
// zone's deck, and at a grazing angle the sky march's 24 km ran out in the air beneath it - a strip of bare dome
// round the whole horizon.
const int SPANS = 9;
float spanA[SPANS];
float spanB[SPANS];
int spanN;
void addSpan(float a, float b) {
  if (b <= a) return;
  int i = spanN;
  for (int j = 0; j < SPANS; j++) {
    if (i == 0 || spanA[i - 1] <= a) break;
    spanA[i] = spanA[i - 1]; spanB[i] = spanB[i - 1]; i--;
  }
  spanA[i] = a; spanB[i] = b; spanN++;
}
float raySpans(vec3 o, vec3 d) {
  spanN = 0;
  addSpan((uBase - o.y) / d.y, (uTop - o.y) / d.y);
  float a2 = dot(d.xz, d.xz);
  for (int i = 0; i < 8; i++) {
    if (i >= uCellCount) break;
    vec4 c = uCell[i], s = uCellS[i], u = uCellU[i], a = uCellA[i];
    float reach = c.z * s.x * (1.0 + length(s.yz) + length(vec2(s.w, u.x)) + length(u.yz));
    float lo = (min(uBase, a.x) - o.y) / d.y, hi = (max(uTop, a.y) - o.y) / d.y;
    vec2 q = o.xz - c.xy;
    float qq = dot(q, q) - reach * reach;
    if (a2 < 1e-12) { if (qq <= 0.0) addSpan(lo, hi); continue; }   // straight up: in the disc or not
    float b = dot(q, d.xz) / a2, disc = b * b - qq / a2;
    if (disc <= 0.0) continue;
    float r = sqrt(disc);
    addSpan(max(lo, -b - r), min(hi, -b + r));
  }
  int n = 0;
  for (int i = 0; i < SPANS; i++) {
    if (i >= spanN) break;
    if (n > 0 && spanA[i] <= spanB[n - 1]) spanB[n - 1] = max(spanB[n - 1], spanB[i]);
    else { spanA[n] = spanA[i]; spanB[n] = spanB[i]; n++; }
  }
  spanN = n;
  float len = 0.0;
  for (int i = 0; i < SPANS; i++) { if (i >= spanN) break; len += spanB[i] - spanA[i]; }
  return len;
}
// VC7c: THE STRIDE'S EVIDENCE - density() sets it with every answer: 1 when its zero is one that holds for a stride
// (outside the band, whose ends move only at a cell's rim; above or below every height a deck's lane and its core
// can put the cloud; under the coverage cut, whose field is kilometres across), 0 when it does not. VC7e's deck cells
// lift a lane's base and lower its ceiling every two kilometres, and a ray that read "nothing here" above a lane
// strode clean over the core beside it - specks of sky in a cloud's crown.
float fSkip;
// VC7c: whether a cell's rim - its own outline's, or its clip's - is within a stride of here (resolveAt), so the
// column's base, top and type can change before the next sample; fReach is how far a stride reaches, set by the sky
// march (0 for the shadow march, which never strides)
float fNear;
float fReach = 0.0;
// WEATHER2c: THE PROFILE AT A PLACE. The zone's terms, with every cell
// whose rim reaches this ground point blended over them by its weight -
// resolved before a march and again at every step while cells stand,
// so a ray through a thunderhead takes the storm's terms only where the
// storm is. The light march reads what the step resolved.
float fBase, fTop, fDensity, fFlat, fShear, fCover, fDark, fGrey, fVary;
vec3 fTint;
void resolveAt(vec2 xz) {
  fBase = uBase; fTop = uTop; fDensity = uDensity; fFlat = uFlat; fShear = uShear; fCover = uCover; fDark = uDark; fGrey = 0.0; fTint = vec3(1.0); fVary = uVary;
  fNear = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uCellCount) break;
    vec4 c = uCell[i];
    float dc = shapedDist(xz - c.xy, uCellS[i], uCellU[i]);
    float w = 1.0 - smoothstep(c.z - c.w, c.z, dc);   // WEATHER3h: its own outline
    vec4 k = uCellK[i];
    float dk = k.z > 0.0 ? shapedDist(xz - k.xy, uCellKS[i], uCellKU[i]) : 0.0;
    if (k.z > 0.0) w *= 1.0 - smoothstep(k.z - k.w, k.z, dk);   // WEATHER3g: only inside its front
    // VC7c: whether its weight can change within a stride - it cannot where either term stays 0 for a stride's reach,
    // or where both stay 1: a cell's inside is its own terms all through, and only its rims move the profile
    vec2 rc = rimReach(xz - c.xy, uCellS[i], uCellU[i], c.z - c.w, c.z, fReach);
    vec2 rk = k.z > 0.0 ? rimReach(xz - k.xy, uCellKS[i], uCellKU[i], k.z - k.w, k.z, fReach) : vec2(1.0, 0.0);
    if (rc.y < 0.5 && rk.y < 0.5 && (rc.x < 0.5 || rk.x < 0.5)) fNear = 1.0;
    if (w <= 0.0) continue;
    vec4 a = uCellA[i], b = uCellB[i];
    fBase = mix(fBase, a.x, w); fTop = mix(fTop, a.y, w); fDensity = mix(fDensity, a.z, w); fFlat = mix(fFlat, a.w, w);
    fDark = mix(fDark, b.x, w); fShear = mix(fShear, b.y, w); fCover = mix(fCover, b.z, w); fGrey = mix(fGrey, b.w, w);
    fTint = mix(fTint, uCellC[i].rgb, w);   // WEATHER2d
    fVary = mix(fVary, uCellC[i].w, w);     // VC6a: the cell's own type variation
  }
}
// AUDIT-VC7 (B3): HOW MUCH OF A DECK THE SKY IS HERE - the cover's band, and only where the cloud's type varies at all
// (fog and a sandstorm are one thing everywhere: no lanes and no cores, no octaves). ONE function, so the column's
// lanes, the stride's evidence and the light's octaves can never disagree about it.
float deckWeight() {
  return smoothstep(${N(xt)}, ${N(St)}, fCover) * smoothstep(0.0, ${N(qt)}, fVary);
}
// the towers' profile against a stratus lid's, by the flatness AT THIS
// PLACE (VC6a: the zone's, moved by the variation field; it was fFlat
// for the whole sky, which is why every cloud was the same cloud)
float heightGradient(float h, float lidness) {   // not 'flat': GLSL ES 3.00 reserves it as an interpolation qualifier, and the shader will not compile
  float towers = smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.5, 1.0, h));
  float lid = smoothstep(0.0, 0.12, h) * (1.0 - smoothstep(0.25, 0.5, h));
  return mix(towers, lid, lidness);
}
// VC7e: THE COLUMN over a ground point - everything density() knows before it reads the shape volume, and all of
// it the same at every height: the variation sample, the cloud's type here, its ceiling, and the deck's cells.
// Returns (the point's height in the band after its lane's lift, the ceiling, the local lidness, the variation);
// v is the variation sample itself (its gb warp the shape read); span (AUDIT-VC7) the least and the most the point's
// height under its ceiling can be anywhere from a lane's middle to a core's, the range a stride can carry it through.
// ONE function, so the density and the sky's light through the column above (columnAbove) can never disagree about
// where the cloud is.
vec4 columnAt(vec3 p, out vec4 v, out vec2 span) {
  // VC6a: ONE SAMPLE, FOUR JOBS. The weather's variation over the land
  // was already read here for the coverage alone, and only its R was
  // used. The volume is RGBA: R and A are two frequencies of the same
  // field (a Worley at 8 cells and at 32), which give a coverage that
  // changes at two scales instead of one; G and B are a second pair,
  // read as a VECTOR that bends the sample's position - a domain warp.
  // The warp is what actually kills the repeat Mac saw: the shape
  // volume still tiles every 12288 m, but its lattice arrives bent by
  // up to 2458 m along a field with a 65536 m period, so the straight
  // edges the eye locks onto are not there to find. It costs no texture
  // read, and it keeps CLK1's invariant: the warp's own period (80
  // pixels) divides the field's (240), so a position moved by a whole
  // field period is still warped by the same vector and still samples
  // the same cloud.
  // VC7a: the coverage rides its own, slower wind and turns through its slice over the day
  vec2 qv = vec2(p.x + uShift.x - uCoverDrift.x + fShear * (p.y - fBase), p.z + uShift.y - uCoverDrift.y);
  v = textureLod(uShape, vec3(qv.x / VARIATION_M, 0.37 + uEvolve.z, qv.y / VARIATION_M), 0.0);
  float variation = clamp(v.r * 0.65 + v.a * 0.35, 0.0, 1.0);
  // VC6a: the cloud's TYPE at this place. Where there is more cloud
  // there is flatter, deeper cloud - a settling deck; where there is
  // less, shallow towers with room above them. fVary is 0 for fog and
  // a sandstorm, which ARE one thing everywhere, and the whole term
  // collapses to the zone's flatness and its full ceiling.
  float flatHere = clamp(fFlat + (variation - 0.5) * fVary, 0.0, 1.0);
  float ceiling = 1.0 - fVary * (1.0 - variation) * 0.8;
  // VC7e: THE DECK'S CELLS. A deck's column was the same thickness everywhere (its optical depth along the sun
  // ran 0.56 to 0.80 across a whole overcast view), so no lighting could draw structure into it. The 32-cell Worley of the sample above - two
  // kilometres a cell, a stratocumulus's own size, and the same at every height, so it shapes whole COLUMNS - thins
  // the lanes between cells: a lower ceiling and a higher base there, so the underside hangs in lumps. It scales in
  // with the cover, so a fair sky's towers are what they were.
  float cells = smoothstep(${N(yt)}, ${N(bt)}, v.a);
  float deck = deckWeight();   // AUDIT-VC7 (B3): not a fog's or a sandstorm's
  float lift = deck * ${N(Ct)}, thin = deck * ${N(wt)};
  float h0 = (p.y - fBase) / max(fTop - fBase, 1.0);
  float h = h0 - lift * (1.0 - cells);
  // AUDIT-VC7 (G1): a lane's middle (cells 0) and a core (cells 1) bound every column between them - the height under
  // the ceiling is monotone in the cells' weight from one to the other
  float atLane = (h0 - lift) / max(ceiling * (1.0 - thin), 0.05), atCore = h0 / max(ceiling, 0.05);
  span = vec2(min(atLane, atCore), max(atLane, atCore));
  ceiling *= 1.0 - thin * (1.0 - cells);
  return vec4(h, ceiling, flatHere, variation);
}
float density(vec3 p, float mip) {
  // VC6d: OUTSIDE THE BAND, NO SAMPLE IS TAKEN. Both marches walk the
  // UNION slab - the zone's widened to hold every cell's - so under a
  // sunny zone with a thunderhead somewhere on the horizon every ray
  // walked 500 m to 4200 m while the zone's own cloud lives between
  // 1400 and 3200. heightGradient answered 0 at both ends already (its
  // two profiles are zero at h <= 0 and at h >= 1), but only after two
  // 3D texture reads had been paid for. This is the same answer, for
  // nothing. It must stay on the UNCLAMPED height and on the band's
  // own ends, never on the gradient: the local flatness below can
  // reopen a height the zone's would have closed.
  fSkip = 0.0;   // AUDIT-VC7: no stride unless a branch below vouches for one - a zero is never a stride by default
  float hr = (p.y - fBase) / max(fTop - fBase, 1.0);
  // VC7c: outside the band - whose ends move only at a cell's rim - a stride holds; AUDIT-VC7: under it, only where
  // the stride cannot climb into it (it rises at most its own length), and over it always (the sky march looks up)
  if (hr <= 0.0 || hr >= 1.0) { fSkip = hr >= 1.0 || fBase - p.y > fReach ? 1.0 - fNear : 0.0; return 0.0; }
  // WIND4 (2026-09-15, Mac: "clouds dont follow on the world timer with
  // the direction of the wind"): the drift is SUBTRACTED. uShift is the
  // floating origin's recenter and is ADDED, because q must be the
  // point's ABSOLUTE position in the field (setState does
  // shift -= offset for exactly that). The drift is not a position - it
  // is how far the AIR has travelled - and a field sampled at p + d
  // shows the cloud that was at p + d standing at p, so the whole sky
  // crept UPWIND at the wind's own speed. It is the one sign that
  // cannot be seen from inside the shader and is plain from the ground:
  // the wisps carry the wind one way (windWisps.js advances the wisp's
  // POSITION by the offset) and the sky went the other.
  vec3 q = vec3(p.x + uShift.x - uDrift.x + fShear * (p.y - fBase), p.y, p.z + uShift.y - uDrift.y);
  vec4 v;
  vec2 span;
  vec4 col = columnAt(p, v, span);   // VC7e: the column's own terms - its lane's lift, its ceiling, its type
  float variation = col.w;
  float h = col.x;
  if (h <= 0.0) return 0.0;   // VC7c: under a lane's lifted base - no stride: the core beside it comes lower
  float hn = clamp(h / max(col.y, 0.05), 0.0, 1.0);
  float grad = heightGradient(hn, col.z);
  // VC7c: over the profile's end (a tower's at 1, a lid's at 0.5) a stride holds only if no column a stride can reach
  // brings the cloud this high - AUDIT-VC7 (G1): the span's foot, the lowest a lane or a core puts this point, is over
  // it too; and no cell's rim is near
  float end = col.z < 1.0 ? 1.0 : 0.5;
  if (grad <= 0.0) { fSkip = fNear < 0.5 && span.x >= end ? 1.0 : 0.0; return 0.0; }
  // VC7c: the ramp can grow within a stride - sideways between a lane and a core (a span at all) or at a cell's rim,
  // and UP the ramp's foot (heightGradient peaks at 0.08 for a tower and 0.12 for a lid), which every ray climbs
  bool moves = span.y > span.x || fNear > 0.5 || hn < mix(0.08, 0.12, col.z);
  q.xz += (v.gb * 2.0 - 1.0) * WARP_M;   // VC6a: the warp
  vec4 s = textureLod(uShape, (q + vec3(0.0, uEvolve.x, 0.0)) / SHAPE_M, mip);   // VC7a: the boil - read up the volume as the minutes pass
  float lowFbm = s.g * 0.625 + s.b * 0.25 + s.a * 0.125;
  float raw = remap(s.r, -(1.0 - lowFbm), 1.0, 0.0, 1.0);
  float base = raw * grad;
  // the row's cover is the dome's deck's word; the slab's coverage is
  // sharper - a sunny 0.32 is a scattered sky, an overcast 0.94 a lid
  float coverage = clamp(pow(fCover, 1.6) * (0.6 + 0.8 * variation), 0.0, 1.0);
  // VC7c: under the cut, a stride by a margin - on the shape BEFORE the height ramp where the profile moves (a lid's
  // thin top reads far under the cut where the shape itself is not), on the value itself where it does not
  float room = (1.0 - coverage) - (moves ? raw : base);
  base = remap(base, 1.0 - coverage, 1.0, 0.0, 1.0);
  if (base <= 0.0) { fSkip = room > ${N(Mt)} ? 1.0 : 0.0; return 0.0; }
  vec4 d = textureLod(uDetail, (q + vec3(0.0, uEvolve.y, 0.0)) / DETAIL_M, mip);   // VC7a: the edges churn faster
  float dfbm = d.r * 0.625 + d.g * 0.25 + d.b * 0.125;
  float erode = mix(dfbm, 1.0 - dfbm, clamp(h * 10.0, 0.0, 1.0));
  base = remap(base, erode * (0.15 + 0.35 * uSoft), 1.0, 0.0, 1.0);
  return clamp(base, 0.0, 1.0) * fDensity;
}
// VC7e: the optical depth of the column ABOVE p - the sky's light on a cloud comes down through it, whatever the
// sun is doing (the sun's own path, lightDepth, runs sideways through kilometres of deck at dusk). heightGradient's
// two profiles end at 1 (the towers) and 0.5 (the lid); the column is COLUMN_FILL full on the average.
float columnAbove(vec3 p) {
  vec4 v;
  vec2 span;
  vec4 col = columnAt(p, v, span);
  float top = col.y * mix(1.0, 0.5, col.z);
  return EXT * fDensity * ${N(Kt)} * (fTop - fBase) * max(top - max(col.x, 0.0), 0.0);
}
`,xn=`#version 300 es
precision highp float;
precision highp sampler3D;
uniform vec2 uMapSize;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform vec3 uHorizonColor;
uniform vec3 uSkyTint;    // VC6b: the zenith's colour - the sky that lights a cloud's shaded side
uniform float uDusk;      // VC6b: how much of the low-sun look this frame takes (duskWeight) - the SUN's own angle and weight, so the MOON can never drive it
uniform int uSteps;
uniform int uLightSteps;
uniform vec4 uCellF[8];   // VC7c: the fall under each cell - its amount (0 none), its kind (0 rain, 1 snow)
uniform vec4 uCirrus;     // VC7d: the ice layer's cover (0 none), peak optical depth, the jet's offset east (metres); AUDIT 68: .w its boil (cloudClocks cirrusBoil)
uniform vec3 uCirrusLight;   // VC7d: the light on it (cirrusLight) - the sun at the ice's own elevation, else the moon
uniform vec3 uCirrusDir;     // ...and where that light comes from
out vec4 outColor;
const float PI = 3.14159265;
${bn}
// VC7c: a smooth 1D noise, periodic in its period - the streaks around a curtain's axis close on themselves.
// AUDIT-VC7 (G4): the lattice's values are an integer hash, which GLSL ES 3.00 defines exactly (unsigned arithmetic
// wraps); a sine hash's is whatever each GPU's sine does with a large argument.
float latticeHash(uint n) {
  n = (n << 13u) ^ n;
  n = n * (n * n * 15731u + 789221u) + 1376312589u;
  return float(n & 0x7fffffffu) / 2147483647.0;
}
float streakNoise(float x, float period) {
  float i = floor(x), f = fract(x);
  float a = latticeHash(uint(mod(i, period)));
  float b = latticeHash(uint(mod(i + 1.0, period)));
  return mix(a, b, f * f * (3.0 - 2.0 * f));
}
// VC7c: a curtain's weight across the ground at xz, 0 outside: its core's, thinning to its rim in the cell's own
// shape (AUDIT-VC7 R1: WEATHER3h's outline, the cell's shape at CURTAIN_SHARE of its size), inside its clip (WEATHER3g:
// a storm falls only where its front's core is, as its cloud stands only there)
float veilAcross(int i, vec2 xz, float rad) {
  float r = shapedDist(xz - uCell[i].xy, uCellS[i], uCellU[i]) / rad;
  float w = max(1.0 - r * r, 0.0);
  vec4 k = uCellK[i];
  if (k.z > 0.0) w *= 1.0 - smoothstep(k.z - k.w, k.z, shapedDist(xz - k.xy, uCellKS[i], uCellKU[i]));
  return w;
}
// VC7c: THE VEIL'S DEPTH along the ray from t = a to b, over its weight a metre: across the ground (veilAcross) times
// up the column (whole below the base yb, thinning linearly to nothing at yt) - by Simpson's rule, on a piece the
// caller has cut at the base, so the vertical term is smooth within it
const int VEIL_PANELS = 16;   // Simpson's panels a piece: 2.4% of the depth at worst over lobed outlines and clips (vc7c_curtains), exact on a circle
// SKY-2: and (y) the share of that depth the horizon takes - each sample faded by its OWN distance (veilFade), so a
// piece's aerial perspective never depends on where the nearest veil begins or on which side of the slab's start it falls
float veilFade(float t) { return 1.0 - exp(-t / ${N(At)}); }
vec2 veilPiece(int i, vec3 cam, vec3 dir, float a, float b, float rad, float yb, float yt) {
  if (b <= a) return vec2(0.0);
  float h = (b - a) / float(VEIL_PANELS);
  vec2 sum = vec2(0.0);
  for (int k = 0; k <= VEIL_PANELS; k++) {
    float t = a + h * float(k);
    float y = cam.y + dir.y * t;
    float up = y <= yb ? 1.0 : clamp((yt - y) / max(yt - yb, 1.0), 0.0, 1.0);
    float d = (k == 0 || k == VEIL_PANELS ? 1.0 : (k % 2 == 1 ? 4.0 : 2.0)) * veilAcross(i, cam.xz + dir.xz * t, rad) * up;
    sum += d * vec2(1.0, veilFade(t));
  }
  return sum * h / 3.0;
}
// VC7c: THE CURTAINS - the veils under the falling cells, analytic (no texture read): each cell's column from its
// foot to a little inside its base, in its own outline and clip, thinning toward the rim, streaked around its axis in
// two octaves (the shafts and their fibres, each faded to its mean where the map's texels could not hold it), the
// rim's streaks stopping short of the ground each by its own amount, gone as the eye comes under it.
// AUDIT-VC7 (B4): the ray is cut at tSplit, where the slab begins - front is the veil before it (premultiplied
// colour and transmittance, in its own aerial perspective), back the veil past it, which hangs among the slab's
// cloud and is composited in the march at tBack, its depth-weighted distance, under the slab's own perspective.
void curtains(vec3 cam, vec3 dir, float tSplit, out vec4 front, out vec4 back, out float tBack) {
  float tauF = 0.0, tauB = 0.0, tSum = 0.0;
  vec3 tintF = vec3(0.0), tintB = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    if (i >= uCellCount) break;
    vec4 F = uCellF[i];
    if (F.x <= 0.0) continue;
    float rad = uCell[i].z * ${N(Tt)};
    vec2 o = cam.xz - uCell[i].xy, d = dir.xz;
    float dd = dot(d, d);
    if (dd < 1e-8) continue;
    // gone as the eye comes under it - the falling rain takes over there; first, so the bearing below is never
    // taken at the axis (AUDIT-VC7 G5: atan(0, 0) is undefined)
    float near = smoothstep(0.5 * rad, 1.5 * rad, shapedDist(o, uCellS[i], uCellU[i]));
    if (near <= 0.0) continue;
    // the ray against the outline's bounding circle (its shape's reach at its widest), analytic
    vec4 S = uCellS[i], U = uCellU[i];
    float reach = rad * S.x * (1.0 + length(S.yz) + length(vec2(S.w, U.x)) + length(U.yz));
    float b = dot(o, d) / dd;
    float h2 = dot(o, o) - b * b * dd;   // the ray's closest approach to the axis, squared
    if (h2 >= reach * reach) continue;
    float hw = sqrt((reach * reach - h2) / dd);   // not 'half': GLSL ES 3.00 reserves it
    float yb = uCellA[i].x, yt = yb + ${N(kt)} * (uCellA[i].y - yb);   // the base, and the top it thins to inside the cell
    float up = max(dir.y, 1e-4);
    float ta = max(-b - hw, 0.0), tb = min(-b + hw, yt / up);
    if (tb <= ta) continue;
    vec2 e = o + d * ta;
    float around = atan(e.y, e.x) / (2.0 * PI) + 0.5;
    // a streak's width on the map, in texels: the arc between two streaks over the distance, against a texel's turn
    float span = rad * uMapSize.x / (${N(40)} * max(ta, rad));
    float s = 0.5 + ${N(.6)} * smoothstep(1.0, ${N(3)}, span) * (streakNoise(around * ${N(40)}, ${N(40)}) - 0.5)
                  + ${N(Dt)} * smoothstep(1.0, ${N(3)}, span / 3.0) * (streakNoise(around * ${N(120)}, ${N(120)}) - 0.5);
    float streak = 0.35 + 0.65 * s;
    // the ragged foot: the core's streaks reach the ground, the rim's stop short, each its own way - by how near the
    // core the ray passes (its closest approach)
    float core = veilAcross(i, cam.xz + d * clamp(-b, ta, tb), rad);
    float foot = min(yb * ${N(Ot)} * (1.0 - core) * (0.5 + s), 0.95 * yb);
    ta = max(ta, foot / up);
    if (tb <= ta) continue;
    float w = ${N(Et)} * F.x * streak * near;
    // the chord's pieces: below the base and above it, each side of the slab's start
    float tB = yb / up;
    float c0 = ta, c3 = tb, c1 = clamp(min(tB, tSplit), c0, c3), c2 = clamp(max(tB, tSplit), c1, c3);
    vec2 lo = veilPiece(i, cam, dir, c0, c1, rad, yb, yt), mid = veilPiece(i, cam, dir, c1, c2, rad, yb, yt), hi = veilPiece(i, cam, dir, c2, c3, rad, yb, yt);
    vec2 inF = w * (lo + (c2 <= tSplit ? mid : vec2(0.0))), inB = w * (hi + (c2 <= tSplit ? vec2(0.0) : mid));
    vec3 tint = mix(mix(uCloudShade * (1.0 - 0.6 * uCellB[i].x), uHorizonColor, 0.3), mix(uCloudLit, uHorizonColor, 0.4), F.y);   // rain the cell's own dark grey, snow pale
    // ASHFALL1: a tinted cell's veil is its tint's - its grey first (the sky's blue-grey times the ash's tint read neutral,
    // the audit's), then tinted; a word with none (white) is untouched
    float tinted = 1.0 - step(2.999, dot(uCellC[i].rgb, vec3(1.0)));
    tint = mix(tint, vec3(dot(tint, vec3(0.299, 0.587, 0.114))), tinted) * uCellC[i].rgb;
    tauF += inF.x; tintF += tint * (inF.x - inF.y) + uHorizonColor * inF.y;   // SKY-2: each sample in its own aerial perspective
    tauB += inB.x; tintB += tint * (inB.x - inB.y) + uHorizonColor * inB.y; tSum += inB.x * 0.5 * (max(ta, tSplit) + tb);
  }
  front = vec4(0.0, 0.0, 0.0, 1.0);
  back = vec4(0.0, 0.0, 0.0, 1.0);
  tBack = tauB > 0.0 ? tSum / tauB : 1e9;
  if (tauF > 0.0) { float Tv = exp(-tauF); front = vec4(tintF / tauF * (1.0 - Tv), Tv); }   // SKY-2: faded sample by sample
  if (tauB > 0.0) { float Tv = exp(-tauB); back = vec4(tintB / tauB * (1.0 - Tv), Tv); }
}
// VC7c: a ray with no slab to cut at - the horizon's own rows (where the rain meets the ground) carry the veil too
vec4 underCurtains(vec3 col, float T, vec3 cam, vec3 dir) {
  vec4 front, back;
  float tBack;
  curtains(cam, dir, 1e9, front, back, tBack);
  return vec4(front.rgb + front.a * col, T * front.a);
}
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / (4.0 * PI * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
// SKY-ARC (2026-10-19, a player's screenshot "BY THE RING"): THE AERIAL PERSPECTIVE IS THE LIGHT PATH'S - the share of the
// horizon's colour a sample takes is its own distance's, never the span list's. Spans only say where the march may skip
// air; read off where a sample's span BEGAN, the one deck took two fades either side of the locus where a cell's bounding
// column merged with the zone's slab (the column's wall at the zone's base - a horizontal circle, so a smooth conic on
// the sky), and drew a hard arc across it
float aerial(float t) { return 1.0 - exp(-min(t, 1e6) / 14000.0); }
// SKY-BAND: where the walk stops (aerial(FAR_M) is 0.9998), and the opacity of the rest metres of slab the walk left - a deck
// at the zone's cover, its coverage cut's own curve (density()), closing over FAR_REST_M of a whole deck
const float FAR_M = 120000.0;
const float FAR_REST_M = 10000.0;
float farA(float rest) { return 1.0 - exp(-max(rest, 0.0) * clamp(pow(uCover, 1.6), 0.05, 1.0) / FAR_REST_M); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// VC6b: a colour's HUE at luminance one. Every tint below is taken
// through this, so a tint can only move a colour's hue and never its
// brightness - the dusk must not be a way of turning the exposure up.
vec3 hue(vec3 c) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return l > 1e-3 ? c / l : vec3(1.0); }   // a colour with no light in it has no hue to lend: white, the tint that changes nothing
// toward the light: a short march; the optical depth it found (VC7e: the octaves and the ambient read it)
float lightDepth(vec3 p) {
  float sum = 0.0;
  float ds = (fTop - fBase) / float(uLightSteps) * 0.5;
  // VC6d: past exp(-6) no step can be seen - VC7e: of the furthest-seeing term the light takes here, the LAST octave
  // where the sky is a deck (lightOctaves), the single scattering where it is not (AUDIT-VC7 B1)
  float sees = deckWeight() > 0.0 ? ${N(G**2)} : 1.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uLightSteps) break;
    float step = ds * (1.0 + float(i) * 0.6);
    p += uLightDir * step;
    sum += density(p, 0.0) * step;   // the field itself, not a blurred level - a blurred one never occludes
    if (sum * EXT * sees > 6.0) break;
  }
  return sum * EXT;
}
// VC7e: the light a point takes from the sun through depth tau, at the phase for its angle - octave 0 is Beer's law
// with the powder term (the single scattering it always was), each further octave i a share of the light carried on
// by scattering again: MS_A^i of it, reaching MS_B^i as deep, its phase flattened MS_C^i of the way toward
// isotropic (Wrenninge), the whole divided by the octaves' total share so no depth takes more than an unshadowed
// path. AUDIT-VC7 (B1): the octaves are a DECK's - deck weighs them in, and a fair sky (0) takes exactly the
// single scattering it was tuned with, the way the ambient's column is weighed in.
float lightOctaves(float tau, float phase, float deck) {
  float powder = 1.0 - exp(-tau * 2.0);
  float single = exp(-tau) * mix(1.0, powder, 0.4) * phase;
  float multi = 0.0, a = ${N(W)}, b = ${N(G)}, c = ${N(ht)};
  for (int o = 1; o < 3; o++) { multi += a * exp(-b * tau) * mix(1.0, phase, c); a *= ${N(W)}; b *= ${N(G)}; c *= ${N(ht)}; }
  return mix(single, (single + multi) / ${N(gt())}, deck);
}
// VC7d: THE ICE LAYER - where the ray meets the shell CIRRUS_ALT_M up over a round earth (the stable root: no
// cancellation at the zenith, finite at the horizon), read once from the shape volume stretched down the westerly jet
// and its fibres from the detail volume, lit by the ice's own sun in hard forward scatter, fading into the horizon's
// haze. Returns its premultiplied colour and transmittance; the slab stands in front of it.
vec4 cirrus(vec3 cam, vec3 dir) {
  if (uCirrus.x <= 0.0 || dir.y <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  const float R = ${N(L)}, H = ${N(K)};
  float t = (2.0 * R * H + H * H) / (R * dir.y + sqrt(R * R * dir.y * dir.y + 2.0 * R * H + H * H));
  vec2 q = cam.xz + dir.xz * t + uShift;
  q.x -= uCirrus.z;   // the jet carries it east
  float mip = clamp(log2(t / 15000.0), 0.0, 4.0);
  // where the high air holds ice at all: the cover sets how much of this slow round field is in
  float patchField = textureLod(uShape, vec3(q.x, 0.61 * SHAPE_M, q.y) / (SHAPE_M * ${N(16)}), 0.0).g;
  float patchIn = smoothstep(1.0 - uCirrus.x - 0.12, 1.0 - uCirrus.x + 0.12, patchField);
  if (patchIn <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  // the wisps, bent gently across the jet by the slow field (mare's tails)
  float bend = (textureLod(uShape, vec3(q.x, 0.47 * SHAPE_M, q.y) / (SHAPE_M * ${N(16)}), 0.0).b - 0.5) * ${N(Rt)};
  vec4 sk = textureLod(uShape, vec3(q.x / (SHAPE_M * ${N(16)}), 0.83 + uCirrus.w, (q.y + bend) / (SHAPE_M * ${N(1)})), mip + 1.0);   // a mip soft: the volume's texels, stretched this far, jag a wisp's edge
  float wispAt = ${N(Ft)} - ${N(It)} * uCirrus.x;
  float streak = smoothstep(wispAt, wispAt + ${N(Lt)}, sk.g * 0.6 + sk.b * 0.4);
  if (streak <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  // the striations down each wisp: smooth fbm of the detail volume, long down the jet, a mip softer than the map
  float fib = textureLod(uDetail, vec3(q.x / (DETAIL_M * ${N(48)}), 0.29, (q.y + bend) / (DETAIL_M * ${N(1)})), mip + 1.0).g;
  float d = patchIn * streak * mix(1.0, fib, ${N(Pt)});
  float a = 1.0 - exp(-uCirrus.y * d);
  a *= exp(-t / ${N(Bt)});   // gone into the horizon's haze
  if (a <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  float phase = min(hg(dot(dir, uCirrusDir), ${N(Vt)}) * 4.0 * PI, 4.0);
  vec3 c = uCirrusLight * ${N(Ht)} * mix(1.0, phase, ${N(Ut)}) + uCloudLit * ${N(Wt)};
  return vec4(c * a, 1.0 - a);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uMapSize;
  float az = uv.x * 2.0 * PI, el = uv.y * 0.5 * PI;
  vec3 dir = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el));
  vec3 cam = vec3(uCamXZ.x, 0.0, uCamXZ.y);
  // DSH1: the rows the slab cannot be reached from are the AERIAL FADE'S
  // colour at full opacity, not clear sky. They used to write "no cloud,
  // nothing absorbed", which let whatever the dome drew in the last
  // quarter-degree through the lid - under Dynamic Skies the bare
  // in-scattering strip, a hard red line at dusk under a full overcast.
  // The far early-out below already answers uHorizonColor; this is the
  // same answer for the near one.
  if (dir.y <= 0.004) { outColor = underCurtains(uHorizonColor, 0.0, cam, dir); return; }
  // the march covers the slab, or the first 24 km of it at a grazing
  // angle - the aerial fade takes the rest, so the deck reaches the
  // horizon instead of stopping short of it in a rim of bare dome.
  // SLAB-SPAN: the slab is THIS RAY's - its spans (raySpans), their first 24 km walked and the air between them jumped
  float len = raySpans(cam, dir);
  float t0 = spanA[0];
  // SKY-BAND: THE SLAB THE WALK DOES NOT REACH IS THE HORIZON'S, BY ITS OWN LENGTH. The walk is the spans' first 24 km and
  // never past FAR_M (aerial() is 0.9998 there - a sample past it is the horizon's colour whatever it finds); what of the
  // spans it leaves (rest) is laid in that colour at the opacity its length gives a deck of the zone's cover (farA). One
  // law for every ray - the far early-out is its answer with nothing walked - so no span's start can leave a row bare to
  // the dome: a cell's empty column took the walk short of the zone's deck and the dome's own sunset strip showed through
  // in steps at the horizon (the map's lane at dusk)
  if (t0 >= FAR_M) { float a = farA(len); outColor = underCurtains(uHorizonColor * a, 1.0 - a, cam, dir); return; }
  float walk = min(len, 24000.0);
  float t1 = t0, left = walk;   // where the spans' first walk metres end
  for (int k = 0; k < SPANS; k++) {
    if (k >= spanN) break;
    float l = spanB[k] - spanA[k];
    if (l >= left) { t1 = spanA[k] + left; break; }
    left -= l; t1 = spanB[k];
  }
  t1 = min(t1, FAR_M);
  float rest = len;
  for (int k = 0; k < SPANS; k++) { if (k >= spanN) break; rest -= max(min(spanB[k], t1) - spanA[k], 0.0); }
  float ds = walk / float(uSteps);
  float coarse = ds * 3.0;   // VC6d: the stride over empty air
  fReach = coarse;   // VC7c: how near a cell's rim must be to count
  float jit = hash12(gl_FragCoord.xy);
  float t = t0 + ds * jit;
  int span = 0;
  // aerial perspective: a far bank takes the horizon's colour - by each sample's own distance (aerial; SLAB-SPAN made it
  // a span's own, so a storm near and the deck far behind it on one ray were each faded by their own distance; SKY-ARC
  // takes it the last step, off the span list entirely - a span's start moved with the cells' bounding columns, not the
  // light)
  float cosTheta = dot(dir, uLightDir);
  float phase = min(mix(hg(cosTheta, 0.55), hg(cosTheta, -0.1), 0.4) * 4.0 * PI, 2.5);   // the average over the sphere is 1; the forward peak capped
  // ═══ VC6b: THE LOW SUN ══════════════════════════════════════════════
  // Mac: "in the evening when the sun is setting and the sky is golden,
  // clouds arent influenced by the sun". Three terms, all of them
  // WEIGHTED BY HOW LOW THE SUN IS and all of them zero by day, so noon
  // is the picture it was:
  //   low    - 0 above 17 degrees, 1 at and below the horizon, and 0
  //            at night: it is computed on the CPU (duskWeight) from
  //            the SUN's own direction and weight, never from
  //            uLightDir, which is the MOON's once the sun is down.
  //   toward - 0 looking away from the sun, 1 looking at it. At dusk
  //              the sky is not one colour: the half of it the sun is in
  //              is gold and the other half is blue, and a cloud takes
  //              whichever half it stands in.
  //   sideLit- by day the light comes from ABOVE, so a cloud's top is
  //              lit and its underside is the shade colour; at sunset it
  //              comes from the SIDE, and the underside is the part that
  //              burns. The ambient's height ramp rolls over to match.
  // The direct term's gain opens with it (0.7 -> 1.05): a rim lit by a
  // sun on the horizon is the brightest thing in the sky.
  float low = uDusk;
  float toward = clamp(cosTheta * 0.5 + 0.5, 0.0, 1.0);
  vec3 duskTint = mix(hue(uSkyTint), hue(uLightColor), toward);
  float gain = mix(0.7, 1.05, low);
  vec3 col = vec3(0.0);
  float T = 1.0;
  int empty = 0;   // VC6d: how many steps in a row have found nothing
  bool strode = false;   // VC7c: whether the last step was a stride - only a stride is backed out
  // VC7c: the curtains, cut where the slab begins (AUDIT-VC7 B4) - the veil past it hangs among the slab's cloud
  vec4 front, back;
  float tBack;
  curtains(cam, dir, t0, front, back, tBack);
  bool veiled = back.a >= 1.0;
  resolveAt((cam + dir * t0).xz);   // WEATHER2c: the zone's terms, and the cell at the slab's foot
  for (int i = 0; i < 96; i++) {
    // VC6d: the ray may now finish BEFORE its step budget (it strides
    // over empty air) or need a few steps more than it (each stride it
    // backs out of costs one). The slack is what buys back the second
    // case - without it a ray that crosses several banks could stop
    // short of t1 and lose the far one.
    // SLAB-SPAN: past a span's end, on to the next - the air between holds no cloud, so it costs no step
    while (span < spanN && t > spanB[span]) span++;
    if (span >= spanN) break;
    if (t < spanA[span]) { t = spanA[span] + ds * jit; strode = false; empty = 0; }
    if (i >= uSteps + 12 || t > t1) break;
    vec3 p = cam + dir * t;
    if (uCellCount > 0) resolveAt(p.xz);   // WEATHER2c: the profile where this step is
    float mip = clamp(t / 12000.0, 0.0, 2.0);
    float rho = density(p, mip);
    // ═══ VC6d: EMPTY-SPACE SKIPPING ═══════════════════════════════════
    // A scattered sky is mostly air: at a sunny cover of 0.32 most of
    // the slab a ray crosses holds no cloud at all, and every one of
    // those steps used to cost the same as a step inside a cloud. After
    // four empty steps the ray strides three times as far; the step it
    // first finds cloud on, it backs the stride out and walks in fine,
    // so the cloud's EDGE is never resolved coarsely - which is the
    // whole reason a plain 'take bigger steps' would have shown.
    if (rho <= 0.0) { empty++; strode = empty > 4 && fSkip > 0.5; t += strode ? coarse : ds; continue; }   // VC7c: a stride only on a zero that holds for one
    if (strode) { t -= coarse; strode = false; empty = 0; continue; }
    empty = 0;
    // VC7c: the veil past the slab's start goes in before the first cloud behind it - only a lit sample can stand in
    // front of it or behind it, so the empty air between needs no order
    if (!veiled && tBack <= t) { col += T * back.rgb; T *= back.a; veiled = true; }   // SKY-2: already in its own aerial perspective
    {
      float h = clamp((p.y - fBase) / max(fTop - fBase, 1.0), 0.0, 1.0);
      float tau = lightDepth(p);
      float deckHere = deckWeight();   // VC7e: how much of a deck the sky is here (AUDIT-VC7 B3: never a fog's)
      // the ambient carries the field's own low-frequency structure, so a
      // lid is mottled and an underside is not one flat grey
      float mottle = textureLod(uShape, vec3(p.x + uShift.x - uDrift.x, p.y, p.z + uShift.y - uDrift.y) / MOTTLE_M, 1.0).g;   // WIND4: the same sign as the density above - the mottle rides the same air
      float sideLit = mix(h, 0.25 * h + 0.75, low);   // VC6b: top-lit by day, whole-lit at dusk
      // WEATHER2c: a cell's grey pulls the lit colour toward the shade's, so a storm under a sunny zone is a storm's colour
      vec3 ambient = mix(uCloudShade, uCloudLit, sideLit * (1.0 - fGrey)) * (0.75 + 0.5 * mottle) * (1.0 - 0.5 * fDark * (1.0 - h)) * fTint;   // WEATHER2d: the cell's tint
      ambient *= mix(vec3(1.0), duskTint, low * 0.8);   // VC6b: gold toward the sun, blue away from it - a hue, never a brightness
      // VC7e: the sky's light comes DOWN through a deck - a thick core's underside darker than a thin place's. Weighted
      // by how much of a deck the sky is (the cells' own weight): a fair or cloudy sky's looks were tuned with the
      // ambient whole, and a low sun's gold rides it (VC6b), so they keep it
      ambient *= mix(1.0, max(${N(vt)}, exp(-columnAbove(p) * ${N(_t)})), deckHere);
      float light = lightOctaves(tau, phase, deckHere);   // VC7e: the octaves - a deck's
      vec3 S = uLightColor * light * gain * (1.0 - 0.8 * fDark) * (1.0 - 0.5 * fGrey) * fTint + ambient;
      float Ti = exp(-rho * EXT * ds);
      col += T * mix(S, uHorizonColor, aerial(t)) * (1.0 - Ti);
      T *= Ti;
      if (T < 0.01) break;
    }
    t += ds;
  }
  if (!veiled) { col += T * back.rgb; T *= back.a; }   // VC7c: behind every cloud the march lit; SKY-2: already faded
  { float a = farA(rest); col += T * uHorizonColor * a; T *= 1.0 - a; }   // SKY-BAND: the slab past the walk
  vec4 ice = cirrus(cam, dir);   // VC7d: far above the slab - behind it along the ray
  col += T * ice.rgb;
  T *= ice.a;
  outColor = vec4(front.rgb + front.a * col, T * front.a);   // VC7c: the veil before the slab's start stands in front of all of it
}`,Sn=`#version 300 es
precision highp float;
precision highp sampler3D;
uniform vec2 uMapSize;
uniform vec2 uOrigin;      // the square's corner, world metres
uniform float uExtent;     // its side
uniform vec3 uLightDir;
uniform int uSteps;
out vec4 outColor;
${bn}
void main() {
  if (uLightDir.y <= 0.05) { outColor = vec4(1.0); return; }   // no sun to shadow: the moon casts none
  vec2 g = uOrigin + gl_FragCoord.xy / uMapSize * uExtent;
  float len = raySpans(vec3(g.x, 0.0, g.y), uLightDir);   // SLAB-SPAN: this ground point's own spans toward the sun
  // the steps follow the path: a low sun's long slant is sampled no
  // coarser than 150 m, the tier's count the floor, 24 the ceiling
  int steps = min(24, max(uSteps, int(ceil(len / 150.0))));
  float ds = len / float(steps);
  float t = spanA[0] + ds * 0.5;
  int span = 0;
  float sum = 0.0;
  resolveAt(g);   // WEATHER2c: the zone's terms, and the cell over this ground
  for (int i = 0; i < 24; i++) {
    if (i >= steps) break;
    // SLAB-SPAN: the steps are the spans' length laid end to end - a step past one span's end goes on in the next
    while (span < spanN && t > spanB[span]) { float over = t - spanB[span]; span++; if (span < spanN) t = spanA[span] + over; }
    if (span >= spanN) break;
    vec3 p = vec3(g.x, 0.0, g.y) + uLightDir * t;
    if (uCellCount > 0) resolveAt(p.xz);   // WEATHER2c: a slanted sun's ray may leave the cell
    sum += density(p, 0.5) * ds;
    t += ds;
  }
  float T = exp(-sum * EXT);
  outColor = vec4(T, T, T, 1.0);
}`,Cn=`#version 300 es
precision highp float;
in vec2 vNdc;
uniform sampler2D uMap;
uniform float uYaw;
uniform float uPitch;
uniform float uTanHalfFov;
uniform float uAspect;
uniform float uFlash;     // lightning: the WHOLE sky lit for the frame (the march writes one stripe a frame; the flash cannot ride it)
uniform vec4 uBolt;       // WEATHER3d: a DISTANT storm's strike - xyz the direction to its cloud, w its light
uniform float uBoltCos;   // ...and the cosine of the cone its cloud fills from here
uniform float uDread;     // EVENT1: the live event's grade, 0 = none
uniform float uBrass;     // AUDIT SD III (V8): the brass air's, 0 = none
out vec4 outColor;
const float PI = 3.14159265;
${te}
${ne}
${n}
// CLOUD-SQUARE (FIELD BUGS 2026-10-01 #3): "Clouds in the distance sometimes look square". A map texel is a third of
// a degree (two thirds on the low tier) - 6 to 23 screen pixels - and each was marched from its own jittered start,
// so a far cloud a few texels across, magnified by one bilinear tap, was a cluster of soft squares. A cubic B-spline
// over the same texels, in four bilinear taps: the texel grid no longer shows, and the jitter between neighbours
// is smoothed with it. The map wraps round in azimuth and clamps at its rows, as the one tap did.
vec4 mapBicubic(vec2 uv) {
  vec2 size = vec2(textureSize(uMap, 0));
  vec2 st = uv * size - 0.5;
  vec2 i = floor(st), f = st - i;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 t0 = (i - 0.5 + w1 / g0) / size, t1 = (i + 1.5 + w3 / g1) / size;
  return g0.y * (g0.x * texture(uMap, t0) + g1.x * texture(uMap, vec2(t1.x, t0.y)))
       + g1.y * (g0.x * texture(uMap, vec2(t0.x, t1.y)) + g1.x * texture(uMap, t1));
}
void main() {
  vec3 ray = normalize(vec3(vNdc.x * uTanHalfFov * uAspect, vNdc.y * uTanHalfFov, 1.0));
  float cp = cos(uPitch), sp = sin(uPitch);
  vec3 r1 = vec3(ray.x, ray.y * cp + ray.z * sp, -ray.y * sp + ray.z * cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  vec3 dir = normalize(vec3(r1.x * cy + r1.z * sy, r1.y, -r1.x * sy + r1.z * cy));
  float el = asin(clamp(dir.y, -1.0, 1.0));
  // DSH1 (2026-09-20, Mac: "The far away horizon is still viewable even
  // though it's cloudy"): THE LID CLEARS THE HORIZON BY A SKIRT. The
  // composite discarded at the horizon exactly, and a dome's own last
  // half-degree is not a half-degree of nothing: under Dynamic Skies it
  // is the bare in-scattering strip (Unity's procedural skybox lerps sky
  // to ground over SKY_GROUND_THRESHOLD, 0.57 degrees), which is red at
  // dusk - so a full overcast lid ended in a hard sunset line wherever
  // the streamed world did not reach the horizon. The lid now carries
  // the map's bottom row down over that strip and stops. It is a skirt,
  // not a floor: past it the dome is the dome again, so nothing about a
  // clear sky's ground half changes, and only sky pixels reach this pass
  // at all (the far plane under LEQUAL).
  if (el <= -0.012) discard;
  float az = atan(dir.x, dir.z);
  vec2 uv = vec2(az / (2.0 * PI), max(el, 0.0) / (0.5 * PI));   // DSH1: the bottom row over the skirt
  vec4 c = mapBicubic(uv);   // CLOUD-SQUARE: never one bilinear tap - a texel is 6 to 23 screen pixels
  // WEATHER3d: the distant strike lights its own cloud and nothing else - the cone its disc fills from here, soft at
  // the rim - on the cloud's own radiance (c.rgb carries its opacity), so clear sky in that direction stays dark
  float bolt = uBolt.w * smoothstep(uBoltCos, mix(uBoltCos, 1.0, 0.6), dot(dir, uBolt.xyz));
  // EVENT1: THE CLOUD GRADED, NOT ITS PREMULTIPLIED SUM - c.rgb carries the cloud's opacity (1 - c.a: the composite
  // is sky * T + cloud), so the grade reads the cloud's own colour and puts the opacity back; clear sky adds nothing
  float op = 1.0 - c.a;
  vec3 cloud = op > 1e-4 ? brassGrade(dreadGrade(c.rgb / op, uDread), uBrass) * op : c.rgb;   // AUDIT SD III (V8): the brass air's after the dread's
  // BANTHA1: THE JUNGLE'S HAZE IN FRONT OF THE CLOUD - over a sky this pass blends onto (sky * T + cloud) the dome
  // already took it (render/hazeGlsl.js hazeSky), so the cloud's own light dims by it and the share of the haze it hides
  // (its opacity) is laid back: the composite reads mix(cloud over sky, haze, m) exactly
  float hm = hazeSkyMix(dir.y);
  outColor = vec4(cloud * (1.0 + uFlash * 2.0 + bolt * 3.0) * (1.0 - hm) + op * hm * uHazeSky.rgb, c.a);
}`,wn=Object.freeze([[$,xn],[$,Sn],[$,Cn],[$,`#version 300 es
precision highp float;
in vec2 vNdc;
uniform sampler2D uMap;
out vec4 outColor;
void main() { outColor = vec4(texture(uMap, vNdc * 0.5 + 0.5).rrr, 1.0); }`]]),Tn=`uShape.uDetail.uCover.uSoft.uBase.uTop.uDensity.uFlat.uShear.uDark.uVary.uCellCount.uCell.uCellA.uCellB.uCellC.uCellK.uCellS.uCellU.uCellKS.uCellKU.uDrift.uShift.uCamXZ.uEvolve.uCoverDrift`.split(`.`),En=[...Tn,`uMapSize`,`uLightDir`,`uLightColor`,`uCloudLit`,`uCloudShade`,`uHorizonColor`,`uSkyTint`,`uDusk`,`uSteps`,`uLightSteps`,`uCellF`,`uCirrus`,`uCirrusLight`,`uCirrusDir`],Dn=[...Tn,`uMapSize`,`uOrigin`,`uExtent`,`uLightDir`,`uSteps`],On=[`uMap`,`uYaw`,`uPitch`,`uTanHalfFov`,`uAspect`,`uFlash`,`uBolt`,`uBoltCos`,`uDread`,`uBrass`,`uHazeSky`],kn=class{constructor(e,t=`default`,n=[0,0,e.drawingBufferWidth,e.drawingBufferHeight]){this.gl=e,this.q=F[t]??F.default,this.noise=new st(e,n),this.map=c(e,this.q.width,this.q.height,{filter:`LINEAR`,wrapS:`REPEAT`,wrapT:`CLAMP_TO_EDGE`}),this.white=new Uint8Array(this.q.shadow*this.q.shadow*4).fill(255),this.shadowMap=c(e,this.q.shadow,this.q.shadow,{filter:`LINEAR`,wrap:`CLAMP_TO_EDGE`,data:this.white}),this.shadowScratch=c(e,this.q.shadow,this.q.shadow,{filter:`LINEAR`,wrap:`CLAMP_TO_EDGE`,data:this.white}),this.vao=e.createVertexArray(),e.bindVertexArray(this.vao);let r=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,r),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null);let[i,a,o,s]=wn;this.marchProgram=l(e,...i),this.shadowProgram=l(e,...a),this.compositeProgram=l(e,...o),this.viewProgram=l(e,...s),this.mu={};for(let t of En)this.mu[t]=e.getUniformLocation(this.marchProgram,t);this.su={};for(let t of Dn)this.su[t]=e.getUniformLocation(this.shadowProgram,t);this.cu={};for(let t of On)this.cu[t]=e.getUniformLocation(this.compositeProgram,t);this.vu={uMap:e.getUniformLocation(this.viewProgram,`uMap`)},this.profile=null,this.weather=null,this.state=null,this.row=null,this.drift=[0,0],this.shift=[0,0],this.cam=[0,0],this.flash=0,this.dread=0,this.brass=0,this.hazeSky=new Float32Array(4),this.bolt=null,this.cells=[],this.testCellSpec=null,this.testCell=null,this._packed={c:new Float32Array(32),a:new Float32Array(32),b:new Float32Array(32),t:new Float32Array(32),k:new Float32Array(32),s:new Float32Array(32),u:new Float32Array(32),ks:new Float32Array(32),ku:new Float32Array(32),count:0},this.stripe=0,this.pace=8,this.shadowPace=8,this.sweeps=0,this.wholeFirstSweep=!1,this.origin=null,this.mapOrigin=null,this.shadowStripe=0,this.shadowFull=!0,this.shadowMarched=!1,this.pendingShift=null,this._fieldPre=null}offsetOrigin(e){this.shift[0]-=e[0],this.shift[1]-=e[2],this.cam[0]+=e[0],this.cam[1]+=e[2],this.origin&&(this.origin[0]+=e[0],this.origin[1]+=e[2]),this.mapOrigin&&(this.mapOrigin[0]+=e[0],this.mapOrigin[1]+=e[2]),this.testCell&&(this.testCell.x+=e[0],this.testCell.z+=e[2])}setState(e,t,n,r,i,a=0,o=null,s=null){this.state=e,this.row=t,this.testCellSpec&&!this.testCell&&o&&(this.testCell=pn(this.testCellSpec,o)),this.conv=rn(e.minuteOfDay??((e.minutes??0)%1440+1440)%1440);let c=s??[];this.cells=un(this.testCell?[...c,this.testCell]:c,this.q.cells??8).map(e=>an(e,this.conv));let l=J[n]??J.sunny;this.profile=hn(this.profile,l,r),this.weather=n,this.cirrusCover=mn(this.cirrusCover,Gt[n]??Gt.sunny,r),this.fair=mn(this.fair,+!!$t.includes(n),r),this.drift=[U(i[0]*z),U(i[1]*z)],this.clocks=X(e.minutes??0,[i[0]*z,i[1]*z]),this.flash=a,o&&(this.cam[0]=o[0],this.cam[1]=o[2]);let u=yn(this.cam[0],this.cam[1]);if(!this.origin)this.origin=u,this.mapOrigin=[u[0],u[1]],this.shadowFull=!0;else if(Math.abs(u[0]-this.origin[0])>.001||Math.abs(u[1]-this.origin[1])>.001){let e=q/this.q.shadow,t=Math.round((u[0]-this.origin[0])/e),n=Math.round((u[1]-this.origin[1])/e);this.pendingShift=[(this.pendingShift?.[0]??0)+t,(this.pendingShift?.[1]??0)+n],this.origin=u}}_shiftShadowMap(e,n,r){let i=this.gl,o=this.q.shadow;if(Math.abs(e)>=o||Math.abs(n)>=o){this.shadowFull=!0,this.pendingShift=null;return}let s=this.shadowScratch,c=this.shadowMap;a(i,s,r,()=>{}),this.shadowStrips=[],e!==0&&this.shadowStrips.push([e>0?o-e:0,0,Math.abs(e),o]),n!==0&&this.shadowStrips.push([0,n>0?o-n:0,o,Math.abs(n)]),i.bindFramebuffer(i.READ_FRAMEBUFFER,c.fbo),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,s.fbo);let l=Math.max(0,e),u=Math.min(o,o+e),d=Math.max(0,n),f=Math.min(o,o+n);i.blitFramebuffer(l,d,u,f,l-e,d-n,u-e,f-n,i.COLOR_BUFFER_BIT,i.NEAREST),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,t()),this.shadowMap=s,this.shadowScratch=c,this.mapOrigin=[this.origin[0],this.origin[1]],this.pendingShift=null}jump(){this.profile=null,this.cirrusCover=null,this.fair=null,this.stripe=0,this.shadowFull=!0}setBolt(e){this.bolt=e?fn(e,this.cam):null}get shadow(){return!this.mapOrigin||!this.shadowMarched?null:{map:this.shadowMap.tex,rect:[this.mapOrigin[0],this.mapOrigin[1],1/q,1],sky:this.sweeps>0?this.map.tex:null}}_fieldUniforms(e,t=null){let n=this.gl,r=this.row,i=this.profile;t||(n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_3D,this.noise.shape.tex),n.activeTexture(n.TEXTURE1),n.bindTexture(n.TEXTURE_3D,this.noise.detail.tex)),n.uniform1i(e.uShape,0),n.uniform1i(e.uDetail,1);let a=t?t.zone:on(i,this.conv,this.fair??0);n.uniform1f(e.uCover,r.cover),n.uniform1f(e.uSoft,r.soft),n.uniform1f(e.uBase,i.base),n.uniform1f(e.uTop,a.top),n.uniform1f(e.uDensity,i.density),n.uniform1f(e.uFlat,i.flat),n.uniform1f(e.uShear,i.shear),n.uniform1f(e.uDark,i.dark),n.uniform1f(e.uVary,i.vary??0);let o=t?t.k:Q(this.cells,this.q.cells??8,this._packed);n.uniform1i(e.uCellCount,o.count),o.count>0&&(n.uniform4fv(e.uCell,o.c),n.uniform4fv(e.uCellA,o.a),n.uniform4fv(e.uCellB,o.b),n.uniform4fv(e.uCellC,o.t),n.uniform4fv(e.uCellK,o.k),n.uniform4fv(e.uCellS,o.s),n.uniform4fv(e.uCellU,o.u),n.uniform4fv(e.uCellKS,o.ks),n.uniform4fv(e.uCellKU,o.ku)),n.uniform2f(e.uDrift,this.drift[0],this.drift[1]),n.uniform2f(e.uShift,t?t.sx:U(this.shift[0]),t?t.sy:U(this.shift[1])),n.uniform2f(e.uCamXZ,this.cam[0],this.cam[1]);let s=t?t.ck:this.clocks??X(0,[0,0]);n.uniform3f(e.uEvolve,s.evolve[0],s.evolve[1],s.evolve[2]),n.uniform2f(e.uCoverDrift,s.coverDrift[0],s.coverDrift[1])}update(e){if(!this.state||!this.profile)return;let t=this.gl,n=this.q,r=this.state,i=this.profile,o=gn(r,i);t.disable(t.DEPTH_TEST),t.depthMask(!1),t.disable(t.CULL_FACE),t.disable(t.BLEND),t.bindVertexArray(this.vao),this.pendingShift&&this._shiftShadowMap(this.pendingShift[0],this.pendingShift[1],e),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_3D,this.noise.shape.tex),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_3D,this.noise.detail.tex);let s=this._fieldPre??={zone:null,k:null,sx:0,sy:0,ck:null};s.zone=on(i,this.conv,this.fair??0),s.k=Q(this.cells,n.cells??8,this._packed),s.sx=U(this.shift[0]),s.sy=U(this.shift[1]),s.ck=this.clocks??X(0,[0,0]);{let i=this.mu;this.stripe===0&&(this.pace=ut(this.row?.cover,this.cells.length));let c=this.wholeFirstSweep&&this.sweeps===0?n.height:Math.ceil(n.height/this.pace),l=this.stripe*c;t.useProgram(this.marchProgram),this._fieldUniforms(i,s),t.uniform2f(i.uMapSize,n.width,n.height),t.uniform3fv(i.uLightDir,o.dir),t.uniform3fv(i.uLightColor,o.color),t.uniform3fv(i.uCloudLit,r.cloudLit),t.uniform3fv(i.uCloudShade,r.cloudShade),t.uniform3fv(i.uHorizonColor,r.horizon),t.uniform3fv(i.uSkyTint,r.zenith),t.uniform1f(i.uDusk,vn(r.sunDir[1],o.day)),t.uniform1i(i.uSteps,n.steps),t.uniform1i(i.uLightSteps,n.light),this._packed?.count>0&&t.uniform4fv(i.uCellF,this._packed.f);let u=_n(r);t.uniform4f(i.uCirrus,this.cirrusCover??0,Nt,this.clocks?.cirrus??0,this.clocks?.cirrusBoil??0),t.uniform3fv(i.uCirrusLight,u.color),t.uniform3fv(i.uCirrusDir,u.dir),a(t,this.map,e,()=>{t.viewport(0,l,n.width,Math.min(c,n.height-l)),t.drawArrays(t.TRIANGLES,0,3)}),this.stripe++,this.stripe*c>=n.height&&(this.stripe=0,this.sweeps++)}{let i=this.su;!this.shadowFull&&this.shadowStripe===0&&(this.shadowPace=this.pace);let o=this.shadowFull?n.shadow:Math.ceil(n.shadow/this.shadowPace),c=this.shadowFull?0:this.shadowStripe*o;t.useProgram(this.shadowProgram),this._fieldUniforms(i,s),t.uniform2f(i.uMapSize,n.shadow,n.shadow),t.uniform2f(i.uOrigin,this.origin[0],this.origin[1]),t.uniform1f(i.uExtent,q),t.uniform3fv(i.uLightDir,r.sunDir),t.uniform1i(i.uSteps,n.shadowSteps),a(t,this.shadowMap,e,()=>{if(!this.shadowFull&&this.shadowStrips)for(let[e,n,r,i]of this.shadowStrips)t.viewport(e,n,r,i),t.drawArrays(t.TRIANGLES,0,3);t.viewport(0,c,n.shadow,Math.min(o,n.shadow-c)),t.drawArrays(t.TRIANGLES,0,3)}),this.shadowStrips=null,this.shadowFull?(this.shadowFull=!1,this.shadowMarched=!0,this.mapOrigin=[this.origin[0],this.origin[1]]):(this.shadowStripe++,this.shadowStripe*o>=n.shadow&&(this.shadowStripe=0))}t.bindVertexArray(null),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_3D,null),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_3D,null),t.depthMask(!0),t.enable(t.DEPTH_TEST),t.enable(t.CULL_FACE)}draw(e,t,n,r){if(this.sweeps===0)return;let i=this.gl,a=this.cu;i.useProgram(this.compositeProgram),i.enable(i.DEPTH_TEST),i.depthFunc(i.LEQUAL),i.depthMask(!1),i.disable(i.CULL_FACE),i.enable(i.BLEND),i.blendFuncSeparate(i.ONE,i.SRC_ALPHA,i.ZERO,i.ONE),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,this.map.tex),i.uniform1i(a.uMap,0),i.uniform1f(a.uYaw,e),i.uniform1f(a.uPitch,t),i.uniform1f(a.uTanHalfFov,Math.tan(n/2)),i.uniform1f(a.uAspect,r),i.uniform1f(a.uFlash,this.flash),i.uniform1f(a.uDread,this.dread),i.uniform1f(a.uBrass,this.brass),i.uniform4fv(a.uHazeSky,this.hazeSky);let o=this.bolt;i.uniform4f(a.uBolt,o?o.dir[0]:0,o?o.dir[1]:1,o?o.dir[2]:0,o?o.strength:0),i.uniform1f(a.uBoltCos,o?o.cos:1),i.bindVertexArray(this.vao),i.drawArrays(i.TRIANGLES,0,3),i.bindVertexArray(null),i.bindTexture(i.TEXTURE_2D,null),i.disable(i.BLEND),i.depthFunc(i.LESS),i.depthMask(!0),i.enable(i.CULL_FACE)}drawShadowView(){if(!this.origin)return;let e=this.gl;e.useProgram(this.viewProgram),e.disable(e.DEPTH_TEST),e.depthMask(!1),e.disable(e.CULL_FACE),e.disable(e.BLEND),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.shadowMap.tex),e.uniform1i(this.vu.uMap,0),e.bindVertexArray(this.vao),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null),e.bindTexture(e.TEXTURE_2D,null),e.depthMask(!0),e.enable(e.DEPTH_TEST),e.enable(e.CULL_FACE)}};export{de as A,he as C,Pe as D,le as E,xe as F,Ue as I,Fe as L,v as M,Re as N,_ as O,Ie as P,Be as S,ge as T,oe as _,Tt as a,be as b,kn as c,st as d,tt as f,Ve as g,He as h,kt as i,We as j,pe as k,cn as l,D as m,wn as n,F as o,nt as p,Et as r,J as s,I as t,ot as u,Oe as v,me as w,Se as x,_e as y};