'use strict'
let focusMap=null, zoneId=0, focusHits=[],focusCue=null,landImg,countryRequest=null
const unit=111.1949266
function lonlat(x,y){
 let r=Math.hypot(x,y)
 if(r<.00001)return [16,53]
 let c=2*Math.asin(r/(2*R)),a=Math.cos(c),b=Math.sin(c)
 return [16+Math.atan2(x*b,r*c0*a+y*s0*b)/D,Math.asin(a*s0-y*b*c0/r)/D]
}
function focusFeatures(){
 const known=new Set(names.map(o=>o.k+"|"+o.n))
 for(let line of coordinates){
  let [id,...groups]=line.split('|'),c=countries[id]
  c.pois=[]
  groups.forEach((v,i)=>{
   if(!v)return
   let loc=v.trim().split(/\s+/).map(Number)
   let k=['mount','river','lake','sea'][i]
   let titles=((customTitles[id]&&customTitles[id][i])||c[k]).split(', ')
   titles.forEach((n,j)=>{
    let lon=loc[j*2],lat=loc[j*2+1]
    let kind=i<3?k:/^(Golful|Laguna|[A-Za-z]+fjord)/i.test(n)?'gulf':/^(Str\.|Bosfor|Dardanele|Kattegat|Skagerrak|Øresund|Canalul)/.test(n)?'strait':'sea'
    let r={id,n,k:kind,lon,lat,p:project(lon,lat)}
    if(!Number.isFinite(r.p[0]))return
    c.pois.push(r)
    const key=kind+'|'+n
    if(!known.has(key)){names.push(r);known.add(key)}
   })
  })
 }
}
function makeFocus(c,d,zone){
 const [x0,y0,x1,y1]=c.b
 const [cx,cy]=lonlat((x0+x1)/2,(y0+y1)/2)
 let dx=unit*Math.cos(cy*D)
 const xy=(lon,lat)=>[(lon-cx)*dx,(cy-lat)*unit]
 const local=(x,y)=>xy(...lonlat(x,y))
 const {l,r,t,b,zones}=d,shape=new Path2D(d.shape)
 const waters=rows=>rows.map(([n,r,len,x,y,raw,b,inside])=>({n,r,len,p:[x,y],raw,b,inside}))
 const lines=waters(d.rivers),lakesHere=waters(d.lakes)
 const pin=(o,k)=>({id:o.id,n:o.n,pop:o.pop,seat:o.seat,k,p:local(o.x,o.y)})
 const admin=regions.filter(o=>o.id===c.id).map((o,i)=>Object.assign(pin(o,'region'),{raw:d.admin[i]}))
 let towns=cities.filter(o=>o.id===c.id).map(o=>pin(o,'city'))
 let places=c.pois.map(o=>Object.assign({},o,{p:xy(o.lon,o.lat)}))
 const anchors=[{k:'capital',n:c.cap,p:local(...c.point)},...places]
 const other=[...lakesHere,...lines]
 const pixels=[...xy(-28,72),118*dx,40*unit]
 return {c,zone,zones,other,dx,xy,local,shape,lines,lakesHere,admin,towns,places,anchors,l,r,t,b,pixels,mask:null}
}
function setCompass(x,y,width,height){
 let a=$('#edges')
 Object.assign(a.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'})
}
function arrange(){
 let m=focusMap
 const portrait=w<760&&w<=h+110||w<=480
 const side=portrait?0:w>1040?354:Math.min(300,w*.38)
 const left=w>1090&&!$('#legend').classList.contains('closed')?260:0
 const top=0,bottom=portrait?Math.min(144,Math.ceil(h*.235)):0
 document.body.classList.toggle('stack',portrait)
 document.body.style.setProperty('--dock',bottom+'px')
 document.body.style.setProperty('--side',side+'px')
 let W=w-side-left,H=h-bottom
 setCompass(left,top,W,H)
 m.box=[left,top,W,H];m.mx=left+W/2;m.my=top+H/2
 let gutter=portrait?25:38
 let s=Math.min((W-2*gutter)/(m.r-m.l),(H-2*gutter)/(m.b-m.t))
 m.min=s*.85;m.max=s*9
 m.fit={x:(m.l+m.r)/2+(w/2-m.mx)/s,y:(m.t+m.b)/2+(h/2-m.my)/s,s}
 return m.fit
}
function limitFocus(v){
 const m=focusMap
 v.s=clamp(v.s,m.min,m.max)
 let x=(w/2-m.mx)/v.s,y=(h/2-m.my)/v.s
 v.x=clamp(v.x,m.l+x,m.r+x);v.y=clamp(v.y,m.t+y,m.b+y)
 return v
}
const recent=new Map()
function cancelLoad(){
 if(!countryRequest)return
 if(countryRequest.controller)countryRequest.controller.abort()
 countryRequest=null;$('#loading').hidden=true
}
async function enterCountry(c){
 cancelLoad()
 clearTimeout(detailTimer)
 const req=countryRequest={controller:typeof AbortController==='function'?new AbortController():null}
 let next=recent.get(c.id)
 const message=setTimeout(()=>{
  if(countryRequest===req){$('#loading').textContent='Se încarcă '+c.n+'…';$('#loading').hidden=false}
 },160)
 try{
  if(!next){
   const file='geo-'+c.id
   const job=data(file,req.controller)
   const [geo,zone]=await Promise.all([job,job.then(d=>imageAsset(d.zoneURL))])
   if(req!==countryRequest)return false
   next=makeFocus(c,geo,zone)
  }
  recent.delete(c.id);recent.set(c.id,next)
  while(recent.size>(eco?1:3))recent.delete(recent.keys().next().value)
 }catch(err){
  if(req===countryRequest)toast('Nu s-a încărcat harta. Încearcă din nou.')
  return false
 }finally{
  clearTimeout(message)
  if(countryRequest===req){countryRequest=null;$('#loading').hidden=true}
 }
 $('#home').title='Recentrează țara';$('#home').setAttribute('aria-label','Recentrează țara')
 if(focusMap)focusMap.mask=null

 const old=selected, start=pt((c.b[0]+c.b[2])/2,(c.b[1]+c.b[3])/2)
 const prev=view.s
 interrupt()
 if(!old){returnMode=mode;if(mode!==2)beforeClimate=mode}
 selected=c;mode=2;hover=null;marked=null;highlight='';zoneId=0;focusCue=null
 for(let k of extraLayers)if(!touched.has(k))active[k]=true
 if(w<=1090)fold(true)
 document.body.classList.add('countryView')
 card.classList.remove('raised')
 focusMap=next
 sync();infoCard();$('#tip').hidden=true
 let dest=arrange(),m=focusMap
 let fromScale=old?dest.s*.66:clamp(prev,dest.s*.1,dest.s*.8)
 let startX=old?m.mx:clamp(start[0],0,w),startY=old?m.my:clamp(start[1],0,h)
 view=dest
 draw()
 const k=fromScale/dest.s
 animateScene('translate('+(startX-k*m.mx)+'px,'+(startY-k*m.my)+'px) scale('+k+')',440,.6)
 return true
}
function leaveCountry(){
 cancelLoad();focusMap.mask=null
 $('#home').title='Înapoi la Europa';$('#home').setAttribute('aria-label','Înapoi la Europa')
 interrupt()
 mode=returnMode
 for(let [k,n,color,on] of layers)if(!touched.has(k))active[k]=!!on
 document.body.classList.remove('countryView','stack')
 card.classList.remove('raised')
 selected=null;marked=null;highlight='';hover=null;focusMap=null;focusCue=null;zoneId=0
 sync();infoCard();$('#tip').hidden=true;setCompass(0,0,w,h)
 view=overview();draw()
 animateScene('translate('+(-w*.035)+'px,'+(-h*.035)+'px) scale(1.07)',250,.7)
}
function filterZone(i){
 if(mode!==2){mode=2;sync()}
 zoneId=i===zoneId?0:i
 let m=focusMap;m.mask=null
 if(zoneId){
  if(view.s>m.fit.s*1.1){focusCue=null;fly(m.fit,380)}
  const iw=m.zone.width,ih=m.zone.height
  const a=document.createElement('canvas');a.width=iw;a.height=ih
  const g=a.getContext('2d',{willReadFrequently:true});g.drawImage(m.zone,0,0)
  let pixels=g.getImageData(0,0,iw,ih),d=pixels.data,col=parseInt(colors[zoneId].slice(1),16)
  for(let j=0;j<d.length;j+=4){
   if((d[j]<<16|d[j+1]<<8|d[j+2])!==col){d[j]=226;d[j+1]=232;d[j+2]=239}
  }
  g.putImageData(pixels,0,0)
  m.mask=[a,...m.zones]
 }
 $$('[data-zone]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.zone===zoneId))
 focusCue=null;redraw()
}
function drawCountry(alpha=1){
 const s=view.s,m=focusMap
 ctx.setTransform(dpr,0,0,dpr,0,0)
 let wash=ctx.createLinearGradient(0,0,w,h);wash.addColorStop(0,'#e6f4fb');wash.addColorStop(1,'#c7e5f7')
 ctx.fillStyle=wash;ctx.fillRect(0,0,w,h)
 ctx.save()
 ctx.translate(w/2-view.x*s,h/2-view.y*s);ctx.scale(s,s)
 ctx.lineJoin=ctx.lineCap='round'
 const stroke=(p,c,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w/s;ctx.stroke(p)}
 const tint=(p,c)=>{ctx.fillStyle=c;ctx.fill(p,'evenodd')}
 const step=Math.pow(2,Math.round(Math.log2(68/(s*unit))))
 let grid=new Path2D(),[l,t]=world(0,0),[r,b]=world(w,h)
 for(let x=m.pixels[0]+Math.ceil((l-m.pixels[0])/(step*m.dx))*step*m.dx;x<r;x+=step*m.dx){grid.moveTo(x,t);grid.lineTo(x,b)}
 for(let y=m.pixels[1]+Math.ceil((t-m.pixels[1])/(step*unit))*step*unit;y<b;y+=step*unit){grid.moveTo(l,y);grid.lineTo(r,y)}
 stroke(grid,'#fff9',.85)
 if(!eco&&s<m.fit.s*2){
  ctx.save();ctx.shadowColor='#12456846';ctx.shadowBlur=10;ctx.shadowOffsetY=3;tint(m.shape,'white');ctx.restore()
 }
 stroke(m.shape,'#fff',5)
 ctx.save();ctx.clip(m.shape,'evenodd')
 tint(m.shape,selected.color)
 if(mode===2){
  if(m.mask)raster(...m.mask)
  else raster(m.zone,...m.zones)
 }else if(mode===0&&landImg)raster(landImg,...m.pixels)
 if(mode===1||active.region){
  m.admin.forEach((o,i)=>{
   if(mode===1)tint(vector(o),palette[i%palette.length])
   stroke(vector(o),'#374f72b0',.95)
  })
 }
 ctx.restore()
 for(let o of m.lines){
  if(s*o.len<10||!inView(o.b))continue
  let prominent=m.anchors.some(p=>p.k==='river'&&p.n===o.n)
  let thick=prominent?1.65:o.r<7?1.12:.7
  if(prominent)stroke(vector(o),'#f3fcffdd',thick+1)
  stroke(vector(o),highlight==='river'?'#004dd3':prominent?'#0071cd':'#177cc3ab',thick+(highlight==='river'?.6:0))
 }
 for(let o of m.lakesHere){
  if(!inView(o.b))continue
  tint(vector(o),'#0086dd');stroke(vector(o),'#dcfaff',.9)
 }
 stroke(m.shape,'#254568',1.45)
 ctx.restore()
 if(alpha>0){ctx.save();ctx.globalAlpha=alpha;countryLabels(m);ctx.restore()}
}
function countryLabels(m){
 const [x0,y0,W,H]=m.box,phone=W<560
 const z=view.s/m.fit.s,colors={mount:'#734019',lake:'#005891',river:'#005eab',sea:'#175d85',gulf:'#175d85',strait:'#175d85',capital:'#102745',city:'#22364e',region:'#593474'}
 let occupied=[],dots=[],printed=[],done=new Set(),prefix={lake:'L. ',mount:'',river:''}
 focusHits=[]
 function block(x,y,w,h){occupied.push([x,y,x+w,y+h])}
 function free(x,y,w,h){return !(x<x0+5||y<4||x+w>x0+W-5||y+h>H-3||occupied.some(([a,b,r,d])=>x<r&&x+w>a&&y<d&&y+h>b))}
 block(x0+W/2-18,0,36,29);block(x0+W/2-18,H-30,36,30)
 block(x0,H/2-17,30,34);block(x0+W-30,H/2-17,30,34)
 const box=canvas.parentElement.getBoundingClientRect()
 for(let el of [$('#legend'),$('.tools'),$('#europe'),$('#modes')]){
  let a=el.getBoundingClientRect(),b=box
  if(a.width&&a.height)block(a.left-b.left-3,a.top-b.top-3,a.width+6,a.height+6)
 }
 if(m.other&&(z>1.3||highlight==='river'||highlight==='lake')){
  const used=new Set(m.anchors.map(o=>o.n))
  for(let o of m.other){
   if(!o.n||used.has(o.n)||!o.inside)continue
   used.add(o.n)
   m.places.push({n:o.n,k:m.lakesHere.includes(o)?'lake':'river',p:o.p,extra:true,len:o.len})
  }
  m.other=null
 }
 let ordered=[...m.anchors,...m.towns,...m.places.filter(o=>o.extra&&(z>1.3||highlight===o.k)&&o.len*view.s>65)]

 function score(o){
  return o===focusCue?1000:o.k==='capital'?900:o.k===highlight?850:o.k==='region'?740:o.extra?10:o.k==='city'?30:o.k==='lake'?700:o.k==='mount'?660:o.k==='river'?630:620
 }
 if(focusCue)ordered.unshift(focusCue)
 ordered.sort((a,b)=>score(b)-score(a))
 let adim=zoneId&&z<1.6
 for(let o of ordered){
  if(done.has(o.k+o.n))continue
  let [x,y]=pt(...o.p),k=o.k
  if(x<x0-2||x>x0+W+2||y<-2||y>H+2)continue
  let major=m.anchors.includes(o)||o===focusCue, important=k==='capital'||o===focusCue
  if(!major&&k==='city'&&!o.seat&&o.pop<80000&&z<1.4)continue
  if(!major&&k!=='region'&&dots.some(d=>Math.hypot(d.x-x,d.y-y)<(phone?17:19)))continue
  done.add(k+o.n)
  let dot={x,y,k,o,major,important}
  if(k!=='region'&&(major||k==='city'||active[k]))dots.push(dot)
 }
 for(let d of dots)if(d.major)block(d.x-3,d.y-3,6,6)
 const admins=active.region?m.admin.map(o=>{let [x,y]=pt(...o.p);return {x,y,k:'region',o}}).filter(d=>d.x>=x0&&d.x<=x0+W&&d.y>0&&d.y<H):[]
 let labels=active.region?[...dots,...admins]:dots
 labels.sort((a,b)=>score(b.o)-score(a.o))
 const lo=pt(m.l,0)[0],hi=pt(m.r,0)[0]
 let cityCount=0
 for(let d of labels){
  let {x,y,k,o,major,important}=d
  if(!active[k]&&o!==focusCue||adim&&!important)continue
  if(!major&&k==='city'&&highlight!=='city'&&cityCount>=(phone?4:9)*z*z)continue
  let sea=['gulf','sea','strait'].includes(k)
  let font=important?(phone?14:16):major?(phone?12:14):phone?11.5:12.5
  let name=(k==='lake'&&!/^(Lacul|Lacurile|Loch |Lough |L\.)/.test(o.n)?prefix.lake:'')+o.n
  if(k==='region')name=name.toLocaleUpperCase('ro')
  let style=(sea||k==='river'?'italic ':'')+(important?'780 ':major?'665 ':'560 ')+font+'px Inter, Arial'
  ctx.font=style;ctx.letterSpacing='0px'
  let ww=ctx.measureText(name).width+8,hh=font+6
  let near,rank=Infinity,dir=x<m.mx?-1:1
  let trial=(cx,cy,cost)=>{
   let a=cx-ww/2,b=cy-hh/2
   if(cost>=rank||!free(a,b,ww,hh))return
   let penalty=(cx>lo&&cx<hi&&major&&!sea)?17:0
   if(cost+penalty>=rank)return
   near=[a,b,cx,cy];rank=cost+penalty
  }
  if(k==='region')trial(x,y,0)
  for(let dist of (major?[8,20,36,54,78,100]:[7])){
   if(dist>=rank)break
   for(let sign of [dir,-dir]){
    let cx=x+sign*(dist+ww/2)
    for(let offset of (major?[0,-13,13,-24,24,-39,39,-56,56,-78,78]:[0,-12,12]))
     trial(cx,y+offset,dist+Math.abs(offset)*1.25+(sign===dir?0:3))
   }
   for(let sign of [-1,1])trial(x,y+sign*(hh/2+dist),dist+6)
  }
  if(!near)continue
  let [a,b,cx,cy]=near
  block(a,b,ww,hh);if(k==='city')cityCount++
  let tx=clamp(x,a+1,a+ww-1),ty=clamp(y,b+2,b+hh-2)
  if(major&&Math.hypot(tx-x,ty-y)>10){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty)
   ctx.strokeStyle='#ffffffed';ctx.lineWidth=2.7;ctx.stroke()
   ctx.strokeStyle=colors[k];ctx.lineWidth=1;ctx.stroke()
  }
  printed.push({a,b,cx,cy,ww,hh,style,name,k,o,important,major})
  if(major)focusHits.push([a,b,a+ww,b+hh,o])
 }
 for(let {x,y,k,important,o,major} of dots){
  if(!major&&printed.some(d=>x>d.a&&x<d.a+d.ww&&y>d.b&&y<d.b+d.hh))continue
  if(important){ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fillStyle='#fff9';ctx.fill()}
  ctx.beginPath()
  if(k==='mount'){ctx.moveTo(x,y-5);ctx.lineTo(x+5,y+4);ctx.lineTo(x-5,y+4);ctx.closePath()}
  else ctx.arc(x,y,important?5:major?3.5:2.45,0,Math.PI*2)
  ctx.fillStyle=k==='lake'?'#0084d7':colors[k];ctx.fill()
  ctx.strokeStyle='#fff';ctx.lineWidth=1.4;ctx.stroke()
  if(k==='capital'){ctx.beginPath();ctx.arc(x,y,1.8,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill()}
  if(major)focusHits.push([x-6,y-6,x+6,y+6,o])
 }
 for(let {a,b,cx,cy,ww,hh,style,name,k,o,important,major} of printed){
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=style
  if(important||k===highlight||o===focusCue){
   ctx.fillStyle=o===focusCue||k===highlight?'#fff5b9':'#fff'
   ctx.beginPath()
   if(ctx.roundRect)ctx.roundRect(a,b,ww,hh,5);else ctx.rect(a,b,ww,hh)
   ctx.fill()
  }
  ctx.fillStyle=colors[k];ctx.strokeStyle='#ffffffed';ctx.lineWidth=3.25;ctx.lineJoin='round'
  ctx.strokeText(name,cx,cy+.6);ctx.fillText(name,cx,cy+.6)
 }
}
function showPlace(o){
 let m=focusMap
 if(!m||!o)return
 if(zoneId)filterZone(zoneId)
 if(o===focusCue){focusCue=null;fly(m.fit,380);return}
 focusCue=o;active[o.k]=true;sync()
 let s=m.fit.s*2.15,[x,y]=o.p
 card.classList.remove('raised')
 fly(limitFocus({x:x+(w/2-m.mx)/s,y:y+(h/2-m.my)/s,s}),450)
}
function countryCard(){
 let c=selected,m=focusMap
 let headings={mount:'Relief',river:'Râuri și fluvii',lake:'Lacuri',sea:'Mări, golfuri și strâmtori'}
 let places=Object.keys(headings).map(k=>{
  let tags=m.anchors.map((o,i)=>o.k===k||k==='sea'&&['gulf','strait'].includes(o.k)?'<button data-spot="'+i+'">'+o.n+'</button>':'').join('')
  return tags?'<section><h3>'+icon(k)+headings[k]+'</h3><div class="pills">'+tags+'</div></section>':''
 }).join('')
 let adjacent=c.nb.map(id=>countries[id]?'<button data-id="'+id+'">'+countries[id].n+'</button>':'<span>'+extras[id]+'</span>').join('')
 const zoneButtons=c.z.map(i=>'<button data-zone="'+i+'" aria-pressed="false"><i style="background:'+colors[i]+'"></i>'+types[i]+'</button>').join('')
 const controls=['Fizică','Politică','Climatică'].map((n,i)=>'<button data-local="'+i+'" aria-pressed="'+(mode===i)+'">'+n+'</button>').join('')
 card.innerHTML='<div class="handle"><button id="sizer" aria-expanded="false">'+flag(c.id)+'<strong>'+c.n+'</strong><span>'+c.cap+'</span>'+icon('chev')+'</button></div><div class="scrollInfo"><div id="zones">'+zoneButtons+'</div><p>'+c.why+'</p><div id="localModes">'+controls+'</div>'+places+'<section><h3>'+icon('country')+'Vecini tereștri</h3><div class="pills">'+(adjacent||'Fără vecini tereștri')+'</div></section><button id="more" class="primary">'+icon('book')+'Fișa completă</button></div>'
 $('#more').onclick=()=>details(c)
 $('#sizer').onclick=()=>{if(slid){slid=false;return}$('#sizer').setAttribute('aria-expanded',card.classList.toggle('raised'))}
 let startY,slid=false
 $('#sizer').onpointerdown=e=>{slid=false;startY=e.clientY}
 $('#sizer').onpointermove=e=>{if(e.buttons&&Math.abs(startY-e.clientY)>16){card.classList.toggle('raised',e.clientY<startY);$('#sizer').setAttribute('aria-expanded',card.classList.contains('raised'));slid=true;startY=NaN}}
 $$('#card [data-id]').forEach(b=>b.onclick=()=>choose(countries[b.dataset.id]))
 $$('[data-spot]').forEach(b=>b.onclick=()=>showPlace(m.anchors[+b.dataset.spot]))
 $$('[data-local]').forEach(b=>b.onclick=()=>changeMode(+b.dataset.local))
 $$('[data-zone]').forEach(b=>b.onclick=()=>{filterZone(+b.dataset.zone);card.classList.remove('raised');$('.scrollInfo').scrollTop=0;$$('[data-local]').forEach(v=>v.setAttribute('aria-pressed',mode===+v.dataset.local))})
}
