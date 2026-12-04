import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const files=new Map([
  ['/', 'index.html'], ['/index.html', 'index.html'], ['/style.css', 'style.css'],
  ['/scene.js', 'scene.js'], ['/paper-models.js', 'paper-models.js'],
  ['/node_modules/three/build/three.module.js', 'node_modules/three/build/three.module.js'],
  ['/node_modules/three/build/three.core.js', 'node_modules/three/build/three.core.js'],
]);
const types={html:'text/html',css:'text/css',js:'text/javascript'};
const port=Number(process.argv[2] ?? 4174);
const server=createServer(async (request,response)=>{
  const file=files.get(request.url?.split('?')[0]);
  if(!file) { response.writeHead(404).end(); return; }
  if(request.method!=='GET' && request.method!=='HEAD') { response.writeHead(405).end(); return; }
  try {
    const body=await readFile(new URL('./'+file,import.meta.url));
    response.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]+'; charset=utf-8'});
    response.end(request.method==='HEAD' ? undefined : body);
  } catch {
    response.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'});
    response.end('Missing demo dependency. Run npm ci.');
  }
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
