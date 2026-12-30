-- Run once in the Supabase SQL Editor on a new project.
begin;
create schema if not exists kitchen_private;
revoke all on schema kitchen_private from public, anon;
grant usage on schema kitchen_private to authenticated;

create table public.ck_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  friend_code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,16)),
  nickname text not null default 'Kitchen friend' check (char_length(nickname) between 1 and 40),
  avatar text not null default '🌱' check (avatar in ('🌱','🍓','🍋','🍄','🐱','🐰','🐻','🌷')),
  created_at timestamptz not null default now()
);
create table public.ck_requests (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references public.ck_profiles(id) on delete cascade,
  recipient uuid not null references public.ck_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (sender <> recipient)
);
create unique index ck_request_pair on public.ck_requests (least(sender,recipient), greatest(sender,recipient));
create index on public.ck_requests(recipient);
create table public.ck_friends (
  a uuid not null references public.ck_profiles(id) on delete cascade,
  b uuid not null references public.ck_profiles(id) on delete cascade,
  primary key(a,b), check(a < b)
);
create index on public.ck_friends(b);
create table public.ck_fridges (
  owner uuid primary key references public.ck_profiles(id) on delete cascade,
  snapshot jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.ck_notes (
  id uuid primary key default gen_random_uuid(),
  fridge_owner uuid not null references public.ck_profiles(id) on delete cascade,
  author uuid not null references public.ck_profiles(id) on delete cascade,
  body text not null check(char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index on public.ck_notes(fridge_owner,created_at);

create function kitchen_private.make_profile() returns trigger language plpgsql
security definer set search_path = '' as $$
begin
  insert into public.ck_profiles(id) values(new.id);
  return new;
end $$;
revoke all on function kitchen_private.make_profile() from public;
create trigger ck_new_user after insert on auth.users for each row execute function kitchen_private.make_profile();
insert into public.ck_profiles(id) select id from auth.users on conflict do nothing;

create function kitchen_private.are_friends(x uuid,y uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select x is not null and y is not null and exists (
    select 1 from public.ck_friends where a=least(x,y) and b=greatest(x,y)
  )
$$;
revoke all on function kitchen_private.are_friends(uuid,uuid) from public,anon;
grant execute on function kitchen_private.are_friends(uuid,uuid) to authenticated;

alter table public.ck_profiles enable row level security;
alter table public.ck_requests enable row level security;
alter table public.ck_friends enable row level security;
alter table public.ck_fridges enable row level security;
alter table public.ck_notes enable row level security;
revoke all on public.ck_profiles,public.ck_requests,public.ck_friends,public.ck_fridges,public.ck_notes from anon,authenticated;
grant select on public.ck_profiles,public.ck_requests,public.ck_friends,public.ck_fridges,public.ck_notes to authenticated;
create policy ck_profile_read on public.ck_profiles for select to authenticated using
  (id=(select auth.uid()) or kitchen_private.are_friends(id,(select auth.uid()))
   or exists(select 1 from public.ck_requests r where (r.sender=ck_profiles.id and r.recipient=(select auth.uid())) or (r.recipient=ck_profiles.id and r.sender=(select auth.uid()))));
create policy ck_request_read on public.ck_requests for select to authenticated using
  (sender=(select auth.uid()) or recipient=(select auth.uid()));
create policy ck_friend_read on public.ck_friends for select to authenticated using
  (a=(select auth.uid()) or b=(select auth.uid()));
create policy ck_fridge_read on public.ck_fridges for select to authenticated using
  (owner=(select auth.uid()) or kitchen_private.are_friends(owner,(select auth.uid())));
create policy ck_note_read on public.ck_notes for select to authenticated using
  (fridge_owner=(select auth.uid()) or
   (kitchen_private.are_friends(fridge_owner,(select auth.uid())) and exists
     (select 1 from public.ck_fridges f where f.owner=fridge_owner)));

-- All mutations go through narrow functions. No direct table writes are granted.
create function public.ck_profile_save(p_nickname text,p_avatar text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  update public.ck_profiles set nickname=trim(p_nickname),avatar=p_avatar where id=auth.uid();
end $$;
create function public.ck_request_send(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid:=auth.uid(); target uuid;
begin
  if me is null then raise exception 'Sign in required'; end if;
  select id into target from public.ck_profiles where friend_code=upper(trim(p_code));
  if target is null or target=me then raise exception 'Friend ID not found or is your own'; end if;
  if kitchen_private.are_friends(me,target) then raise exception 'Already friends'; end if;
  insert into public.ck_requests(sender,recipient) values(me,target);
end $$;
create function public.ck_find_friend(p_code text)
returns table(id uuid,friend_code text,nickname text,avatar text)
language sql stable security definer set search_path = '' as $$
  select p.id,p.friend_code,p.nickname,p.avatar from public.ck_profiles p
  where auth.uid() is not null and p.id<>auth.uid() and p.friend_code=upper(trim(p_code))
$$;
create function public.ck_request_answer(p_id uuid,p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.ck_requests;
begin
  select * into r from public.ck_requests where id=p_id and recipient=auth.uid() for update;
  if not found then raise exception 'Request unavailable'; end if;
  if p_accept then
    insert into public.ck_friends(a,b) values(least(r.sender,r.recipient),greatest(r.sender,r.recipient)) on conflict do nothing;
  end if;
  delete from public.ck_requests where id=p_id;
end $$;
create function public.ck_friend_remove(p_friend uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  delete from public.ck_friends where a=least(auth.uid(),p_friend) and b=greatest(auth.uid(),p_friend);
end $$;

-- Only explicitly allowed fields survive. Never store prices, dates or health data.
create function public.ck_share_save(p_snapshot jsonb,p_enable boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid:=auth.uid(); cleaned jsonb;
begin
  if me is null then raise exception 'Sign in required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text,0));
  if not p_enable and not exists(select 1 from public.ck_fridges where owner=me) then
    raise exception 'Sharing is disabled';
  end if;
  if jsonb_typeof(p_snapshot->'locations') is distinct from 'array'
     or jsonb_typeof(p_snapshot->'foods') is distinct from 'array'
     or jsonb_array_length(p_snapshot->'locations')>100 or jsonb_array_length(p_snapshot->'foods')>1000
  then raise exception 'Invalid snapshot'; end if;
  select jsonb_build_object(
    'version',1,
    'locations',coalesce((select jsonb_agg(jsonb_build_object(
      'id',left(e->>'id',80),'name',left(e->>'name',80),'section',left(e->>'section',12)
    )) from jsonb_array_elements(p_snapshot->'locations') e),'[]'::jsonb),
    'foods',coalesce((select jsonb_agg(jsonb_build_object(
      'name',left(e->>'name',100),'english',left(e->>'english',100),
      'location',left(e->>'location',80),'color',left(e->>'color',7),
      'x',case when jsonb_typeof(e->'x')='number' then greatest(0,least(1,(e->>'x')::numeric)) else 0 end,
      'y',case when jsonb_typeof(e->'y')='number' then greatest(0,least(1,(e->>'y')::numeric)) else 0 end,
      'size',left(e->>'size',12),
      'weight',left(e->>'weight',12),'font',left(e->>'font',12)
    )) from jsonb_array_elements(p_snapshot->'foods') e),'[]'::jsonb)
  ) into cleaned;
  insert into public.ck_fridges(owner,snapshot) values(me,cleaned)
  on conflict(owner) do update set snapshot=excluded.snapshot,updated_at=now();
end $$;
create function public.ck_share_stop() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
  delete from public.ck_fridges where owner=auth.uid();
end $$;
create function public.ck_note_save(p_owner uuid,p_body text,p_id uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid:=auth.uid();
begin
  if me is null then raise exception 'Sign in required'; end if;
  if char_length(trim(p_body)) not between 1 and 500 then raise exception 'Invalid note'; end if;
  if me<>p_owner and (not kitchen_private.are_friends(me,p_owner)
      or not exists(select 1 from public.ck_fridges where owner=p_owner)) then
    raise exception 'Fridge unavailable';
  end if;
  if p_id is not null then
    update public.ck_notes set body=trim(p_body),edited_at=now() where id=p_id and author=me and fridge_owner=p_owner;
    if not found then raise exception 'Note unavailable'; end if;
  else
    if not exists(select 1 from public.ck_fridges where owner=p_owner)
       or not (me=p_owner or kitchen_private.are_friends(me,p_owner)) then raise exception 'Fridge unavailable'; end if;
    insert into public.ck_notes(fridge_owner,author,body) values(p_owner,me,trim(p_body));
  end if;
end $$;
create function public.ck_note_delete(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  delete from public.ck_notes where id=p_id and (author=auth.uid() or fridge_owner=auth.uid());
  if not found then raise exception 'Note unavailable'; end if;
end $$;
create function public.ck_list_notes(p_owner uuid)
returns table(id uuid,author uuid,body text,created_at timestamptz,edited_at timestamptz,nickname text,avatar text)
language sql stable security definer set search_path = '' as $$
  select n.id,n.author,n.body,n.created_at,n.edited_at,p.nickname,p.avatar
  from public.ck_notes n join public.ck_profiles p on p.id=n.author
  where n.fridge_owner=p_owner and auth.uid() is not null and
    (p_owner=auth.uid() or (kitchen_private.are_friends(p_owner,auth.uid())
      and exists(select 1 from public.ck_fridges f where f.owner=p_owner)))
  order by n.created_at desc
$$;
revoke all on function public.ck_profile_save(text,text),public.ck_request_send(text),public.ck_find_friend(text),
 public.ck_request_answer(uuid,boolean),public.ck_friend_remove(uuid),public.ck_share_save(jsonb,boolean),
 public.ck_share_stop(),public.ck_note_save(uuid,text,uuid),public.ck_note_delete(uuid),public.ck_list_notes(uuid) from public,anon;
grant execute on function public.ck_profile_save(text,text),public.ck_request_send(text),public.ck_find_friend(text),
 public.ck_request_answer(uuid,boolean),public.ck_friend_remove(uuid),public.ck_share_save(jsonb,boolean),
 public.ck_share_stop(),public.ck_note_save(uuid,text,uuid),public.ck_note_delete(uuid),public.ck_list_notes(uuid) to authenticated;
commit;
