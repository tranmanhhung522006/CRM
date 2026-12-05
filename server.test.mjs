import {test} from 'node:test';import assert from 'node:assert/strict';import {validFeedback,issueCounts,validDraft} from './server.mjs';
const sample={sentiment:'Mixed',categories:['Delivery','Packaging','Delivery'],priority:'Medium',department:'Logistics',summary:'Late',recommendation:'Review'};
test('valid schema',()=>assert.equal(validFeedback(sample),true));test('reject invalid enum and malformed feedback',()=>{assert.equal(validFeedback({...sample,priority:'Unknown'}),false);assert.equal(validFeedback({...sample,summary:' '}),false);assert.equal(validFeedback({...sample,unexpected:true}),false)});test('only approved negative or mixed count once per category',()=>assert.deepEqual(issueCounts([{status:'Approved',analysis:sample},{status:'Review',analysis:sample},{status:'Approved',analysis:{...sample,sentiment:'Positive'}}]),[['Packaging',1],['Delivery',1]]));

test('reject incomplete campaign draft',()=>assert.equal(validDraft({title:'A'}),false));
test('accept complete draft',()=>assert.equal(validDraft({title:'A',audience:'Loyal',channel:'Email',message:'Review',action:'Approve'}),true));
