import React, { useRef, useState } from 'react'
import { removeBackground } from '@imgly/background-removal'
import { Upload, Download, WandSparkles, ShieldCheck, Check, LoaderCircle, RotateCcw } from 'lucide-react'

const presets=[['PAN Photo',413,295],['Passport',413,531],['Square',600,600],['Custom',413,295]]
const colors=[['White','#ffffff'],['Blue','#4c8fdc'],['Red','#d94747'],['Grey','#e8e9eb'],['Transparent','transparent']]

export default function App(){
 const input=useRef(null),canvas=useRef(null)
 const [file,setFile]=useState(null),[src,setSrc]=useState(''),[cut,setCut]=useState(''),[result,setResult]=useState('')
 const [busy,setBusy]=useState(false),[status,setStatus]=useState('')
 const [preset,setPreset]=useState('PAN Photo'),[w,setW]=useState(413),[h,setH]=useState(295)
 const [bg,setBg]=useState('#ffffff'),[format,setFormat]=useState('image/jpeg'),[quality,setQuality]=useState(100),[limit,setLimit]=useState('')
 const [fit,setFit]=useState('cover'),[zoom,setZoom]=useState(100),[posX,setPosX]=useState(50),[posY,setPosY]=useState(50)
 const activeImage=cut||src

 function load(f){
  if(!f||!f.type.startsWith('image/'))return
  setFile(f);setSrc(URL.createObjectURL(f));setCut('');setResult('')
  setZoom(100);setPosX(50);setPosY(50);setStatus('Photo loaded.')
 }
 async function remove(){
  if(!file)return
  setBusy(true);setStatus('Removing background… first use may download AI model.')
  try{const blob=await removeBackground(file);setCut(URL.createObjectURL(blob));setStatus('Background removed.')}
  catch(e){console.error(e);setStatus('Background removal failed. Check internet and try again.')}
  finally{setBusy(false)}
 }
 async function exportPhoto(){
  if(!activeImage)return
  setBusy(true)
  try{
   const im=new Image();im.src=activeImage
   await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=reject})
   const outW=Math.max(1,Math.round(Number(w))),outH=Math.max(1,Math.round(Number(h)))
   const c=canvas.current;c.width=outW;c.height=outH
   const ctx=c.getContext('2d',{alpha:true})
   if(bg!=='transparent'){ctx.fillStyle=bg;ctx.fillRect(0,0,outW,outH)}else ctx.clearRect(0,0,outW,outH)
   const base=fit==='cover'?Math.max(outW/im.width,outH/im.height):Math.min(outW/im.width,outH/im.height)
   const scale=base*(zoom/100),drawW=im.width*scale,drawH=im.height*scale
   const dx=(outW-drawW)*(posX/100),dy=(outH-drawH)*(posY/100)
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
   ctx.drawImage(im,dx,dy,drawW,drawH)
   let q=quality/100
   let blob=await new Promise(resolve=>c.toBlob(resolve,format,q))
   const max=Number(limit)
   if(max>0&&format!=='image/png'){
    while(blob&&blob.size>max*1024&&q>0.35){q=Math.max(0.35,q-0.05);blob=await new Promise(resolve=>c.toBlob(resolve,format,q))}
   }
   if(!blob)throw Error('Export failed')
   setResult(URL.createObjectURL(blob))
   setStatus(`Ready: ${outW} × ${outH}px · ${Math.round(blob.size/1024)} KB${max>0&&blob.size>max*1024?' · target size not reached':''}`)
  }catch(e){console.error(e);setStatus('Could not export this image.')}
  finally{setBusy(false)}
 }
 function download(){
  if(!result)return
  const a=document.createElement('a');a.href=result
  a.download=`righten-photo-${w}x${h}.${format==='image/png'?'png':format==='image/webp'?'webp':'jpg'}`;a.click()
 }
 function reset(){
  setFile(null);setSrc('');setCut('');setResult('');setStatus('')
  setZoom(100);setPosX(50);setPosY(50);if(input.current)input.current.value=''
 }
 const previewStyle={aspectRatio:`${Math.max(1,Number(w)||413)} / ${Math.max(1,Number(h)||295)}`,background:bg==='transparent'?'conic-gradient(#eee 25%,#fff 0 50%,#eee 0 75%,#fff 0) 0 0/18px 18px':bg}
 const imageStyle={objectFit:fit,objectPosition:`${posX}% ${posY}%`,transform:`scale(${zoom/100})`}

 return <main className="shell">
  <header><a className="brand" href="#"><b>R</b> RIGHTEN <span>STUDIO</span></a><small><ShieldCheck size={14}/> PRIVATE · BROWSER-BASED</small></header>
  <section className="hero"><label>PAN CARD PHOTO TOOL</label><h1>Perfect photo.<br/><em>Ready for PAN.</em></h1><p>Remove the background, crop precisely, resize your photo and download it in the required dimensions — all in your browser.</p></section>
  <section className="workspace">
   <div className="heading"><div><h2>Photo workspace</h2><p>Upload the original camera photo for the sharpest result.</p></div>{file&&<button className="link" onClick={reset}><RotateCcw size={14}/> Start over</button>}</div>
   {!file?<button className="drop" onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();load(e.dataTransfer.files[0])}}><i><Upload size={25}/></i><strong>Choose a photo to upload</strong><span>or drag and drop it here</span><small>JPG, PNG or WebP</small><b>Browse photo</b></button>:
   <div className="editor">
    <div><label className="section-label">LIVE CROP PREVIEW</label><div className="preview crop-preview" style={previewStyle}><img src={activeImage} style={imageStyle}/></div><p className="caption">{cut?<><Check size={14}/> Background removed</>:'Original photo'} · {w} × {h}px</p><button className="primary" disabled={busy||!!cut} onClick={remove}>{busy?<LoaderCircle className="spin"/>:<WandSparkles size={17}/>} {cut?'Background removed':busy?'Processing…':'Remove background with AI'}</button>{cut&&<button className="link centered" onClick={()=>setCut('')}>Use original photo</button>}
     <p className="hint">Use the crop controls to frame the face and shoulders. The preview matches the downloaded image.</p>
    </div>
    <div className="settings">
     <section><label className="section-label">01 / BACKGROUND</label><div className="swatches">{colors.map(([n,v])=><button key={n} title={n} className={bg===v?'swatch active':'swatch'} style={{background:v==='transparent'?'conic-gradient(#ddd 25%,#fff 0 50%,#ddd 0 75%,#fff 0) 0 0/10px 10px':v}} onClick={()=>setBg(v)}>{bg===v&&<Check size={13}/>}</button>)}</div><div className="names">{colors.map(([n])=><small key={n}>{n}</small>)}</div></section>
     <section><label className="section-label">02 / PHOTO SIZE</label><div className="presets">{presets.map(([n,pw,ph])=><button key={n} className={preset===n?'chosen':''} onClick={()=>{setPreset(n);if(n!=='Custom'){setW(pw);setH(ph)}}}><b>{n}</b><small>{pw} × {ph}px</small></button>)}</div><div className="fields"><label>Width (px)<input type="number" min="1" value={w} onChange={e=>{setW(e.target.value);setPreset('Custom')}}/></label><label>Height (px)<input type="number" min="1" value={h} onChange={e=>{setH(e.target.value);setPreset('Custom')}}/></label></div></section>
     <section><label className="section-label">03 / CROP & POSITION</label><div className="fields"><label>Crop mode<select value={fit} onChange={e=>setFit(e.target.value)}><option value="cover">Fill frame (crop edges)</option><option value="contain">Fit full photo</option></select></label><label>Zoom <strong>{zoom}%</strong><input type="range" min="100" max="250" step="1" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label></div><div className="fields"><label>Horizontal position <strong>{posX}%</strong><input type="range" min="0" max="100" value={posX} onChange={e=>setPosX(Number(e.target.value))}/></label><label>Vertical position <strong>{posY}%</strong><input type="range" min="0" max="100" value={posY} onChange={e=>setPosY(Number(e.target.value))}/></label></div><button className="link reset-crop" onClick={()=>{setZoom(100);setPosX(50);setPosY(50)}}><RotateCcw size={13}/> Reset crop</button></section>
     <section><label className="section-label">04 / FILE SETTINGS</label><div className="fields"><label>Format<select value={format} onChange={e=>setFormat(e.target.value)}><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label><label>Quality<select value={quality} onChange={e=>setQuality(Number(e.target.value))}><option value="100">Maximum</option><option value="92">High</option><option value="80">Medium</option><option value="65">Small file</option></select></label></div><label className="target">Target file size (KB)<input type="number" min="1" placeholder="Optional, e.g. 50" value={limit} onChange={e=>setLimit(e.target.value)}/></label></section>
     <button className="primary" disabled={busy||!Number(w)||!Number(h)} onClick={exportPhoto}>Resize & prepare photo</button>{result&&<button className="download" onClick={download}><Download size={17}/> Download photo</button>}
    </div>
   </div>}
   <canvas ref={canvas} hidden/>{status&&<p className="status" role="status">{status}</p>}
  </section>
  <section className="steps"><div><b>01</b><strong>Upload</strong><small>Select your original photo.</small></div><div><b>02</b><strong>Remove background</strong><small>Choose a clean background.</small></div><div><b>03</b><strong>Crop, resize & download</strong><small>Frame the subject precisely.</small></div></section>
  <footer>© {new Date().getFullYear()} RIGHTEN STUDIO <span><ShieldCheck size={13}/> Photos are processed in your browser.</span></footer>
  <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>load(e.target.files[0])}/>
 </main>
}
