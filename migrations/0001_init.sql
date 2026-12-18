CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,                   -- optional, shown only to linked family
  lang TEXT NOT NULL,
  tz TEXT NOT NULL,
  checkin INTEGER,              -- minutes after local midnight; NULL = only watches over others
  streak INTEGER NOT NULL DEFAULT 0,
  last_day TEXT,                -- local date of the last tap
  last_tap INTEGER,
  due INTEGER,                  -- next moment a tap is needed by
  grace INTEGER NOT NULL DEFAULT 1800000,
  stage INTEGER NOT NULL DEFAULT 0, -- 0 fine, 1 reminded, 2 late, 3 family told
  test INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
CREATE INDEX users_due ON users (stage, due);

CREATE TABLE sessions (token TEXT PRIMARY KEY, owner TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX sessions_owner ON sessions (owner);

-- One row each way; nick is what the owner calls the peer.
CREATE TABLE links (owner TEXT NOT NULL, peer TEXT NOT NULL, nick TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (owner, peer));
CREATE INDEX links_peer ON links (peer);

-- kind: invite (join a family) or login (open the same account on another phone)
CREATE TABLE codes (code TEXT PRIMARY KEY, kind TEXT NOT NULL, owner TEXT NOT NULL, nick TEXT, expires INTEGER NOT NULL);

CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender TEXT NOT NULL,
  receiver TEXT NOT NULL,
  kind TEXT NOT NULL,
  body TEXT NOT NULL,
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX messages_pair ON messages (sender, receiver, id);
CREATE INDEX messages_unread ON messages (receiver, seen);

CREATE TABLE trips (
  owner TEXT PRIMARY KEY,
  due INTEGER NOT NULL,
  stage INTEGER NOT NULL DEFAULT 0, -- 1 asked, 2 family told
  lat REAL,
  lng REAL,
  loc_at INTEGER,
  started INTEGER NOT NULL
);

CREATE TABLE subs (endpoint TEXT PRIMARY KEY, owner TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL);
CREATE INDEX subs_owner ON subs (owner);

CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
