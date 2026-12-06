-- Firebase identities are verified by the Edge Function. No direct client access.
create table public.frog_drop_fans (
 uid text primary key check (uid ~ '^[A-Za-z0-9_-]{1,128}$'),
 display_name text not null check (char_length(trim(display_name)) between 1 and 80),
 joined_at timestamptz not null default clock_timestamp()
);
create table public.frog_drops (
 id uuid primary key,
 recipient_uid text not null check (recipient_uid ~ '^[A-Za-z0-9_-]{1,128}$'),
 recipient_name text not null check (char_length(trim(recipient_name)) between 1 and 80),
 title text not null check (char_length(trim(title)) between 1 and 120),
 details text not null default '' check (char_length(details)<=1000),
 reward_type text not null check (reward_type in ('merch','experience','other')),
 event_id uuid,
 event_title text not null default '',
 stage_only boolean not null default false check (not stage_only or event_id is not null),
 opens_at timestamptz not null,
 closes_at timestamptz not null check (closes_at>opens_at),
 status text not null default 'draft' check (status in ('draft','pending','claimed','fulfilled','cancelled')),
 issued_at timestamptz,
 claimed_at timestamptz,
 fulfilled_at timestamptz,
 cancelled_at timestamptz,
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
create index frog_drops_recipient_idx on public.frog_drops(recipient_uid,created_at desc,id);
create index frog_drops_status_idx on public.frog_drops(status,created_at desc,id);
alter table public.frog_drop_fans enable row level security;
alter table public.frog_drops enable row level security;
revoke all on public.frog_drop_fans,public.frog_drops from public,anon,authenticated;
grant select,insert,update,delete on public.frog_drop_fans,public.frog_drops to service_role;

create function public.frog_drop_save(p_id uuid,p_actor_uid text,p_data jsonb)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare d public.frog_drops%rowtype; e public.frog_live_events%rowtype; at_time timestamptz;
begin
 if p_actor_uid is distinct from '2V2DxbSincUBocSmgZHndQIHXd82' then return jsonb_build_object('error','Owner access required','code','forbidden');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 select * into d from public.frog_drops where id=p_id for update;
 if found and d.status<>'draft' then return jsonb_build_object('error','Issued rewards cannot be edited. Cancel this drop and create a new one.','code','conflict');end if;
 at_time:=clock_timestamp();
 if (p_data->>'closes_at')::timestamptz<=at_time or (p_data->>'closes_at')::timestamptz<=(p_data->>'opens_at')::timestamptz then return jsonb_build_object('error','Choose a future claim deadline after the opening time.','code','invalid');end if;
 if p_data->>'event_id' is not null then
  select * into e from public.frog_live_events where id=(p_data->>'event_id')::uuid for share;
  if not found or e.status='cancelled' then return jsonb_build_object('error','Choose an existing, uncancelled show.','code','invalid');end if;
  if not exists(select 1 from public.frog_live_checkins where event_id=e.id and uid=p_data->>'recipient_uid') then return jsonb_build_object('error','This fan is not checked in at the selected show.','code','attendance');end if;
 end if;
 insert into public.frog_drops(id,recipient_uid,recipient_name,title,details,reward_type,event_id,event_title,stage_only,opens_at,closes_at)
 values(p_id,p_data->>'recipient_uid',p_data->>'recipient_name',p_data->>'title',p_data->>'details',p_data->>'reward_type',(p_data->>'event_id')::uuid,coalesce(e.title,''),(p_data->>'stage_only')::boolean,(p_data->>'opens_at')::timestamptz,(p_data->>'closes_at')::timestamptz)
 on conflict(id) do update set recipient_uid=excluded.recipient_uid,recipient_name=excluded.recipient_name,title=excluded.title,details=excluded.details,reward_type=excluded.reward_type,event_id=excluded.event_id,event_title=excluded.event_title,stage_only=excluded.stage_only,opens_at=excluded.opens_at,closes_at=excluded.closes_at,updated_at=at_time
 returning * into d;
 return jsonb_build_object('ok',true,'drop',to_jsonb(d));
end;
$$;

create function public.frog_drop_transition(p_action text,p_id uuid,p_actor_uid text,p_confirm_delivered boolean default false,p_confirm_attendance boolean default false)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare d public.frog_drops%rowtype; e public.frog_live_events%rowtype; at_time timestamptz;
begin
 if p_action not in ('issue','cancel','claim','fulfill') then return jsonb_build_object('error','Invalid action','code','invalid');end if;
 if p_action<>'claim' and p_actor_uid is distinct from '2V2DxbSincUBocSmgZHndQIHXd82' then return jsonb_build_object('error','Owner access required','code','forbidden');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 select * into d from public.frog_drops where id=p_id for update;
 if not found or (p_action='claim' and (d.recipient_uid is distinct from p_actor_uid or d.status='draft')) then return jsonb_build_object('error','Reward not found','code','not_found');end if;
 -- Serialize attendance-dependent actions with show deletion and check-in removal.
 if d.event_id is not null and (p_action='issue' or d.stage_only and p_action in ('claim','fulfill')) then
  select * into e from public.frog_live_events where id=d.event_id for share;
  if not found or e.status='cancelled' then return jsonb_build_object('error','The reward’s show is unavailable or cancelled.','code','attendance');end if;
  perform 1 from public.frog_live_checkins where event_id=d.event_id and uid=d.recipient_uid for share;
  if not found then return jsonb_build_object('error','The recipient must be checked in at this show.','code','attendance');end if;
 end if;
 at_time:=clock_timestamp();
 if p_action='issue' then
  if d.status='pending' then return jsonb_build_object('ok',true,'drop',to_jsonb(d));end if;
  if d.status<>'draft' or d.closes_at<=at_time then return jsonb_build_object('error','Only a draft with a future deadline can be issued.','code','conflict');end if;
  update public.frog_drops set status='pending',issued_at=at_time,updated_at=at_time where id=p_id returning * into d;
 elsif p_action='cancel' then
  if d.status='fulfilled' then return jsonb_build_object('error','A handed-over reward cannot be cancelled.','code','conflict');end if;
  if d.status<>'cancelled' then update public.frog_drops set status='cancelled',cancelled_at=at_time,updated_at=at_time where id=p_id returning * into d;end if;
 elsif p_action='claim' then
  if d.status in ('claimed','fulfilled') then return jsonb_build_object('ok',true,'drop',to_jsonb(d));end if;
  if d.status<>'pending' or at_time<d.opens_at or at_time>=d.closes_at then return jsonb_build_object('error','This reward is outside its claim window or is no longer available.','code','closed');end if;
  update public.frog_drops set status='claimed',claimed_at=at_time,updated_at=at_time where id=p_id returning * into d;
 elsif p_action='fulfill' then
  if p_confirm_delivered is distinct from true or d.stage_only and p_confirm_attendance is distinct from true then return jsonb_build_object('error','Confirm the handover and any required in-person attendance.','code','confirmation');end if;
  if d.status='fulfilled' then return jsonb_build_object('ok',true,'drop',to_jsonb(d));end if;
  if d.status not in ('pending','claimed') or d.status='pending' and (at_time<d.opens_at or at_time>=d.closes_at) then return jsonb_build_object('error','This reward cannot be marked handed over in its current state.','code','conflict');end if;
  update public.frog_drops set status='fulfilled',fulfilled_at=at_time,updated_at=at_time where id=p_id returning * into d;
 end if;
 return jsonb_build_object('ok',true,'drop',to_jsonb(d));
end;
$$;

create function public.frog_drop_list(p_uid text,p_owner boolean default false,p_status text default 'all',p_offset integer default 0)
returns jsonb language plpgsql stable security invoker set search_path=public,pg_temp as $$
declare result jsonb;
begin
 if p_owner and p_uid is distinct from '2V2DxbSincUBocSmgZHndQIHXd82' then raise exception 'Owner access required';end if;
 with visible as (
  select d.*,case when status='pending' and closes_at<=statement_timestamp() then 'expired' when status='pending' and opens_at>statement_timestamp() then 'scheduled' else status end as effective_status
  from public.frog_drops d where p_owner or recipient_uid=p_uid and status<>'draft' and issued_at is not null
 ), filtered as (select * from visible where p_status='all' or effective_status=p_status),
 page as (select * from filtered order by created_at desc,id limit 100 offset greatest(0,p_offset))
 select jsonb_build_object('total',(select count(*) from filtered),'drops',coalesce((select jsonb_agg(to_jsonb(p) order by created_at desc,id) from page p),'[]'::jsonb)) into result;
 return result;
end;
$$;

create function public.frog_drop_candidates(p_event_id uuid default null,p_offset integer default 0)
returns jsonb language sql stable security invoker set search_path=public,pg_temp as $$
 with entries as (
  select uid,display_name,joined_at as at_time from public.frog_drop_fans where p_event_id is null
  union all select uid,display_name,created_at from public.frog_live_checkins where p_event_id is null or event_id=p_event_id
 ), fans as (select distinct on(uid) uid,display_name from entries order by uid,at_time desc),
 page as (select * from fans order by lower(display_name),uid limit 100 offset greatest(0,p_offset))
 select jsonb_build_object('total',(select count(*) from fans),'fans',coalesce((select jsonb_agg(to_jsonb(p) order by lower(display_name),uid) from page p),'[]'::jsonb));
$$;

revoke all on function public.frog_drop_save(uuid,text,jsonb),public.frog_drop_transition(text,uuid,text,boolean,boolean),public.frog_drop_list(text,boolean,text,integer),public.frog_drop_candidates(uuid,integer) from public,anon,authenticated;
grant execute on function public.frog_drop_save(uuid,text,jsonb),public.frog_drop_transition(text,uuid,text,boolean,boolean),public.frog_drop_list(text,boolean,text,integer),public.frog_drop_candidates(uuid,integer) to service_role;
