import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { app } from '../server/app.js';
import { pool } from '../server/db.js';
import { processDuePosts } from '../server/scheduler.js';

test('Phase 2 simulated account lifecycle and owner isolation',async t=>{
  const server=app.listen(0,'127.0.0.1');
  await once(server,'listening');
  const base=`http://127.0.0.1:${server.address().port}/api`;
  const users=[];
  async function request(path,token,method='GET',body) {
    const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
    return {status:response.status,...await response.json()};
  }
  try {
    async function user() {
      const email=`phase2-${crypto.randomUUID()}@example.com`,password='Phase2TestPassword!';
      const created=await request('/auth/register',null,'POST',{email,password,display_name:'Phase 2 test'});
      assert.equal(created.status,201); users.push(created.data.id);
      return (await request('/auth/login',null,'POST',{email,password})).data.token;
    }
    const token=await user(),other=await user();
    assert.equal((await request('/accounts',null,'POST',{})).status,401);
    assert.equal((await request('/accounts',token,'POST',{platform:'unsupported',handle:'a',display_name:'a'})).status,400);
    const fields={platform:'x',handle:'@phase2',display_name:'Phase 2 Demo'};
    const created=await request('/accounts',token,'POST',fields);
    assert.equal(created.status,201);
    const accountId=created.data.id;
    assert.equal(created.data.is_sample,true);
    assert.equal(created.data.connection_status,'demo');
    assert.equal((await request('/accounts',token,'POST',fields)).status,409);
    for (const [suffix,method,body] of [['','PATCH',{connection_status:'disconnected'}],['/refresh','POST',undefined]]) {
      assert.equal((await request(`/accounts/${accountId}${suffix}`,other,method,body)).status,404);
    }
    await t.test('repeat and concurrent refreshes deduplicate activity and daily metrics',async()=>{
      const responses=await Promise.all([request(`/accounts/${accountId}/refresh`,token,'POST'),request(`/accounts/${accountId}/refresh`,token,'POST')]);
      responses.forEach(response=>assert.equal(response.status,200));
      assert.deepEqual(responses.map(response=>response.data.inserted).sort(),[0,4]);
      assert.equal((await request('/activity',token)).data.length,4);
      assert.equal((await request('/activity?platform=x&type=post',token)).data.length,1);
      assert.equal((await request('/activity?platform=facebook',token)).data.length,0);
      assert.equal((await request('/activity?platform=bad',token)).status,400);
      assert.equal((await request('/metrics',token)).data.length,1);
      assert.equal((await request('/activity',other)).data.length,0);
    });
    await t.test('disconnect blocks refresh and reconnect preserves saved data',async()=>{
      assert.equal((await request(`/accounts/${accountId}`,token,'PATCH',{connection_status:'disconnected'})).status,200);
      assert.equal((await request(`/accounts/${accountId}/refresh`,token,'POST')).status,409);
      assert.equal((await request('/activity',token)).data.length,4);
      assert.equal((await request(`/accounts/${accountId}`,token,'PATCH',{connection_status:'demo'})).status,200);
      assert.equal((await request(`/accounts/${accountId}/refresh`,token,'POST')).data.inserted,0);
    });
    await t.test('scheduling simulation handles timezones, cancellation, failures, and competing workers',async()=>{
      const future=new Date(Date.now()+86400000).toISOString();
      async function draft(extra={}) {
        const result=await request('/drafts',token,'POST',{account_id:accountId,content:'Local simulation test',status:'scheduled',scheduled_at:future,timezone:'America/Phoenix',...extra});
        assert.equal(result.status,201); return result.data;
      }
      for (const extra of [{timezone:'Not/AZone'},{simulate_failure:'true'},{status:'simulated'},{status:'failed'}]) {
        assert.equal((await request('/drafts',token,'POST',{account_id:accountId,content:'Invalid test',...extra})).status,400);
      }
      const good=await draft(),bad=await draft({simulate_failure:true}),cancelled=await draft(),later=await draft();
      assert.equal(good.timezone,'America/Phoenix');
      assert.equal((await request(`/drafts/${cancelled.id}`,token,'PATCH',{status:'cancelled'})).status,200);
      assert.equal((await request(`/drafts/${good.id}`,other,'PATCH',{status:'cancelled'})).status,404);
      await pool.query("UPDATE scheduled_posts SET scheduled_at=now()-interval '1 second' WHERE id=ANY($1::int[])",[[good.id,bad.id,cancelled.id]]);
      const runs=await Promise.all([processDuePosts(pool,{userId:users[0]}),processDuePosts(pool,{userId:users[0]})]);
      assert.deepEqual(runs.flat().map(row=>row.id).sort((a,b)=>a-b),[good.id,bad.id].sort((a,b)=>a-b));
      const success=(await request(`/drafts/${good.id}`,token)).data;
      assert.equal(success.status,'simulated'); assert.ok(success.processed_at); assert.equal(success.failure_reason,null);
      assert.equal((await request(`/drafts/${good.id}`,token,'PATCH',{status:'scheduled',scheduled_at:future})).status,409);
      assert.equal((await request(`/drafts/${bad.id}`,token)).data.failure_reason,'Requested simulation failure');
      assert.equal((await request(`/drafts/${cancelled.id}`,token)).data.status,'cancelled');
      assert.equal((await request(`/drafts/${later.id}`,token)).data.status,'scheduled');
      assert.deepEqual(await processDuePosts(pool,{userId:users[0]}),[]);
      await request(`/accounts/${accountId}`,token,'PATCH',{connection_status:'disconnected'});
      await pool.query("UPDATE scheduled_posts SET scheduled_at=now()-interval '1 second' WHERE id=$1",[later.id]);
      await processDuePosts(pool,{userId:users[0]});
      assert.equal((await request(`/drafts/${later.id}`,token)).data.failure_reason,'Demo account is disconnected');
      await request(`/accounts/${accountId}`,token,'PATCH',{connection_status:'demo'});
      const retry=await request(`/drafts/${bad.id}`,token,'PATCH',{status:'scheduled',scheduled_at:future,simulate_failure:false});
      assert.equal(retry.status,200); assert.equal(retry.data.failure_reason,null); assert.equal(retry.data.processed_at,null);
      await pool.query("UPDATE scheduled_posts SET scheduled_at=now()-interval '1 second' WHERE id=$1",[bad.id]);
      await processDuePosts(pool,{userId:users[0]});
      assert.equal((await request(`/drafts/${bad.id}`,token)).data.status,'simulated');
    });
  } finally {
    await new Promise(resolve=>server.close(resolve));
    for(const userId of users) await pool.query('DELETE FROM users WHERE id=$1',[userId]);
    await pool.end();
  }
});
