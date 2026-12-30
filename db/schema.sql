-- =====================================================================
-- MyBilik: skema pangkalan data Neon (PostgreSQL)
-- Cara guna: Neon Console > SQL Editor > tampal fail ini > Run.
-- =====================================================================

-- Senarai nama guru untuk borang tempahan.
create table if not exists teachers (
  name text primary key
);

-- Status bilik. "id" mesti sama dengan senarai dalam src/rooms.ts.
-- Tetapkan is_maintenance = true untuk tutup tempahan bilik sementara.
create table if not exists rooms (
  id text primary key,
  is_maintenance boolean not null default false
);

create table if not exists bookings (
  id text primary key,
  teacher_name text not null,
  room_id text not null references rooms(id),
  date date not null,
  start_time time not null,
  end_time time not null,
  class text,
  subject text,
  other_purpose text,
  created_at timestamptz not null default now()
);

create index if not exists bookings_room_date_idx on bookings (room_id, date);

-- Contoh data bilik (padankan dengan src/rooms.ts)
insert into rooms (id) values
  ('bilik-rbt'), ('bilik-sac'), ('pusat-sumber'), ('bilik-komputer'), ('bilik-bbm'),
  ('surau'), ('bilik-jqaf'), ('makmal-sains'), ('bilik-mesyuarat')
on conflict (id) do nothing;

-- Contoh nama guru (gantikan dengan senarai guru sekolah anda)
-- insert into teachers (name) values ('Cikgu Contoh Satu'), ('Cikgu Contoh Dua');
