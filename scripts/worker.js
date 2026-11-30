import { pool } from '../server/db.js';
import { processDuePosts } from '../server/scheduler.js';

const once=process.argv.includes('--once');
let stopping=false;
let timer;
async function tick() {
  timer=null;
  try {
    const rows=await processDuePosts(pool);
    console.log(`Simulation worker processed ${rows.length} due posts; no external posts were sent.`);
  } catch(error) {
    console.error('Simulation worker failed:',error.code || error.name);
    if(once) process.exitCode=1;
  } finally {
    if(once || stopping) await pool.end();
    else timer=setTimeout(tick,5000);
  }
}
function stop() {
  stopping=true;
  if(timer) {clearTimeout(timer); timer=null; pool.end().catch(()=>{process.exitCode=1;});}
}
process.once('SIGINT',stop);
process.once('SIGTERM',stop);
await tick();
