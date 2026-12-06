-- Private booking intake. Only the server service role can access these objects.
create table public.booking_requests (
  id uuid primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','contacted','archived')),
  contact_name text not null check (char_length(contact_name) between 1 and 80),
  email text not null check (char_length(email) between 3 and 254),
  phone text not null default '' check (char_length(phone) <= 40),
  venue text not null check (char_length(venue) between 1 and 120),
  location text not null check (char_length(location) between 1 and 200),
  event_date date not null,
  start_time text not null default '' check (start_time = '' or start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  performance_type text not null check (performance_type in ('Stickyfrog full band','Bare Bones acoustic duo','Open to either')),
  event_type text not null check (event_type in ('Club or bar','Private party','Festival or community event','Other')),
  budget text not null default '' check (char_length(budget) <= 80),
  details text not null default '' check (char_length(details) <= 2000),
  contact_consent boolean not null check (contact_consent),
  request_hash text not null check (request_hash ~ '^[0-9a-f]{64}$')
);
create index booking_requests_newest_idx on public.booking_requests (created_at desc, id desc);
create table public.booking_rate_limits (
  key text primary key,
  last_submitted_at timestamptz not null,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);
create index booking_rate_limits_cleanup_idx on public.booking_rate_limits (last_submitted_at);
alter table public.booking_requests enable row level security;
alter table public.booking_rate_limits enable row level security;
revoke all on public.booking_requests, public.booking_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on public.booking_requests, public.booking_rate_limits to service_role;

create function public.submit_booking_request(p_id uuid, p_data jsonb, p_email_key text, p_ip_key text, p_hash text)
returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  prior public.booking_requests%rowtype;
  rate public.booking_rate_limits%rowtype;
  k text;
  keys text[];
  wait_seconds integer;
  cooldown integer;
  window_seconds integer;
  maximum integer;
  at_time timestamptz := clock_timestamp();
begin
  if p_email_key !~ '^e:[0-9a-f]{64}$' or (p_ip_key <> '' and p_ip_key !~ '^i:[0-9a-f]{64}$') or p_hash !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('error','Invalid request','code','invalid');
  end if;
  -- Serialize this low-volume intake so parallel requests cannot bypass limits.
  perform pg_advisory_xact_lock(hashtextextended('stickyfrog-booking-intake',0));
  select * into prior from public.booking_requests where id = p_id;
  if found then
    if prior.request_hash = p_hash then return jsonb_build_object('received',true,'id',prior.id); end if;
    return jsonb_build_object('error','Request reference already used','code','conflict');
  end if;
  keys := array['g:booking',p_email_key];
  if p_ip_key <> '' then keys := array_append(keys,p_ip_key); end if;
  foreach k in array keys loop
    cooldown := case when k like 'e:%' then 60 when k like 'i:%' then 15 else 0 end;
    window_seconds := case when k like 'e:%' then 86400 else 3600 end;
    maximum := case when k like 'e:%' then 10 when k like 'i:%' then 30 else 100 end;
    select * into rate from public.booking_rate_limits where key=k;
    if found then
      wait_seconds := greatest(0,ceil(extract(epoch from (rate.last_submitted_at + make_interval(secs=>cooldown) - at_time)))::integer);
      if rate.window_started_at + make_interval(secs=>window_seconds) > at_time and rate.request_count >= maximum then
        wait_seconds := greatest(wait_seconds,ceil(extract(epoch from (rate.window_started_at + make_interval(secs=>window_seconds) - at_time)))::integer);
      end if;
      if wait_seconds > 0 then return jsonb_build_object('error','Please wait before sending another request','code','rate_limited','retryAfter',wait_seconds); end if;
    end if;
  end loop;
  insert into public.booking_requests(id,contact_name,email,phone,venue,location,event_date,start_time,performance_type,event_type,budget,details,contact_consent,request_hash)
  values(p_id,p_data->>'contactName',p_data->>'email',p_data->>'phone',p_data->>'venue',p_data->>'location',(p_data->>'eventDate')::date,p_data->>'startTime',p_data->>'performanceType',p_data->>'eventType',p_data->>'budget',p_data->>'details',(p_data->>'consent')::boolean,p_hash);
  foreach k in array keys loop
    window_seconds := case when k like 'e:%' then 86400 else 3600 end;
    insert into public.booking_rate_limits(key,last_submitted_at,window_started_at,request_count)
    values(k,at_time,at_time,1)
    on conflict(key) do update set
      last_submitted_at=at_time,
      window_started_at=case when booking_rate_limits.window_started_at + make_interval(secs=>window_seconds) <= at_time then at_time else booking_rate_limits.window_started_at end,
      request_count=case when booking_rate_limits.window_started_at + make_interval(secs=>window_seconds) <= at_time then 1 else booking_rate_limits.request_count+1 end;
  end loop;
  delete from public.booking_rate_limits where last_submitted_at < at_time - interval '2 days';
  return jsonb_build_object('received',true,'id',p_id);
end;
$$;
revoke all on function public.submit_booking_request(uuid,jsonb,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_booking_request(uuid,jsonb,text,text,text) to service_role;
