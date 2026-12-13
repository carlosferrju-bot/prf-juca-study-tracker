import { put, list } from "@vercel/blob";

const SLOTS = new Set(["background","hero","banner"]);
const MAX = 10 * 1024 * 1024;

function json(data,status=200){
  return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
}

export async function GET(){
  try{
    const { blobs } = await list({ prefix:"site-media/", limit:1000 });
    const media={};
    for(const b of blobs){
      const m=b.pathname.match(/^site-media\/(background|hero|banner)-/);
      if(m) media[m[1]]=b.url;
    }
    return json(media);
  }catch(error){
    return json({error:error?.message||"Falha ao listar mídias."},500);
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
    const blob=await put("site-media/"+slot+"-"+Date.now()+"-"+safe,file,{access:"public",addRandomSuffix:true,cacheControlMaxAge:60});
    const { blobs }=await list({prefix:"site-media/",limit:1000});
    const media={};
    for(const b of blobs){
      const m=b.pathname.match(/^site-media\/(background|hero|banner)-/);
      if(m) media[m[1]]=b.url;
    }
    media[slot]=blob.url;
    return json({ok:true,url:blob.url,media});
  }catch(error){
    return json({error:error?.message||"Falha no upload."},500);
  }
}
