CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS vehicles (id TEXT PRIMARY KEY, make TEXT NOT NULL, model TEXT NOT NULL, year INTEGER NOT NULL, published INTEGER NOT NULL, availability TEXT NOT NULL, total_rub BIGINT, payload TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS vehicle_catalog_idx ON vehicles(published, make, model, year);
CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, car_id TEXT, status TEXT NOT NULL, payload TEXT NOT NULL);
