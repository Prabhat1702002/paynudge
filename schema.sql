-- =====================================================================
-- PayNudge database schema (Supabase / PostgreSQL 15+)
-- Run once in the Supabase SQL Editor. Safe to re-run.
--
-- Security model
--   * Signed-in users can only see and change their own rows (RLS).
--   * Reminder bookkeeping (nudge_count, last_nudged_at, send log, rate
--     limits) can only be written by the server using the secret key.
--   * Explicit GRANTs are included, because Supabase no longer exposes new
--     public tables to the Data API automatically.
-- =====================================================================

-- ---------- invoices -------------------------------------------------
create table if not exists public.invoices (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_name     text not null check (char_length(btrim(client_name)) between 1 and 120),
  client_email    text not null check (
                    char_length(client_email) <= 254
                    and client_email ~ '^[^@[:space:],;<>]+@[^@[:space:],;<>]+\.[^@[:space:],;<>]+$'
                  ),
  invoice_number  text not null check (char_length(btrim(invoice_number)) between 1 and 60),
  amount          numeric(14, 2) not null check (amount > 0),
  currency        text not null default 'USD' check (currency in ('USD', 'INR')),
  issued_date     date not null default current_date,
  due_date        date not null,
  status          text not null default 'pending' check (status in ('pending', 'overdue', 'paid')),
  paid_at         timestamptz,
  nudge_count     int not null default 0 check (nudge_count >= 0),
  last_nudged_at  timestamptz,
  last_attempt_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint invoices_user_number_key unique (user_id, invoice_number)
);

create index if not exists invoices_user_created_idx
  on public.invoices (user_id, created_at desc);
create index if not exists invoices_unpaid_queue_idx
  on public.invoices (last_attempt_at asc nulls first, due_date)
  where status <> 'paid';

-- ---------- send log / outbox ----------------------------------------
-- A row is written BEFORE an email leaves, holding the exact payload. If the
-- server dies mid-send, the retry reuses the same payload and idempotency key.
create table if not exists public.nudge_events (
  id                  uuid primary key default gen_random_uuid(),
  invoice_id          uuid references public.invoices (id) on delete set null,
  user_id             uuid not null references auth.users (id) on delete cascade,
  nudge_number        int not null,
  source              text not null check (source in ('manual', 'cron')),
  status              text not null default 'sending'
                      check (status in ('sending', 'sent', 'failed', 'unconfirmed', 'cancelled')),
  to_email            text not null,
  from_email          text not null,
  reply_to            text,
  subject             text not null check (char_length(subject) between 1 and 200),
  body                text not null check (char_length(body) between 1 and 5000),
  provider_message_id text,
  error               text,
  created_at          timestamptz not null default now(),
  sent_at             timestamptz
);

create unique index if not exists nudge_events_one_in_flight_idx
  on public.nudge_events (invoice_id) where status = 'sending';
create index if not exists nudge_events_user_created_idx
  on public.nudge_events (user_id, created_at desc);

-- ---------- AI usage counter -----------------------------------------
create table if not exists public.generation_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  count   int not null default 0,
  primary key (user_id, day)
);

-- ---------- invoice trigger ------------------------------------------
create or replace function public.invoices_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.issued_date := least(new.issued_date, new.due_date);
  if new.status = 'paid' then
    new.paid_at := coalesce(new.paid_at, now());
  else
    new.paid_at := null;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists invoices_before_write on public.invoices;
create trigger invoices_before_write
  before insert or update on public.invoices
  for each row execute function public.invoices_before_write();

-- ---------- row level security ---------------------------------------
alter table public.invoices         enable row level security;
alter table public.nudge_events     enable row level security;
alter table public.generation_usage enable row level security;

drop policy if exists "invoices: read own"   on public.invoices;
drop policy if exists "invoices: insert own" on public.invoices;
drop policy if exists "invoices: update own" on public.invoices;
drop policy if exists "invoices: delete own" on public.invoices;
drop policy if exists "nudge_events: read own" on public.nudge_events;

create policy "invoices: read own" on public.invoices
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "invoices: insert own" on public.invoices
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "invoices: update own" on public.invoices
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "invoices: delete own" on public.invoices
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "nudge_events: read own" on public.nudge_events
  for select to authenticated using ((select auth.uid()) = user_id);
-- generation_usage deliberately has no policies: server only.

-- ---------- table privileges -----------------------------------------
revoke all on public.invoices, public.nudge_events, public.generation_usage
  from anon, authenticated;

grant select, delete on public.invoices to authenticated;
grant insert (user_id, client_name, client_email, invoice_number, amount,
              currency, issued_date, due_date, status)
  on public.invoices to authenticated;
grant update (client_name, client_email, invoice_number, amount,
              currency, issued_date, due_date, status)
  on public.invoices to authenticated;

grant select on public.nudge_events to authenticated;

grant select, insert, update, delete
  on public.invoices, public.nudge_events, public.generation_usage
  to service_role;

-- =====================================================================
-- Server-only functions (called with the secret key)
-- =====================================================================

