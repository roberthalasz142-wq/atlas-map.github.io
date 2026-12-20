'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const icons={
search:'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
expand:'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',shrink:'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
x:'M6 6l12 12M6 18L18 6',layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
chev:'M6 15l6-6 6 6',plus:'M12 4v16M4 12h16',minus:'M4 12h16',
target:'M12 2v3m10 7h-3M2 12h3m7 7v3M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
country:'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16',
capital:'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4L7 14.5l-5-5 7-1z',
city:'M2 21h20M4 21V8h7v13m0-16V3h8v18M7 12h1m-1 4h1m6-9h2m-2 4h2m-2 4h2',
region:'M9 2l5 3 5-1 3 7-4 4 1 5-8 2-4-4-5-1 2-6-1-5zM4 11l6 1 4-7m-4 7 1 10m-1-10 8 3',
mount:'M1.5 20L10 4l4 7 2.7-4.5L23 20zM6 12l3 1 2-2 2 2 1-2m0 0 5 9',
river:'M6 2c14 3-8 7 1 11s5 5 1 9M12 2c15 4-7 7 1 10s7 8 1 10',
lake:'M3 14c-3-5 6-4 7-8 2-4 5-3 6 0 1 4 9 2 5 10-3 6-7 2-11 4-5 1-7-2-7-6zM7 14q2 2 4 0t5 0',
sea:'M2 7q2 2 5 0t5 0 5 0 5 0M2 12q2 2 5 0t5 0 5 0 5 0M2 17q2 2 5 0t5 0 5 0 5 0',
gulf:'M2 4l5 1 1 4a4 4 0 0 0 8 0l1-4 5-1M2 15q2 2 5 0t5 0 5 0 5 0M2 20q2 2 5 0t5 0 5 0 5 0',
strait:'M3 3q10 9 0 18M21 3q-10 9 0 18M12 3v4m0 3v4m0 3v4',
climate:'M8 15a4.5 4.5 0 1 1 6-6M10 1v2m-7 1 1.5 1.5M1 10h2m0 6 1-1M16 4l-1 1M9 20a3 3 0 1 1 1-6 5 5 0 0 1 10 1 2.5 2.5 0 0 1 0 5Z',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.4'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="ic" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const layers=[
 ['country','Țări','#276bde',1],['capital','Capitale','#ee9321',1],['city','Orașe','#7361bf',0],['region','Județe și regiuni','#a45bb5',0],['mount','Munți','#97603f',1],['river','Râuri','#1a84ef',1],['lake','Lacuri','#04a5bd',0],['sea','Mări și oceane','#1177bc',1],['gulf','Golfuri','#129887',0],['strait','Strâmtori','#4778ba',0],['climate','Climă','#ed8d19',0]
]
const active={},touched=new Set()
for(let [k,n,color,on] of layers){
 active[k]=!!on
 $('#list').insertAdjacentHTML('beforeend','<button role="switch" aria-checked="'+!!on+'" data-k="'+k+'" style="--tone:'+color+'">'+icon(k)+n+'<i class="switch"></i></button>')
}
const canvas=$('#map'),ctx=canvas.getContext('2d',{alpha:false}),card=$('#card'),dialog=$('dialog'),search=$('#search')
const motion=!matchMedia('(prefers-reduced-motion:reduce)').matches,compact=()=>innerWidth<=740||innerHeight<=535
let w,h,dpr,ready=false,selected=null,hover=null,mode=0,beforeClimate=0,highlight='',pulse=0,marked=null,frame=0,anim=0,busy=false
const eco=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4||(navigator.connection&&navigator.connection.saveData)||location.search.includes('eco=1')
document.body.classList.toggle('eco',!!eco)
let returnMode=0
let view={x:0,y:0,s:.2},minZoom=.1,all={},countries={},rivers=[],lakes=[],cities=[],regions=[],colors=[],names=[],results=[],marks=[]
const types=['','Deșertică','De stepă','Mediteraneană','Subtropicală umedă','Oceanică','Continentală','Subarctică','Polară / alpină']
const palette=['#fad48c','#c7b9f1','#a2dfcf','#ffafa3','#bbd58b','#f4be90','#97d4ed','#eab5d9','#f5e996']
const R=6371,D=Math.PI/180,lat0=53*D,s0=Math.sin(lat0),c0=Math.cos(lat0)
function project(lon,lat){
 let a=(lon-16)*D,b=lat*D,c=Math.cos(b),s=Math.sin(b),k=R*Math.sqrt(2/(1+s0*s+c0*c*Math.cos(a)))
 return [k*c*Math.sin(a),k*(s0*c*Math.cos(a)-c0*s)]
}
const clamp=(v,l,u)=>Math.max(l,Math.min(v,u)),pt=(x,y)=>[(x-view.x)*view.s+w/2,(y-view.y)*view.s+h/2],world=(x,y)=>[(x-w/2)/view.s+view.x,(y-h/2)/view.s+view.y]
async function imageAsset(url){
 const i=new Image()
 i.decoding='async'
 const loaded=new Promise((ok,no)=>{i.onload=ok;i.onerror=no})
 i.src=url
 await loaded
 if(i.decode)await i.decode().catch(()=>{})
 return i
}
// Geometry is enough for the first interactive frame, even without the raster.
const smallMap=matchMedia('(max-width:740px)').matches
let waterReady=false
function loadWater(){
 if(waterReady)return
 optional('water',()=>data('ape'),d=>{
  rivers=waterPaths(d.water);lakes=waterPaths(d.ponds)
  waterReady=true
  return !focusMap
 })
}

