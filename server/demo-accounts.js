// Local simulation only: these routes never contact a social platform or store provider tokens.
export function registerDemoAccounts(app, { pool, send, fail, id, objectBody }) {
  const columns='id,platform,handle,display_name,connection_status,is_sample,last_refreshed_at';
  app.post('/api/accounts', async(req,res)=>{
    const body=objectBody(req);
    if (Object.keys(body).some(key=>!['platform','handle','display_name'].includes(key))) throw fail(400,'Unknown account field');
    if (!['instagram','facebook','x'].includes(body.platform)) throw fail(400,'Unsupported demo platform');
    for (const key of ['handle','display_name']) {
      if (typeof body[key]!=='string' || !body[key].trim() || body[key].length>100) throw fail(400,`${key} must contain 1 to 100 characters`);
    }
    const {rows:[account]}=await pool.query(`INSERT INTO accounts(user_id,platform,handle,display_name) VALUES($1,$2,$3,$4) RETURNING ${columns}`,[req.user.id,body.platform,body.handle.trim(),body.display_name.trim()]);
    send(res,account,201);
  });
  app.patch('/api/accounts/:id', async(req,res)=>{
    const body=objectBody(req);
    if (Object.keys(body).length!==1 || !['demo','disconnected'].includes(body.connection_status)) throw fail(400,'Supply connection_status as demo or disconnected');
    const {rows:[account]}=await pool.query(`UPDATE accounts SET connection_status=$1 WHERE id=$2 AND user_id=$3 RETURNING ${columns}`,[body.connection_status,id(req.params.id),req.user.id]);
    if (!account) throw fail(404,'Account not found');
    send(res,account);
  });
  app.post('/api/accounts/:id/refresh', async(req,res)=>{
    const client=await pool.connect();
    try {
      await client.query('BEGIN');
      const {rows:[account]}=await client.query('SELECT * FROM accounts WHERE id=$1 AND user_id=$2 FOR UPDATE',[id(req.params.id),req.user.id]);
      if (!account) throw fail(404,'Account not found');
      if (account.connection_status==='disconnected') throw fail(409,'Reconnect the demo account before refreshing');
      // Stable per-account keys make repeated/concurrent refreshes idempotent.
      // Each sample explicitly describes simulation rather than impersonating a live feed.
      let inserted=0;
      for (const type of ['post','comment','message','notification']) {
        const result=await client.query(`INSERT INTO activity(account_id,seed_key,type,actor,content,occurred_at,is_sample)
          VALUES($1,$2,$3,$4,$5,now(),true) ON CONFLICT(seed_key) DO NOTHING`,
        [account.id,`demo-refresh-${account.id}-${type}`,type,'Demo simulator',`Sample ${type}: simulated activity for ${account.handle}.`]);
        inserted+=result.rowCount;
      }
      // Daily values are synthetic, not cumulative provider counters. UTC defines the day.
      await client.query(`INSERT INTO metric_snapshots(account_id,snapshot_date,followers,impressions,engagements,is_sample)
        VALUES($1,(now() AT TIME ZONE 'UTC')::date,100,250,20,true)
        ON CONFLICT(account_id,snapshot_date) DO NOTHING`,[account.id]);
      const {rows:[updated]}=await client.query(`UPDATE accounts SET last_refreshed_at=now() WHERE id=$1 RETURNING ${columns}`,[account.id]);
      await client.query('COMMIT');
      send(res,{mode:'simulation',inserted,account:updated});
    } catch(error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  });
}