-- Atomically checks that a reminder may be sent and records it as in flight.
create or replace function public.begin_nudge(
  p_invoice_id      uuid,
  p_user_id         uuid,
  p_source          text,
  p_from            text,
  p_reply_to        text,
  p_subject         text,
  p_body            text,
  p_min_gap_seconds int,
  p_daily_limit     int,
  p_expected_count  int,
  p_max_nudges      int  default null,
  p_due_before      date default null
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  inv public.invoices%rowtype;
  ev  public.nudge_events%rowtype;
begin
  select * into inv from public.invoices
   where id = p_invoice_id and user_id = p_user_id
   for update;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  if inv.status = 'paid' then
    return jsonb_build_object('ok', false, 'reason', 'paid');
  end if;
  if exists (select 1 from public.nudge_events e
              where e.invoice_id = inv.id and e.status = 'sending') then
    return jsonb_build_object('ok', false, 'reason', 'in_progress');
  end if;
  if inv.nudge_count <> p_expected_count then
    return jsonb_build_object('ok', false, 'reason', 'stale_draft');
  end if;
  if p_due_before is not null and inv.due_date >= p_due_before then
    return jsonb_build_object('ok', false, 'reason', 'not_due');
  end if;
  if p_max_nudges is not null and inv.nudge_count >= p_max_nudges then
    return jsonb_build_object('ok', false, 'reason', 'max_reached');
  end if;
  if inv.last_nudged_at > now() - make_interval(secs => p_min_gap_seconds) then
    return jsonb_build_object('ok', false, 'reason', 'cooldown');
  end if;

  -- Serialise per user so parallel requests cannot overshoot the daily cap.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  if (select count(*) from public.nudge_events e
       where e.user_id = p_user_id
         and e.created_at > now() - interval '24 hours'
         and e.status in ('sending', 'sent', 'unconfirmed')) >= p_daily_limit then
    return jsonb_build_object('ok', false, 'reason', 'daily_limit');
  end if;

  insert into public.nudge_events
    (invoice_id, user_id, nudge_number, source, to_email, from_email, reply_to, subject, body)
  values
    (inv.id, inv.user_id, inv.nudge_count + 1, p_source, inv.client_email,
     p_from, p_reply_to, p_subject, p_body)
  returning * into ev;

  return jsonb_build_object('ok', true, 'event', to_jsonb(ev));
end;
$$;

-- Marks an in-flight reminder as delivered and advances the invoice. Idempotent.
create or replace function public.complete_nudge(
  p_event_id   uuid,
  p_message_id text,
  p_status     text default 'sent'
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  ev public.nudge_events%rowtype;
begin
  update public.nudge_events
     set status = p_status,
         provider_message_id = p_message_id,
         sent_at = case when p_status = 'sent' then now() end
   where id = p_event_id and status = 'sending'
  returning * into ev;

  if not found then
    return false;
  end if;

  update public.invoices
     set nudge_count = nudge_count + 1,
         last_nudged_at = case when p_status = 'sent' then now() else ev.created_at end
   where id = ev.invoice_id;

  return true;
end;
$$;

-- Closes an in-flight reminder that did not go out.
create or replace function public.close_nudge(p_event_id uuid, p_status text, p_error text)
returns void
language sql
set search_path = ''
as $$
  update public.nudge_events
     set status = p_status, error = left(p_error, 500)
   where id = p_event_id and status = 'sending';
$$;

create or replace function public.stale_nudges(
  p_older_than_seconds int,
  p_invoice_id uuid default null
)
returns setof jsonb
language sql
stable
set search_path = ''
as $$
  select to_jsonb(e) || jsonb_build_object('invoice_status', i.status)
    from public.nudge_events e
    left join public.invoices i on i.id = e.invoice_id
   where e.status = 'sending'
     and e.created_at < now() - make_interval(secs => p_older_than_seconds)
     and (p_invoice_id is null or e.invoice_id = p_invoice_id)
   order by e.created_at
   limit 50;
$$;

create or replace function public.refresh_overdue(p_today date)
returns void
language sql
set search_path = ''
as $$
  update public.invoices set status = 'overdue'
   where status = 'pending' and due_date < p_today;
$$;

-- Unpaid, past due, not nudged recently, sequence not finished.
create or replace function public.cron_candidates(
  p_today      date,
  p_cutoff     timestamptz,
  p_max_nudges int,
  p_limit      int
)
returns setof public.invoices
language sql
stable
set search_path = ''
as $$
  select i.* from public.invoices i
   where i.status <> 'paid'
     and i.due_date < p_today
     and (i.last_nudged_at is null or i.last_nudged_at < p_cutoff)
     and i.nudge_count < p_max_nudges
     and not exists (select 1 from public.nudge_events e
                      where e.invoice_id = i.id and e.status = 'sending')
   order by i.last_attempt_at asc nulls first, i.due_date asc
   limit p_limit;
$$;

create or replace function public.touch_attempt(p_invoice_id uuid)
returns void
language sql
set search_path = ''
as $$
  update public.invoices set last_attempt_at = now() where id = p_invoice_id;
$$;

-- Returns false once the user has used up today's AI generations.
create or replace function public.consume_generation(p_user_id uuid, p_day date, p_limit int)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  insert into public.generation_usage as u (user_id, day, count)
  values (p_user_id, p_day, 1)
  on conflict (user_id, day)
  do update set count = u.count + 1 where u.count < p_limit;
  return found;
end;
$$;

-- Functions are executable by everyone by default in Postgres. Lock them down.
do $$
declare
  fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.proname in ('begin_nudge', 'complete_nudge', 'close_nudge', 'stale_nudges',
                         'refresh_overdue', 'cron_candidates', 'touch_attempt',
                         'consume_generation')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
    execute format('grant execute on function %s to service_role', fn);
  end loop;
end;
$$;
