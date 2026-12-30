// Optional local PostgreSQL/RLS test. Install @electric-sql/pglite in a dev environment.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {PGlite}=await import(process.env.PGLITE_MODULE?pathToFileURL(process.env.PGLITE_MODULE).href:"@electric-sql/pglite");
const db=new PGlite();
const ids=["00000000-0000-4000-8000-000000000001","00000000-0000-4000-8000-000000000002","00000000-0000-4000-8000-000000000003"];
const query=async sql=>(await db.query(sql)).rows;
async function as(id){
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||""]);
  await db.exec("set role authenticated");
}
try{
  await db.exec(`create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated,anon;
    grant execute on function auth.uid() to authenticated,anon;`);
  await db.exec(await readFile(new URL("./phase4.sql",import.meta.url),"utf8"));
  for(const id of ids)await db.query("insert into auth.users values($1)",[id]);
  await as(ids[0]);
  const own=await query("select * from public.ck_profiles");
  assert.equal(own.length,1);
  const code=own[0].friend_code;
  await db.query("select public.ck_profile_save('Alice','🌱')");
  await as(ids[1]);
  assert.equal((await db.query("select * from public.ck_find_friend($1)",[code])).rows.length,1);
  await db.query("select public.ck_request_send($1)",[code]);
  const request=(await query("select id from public.ck_requests"))[0].id;
  await assert.rejects(()=>db.query("select public.ck_request_answer($1,true)",[request]));
  await as(ids[0]);await db.query("select public.ck_request_answer($1,true)",[request]);
  const snapshot={locations:[{id:"cold1",name:"Shelf",section:"cold"}],
    foods:[{name:"Apple",location:"cold1",x:.2,y:.4,price:99}],privateHealth:"secret"};
  await db.query("select public.ck_share_save($1::jsonb,true)",[JSON.stringify(snapshot)]);
  const stored=(await query("select snapshot from public.ck_fridges"))[0].snapshot;
  assert.equal(stored.foods[0].price,undefined);assert.equal(stored.privateHealth,undefined);
  await as(ids[1]);
  assert.equal((await query("select * from public.ck_fridges")).length,1);
  await assert.rejects(()=>db.query("update public.ck_fridges set snapshot='{}'"));
  await db.query("select public.ck_note_save($1,'Hello')",[ids[0]]);
  const note=(await query("select id from public.ck_notes"))[0].id;
  assert.equal((await db.query("select * from public.ck_list_notes($1)",[ids[0]])).rows[0].nickname,"Kitchen friend");
  await db.query("select public.ck_note_save($1,'Edited',$2)",[ids[0],note]);
  await as(ids[0]);
  await assert.rejects(()=>db.query("select public.ck_note_save($1,'Overwrite',$2)",[ids[0],note]));
  await as(ids[2]);
  assert.equal((await query("select * from public.ck_fridges")).length,0);
  assert.equal((await query("select * from public.ck_notes")).length,0);
  assert.equal((await db.query("select * from public.ck_list_notes($1)",[ids[0]])).rows.length,0);
  await assert.rejects(()=>db.query("select public.ck_note_save($1,'Intrusion')",[ids[0]]));
  await assert.rejects(()=>db.query("select public.ck_note_delete($1)",[note]));
  await as(ids[0]);await db.query("select public.ck_note_delete($1)",[note]);
  await db.query("select public.ck_share_stop()");
  await assert.rejects(()=>db.query("select public.ck_share_save($1::jsonb,false)",[JSON.stringify(snapshot)]));
  await as(ids[1]);assert.equal((await query("select * from public.ck_fridges")).length,0);
  await as(ids[0]);await db.query("select public.ck_friend_remove($1)",[ids[1]]);
  await as(ids[1]);assert.equal((await query("select * from public.ck_friends")).length,0);
  await db.exec("reset role; set role anon");
  await assert.rejects(()=>db.query("select * from public.ck_profiles"));
  console.log("Phase 4 PostgreSQL permissions and privacy checks passed.");
}finally{await db.close();}
