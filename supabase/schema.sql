create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  role text not null default 'user' check (role in ('user','moderator'))
);
create table coins (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references profiles on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  country text not null,
  year int,
  status text not null default 'pending' check (status in ('pending','approved','rejected','revision')),
  reason text,
  created_at timestamptz not null default now(),
  check (status not in ('rejected','revision') or coalesce(trim(reason),'') <> '')
);

create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username) values (new.id, new.raw_user_meta_data->>'username');
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function handle_new_user();

create function is_moderator() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'moderator')
$$;

alter table profiles enable row level security;
alter table coins enable row level security;
grant select on profiles, coins to anon, authenticated;
grant insert, update, delete on coins to authenticated;

create policy "profiles read" on profiles for select using (true);
create policy "coins read" on coins for select using (status = 'approved' or owner_id = auth.uid() or is_moderator());
create policy "coins add" on coins for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending' and reason is null);
create policy "coins moderate" on coins for update to authenticated using (is_moderator()) with check (is_moderator());
create policy "coins delete own" on coins for delete to authenticated using (owner_id = auth.uid());

-- Фото: закрытое хранилище, путь user_id/coin_id/obverse.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('coins','coins',false,10485760,array['image/jpeg']);

create policy "photo add" on storage.objects for insert to authenticated with check (
  bucket_id = 'coins'
  and (storage.foldername(objects.name))[1] = auth.uid()::text
  and storage.filename(objects.name) in ('obverse.jpg','reverse.jpg')
  and exists (select 1 from public.coins c where c.id::text = (storage.foldername(objects.name))[2]
              and c.owner_id = auth.uid() and c.status = 'pending')
);
create policy "photo read" on storage.objects for select using (
  bucket_id = 'coins' and exists (select 1 from public.coins c where c.id::text = (storage.foldername(objects.name))[2])
);
