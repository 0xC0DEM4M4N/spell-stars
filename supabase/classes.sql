-- STARTLING SPELLING classes: run once in the Supabase SQL editor, after
-- schema.sql. DON'T RUN THIS until the data protection checks are done: it is
-- what lets children's names be stored online.
--
-- A class is an intake: the year the children started Reception, and which form.
-- It lasts from Reception to Year 6, and so does each child's card.
--
-- An account can read and change only its own classes. A child's device has no
-- account: it can call two functions, which swap the code on a join card for
-- that one card (first name, class, intake) and nothing else.

create table if not exists public.classes (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  intake      integer not null check (intake between 2015 and 2100),
  form        integer not null default 1 check (form between 1 and 99),
  created_at  timestamptz not null default now(),
  archived_at timestamptz,
  unique (owner, intake, form)
);
create index if not exists classes_owner on public.classes (owner);

create table if not exists public.class_spellers (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 24),
  code       text not null unique check (code ~ '^[BCDFGHJKMNPQRTVWXY346789]{9}$'),
  position   bigint generated always as identity,
  joined_at  timestamptz
);
create unique index if not exists class_spellers_name on public.class_spellers (class_id, lower(name));

alter table public.classes        enable row level security;
alter table public.class_spellers enable row level security;
revoke all on public.classes, public.class_spellers from anon;
grant select, insert, update, delete on public.classes, public.class_spellers to authenticated;

drop policy if exists "own classes" on public.classes;
create policy "own classes" on public.classes for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists "own spellers" on public.class_spellers;
create policy "own spellers" on public.class_spellers for all to authenticated
  using (exists (select 1 from public.classes c where c.id = class_id and c.owner = auth.uid()))
  with check (exists (select 1 from public.classes c where c.id = class_id and c.owner = auth.uid()));

-- At most 35 spellers in a class, and 30 classes in use for one account. An
-- archived class can be looked at, brought back or deleted, but not changed. Its
-- cards carry on working.
create or replace function public.class_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Moving a child checks the class they are leaving as well.
  if tg_op = 'UPDATE' and old.class_id <> new.class_id
     and (select archived_at from classes where id = old.class_id) is not null then
    raise exception 'class is archived';
  end if;
  -- A child using their card is not a change to the class.
  if tg_op = 'UPDATE' and (new.class_id, new.name, new.code) is not distinct from (old.class_id, old.name, old.code) then
    return new;
  end if;
  -- The lock makes two additions at once take turns.
  if (select archived_at from classes where id = new.class_id for update) is not null then
    raise exception 'class is archived';
  end if;
  if (select count(*) from class_spellers where class_id = new.class_id and id <> new.id) >= 35 then
    raise exception 'class is full';
  end if;
  return new;
end $$;
drop trigger if exists class_limit on public.class_spellers;
create trigger class_limit before insert or update on public.class_spellers
  for each row execute function public.class_limit();

create or replace function public.classes_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if old.archived_at is not null and new.archived_at is not null
       and (new.intake, new.form) is distinct from (old.intake, old.form) then
      raise exception 'class is archived';
    end if;
    if old.archived_at is null or new.archived_at is not null then return new; end if;
  end if;
  perform pg_advisory_xact_lock(hashtext(new.owner::text));
  if (select count(*) from classes where owner = new.owner and archived_at is null and id <> new.id) >= 30 then
    raise exception 'too many classes';
  end if;
  return new;
end $$;
drop trigger if exists classes_limit on public.classes;
create trigger classes_limit before insert or update on public.classes
  for each row execute function public.classes_limit();

-- For a child's device. Null when the code isn't on a card, so a wrong guess
-- learns nothing.
create or replace function public.class_card(p_code text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'name', s.name,
    'intake', c.intake,
    'class_name', case when c.form > 1 or exists (
        select 1 from classes o where o.owner = c.owner and o.intake = c.intake and o.id <> c.id)
      then c.intake || '/' || c.form else c.intake::text end)
  from class_spellers s join classes c on c.id = s.class_id
  where s.code = p_code
$$;

create or replace function public.join_class(p_code text) returns void
language sql security definer set search_path = public as $$
  update class_spellers set joined_at = coalesce(joined_at, now()) where code = p_code
$$;

revoke all on function public.class_card(text), public.join_class(text), public.class_limit(), public.classes_limit() from public;
grant execute on function public.class_card(text), public.join_class(text) to anon, authenticated;
