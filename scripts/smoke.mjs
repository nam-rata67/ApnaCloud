// Runs against a dedicated temporary MongoDB database on a LOCAL MongoDB instance.
// Run after npm run install:all, with local MongoDB running. No production DB is touched.
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import net from 'node:net';
const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const availablePort=probe.address().port;await new Promise(r=>probe.close(r));
import mongoose from '../server/node_modules/mongoose/index.js';
const db='apnacloud_test_'+randomBytes(6).toString('hex'),mongo='mongodb://127.0.0.1:27017/'+db,root=await mkdtemp(join(tmpdir(),'apnacloud-test-')),port=availablePort,origin='http://127.0.0.1:'+port;
const invite=randomBytes(16).toString('hex');
const server=spawn(process.execPath,['index.js'],{cwd:new URL('../server/',import.meta.url),env:{...process.env,MONGODB_URI:mongo,PORT:String(port),HOST:'127.0.0.1',APP_ORIGINS:origin,JWT_SECRET:randomBytes(48).toString('hex'),PILOT_INVITE_CODE:invite,USER_QUOTA_MB:'1',MAX_FILE_MB:'2',MAX_USERS:'3',MIN_FREE_DISK_MB:'100',STORAGE_DIR:root,NODE_ENV:'development'},stdio:['ignore','pipe','pipe']});
let log='';server.stdout.on('data',b=>log+=b);server.stderr.on('data',b=>log+=b);
let started=false;
async function req(path,{method='GET',body,cookie='',expected=200,raw=false}={}){
 const form=body instanceof FormData;const headers={Origin:origin,'X-ApnaCloud-Request':'1',...(cookie?{Cookie:cookie}:{}),...(body!==undefined&&!form?{'Content-Type':'application/json'}:{})};
 const r=await fetch(origin+'/api'+path,{method,headers,body:body===undefined?undefined:form?body:JSON.stringify(body)});
 const data=raw?new Uint8Array(await r.arrayBuffer()):await r.json();
 assert.equal(r.status,expected,path+' '+JSON.stringify(data));return {data,cookie:(r.headers.get('set-cookie')||'').split(';')[0]};
}
function upload(name,content,parent){const f=new FormData();f.append('parent',parent||'');f.append('file',new Blob([content],{type:'text/plain'}),name);return f}
try{
 for(let n=0;n<60;n++){await new Promise(r=>setTimeout(r,250));if(server.exitCode!==null)throw Error('Server exited: '+log);try{const h=await req('/health');if(h.data.status==='ok'){started=true;break}}catch{}}
 if(!started)throw Error('Server failed to start: '+log);
 const register=async n=>(await req('/auth/register',{method:'POST',body:{name:'Test '+n,email:n+'@example.test',password:'test-password-123',invite}})).cookie;
 const a=await register('a'),b=await register('b');
 await req('/items',{expected:401});await req('/admin',{cookie:a,expected:403});
 const folder=(await req('/items/folder',{cookie:a,method:'POST',body:{name:'Notes',parent:null},expected:201})).data.item;
 const file=(await req('/items/upload',{cookie:a,method:'POST',body:upload('notes.txt','Hello ApnaCloud',folder.id),expected:201})).data.item;
 assert.equal(file.size,15);assert.equal(file.parent,folder.id);
 await req('/items/'+file.id+'/download',{cookie:b,expected:404});
 const got=await req('/items/'+file.id+'/download',{cookie:a,raw:true});assert.equal(new TextDecoder().decode(got.data),'Hello ApnaCloud');
 await req('/items/upload',{cookie:a,method:'POST',body:upload('big.txt',new Uint8Array(1100000),null),expected:409});
 await req('/items/'+file.id+'/star',{cookie:a,method:'PUT',body:{starred:true}});
 const star=(await req('/items?view=starred',{cookie:a})).data.items;assert.equal(star[0].id,file.id);
 const sh=(await req('/items/'+file.id+'/share',{cookie:a,method:'POST',body:{hours:1}})).data.code;
 assert.equal((await req('/share/'+sh)).data.name,'notes.txt');assert.equal(new TextDecoder().decode((await req('/share/'+sh+'/download',{raw:true})).data),'Hello ApnaCloud');
 await req('/items/'+file.id+'/share',{cookie:a,method:'DELETE'});await req('/share/'+sh,{expected:404});
 await req('/items/'+file.id+'/move',{cookie:a,method:'PUT',body:{parent:null}});
 await req('/items/'+file.id+'/trash',{cookie:a,method:'POST',body:{}});await req('/items/'+file.id+'/restore',{cookie:a,method:'POST',body:{}});
 await req('/items/'+file.id+'/trash',{cookie:a,method:'POST',body:{}});await req('/items/'+file.id,{cookie:a,method:'DELETE'});
 const stats=(await req('/items/stats',{cookie:a})).data;assert.equal(stats.usedBytes,0);
 console.log('PASS: registration, authorization, folder creation, upload, exact download, storage quota, starring, expiring public link creation/revocation, move, Trash and permanent deletion.');
}finally{
 if(server.exitCode===null){server.kill();await new Promise(r=>server.once('exit',r))}
 if(started){await mongoose.connect(mongo,{serverSelectionTimeoutMS:3000});await mongoose.connection.dropDatabase();await mongoose.disconnect()}
 await rm(root,{force:true,recursive:true});
}
