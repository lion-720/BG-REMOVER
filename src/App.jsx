import React,{useRef,useState,useEffect} from 'react'
import {removeBackground} from '@imgly/background-removal'
import {Upload,Download,WandSparkles,ShieldCheck,Check,LoaderCircle,RotateCcw,Crop,Move} from 'lucide-react'
import './style.css'
const presets=[['PAN Photo',213,213],['NSDL Photo',197,200],['Passport',413,531],['Square',600,600],['Custom',213,213]]
const colors=[['White','#ffffff'],['Sky Blue','#87ceeb'],['Light Blue','#add8e6'],['Blue','#4c8fdc'],['Navy','#173f70'],['Red','#d94747'],['Grey','#e8e9eb'],['Transparent','transparent']]
const ratios=[['Free',0],['Original',-1],['PAN Photo 1:1',1],['NSDL Photo 197:200',197/200],['Passport 413:531',413/531],['Square 1:1',1]]
const full={x:0,y:0,w:1,h:1}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export default function App(){
 const input=useRef(null),canvas=useRef(null),editCanvas=useRef(null),restoreCanvas=useRef(null),stage=useRef(null),drag=useRef(null),eraseDrawing=useRef(false),srcRef=useRef('')
 const [file,setFile]=useState(null),[src,setSrc]=useState(''),[cut,setCut]=useState(''),[cutOriginal,setCutOriginal]=useState(''),[restoreSource,setRestoreSource]=useState(''),[result,setResult]=useState('')
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[imageRatio,setImageRatio]=useState(3/4),[cutRatio,setCutRatio]=useState(null),[dimensions,setDimensions]=useState({w:1000,h:1000})
 const [preset,setPreset]=useState('PAN Photo'),[w,setW]=useState(213),[h,setH]=useState(213),[bg,setBg]=useState('#ffffff'),[format,setFormat]=useState('image/jpeg'),[quality,setQuality]=useState(95),[limit,setLimit]=useState('')
 const [crop,setCrop]=useState(full),[drawing,setDrawing]=useState(false),[ratio,setRatio]=useState(1),[brightness,setBrightness]=useState(100),[contrast,setContrast]=useState(100),[mode,setMode]=useState('both'),[eraserActive,setEraserActive]=useState(false),[restoreActive,setRestoreActive]=useState(false),[brushSize,setBrushSize]=useState(36)
 const [cloudConfigured,setCloudConfigured]=useState(false),[step,setStep]=useState(1),[portal,setPortal]=useState('UTI'),[documentType,setDocumentType]=useState('Photograph'),[resizeMode,setResizeMode]=useState('selected'),[editorTab,setEditorTab]=useState('pan')
 useEffect(()=>{fetch('/api/status').then(r=>r.ok?r.json():null).then(d=>setCloudConfigured(!!d?.cloudConfigured)).catch(()=>{})},[])
 function initialCrop(r,iw=dimensions.w,ih=dimensions.h){
  if(!r||r===-1)return full
  let cw=1,ch=1
  if(iw/ih>r)cw=ih*r/iw;else ch=iw/(ih*r)
  return{x:(1-cw)/2,y:(1-ch)/2,w:cw,h:ch}
 }
 function load(f){
  if(!f||!f.type.startsWith('image/'))return
  if(srcRef.current)URL.revokeObjectURL(srcRef.current)
  const url=URL.createObjectURL(f),im=new Image()
  im.onload=()=>{const iw=im.naturalWidth,ih=im.naturalHeight;setDimensions({w:iw,h:ih});setImageRatio(iw/ih);setCrop(initialCrop(ratio,iw,ih))}
  im.src=url;srcRef.current=url;setFile(f);setSrc(url);setCut('');setCutRatio(null);setResult('');setStep(2);setStatus('Photo uploaded. Choose the application requirements.')
 }
 useEffect(()=>{if(!cut||!editCanvas.current)return;const im=new Image();im.onload=()=>{const c=editCanvas.current,ctx=c.getContext('2d');c.width=im.naturalWidth;c.height=im.naturalHeight;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(im,0,0)};im.src=cut},[cut])
 useEffect(()=>{if(!cutOriginal||!restoreCanvas.current)return;const im=new Image();im.onload=()=>{const c=restoreCanvas.current,ctx=c.getContext('2d');c.width=im.naturalWidth;c.height=im.naturalHeight;ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(im,0,0)};im.src=cutOriginal},[cutOriginal])
 function eraseStart(e){if((!eraserActive&&!restoreActive)||!cut||!editCanvas.current)return;e.preventDefault();eraseDrawing.current=true;e.currentTarget.setPointerCapture(e.pointerId);eraseAt(e)}
 function eraseMove(e){if(!eraseDrawing.current)return;e.preventDefault();eraseAt(e)}
 function eraseAt(e){const c=editCanvas.current,r=c.getBoundingClientRect(),ctx=c.getContext('2d');if(!r.width||!r.height)return;const sx=c.width/r.width,sy=c.height/r.height,x=(e.clientX-r.left)*sx,y=(e.clientY-r.top)*sy,rx=brushSize*sx/2,ry=brushSize*sy/2;ctx.save();ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.clip();if(restoreActive&&restoreCanvas.current&&restoreCanvas.current.width){ctx.globalCompositeOperation='source-over';ctx.drawImage(restoreCanvas.current,0,0,c.width,c.height)}else if(eraserActive){ctx.globalCompositeOperation='destination-out';ctx.fillRect(0,0,c.width,c.height)}ctx.restore()}
 function eraseEnd(){if(!eraseDrawing.current)return;eraseDrawing.current=false;setCut(editCanvas.current.toDataURL('image/png'));setResult('');setStatus(restoreActive?'Original AI cutout pixels restored.':'Selected pixels erased.')}
 function resetEraser(){if(cutOriginal){setCut(cutOriginal);setStatus('Manual edits reset to the AI-removed image.')}setEraserActive(false)}
 function point(e){const r=stage.current.getBoundingClientRect();return{x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)}}
 function startCrop(e){
  if(busy||cut)return
  const handle=e.target.closest('[data-handle]')?.dataset.handle,inside=e.target.closest('.crop-selection')
  e.preventDefault();stage.current.setPointerCapture(e.pointerId);const p=point(e)
  drag.current={start:p,initial:{...crop},mode:handle?'resize':inside?'move':'draw',handle}
  if(!inside&&!handle)setCrop({x:p.x,y:p.y,w:0,h:0})
  setDrawing(true);setResult('')
 }
 function moveCrop(e){
  if(!drawing||!drag.current)return
  const p=point(e),d=drag.current,c=d.initial,dx=p.x-d.start.x,dy=p.y-d.start.y
  if(d.mode==='draw'){
   let x=Math.min(d.start.x,p.x),y=Math.min(d.start.y,p.y),cw=Math.abs(dx),ch=Math.abs(dy)
   if(ratio>0){const targetH=cw*dimensions.w/(ratio*dimensions.h);if(targetH>ch)cw=ch*ratio*dimensions.h/dimensions.w;else ch=targetH;if(p.x<d.start.x)x=d.start.x-cw;if(p.y<d.start.y)y=d.start.y-ch}
   setCrop({x:clamp(x,0,1),y:clamp(y,0,1),w:clamp(cw,0,1-x),h:clamp(ch,0,1-y)});return
  }
  if(d.mode==='move'){setCrop({...c,x:clamp(c.x+dx,0,1-c.w),y:clamp(c.y+dy,0,1-c.h)});return}
  let l=c.x,t=c.y,r=c.x+c.w,b=c.y+c.h
  if(d.handle.includes('w'))l=clamp(l+dx,0,r-.02)
  if(d.handle.includes('e'))r=clamp(r+dx,l+.02,1)
  if(d.handle.includes('n'))t=clamp(t+dy,0,b-.02)
  if(d.handle.includes('s'))b=clamp(b+dy,t+.02,1)
  if(ratio>0){const target=ratio*dimensions.h/dimensions.w,ww=r-l,hh=b-t;if(Math.abs(dx)>Math.abs(dy)){const nh=ww/target;if(d.handle.includes('n'))t=clamp(b-nh,0,b-.02);else b=clamp(t+nh,t+.02,1)}else{const nw=hh*target;if(d.handle.includes('w'))l=clamp(r-nw,0,r-.02);else r=clamp(l+nw,l+.02,1)}}
  setCrop({x:l,y:t,w:r-l,h:b-t})
 }
 function endCrop(){if(!drawing)return;setDrawing(false);drag.current=null;setCrop(c=>c.w<.015||c.h<.015?initialCrop(ratio):c)}
 function zoomCrop(e){
  if(busy||cut||!src)return;
  e.preventDefault();
  const factor=e.deltaY>0?0.90:1.10;
  setCrop(current=>{
   const cx=current.x+current.w/2,cy=current.y+current.h/2;
   const maxW=ratio>0?Math.min(1,dimensions.h*ratio/dimensions.w):1;
   const maxH=ratio>0?Math.min(1,dimensions.w/(dimensions.h*ratio)):1;
   const minW=Math.min(maxW,0.025),minH=Math.min(maxH,0.025);
   let nw=clamp(current.w*factor,minW,maxW),nh=ratio>0?nw*dimensions.w/(ratio*dimensions.h):clamp(current.h*factor,minH,maxH);
   if(nh>maxH){nh=maxH;nw=ratio>0?nh*ratio*dimensions.h/dimensions.w:nw}
   if(nw>maxW){nw=maxW;nh=ratio>0?nw*dimensions.w/(ratio*dimensions.h):nh}
   return{x:clamp(cx-nw/2,0,1-nw),y:clamp(cy-nh/2,0,1-nh),w:nw,h:nh};
  });
  setResult('');
 }
 function setCropRatio(v){const n=Number(v);setRatio(n);setCrop(initialCrop(n));setResult('')}
 function choosePreset(n,pw,ph){setPreset(n);setW(pw);setH(ph);const r=pw/ph;setRatio(r);setCrop(initialCrop(r));setResult('')}
 async function cropCanvas(maxSide=1800){
  const im=new Image();im.src=src;await new Promise((a,b)=>{im.onload=a;im.onerror=b})
  const activeCrop=resizeMode==='original'?full:crop;const x=Math.round(activeCrop.x*im.naturalWidth),y=Math.round(activeCrop.y*im.naturalHeight),cw=Math.max(1,Math.round(activeCrop.w*im.naturalWidth)),ch=Math.max(1,Math.round(activeCrop.h*im.naturalHeight))
  const scale=Math.min(1,maxSide/Math.max(cw,ch)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(cw*scale));c.height=Math.max(1,Math.round(ch*scale))
  const ctx=c.getContext('2d');ctx.filter=`brightness(${brightness}%) contrast(${contrast}%)`;ctx.drawImage(im,x,y,cw,ch,0,0,c.width,c.height)
  return new Promise(resolve=>c.toBlob(resolve,'image/png'))
 }
 async function localRemove(blob){
  const device=navigator.gpu?'gpu':'cpu'
  return await removeBackground(blob,{model:'isnet_quint8',device,progress:(key,current,total)=>setStatus(`Preparing browser AI: ${Math.round(current/Math.max(total,1)*100)}%`)})
 }
 async function cloudRemove(blob){
  const data=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result.split(',')[1]);fr.onerror=reject;fr.readAsDataURL(blob)})
  const res=await fetch('/api/remove-background',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:data,mimeType:'image/png'})})
  if(!res.ok){const err=await res.json().catch(()=>({error:'Cloud service failed'}));throw new Error(err.error||'Cloud service failed')}
  return await res.blob()
 }
 async function remove(){
  if(!file)return;setBusy(true);setStatus('Preparing your selected crop…')
  try{
   const blobIn=await cropCanvas(1800);let blob
   if(mode!=='local'&&cloudConfigured){
    try{setStatus('Removing background with cloud AI…');blob=await cloudRemove(blobIn);setStatus('Cloud background removal complete.')}
    catch(err){console.warn('Cloud removal failed; using browser AI',err);setStatus('Cloud unavailable. Switching to browser AI…');blob=await localRemove(blobIn)}
   }else{if(mode!=='local')setStatus('Cloud API key not configured. Using browser AI…');blob=await localRemove(blobIn)}
   if(cut)URL.revokeObjectURL(cut);if(restoreSource)URL.revokeObjectURL(restoreSource);setRestoreSource(URL.createObjectURL(blobIn));const cutUrl=URL.createObjectURL(blob),cutImage=new Image();cutImage.onload=()=>setCutRatio(cutImage.naturalWidth/cutImage.naturalHeight);cutImage.src=cutUrl;setCut(cutUrl);setCutOriginal(cutUrl);setEraserActive(false);setRestoreActive(false);setCrop(full);setStatus('Background removed. Choose a background and prepare your photo.')
  }catch(e){console.error(e);setStatus(`Background removal failed: ${e.message}`)}
  finally{setBusy(false)}
 }
 function crc32(bytes){let crc=-1;for(const byte of bytes){crc^=byte;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^-1)>>>0}
 async function add300DpiMetadata(blob,mime){
  const bytes=new Uint8Array(await blob.arrayBuffer());
  if(mime==='image/png'){
   let offset=8;const view=new DataView(bytes.buffer);
   while(offset+12<=bytes.length){const len=view.getUint32(offset);const type=String.fromCharCode(...bytes.subarray(offset+4,offset+8));
    if(type==='pHYs'){view.setUint32(offset+8,11811);view.setUint32(offset+12,11811);bytes[offset+16]=1;view.setUint32(offset+17,crc32(bytes.subarray(offset+4,offset+17)));return new Blob([bytes],{type:mime})}
    if(type==='IHDR'){const chunk=new Uint8Array(21),v=new DataView(chunk.buffer);v.setUint32(0,9);chunk.set([112,72,89,115],4);v.setUint32(8,11811);v.setUint32(12,11811);chunk[16]=1;v.setUint32(17,crc32(chunk.subarray(4,17)));const out=new Uint8Array(bytes.length+21);out.set(bytes.subarray(0,offset+len+12));out.set(chunk,offset+len+12);out.set(bytes.subarray(offset+len+12),offset+len+33);return new Blob([out],{type:mime})}
    offset+=len+12;
   }return blob;
  }
  if(mime==='image/jpeg'){
   if(bytes[2]===255&&bytes[3]===224&&bytes[6]===74&&bytes[7]===70&&bytes[8]===73&&bytes[9]===70){bytes[12]=1;bytes[13]=1;bytes[14]=44;bytes[15]=1;bytes[16]=44;return new Blob([bytes],{type:mime})}
   const app0=new Uint8Array([255,224,0,16,74,70,73,70,0,1,1,1,1,44,1,44,0,0]),out=new Uint8Array(bytes.length+app0.length);out.set(bytes.subarray(0,2));out.set(app0,2);out.set(bytes.subarray(2),20);return new Blob([out],{type:mime});
  }return blob;
 }
 async function exportPhoto(){
  if(!src)return;setBusy(true)
  try{
   const im=new Image();im.src=cut||await new Promise(async resolve=>{const b=await cropCanvas(6000);resolve(URL.createObjectURL(b))});await new Promise((a,b)=>{im.onload=a;im.onerror=b})
   const ow=Math.max(1,Math.round(Number(w))),oh=Math.max(1,Math.round(Number(h))),c=canvas.current;c.width=ow;c.height=oh
   const ctx=c.getContext('2d',{alpha:true});if(bg!=='transparent'){ctx.fillStyle=bg;ctx.fillRect(0,0,ow,oh)}else ctx.clearRect(0,0,ow,oh)
   const scale=Math.min(ow/im.naturalWidth,oh/im.naturalHeight),dw=im.naturalWidth*scale,dh=im.naturalHeight*scale
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,(ow-dw)/2,(oh-dh)/2,dw,dh)
   let q=quality/100,blob=await new Promise(r=>c.toBlob(r,format,q)),max=Number(limit)
   if(max>0&&format!=='image/png')while(blob&&blob.size>max*1024&&q>.25){q=Math.max(.25,q-.04);blob=await new Promise(r=>c.toBlob(r,format,q))}
   if(!blob)throw Error('Export failed');if(format!=='image/webp')blob=await add300DpiMetadata(blob,format)
   if(result)URL.revokeObjectURL(result);setResult(URL.createObjectURL(blob));setStatus(`Ready: ${ow} × ${oh}px · ${Math.round(blob.size/1024)} KB${max>0&&blob.size>max*1024?' · target size could not be reached':''}`)
  }catch(e){console.error(e);setStatus('Could not export this image.')}finally{setBusy(false)}
 }
 function download(){if(!result)return;const a=document.createElement('a');a.href=result;a.download=`righten-photo-${w}x${h}.${format==='image/png'?'png':format==='image/webp'?'webp':'jpg'}`;a.click()}
 function reset(){if(src)URL.revokeObjectURL(src);if(cut)URL.revokeObjectURL(cut);if(result)URL.revokeObjectURL(result);srcRef.current='';setFile(null);setSrc('');setCut('');setCutOriginal('');if(restoreSource)URL.revokeObjectURL(restoreSource);setRestoreSource('');setEraserActive(false);setRestoreActive(false);setCutRatio(null);setResult('');setStatus('');setCrop(full);setStep(1);if(input.current)input.current.value=''}
 const stageRatio=cut&&cutRatio?cutRatio:imageRatio
 return <main className="shell">
  <header><a className="brand" href="#"><b>R</b> RIGHTEN <span>STUDIO</span></a><small><ShieldCheck size={14}/> PHOTO EDITOR</small></header>
  <section className="hero"><label>PAN CARD PHOTO TOOL</label><h1>Perfect photo.<br/><em>Ready for PAN.</em></h1><p>Crop precisely, remove the background, adjust and resize your photo.</p></section>
  <section className="workspace"><div className="heading"><div><h2>Photo workspace</h2><p>Upload the original camera photo for the sharpest result.</p></div>{file&&<button className="link" onClick={reset}><RotateCcw size={14}/> Start over</button>}</div>
   {!file?<button className="drop" onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();load(e.dataTransfer.files[0])}}><i><Upload size={25}/></i><strong>Choose a photo to upload</strong><span>or drag and drop it here</span><small>JPG, PNG or WebP</small><b>Browse photo</b></button>:<>{step===1&&<div className="requirements"><div className="workflow-steps"><span className="active">1. Upload</span><span>2. Requirement</span><span>3. Editor</span></div><div className="uploaded-file"><img src={src} alt="Uploaded original"/><div><b>{file?.name}</b><small>{dimensions.w} × {dimensions.h}px</small><button className="secondary" onClick={()=>input.current?.click()}>Change photo</button></div></div><div className="workflow-actions"><span></span><button className="primary" onClick={()=>setStep(2)}>Next ›</button></div></div>}{step===2&&<div className="requirements"><nav className="workflow-tabs"><button className={editorTab==='pan'?'active':''} onClick={()=>setEditorTab('pan')}>PAN Card Editor</button><button className={editorTab==='custom'?'active':''} onClick={()=>setEditorTab('custom')}>Custom Editor</button></nav><div className="workflow-steps"><span className="done">1. Upload</span><span className="active">2. Requirement</span><span>3. Editor</span></div><div className="requirement-block"><label>Application Website</label><div className="choice-row">{['UTI','NSDL'].map(v=><button key={v} className={portal===v?'selected':''} onClick={()=>{setPortal(v);setDocumentType('Photograph');choosePreset(v==='UTI'?'PAN Photo':'NSDL Photo',v==='UTI'?213:197,v==='UTI'?213:200)}}>{v}</button>)}</div></div><div className="requirement-block"><label>Type</label><div className="choice-row type-row">{['Photograph','Signature','Document'].map(v=><button key={v} className={documentType===v?'selected':''} onClick={()=>{setDocumentType(v);if(v==='Photograph'){choosePreset(portal==='UTI'?'PAN Photo':'NSDL Photo',portal==='UTI'?213:197,portal==='UTI'?213:200)}else if(v==='Signature'){choosePreset('Custom',300,150)}else{choosePreset('Custom',600,800)}}}>{v}</button>)}</div></div><div className="requirement-block resize-choice"><label>Resize</label><label><input type="radio" checked={resizeMode==='original'} onChange={()=>setResizeMode('original')}/> Resize Original</label><label><input type="radio" checked={resizeMode==='selected'} onChange={()=>setResizeMode('selected')}/> Resize Selected Area</label></div><div className="workflow-actions"><button className="secondary" onClick={()=>setStep(1)}>‹ Previous</button><button className="primary" onClick={()=>setStep(3)}>Next ›</button></div></div>}{step===3&&<><div className="workflow-steps editor-progress"><button className="done" onClick={()=>setStep(2)}>2. Requirement</button><span className="active">3. Editor</span></div><div className="editor"><div><label className="section-label">01 / CROP & POSITION</label><div ref={stage} className={cut?'selection-stage locked':'selection-stage'} style={{background:cut?(bg==='transparent'?'transparent':bg):undefined,aspectRatio:stageRatio,width:`min(100%, ${560*stageRatio}px)`}} onPointerDown={startCrop} onPointerMove={moveCrop} onPointerUp={endCrop} onPointerCancel={endCrop} onWheel={zoomCrop} tabIndex={0}><img className="source-preview" src={src} style={{display:cut?"none":"block",filter:`brightness(${brightness}%) contrast(${contrast}%)`,transform:`translate(${(0.5-(crop.x+crop.w/2))*100}%, ${(0.5-(crop.y+crop.h/2))*100}%) scale(${Math.min(8,Math.max(1,initialCrop(ratio).w/Math.max(0.001,crop.w)))})`,transformOrigin:'center center'}}/>{!cut&&<div className="crop-selection" style={{left:`${initialCrop(ratio).x*100}%`,top:`${initialCrop(ratio).y*100}%`,width:`${initialCrop(ratio).w*100}%`,height:`${initialCrop(ratio).h*100}%`}}>{crop.w>.02&&<><span>Crop area</span>{['nw','n','ne','e','se','s','sw','w'].map(k=><i key={k} data-handle={k} className={`crop-handle ${k}`}/>)}</>}</div>}{cut&&<canvas ref={editCanvas} className={eraserActive||restoreActive?'cut-edit-canvas erasing':'cut-edit-canvas'} style={{pointerEvents:eraserActive||restoreActive?'auto':'none'}} onPointerDown={eraseStart} onPointerMove={eraseMove} onPointerUp={eraseEnd} onPointerCancel={eraseEnd}/>}</div><p className="zoom-hint">Scroll down to zoom in · Scroll up to zoom out · Drag the crop frame to reposition</p><div className="crop-toolbar"><label>Crop ratio<select value={ratio} onChange={e=>setCropRatio(e.target.value)}>{ratios.map(([name,val])=><option key={name} value={val}>{name}</option>)}</select></label><button className="link" onClick={()=>setCrop(initialCrop(ratio))}><RotateCcw size={13}/> Reset crop</button></div><div className="adjustments"><label>Brightness <b>{brightness}%</b><input type="range" min="50" max="150" value={brightness} onChange={e=>setBrightness(+e.target.value)}/></label><label>Contrast <b>{contrast}%</b><input type="range" min="50" max="150" value={contrast} onChange={e=>setContrast(+e.target.value)}/></label></div><div className="crop-actions"><button className="link" onClick={()=>{setCrop(full);setCut('');setCutRatio(null);setResult('')}}><RotateCcw size={13}/> Full photo</button></div><button className="primary" disabled={busy||!!cut} onClick={remove}>{busy?<LoaderCircle className="spin"/>:<WandSparkles size={17}/>} {cut?'Background removed':busy?'Processing…':'Remove background'}</button>{cut&&<><div className="manual-eraser"><div className="eraser-heading"><b>Manual background eraser</b><span>{eraserActive?'Erase mode':restoreActive?'Restore mode':'Clean or recover areas'}</span></div><div className="brush-tools"><button className={eraserActive?'selected':''} onClick={()=>{setEraserActive(v=>!v);setRestoreActive(false)}}>{eraserActive?'Finish erasing':'Erase background'}</button><button className={restoreActive?'selected restore-selected':''} onClick={()=>{setRestoreActive(v=>!v);setEraserActive(false)}}>{restoreActive?'Finish restoring':'Restore background'}</button></div><label>Brush size <b>{brushSize}px</b><input type="range" min="8" max="100" value={brushSize} onChange={e=>setBrushSize(+e.target.value)}/></label><button className="secondary" onClick={resetEraser}>Reset manual edits</button><small>Erase removes leftover areas; Restore paints back pixels from the original AI cutout. Both edits are included in your exported photo.</small></div><button className="link centered" onClick={()=>{setCut('');setCutOriginal('');if(restoreSource)URL.revokeObjectURL(restoreSource);setRestoreSource('');setEraserActive(false);setRestoreActive(false);setCutRatio(null);setCrop(initialCrop(ratio));setStatus('Adjust crop and try again.')}}>Crop again / use original</button></>}<div className="ai-mode"><label>Background removal mode</label><div><button className={mode==='both'?"selected":""} onClick={()=>setMode('both')}>Cloud + fallback</button><button className={mode==='local'?"selected":""} onClick={()=>setMode('local')}>Browser only</button></div><small>{mode==='local'?"Photos stay on this device.":cloudConfigured?"Cloud AI is configured. Browser AI is the fallback.":"Cloud API key not configured yet. Browser AI will be used."}</small></div></div>
    <div className="settings"><section><label className="section-label">02 / BACKGROUND</label><div className="swatches">{colors.map(([n,v])=><button key={n} title={n} className={bg===v?'swatch active':'swatch'} style={{background:v==='transparent'?'conic-gradient(#ddd 25%,#fff 0 50%,#ddd 0 75%,#fff 0) 0 0/10px 10px':v}} onClick={()=>setBg(v)}>{bg===v&&<Check size={13}/>}</button>)}</div><div className="names">{colors.map(([n])=><small key={n}>{n}</small>)}</div></section>
     <section><label className="section-label">03 / PHOTO SIZE</label><div className="presets">{presets.map(([n,pw,ph])=><button key={n} className={preset===n?'chosen':''} onClick={()=>choosePreset(n,pw,ph)}><b>{n}</b><small>{pw} × {ph}px</small></button>)}</div><div className="fields"><label>Width (px)<input type="number" min="1" value={w} onChange={e=>{setW(e.target.value);setPreset('Custom');setRatio(Number(e.target.value)/Math.max(1,Number(h)))}}/></label><label>Height (px)<input type="number" min="1" value={h} onChange={e=>{setH(e.target.value);setPreset('Custom');setRatio(Math.max(1,Number(w))/Math.max(1,Number(e.target.value)))}}/></label></div><p className="hint">Select the matching crop ratio above to frame the photo without cutting off the head.</p></section>
     <section><label className="section-label">04 / FILE SETTINGS</label><div className="dpi-setting"><b>Output resolution</b><strong>300 DPI</strong><small>Embedded in JPG and PNG exports. WebP does not carry this DPI metadata.</small></div><div className="fields"><label>Format<select value={format} onChange={e=>setFormat(e.target.value)}><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label><label>Quality<select value={quality} onChange={e=>setQuality(+e.target.value)}><option value="100">Maximum</option><option value="95">High</option><option value="85">Medium</option><option value="70">Small file</option></select></label></div><label className="target">Target file size (KB)<input type="number" min="1" placeholder="Optional, e.g. 50" value={limit} onChange={e=>setLimit(e.target.value)}/></label></section>
     <button className="primary" disabled={busy||!Number(w)||!Number(h)} onClick={exportPhoto}>Resize & prepare photo</button>{result&&<button className="download" onClick={download}><Download size={17}/> Download photo</button>}</div></div></>}</>}
   <canvas ref={canvas} hidden/><canvas ref={restoreCanvas} hidden/>{status&&<p className="status" role="status">{status}</p>}
  </section><section className="steps"><div><b>01</b><strong>Crop & position</strong><small>Choose the framing and ratio.</small></div><div><b>02</b><strong>Remove background</strong><small>Cloud AI or browser fallback.</small></div><div><b>03</b><strong>Resize & download</strong><small>Set pixels and file size.</small></div></section>
  <footer>© {new Date().getFullYear()} RIGHTEN STUDIO <span><ShieldCheck size={13}/> Browser AI keeps images on your device.</span></footer>
  <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>load(e.target.files[0])}/>
 </main>
}
