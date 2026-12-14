import { put, list, get } from "@vercel/blob";

const SLOTS = new Set(["background","hero","banner","landing"]);
const MAX = 10 * 1024 * 1024;

function json(data,status=200){
  return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
}
function mediaUrl(slot,version=""){
  return "/api/site-media?slot="+encodeURIComponent(slot)+(version?"&v="+encodeURIComponent(version):"");
}

export async function GET(request){
  try{
    const {searchParams}=new URL(request.url);
    const slot=searchParams.get("slot");

    if(slot){
      if(!SLOTS.has(slot)) return new Response("Not found",{status:404});
      const {blobs}=await list({prefix:"site-media/"+slot+"-",limit:1000});
      const blob=blobs.sort((a,b)=>new Date(b.uploadedAt||0)-new Date(a.uploadedAt||0))[0];
      if(!blob) return new Response("Not found",{status:404});
      const result=await get(blob.url,{access:"private"});
      if(!result) return new Response("Not found",{status:404});
      return new Response(result.stream,{headers:{
        "Content-Type":result.blob.contentType||"image/*",
        "Cache-Control":"public, max-age=300, s-maxage=300, stale-while-revalidate=86400",
        "ETag":result.blob.etag||""
      }});
    }

    const {blobs}=await list({prefix:"site-media/",limit:1000});
    const media={};
    for(const slotName of SLOTS){
      const candidates=blobs.filter(b=>b.pathname.startsWith("site-media/"+slotName+"-"));
      const blob=candidates.sort((a,b)=>new Date(b.uploadedAt||0)-new Date(a.uploadedAt||0))[0];
      if(blob) media[slotName]=mediaUrl(slotName,blob.etag||blob.pathname);
    }
    return json(media);
  }catch(error){
    return json({error:error?.message||"Falha ao carregar mídias."},500);
  }
}

export async function POST(request){
  try{
    const form=await request.formData();
    const slot=String(form.get("slot")||"");
    const file=form.get("file");
    if(!SLOTS.has(slot)) return json({error:"Espaço de mídia inválido."},400);
    if(!(file instanceof File)) return json({error:"Nenhuma imagem enviada."},400);
    if(!String(file.type||"").startsWith("image/")) return json({error:"Envie somente imagens."},400);
    if(file.size>MAX) return json({error:"A imagem deve ter no máximo 10 MB."},400);

    const safe=String(file.name||"imagem").replace(/[^a-zA-Z0-9._-]/g,"-").slice(-80);
    const blob=await put("site-media/"+slot+"-"+Date.now()+"-"+safe,file,{
      access:"private",addRandomSuffix:true,cacheControlMaxAge:300
    });

    const {blobs}=await list({prefix:"site-media/",limit:1000});
    const media={};
    for(const slotName of SLOTS){
      const candidates=blobs.filter(b=>b.pathname.startsWith("site-media/"+slotName+"-"));
      const newest=candidates.sort((a,b)=>new Date(b.uploadedAt||0)-new Date(a.uploadedAt||0))[0];
      if(newest) media[slotName]=mediaUrl(slotName,newest.etag||newest.pathname);
    }
    media[slot]=mediaUrl(slot,blob.etag||blob.pathname);
    return json({ok:true,url:media[slot],media});
  }catch(error){
    return json({error:error?.message||"Falha no upload."},500);
  }
}
