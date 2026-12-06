-- Press kit requests are private server-side records. No kit or download access is stored.
create table public.press_kit_requests (
 id uuid primary key,
 uid text not null check (char_length(uid) between 1 and 128),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 status text not null default 'new' check (status in ('new','reviewed','sent','declined','archived')),
 contact_name text not null check (char_length(contact_name) between 1 and 80),
 email text not null check (char_length(email) between 3 and 254),
 organization text not null default '' check (char_length(organization)<=120),
 reason text not null check (char_length(reason) between 1 and 2000),
 contact_consent boolean not null check (contact_consent),
 request_hash text not null check (request_hash ~ '^[0-9a-f]{64}$')
);
create index press_kit_requests_newest_idx on public.press_kit_requests (created_at desc,id desc);
create table public.press_kit_request_limits (
 key text primary key,
 last_submitted_at timestamptz not null,
 window_started_at timestamptz not null,
 request_count integer not null check (request_count>0)
);
alter table public.press_kit_requests enable row level security;
alter table public.press_kit_request_limits enable row level security;
revoke all on public.press_kit_requests,public.press_kit_request_limits from public,anon,authenticated;
grant select,insert,update,delete on public.press_kit_requests,public.press_kit_request_limits to service_role;

create function public.submit_press_kit_request(p_id uuid,p_uid text,p_data jsonb,p_hash text)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
 prior public.press_kit_requests%rowtype;
 rate public.press_kit_request_limits%rowtype;
 at_time timestamptz:=clock_timestamp();
 k text;
 keys text[];
 wait_seconds integer;
 cooldown integer;
 window_seconds integer;
 maximum integer;
begin
 if p_uid is null or char_length(p_uid) not between 1 and 128 or p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then
  return jsonb_build_object('error','Invalid request','code','invalid');
 end if;
 -- Atomic idempotency and limits prevent concurrent requests from bypassing the cooldown.
 perform pg_advisory_xact_lock(hashtextextended('stickyfrog-press-kit-intake',0));
 select * into prior from public.press_kit_requests where id=p_id;
 if found then
  if prior.uid=p_uid and prior.request_hash=p_hash then return jsonb_build_object('received',true,'id',prior.id);end if;
  return jsonb_build_object('error','Request reference already used','code','conflict');
 end if;
 keys:=array['g:press-kit','u:'||p_uid];
 foreach k in array keys loop
  cooldown:=case when k like 'u:%' then 60 else 0 end;
  window_seconds:=case when k like 'u:%' then 86400 else 3600 end;
  maximum:=case when k like 'u:%' then 10 else 100 end;
  select * into rate from public.press_kit_request_limits where key=k;
  if found then
   wait_seconds:=greatest(0,ceil(extract(epoch from (rate.last_submitted_at+make_interval(secs=>cooldown)-at_time)))::integer);
   if rate.window_started_at+make_interval(secs=>window_seconds)>at_time and rate.request_count>=maximum then
    wait_seconds:=greatest(wait_seconds,ceil(extract(epoch from (rate.window_started_at+make_interval(secs=>window_seconds)-at_time)))::integer);
   end if;
   if wait_seconds>0 then return jsonb_build_object('error','Please wait before sending another press kit request','code','rate_limited','retryAfter',wait_seconds);end if;
  end if;
 end loop;
 insert into public.press_kit_requests(id,uid,contact_name,email,organization,reason,contact_consent,request_hash)
 values(p_id,p_uid,p_data->>'contactName',p_data->>'email',p_data->>'organization',p_data->>'reason',(p_data->>'consent')::boolean,p_hash);
 foreach k in array keys loop
  window_seconds:=case when k like 'u:%' then 86400 else 3600 end;
  insert into public.press_kit_request_limits(key,last_submitted_at,window_started_at,request_count) values(k,at_time,at_time,1)
  on conflict(key) do update set last_submitted_at=at_time,
   window_started_at=case when press_kit_request_limits.window_started_at+make_interval(secs=>window_seconds)<=at_time then at_time else press_kit_request_limits.window_started_at end,
   request_count=case when press_kit_request_limits.window_started_at+make_interval(secs=>window_seconds)<=at_time then 1 else press_kit_request_limits.request_count+1 end;
 end loop;
 delete from public.press_kit_request_limits where last_submitted_at<at_time-interval '2 days';
 return jsonb_build_object('received',true,'id',p_id);
end;
$$;
revoke all on function public.submit_press_kit_request(uuid,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.submit_press_kit_request(uuid,text,jsonb,text) to service_role;
