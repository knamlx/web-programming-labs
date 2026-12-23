CREATE TABLE IF NOT EXISTS users (
    id serial PRIMARY KEY,
    full_name varchar(255) NOT NULL CHECK (btrim(full_name) <> ''),
    email varchar(255) NOT NULL UNIQUE CHECK (email = lower(email)),
    password_hash varchar(255) NOT NULL,
    role varchar(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS categories (
    id serial PRIMARY KEY,
    name varchar(255) NOT NULL CHECK (btrim(name) <> ''),
    user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
    color varchar(20) NOT NULL CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS category_name_unicode ON categories(user_id,lower(name COLLATE "und-x-icu"));
CREATE TABLE IF NOT EXISTS tasks (
    id serial PRIMARY KEY,
    user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
    category_id integer,
    title varchar(255) NOT NULL CHECK (btrim(title) <> ''),
    description text NOT NULL DEFAULT '',
    status varchar(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','done')),
    priority varchar(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
    due_date date,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (user_id,category_id) REFERENCES categories(user_id,id)
);
CREATE INDEX IF NOT EXISTS tasks_owner ON tasks(user_id, due_date, id);
CREATE TABLE IF NOT EXISTS comments (
    id serial PRIMARY KEY,
    task_id integer NOT NULL REFERENCES tasks ON DELETE CASCADE,
    user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
    text text NOT NULL CHECK (btrim(text) <> ''),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS comments_task ON comments(task_id);