let base,climate,highRes,detailTimer=0,tilePaint=0
const loadedTiles=new Set()
const pending=new Set(),retryAfter=new Map()
function optional(key,load,apply){
 if(pending.has(key)||performance.now()<(retryAfter.get(key)||0))return
 pending.add(key)
 load().then(result=>{
  if(apply(result)!==false)redraw()
 }).catch(()=>{
  retryAfter.set(key,performance.now()+4000)
  toast('Un strat nu s-a încărcat. Încearcă din nou.')
 }).then(()=>pending.delete(key))
}
function waterPaths(rows){
 return rows.map(([n,x,y,r,a,len,raw,b,tile])=>({n,x,y,r,a,len,raw,b,tile}))
}
function requestLayers(){
 if(focusMap){
  if(mode===0&&!landImg)optional('terrain',()=>imageAsset('teren.webp'),img=>{landImg=img;return focusMap&&mode===0})
  return
 }
 const s=view.s
 if(mode===2&&!climate)optional('climate',()=>imageAsset('clima.webp'),i=>{climate=i;return !selected&&mode===2})
 if(!eco&&!highRes&&mode===0&&s>(smallMap ? .56 : .31))optional('relief',()=>imageAsset('relief-hd.webp'),i=>{highRes=i;return !selected&&mode===0})
 clearTimeout(detailTimer)
 if(s>.38||active.region&&s>.19)detailTimer=setTimeout(loadViewTiles,120)
}
// Keep the coarse paths available while only the visible area is refined.
function loadViewTiles(){
 if(focusMap||settleTimer)return
 if(!waterReady){loadWater();return}
 const needed=new Set()
 const scan=arr=>{
  for(let o of arr)if(!loadedTiles.has(o.tile)&&inView(o.bounds||o.b))needed.add(o.tile)
 }
 if(view.s>.38){scan(Object.values(all));scan(rivers);scan(lakes)}
 if(view.s>.6||active.region&&view.s>.19)scan(regions)
 for(let key of needed)optional(key,()=>data(key),d=>{
  for(const [id,path] of d.c||[])all[id].fine=path
  for(const [k,rows] of [['water',rivers],['ponds',lakes],['reg',regions]]){
   for(const [idx,raw] of d[k]||[]){
    const o=rows[idx];o.raw=raw;o.path=null
   }
  }
  loadedTiles.add(key)
  clearTimeout(tilePaint)
  tilePaint=setTimeout(()=>{if(!focusMap&&!settleTimer)redraw()},55)
  return false
 })
}
function vector(o){return o.path||(o.path=new Path2D(o.raw))}
function shapeOf(c){
 if(view.s<=.38||!c.fine)return c.low||(c.low=new Path2D(c.l))
 return c.path||(c.path=new Path2D(c.fine))
}
function raster(img,x,y,width,height){
 const [l,t]=world(0,0),[r,b]=world(w,h)
 const X=Math.max(x,l),Y=Math.max(y,t),W=Math.min(x+width,r)-X,H=Math.min(y+height,b)-Y
 if(W<=0||H<=0)return
 const sx=img.width/width,sy=img.height/height
 ctx.drawImage(img,(X-x)*sx,(Y-y)*sy,W*sx,H*sy,X,Y,W,H)
}
const grid=new Path2D()
for(let lon=-100;lon<=130;lon+=10)for(let lat=5;lat<=90;lat++)grid[lat==5?'moveTo':'lineTo'](...project(lon,lat))
for(let lat=10;lat<=85;lat+=10)for(let lon=-108;lon<=140;lon++)grid[lon==-108?'moveTo':'lineTo'](...project(lon,lat))
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-’]/g,' ')
const countryFlags={"AZE":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAAOVBMVEXvM0D7wMT8ys3wPUqgXnb////xSVUAteJQni+6VjryV2L+6+z1gIj0cXr/9fX4o6n3mJ/6rbPvMkBQV15fAAAAiElEQVRIx+3TsQ7CMAwE0IuDXXDitM3/fywDEawgbqp8U6YnnxxjIwcJJpjgNcAbOfgivbRWOlgx0RZWPYwEipYKYMInxes61mjVd1TGgOd6hYyy/w82fa1j2qGqxWkgWOC78iRVjs9SjLIUiMrqTPqHPnQcXuM02q38dnoPcnAnJ8EEE7wG+ATrxUQrCAUc2AAAAABJRU5ErkJggg==","BIH":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAANlBMVEUAI5X////n6vU/Wa9TWmT6yAISMpz+ywAwQnmAksrT2e1JYrMdPKECJJWTodKUotKNnNB/kMovD5pFAAAA30lEQVRIx63Ryw7CMAxEUTuBQvru//8sBHVRKicZ27Hk7dVIh+hyO/NOtCz0eL6ge1P9xmkaiWIktNgIDsPvt5XQYmvh9+aUQkhpxopAkGJgDhHciAQpMSdUBgpqZJCgSgZaqJFBg7AMHERl8CAoAwdRGXwhKKMKIjK6ICCjDLZldEFARrmwLaMPNmQMwbqMJViVMQTrMpaFVRljsCxjDRZlzMGSjDVYlDEvLMl4gqKMKyjJ+IKCjCsoyfgWCjLu4F3GH7zJdAj+y/iDp8x6ynRYmGWOLHNkmT7Bi4wQ/ADJxx38Ocik1AAAAABJRU5ErkJggg==","GRC":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1BAMAAAAkBnF3AAAAIVBMVEX///8NXq9Kh8PD1+uGr9fL3e4xdrtnms2lw+GXut11pNKU2lP+AAAAaklEQVRIx2MQBAExBgZWQfyAYRgrFGfACYaCQiUQUAcqBDO0jHEBNG0cuINnKCgEe8kUqAbMsFTCBeDhyDwc4hpVoZgLLjC8sivYS55AhS74AcOwAkpEAgZBIsGQUGhMJBhecT2sopBYhQBrinTBHs9DVgAAAABJRU5ErkJggg==","BGR":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAwAgMAAAD7ixVkAAAACVBMVEXWJhIAlm7///+uJ0PXAAAAG0lEQVQoz2NYhQUwjAqSLRiKBYwKki84CqgKAKsGPtBnHzQ/AAAAAElFTkSuQmCC","BLR":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAAXVBMVEUAfDD319jVNj7okpfRISrUMTrZRk3OFyCbMCTbUFfywcTha3HTLjbqmp7////eYGbcWV/jd3xCajjwuLvmh4ztq67vsrX10NL99PXXPkb76+zlf4TroaVBYC+tNC7NFNYBAAABAElEQVRIx82XWXqEIBCEZa0AskUEdSa5/zHnJZIL1IN9gP+rprdikQNxO4q8NCixZFel77IoSQIa44MzcYd+KtC5cx1dS7WSgPbCvh3BHiyFpfYmVN8qqyjatWKcDY6l0No9t1yVo71hd3GMFjxNYcMphAYNWDTwzoCjTQqAVQO0xl6xN8AHGtCaLZmQXrQqS5/eRotr0GY5HTbmmhJLIcbL+IFNgfWGTveo6mlZCrNSI0RRhnwqkJ4yvSj0tqE3Nn305nL4/aLE//r6XjhR8LdgWcB5AmjA+0jRgPcZZQHnof9hFeW2IrSUb7PEAk47xwJOw/lY4DTtLOD8VpDa5gOirEaayNgDOAAAAABJRU5ErkJggg==","NOR":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA6BAMAAADVUMOiAAAAIVBMVEUAIFu6DC/////MSWNBWYV/j6x0haXTZHrGN1T//v7ei5sR6cc6AAAAWklEQVRIx2MQhAMJJTUGBgYnpUJBbIBhVOGowlGFpCk0hgNzqMLFxtgAgxISgCjECjRpoDAUCYQAFbKGYgcMIxO4IAEHIJ/FBTsYyCgkOpmNZtdRhaMKaaMQAO8ZzJXM+UJqAAAAAElFTkSuQmCC","BEL":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABFBAMAAAAvJHy2AAAAD1BMVEUAAADvM0D92iXzazZVSgz2L4TiAAAAK0lEQVRIx+3KMREAIAwEsLdQC+AE/6JYX0MvmZO0d8qdFlEURVEURVFcFj+GqMTD+NqXTQAAAABJRU5ErkJggg==","DEU":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAwAgMAAAD7ixVkAAAACVBMVEUAAADdAAD/zgDGIigcAAAAG0lEQVQoz2NgGAVUBaFYwKgg+YKrsIBRQbIFAbpUPtBQ8ZOVAAAAAElFTkSuQmCC","SVK":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1CAMAAADh9px2AAAAe1BMVEXuHCX95OXzaW/xUFfB0ujtGyXzWmELTqL///+1KUT/8/P0g4l1lcTvLjbPxtf1cnf7xsirqscaWahjjsMwabD4oaXYrr3llJ9Id7aAm8cbSpmUL1aEnMbzYWfwP0f//PzHcojV4O/l0tvgHi33mJy3N1LAJj7+6eqnK0zaE6NxAAABTElEQVRYw+3UyY6CQBRA0WuV8NBiFpxAcdb//8JeCN2IbhgSe8Hd8BLICUWV4gwcIziCI/h98D750L07WIT2h8Ieb5hSpsJQVXM6BLhzHHsI8FIhe8fxqvnSDpzWOhoAzwOcopowx2mLkFoL81zuJAyLIgwnzg7ALKRFr2BQfr8qGyDoDroBgE4DredzrYNUAwRuTxCA+fx37AMqQOs/UGtAdQc3CjD1Q2AAtfk/oKsAZbT3XLKnjeq35Oc5BOtlU3qcw/Xq0y6v1p3BZPkJXCadQfGrf4QsSbJy9HzpDroKzjfIREQyuJ3b7kkDjH0eItvZVqS8PPDjHqDkh+YDh1z6gNJ8n7jdF3wHkwbgJ23BWaNrVL8dXWctw6KRromRpmXWO2jtT+VPY33aMwAIrKJYJI5WMBBo2cs8X2oGAwGlYFCwayM4giP4HfAH0DlWUvbVlNEAAAAASUVORK5CYII=","DNK":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA9BAMAAADIVfMaAAAAFVBMVEXIEC7////xxMvLHTnpnqr//v766Opz5UdkAAAAOklEQVRIx2NgQALMgkDgwEAYjCocVTiqcIQpVEIGIIVJSlgBgyBxQHSEKiQ6HEfT46jCUYWjCgkqBACPZDi5z2Vb2gAAAABJRU5ErkJggg==","HUN":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoBAMAAACbTmAyAAAAD1BMVEVHcFDOKTn////zyc3R29PS+FOWAAAAI0lEQVQ4y2MUZCAOMDGMKhwpClmUiFX4fjQcRxPFKBgFhAAALW4BgB9qup8AAAAASUVORK5CYII=","GBR":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAAM1BMVEX///+6w9fzytGrtc3WTWM3UInxxMvIEC4BIWnAyNqqtc22wNT0ztTs7vT109n88fPO1OI8OV3ZAAABE0lEQVRIx+3XtxaDMAwF0AfBlFD//2tDDbasYnIYMvAGBpd7WJAEihJbWlezeQHVHuDNn3EZumI5MWvrQyNt0Oe2wyppgSEHlIVB6qBrkYdCRhcoqYEcV7smWnRpoItepnE1lg2VlECWq1dQJ3lQ4A5QIzlQ5E5QJmNQ4XxQIimociHIkyFocBTkyN4He4ObwYZm6jEO5Zxh3C95IMKdfoquIyUeeE8ugdXNecAH/AX8/y+FKw5b9hLBgN/iwRWHuHzB79c5LV9kNy5fKtdxBVYnYXBsC9BIGJzQpGQSBie2UYmEwSmNnidhcOoowpEwOGNYiklE3MVxjpCtxSUMnIQ0uKSR2CctLnFoP0mLS/6tOMgPj+pDAxFVOjwAAAAASUVORK5CYII=","RUS":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1BAMAAAAkBnF3AAAAD1BMVEXVKx4AOab///+OMEuqveHhfiP9AAAAKUlEQVRIx2NUYiAOMDGMKhxVOHgUshCbcBkFR8NxVOFwTuGjYBQMSQAASsMAwmh8IyAAAAAASUVORK5CYII=","ARM":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoBAMAAACbTmAyAAAAD1BMVEUAM6DZABLyqAA3Jnw9UHgWioGBAAAAJUlEQVQ4y2MQJBIwjCocOQqNiQQMo2DkABciAYMSkWBU4chRCAANnnoxMPYpbgAAAABJRU5ErkJggg==","TUR":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1CAMAAADh9px2AAAASFBMVEXjChfoLDf3trrlFCH1oabpN0L+8fH////mHyvsUVr85ebrSlTwcXjxho32q6/72tztXGXzlZv4wcTykJX++PnqRE7weoH6z9HJeFUyAAAA7ElEQVRYw+2W2RKDIAxFAZFFFhG3///TjmBb21JHIY/cF2dk5pjchESEqqqqqq5LuIUSaxQQThK+ayJtOa6x/CiCC3m4jyBmFyUQVrQrS1x0kUfFK+JRlvBifP2Hda3IB0b/ui9Ck81rY76p0uIsKg28IdlLNAfIAjBpmeRue9wruQw8/+eMYUmZvgU0AWhOPkZyLNRJB1mq/Neaxv28V3u3c32zJgN0hMuJh3OOhzN0lcH7EP6mgN9lNAJPG9SsgbiCzcPnhJ3evVM2sQ87xRsZd4orXXsGduttaQ8T5F4OSG29h/tzqKqqqnoAliYK+q/+x14AAAAASUVORK5CYII=","LTU":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAwAgMAAAD7ixVkAAAACVBMVEUAakTBJy39uROFpPmTAAAAG0lEQVQoz2NYhQUwjAqSLTgKqAtCsYBRQbIFAS7hPtCWlDPeAAAAAElFTkSuQmCC","MKD":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAARVBMVEXYISbZJSXneinlcijbMSbkZyj34C346S70zSzaKibdPibgUSfpjyr22y3yxCzsmSr11SztoiriWyjwtyvohinvsCrxvSuQ3J8SAAABl0lEQVRIx72X2baDIAxFmWVQKw79/0+9FUSshkVrsy6PhGzxcAyRuGezD28IOHQMazhqfCY83WtizMjBgSmPGH2AQTdk3LjNjf0+11IgR8aYBEK03VP78TCfkb29ZokYEteI7UFc2EUKKVYQEZCQqYSDdi837ZtJgCJeJBTTlqAlfFw0IbsREvGcNXYJR0lpUL4hH+YqogDNonkZF5HRBdqdRXyX0MUnDxXcETnTdxGPEtL5Y1xYzoazgeSbhNEsA/sMFwRiq+CKH0XMEvLVLB0z5Jth5hW57BTvd/ZyAxeRCjBQMEs3f48Le1mRwUCCe8/X3ZrX6ahZkLtDtKrRlshg4U4SqxvVVnBKT75l0llTQPaGpwLATV/AGeska/2kFcnFsYA2Vu0rLqGEyZQDsITmOcBLmArwiF5SvQ6fOF1gzG0guQdEeuXCoVDRpRWdoPVDqdpmojItlnSq26ZubPGdsf/v0wvFYUArDufytSw/lS/kAot8BSBfUsjXKPJFj92KIDdLuZ3jGO0ccsOJ3BIjN+3YvxV/uYgpgizBBL0AAAAASUVORK5CYII=","KOS":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA5CAMAAACWNFwNAAAAYFBMVEUkSqUqTqSSpdI9X7BNYJGnkGSFms3QplDEn1X///9faYiaiWo1U50tUam2mFw1WKyywOBmgcB4kMjb4fHQ2ex5d3qFfXTFz+ifsNg5VZv+/v9eer1NbLbv8vk8V5lScLi+7j2+AAABiUlEQVQYGe3B6W7iMBSA0c/rtePsCTu07/+WYzEdiaV0IMmfSpzD29sv0RjOTMNMDWfec+Z7zhomMh5QXg+D9kp5PQzak2nDNH4kM2OMowEzxDgastHzoiNZf4pxv62gj9GT+Rh7qLb7GE892ZFnbRqyzxi3ZG3XtWTtoWvJtjF+kpkNTzFax1Z34Dd6JKugIlNQkY1646HT7V5rwxO6U4xbBR0cKu5UBziA2sZ4OvCUTdw3/FezjxueUg3HtudauVLc6NvjUPGMRoHhkl2LOG4YqBqmCSKSWNBKMlfYgoWoWv4qWEYhX9YlS0hBvoTAfCrIBeYrg1xIBTPZopYrzjKdTbXcCoppbJ1sLfcC06ggD4TkSiYonDwU6rDjZVZ+YnmZlR84XmeDPFYwwc7JI45JrDwQLNME+V7NRCv5ViqYyK6T3AsfzGBruRFC2DFDGeRKKj5syRwr+WflRJJirp2chfUHZRDLbKVkbl2SFckynxOpWVIhsmZJpUhgSUnEsaSVSzve3n6TP92LGKhnopP/AAAAAElFTkSuQmCC","PRT":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1CAMAAADh9px2AAAA+VBMVEX/AAAAZgD////8AAABYgDY1wD3AQDf3gD6+vvR0QLpBABbfL7BxgCwvgCZsADZfADueXd5nwJslgCSqQCiuADv7gAAXADIzQDyGQ/zOjfdZVDWvAA4fQDn5wDBYgDvgX/vTkvJUgDeXUHTjwC/hADOggisvN7mOAHdUALXpgDUxQDBrwPMdQDTmgDrXFdzj8eEogDZhwDUZgDZbQDZrwC5iVS5ewDdgldViQDfXwDG0eiVqtXsamX8/ADcIgCii1neeWLRoQDMjlTLwgD//wC3ngDXnHzb4vDst7XrpqPi6PTTqljfxlmmtWbKtFIYbACDfUWaeVTIRABJHBxHAAACP0lEQVRYw+3WV5PaMBAAYIEsyXKv2NjY2Mamdwh3cNxxhevp///HRE6YvGYieEhm2NHo8Zu1tdIuqPwhwN/GGTyDZ/BfBAV8QlCoWJb9uFhL8CSgYKmIUOUhRLS3xseDlwpRp42a1pIkPSTLzrGgHakNgaWptVhycN0ni+NAJ9p9+1DG/f0FiyC4j2ZHgILlqVmcYghxHJd7GgcDGvODNvG0LM/Z4eI8Lz85z4PhgxJDTrCGrvduNpz79Xq9KNjmzxfZ99wbSHygYFEPRWMAmuIhDADGo1mP3HBmqCHkKgkDq9WqLIvVaglKQEI6Z4aeZnpRAg9g9QBCuOxhLvALmlqOl6XdEmy3S7CbBuGdPupLXOAlpaptZqtVs331dsVW21itguEoROiGC5wqdq0mZEXRnEw2sryRJ0ZRBBhLd96KL0OkUGeaQNhsy+JkIsptA8LxsBX2vZTvUIhmaSorG4P9vs2GbVsAti19MUIS5yk7QkUIAEgOZSPWAbjo+XgZYt46rFWEHfQ7L7/K5rXj44/XYYfMOAu7EdkOpfX5UH8Rn5/FV304TwbXe4o6vHdZQZ5jfk3vdJgYRgL0UcoSdPe8d7lSMani2Je73wl1b1sDqrgx/wNru6pC0Oetzx4s6G/f+4g+RI+QHxQcV2uYpvnp6fb26b3QF92eO4NH9RQzUsqeUrNbrInC7pLMj+16DZU45s+u5+tLMro5UV9GSr9PUK+LTzM5CNZUHehrCZ9ytoEnnG3OA+cZPIP/D/gDi5JASRpy9TcAAAAASUVORK5CYII=","FRA":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1BAMAAAAkBnF3AAAAD1BMVEX///8AJlTOESbeYG5Wb42QNrxKAAAAJ0lEQVRIx2MQRAYODEiAWQkZMIwqHFU4qnBU4ajCUYWjCkcVUkEhAIQklyN0REMMAAAAAElFTkSuQmCC","ESP":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1CAMAAADh9px2AAAA3lBMVEX6vQCtFRnnkwabMRKZPA30tQH4uwGXKhDuswC+OxmrqKnjqQOuAyOcSQZ6bh+2TQ6bXAjFlwrvrQTSpyHnnQWzpXigIBCqoY5EZHlqbkeKVBK6ZCKHLxKoggWrWl/Sr0qUFBe8jKamiSDTnhKfUzLjsh/OWwo8MHOrcA6sKxiRdAmyXUfSZauEf1KvjHjccwvLhg+1rZixCiCjFB9BWGODIA7Zggeynaf5vwtvf2zJfwarbly2GxyyiwSuREt5G02qMkCjgCmvl4dxRwB7XgClO0cQP5Wpdl68fpO9fp8nzyHlAAABfklEQVRYw+3Wx26DQBAG4MVb6RhMM8Vg494r7o5byvu/UC5RTrktUpSI/7aXTzPSzGqAUHBACZZgCf4PsFJwwF9OtVBtyyxNbm+L4nDLauFIlq2WXFC300BfXBUxmFZJIWBPWTiC03ccRS+maxktIUWUOmjPj5m6iIFsDAbGQDNmANT2JifY6+HKxkAhzXpXyyKzqMUHsijCupKslaEkTdwbO0W8A2nbRFfu92T4no5SlzXsNp9H5jbRk8djPcxHo9xlDYkT3JxfxL6iackwl0apKwh9EXMtyTF+24jrgZZ0L+lH6naCuN/hqlC8HTr6Mgy7q1Us5W5NlPgqBDhWpnVKw+7q1TFUVFs8+caGiOcJqUMIl90LRQiyRnyscYmduU3qEEIEVUNTEWtIAeYemy9QrSNkco+N3Gwyg0KIMlWAKsKnJuemjH2/aYYUoskTITizfM3nA33PGwM5yMa73SGrgKrnedyfLAEAYGYy/P36zRR+OZTnXAmWYAn+lE9C+ywNWkwjFAAAAABJRU5ErkJggg==","VAT":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABQCAMAAAC5zwKfAAABAlBMVEX/8gD////+/v7Qvob5+fn8/PzJtnf19fTaypS9oEDx8fC+vLra19aoqKjKsF7OwpmhfXve3t7o6Ojh1KrXv2+wsbNrIR7u7ern5N+ukjfsvy3m2rLbsSjNzs6zpniniS1pMTPRrz27khyhaWydVlnv5sihoKKmmW7e18OQdyPUzrqymELw69q4pF+CKSeBgILq37vWyqTEqEuagjmUkJDEnR/cycq5rod9foC9tZW1k5KRUlJzODl4eHibmJp5SkCshYfBr3HHxsJVVljj3cnm1JulkE2ail2oOj/Jqapwb3FkZWeIekuFXEO5dXizISeYYGKNiYyjdHaLiHjsy15zYjdH764QAAADEklEQVRYw+3Xx66bQBQG4AtT6GA6xmDcC+6993Z7z/u/SnAUZR2NWSQSs0CCxad/OGeG4e7uLwf1l+MuARMwARMwAf89EKGYwWMtXhAaMow3oTKhYwR5qAmChvjYwAw34dKzPhsLeJ2pU+CCgCvUft/eBNqhRlE6l04P+lyUUAvtm0C6DAxRbcqsInNKT+46KgBdSApGrTyrhwbGtUY6Xf8RXY5YwXo9iyhEAkLZsYP6oHXsZri83Oew3D/qGh7UA1sVGAIQzarZfcCy/MlpAZlLY9DSWIbVg1m2OkEkU4bVluBQrB0pHJcOOG4HWZ6lm9/9KkNWlDInyzWAAez1DdwyZIAUDGo7uSoSVtlZZVt5jAGNsj7ASgtSLMbZ3e7cpYlATZIenxrAZikIHABUwFC6w1YHdc9TSUAkrKeHpxVbnjEZrJSbisEyRkYPnn+cPQxJ2qZjfgxXX7o+ySo9gGig9C55NtO4ZBvumaRtKPHpYEpDHQwks3eESFdc75LVubx7ea6RFUWcVlYHRVf20teaZxoNV98ryvPAI64yxT8eVCbEM2k17LyM6ng2CZvac5Un3xyYKAuClL/OWdYG6L8+VQ5z+wbLvLRzudwaxrVjQ2NUsKzhUGJuBX8BSMwPvMLSGlYO6xD+eUwCNr1eZncSzJ3rLj5zC8mc5A3R9H1JJQSR7I4Ko7xkgvl2u5mnBM+V1tOOKUFCkHFPzZb9fRbEkrNdMqXx6UuwK6po8oRgt1DTjRAUhNIDlVrSwkKYSr7gqx3Sxj4VZCP0uNEmhajtEsLtstOp+IL5uCcEy16zma9sRpEXJeQpOtXZzCWVrxAmpGHeNV7awdmhrmDULNrTx3JjChXCd0hn+o2CVU+PulcwFynacDW1Hj8qPk045bKdal/CTPkKtqOctr+f5l5UTSVfevS89P5eLBbnCyv1+VlclEpbdONaRhCK44fUwirOH8Y8hHEdOFNtO94TbNGKF0Tv7XG8YOm+hOIExbf7a9/EB76+vVnjOMHi/X0xzoT0w+vrOPm9TcAETMAE/H/Bnyo3Y8hn7B0yAAAAAElFTkSuQmCC","ISL":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA6BAMAAADVUMOiAAAAIVBMVEUCUpz////cHjX2xsyBqc3xpa6autg0dK/+/v/N3evsg5AqjiRgAAAAU0lEQVRIx2NgQIBEUSUlJUFxBoJgVOGowlGF1FToggATwQrFXLACBkEkAFaIHUgQr9AYCVgBFRrjAAxKRILhpZDo4KF+zBCdKEYz16jCUYUDrBAAtBB7r1gBBmMAAAAASUVORK5CYII=","GEO":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1CAMAAADh9px2AAAANlBMVEX/AAD/29v/+fn/Dg7/qqr/8fH/nJz/////Pz//qan/vLz/zs7/Kyv/h4f/TEz/6Oj/s7P/ISHb+na8AAABDklEQVRYw+2X7YqEMAxFT1vbph+O+v4vuz9kV1jUVCjD7NILQinxEEkbb4iqEj+a9GgGsDswiIhpBRoRCRoQWFqBC6ABJ6D9k4H1BmhNjAW2faUBjY1xg7KvToEeJwJOKqIDhSoORBz+KsPjzZcOfB3b8TLDJ0A5tq8y9HPKK9SSQ9KBIeRSIec0+5sqZ3DtVXaQG86hbQVaICnAGWi/KcA8us0fAIqqegCrHs3Q0L9U95sy2tfnA7v/9cIvZ3EL9A3+cH3kHLh3Dj4UW2CLPk86MGUfNyi2BP8u99XdHy6A258mB/sdfJ1hWXY7Z03RgcXY3c4txd5UOT2ZAuxZ4U8Odtc5pfskNdrXBwC/AMzFUCabiLn6AAAAAElFTkSuQmCC","FIN":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAxBAMAAAC/lzNhAAAAD1BMVEUAL2z///+/yto4XIxviqwRGMjzAAAAMklEQVQ4y2MQRAADBhBgEcQKGEYVjiocTAqVEACqUAkrYBgFowADEJ16RnPhqMKhqBAAZ9pal1I6oX4AAAAASUVORK5CYII=","SWE":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAyAQMAAADx486/AAAABlBMVEX+ywAAUpP1seVEAAAAGUlEQVQoz2P4//9/g/x/EGAYdkz6gmEckgAAyVeo4S7DWgAAAABJRU5ErkJggg==","ITA":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1BAMAAAAkBnF3AAAAD1BMVEXOKzcAkkb///9VtoPecHj7ZEZ0AAAAJklEQVRIx2MQRAZGSkhAhQEFjCocVTiqcFThqMJRhaMKRxVSQSEA6aGUCJuKIGMAAAAASUVORK5CYII=","UKR":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1AgMAAACrRoTXAAAACVBMVEUAW7v/1QCAmF1B+3A0AAAAG0lEQVQ4y2NgGAWjAC9YhQUwhGIBo4KjgnAAAA8AufGM9Lq4AAAAAElFTkSuQmCC","LIE":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAwCAMAAACxOw3FAAAAeFBMVEUAK395ZhrRsTD+1zy5nCwAAACTfijOESYAKXrAoiyvlCgAHFXHqC6dhSVYShI7QToBJnOkjzFBPiKMdx/ZtzKEcSM+SUcnQGJRUDBHRy4kLzUAFEBkVBPivzUVMmE+T10oOUtpXCYyLxjyzDkSEgyZhy4wKAcDAwB+BsqiAAAA0klEQVRIx+3UWW7FIAwF0DCUGgIkDClk6ps67H+HpZW6geKvylcW/B1ZsmEYKANggy+4IpQJV4Sy4oEAc6vl+nNjeNNU121b4hbXGl8RPBWMcsx755yRtVuEKrXW6uPwUUot36decL59g5odh9ENNN2zgRpMYmzxrB3JqGtvh4Xbg9tobPaOK8VVd4fhzPwmxF0/MuP5UbrHfHFcWCG0EOcpUujfRJDWhpRUK8nzBWGzy9vTbz7vKO8PxnHc972dM33j/yrPyCGQQAIJJJBAAv+cL+EzP2uh4k1oAAAAAElFTkSuQmCC","HRV":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAA/FBMVEUXF5b/mZn/kJD/tLT/qqr/eHj/iIj/////AACzs9z/aGgfGJMtpOH/hIT/c3P/gID/lZUSmt/voqv/wMD/cXH/n5/+EBD/Vlb/yMj9GhuhnLjlRVH3LC5OhGqedZddRZ5HfWWbPG8zG4pjsN4XirJLqd06g5FgDVY6l9NSHGbgVFw/PZ7wfYX6YWT/3NxgO5L//f3/YGD/8PD/Pz//QED/ZWX/ODgZj9l7cyPMBCGOCkiwCDRRQ0tFech/iq9xgjXObHvUanZLW7bJYn52n8eoVYVGc4XlBBOeHR23VlsAjNLIaISmU4TGDQ1GjcsWFIuCq9A9hM7UuxRyWC8izAvtAAABPklEQVRIx+2S126DMBSGHdpgNxjMhkBY2Xs3e3Xv/f7vUkSlqne+wKraKN/VOdKvT7L/AxBjwEH4a8JCgZUwj9BV4DYxbrrBY7KmE+6wc9FYLKthWAVAeHDqZ+mEJvbK0XxR87bb64/aS708w2YqYV6plqfFRq0ehm+z99Wrcq/k0z35cqrgm/ny2fPWjVXr6fbOSfmHLi4p563A32z8oLWuOE03bculiv99MQW/UqK2fEyBSBKRZVGSRFmOZ5GWB5BCFqEchDxCPIQ5hLK0/B4IjyDMJJ7YnEnWvReK4zGxbW4y4WybjEY801JOWbfMRMgRwus6F6PrPCHynyul3x3+FA67VOEJDVUzLIvTNM6yDE2lxgEVoTOIjycpZdARAAOK7f6XsN8uAiYIkWqYpqFGAmCG0OsxtB048O/4BI2yVROJ3etCAAAAAElFTkSuQmCC","CHE":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABQAgMAAADzfxo+AAAADFBMVEX/AAD/////gID/wMCov4oYAAAANklEQVQ4y2NgGAWUgqmhoWGjgrQTZFoFBFdDQ8NBdANUkDEUCTiMCmIXxBp0owmMXoKjgFQAAH/3gHGvQgbmAAAAAElFTkSuQmCC","IRL":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoBAMAAACbTmAyAAAAD1BMVEUWm2L/iD7///9jvJb/r33nPMM8AAAAI0lEQVQ4y2NgQAZGSkhARRAZMIwqHFU4qnBU4ajCUYWkKwQAMLBvuQLjteUAAAAASUVORK5CYII=","SMR":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA8CAMAAADG+c2+AAABGlBMVEX////29vY1Wl2bdx5Uc0iepaRiam5etuT9/PyLuNKifCFTpM4vRCyZcSBGXUGDcT9yVxZncnbw7uo7Vz16ZSxHZECCrMXX19avsbJ4XRh6lKMoR0U0RzdKaUJdfE7DkCluXyN/YRaCZxuSbB1uUhBUmb08bXq1jR46YnFXq9hlUB9Nh6EfKSFqeGs1TzgtNiyPj4hNj7EtT0xFeIt3nGRNbkaPvtuPtnXKzcqMcCZhSxVPU1SLZRqTejpxenp1i5hbs+FokF2AhYCenpomPS9neYOpu8Vfa19PY0q3v8FRQxyUi3Lk5OKpqaZdZGJ+pbyQmI3Fwrs+Py2Rgl5MTjd3bVBZblRVXFpoWzOXxuGum3fOmiq1lldohHerI+oLAAADC0lEQVRYw+3SxZLjWBAFUIuZLAYLLIMsMzMzF1N3//9vzG5WUxFdsjYT4bt+78TNjEwk7rnn/5NkMl4P+D2OV8S/vmJuqNXibZj8lY8PBICkOva9sZoEgFjKvR54LxyPQy8TvsZQEz+S/ceTquvq6ZEja/jt4jLPHTkynye5I5c/xzCyCkF5x0unPScPQWocS+TymUyG93g+k+fiOWqJGfC8zg9GEh7P3agexDAMA3mnRCJxo/nQS+DPvB6OGGYU6vwznkDeerd47R4uZUY85IehD3kZXsKXNhv1vNVtUt4BzzxD8hD/8ZGBdPKgH/FU+wGJVnKS0tg3JD3Sx2SodAglJMeh3+897AaHXZSSeDl12KVq6V8TYq10JgLREZSy79dgtgTLeBQPkYfylhs5yvRidNCgY1ymijN6ZuEXdhGl4Fv7Ui0PJQYirgLxOTU+FVQhSF9it9XDKxKhItIuv1QsCeoTxLqjDFGisyaIPuTK8FNVlCMs8YTQFWsrQQyBWlNjcjYuwynBQNJelEV7931D7JsUrCYNryqsT3bWqHF9nxDCxPgkfZZu2BWz+d037HtQTDVgMAWmHUJAp9eLQKDolHDSQYVm6VTu5yDWhCu0yJqesxCGhoK+E8LQWDjpukmXaJb6OTgrBmZpZa5cklsLxlVYXtcTgyPdgDctMMAiNKzLKbD0QQdp570slOE2uy1fnH6jbcJtqxEFxIosW12tAteX5nN73uq25pLvgrBoW41ZJJDKgWBKrohpBm51u/NW12ZcsVGirTqGRQMrsL16KclgX7db3W7L1vsibJZouE1FA7FZsVh0S0/VnDuw593WwAWr1erTn1wuKohhOZoOuJyAvugwrD8N0YAzRXOGYdFBMItlz72ehtSOtZp2QooU2CjcAGJFimoie20hLNHzAlGRJpWtYzeA9aaGqOfHpbZZ1Dba8lFTkU2zfguIADiw2WsXEAxAVNvvARzYZG8ZuZBVilSBylqzmZWlClRRyRZuGfnfA5phWOGvXv4l+IPcwTt4B+/gf+YfPtqh2Rurfm8AAAAASUVORK5CYII=","EST":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAzAgMAAAB9H2fKAAAACVBMVEX///8Acs4AAABr0YPHAAAAHElEQVQ4y2MIxQIYRgWpK7gKCxgVpLLgKKA9AAATq1K8225QYQAAAABJRU5ErkJggg==","POL":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAyAQMAAADx486/AAAABlBMVEXcFDz////vuDXSAAAAE0lEQVQoz2P4DwcMo0wIcxSgAwBb0PkHxoHwIwAAAABJRU5ErkJggg==","CZE":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1CAMAAADh9px2AAAAP1BMVEXXFBpMc579/f7m6/G+GSYcToQaQnkRRX7////rio2LJkA+OWfZ4euOqMJMNl+pvNF5K0nVFBubsclPYoxfgqgnqyWVAAAA50lEQVRYw63OBxaCMBBF0TEQxoIV979Wgw3EkEz5bwH3PLo3W2jE8QwGmaGTIwidfILMmwYM4iY/IGxyAkGTMxAz+QOmyYAFAZNLkOMtYEHvZAb0TeZA12QedEyugGmyB4McjwELGidLoGmyCFomK6B+sgaqJ+ugclIAMg89GGSWTwpBHnbChODlStIk3KElAoKdYk8CqvbqoHKvCmr3KqB+rwwa9kqgaa8A2vZWwW5PhATNe3nQsZcFPXsZ0Lf3Dzr3lqB7bwGeWkKCiL05CNmbQNDeF0TtvUHc3gsE7o0gdC+F3SN6AJC2ULEpR+kgAAAAAElFTkSuQmCC","ALB":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA5CAMAAACWNFwNAAAANlBMVEUAAADRAABcAAB+AAAqAAA+AADGAAD/AAAVAAD3AAC2AADbAADoAACnAABxAACKAACUAABNAADe0w+UAAACCElEQVRYw+2XvZLcMAyDIYoUSP3r/V82xd4VmdtkYsflsvK4+AaQSREGHy58gB/gB/g/wBgkyboUMjpJ9iHQVUmSIy4DBwrZpYpWIJNkBqpKlU4WjMvABq9kLAMAT2RyALAVZHXv18+wOGTM3VN2uESYw3Pqa44DL9fPsO8+TQHM3hXekkN7nwDUZt/XFSZYTQkAJgvgDiQKALQCRbpueTlelRmvh2D+euXrhuXBVBIAaBsvzGgKAKkkjjuWdR68rTPvWTbZzX/ivG2xfWP0SsT2dwJ9R9xomwTgjHfAcQC06wpbifFeYY3SblwOKx9s/cnTjZPX9cuhA9LSO4WpCXBjlltnsjeNcyyx37CcZjZNbv7bObqbFrU8r/dhV88hJ7Ta/MZNqxomkaH9zgqIaTG8afsGNu1ew2bcWQHdzDUEVYp8A6VIhXR1s+sKw6CNtZATPhTQ4chkqWwKuzN67WVbgUIBhAXQl91U7gCxSfIAmVRAyQwckly4DowtdZ4hZ2UPbgDYDM/ryDi5yr4MTHlnO2uQwfX6JptBjnUs75zisuWNRVYr1VQcAFzUSrFKrj+v5b8A62sYgrV8rZJcCl/CSv2fbDPUMwBkt/pIWEq5zQnMmVZ6Jn0NOw1o9i8C/wnYV0xgxorH8mHD39bIncA5vyLdY8Bwj0eBHJXPAj+/FR/gB/ho/QK2V3XaJqcKRgAAAABJRU5ErkJggg==","NLD":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1BAMAAAAkBnF3AAAAD1BMVEWuHCj///8hRovIZm5rhLLyO+d3AAAAK0lEQVRIx2NgGAWjYCgCYyIBgyCRYFThqMJBpdCFSMCgRCQYVTiqcDApBADNaJoRWwlNAgAAAABJRU5ErkJggg==","SRB":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1CAMAAADh9px2AAAA2FBMVEXGNjzv7+77+vrc1NLCz9zi3Nvm4+L///8MQHaXOEu+aCjMe3wNQXduU3Hz8/PZx8bNb3HANDfWpCvl09LOr6/DkSeEUWrKYGK/cyXeubjAXizCWFbPiYu9QDHRoaK9fR+sTVnUz8zix8a8aWvQhILWlJW/P0DCTi7AfXfx2tvenqDETlHQkSj57u3KiEXFkZLFRkvIPELAgEa/c1WldCPaqqvNgyjAeDjUu3iHWHC9hofIpmrCm0j14+TKcyq2jS18YzvMq4PNsGm+qItlcV2xOT2dfGGgMT6g9kFxAAACiUlEQVRYw+3V2XKbMBQGYElEUgItiMVlh7AaDI53O/ESZ+/7v1FFe+l0xq7oXf4ZpOGCbw46EgDwlf+aYd+e3LP48+mmP0wvq+rj7aOqGr0Prly87jaycx97m93zohT2qt3xJQRAvnd4qS/7XS5YZbkLvc6S/wyyvvcFK3zmxl4HniED/bjXvWfRl17EtjyQg3i5zr3YsZ25cIuX83jpbOQjv5bxYine6DCWjbUxMFo+OnEP21uXB12Ov8dlHxvx6Wh4hvFm8HHwdNmjNye57XI3n9914ZPf3d+cG3B9ku+zWTMtFykDsxlzF+W0mc0evl2fmc9AwMbs0XhVU+CqlrH21Rz8EAKn6lgPvc0YTmu08UJgIl8MLKjqg9BzaYRMbwimEI3EwFRFJm/XiGLq8tmlai0GQojhCDQEqpDYIFAxVMXAJCEEVROrS5QhTJJErMupJGE8aYJMVQK/wliSNGFQ0raZoiAlYJmmSVgYxETbsoKDRZBpXYliayjxNZS2LM9RkSuVREgiCKYJgdhCiFJ+WZJKJCwGuilUzUmxWiF3VWw1FZqmGBiZHMyUSEF5FNymHHTFwABDGEVZ0HW5mkQQmoJHjxEIFS1TGAczK+cHJxADbUIsV3PfbaS8W5IWYaI8XJ8NXp3EYrXrv2irbGJNtpF2769MJbo6N4CeBDFmPzo+mCQ4sYDvOA1jNT03n4BUkdvW0wE/LxjrYLhuHZsKgbXsDI2hjiW+o8vQ4D/pVAykufzYtgrBkJCibdfyBQV+DiKmx8Nc03CiFeEgtMeiIB0zOaxNExNyKB/tAxUGKRo1Lv9CEHPlF5fU91eQ0sOosW17WtSU9gN2Zn2gFwfQnvMFfoH/kF/Ap4ldguVJSAAAAABJRU5ErkJggg==","MNE":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAATlBMVEXjAAD/wADtogzrnA7pig3hEQPyqQn2sAXlbwzmew7iJgbplQ/gPAr7twLjXQzeTg62jzSVhk1Sq0NBd4vMlyXWhxqkoydjfHLGphgAcbwAfj8oAAABfklEQVRIx+3XO28kIQwAYOM3GBiYmd1N/v8fTbHFdadomJyuiBskik+YlwHSzQE/AMKN8Qv+LeRmsPZbQdkej15uBDM5U5Y7wHemzt3Z5U/HZbDHuw1EfA+Q+gooHBWKR+7de2avIMqyAGYOLjVbqwBiLW/FA/MC6IxNpDo2AUXeBAyZy3UwyIwKAFvejAAktFHIZbDkaNpUYEPK6ACUtAXX6yCTaUp9G2POMb2mZEpxPWUhUk0o4zjGcRxTOJmRLoA5VJt5Hi+b8zW6NrTg63NYM6mhJTpOPc85UsOGuK3sw0xoiuNzzIHnVG2EvHJSemEka+MYx3yNaUZIZQWsubgS4r7v+75/ECkXWTrLBCDd42Pf9/1J7gKylDJsBUByavx8siUW2OZj5XIAYYCs6GGIHfVRTlpaZQDOGaOKtqa1MGU6T18CI0gAqhGqA8DGXtZKgEcBKBqqofWWIlU3gIqEhNhvAd8qE/F3KvO3C33pucKd4O9z7h+D//kv4AvqNxBIb1VkbQAAAABJRU5ErkJggg==","AUT":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1AgMAAACrRoTXAAAACVBMVEXIEC7////bYHQgqVWYAAAAH0lEQVQ4y2NgGAW0B6uwAIZQLGBUkMqCWEN+FNAeAAA7xIt1Gd2jZQAAAABJRU5ErkJggg==","ROU":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1BAMAAAAkBnF3AAAAD1BMVEXOESYAK3/80RZUYlvdUCC+xjniAAAAJklEQVRIx2MQRAZGSkhAhQEFjCocVTiqcFThqMJRhaMKRxVSQSEA6aGUCJuKIGMAAAAASUVORK5CYII=","SVN":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAAV1BMVEUAAP+Wk/xOGct4HKRAQP8JB/r77fL/////AABAAL9kBZ/e3v8vL//Q0P+oqP9tAJKKBHn5+f+vr/98fP8+PsFsbJP/09NaWv8YAOcxAM6DZOGzs/95eP4ooiufAAAAnUlEQVRIx+3OORLCMBBE0dYyGtAu7zbc/5wERCYgcE0CpX+A1w0WDh38BTBlpXKSAp2KmIlmROVEwEUDBBCgFzEQ0wTAyDx0BgBBDmQDYF0BGJYCo03JxuugPecpNOYWyNtr4SP/eA8NHjJ5xaG1wEoK3PWQxzEPehcCUUYOgZ9FysNWD+eOuomBoFJrIfR6X7oLh5twHexgB/8DfAHhmEODmMzYdQAAAABJRU5ErkJggg==","MDA":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAA0lBMVEUARq5KNSXSqwSRcwVWdXOIYUaIbQ3/0gDMCS/dTB91WiqhhAd2VDyEaQZ5YA3lvADaswCDZzCRYysUP3XvxAC/lgLaYCFDMh9sURpbRBeDZBHCngMpQDH6zgCrjQBjSSNMPxZcQS+bb1CEeBWJXyt+WkCNERyfcQV9RRMmPkwtNxqwfltCTBlyWgyRaEoAO5QsLhO+gQdeTDRcYTh+WBtEVUh4MA22BymANA+MLhOlJByrmwpVBBObVRFOAxFrYQaDXUNUXEBTVy2hc1PAVR2/VR2wJRagAAABS0lEQVRIx+3Wx3LDIBAGYAFBKKhbvVldltwdd6e393+lyLn7BDlFe+L0zc8ss4sg3Kw7crPupZslDOAA/hU4NjiDznMaGLxAe0xINKlm4jWpzQ4mgYKIrhefESGikibMIPLygBBY1/2Vg9yTmUERAEDhIs8XkPZHkRlUAdi57rfrfrnuDgCVPaGiVNK5ORyas1QpCntCEeORhI5te0TSCGNm8NG/gpPT5XKa/IJGwgaW6x5sUd9cGbU9GKqMCfX5FJsrqzNgZ61MjBcOI2hP12+mYHVl2a2EHmTvspbFdI/mshyXAsVUYwdjL9x+WBBa1jbEPodn85DNNbqP43czjCjlAU5fG+iYZgQbG2EOYBq+bBJ/ufTJ5klN2UGkOwFERa0UMvEdXeQxsW0Ze8US1JHBawXoWjabZRrkuPVk4I35rlEIh5/DAP5n8AeqwFFlI6VhPQAAAABJRU5ErkJggg==","MLT":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1CAMAAADh9px2AAAAM1BMVEX////r6+v39/fk4+PrwMbT0dHh3t7PFCvu7u7wzNDfnqb12t7nub+/v7/KysrkrLOurq4Clo4nAAAAkklEQVRYw+3UiwkDMQwDUCuJXTm/6/7TdoLClXPhSq0BHhgsiZzM42Tka6C7eyTYjKwtEqQIbg12lIIjCGxz9rVU9+5ztuugG0m1avVJ0vw6CJGiIGFFBFEgSa4g0ACsWq0uAAEni7sfW3XrPt7X5eO3YSnof9UUVzP1yPkaY4x7D2yCCSaYYIIJJphgggn+BPgCLYk9cFwqtnoAAAAASUVORK5CYII=","CYP":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA1CAMAAADh9px2AAAAaVBMVEX////WeQDq7OZ6hWLz17LR1cm/xLOEjm778OL19fDgmT2ttJ78+/n13sDkpVWiqZFcaT+ZoYdyfVnvypnrvIHmrWKSmn7ekS756teMlXjbiiLahRf35MvYgA7pt3bEyrrb3tS2vKjXfQgrnKCeAAABgUlEQVQYGe3B127bQBQFwHO3F/Ze1Kj//8goRgIYFiljV/uSwDP48T8SSCkTbkVC00okkMzUr3RBMlNPRA6piJ6I7gKJ2IIeeoMkjCjuRLROiGLcCZ+JhT7cc8QxRHR3ncgn5HlbOPqjRayRnp37E6It9KxFPEPPzohxarvOAh3tQARBv7mR9rQIIvAw0is5QhSFMT29dD4hgKDvLRkCODrm+pHocnECAQQdugAQOQIZOpQjSk9HcsRZaddYIFJBO9ZiQiyz0Fdri3eY1tFf56LruhPeNl3Ide1IlCMlQwvSOo8T3mfxLYsQsswkXpBZKRGED7PFITbPHGGY3nyGA5n3miGI1bUa9A27bnpQ9WwRRm6VrzLsyCpfbTcE075R9ZXhC6ZqVXmNcKxpFN+4ZviEab5x1TQMUeRQ6bkuFcMHpsp61tUgEYsNXHvOVVXioa4U517z2SIak/JWDlzyK3Dlkg/lTUqGt1irmsZndZ35prlaizTKqyqREgMYfvyrfgH4EBJts2EPmgAAAABJRU5ErkJggg==","LVA":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoAQMAAABTru9CAAAABlBMVEWdIjX///941e63AAAAE0lEQVQY02NgGGLgPxxQlznEAACA9E+x8gpFtwAAAABJRU5ErkJggg==","MCO":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABAAQMAAAC3CWJ1AAAABlBMVEXOESb///9W4q7JAAAAFElEQVQoz2NgGAU0Bf/hYJRJAyYAM5U+0Fl1FxYAAAAASUVORK5CYII=","AND":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAA4CAMAAABdaI+oAAAAclBMVEX+3QAQBp/VADLmVxxwXF+2lWaykGK5mWnyzwu9nmzpxxr62AGvjF7Cn0ffuyXaNxyrh1zUsTXLpzHmhBG5lk7upAvkg2fOYkOpgFXuvQvqeQrDpnLfbR/YKRv7zALhThXzrwO/l2j+6WL0t5H/7oPwlQagv7hYAAABoUlEQVRYw+3Wy5LbIBAFUCXO7Qc0CNDbkmfisef/fzGbsRepmiyEVyn1guWpvqAWND++q1/NP+r087tqDvAAD/AA94P+ubwGdFTEBXKvAEWibzJABC2NRCd1YFQGiRBbUjhvZv1SAwqzah8zpQTjHHswm1SAPqterwBdr6rKzAouviayD3y5tGO7Te59ad9aQe9rInsJuFxu9/H0AK1IRWQJNuMyNh8f7QMksyC7wZDm9BdoMAS/E/QgI0zb/X6bnh0StJe9YCACjeNtHMfxATI4yO497BNhmsZpnObc5S1vmbRmD5swg4duG7otx5idc5E4hZpJyYbf59PQnaIbprbtxKxUTUokeoBNdz5/CihWTIrvkZ4duvL2tohRH/xuMM/G+ozcXtpOCDTHmg6Jhy/Qf57PgwOh39+hU0tz+DplF+NSQprBbj/ISmxERAQQgcgSrVwRWbFqSsCq4BWUZtKV+4oPWwKrsgIgNmaoKtjV/GAllxICoOuqTH0IJUv1Neq9IxCYFu9fdS8bJebZve7lsJRQSjxeXwd4gAf4P4N/ANQxL0pua+OcAAAAAElFTkSuQmCC","LUX":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAwAgMAAAD7ixVkAAAACVBMVEUAod7tKTn////17qLaAAAAG0lEQVQoz2MIxQIYRgXJFlyFBYwKki84CqgKAC7hPtCbbnXkAAAAAElFTkSuQmCC","KAZ":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAAAoCAMAAABevo0zAAAAPFBMVEUAq8Km1WGz2VmQ0G1JvpcjtKxjxIj/7C18y3kXsbOa0meIznIMrrpXwY5ux4HD3VA8up4yuKTZ4kPt6Dcn/jAtAAABp0lEQVQYGeXBO3LYMAwFwAcQgAD+Jd3/rvEktquIdKEmk138C/QsXfAiTeaEFwlRYbxI2XPGi+YYg/GiSZQZL4riqWOrIip+JFIxw464eqoTP6DmWrAUpw0TS0m8Vuw4DebAinjWaP1Us4ItSWmUioXWetDx4RIRr9hoveRU8Uyt63X80UwaNrpzyYEFa+n4dCtVbFTP4ljod9zHl0YcWAsvPrHQWY9vxbNiLYqXgicngDOObz4BVMWCXEwDT2hCXa/jy7QGNcHCORIRHhAxajY7Po1gQRkmeHZeNBh/F5kOQVyRj9/uyB24mCeeyWAeeFAuZqiOkOs47hTeKuy4h+JZuBfHgxjtdGiMpnFqMzsRLrdgIVIqDQ+CC5rhjOxWRhOBJsy7YaH2PB1PaukwqwiBCAKz15obVrqT54onMSrQuuKDigDBDUvWmVPgkZQAmntycgFQHGtGibliQRVA7RUftAs2PA0ixUbLFcDp3rCjvZwFG+Hduth95YadSMkNW7Ok1CWwF8WT40UzU2G8aDIR4UXKiQgvEmZivEiLecaLdOYu+H/8AsxaEUcm9sUAAAAAAElFTkSuQmCC"}
const flag=id=>'<img alt="" class="flag" src="'+countryFlags[id]+'">'
function data(name,controller){
 if(window.localAtlas)return window.localAtlas(name)
 return fetch(name+'.json',controller?{signal:controller.signal}:{}).then(r=>{if(!r.ok)throw Error(name);return r.json()})
}
const extras={MAR:'Maroc',IRN:'Iran',IRQ:'Irak',SYR:'Siria',UZB:'Uzbekistan',TKM:'Turkmenistan',KGZ:'Kârgâzstan',CHN:'China'}
const aliases={NLD:'Olanda',GBR:'Marea Britanie Anglia UK',CZE:'Republica Cehă',DEU:'Deutschland',MDA:'Moldova',SWE:'Sweden',UKR:'Kyiv'}
async function init(){
 const core=data('contur')
 imageAsset(smallMap?'mobil.webp':'relief.webp').then(img=>{
  base=img
  if(ready&&!selected)redraw()
 }).catch(()=>{if(ready)toast('Relieful nu este disponibil. Harta de bază rămâne activă.')})
 const {shapes,text,loc,reg,cols,idx}=await core
 colors=cols
 for(let [id,c] of Object.entries(shapes)){
  c.id=id;all[id]=c
 }
 text.trim().split('\n').forEach(line=>{
  let [id,n,cap,loc,nb,mount,river,lake,sea,why]=line.split('|')
  let co=loc.split(' ').map(Number),point=project(...co),label=project(...(positions[id]||co))
  let c=countries[id]=Object.assign(all[id],{n,cap,point,label,nb:nb?nb.split(' '):[],mount,river,lake,sea,why})
  names.push({id,n,k:'country',p:label,extra:aliases[id]||''},{id,n:cap,k:'capital',p:point})
 })
 for(let [i,c] of Object.values(countries).entries()){
  const used=c.nb.map(id=>countries[id]&&countries[id].color)
  c.color=[...palette.slice(i%palette.length),...palette.slice(0,i%palette.length)].find(t=>!used.includes(t))||palette[i%9]
 }
 for(const [k,n,x,y] of idx)names.push({k,n,p:[x,y]})
 for(let [id,n,x,y,r,pop,seat] of loc){
  if(!countries[id]||n===countries[id].cap||Math.hypot(x-countries[id].point[0],y-countries[id].point[1])<2)continue
  cities.push({id,n,x,y,r,pop,seat});names.push({id,n,p:[x,y],k:'city',r:seat?r:''})
 }
 for(let [id,n,x,y,p,b] of reg){
  regions.push({id,n,x,y,tile:p,b})
  if(n&&countries[id])names.push({id,k:'region',n,p:[x,y],b})
 }
 for(let [k,n,lon,lat,min,a,size] of features){
  let [x,y]=project(lon,lat)
  marks.push({k,n,x,y,min,a,size});names.push({k,n,p:[x,y]})
 }
 focusFeatures()
 if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(redraw)
 names.forEach(r=>r.q=normalize(r.n+' '+(r.extra||'')))
 ready=true
 resize()
 if(document.activeElement===search)showResults()
 requestAnimationFrame(loadWater)

}
function fold(close){
 if(ready&&w&&!compact()&&!focusMap)redraw()
 $('#legend').classList.toggle('closed',close);$('#fold').setAttribute('aria-expanded',!close)
}
$('#fold').onclick=()=>{
 fold(!$('#legend').classList.contains('closed'))
 if(focusMap&&w>1090)fly(arrange(),320)
}
function limit(v){
 if(focusMap)return limitFocus(v)
 v.s=clamp(v.s,minZoom,900)
 const mx=Math.max(0,4800-w/2/v.s),my=Math.max(0,3120-h/2/v.s)
 v.x=clamp(v.x,-mx,mx);v.y=clamp(v.y,-my,my);return v
}
function overview(){
 let s=Math.max(minZoom,Math.min((w-(w>950?210:0))/4610,h/4250))
 return limit({x:w>950?-445:w>740?-260:-120,y:-35,s:Math.max(s,Math.min(w/2980,h/3920))})
}
function fit(b){
 let [x,y,u,v]=b,phone=compact(),portrait=phone&&w<=h
 let left=phone?14:w>950?265:50,right=portrait?17:phone?330:370,top=portrait?65:26,bottom=portrait?h*.35+68:phone?65:85
 let s=clamp(Math.min((w-left-right)/(Math.max(.35,u-x)*1.13),(h-top-bottom)/(Math.max(.35,v-y)*1.13)),minZoom,900)
 return limit({x:(x+u)/2+(right-left)/2/s,y:(y+v)/2+(bottom-top)/2/s,s})
}
let scene=null,settleTimer=0,tween=null,resizeFrame=0
function resize(){
 const nx=canvas.clientWidth,ny=canvas.clientHeight
 if(!nx||!ny){if(!w&&typeof ResizeObserver!=='function')setTimeout(resize,160);return}
 if(nx===w&&ny===h)return
 search.placeholder=innerWidth<740?'Caută…':'Caută o țară sau un oraș…'
 const old=w,prevFit=selected?focusMap.fit:old?overview():null
 const oldView=view
 interrupt();pins.clear()
 w=nx;h=ny
 dpr=Math.min(eco?1.35:2,window.devicePixelRatio||1,Math.sqrt((eco?1350000:3200000)/(w*h)),4096/Math.max(w,h))
 const px=Math.round(w*dpr),py=Math.round(h*dpr)
 if(canvas.width!==px)canvas.width=px
 if(canvas.height!==py)canvas.height=py
 minZoom=Math.max(w/9600,h/6240)
 if(!old||(w<=950)!==(old<=950))fold(compact()||w<=950||!!selected&&w<=1090)
 if(!selected)setCompass(0,0,w,h)
 const dest=selected?arrange():overview()
 view=dest
 if(old&&prevFit&&oldView.s>prevFit.s*1.04){
  const scale=oldView.s/prevFit.s
  view=limit({x:oldView.x+(dest.x-prevFit.x)/scale,y:oldView.y+(dest.y-prevFit.y)/scale,s:dest.s*scale})
 }
 draw()
 clearTimeout(window.bootTimer)
 canvas.style.opacity=1
 if(!countryRequest)$('#loading').hidden=true
}
function redraw(){
 if(!frame&&ready)frame=requestAnimationFrame(()=>{frame=0;if(!settleTimer)draw()})
}
function animateScene(transform,ms,opacity=1){
 if(!motion||!canvas.animate)return
 if(tween)tween.cancel()
 tween=canvas.animate([{transform,opacity},{transform:'none',opacity:1}],{duration:eco?Math.min(220,ms):ms,easing:'cubic-bezier(.18,.72,.24,1)'})
 busy=true
 tween.onfinish=()=>{busy=false;tween=null}
}
function moveBetween(from,to){
 const k=to.s/from.s
 const x=(from.x-to.x)*to.s+w*(1-k)/2,y=(from.y-to.y)*to.s+h*(1-k)/2
 return {x,y,k,css:'translate('+x+'px,'+y+'px) scale('+k+')'}
}
function fly(dest,ms=380){
 if(!ready)return
 interrupt()
 const from=view
 view=limit(Object.assign({},dest))
 draw()
 const tr=moveBetween(view,from)
 if(tr.k>=1&&tr.k<=2.5&&Math.abs(tr.x)<w*1.6&&Math.abs(tr.y)<h*1.6)animateScene(tr.css,ms)
 else animateScene('translate('+w*.035+'px,'+h*.035+'px) scale(.93)',ms,.68)
}
function interrupt(){
 if(tween)tween.cancel()
 tween=null;busy=false
 if(settleTimer)finishMove()
}
function finishMove(){
 clearTimeout(settleTimer);settleTimer=0
 if(scene&&canvas.style.transform)draw()
}
function previewMove(){
 if(!scene)return redraw()
 const tr=moveBetween(scene,view)
 clearTimeout(settleTimer)
 if(tr.k<.82||tr.k>1.8||Math.abs((scene.x-view.x)*view.s)>w*.16||Math.abs((scene.y-view.y)*view.s)>h*.16){
  settleTimer=0;redraw()
 }else{
  canvas.style.transform=tr.css
  settleTimer=setTimeout(finishMove,105)
 }
}
function zoom(f,x=w/2,y=h/2,smooth=false){
 if(!ready)return
 cancelLoad()
 if(selected&&smooth){x=focusMap.mx;y=focusMap.my}
 if(smooth||tween)interrupt();let [cx,cy]=world(x,y),s=clamp(view.s*f,minZoom,900)
 let dest=limit({x:cx-(x-w/2)/s,y:cy-(y-h/2)/s,s})
 if(smooth)fly(dest,290);else{view=dest;previewMove()}
}
function inView(b){
 return b[0]<view.x+w/2/view.s&&b[2]>view.x-w/2/view.s&&b[1]<view.y+h/2/view.s&&b[3]>view.y-h/2/view.s
}
function draw(){
 if(!ready||!w||!h)return
 if(frame){cancelAnimationFrame(frame);frame=0}
 clearTimeout(settleTimer);settleTimer=0
 canvas.style.transform='';scene=Object.assign({},view)
 clearHover();requestLayers()
 if(focusMap){drawCountry();return}
 let s=view.s,flare=clamp((pulse-performance.now())/1100,0,1)
 const visible=Object.values(all).filter(c=>inView(c.bounds))
 ctx.setTransform(dpr*s,0,0,dpr*s,dpr*(w/2-view.x*s),dpr*(h/2-view.y*s))
 ctx.fillStyle='#92cee5';ctx.fillRect(-4801,-3121,9602,6242)
 if(base)raster(highRes&&s>.31&&mode===0?highRes:base,-4800,-3120,9600,6240)
 ctx.lineJoin=ctx.lineCap='round'
 const stroke=(p,c,width)=>{ctx.strokeStyle=c;ctx.lineWidth=width/s;ctx.stroke(p)}
 const tint=(p,c)=>{ctx.fillStyle=c;ctx.fill(p,'evenodd')}
 const path=shapeOf
 function climateFill(p){
  ctx.save();ctx.clip(p,'evenodd');raster(climate,-4800,-3120,9600,6240);ctx.restore()
 }
 if(mode===2&&climate){
  const land=new Path2D()
  for(let c of visible)land.addPath(path(c))
  climateFill(land)
 }else if(mode===1||!base){
  ctx.globalAlpha=base ? .83 : 1
  for(let c of visible)tint(path(c),mode===1?(c.color||'#e4e6d9'):'#bcd9ad')
  ctx.globalAlpha=1
 }
 stroke(grid,'#f2fcff68',.72)
 if(active.region||s>.6){
  ctx.setLineDash([3/s,2/s])
  for(let r of regions)if(r.raw&&s>.19&&inView(r.b)){
   stroke(vector(r),active.region?'#52587087':'#48586c55',active.region?1.05:.65)
  }
  ctx.setLineDash([])
 }

 const waterGlow=highlight==='river'?flare:0
 for(let r of rivers){
  if(!r.raw||!inView(r.b)||s*r.len<6||s<.32&&r.r>7&&r.len<500||s<.5&&r.r>9&&r.len<190)continue
  let size=clamp((r.r<5?1.18:r.r<7?.94:.52)*Math.pow(s/.24,.32),.43,3.8)
  stroke(vector(r),waterGlow?'#0071ec':r.r>7?'#329de5ac':'#208bdcde',size+waterGlow*1.9)
 }
 for(let l of lakes)if(l.raw&&inView(l.b)){
  tint(vector(l),'#65bfea');stroke(l.path,'#359fdb',.65+(highlight==='lake'?flare*3:0))
 }
 for(let c of visible){
  stroke(path(c),'#344945aa',s>.45?2.15:1.55)
  stroke(path(c),'#ffffffed',s>.45?1.28:.89)
 }
 ctx.setTransform(dpr,0,0,dpr,0,0)
 labels(flare)
 let dist=[500,250,200,100,50,25,20,10,5,2,1,.5,.25,.1,.05].find(a=>a*s<=(w<650?74:112))||.05
 $('#scale div').style.width=dist*s+'px';$('#scale span').textContent=dist<1?(1000*dist)+' m':dist+' km'
}
const major='FRA ESP GBR DEU POL ITA ROU UKR SWE FIN NOR RUS TUR'.split(' ')
const medium='ISL IRL BLR GRC PRT BGR HUN CZE AUT DNK SRB LTU LVA EST NLD BEL CHE KAZ'.split(' ')
const riverMain=['Dunărea','Rin','Volga','Nipru','Don','Sena','Pad','Vistula','Elba','Loara','Ron','Tajo','Tamisa','Ebro','Nistru','Ural']
const labelColors={country:'#1b3441',capital:'#102e45',city:'#223951',mount:'#603c24',sea:'#13567c',strait:'#0b507b',gulf:'#0b577c',river:'#055fa8',lake:'#045f92',region:'#593f6a'}
const seenNames=new Set()
function labels(flare){
 const s=view.s,occupied=[],spots=[],focus=selected&&selected.id
 if(w>740){occupied.push([w-115,0,w,116]);if(!$('#legend').classList.contains('closed'))occupied.push([0,0,$('#legend').offsetWidth+16,$('#legend').offsetHeight+16])}
 const cs=Object.values(countries).sort((a,b)=>score(b)-score(a))
 function score(c){return c===selected?10:selected&&selected.nb.includes(c.id)?5:major.includes(c.id)?3:medium.includes(c.id)?2:1}
 function free(l,t,r,b){return !occupied.some(o=>o[0]<r&&o[2]>l&&o[1]<b&&o[3]>t)}
 function txt(n,x,y,k,size,angle=0,space=0,force=false,align='center'){
  if(!n||x<0||x>w||y<0||y>h)return false
  let sea=k==='sea'||k==='strait'||k==='gulf',italic=sea||k==='river'||k==='lake'
  ctx.font=(italic?'italic ':'')+(sea?'500 ':k==='country'?'730 ':k==='capital'?'620 ':k==='mount'?'680 ':'550 ')+size+'px '+(sea?'Georgia,serif':'Inter,Arial')
  ctx.letterSpacing=space+'px'
  let width=ctx.measureText(n).width,a=angle*D,ax=Math.abs(Math.sin(a)),ay=Math.abs(Math.cos(a))
  let dx=(width*ay+size*ax)/2+3,dy=(width*ax+size*ay)/2+2
  if(align==='left')x+=width/2
  else if(align==='right')x-=width/2
  let box=[x-dx,y-dy,x+dx,y+dy]
  if(!force&&(!free(...box)||x+dx>w+6||x-dx< -6))return false
  occupied.push(box)
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.lineWidth=k==='country'?2.8:sea?2.3:3
  ctx.strokeStyle=sea?'#ecfbff80':k==='country'?'#fffeeaae':'#ffffffd9'
  if(highlight===k&&flare>0){ctx.strokeStyle='#feffbd';ctx.shadowColor='#fff672';ctx.shadowBlur=14*flare;ctx.lineWidth=5}
  ctx.strokeText(n,0,0);ctx.fillStyle=labelColors[k];ctx.fillText(n,0,0)
  ctx.restore();return true
 }
 function dot(x,y,capital){
  ctx.beginPath();ctx.arc(x,y,capital?4.1:2.6,0,Math.PI*2);ctx.fillStyle=capital?'#152b42':'#334a60';ctx.fill()
  ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke()
  if(capital){ctx.beginPath();ctx.arc(x,y,1.55,0,2*Math.PI);ctx.fillStyle='#fff';ctx.fill()}
 }
 function place(n,x,y,k,size,force){
  let span=k==='capital'?8:6
  return txt(n,x+span,y,k,size,0,0,false,'left')||txt(n,x-span,y,k,size,0,0,false,'right')||txt(n,x,y-14,k,size)||txt(n,x,y+14,k,size,0,0,force)
 }
 if(marked){
  let [x,y]=pt(...marked.p)
  ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fillStyle='#006bdd3d';ctx.fill()
  dot(x,y,true);txt(marked.n,x,y-22,'capital',15,0,0,true)
 }
 for(let c of cs){
  let [x,y]=pt(...c.point)
  if(x<-6||x>w+6||y<-6||y>h+6)continue
  if(c!==selected&&s<.39&&['VAT','MCO','LIE','SMR','KOS','AND','LUX'].includes(c.id))continue
  spots.push({x,y,c});occupied.push([x-5,y-5,x+5,y+5])
 }
 function countryLabels(min,max){
  if(!active.country)return
  for(let c of cs){
   let rank=score(c)
   if(rank<min||rank>max||c===selected)continue
   let [x,y]=pt(...c.label),n=c.n.toLocaleUpperCase('ro')
   if(c.id==='GBR'&&s<.156)n='REGATUL UNIT'
   if(c.id==='MDA'&&s<1)n='MOLDOVA'
   if(rank===1&&s<.49||rank===2&&s<.137||rank===3&&s<.09)continue
   if((c.b[2]-c.b[0])*s<44&&rank<3)continue
   let size=clamp((rank>=3?13:11.5)*Math.pow(s/.194,.22),rank>=3?11:10,17)
   let a=({PRT:-66,NOR:-32,ITA:46,GBR:-8,SWE:-60})[c.id]||0
   let spacing=rank>=3?1.55:1
   if(!txt(n,x,y,'country',size,a,spacing)&&rank>=2){
    for(let d of [-13,14,-23,23])if(txt(n,x,y+d,'country',size,a,spacing))break
   }
  }
 }
 seenNames.clear()
 function geographic(k){
  if(!active[k])return
  const boosted=highlight===k
  for(let m of marks){
   if(m.n==='Alpi'&&s<.31&&!selected)continue
   if((m.n==='Oceanul Atlantic'&&s<.31&&w>950&&!selected)||m.k!==k||m.min>s&&!boosted||m.min>s*2.7&&boosted)continue
   let [x,y]=pt(m.x,m.y)
   const size=clamp(m.size*(s/.19)**.12,12,m.size+4)
   if(txt(m.n,x,y,k,size,m.a,k==='mount'?1.5:k==='sea'?1.1:.25))seenNames.add(m.n)
  }
  if(k!=='river'&&k!=='lake')return
  for(let r of k==='river'?rivers:lakes){
   if(!r.n||seenNames.has(r.n)||!inView(r.b))continue
   if(selected){let [l,t,u,b]=selected.b;if(r.x<l-85||r.x>u+85||r.y<t-80||r.y>b+80)continue}
   let [x,y]=pt(r.x,r.y)
   if(k==='river'&&(!riverMain.includes(r.n)&&s<.42&&!boosted&&!selected||r.len*s<(boosted||selected?34:68)))continue
   if(k==='lake'&&r.len*s<(boosted?14:38))continue
   if(txt(r.n,x,y,k,s>.56?13:12,k==='river'?r.a:0,.3))seenNames.add(r.n)
  }
 }
 function administrative(){
  if(!active.region)return
  for(let r of regions){
   if(selected&&r.id!==focus||!inView(r.b)||!selected&&s<.19)continue
   let [x,y]=pt(r.x,r.y)
   if((r.b[2]-r.b[0])*s>(s<.33?82:29))txt(r.n.toLocaleUpperCase('ro'),x,y,'region',s>1?12:11,0,.7)
  }
 }
 function townLabels(){
  for(let c of cities){
   if(c.id!==focus&&(selected||s<.32&&(!active.city||c.pop<900000))||c.pop<100000&&s<.4&&!c.seat||c.id!==focus&&s<.57&&c.pop<400000)continue
   let [x,y]=pt(c.x,c.y)
   if(x<0||x>w||y<0||y>h)continue
   if(!free(x-4,y-4,x+4,y+4))continue
   dot(x,y,false);occupied.push([x-3,y-3,x+3,y+3])
   if(active.city&&!((marked&&marked.n)===c.n))place(c.n,x,y,'city',s>.74?13:12)
  }
 }
 if(active.capital)for(let {x,y,c} of spots)if(c===selected&&(marked&&marked.n)!==c.cap)place(c.cap,x,y,'capital',15,true)
 if(selected&&active.river&&['ROU','HUN','SRB','BGR','AUT','SVK'].includes(focus))txt('Dunărea',...pt(...project(...({ROU:[24.3,43.72],HUN:[18.9,46.6],SRB:[21.4,44.76],BGR:[25.2,43.65],AUT:[15.1,48.2],SVK:[17.74,47.79]})[focus])),'river',13,focus==='HUN'?73:0)
 if(highlight==='region')administrative()
 if(highlight==='city')townLabels()
 if(highlight)geographic(highlight)
 if(s<.31&&active.mount&&!selected)txt('Alpi',...pt(-350,687),'mount',13,-9,1.5)
 if(s<.31&&active.sea&&w>950&&!selected){let [x,y]=pt(-2000,235);if(x>290){txt('Oceanul',x,y-17,'sea',18,-12,1.8,true);txt('Atlantic',x+7,y+16,'sea',18,-12,1.8,true)}}
 countryLabels(3,10)
 if(active.capital)for(let {x,y,c} of spots)if(c!==selected&&score(c)>=3&&(marked&&marked.n)!==c.cap&&s>.117)place(c.cap,x,y,'capital',s>.39?14:12.5)
 countryLabels(1,2)
 for(let k of ['sea','mount','gulf','strait','lake','river'])if(k!==highlight)geographic(k)
 if(active.capital)for(let {x,y,c} of spots)if(score(c)<3&&s>.16&&(marked&&marked.n)!==c.cap)place(c.cap,x,y,'capital',s>.35?13:12)
 if(highlight!=='region')administrative()
 if(highlight!=='city')townLabels()
 for(let p of spots)dot(p.x,p.y,true)
}
const outline=$('#hover path')
function clearHover(){
 if(hover||outline.hasAttribute('d'))outline.removeAttribute('d')
 hover=null;$('#tip').hidden=true
}
function showHover(c){
 clearHover()
 if(!c)return
 hover=c
 outline.setAttribute('d',view.s>.38&&c.fine?c.fine:c.l)
 outline.setAttribute('transform','translate('+(w/2-view.x*view.s)+' '+(h/2-view.y*view.s)+') scale('+view.s+')')
}
function hit(x,y){
 if(focusMap)return null
 let [a,b]=world(x,y)
 for(let c of Object.values(countries)){
  let [cx,cy]=pt(...c.point)
  if(Math.hypot(cx-x,cy-y)<6&&view.s>.35)return c
 }
 ctx.save();ctx.setTransform(1,0,0,1,0,0)
 let c=[countries.VAT,...Object.values(countries)].find(c=>{
  let [l,t,r,d]=c.bounds
  return a>=l&&a<=r&&b>=t&&b<=d&&ctx.isPointInPath(shapeOf(c),a,b,'evenodd')
 })
 ctx.restore();return c
}
let timeout
function toast(text){
 let el=$('#notice');el.textContent=text;el.hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>el.hidden=true,2250)
}
function sync(){
 active.climate=mode===2
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',mode===+b.dataset.mode))
 $$('[data-k]').forEach(b=>b.setAttribute('aria-checked',!!active[b.dataset.k]))
}
function key(z){return '<div class="key">'+z.map(i=>'<div><i style="--col:'+colors[i]+'"></i>'+types[i]+'</div>').join('')+'</div>'}
let climateFolded=false
const modeClimate=$('[data-mode="2"]')
function foldClimate(folded){
 climateFolded=folded
 infoCard()
 if(folded)modeClimate.focus({preventScroll:true})
}
function infoCard(){
 let c=selected
 const overviewClimate=!c&&mode===2
 card.hidden=!c&&(!overviewClimate||climateFolded)
 document.body.classList.toggle('panel',!card.hidden)
 $('.reopen').hidden=!overviewClimate||!climateFolded
 if(overviewClimate){
  modeClimate.setAttribute('aria-controls','card')
  modeClimate.setAttribute('aria-expanded',!climateFolded)
  modeClimate.title=climateFolded?'Arată zonele climatice':'Minimizează zonele climatice'
 }else{
  modeClimate.removeAttribute('aria-expanded');modeClimate.removeAttribute('aria-controls')
  modeClimate.removeAttribute('title')
 }
 if(card.hidden)return
 if(selected){countryCard();return}
 const close='<button id="leave" aria-label="Dezactivează harta climatică" title="Dezactivează harta climatică">'+icon('x')+'</button>'
 card.innerHTML='<h2 class="climateHeading"><button id="foldClimate" aria-label="Minimizează zonele climatice" title="Minimizează">Zone climatice'+icon('chev')+'</button>'+close+'</h2><p class="caption">Köppen–Geiger · 1991–2020</p>'+key([1,2,3,4,5,6,7,8])+'<button class="primary" id="more">'+icon('info')+'Despre tipurile de climă</button>'
 card.scrollTop=0;$('#leave').onclick=()=>changeMode(beforeClimate)
 const handle=$('#foldClimate')
 let down=null
 handle.onclick=()=>foldClimate(true)
 handle.onpointerdown=e=>{down=e.clientY;handle.setPointerCapture(e.pointerId)}
 handle.onpointerup=e=>{if(down!==null&&e.clientY-down>22)foldClimate(true);down=null}
 handle.onpointercancel=()=>{down=null}
 $('#more').onclick=climateInfo
}
function changeMode(i){
 cancelLoad()
 if(i===2&&mode!==2){beforeClimate=mode;if(!selected)climateFolded=false}
 mode=i;zoneId=0;if(focusMap)focusMap.mask=null;sync();infoCard();redraw()
 if(compact())fold(true)
}
const extraLayers=['mount','river','city','lake','gulf','strait','sea','capital']
async function choose(c){
 if(!c||!ready)return false
 return enterCountry(c)
}
function home(){
 cancelLoad();if(!ready)return
 if(selected)return leaveCountry()
 selected=null;marked=null;highlight='';hover=null;sync();infoCard();fly(overview());$('#tip').hidden=true
}
$('#home').onclick=()=>{if(!selected)return home();focusCue=null;fly(focusMap.fit,370)}
$('#europe').innerHTML=icon('x')+' Europa'
$('#europe').onclick=$('#brand').onclick=home
$('#plus').onclick=()=>zoom(1.48,w/2,h/2,true)
$('#minus').onclick=()=>zoom(1/1.48,w/2,h/2,true)
$$('[data-mode]').forEach(b=>b.onclick=()=>{if(b===modeClimate&&mode===2&&!selected){foldClimate(!climateFolded);return}changeMode(+b.dataset.mode)})
$$('[data-k]').forEach(b=>b.onclick=()=>{
 const k=b.dataset.k
 if(k==='climate')return changeMode(mode===2?(beforeClimate===2?0:beforeClimate):2)
 active[k]=!active[k];touched.add(k)
 if((marked&&marked.k)===k)marked=null
 if((focusCue&&focusCue.k)===k)focusCue=null
 highlight=active[k]?k:'';pulse=motion?performance.now()+1100:0
 if(highlight==='region'&&view.s<.33&&!selected)toast('Apropie harta pentru a vedea regiunile mai mici.')
 
 sync();redraw()
 if(active[k]&&motion)setTimeout(redraw,1150)
})
function modal(html){
 $('article').innerHTML=html;dialog.showModal();dialog.scrollTop=0
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
function details(c){
 let rows=[['capital','Capitala',c.cap+(c.id==='CHE'?' (oraș federal)':'')],['country',c.id==='RUS'?'Vecini în zona hărții':'Vecini tereștri',c.nb.map(id=>countries[id]?'<button data-id="'+id+'">'+countries[id].n+'</button>':extras[id]+' ').join('')||'Stat insular, fără vecini tereștri'],['mount','Relief',c.mount],['river','Râuri și fluvii',c.river],['lake','Lacuri',c.lake],['sea','Mări, golfuri și strâmtori',c.sea]]
 let seats=cities.filter(o=>o.id===c.id&&o.seat&&o.r).map(o=>[o.r,o.n,o])
 if(c.id==='SWE')seats.push(['Stockholm','Stockholm',{x:c.point[0],y:c.point[1],n:c.cap}])
 if(c.id==='ROU')seats.push(['Ilfov','București',{x:c.point[0],y:c.point[1],n:c.cap}])
 seats.sort((a,b)=>a[0].localeCompare(b[0],'ro'))
 let admin=seats.length?'<details><summary>'+(c.id==='ROU'?'Județe și reședințe (41)':'Exemple de reședințe regionale')+'</summary>'+seats.map(([r,n],i)=>'<div>'+r+' <button data-seat="'+i+'">'+n+'</button></div>').join('')+'</details>':''
 modal('<h2>'+flag(c.id)+c.n+'</h2>'+rows.filter(r=>r[2]).map(([k,n,v])=>'<div class="row">'+icon(k)+'<div><b>'+n+'</b>'+v+'</div></div>').join('')+admin+'<h3>De ce variază clima?</h3><p>'+c.why+'</p>'+key(c.z)+'<button class="primary" id="climates">Despre tipurile de climă</button>')
 $$('[data-id]').forEach(b=>b.onclick=()=>{dialog.close();choose(countries[b.dataset.id])})
 $$('[data-seat]').forEach(b=>b.onclick=()=>{let seat=seats[+b.dataset.seat][2];dialog.close();locate({id:c.id,n:seat.n,k:'city',p:[seat.x,seat.y]})})
 $('#climates').onclick=climateInfo
}
function climateInfo(){
 let desc=['','Precipitații foarte reduse. Evaporarea potențială depășește mult cantitatea de apă primită.','Climă semiaridă, cu ploi puține și secete frecvente.','Veri uscate și precipitații mai bogate în sezonul rece.','Veri fierbinți și umiditate suficientă pentru a evita un sezon secetos pronunțat.','Ierni relativ blânde, veri moderate sau răcoroase și precipitații în toate anotimpurile.','Ierni reci și veri mai calde, cu diferențe mari de temperatură între anotimpuri.','Ierni lungi și veri scurte și răcoroase. Apare și la altitudini mari.','Temperatura medie a celei mai calde luni rămâne sub 10 °C. Cuprinde tundra și zonele cu ghețuri permanente.']
 modal('<h2>Climatele Europei</h2><p>Harta grupează clasele Köppen–Geiger după temperatură și precipitații. La munte, urcarea în altitudine poate produce schimbări similare deplasării spre nord.</p>'+types.slice(1).map((t,j)=>'<h3><span style="display:inline-block;width:15px;height:15px;border-radius:4px;background:'+colors[j+1]+'"></span> '+t+'</h3><p>'+desc[j+1]+'</p>').join('')+'<small>Beck și colab. (2023), normale climatice 1991–2020. Harta este generalizată la aproximativ 2,4 km. Clasificarea climatică poate diferi de regionalizarea din manuale. În fișe apar zonele cu acoperire semnificativă.</small>')
}
$('#guide').onclick=()=>modal(`<h2>Ghidul atlasului</h2>
<h3>Explorează Europa</h3><p>Apasă pe o țară pentru a-i vedea clima, capitala și explicațiile. Țara apare singură, cu nordul în sus. Atinge un reper ca să îl mărești sau o culoare ca să izolezi o zonă climatică. Atinge din nou pentru a reveni. Pe telefon, derulează fișa de jos sau atinge numele țării pentru a o extinde. Alege un vecin pentru a trece la el.</p>
<h3>Folosește legenda</h3><p>Comutatoarele controlează denumirile. Relieful și apele rămân pe hartă. La apropiere apar mai multe detalii. Cercurile cu punct alb marchează capitalele, iar punctele simple indică alte orașe.</p>
<h3>Schimbă harta</h3><p>Harta fizică arată altitudinile, cea politică diferențiază țările, iar cea climatică arată distribuția climatelor. Apasă pe „Zone climatice” pentru a ascunde legenda, apoi pe „Climatică” pentru a o redeschide. Butonul × oprește culorile climatice.</p>
<h3>Mișcare și căutare</h3><p>Trage harta cu degetul sau cu mouse-ul. Folosește două degete, rotița sau butoanele + și − pentru zoom. Butonul cu țintă recentrează harta. Într-o țară, butonul „Europa” revine la continent. Caută și fără diacritice, de exemplu „Suedia”, „Iasi” sau „Dunarea”.</p>
<p>Tasta / deschide căutarea. Săgețile deplasează harta, iar Esc închide selecția.</p>
<h3>Surse și acoperire</h3><p><small>Contururi, ape, orașe și umbrirea reliefului din <a target="_blank" rel="noopener" href="https://www.naturalearthdata.com/">Natural Earth</a>. Altitudini și adâncimi din <a target="_blank" rel="noopener" href="https://www.ncei.noaa.gov/products/etopo-global-relief-model">NOAA ETOPO1</a>. Climate după <a target="_blank" rel="noopener" href="https://doi.org/10.1038/s41597-023-02549-6">Beck și colab. (2023)</a>, 1991–2020, via Stanford Natural Capital Alliance. Conturul Vaticanului provine de la geoBoundaries (gbOpen). Steaguri de la <a target="_blank" rel="noopener" href="https://flagcdn.com/">FlagCDN</a>.</small></p>
<small>Proiecție azimutală echivalentă Lambert pentru continent și proiecție cilindrică echidistantă pentru țara selectată. Indicatoarele reprezintă orientarea hărții, independent de rotirea telefonului. Scara este orientativă. Sunt prezentate teritoriile din zona hărții, cu o selecție de elemente geografice. Unele cursuri de apă sunt schițate orientativ. Granițele și diviziunile administrative sunt generalizate. Kosovo are statut disputat. La scara microstatelor, culorile reliefului și ale climei sunt aproximative.</small>`)
const pins=new Map()
let drag=false,last=null,pinD=0,origin,prevHover=0
function pointer(e){return [e.clientX,e.clientY-canvas.parentElement.getBoundingClientRect().top]}
function pair(){
 let [[x,y],[u,v]]=[...pins.values()]
 return [(x+u)/2,(y+v)/2,Math.max(1,Math.hypot(x-u,y-v))]
}
canvas.onpointerdown=e=>{
 if(!ready||e.button!==0)return
 cancelLoad();interrupt();closeSearch();clearHover();canvas.setPointerCapture(e.pointerId)
 let p=pointer(e);pins.set(e.pointerId,p);$('#tip').hidden=true;hover=null;canvas.style.cursor='grabbing'
 if(pins.size===1){drag=false;last=origin=p}
 else{drag=true;last=pair();pinD=last[2]}
}
canvas.onpointermove=e=>{
 if(!ready)return
 let p=pointer(e)
 if(pins.has(e.pointerId)){
  pins.set(e.pointerId,p)
  if(pins.size>=2)p=pair()
  if(!drag&&Math.hypot(p[0]-origin[0],p[1]-origin[1])<5)return
  drag=true
  let [mx,my]=world(last[0],last[1]),s=clamp(view.s*(p[2]?p[2]/pinD:1),minZoom,900)
  view=limit({x:mx-(p[0]-w/2)/s,y:my-(p[1]-h/2)/s,s})
  last=p;pinD=p[2];previewMove()
 }else if(e.pointerType==='mouse'&&!focusMap&&!busy&&!settleTimer&&performance.now()-prevHover>36){
  prevHover=performance.now();let next=hit(...p)
  if(hover!==next)showHover(next)
  canvas.style.cursor=hover?'pointer':'grab'
  let tip=$('#tip');tip.hidden=!hover||hover===selected
  if(!tip.hidden){tip.textContent=hover.n;tip.style.left=Math.min(w-tip.offsetWidth-5,p[0]+14)+'px';tip.style.top=Math.max(2,p[1]-43)+'px'}
 }
}
canvas.onpointerup=canvas.onpointercancel=e=>{
 if(!pins.has(e.pointerId))return
 pins.delete(e.pointerId)
 if(pins.size){last=pins.size>=2?pair():[...pins.values()][0];pinD=last[2];return}
 if(drag){if(frame)draw();else finishMove()}
 canvas.style.cursor='grab'
 if(!drag&&e.type==='pointerup'){
  if((compact()||selected&&w<=1090)&&!$('#legend').classList.contains('closed')){fold(true);return}
  if(focusMap){
   let [x,y]=pointer(e)
   let spot=focusHits.find(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)
   if(spot)showPlace(spot[4])
   else if(focusCue){focusCue=null;fly(focusMap.fit,350)}
   else if(zoneId)filterZone(zoneId)
   return
  }
  let c=hit(...pointer(e))
  if(c)choose(c);else if(selected)home()
 }
}
canvas.onpointerleave=clearHover
canvas.addEventListener('wheel',e=>{
 if(!ready)return
 e.preventDefault();clearHover()
 zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?20:1),-200,200)*.002),...pointer(e))
},{passive:false})
let index=-1
function showResults(){
 if(!ready)return
 cancelLoad()
 let q=normalize(search.value.trim())
 let matches=[],rest=[]
 if(q){
  for(const item of names){
   if(item.q.startsWith(q))matches.push(item)
   else if(rest.length<30&&item.q.includes(q))rest.push(item)
   if(matches.length===30)break
  }
  matches.push(...rest)
 }else matches=['ROU','SWE','FRA','ITA','DEU'].map(id=>names.find(n=>n.id===id&&n.k==='country'))
 results=matches.slice(0,30);index=-1
 $('#results').innerHTML=results.map((r,i)=>{
  let cap=r.id?countries[r.id]:null
  let kind={capital:'Capitală',country:'Țară',region:'Regiune',city:'Oraș',river:'Râu',mount:'Relief',lake:'Lac',sea:'Mare / ocean',strait:'Strâmtoare',gulf:'Golf'}[r.k]
  return '<button data-index="'+i+'">'+(r.id?flag(r.id):icon(r.k))+r.n+'<small>'+(r.k==='country'?cap.cap:cap?(r.r?'Reședință · '+r.r:kind+' · '+cap.n):kind)+'</small></button>'
 }).join('')||'<p>Niciun rezultat. Încearcă alt nume.</p>'
 $('#results').hidden=false;$('kbd').hidden=true;$('#clear').hidden=false
 $$('[data-index]').forEach((b,i)=>b.onclick=()=>locate(results[i]))
}
function closeSearch(){
 $('#results').hidden=true;$('#clear').hidden=true;$('kbd').hidden=false;search.value='';search.blur()
}
async function locate(r){
 closeSearch()
 if(!r)return
 if(r.k==='country'||r.k==='capital'){choose(countries[r.id]);if(r.k==='capital'){active.capital=true;sync()}return}
 if(r.id){
  if(!await choose(countries[r.id]))return
  interrupt()
  let m=focusMap
  view=m.fit
  showPlace(m.anchors.find(o=>o.n===r.n&&o.k===r.k)||{n:r.n,k:r.k,p:m.local(...r.p)})
  return
 }
 cancelLoad();if(selected)leaveCountry()
 marked=r;active[r.k]=true;highlight=r.k;sync();if(compact())fold(true)
 let s=Math.max(.56,Math.min(3.5,(r.b?fit(r.b).s:r.k==='city'?1.55:.88)))
 let [x,y]=r.p
 let offset=selected&&w>740?80:0
 fly(limit({x:x+offset/s,y:y+(compact()&&selected?h*.16:0)/s,s}))
}
search.onfocus=search.oninput=showResults;$('#clear').onclick=closeSearch
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#searchBox')&&!$('#results').hidden)closeSearch()})
search.onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();closeSearch()}
 if(e.key==='Enter'&&results.length)locate(results[Math.max(0,index)])
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();index=clamp(index+(e.key==='ArrowDown'?1:-1),0,results.length-1)
  $$('[data-index]').forEach((b,i)=>{b.classList.toggle('hot',index===i);if(index===i)b.scrollIntoView({block:'nearest'})})
 }
}
window.addEventListener('keydown',e=>{
 if(dialog.open||e.target===search||!ready||e.ctrlKey||e.metaKey)return
 if(e.key==='/'){e.preventDefault();search.focus()}
 if(e.key==='Escape'){if(!selected&&mode===2&&!climateFolded)foldClimate(true);else{closeSearch();home()}}
 if(e.key==='+'||e.key==='=')zoom(1.45,w/2,h/2,true)
 if(e.key==='-')zoom(1/1.45,w/2,h/2,true)
 let p={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
 if(p){e.preventDefault();fly(limit({x:view.x+p[0]*110/view.s,y:view.y+p[1]*110/view.s,s:view.s}),180)}
})
// The native shell uses this hook only when Android reports memory pressure.
window.atlasTrim=()=>{
 recent.clear()
 highRes=null
 if(!selected||mode!==0)landImg=null
 if(mode!==2&&(!selected||returnMode!==2))climate=null
 for(const list of [rivers,lakes,regions,Object.values(all)])for(const o of list)o.path=null
}
const androidApp=!!window.localAtlas
window.atlasFull=value=>$('#full').innerHTML=icon(value?'shrink':'expand')
window.atlasBack=()=>{
 if(countryRequest)cancelLoad()
 else if(dialog.open)dialog.close()
 else if(!$('#results').hidden)closeSearch()
 else if(card.classList.contains('raised'))card.classList.remove('raised')
 else if(compact()&&!$('#legend').classList.contains('closed'))fold(true)
 else if(selected)home()
 else if(mode===2&&!climateFolded)foldClimate(true)
 else if(mode===2)changeMode(beforeClimate)
 else return false
 return true
}
$('#full').onclick=async()=>{
 if(androidApp){location.href='atlas://fullscreen';return}
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('Ecranul complet nu este disponibil în acest browser.')}
}
document.onfullscreenchange=()=>{$('#full').innerHTML=icon(document.fullscreenElement?'shrink':'expand')}
window.addEventListener('resize',()=>{
 if(!ready)return
 cancelAnimationFrame(resizeFrame)
 resizeFrame=requestAnimationFrame(resize)
})
canvas.addEventListener('contextrestored',redraw)
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(ready)resize()}).observe(canvas.parentElement)
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&ready){if(!w||!h)resize();else redraw()}
})
fold(compact())
init().catch(()=>{clearTimeout(window.bootTimer);window.atlasFailed()})
