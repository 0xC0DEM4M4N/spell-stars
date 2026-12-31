-- STARTLING SPELLING classes: run once in the Supabase SQL editor, after
-- schema.sql. DON'T RUN THIS until the data protection checks are done: it is
-- what lets children's names be stored online.
--
-- A class is an intake: the year the children started Reception, and which form.
-- It lasts from Reception to Year 6, and so does each child's card.
--
-- The school owns its classes. An admin keeps a list of staff emails, and anyone
-- who signs in with an address on it can see the school's classes. Admins also
-- change the list, delete classes and delete the school.
--
-- BEFORE SWITCHING ON: in Supabase, Authentication, keep "Confirm email" turned
-- ON. The staff list trusts that whoever signs in really has that address.
--
-- A child's device has no account: it can call two functions, which swap the
-- code on a join card for that one card (first name, class, intake) and nothing
-- else.

create table if not exists public.schools (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);

create table if not exists public.school_staff (
  id         uuid primary key default gen_random_uuid(),
  school_id  uuid not null references public.schools (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  email      text not null check (email = lower(email) and email ~ '^[^[:space:]@]+@[^[:space:]@]+$' and char_length(email) <= 254),
  role       text not null default 'staff' check (role in ('admin', 'staff')),
  -- "4/1" is the first form in Year 4: a place in school, so it stays put when
  -- the classes move up in September.
  places     text[] not null default '{}' check (cardinality(places) <= 60),
  -- Filled in when they first sign in, so that closing an account tidies up.
  user_id    uuid references auth.users (id) on delete cascade,
  joined_at  timestamptz,
  created_at timestamptz not null default now(),
  unique (school_id, email)
);
create index if not exists school_staff_email on public.school_staff (email);

create table if not exists public.classes (
  id          uuid primary key default gen_random_uuid(),
  school_id   uuid not null references public.schools (id) on delete cascade,
  intake      integer not null check (intake between 2015 and 2100),
  form        integer not null default 1 check (form between 1 and 99),
  created_at  timestamptz not null default now(),
  archived_at timestamptz,
  unique (school_id, intake, form)
);

create table if not exists public.class_spellers (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 24),
  code       text not null unique check (code ~ '^[BCDFGHJKMNPQRTVWXY346789]{9}$'),
  position   bigint generated always as identity,
  joined_at  timestamptz
);
create unique index if not exists class_spellers_name on public.class_spellers (class_id, lower(name));

-- The address someone has proved is theirs. Read from the account itself, not
-- from anything the browser sends.
create or replace function public.my_email() returns text
language sql stable security definer set search_path = public as $$
  select lower(email) from auth.users where id = auth.uid() and email_confirmed_at is not null
$$;

create or replace function public.is_staff(p_school uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from school_staff where school_id = p_school and email = my_email())
$$;

create or replace function public.is_school_admin(p_school uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from school_staff where school_id = p_school and email = my_email() and role = 'admin')
$$;

alter table public.schools        enable row level security;
alter table public.school_staff   enable row level security;
alter table public.classes        enable row level security;
alter table public.class_spellers enable row level security;
revoke all on public.schools, public.school_staff, public.classes, public.class_spellers from anon, authenticated;
grant select, insert, update, delete on public.classes, public.class_spellers to authenticated;
-- Schools are made by start_school(). An email on the list is never edited: take
-- it off and add the right one.
grant select, delete, update (name) on public.schools to authenticated;
grant select, delete, insert (school_id, name, email, role), update (name, role) on public.school_staff to authenticated;

drop policy if exists "staff see school" on public.schools;
create policy "staff see school" on public.schools for select to authenticated using (is_staff(id));
drop policy if exists "admin renames school" on public.schools;
create policy "admin renames school" on public.schools for update to authenticated using (is_school_admin(id)) with check (is_school_admin(id));
drop policy if exists "admin deletes school" on public.schools;
create policy "admin deletes school" on public.schools for delete to authenticated using (is_school_admin(id));

drop policy if exists "staff see staff" on public.school_staff;
create policy "staff see staff" on public.school_staff for select to authenticated using (is_staff(school_id));
drop policy if exists "admin adds staff" on public.school_staff;
create policy "admin adds staff" on public.school_staff for insert to authenticated with check (is_school_admin(school_id));
drop policy if exists "admin changes staff" on public.school_staff;
create policy "admin changes staff" on public.school_staff for update to authenticated using (is_school_admin(school_id)) with check (is_school_admin(school_id));
drop policy if exists "admin removes others" on public.school_staff;
create policy "admin removes others" on public.school_staff for delete to authenticated using (is_school_admin(school_id) and email <> my_email());

