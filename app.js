'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('en-US');
const money=n=>fmt(n)+' VND';
const groups=[['Overview',[['Dashboard','▥']]],['Customer operations',[['Customers','◉'],['Orders','▤'],['Feedback','▧']]],['Insights & marketing',[['AI Analysis','◎'],['Product Improvement','▦'],['Marketing','◇']]],['Administration',[['Settings','⚙']]]];
let state=null,tab='Dashboard',busy=false,filters={},noticeTimer=null;
const descriptions={'Dashboard':'Customer relationships and order operations','Customers':'Customer records and rule-based segmentation','Orders':'Order tracking and fulfilment','Feedback':'Customer comments and analysis requests','AI Analysis':'Review sentiment, issue categories and recommended actions','Product Improvement':'Prioritize recurring issues and prepare R&D proposals','Marketing':'Prepare customer-segment campaign drafts','Settings':'Demonstration environment and usage'};
const statuses=['Pending','Confirmed','Shipped','Delivered'];
const feedbackStatuses=['Pending','Review','Approved'];
const segments=['Loyal','Returning','Trial','Price-sensitive'];
const status=s=>{const cls=['Approved','Delivered','Positive','Loyal','Proposed'].includes(s)?'good':['Review','Pending','Draft','Medium','Mixed'].includes(s)?'wait':['Rejected','Negative','High'].includes(s)?'bad':['Shipped','Confirmed','Returning'].includes(s)?'blue':'';return `<span class="status ${cls}">${esc(s)}</span>`};
const button=(label,action,id='',value='',secondary=false,disabled=false)=>`<button type="button" class="${secondary?'secondary':'action'}" data-action="${esc(action)}" data-id="${esc(id)}" data-value="${esc(value)}" ${disabled||busy?'disabled':''}>${esc(label)}</button>`;
const table=(headers,rows)=>`<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${headers.length}" class="empty">No matching records.</td></tr>`}</tbody></table></div>`;
const section=(title,body,extra='',padded=false)=>`<section class="section"><div class="section-head"><h2>${esc(title)}</h2>${extra}</div>${padded?'<div class="section-body">'+body+'</div>':body}</section>`;
const metric=(name,value,caption='')=>`<div class="metric"><span>${esc(name)}</span><strong>${esc(value)}</strong>${caption?'<small>'+esc(caption)+'</small>':''}</div>`;
const bar=(name,count,total,cls='')=>`<div class="chart-line"><div class="chart-label"><span>${esc(name)}</span><b>${fmt(count)}</b></div><div class="track"><div class="bar ${cls}" style="width:${total?Math.min(100,100*count/total):0}%"></div></div></div>`;
const field=id=>document.getElementById(id)?.value;
const options=(values,selected='')=>values.map(v=>`<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(v)}</option>`).join('');
const filterControls=(name,values)=>{const f=filters[tab]||{};return `<div class="controls"><input type="search" id="search" aria-label="Search records" placeholder="Search records" value="${esc(f.query||'')}">${values?'<select id="filter" aria-label="'+esc(name)+'"><option value="">All '+esc(name)+'</option>'+options(values,f.filter)+'</select>':''}</div>`};
const filtered=(rows,key,search)=>{const f=filters[tab]||{};return rows.filter(r=>(!f.filter||r[key]===f.filter)&&(!f.query||search(r).toLowerCase().includes(f.query.toLowerCase().trim())))};
const idCell=id=>`<span class="id">${esc(id)}</span>`;
const numCell=v=>`<div class="num">${esc(v)}</div>`;
function notify(message,error=false){const n=$('#notice');clearTimeout(noticeTimer);n.hidden=false;n.className=error?'error':'';n.textContent=message;noticeTimer=setTimeout(()=>{n.hidden=true},6500)}
async function readState(){const r=await fetch('/api/state',{cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.error||'Unable to load CRM records.');state=j}
async function refresh(){await readState();render()}
function go(t){if(busy)return;tab=t;render();window.scrollTo(0,0)}
async function act(path,body){if(busy)return;busy=true;document.querySelectorAll('button').forEach(x=>x.disabled=true);notify(['analyze','improve','campaign'].includes(path)?'Generating structured results…':'Saving…');try{const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.error||'Request failed.');await readState();if(path==='analyze')tab='AI Analysis';busy=false;render();notify(path==='analyze'?'Analysis ready for review.':path==='improve'?'Improvement proposal saved.':path==='campaign'?'Campaign draft saved.':'Saved successfully.')}catch(e){busy=false;render();notify(e.message,true)}finally{busy=false}}
function analysisDetails(a){return `<div class="analysis"><div class="actions">${status(a.sentiment)} ${status(a.priority)}</div><p><b>${esc(a.department)}</b></p><div>${a.categories.map(c=>'<span class="tag">'+esc(c)+'</span>').join('')}</div><p>${esc(a.summary)}</p><p><b>Recommended action:</b> ${esc(a.recommendation)}</p></div>`}
function draft(d){return `<div class="draft"><h3>${esc(d.title)}</h3><p class="muted">${esc(d.audience)} · ${esc(d.channel)}</p><p>${esc(d.message)}</p><p><b>Next action:</b> ${esc(d.action)}</p></div>`}
function render(){if(!state)return;const s=state;$('#breadcrumb').textContent='Workspace / '+tab;$('#connection').textContent=(s.configured?'AI key configured':'AI key not configured')+' · '+s.storage;$('#connection').className='connection'+(s.configured?' ready':'');$('#nav').innerHTML=groups.map(([group,items])=>`<div class="nav-group">${esc(group)}</div>${items.map(([name,icon])=>`<button type="button" data-tab="${esc(name)}" ${name===tab?'aria-current="page"':''} ${busy?'disabled':''}><span class="nav-icon" aria-hidden="true">${icon}</span>${esc(name)}</button>`).join('')}`).join('');
let h=`<div class="page-head"><div><h1>${esc(tab)}</h1><p>${esc(descriptions[tab])}</p></div>${button('Refresh','refresh','','',true)}</div>`;
if(tab==='Dashboard'){
const orderTotal=s.orders.reduce((sum,o)=>sum+Number(o.amount),0);
const approved=s.feedback.filter(f=>f.status==='Approved').length;
h+='<div class="metric-grid">'+metric('Customers',fmt(s.customers.length),'All sample records')+metric('Orders',fmt(s.orders.length),s.orders.filter(o=>o.status==='Delivered').length+' delivered')+metric('Total order value',money(orderTotal),'All listed orders')+metric('Approved feedback',fmt(approved),'Of '+s.feedback.length+' records')+'</div>';
h+='<div class="split">'+section('Order fulfilment',statuses.map((v,i)=>bar(v,s.orders.filter(o=>o.status===v).length,s.orders.length,['gold','blue','','green'][i])).join(''),'',true)+section('Customer segments',segments.map((v,i)=>bar(v,s.customers.filter(c=>c.segment===v).length,s.customers.length,['green','','gold','blue'][i])).join(''),'',true)+'</div>';
h+='<div class="split">'+section('Feedback review queue',feedbackStatuses.map((v,i)=>bar(v,s.feedback.filter(f=>f.status===v).length,s.feedback.length,['gold','blue','green'][i])).join(''),button('View queue','go','','AI Analysis',true),true)+section('Approved customer issues',s.issues.length?s.issues.map(([v,n])=>bar(v,n,s.issues[0][1])).join(''):'<p class="muted">No approved negative or mixed feedback yet.</p>',button('View priorities','go','','Product Improvement',true),true)+'</div>';
}
if(tab==='Customers'){
const rows=filtered(s.customers,'segment',c=>[c.id,c.name,c.channel,c.segment].join(' '));
h+=section('Customer records · '+rows.length,table(['Customer ID','Customer','Channel','Purchases','Segment'],rows.map(c=>[idCell(c.id),esc(c.name),esc(c.channel),numCell(c.purchases),status(c.segment)])),filterControls('segments',segments));
h+=section('Add customer',`<form id="customer-form"><div class="form-grid"><div><label for="name">Customer name</label><input id="name" required maxlength="80" placeholder="Sample customer name"></div><div><label for="channel">Channel</label><select id="channel">${options(['Retail','Online','Agent'])}</select></div><div><label for="purchases">Purchase count</label><input id="purchases" type="number" required min="0" max="999" step="1" value="1"></div><div><label for="price">Price sensitivity</label><select id="price">${options(['No','Yes'])}</select></div></div><button type="submit" class="action" ${busy?'disabled':''}>Add customer</button></form>`,'',true);
}
if(tab==='Orders'){
const name=o=>s.customers.find(c=>c.id===o.customer)?.name||o.customer;
const rows=filtered(s.orders,'status',o=>[o.id,name(o),o.product,o.status].join(' '));
h+=section('Order records · '+rows.length,table(['Order ID','Customer','Product','Value (VND)','Status','Next step'],rows.map(o=>{const next={Pending:'Confirmed',Confirmed:'Shipped',Shipped:'Delivered'}[o.status];return [idCell(o.id),esc(name(o)),esc(o.product),numCell(fmt(o.amount)),status(o.status),next?button({Confirmed:'Confirm',Shipped:'Ship',Delivered:'Mark delivered'}[next],'order',o.id,next,true):'<span class="muted">Complete</span>']})),filterControls('statuses',statuses));
}
if(tab==='Feedback'){
h+=section('Record feedback',`<form id="feedback-form"><div class="form-grid"><div class="full"><label for="product">Product</label><input id="product" required maxlength="100" list="products" placeholder="Product name"><datalist id="products">${[...new Set(s.orders.map(o=>o.product))].map(v=>'<option value="'+esc(v)+'"></option>').join('')}</datalist></div><div class="full"><label for="feedback">Customer comment</label><textarea id="feedback" required maxlength="2000" placeholder="Enter a synthetic comment without personal information"></textarea></div></div><button type="submit" class="action" ${busy?'disabled':''}>Save feedback</button></form>`,'',true);
const rows=filtered(s.feedback,'status',f=>[f.id,f.product,f.text,f.status].join(' '));
h+=section('Feedback records · '+rows.length,table(['ID','Product','Customer comment','Status','Action'],rows.map(f=>[idCell(f.id),esc(f.product),esc(f.text),status(f.status),f.status==='Pending'?button('Analyze','analyze',f.id,'',false,!s.configured):button('Review result','go','','AI Analysis',true)])),filterControls('statuses',feedbackStatuses));
}
if(tab==='AI Analysis'){
const rows=filtered(s.feedback,'status',f=>[f.id,f.product,f.text,f.status,f.analysis?.department].join(' '));
h+=section('Analysis and review · '+rows.length,table(['Feedback','Analysis result','Status and actions'],rows.map(f=>[idCell(f.id)+'<p><b>'+esc(f.product)+'</b></p>'+esc(f.text),f.analysis?analysisDetails(f.analysis):'<span class="muted">Not analyzed</span>',status(f.status)+'<div class="actions" style="margin-top:8px">'+(f.status==='Pending'?button('Analyze','analyze',f.id,'',false,!s.configured):f.status==='Review'?button('Approve','review',f.id,'Approve')+button('Reject','review',f.id,'Reject',true):'')+'</div>'])),filterControls('statuses',feedbackStatuses));
if(!s.configured)h+=section('AI configuration','<p class="muted">Set OPENAI_API_KEY in the server environment to enable analysis.</p>',button('Settings','go','','Settings',true),true);
}
if(tab==='Product Improvement'){
h+=section('Issue priorities',s.issues.length?s.issues.map(([v,n])=>bar(v,n,s.issues[0][1])).join(''):'<p class="muted">Approve negative or mixed feedback to build issue priorities.</p>',button('Generate R&D proposal','improve','','',false,!s.configured||!s.issues.length),true);
h+=section('Improvement proposals · '+(s.improvements||[]).length,(s.improvements||[]).length?[...s.improvements].reverse().map(p=>`<div class="draft"><div class="actions">${status(p.status)} <span class="muted">${esc(new Date(p.createdAt).toLocaleString())}</span></div>${draft(p)}<div class="muted">Evidence: ${p.issues.map(([c,n])=>esc(c)+' ('+fmt(n)+')').join(', ')}</div></div>`).join(''):'<p class="muted">No proposals yet.</p>','',true);
}
if(tab==='Marketing'){
const available=[...new Set(s.customers.map(c=>c.segment))];
h+=section('Prepare campaign draft',`<form id="campaign-form"><div class="form-grid"><div><label for="segment">Customer segment</label><select id="segment">${options(available)}</select></div></div><button class="action" type="submit" ${!s.configured||busy?'disabled':''}>Generate draft</button></form>`,'',true);
h+=section('Campaigns · '+s.campaigns.length,table(['Campaign proposal','Segment','Status','Review'],[...s.campaigns].reverse().map(c=>[draft(c),esc(c.segment),status(c.status),c.status==='Draft'?'<div class="actions">'+button('Approve','campaign-review',c.id,'true')+button('Reject','campaign-review',c.id,'false',true)+'</div>':'<span class="muted">Reviewed</span>'])));
}
if(tab==='Settings'){
const values=[['Workspace','Academic CRM demonstration'],['Storage',s.storage],['Hosting',s.hosted?'Hosted demonstration':'Local demonstration'],['Access','Open demonstration (no authentication)'],['OpenAI API key',s.configured?'Configured (not a live connectivity test)':'Not configured'],['Model',s.model||'gpt-4.1-mini'],['AI requests ('+(s.usageScope||'Process session')+')',s.calls+' / '+s.limit],['Data policy','Synthetic data only']];
h+=section('Environment',`<div class="detail-grid">${values.map(([k,v])=>'<div>'+esc(k)+'</div><div><b>'+esc(v)+'</b></div>').join('')}</div>`,'',true);
}
$('#main').innerHTML=h;
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||busy)return;if(b.dataset.tab){go(b.dataset.tab);return}const a=b.dataset.action,id=b.dataset.id,v=b.dataset.value;if(!a)return;if(a==='go')return go(v);if(a==='refresh')return refresh().then(()=>notify('Records refreshed.')).catch(e=>notify(e.message,true));if(a==='order')return act(a,{id,status:v});if(a==='analyze')return act(a,{id});if(a==='review')return act(a,{id,decision:v});if(a==='improve')return act(a,{});if(a==='campaign-review')return act(a,{id,approve:v==='true'})});
document.addEventListener('submit',e=>{const f=e.target;if(!['customer-form','feedback-form','campaign-form'].includes(f.id))return;e.preventDefault();if(busy||!f.reportValidity())return;if(f.id==='customer-form')act('customer',{name:field('name'),channel:field('channel'),purchases:field('purchases'),priceSensitive:field('price')==='Yes'});if(f.id==='feedback-form')act('feedback',{product:field('product'),text:field('feedback')});if(f.id==='campaign-form')act('campaign',{segment:field('segment')})});
document.addEventListener('input',e=>{if(e.target.id!=='search'||busy)return;const input=e.target,value=input.value,pos=input.selectionStart;filters[tab]={...(filters[tab]||{}),query:value};render();const next=$('#search');if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch{}}});
document.addEventListener('change',e=>{if(e.target.id==='filter'&&!busy){filters[tab]={...(filters[tab]||{}),filter:e.target.value};render()}});
function enterDemo(){try{sessionStorage.setItem('crm-demo-entered','1')}catch{}$('#welcome').hidden=true;$('#workspace-shell').hidden=false;refresh().catch(e=>{$('#main').innerHTML='<p class="muted">'+esc(e.message)+'</p>'+button('Retry','refresh','','',true);notify(e.message,true)});}
$('#enter-demo').addEventListener('click',enterDemo);
try{if(sessionStorage.getItem('crm-demo-entered')==='1')enterDemo()}catch{}
