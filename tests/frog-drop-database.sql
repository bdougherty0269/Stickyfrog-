-- Integration checks. All synthetic rows are rolled back.
begin;
set local role service_role;
do $$
<<frog_drop_database>>
declare
 owner_uid text:='2V2DxbSincUBocSmgZHndQIHXd82';
 fan text:='dropTestFan'; other_fan text:='dropOtherFan';
 draft_id uuid:=gen_random_uuid(); drop_id uuid:=gen_random_uuid(); stage_id uuid:=gen_random_uuid(); event_id uuid:=gen_random_uuid();
 data jsonb; r jsonb; prior jsonb; at_time timestamptz:=clock_timestamp();
begin
 data:=jsonb_build_object('recipient_uid',fan,'recipient_name','APP TEST','title','APP TEST - not a real reward','details','Temporary database test','reward_type','merch','event_id',null,'stage_only',false,'opens_at',at_time-interval '1 hour','closes_at',at_time+interval '2 hours');
 r:=public.frog_drop_save(draft_id,other_fan,data);if r->>'code' is distinct from 'forbidden' then raise exception 'Owner guard';end if;
 r:=public.frog_drop_save(draft_id,owner_uid,data);if r->>'ok' is distinct from 'true' then raise exception 'Save draft: %',r;end if;
 r:=public.frog_drop_list(fan,false);if (r->>'total')::integer<>0 then raise exception 'Private draft exposed';end if;
 r:=public.frog_drop_transition('cancel',draft_id,owner_uid);
 r:=public.frog_drop_list(fan,false);if (r->>'total')::integer<>0 then raise exception 'Cancelled private draft exposed';end if;
 r:=public.frog_drop_save(drop_id,owner_uid,data);
 r:=public.frog_drop_transition('issue',drop_id,owner_uid);if r->'drop'->>'status' is distinct from 'pending' then raise exception 'Issue';end if;prior:=r;
 r:=public.frog_drop_transition('issue',drop_id,owner_uid);if (r->'drop'->>'issued_at') is distinct from (prior->'drop'->>'issued_at') then raise exception 'Issue retry changed receipt';end if;
 r:=public.frog_drop_list(other_fan,false);if (r->>'total')::integer<>0 then raise exception 'Wrong fan can list reward';end if;
 r:=public.frog_drop_transition('claim',drop_id,other_fan);if r->>'code' is distinct from 'not_found' then raise exception 'Wrong recipient claim';end if;
 r:=public.frog_drop_transition('claim',drop_id,fan);if r->'drop'->>'status' is distinct from 'claimed' then raise exception 'Claim';end if;prior:=r;
 r:=public.frog_drop_transition('claim',drop_id,fan);if (r->'drop'->>'claimed_at') is distinct from (prior->'drop'->>'claimed_at') then raise exception 'Claim retry changed receipt';end if;
 r:=public.frog_drop_save(drop_id,owner_uid,data);if r->>'code' is distinct from 'conflict' then raise exception 'Issued reward edit';end if;
 r:=public.frog_drop_transition('fulfill',drop_id,fan,true);if r->>'code' is distinct from 'forbidden' then raise exception 'Fan handover';end if;
 r:=public.frog_drop_transition('fulfill',drop_id,owner_uid,false);if r->>'code' is distinct from 'confirmation' then raise exception 'Unconfirmed handover';end if;
 -- A claimed reward can be handed over after its claim deadline.
 update public.frog_drops set opens_at=at_time-interval '2 hours',closes_at=at_time-interval '1 hour' where id=drop_id;
 r:=public.frog_drop_transition('fulfill',drop_id,owner_uid,true);if r->'drop'->>'status' is distinct from 'fulfilled' then raise exception 'Confirmed handover';end if;
 r:=public.frog_drop_transition('cancel',drop_id,owner_uid);if r->>'code' is distinct from 'conflict' then raise exception 'Fulfilled reward cancelled';end if;
 -- Scheduled and expired rewards are enforced by the server, not browser time.
 r:=public.frog_drop_save(stage_id,owner_uid,data||jsonb_build_object('opens_at',at_time+interval '1 hour'));
 r:=public.frog_drop_transition('issue',stage_id,owner_uid);
 r:=public.frog_drop_list(fan,false,'scheduled');if (r->>'total')::integer<>1 then raise exception 'Scheduled status';end if;
 r:=public.frog_drop_transition('claim',stage_id,fan);if r->>'code' is distinct from 'closed' then raise exception 'Early claim';end if;
 update public.frog_drops set opens_at=at_time-interval '2 hours',closes_at=at_time-interval '1 hour' where id=stage_id;
 r:=public.frog_drop_list(fan,false,'expired');if (r->>'total')::integer<>1 then raise exception 'Expired status';end if;
 r:=public.frog_drop_transition('claim',stage_id,fan);if r->>'code' is distinct from 'closed' then raise exception 'Late claim';end if;
 r:=public.frog_drop_transition('fulfill',stage_id,owner_uid,true);if r->>'code' is distinct from 'conflict' then raise exception 'Expired unclaimed handover';end if;
 r:=public.frog_drop_transition('cancel',stage_id,owner_uid);
 -- A show-linked reward cannot be issued or claimed without the required check-in.
 insert into public.frog_live_events(id,title,venue,starts_at,opens_at,closes_at,status,checkin_enabled)
 values(event_id,'APP TEST - temporary show','Test venue',at_time,at_time-interval '2 hours',at_time+interval '2 hours','published',true);
 stage_id:=gen_random_uuid();data:=data||jsonb_build_object('event_id',event_id,'stage_only',true);
 r:=public.frog_drop_save(stage_id,owner_uid,data);if r->>'code' is distinct from 'attendance' then raise exception 'Unchecked fan chosen';end if;
 insert into public.frog_live_checkins(event_id,uid,display_name,contact_consent) values(event_id,fan,'APP TEST',true);
 r:=public.frog_drop_save(stage_id,owner_uid,data);if r->>'ok' is distinct from 'true' then raise exception 'Stage draft: %',r;end if;
 r:=public.frog_drop_transition('issue',stage_id,owner_uid);if r->>'ok' is distinct from 'true' then raise exception 'Stage issue';end if;
 delete from public.frog_live_checkins c where c.event_id=frog_drop_database.event_id and c.uid=fan;
 r:=public.frog_drop_transition('claim',stage_id,fan);if r->>'code' is distinct from 'attendance' then raise exception 'Stage claim after undo';end if;
 insert into public.frog_live_checkins(event_id,uid,display_name,contact_consent) values(event_id,fan,'APP TEST',true);
 r:=public.frog_drop_transition('claim',stage_id,fan);
 r:=public.frog_drop_transition('fulfill',stage_id,owner_uid,true,false);if r->>'code' is distinct from 'confirmation' then raise exception 'Stage attendance not confirmed';end if;
 r:=public.frog_drop_transition('fulfill',stage_id,owner_uid,true,true);if r->'drop'->>'status' is distinct from 'fulfilled' then raise exception 'Stage handover';end if;
 -- Paginate the list and preserve exact totals.
 insert into public.frog_drops(id,recipient_uid,recipient_name,title,details,reward_type,opens_at,closes_at)
 select gen_random_uuid(),other_fan,'APP TEST','APP TEST pagination','','other',at_time,at_time+interval '1 hour' from generate_series(1,101);
 r:=public.frog_drop_list(owner_uid,true,'draft');if (r->>'total')::integer<101 or jsonb_array_length(r->'drops')<>100 then raise exception 'Owner page size/count';end if;
 r:=public.frog_drop_list(owner_uid,true,'draft',100);if jsonb_array_length(r->'drops')<1 then raise exception 'Next page';end if;
 r:=public.frog_drop_list(other_fan,false);if (r->>'total')::integer<>0 then raise exception 'Draft pagination leaked';end if;
 if has_table_privilege('anon','public.frog_drops','select') or has_table_privilege('authenticated','public.frog_drops','update') or has_table_privilege('anon','public.frog_drop_fans','select') then raise exception 'Private table grants';end if;
 if has_function_privilege('anon','public.frog_drop_transition(text,uuid,text,boolean,boolean)','execute') or has_function_privilege('authenticated','public.frog_drop_list(text,boolean,text,integer)','execute') then raise exception 'Private RPC grants';end if;
end;
$$;
select 'PASS: draft privacy, owner guard, recipient-only/idempotent claims, scheduled/expired windows, manual fulfillment, show attendance, pagination and private grants' as result;
rollback;
