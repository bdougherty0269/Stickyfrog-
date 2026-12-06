-- Evaluate the closing time after acquiring the event row lock.
-- A request waiting for an owner edit cannot reuse an earlier open-window time.
create or replace function public.frog_live_check_in(p_event_id uuid,p_uid text,p_name text,p_consent boolean)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare e public.frog_live_events%rowtype; prior public.frog_live_checkins%rowtype; at_time timestamptz;
begin
 if p_uid is null or char_length(p_uid) not between 1 and 128 or p_name is null or char_length(trim(p_name)) not between 1 and 80 or p_consent is distinct from true then
  return jsonb_build_object('error','Invalid check-in','code','invalid');
 end if;
 select * into e from public.frog_live_events where id=p_event_id for update;
 if not found then return jsonb_build_object('error','Show not found','code','not_found');end if;
 select * into prior from public.frog_live_checkins where event_id=p_event_id and uid=p_uid;
 if found then return jsonb_build_object('checked_in',true,'event_id',p_event_id,'created_at',prior.created_at);end if;
 at_time:=clock_timestamp();
 if e.status<>'published' or not e.checkin_enabled or at_time<e.opens_at or at_time>=e.closes_at then
  return jsonb_build_object('error','Check-in is closed for this show.','code','closed');
 end if;
 insert into public.frog_live_checkins(event_id,uid,display_name,contact_consent,created_at)
 values(p_event_id,p_uid,trim(p_name),true,at_time);
 return jsonb_build_object('checked_in',true,'event_id',p_event_id,'created_at',at_time);
end;
$$;

