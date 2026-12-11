import React, { useRef, useState } from 'react'
import { removeBackground } from '@imgly/background-removal'
import { Upload, Download, WandSparkles, ShieldCheck, Check, LoaderCircle, RotateCcw, Crop } from 'lucide-react'
const presets=[['PAN Photo',413,295],['Passport',413,531],['Square',600,600],['Custom',413,295]]
const colors=[['White','#ffffff'],['Blue','#4c8fdc'],['Red','#d94747'],['Grey','#e8e9eb'],['Transparent','transparent']]
const fullCrop={x:0,y:0,w:1,h:1}
export default function App(){
 const input=useRef(null),canvas=useRef(null),stage=useRef(null),drag=useRef(null)
 const [file,setFile]=useState(null),[src,setSrc]=useState(''),[cut,setCut]=useState(''),[result,setResult]=useState('')
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[imageRatio,setImageRatio]=useState('3 / 4')
 const [preset,setPreset]=useState('PAN Photo'),[w,setW]=useState(413),[h,setH]=useState(295)
 const [bg,setBg]=useState('#ffffff'),[format,setFormat]=useState('image/jpeg'),[quality,setQuality]=useState(100),[limit,setLimit]=useState('')
 const [crop,setCrop]=useState(fullCrop),[drawing,setDrawing]=useState(false)
 function load(f){
  if(!f||!f.type.startsWith('image/'))return
  const url=URL.createObjectURL(f),im=new Image()
  im.onload=()=>setImageRatio(`${im.naturalWidth} / ${im.naturalHeight}`)
  im.src=url;setFile(f);setSrc(url);setCut('');setResult('');setCrop(fullCrop)
  setStatus('Drag on the photo to select the exact crop area.')
 }
 function imageBounds(){
  const r=stage.current.getBoundingClientRect(),im=stage.current.querySelector(':scope > img')
  const iw=im.naturalWidth,ih=im.naturalHeight,scale=Math.min(r.width/iw,r.height/ih),width=iw*scale,height=ih*scale
  return {left:(r.width-width)/2,top:(r.height-height)/2,width,height,stage:r}
 }
 function getSourceCrop(iw,ih){
  let x=Math.round(crop.x*iw),y=Math.round(crop.y*ih),cw=Math.max(1,Math.round(crop.w*iw)),ch=Math.max(1,Math.round(crop.h*ih))
  const target=Number(w)/Math.max(1,Number(h)),ratio=cw/ch
  if(ratio>target){const nw=Math.max(1,Math.round(ch*target));x+=Math.round((cw-nw)/2);cw=nw}
  else if(ratio<target){const nh=Math.max(1,Math.round(cw/target));y+=Math.round((ch-nh)/2);ch=nh}
  return {x,y,w:cw,h:ch}
 }
 function point(e){
  const b=imageBounds(),x=e.clientX-b.stage.left-b.left,y=e.clientY-b.stage.top-b.top
  return{x:Math.max(0,Math.min(1,x/b.width)),y:Math.max(0,Math.min(1,y/b.height))}
 }
 function startCrop(e){if(busy||cut)return;e.preventDefault();stage.current.setPointerCapture(e.pointerId);const p=point(e);drag.current=p;setCrop({x:p.x,y:p.y,w:0,h:0});setDrawing(true);setResult('')}
 function moveCrop(e){if(!drawing||!drag.current)return;const p=point(e),a=drag.current;setCrop({x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.abs(p.x-a.x),h:Math.abs(p.y-a.y)})}
 function endCrop(){if(!drawing)return;setDrawing(false);drag.current=null;setCrop(c=>c.w<.015||c.h<.015?fullCrop:c);setStatus('Crop selected. Drag again to change it.')}
 async function croppedBlob(){
  const im=new Image();im.src=src;await new Promise((a,b)=>{im.onload=a;im.onerror=b})
  const {x,y,w: cw,h: ch}=getSourceCrop(im.naturalWidth,im.naturalHeight)
  const c=document.createElement('canvas');c.width=cw;c.height=ch;c.getContext('2d').drawImage(im,x,y,cw,ch,0,0,cw,ch)
  setImageRatio(`${cw} / ${ch}`)
  return new Promise(resolve=>c.toBlob(resolve,'image/png'))
 }
 async function remove(){
  if(!file)return;setBusy(true);setStatus('Preparing your selected crop…')
  try{
   const blobIn=await croppedBlob()
   const device=typeof navigator!=='undefined'&&navigator.gpu?'gpu':'cpu'
   const blob=await removeBackground(blobIn,{model:'isnet_quint8',device,progress:(key,current,total)=>setStatus(`Downloading AI files: ${Math.round(current/Math.max(total,1)*100)}% · first run only`)})
   const url=URL.createObjectURL(blob);setCut(url);setCrop(fullCrop);setStatus('Background removed from selected crop.')
  }catch(e){console.error(e);setStatus('Background removal failed. Check internet and try again.')}
  finally{setBusy(false)}
 }
 async function exportPhoto(){
  if(!src)return;setBusy(true)
  try{
   const im=new Image();im.src=cut||src;await new Promise((a,b)=>{im.onload=a;im.onerror=b})
   const ow=Math.max(1,Math.round(Number(w))),oh=Math.max(1,Math.round(Number(h))),c=canvas.current;c.width=ow;c.height=oh
   const ctx=c.getContext('2d',{alpha:true});if(bg!=='transparent'){ctx.fillStyle=bg;ctx.fillRect(0,0,ow,oh)}else ctx.clearRect(0,0,ow,oh)
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';const source=cut?{x:0,y:0,w:im.naturalWidth,h:im.naturalHeight}:getSourceCrop(im.naturalWidth,im.naturalHeight);ctx.drawImage(im,source.x,source.y,source.w,source.h,0,0,ow,oh)
   let q=quality/100,blob=await new Promise(r=>c.toBlob(r,format,q));const max=Number(limit)
   if(max>0&&format!=='image/png')while(blob&&blob.size>max*1024&&q>.35){q=Math.max(.35,q-.05);blob=await new Promise(r=>c.toBlob(r,format,q))}
   if(!blob)throw Error('Export failed');setResult(URL.createObjectURL(blob));setStatus(`Ready: ${ow} × ${oh}px · ${Math.round(blob.size/1024)} KB${max>0&&blob.size>max*1024?' · target size not reached':''}`)
  }catch(e){console.error(e);setStatus('Could not export this image.')}finally{setBusy(false)}
 }
 function download(){if(!result)return;const a=document.createElement('a');a.href=result;a.download=`righten-photo-${w}x${h}.${format==='image/png'?'png':format==='image/webp'?'webp':'jpg'}`;a.click()}
 function reset(){setFile(null);setSrc('');setCut('');setResult('');setStatus('');setCrop(fullCrop);if(input.current)input.current.value=''}
 return <main className="shell">
  <header><a className="brand" href="#"><b>R</b> RIGHTEN <span>STUDIO</span></a><small><ShieldCheck size={14}/> PRIVATE · BROWSER-BASED</small></header>
  <section className="hero"><label>PAN CARD PHOTO TOOL</label><h1>Perfect photo.<br/><em>Ready for PAN.</em></h1><p>Manually select the exact crop, remove the background, resize and download — all in your browser.</p></section>
  <section className="workspace"><div className="heading"><div><h2>Photo workspace</h2><p>Upload the original camera photo for the sharpest result.</p></div>{file&&<button className="link" onClick={reset}><RotateCcw size={14}/> Start over</button>}</div>
   {!file?<button className="drop" onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();load(e.dataTransfer.files[0])}}><i><Upload size={25}/></i><strong>Choose a photo to upload</strong><span>or drag and drop it here</span><small>JPG, PNG or WebP</small><b>Browse photo</b></button>:
   <div className="editor"><div><label className="section-label">01 / MANUAL CROP</label><div ref={stage} className={cut?'selection-stage locked':'selection-stage'} style={{aspectRatio:imageRatio}} onPointerDown={startCrop} onPointerMove={moveCrop} onPointerUp={endCrop} onPointerCancel={endCrop}><img src={src}/>{!cut&&<div className="crop-selection" style={(()=>{const b=imageBounds();return {left:b.left+crop.x*b.width,top:b.top+crop.y*b.height,width:crop.w*b.width,height:crop.h*b.height}})()}>{crop.w>.02&&<span>Selected crop</span>}</div>}{cut&&<img className="cut-preview" src={cut}/>}</div><p className="caption"><Crop size={14}/> {cut?'Background removed from crop':drawing?'Selecting…':'Drag across the photo with mouse or finger to select your crop'}</p><div className="crop-actions"><button className="link" onClick={()=>{setCrop(fullCrop);setCut('');setResult('');setStatus('Full photo selected.')}}><RotateCcw size={13}/> Reset selection</button><button className="link" onClick={()=>{setCrop(fullCrop);setResult('')}}>Use full photo</button></div><button className="primary" disabled={busy||!!cut} onClick={remove}>{busy?<LoaderCircle className="spin"/>:<WandSparkles size={17}/>} {cut?'Background removed':busy?'Processing…':'Remove background (Fast AI)'}</button>{cut&&<button className="link centered" onClick={()=>{setCut('');setCrop(fullCrop);setStatus('Select a new crop area.')}}>Crop again / use original</button>}<p className="hint">Only the selected area is sent through the AI model. The lightweight model is about 40 MB and is cached after the first download.</p></div>
    <div className="settings"><section><label className="section-label">02 / BACKGROUND</label><div className="swatches">{colors.map(([n,v])=><button key={n} title={n} className={bg===v?'swatch active':'swatch'} style={{background:v==='transparent'?'conic-gradient(#ddd 25%,#fff 0 50%,#ddd 0 75%,#fff 0) 0 0/10px 10px':v}} onClick={()=>setBg(v)}>{bg===v&&<Check size={13}/>}</button>)}</div><div className="names">{colors.map(([n])=><small key={n}>{n}</small>)}</div></section>
     <section><label className="section-label">03 / PHOTO SIZE</label><div className="presets">{presets.map(([n,pw,ph])=><button key={n} className={preset===n?'chosen':''} onClick={()=>{setPreset(n);if(n!=='Custom'){setW(pw);setH(ph)}}}><b>{n}</b><small>{pw} × {ph}px</small></button>)}</div><div className="fields"><label>Width (px)<input type="number" min="1" value={w} onChange={e=>{setW(e.target.value);setPreset('Custom')}}/></label><label>Height (px)<input type="number" min="1" value={h} onChange={e=>{setH(e.target.value);setPreset('Custom')}}/></label></div></section>
     <section><label className="section-label">04 / FILE SETTINGS</label><div className="fields"><label>Format<select value={format} onChange={e=>setFormat(e.target.value)}><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label><label>Quality<select value={quality} onChange={e=>setQuality(Number(e.target.value))}><option value="100">Maximum</option><option value="92">High</option><option value="80">Medium</option><option value="65">Small file</option></select></label></div><label className="target">Target file size (KB)<input type="number" min="1" placeholder="Optional, e.g. 50" value={limit} onChange={e=>setLimit(e.target.value)}/></label></section>
     <button className="primary" disabled={busy||!Number(w)||!Number(h)} onClick={exportPhoto}>Resize & prepare photo</button>{result&&<button className="download" onClick={download}><Download size={17}/> Download photo</button>}</div></div>}
   <canvas ref={canvas} hidden/>{status&&<p className="status" role="status">{status}</p>}
  </section><section className="steps"><div><b>01</b><strong>Manual crop</strong><small>Select the exact area.</small></div><div><b>02</b><strong>Remove background</strong><small>Lightweight AI model.</small></div><div><b>03</b><strong>Resize & download</strong><small>Prepare your photo.</small></div></section>
  <footer>© {new Date().getFullYear()} RIGHTEN STUDIO <span><ShieldCheck size={13}/> Photos are processed in your browser.</span></footer>
  <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>load(e.target.files[0])}/>
 </main>
}
