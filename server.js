import 'dotenv/config'
import express from 'express'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const app=express()
const port=Number(process.env.PORT||8787)
const __dirname=path.dirname(fileURLToPath(import.meta.url))
app.use(express.json({limit:'35mb'}))
app.get('/api/status',(req,res)=>res.json({cloudConfigured:Boolean(process.env.CLIPDROP_API_KEY)}))
app.post('/api/remove-background',async(req,res)=>{
 try{
  const key=process.env.CLIPDROP_API_KEY
  if(!key)return res.status(503).json({error:'Cloud API is not configured. Add CLIPDROP_API_KEY to your server .env file.'})
  const {image,mimeType='image/png'}=req.body||{}
  if(!image)return res.status(400).json({error:'No image was received.'})
  const bytes=Buffer.from(image,'base64')
  if(bytes.length>30*1024*1024)return res.status(413).json({error:'Selected image exceeds the 30 MB cloud API limit.'})
  const form=new FormData()
  form.append('image_file',new Blob([bytes],{type:mimeType}),'righten-input.png')
  const response=await fetch('https://clipdrop-api.co/remove-background/v1',{method:'POST',headers:{'x-api-key':key},body:form})
  if(!response.ok){const detail=await response.text();return res.status(response.status).json({error:'Clipdrop API error ('+response.status+'): '+detail.slice(0,400)})}
  res.set('Content-Type',response.headers.get('content-type')||'image/png')
  res.send(Buffer.from(await response.arrayBuffer()))
 }catch(error){console.error(error);res.status(500).json({error:'Cloud background removal failed. Check server logs.'})}
})
if(process.env.NODE_ENV==='production'){
 app.use(express.static(path.join(__dirname,'dist')))
 app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'dist','index.html')))
}
app.listen(port,()=>console.log('RIGHTEN API server listening on http://localhost:'+port))
