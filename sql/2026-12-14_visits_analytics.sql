-- 14 Dec 2026: visitor records (one row per visit) for improving the website.
-- Stored: page, referrer, IP, country, city (from the request headers), device and browser details, time on page, buttons pressed, errors.
-- The table cannot be read or written directly by the website visitors; only the functions below can.

create table if not exists public.visits (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  visitor text,          -- random number kept in the visitor's own browser, no name or Gmail
  session text,
  path text,
  referrer text,
  utm text,
  ip text,
  country text,
  region text,
  city text,
  ua text,
  browser text,
  browser_ver text,
  os text,
  os_ver text,
  model text,
  device_type text,
  screen text,
  viewport text,
  lang text,
  tz text,
  net text,
  theme text,
  text_size text,
  is_return boolean,
  is_bot boolean not null default false,
  seconds integer,
  scroll integer,
  events jsonb
);
create index if not exists visits_created_idx on public.visits (created_at desc);
create index if not exists visits_path_idx on public.visits (path);
alter table public.visits enable row level security;
revoke all on public.visits from anon, authenticated;
revoke all on sequence public.visits_id_seq from anon, authenticated;

create or replace function public.track_visit(p jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare h jsonb; ipv text; cc text; rg text; ct text; rid bigint;
begin
  begin h := coalesce(nullif(current_setting('request.headers', true), '')::jsonb, '{}'::jsonb);
  exception when others then h := '{}'::jsonb; end;
  ipv := nullif(trim(split_part(coalesce(h->>'x-forwarded-for', h->>'cf-connecting-ip', ''), ',', 1)), '');
  cc := left(h->>'cf-ipcountry', 8);
  rg := left(h->>'cf-region', 80);
  ct := left(h->>'cf-ipcity', 80);
  if not public._rate_hit('visit:' || coalesce(ipv, 'none'), 120, 600) then return null; end if;
  insert into public.visits (visitor, session, path, referrer, utm, ip, country, region, city, ua, browser, browser_ver, os, os_ver, model,
      device_type, screen, viewport, lang, tz, net, theme, text_size, is_return, is_bot)
  values (left(p->>'v', 40), left(p->>'s', 40), left(p->>'path', 300), left(p->>'ref', 300), left(p->>'utm', 200), ipv, cc, rg, ct,
      left(p->>'ua', 400), left(p->>'br', 40), left(p->>'brv', 40), left(p->>'os', 40), left(p->>'osv', 40), left(p->>'model', 80),
      left(p->>'dev', 20), left(p->>'scr', 20), left(p->>'vp', 20), left(p->>'lang', 20), left(p->>'tz', 60), left(p->>'net', 20),
      left(p->>'theme', 20), left(p->>'ts', 20), (p->>'ret')::boolean, coalesce((p->>'bot')::boolean, false))
  returning id into rid;
  return rid;
exception when others then return null;
end $$;

create or replace function public.track_visit_end(p_id bigint, p_visitor text, p_seconds integer, p_scroll integer, p_events jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.visits set seconds = least(greatest(coalesce(p_seconds, 0), 0), 86400), scroll = least(greatest(coalesce(p_scroll, 0), 0), 100),
         events = case when p_events is not null and jsonb_typeof(p_events) = 'array' and length(p_events::text) < 6000 then p_events else null end
   where id = p_id and visitor = left(p_visitor, 40) and created_at > now() - interval '1 day';
exception when others then null;
end $$;

-- Owner only: summary of the last N days
create or replace function public.admin_visits_summary(p_days integer default 7)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a public.admins; d integer := least(greatest(coalesce(p_days, 7), 1), 3650); r jsonb;
begin
  select * into a from public._admin_row();
  if a.email is null or a.role <> 'owner' then raise exception 'not allowed'; end if;
  with v as (select * from public.visits where created_at > now() - make_interval(days => d) and not is_bot)
  select jsonb_build_object(
    'days', d,
    'visits', (select count(*) from v),
    'visitors', (select count(distinct visitor) from v),
    'returning', (select count(*) from v where is_return),
    'bots', (select count(*) from public.visits where created_at > now() - make_interval(days => d) and is_bot),
    'avg_seconds', (select coalesce(round(avg(seconds)), 0) from v where seconds is not null),
    'by_day', (select coalesce(jsonb_agg(x order by x.day desc), '[]') from (select to_char(created_at at time zone 'Asia/Karachi', 'YYYY-MM-DD') as day, count(*) visits, count(distinct visitor) visitors from v group by 1) x),
    'pages', (select coalesce(jsonb_agg(x), '[]') from (select path as name, count(*) n from v group by 1 order by 2 desc limit 15) x),
    'countries', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(country, 'unknown') as name, count(*) n from v group by 1 order by 2 desc limit 15) x),
    'cities', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(city, 'unknown') || ', ' || coalesce(country, '') as name, count(*) n from v group by 1 order by 2 desc limit 15) x),
    'browsers', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(browser, 'unknown') || ' ' || coalesce(browser_ver, '') as name, count(*) n from v group by 1 order by 2 desc limit 12) x),
    'systems', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(os, 'unknown') || ' ' || coalesce(os_ver, '') as name, count(*) n from v group by 1 order by 2 desc limit 12) x),
    'models', (select coalesce(jsonb_agg(x), '[]') from (select model as name, count(*) n from v where model is not null and model <> '' group by 1 order by 2 desc limit 12) x),
    'referrers', (select coalesce(jsonb_agg(x), '[]') from (select coalesce(nullif(referrer, ''), 'direct') as name, count(*) n from v group by 1 order by 2 desc limit 12) x),
    'buttons', (select coalesce(jsonb_agg(x), '[]') from (select e->>'l' as name, count(*) n from v, jsonb_array_elements(coalesce(events, '[]')) e where e->>'k' = 'click' group by 1 order by 2 desc limit 12) x),
    'errors', (select coalesce(jsonb_agg(x), '[]') from (select e->>'l' as name, count(*) n from v, jsonb_array_elements(coalesce(events, '[]')) e where e->>'k' = 'error' group by 1 order by 2 desc limit 12) x)
  ) into r;
  return r;
end $$;

-- Owner only: the latest visits, one per line
create or replace function public.admin_visits_recent(p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a public.admins; r jsonb;
begin
  select * into a from public._admin_row();
  if a.email is null or a.role <> 'owner' then raise exception 'not allowed'; end if;
  select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (
    select created_at, path, ip, country, city, browser, browser_ver, os, os_ver, model, device_type, referrer, seconds, scroll, is_return, is_bot
      from public.visits order by id desc limit least(greatest(coalesce(p_limit, 50), 1), 200)) x;
  return r;
end $$;

revoke all on function public.track_visit(jsonb) from public;
revoke all on function public.track_visit_end(bigint, text, integer, integer, jsonb) from public;
revoke all on function public.admin_visits_summary(integer) from public;
revoke all on function public.admin_visits_recent(integer) from public;
grant execute on function public.track_visit(jsonb) to anon, authenticated;
grant execute on function public.track_visit_end(bigint, text, integer, integer, jsonb) to anon, authenticated;
grant execute on function public.admin_visits_summary(integer) to authenticated;
grant execute on function public.admin_visits_recent(integer) to authenticated;

-- later the same day, after the first real visits:
revoke execute on function public.admin_visits_summary(integer) from anon;
revoke execute on function public.admin_visits_recent(integer) from anon;
-- track_visit also marks Google's crawler (IP 66.249.*) as a robot; track_visit_end accepts repeated updates (see the functions in the database).
