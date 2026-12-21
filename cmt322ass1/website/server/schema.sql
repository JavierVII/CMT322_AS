-- Deploy through migrations before enabling the API. Never applied from a request.
CREATE TABLE account_users (
  id TEXT PRIMARY KEY NOT NULL,
  auth_issuer TEXT NOT NULL,
  auth_uid TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','disabled')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(auth_issuer,auth_uid)
);
CREATE TABLE user_profiles (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES account_users(id),
  display_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  profile_complete INTEGER NOT NULL DEFAULT 0 CHECK(profile_complete IN (0,1)),
  updated_at TEXT NOT NULL
);
CREATE TABLE user_stakeholders (
  user_id TEXT NOT NULL REFERENCES account_users(id),
  stakeholder TEXT NOT NULL CHECK(stakeholder IN ('resident','commuter','visitor','business','customer','project-team','contractor','other')),
  PRIMARY KEY(user_id,stakeholder)
);
CREATE TABLE account_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES account_users(id),
  auth_uid TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  recovery_until INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  last_activity_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX account_sessions_user_idx ON account_sessions(user_id);
CREATE INDEX account_sessions_expiry_idx ON account_sessions(expires_at);

CREATE TABLE announcement_overrides (
  id TEXT PRIMARY KEY NOT NULL,
  values_json TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version >= 1),
  updated_at TEXT NOT NULL,
  last_action_id TEXT NOT NULL,
  deleted_at TEXT
);
CREATE TABLE announcement_events (
  announcement_id TEXT NOT NULL REFERENCES announcement_overrides(id),
  action_id TEXT NOT NULL,
  action_hash TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version >= 1),
  timestamp TEXT NOT NULL,
  actor_id TEXT NOT NULL REFERENCES account_users(id),
  actor_email TEXT NOT NULL,
  changed_fields TEXT NOT NULL,
  values_json TEXT NOT NULL,
  operation TEXT NOT NULL DEFAULT 'edit',
  PRIMARY KEY(announcement_id,action_id),
  UNIQUE(announcement_id,version)
);

CREATE TABLE feedback (
  id TEXT PRIMARY KEY NOT NULL,
  request_id TEXT NOT NULL UNIQUE,
  payload_hash TEXT NOT NULL,
  query_token_hash TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('complaint', 'enquiry', 'suggestion')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  email TEXT,
  owner_user_id TEXT REFERENCES account_users(id),
  location_id TEXT NOT NULL,
  location_name_snapshot TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('demo', 'official')),
  locale TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  consent_accepted_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Submitted', 'In Review', 'In Progress', 'Resolved')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  assigned_to TEXT NOT NULL DEFAULT '',
  last_action_id TEXT NOT NULL
);
CREATE INDEX feedback_submitted_idx ON feedback(submitted_at DESC, id DESC);
CREATE INDEX feedback_status_idx ON feedback(status, submitted_at DESC);
CREATE INDEX feedback_source_location_idx ON feedback(source, location_id);
CREATE INDEX feedback_owner_idx ON feedback(owner_user_id, submitted_at DESC);

CREATE TABLE feedback_events (
  feedback_id TEXT NOT NULL REFERENCES feedback(id),
  action_id TEXT NOT NULL,
  action_hash TEXT NOT NULL,
  version INTEGER NOT NULL,
  status TEXT NOT NULL,
  previous_status TEXT,
  timestamp TEXT NOT NULL,
  public_reply TEXT NOT NULL DEFAULT '',
  internal_note TEXT NOT NULL DEFAULT '',
  assigned_to TEXT NOT NULL DEFAULT '',
  actor_id TEXT,
  actor_email TEXT,
  is_public INTEGER NOT NULL CHECK (is_public IN (0, 1)),
  PRIMARY KEY (feedback_id, action_id),
  UNIQUE (feedback_id, version)
);

CREATE TABLE feedback_rate_limits (
  key TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX feedback_rate_expiry_idx ON feedback_rate_limits(expires_at);

CREATE TABLE business_overrides (
  id TEXT PRIMARY KEY NOT NULL,
  values_json TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version >= 1),
  updated_at TEXT NOT NULL,
  last_action_id TEXT NOT NULL,
  deleted_at TEXT
);
CREATE TABLE business_events (
  business_id TEXT NOT NULL REFERENCES business_overrides(id),
  action_id TEXT NOT NULL,
  action_hash TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version >= 1),
  timestamp TEXT NOT NULL,
  actor_id TEXT NOT NULL REFERENCES account_users(id),
  actor_email TEXT NOT NULL,
  changed_fields TEXT NOT NULL,
  values_json TEXT NOT NULL,
  operation TEXT NOT NULL DEFAULT 'edit',
  PRIMARY KEY(business_id,action_id),
  UNIQUE(business_id,version)
);

CREATE TABLE scenario_overrides (
  id TEXT PRIMARY KEY NOT NULL,
  values_json TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version >= 1),
  updated_at TEXT NOT NULL,
  last_action_id TEXT NOT NULL
);
CREATE TABLE scenario_events (
  scenario_id TEXT NOT NULL REFERENCES scenario_overrides(id),
  action_id TEXT NOT NULL,
  action_hash TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version >= 1),
  timestamp TEXT NOT NULL,
  actor_id TEXT NOT NULL REFERENCES account_users(id),
  actor_email TEXT NOT NULL,
  changed_fields TEXT NOT NULL,
  values_json TEXT NOT NULL,
  PRIMARY KEY(scenario_id,action_id),
  UNIQUE(scenario_id,version)
);

