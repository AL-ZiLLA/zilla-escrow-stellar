// From web/, run node scripts/render-vault.mjs and visit the printed local page.
// The asset authoring page uses the exact same meshes and shaders as production.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { writeFileSync } from "node:fs";
const bundle = execFileSync(
  "node_modules/.bin/esbuild",
  ["components/vault/scene.ts", "--bundle", "--global-name=Vault", "--minify"],
  { maxBuffer: 4e6 },
);
const origin = "http://127.0.0.1:4317";
const html = `<style>body{background:#050507;color:white;font:18px system-ui}canvas{width:100%;height:auto;max-width:930px;display:block}button{padding:12px}</style>
<button disabled>Save three WebP renders</button><output></output>
<script src="/scene.js"></script><script>
const images={};
const button=document.querySelector('button'), statusText=document.querySelector('output');
for (const [key,width,height,pose] of [['open',930,700,'exploded'],['running',310,172,'running'],['closed',310,172,'settled']]) {
 const el=document.createElement('canvas');
 el.style.cssText='width:'+width+'px;height:'+height+'px';
 document.body.append(el);
 const model=Vault.buildVault(el,key==='open',2);
 model.draw(pose,'idle',0);
 images[key]=el.toDataURL('image/webp',.96);
 const image=new Image();
 image.src=images[key];image.width=width;image.alt=key;image.style.display='block';
 model.dispose();
 el.replaceWith(image);
}
button.disabled=false;
button.onclick=async()=>{
 for(const [key,data] of Object.entries(images)){
  const response=await fetch('/'+key,{method:'POST',body:await (await fetch(data)).blob()});
  if(!response.ok) throw new Error('Export failed for '+key);
 }
 statusText.textContent='Saved open, running and closed';
}
</script>`;
createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/scene.js") {
    res.setHeader("Content-Type", "text/javascript");
    res.end(bundle);
    return;
  }
  if (req.method === "GET" && req.url === "/") {
    res.setHeader("Content-Type", "text/html");
    res.end(html);
    return;
  }
  if (
    req.method === "POST" &&
    req.headers.origin === origin &&
    ["/open", "/closed", "/running"].includes(req.url) &&
    req.headers["content-type"] === "image/webp"
  ) {
    const chunks = [];
    for await (const data of req) chunks.push(data);
    const bytes = Buffer.concat(chunks);
    if (bytes.toString("ascii", 8, 12) === "WEBP" && bytes.length > 2500) {
      writeFileSync("public/vault" + req.url + ".webp", bytes);
      res.end("ok");
      return;
    }
  }
  res.writeHead(404);
  res.end();
}).listen(4317, "127.0.0.1", () => console.log(origin));