drop policy if exists "staff see classes" on public.classes;
create policy "staff see classes" on public.classes for select to authenticated using (is_staff(school_id));
drop policy if exists "staff add classes" on public.classes;
create policy "staff add classes" on public.classes for insert to authenticated with check (is_staff(school_id));
drop policy if exists "staff change classes" on public.classes;
create policy "staff change classes" on public.classes for update to authenticated using (is_staff(school_id)) with check (is_staff(school_id));
drop policy if exists "admin deletes classes" on public.classes;
create policy "admin deletes classes" on public.classes for delete to authenticated using (is_school_admin(school_id));

drop policy if exists "staff and spellers" on public.class_spellers;
create policy "staff and spellers" on public.class_spellers for all to authenticated
  using (exists (select 1 from public.classes c where c.id = class_id and is_staff(c.school_id)))
  with check (exists (select 1 from public.classes c where c.id = class_id and is_staff(c.school_id)));

-- The schools whose list has my address. Also notes that I've signed in.
create or replace function public.my_schools() returns json
language plpgsql security definer set search_path = public as $$
begin
  update school_staff set user_id = auth.uid(), joined_at = coalesce(joined_at, now())
    where email = my_email() and user_id is distinct from auth.uid();
  return (select coalesce(json_agg(json_build_object('id', s.id, 'name', s.name, 'staff_id', p.id) order by p.created_at), '[]'::json)
    from school_staff p join schools s on s.id = p.school_id where p.email = my_email());
end $$;

create or replace function public.start_school(p_name text, p_my_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if my_email() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from school_staff where email = my_email() and role = 'admin') >= 5 then
    raise exception 'too many schools';
  end if;
  insert into schools (name) values (p_name) returning id into v_id;
  insert into school_staff (school_id, name, email, role, user_id, joined_at) values (v_id, p_my_name, my_email(), 'admin', auth.uid(), now());
  return v_id;
end $$;

-- People say which classes are theirs; an admin can do it for anyone.
create or replace function public.set_place(p_staff uuid, p_place text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_place !~ '^[0-6]/[1-9][0-9]?$' then raise exception 'not a place'; end if;
  update school_staff set places = array_remove(places, p_place) || (case when p_on then array[p_place] else '{}'::text[] end)
    where id = p_staff and (email = my_email() or is_school_admin(school_id));
  if not found then raise exception 'not allowed' using errcode = '42501'; end if;
end $$;

-- A school always has an admin, and at most 200 staff. When the only person in a
-- school closes their account, the school and its children go too.
create or replace function public.staff_rules() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform 1 from schools where id = new.school_id for update;
    if (select count(*) from school_staff where school_id = new.school_id) > 200 then raise exception 'too many staff'; end if;
    return null;
  end if;
  perform 1 from schools where id = old.school_id for update;
  if not found then return null; end if; -- the whole school is going
  if not exists (select 1 from school_staff where school_id = old.school_id) then
    delete from schools where id = old.school_id;
  elsif not exists (select 1 from school_staff where school_id = old.school_id and role = 'admin') then
    raise exception 'last admin';
  end if;
  return null;
end $$;
drop trigger if exists staff_rules on public.school_staff;
create trigger staff_rules after insert or update of role or delete on public.school_staff
  for each row execute function public.staff_rules();

-- At most 35 spellers in a class, and 40 classes in use for one school. An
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
  if tg_op = 'UPDATE' and (select school_id from classes where id = old.class_id) <> (select school_id from classes where id = new.class_id) then
    raise exception 'that class is in another school';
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
    if new.school_id <> old.school_id then raise exception 'a class stays in its school'; end if;
    if old.archived_at is not null and new.archived_at is not null
       and (new.intake, new.form) is distinct from (old.intake, old.form) then
      raise exception 'class is archived';
    end if;
    if old.archived_at is null or new.archived_at is not null then return new; end if;
  end if;
  perform pg_advisory_xact_lock(hashtext(new.school_id::text));
  if (select count(*) from classes where school_id = new.school_id and archived_at is null and id <> new.id) >= 40 then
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
        select 1 from classes o where o.school_id = c.school_id and o.intake = c.intake and o.id <> c.id)
      then c.intake || '/' || c.form else c.intake::text end)
  from class_spellers s join classes c on c.id = s.class_id
  where s.code = p_code
$$;

create or replace function public.join_class(p_code text) returns void
language sql security definer set search_path = public as $$
  update class_spellers set joined_at = coalesce(joined_at, now()) where code = p_code
$$;

revoke all on function public.class_card(text), public.join_class(text), public.class_limit(), public.classes_limit(),
  public.staff_rules(), public.my_email(), public.is_staff(uuid), public.is_school_admin(uuid),
  public.my_schools(), public.start_school(text, text), public.set_place(uuid, text, boolean) from public, anon;
grant execute on function public.class_card(text), public.join_class(text) to anon, authenticated;
grant execute on function public.my_email(), public.is_staff(uuid), public.is_school_admin(uuid),
  public.my_schools(), public.start_school(text, text), public.set_place(uuid, text, boolean) to authenticated;
