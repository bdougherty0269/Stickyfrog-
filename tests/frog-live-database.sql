-- Execute as a privileged connection. Every synthetic row is rolled back.
begin;
set local role service_role;
do $$
declare
 eid uuid:=gen_random_uuid();
 start_time timestamptz:=clock_timestamp()-interval '30 minutes';
 payload jsonb;
 r jsonb;
 a jsonb;
begin
 payload:=jsonb_build_object('title','APP TEST - rollback only','venue','TEST - not an actual show',
  'location','Test','starts_at',start_time,'opens_at',start_time-interval '2 hours',
  'closes_at',start_time+interval '3 hours');
 r:=public.frog_live_manage_event('save',eid,payload);
 if r->'event'->>'status'<>'draft' or (r->'event'->>'checkin_enabled')::boolean then
  raise exception 'draft default failed';
 end if;
 r:=public.frog_live_check_in(eid,'synthetic-fan','APP TEST',true);
 if r->>'code'<>'closed' then raise exception 'draft check-in allowed'; end if;
 perform public.frog_live_manage_event('publish',eid);
 r:=public.frog_live_check_in(eid,'synthetic-fan','APP TEST',true);
 if r->>'code'<>'closed' then raise exception 'disabled check-in allowed'; end if;
 perform public.frog_live_manage_event('open',eid);
 r:=public.frog_live_check_in(eid,'synthetic-fan','APP TEST',true);
 if r->>'checked_in'<>'true' then raise exception 'valid check-in denied'; end if;
 r:=public.frog_live_check_in(eid,'synthetic-fan','APP TEST replay',true);
 if r->>'checked_in'<>'true' or (select count(*) from public.frog_live_checkins where event_id=eid)<>1 then
  raise exception 'duplicate not safe';
 end if;
 if (select display_name from public.frog_live_checkins where event_id=eid)<>'APP TEST' then
  raise exception 'replay changes name';
 end if;
 r:=public.frog_live_check_in(eid,'other-fan','APP TEST',false);
 if r->>'code'<>'invalid' then raise exception 'consent bypass'; end if;
 insert into public.frog_live_checkins(event_id,uid,display_name,contact_consent)
 select eid,'synthetic-fan-'||n,'APP TEST '||n,true from generate_series(1,100) n;
 a:=public.frog_live_attendance(eid,0);
 if (a->>'total')::int<>101 or jsonb_array_length(a->'checkins')<>100 then
  raise exception 'count/page1 wrong';
 end if;
 a:=public.frog_live_attendance(eid,100);
 if (a->>'total')::int<>101 or jsonb_array_length(a->'checkins')<>1 then
  raise exception 'page2 wrong';
 end if;
 if not exists(select 1 from jsonb_array_elements(public.frog_live_owner_events()) x
  where x->>'id'=eid::text and (x->>'checkin_count')::int=101) then
  raise exception 'owner count wrong';
 end if;
 perform public.frog_live_manage_event('close',eid);
 r:=public.frog_live_check_in(eid,'new-fan','APP TEST',true);
 if r->>'code'<>'closed' then raise exception 'close bypass'; end if;
 perform public.frog_live_manage_event('open',eid);
 update public.frog_live_events set starts_at=start_time-interval '3 hours',
  opens_at=start_time-interval '5 hours',closes_at=start_time-interval '1 hour'
 where id=eid;
 r:=public.frog_live_check_in(eid,'new-fan','APP TEST',true);
 if r->>'code'<>'closed' then raise exception 'end-time bypass'; end if;
 update public.frog_live_events set starts_at=start_time,opens_at=start_time-interval '2 hours',
  closes_at=start_time+interval '3 hours' where id=eid;
 perform public.frog_live_manage_event('cancel',eid);
 r:=public.frog_live_check_in(eid,'new-fan','APP TEST',true);
 if r->>'code'<>'closed' then raise exception 'cancel bypass'; end if;
 perform public.frog_live_manage_event('delete',eid);
 if exists(select 1 from public.frog_live_checkins where event_id=eid) then
  raise exception 'delete cascade failed';
 end if;
end;
$$;
rollback;
select 'PASS: private drafts, publish/open, duplicate-safe check-in, consent, 101 count, 100+1 pages, owner count, close/end-time/cancel blocking, cascade delete. All data rolled back.' as result;
