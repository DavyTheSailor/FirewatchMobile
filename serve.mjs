import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {extname} from 'node:path';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.jpg':'image/jpeg','.png':'image/png','.bin':'application/octet-stream','.wav':'audio/wav','.ogg':'audio/ogg'};
http.createServer(async(req,res)=>{
    try {
        let path=new URL(req.url,'http://localhost').pathname;
        if(path==='/') path='/index.html';
        if(path!=='/index.html' && !/^\/(src|assets)\/[\w./-]+$/.test(path)) throw Error();
        const mime=types[extname(path)];
        if(!mime || path.includes('/.')) throw Error();
        const file=new URL('.'+path,import.meta.url);
        const info=await stat(file);
        if(!info.isFile()) throw Error();
        const etag=`W/"${info.size}-${info.mtimeMs}"`;
        const headers={'Cache-Control':path.startsWith('/assets/')?'private, max-age=604800':'no-cache',ETag:etag};
        if(req.headers['if-none-match']===etag){res.writeHead(304,headers).end();return}
        res.writeHead(200,{...headers,'Content-Type':mime,'Content-Length':info.size});
        if(req.method==='HEAD'){res.end();return}
        createReadStream(file).on('error',()=>res.destroy()).pipe(res);
    } catch {res.writeHead(404).end();}
}).listen(4170,'127.0.0.1',()=>console.log('http://127.0.0.1:4170'));
