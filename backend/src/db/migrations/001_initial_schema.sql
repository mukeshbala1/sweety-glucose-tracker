-- 001_initial_schema.sql
-- Sweety initial relational schema: users & glucose_readings
-- Personal target columns represent user-configured tracking preferences,
-- not personalized medical recommendations.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  target_fasting_min INTEGER NOT NULL DEFAULT 80,
  target_fasting_max INTEGER NOT NULL DEFAULT 130,
  target_postmeal_min INTEGER NOT NULL DEFAULT 80,
  target_postmeal_max INTEGER NOT NULL DEFAULT 180,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT users_name_not_blank_chk
    CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT users_email_normalized_chk
    CHECK (email = lower(btrim(email)) AND char_length(btrim(email)) > 3),
  CONSTRAINT users_email_uq
    UNIQUE (email),
  CONSTRAINT users_password_hash_not_blank_chk
    CHECK (char_length(password_hash) > 0),
  CONSTRAINT users_fasting_min_bounds_chk
    CHECK (target_fasting_min BETWEEN 40 AND 200),
  CONSTRAINT users_fasting_max_bounds_chk
    CHECK (target_fasting_max BETWEEN 60 AND 400),
  CONSTRAINT users_fasting_target_range_chk
    CHECK (target_fasting_min < target_fasting_max),
  CONSTRAINT users_postmeal_min_bounds_chk
    CHECK (target_postmeal_min BETWEEN 40 AND 200),
  CONSTRAINT users_postmeal_max_bounds_chk
    CHECK (target_postmeal_max BETWEEN 60 AND 400),
  CONSTRAINT users_postmeal_target_range_chk
    CHECK (target_postmeal_min < target_postmeal_max)
);

CREATE TABLE IF NOT EXISTS glucose_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  reading_date DATE NOT NULL,
  slot VARCHAR(20) NOT NULL,
  value_mg_dl INTEGER NOT NULL,
  notes VARCHAR(280),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT glucose_readings_user_fk
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT glucose_readings_slot_chk
    CHECK (slot IN ('morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner')),
  CONSTRAINT glucose_readings_value_bounds_chk
    CHECK (value_mg_dl BETWEEN 40 AND 600),
  CONSTRAINT glucose_readings_user_date_slot_uq
    UNIQUE (user_id, reading_date, slot)
);

CREATE INDEX IF NOT EXISTS idx_readings_user_date
  ON glucose_readings (user_id, reading_date DESC);

CREATE INDEX IF NOT EXISTS idx_readings_user_slot_date
  ON glucose_readings (user_id, slot, reading_date DESC);

DROP TRIGGER IF EXISTS trg_users_set_updated_at ON users;
CREATE TRIGGER trg_users_set_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_glucose_readings_set_updated_at ON glucose_readings;
CREATE TRIGGER trg_glucose_readings_set_updated_at
  BEFORE UPDATE ON glucose_readings
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
