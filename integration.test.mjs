import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
test('local workflow, state persistence, failure handling and password protection',async()=>{
 const tmp=await mkdtemp(join(tmpdir(),'crm-test-'));
 const socket=createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const base=`http://127.0.0.1:${port}`, auth='Basic '+Buffer.from('demo:sample-test-password').toString('base64');
 let child;const launch=async()=>{child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',RENDER:'false',DATABASE_URL:'',OPENAI_API_KEY:'',DEMO_PASSWORD:'sample-test-password',DATA_FILE:join(tmp,'data.json')},stdio:'ignore'});for(let i=0;i<80;i++){try{if((await fetch(base+'/health')).ok)return}catch{}await pause(50)}throw Error('Server startup failed')};
 const stop=async()=>{if(child&&child.exitCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill();await exited}};
 const get=async()=>{const r=await fetch(base+'/api/state',{headers:{Authorization:auth}});assert.equal(r.status,200);return r.json()};
 const post=(path,b)=>fetch(base+'/api/'+path,{method:'POST',headers:{Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify(b)});
 try{await launch();assert.equal((await fetch(base+'/api/state')).status,401);assert.equal((await fetch(base+'/app.js')).status,401);const page=await fetch(base+'/',{headers:{Authorization:auth}});assert.equal(page.status,200);assert.match(await page.text(),/Truong Foods/);assert.equal((await fetch(base+'/styles.css',{headers:{Authorization:auth}})).status,200);assert.equal((await fetch(base+'/app.js',{headers:{Authorization:auth}})).status,200);assert.equal((await fetch(base+'/server.mjs',{headers:{Authorization:auth}})).status,404);assert.equal((await fetch(base+'/api/feedback',{method:'POST',headers:{Authorization:auth,'Content-Type':'application/json',Origin:'https://other.example'},body:'{}'})).status,403);const s=await get();assert.equal(s.customers.length,8);assert.equal((await post('customer',{name:'Invalid',channel:'Retail',purchases:''})).status,400);assert.equal((await post('customer',{name:'Invalid',channel:'Unknown',purchases:2})).status,400);assert.equal((await post('order',{id:'O001'})).status,400);assert.equal((await get()).orders.find(o=>o.id==='O001').status,'Delivered');assert.equal((await post('customer',{name:'Test synthetic',channel:'Retail',purchases:6})).status,200);let state=await get();assert.equal(state.customers.length,9);assert.equal(state.customers.at(-1).segment,'Loyal');assert.equal((await post('order',{id:'O004',status:'Delivered'})).status,400);assert.equal((await post('order',{id:'O004',status:'Confirmed'})).status,200);assert.equal((await post('feedback',{product:'Test',text:'Package damaged'})).status,200);state=await get();const id=state.feedback.at(-1).id;assert.equal((await post('review',{id,decision:'Approve'})).status,400);assert.equal((await post('analyze',{id})).status,400);assert.equal((await get()).feedback.at(-1).status,'Pending');await stop();await launch();state=await get();assert.equal(state.customers.length,9);assert.equal(state.orders.find(o=>o.id==='O004').status,'Confirmed');assert.equal(state.feedback.at(-1).id,id);}finally{await stop();await rm(tmp,{recursive:true,force:true})}
});

// Test the full AI review workflow against an isolated simulated Responses API.
// No actual API request, credential, database or production data is used.
test('simulated AI classification, rejection, approval, aggregation and draft lifecycle',async()=>{
 const tmp=await mkdtemp(join(tmpdir(),'crm-ai-test-'));
 const socket=createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const mock=join(tmp,'mock.mjs');
 await writeFile(mock,`const real=globalThis.fetch;globalThis.fetch=async(url,options)=>{if(url!=='https://api.openai.com/v1/responses')return real(url,options);const b=JSON.parse(options.body);const input=JSON.parse(b.input);const name=b.text.format.name;let data;if(name==='feedback_analysis'){if(input.feedback.includes('INVALID_TEST'))data={sentiment:'Invalid'};else if(input.feedback.includes('REFUSAL_TEST'))return Response.json({status:'completed',output:[{content:[{type:'refusal',refusal:'Refused'}]}]});else data={sentiment:'Negative',categories:['Packaging','Packaging'],priority:'High',department:'Quality Control',summary:'Packaging issue',recommendation:'Review seal quality'};}else{if(name==='improvement_plan'&&JSON.stringify(input.issues)!==JSON.stringify([['Packaging',1]]))return new Response('',{status:400});if(name==='campaign_draft'&&input.eligible!==2)return new Response('',{status:400});data={title:'Review draft',audience:'Loyal',channel:'Email',message:'Draft for internal review',action:'Review'};}return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(data)}]}]});};`);
 const base='http://127.0.0.1:'+port, auth='Basic '+Buffer.from('demo:sample-test-password').toString('base64');
 const child=spawn(process.execPath,['--import',mock,'server.mjs'],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',RENDER:'false',DATABASE_URL:'',OPENAI_API_KEY:'mock-test-placeholder',OPENAI_REQUEST_LIMIT:'40',DEMO_PASSWORD:'sample-test-password',DATA_FILE:join(tmp,'data.json')},stdio:'ignore'});
 const get=async()=>{const r=await fetch(base+'/api/state',{headers:{Authorization:auth}});assert.equal(r.status,200);return r.json()};
 const post=(path,b)=>fetch(base+'/api/'+path,{method:'POST',headers:{Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify(b)});
 try{let ready=false;for(let i=0;i<80;i++){try{if((await fetch(base+'/health')).ok){ready=true;break}}catch{}await pause(50)}assert.ok(ready);
 assert.equal((await post('improve',{})).status,400);
 assert.equal((await post('analyze',{id:'F001'})).status,200);assert.equal((await get()).feedback[0].status,'Review');assert.deepEqual((await get()).issues,[]);
 assert.equal((await post('analyze',{id:'F001'})).status,400);assert.equal((await post('review',{id:'F001',decision:'Reject'})).status,200);assert.equal((await get()).feedback[0].analysis,undefined);
 assert.equal((await post('analyze',{id:'F001'})).status,200);assert.equal((await post('review',{id:'F001',decision:'Approve'})).status,200);assert.deepEqual((await get()).issues,[['Packaging',1]]);assert.equal((await post('analyze',{id:'F001'})).status,400);
 const imp=await post('improve',{});assert.equal(imp.status,200);const proposed=(await get()).improvements[0];assert.equal(proposed.title,'Review draft');assert.equal(proposed.status,'Proposed');assert.deepEqual(proposed.issues,[['Packaging',1]]);
 assert.equal((await post('campaign',{segment:'Loyal'})).status,200);let campaign=(await get()).campaigns[0];assert.equal(campaign.status,'Draft');assert.equal((await post('campaign-review',{id:campaign.id,approve:true})).status,200);assert.equal((await get()).campaigns[0].status,'Approved');assert.equal((await post('campaign-review',{id:campaign.id,approve:false})).status,400);
 for(const marker of ['INVALID_TEST','REFUSAL_TEST']){assert.equal((await post('feedback',{product:'Synthetic',text:marker})).status,200);const id=(await get()).feedback.at(-1).id;assert.equal((await post('analyze',{id})).status,400);assert.equal((await get()).feedback.at(-1).status,'Pending');assert.deepEqual((await get()).issues,[['Packaging',1]])}
 }finally{if(child.exitCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill();await exited}await rm(tmp,{recursive:true,force:true})}
});
