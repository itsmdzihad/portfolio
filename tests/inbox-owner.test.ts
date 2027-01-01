import test from 'node:test';
import assert from 'node:assert/strict';
import {GET,POST} from '@/app/api/inbox/route';

test('anonymous users cannot list messages, read a thread, mark a message or send mail',async()=>{
 for(const path of ['/api/inbox','/api/inbox?id=abc']){
  const res=await GET(new Request('https://example.com'+path));
  assert.equal(res.status,401);assert.match(res.headers.get('cache-control')||'',/no-store/);
 }
 for(const action of ['read','unread','reply','notify']){
  const res=await POST(new Request('https://example.com/api/inbox',{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://example.com'},body:JSON.stringify({action})}));
  assert.equal(res.status,401);
 }
});
