// Build the same self-contained frontend for Sites and the portable HTML edition.
import {readFile,writeFile,mkdir} from "node:fs/promises";
const dist = new URL("../",import.meta.url);
const read = name => readFile(new URL(name,dist),"utf8");
async function dataURL(name,mime) {
  return "data:"+mime+";base64,"+(await readFile(new URL("assets/"+name,dist))).toString("base64");
}
let html = await read("index.html");
let css = await read("app.css");
for (const [file,mime] of [["nunito.ttf","font/ttf"],...["woodland","sea","meadow","winter"].map(name=>[name+".webp","image/webp"])]) {
  css = css.replaceAll("assets/"+file,await dataURL(file,mime));
}
html = html.replace(/<link rel="stylesheet" href="app\.css(?:\?[^"]*)?">/,()=>"<style>"+css+"</style>");
const activitiesCss=await read("activities.css");
html=html.replace(/<link rel="stylesheet" href="activities\.css(?:\?[^"]*)?">/,()=>"<style>"+activitiesCss+"</style>");
const illustrations = {};
for (const name of ["hare","crow","pencil"]) illustrations[name] = await dataURL(name+".webp","image/webp");
let scripts = "";
for (const match of [...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)]) {
  const file = match[1].split("?")[0];
  let js = await read(file);
  if (file==="app.js") js = js.replace('"assets/"+(t.id.startsWith("own-") ? "pencil" : t.image)+".webp"','illustrations[t.id.startsWith("own-") ? "pencil" : t.image]');
  scripts += "<script>"+js.replace(/<\/script/gi,"<\\/script")+"</script>\n";
  html = html.replace(match[0],"");
}
const licenses = (await Promise.all(["assets/OFL-Nunito.txt","vendor/qrcode-LICENSE.txt"].map(read))).join("\n");
html = html.replace("</body>",()=>'<script>const illustrations = '+JSON.stringify(illustrations)+'</script>\n'+scripts+"<!-- "+licenses+" -->\n</body>");
await mkdir(new URL("server/",dist),{recursive:true});
const worker = await readFile(new URL("worker.mjs",import.meta.url),"utf8");
const workshop=await read("games/index.html");
await writeFile(new URL("server/index.js",dist),"const APP_HTML="+JSON.stringify(html)+";\nconst WORKSHOP_HTML="+JSON.stringify(workshop)+";\n"+worker);
if (process.argv[2]) await writeFile(process.argv[2],html);
