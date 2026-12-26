-- Run after migrations in a development database as migration owner.
-- Temporary fixtures only; the transaction is always rolled back.
begin;
insert into public.tourz_events (title, event_type, town, venue, starts_at, status)
values ('RLS test published', 'music', 'Kingston', 'Test fixture only', now() + interval '1 day', 'published'),
       ('RLS test draft', 'music', 'Kingston', 'Test fixture only', now() + interval '1 day', 'draft'),
       ('RLS test cancelled', 'music', 'Kingston', 'Test fixture only', now() + interval '1 day', 'cancelled');
set local role anon;
do $$
begin
  if (select count(*) from public.tourz_events where title like 'RLS test %') <> 1 then
    raise exception 'anon should see only the published fixture';
  end if;
  if has_table_privilege(current_user, 'public.tourz_events', 'INSERT')
    or has_table_privilege(current_user, 'public.tourz_events', 'UPDATE')
    or has_table_privilege(current_user, 'public.tourz_events', 'DELETE') then
    raise exception 'anon has write privileges';
  end if;
end $$;
reset role;
set local role authenticated;
do $$
begin
  if (select count(*) from public.tourz_events where title like 'RLS test %') <> 1 then
    raise exception 'authenticated should see only the published fixture';
  end if;
  if has_table_privilege(current_user, 'public.tourz_events', 'INSERT')
    or has_table_privilege(current_user, 'public.tourz_events', 'UPDATE')
    or has_table_privilege(current_user, 'public.tourz_events', 'DELETE') then
    raise exception 'authenticated has write privileges';
  end if;
end $$;
reset role;
rollback;
