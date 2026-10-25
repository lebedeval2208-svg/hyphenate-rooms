CREATE TABLE IF NOT EXISTS bookings (
  id text PRIMARY KEY,
  room text NOT NULL,
  owner text NOT NULL,
  name text NOT NULL,
  title text NOT NULL,
  invitees jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(invitees) = 'array'),
  start bigint NOT NULL,
  "end" bigint NOT NULL,
  people integer NOT NULL CHECK (people > 0),
  checked integer NOT NULL DEFAULT 0 CHECK (checked IN (0, 1)),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'released')),
  created bigint NOT NULL,
  CHECK ("end" > start)
);
CREATE INDEX IF NOT EXISTS bookings_room_time ON bookings(room, start, "end") WHERE status = 'active';
CREATE INDEX IF NOT EXISTS bookings_owner_time ON bookings(owner, start, "end");
