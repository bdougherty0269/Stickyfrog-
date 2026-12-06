-- Public shows are served through the function; account check-ins remain owner-only.
create table public.frog_live_events (
 id uuid primary key,
 title text not null check (char_length(title) between 1 and 120),
 venue text not null check (char_length(venue) between 1 and 120),
 location text not null default '' check (char_length(location)<=160),
 starts_at timestamptz not null,
 opens_at timestamptz not null,
 closes_at timestamptz not null,
 status text not null default 'draft' check (status in ('draft','published','cancelled')),
 checkin_enabled boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check (opens_at=starts_at-interval '2 hours' and closes_at>starts_at and closes_at<=starts_at+interval '48 hours')
);
create index frog_live_events_upcoming_idx on public.frog_live_events(status,starts_at,id);
create table public.frog_live_checkins (
 event_id uuid not null references public.frog_live_events(id) on delete cascade,
 uid text not null check (char_length(uid) between 1 and 128),
 display_name text not null check (char_length(display_name) between 1 and 80),
 contact_consent boolean not null check (contact_consent),
 created_at timestamptz not null default now(),
 primary key(event_id,uid)
);
create index frog_live_checkins_user_idx on public.frog_live_checkins(uid,created_at desc);
create index frog_live_checkins_attendance_idx on public.frog_live_checkins(event_id,created_at,uid);
alter table public.frog_live_events enable row level security;
alter table public.frog_live_checkins enable row level security;
revoke all on public.frog_live_events,public.frog_live_checkins from public,anon,authenticated;
grant select,insert,update,delete on public.frog_live_events,public.frog_live_checkins to service_role;

-- The row lock serializes admission with owner close/cancel/delete and duplicate retries.
create function public.frog_live_check_in(p_event_id uuid,p_uid text,p_name text,p_consent boolean)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare e public.frog_live_events%rowtype; prior public.frog_live_checkins%rowtype; at_time timestamptz:=clock_timestamp();
begin
 if p_uid is null or char_length(p_uid) not between 1 and 128 or p_name is null or char_length(trim(p_name)) not between 1 and 80 or p_consent is distinct from true then
  return jsonb_build_object('error','Invalid check-in','code','invalid');
 end if;
 select * into e from public.frog_live_events where id=p_event_id for update;
 if not found then return jsonb_build_object('error','Show not found','code','not_found');end if;
 select * into prior from public.frog_live_checkins where event_id=p_event_id and uid=p_uid;
 if found then return jsonb_build_object('checked_in',true,'event_id',p_event_id,'created_at',prior.created_at);end if;
 if e.status<>'published' or not e.checkin_enabled or at_time<e.opens_at or at_time>=e.closes_at then
  return jsonb_build_object('error','Check-in is closed for this show.','code','closed');
 end if;
 insert into public.frog_live_checkins(event_id,uid,display_name,contact_consent,created_at)
 values(p_event_id,p_uid,trim(p_name),true,at_time);
 return jsonb_build_object('checked_in',true,'event_id',p_event_id,'created_at',at_time);
end;
$$;

create function public.frog_live_manage_event(p_action text,p_id uuid,p_data jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare e public.frog_live_events%rowtype;
begin
 select * into e from public.frog_live_events where id=p_id for update;
 if p_action='save' then
  insert into public.frog_live_events(id,title,venue,location,starts_at,opens_at,closes_at)
  values(p_id,p_data->>'title',p_data->>'venue',p_data->>'location',(p_data->>'starts_at')::timestamptz,(p_data->>'opens_at')::timestamptz,(p_data->>'closes_at')::timestamptz)
  on conflict(id) do update set title=excluded.title,venue=excluded.venue,location=excluded.location,starts_at=excluded.starts_at,opens_at=excluded.opens_at,closes_at=excluded.closes_at,updated_at=clock_timestamp()
  returning * into e;
  return jsonb_build_object('saved',true,'event',to_jsonb(e));
 end if;
 if not found then return jsonb_build_object('error','Show not found','code','not_found');end if;
 if p_action='delete' then
  delete from public.frog_live_events where id=p_id;
  return jsonb_build_object('deleted',true);
 elsif p_action='publish' then
  if e.closes_at<=clock_timestamp() then return jsonb_build_object('error','Update the dates before publishing a past show.','code','invalid');end if;
  update public.frog_live_events set status='published',updated_at=clock_timestamp() where id=p_id returning * into e;
 elsif p_action in ('unpublish','cancel') then
  update public.frog_live_events set status=case when p_action='cancel' then 'cancelled' else 'draft' end,checkin_enabled=false,updated_at=clock_timestamp() where id=p_id returning * into e;
 elsif p_action in ('open','close') then
  if p_action='open' and (e.status<>'published' or e.closes_at<=clock_timestamp()) then return jsonb_build_object('error','Publish a current or upcoming show before enabling check-in.','code','invalid');end if;
  update public.frog_live_events set checkin_enabled=(p_action='open'),updated_at=clock_timestamp() where id=p_id returning * into e;
 else return jsonb_build_object('error','Unknown show action','code','invalid');
 end if;
 return jsonb_build_object('updated',true,'event',to_jsonb(e));
end;
$$;

create function public.frog_live_owner_events()
returns jsonb language sql stable security invoker set search_path=public,pg_temp as $$
 select coalesce(jsonb_agg(to_jsonb(e)||jsonb_build_object('checkin_count',(select count(*) from public.frog_live_checkins c where c.event_id=e.id)) order by e.starts_at desc,e.id),'[]'::jsonb)
 from (select * from public.frog_live_events order by starts_at desc,id limit 100) e;
$$;

create function public.frog_live_attendance(p_event_id uuid,p_offset integer default 0)
returns jsonb language sql stable security invoker set search_path=public,pg_temp as $$
 select jsonb_build_object('event',to_jsonb(e),'total',(select count(*) from public.frog_live_checkins where event_id=e.id),
  'checkins',(select coalesce(jsonb_agg(to_jsonb(c) order by c.created_at,c.uid),'[]'::jsonb) from
   (select uid,display_name,created_at from public.frog_live_checkins where event_id=e.id order by created_at,uid limit 100 offset greatest(0,p_offset)) c))
 from public.frog_live_events e where e.id=p_event_id;
$$;

revoke all on function public.frog_live_check_in(uuid,text,text,boolean),public.frog_live_manage_event(text,uuid,jsonb),public.frog_live_owner_events(),public.frog_live_attendance(uuid,integer) from public,anon,authenticated;
grant execute on function public.frog_live_check_in(uuid,text,text,boolean),public.frog_live_manage_event(text,uuid,jsonb),public.frog_live_owner_events(),public.frog_live_attendance(uuid,integer) to service_role;
