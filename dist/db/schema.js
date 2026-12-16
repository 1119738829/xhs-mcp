/**
 * @fileoverview SQLite database schema definitions for xhs-mcp.
 * Defines all tables, indexes, and TypeScript interfaces for database operations.
 * @module db/schema
 */
/**
 * SQL schema for initializing the database.
 * Creates all required tables and indexes if they don't exist.
 */
export const SCHEMA_SQL = `
-- Accounts table: stores registered Xiaohongshu accounts
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  proxy TEXT,
  state JSON,
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'suspended', 'banned')),
  last_login_at DATETIME,
  last_active_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Account profile cache: stores user profile information fetched from Xiaohongshu
CREATE TABLE IF NOT EXISTS account_profiles (
  account_id TEXT PRIMARY KEY,
  user_id TEXT,
  red_id TEXT,
  nickname TEXT,
  avatar TEXT,
  description TEXT,
  gender INTEGER,
  ip_location TEXT,
  followers INTEGER,
  following INTEGER,
  like_and_collect INTEGER,
  notes_count INTEGER,
  is_banned BOOLEAN DEFAULT FALSE,
  ban_code INTEGER,
  ban_reason TEXT,
  updated_at DATETIME,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

-- Operation logs: tracks all operations performed by accounts
CREATE TABLE IF NOT EXISTS operation_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT,
  params JSON,
  result JSON,
  success BOOLEAN NOT NULL,
  error TEXT,
  duration_ms INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

-- Published notes: records of content published through this server
CREATE TABLE IF NOT EXISTS published_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id TEXT NOT NULL,
  note_id TEXT,
  title TEXT NOT NULL,
  content TEXT,
  note_type TEXT DEFAULT 'image' CHECK(note_type IN ('image', 'video')),
  images JSON,
  video_path TEXT,
  tags JSON,
  status TEXT DEFAULT 'published' CHECK(status IN ('draft', 'scheduled', 'published', 'deleted')),
  published_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

-- Interactions: records of likes, favorites, comments, and replies
CREATE TABLE IF NOT EXISTS interactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id TEXT NOT NULL,
  target_note_id TEXT NOT NULL,
  target_user_id TEXT,
  action TEXT NOT NULL CHECK(action IN ('like', 'unlike', 'favorite', 'unfavorite', 'comment', 'reply', 'like_comment', 'unlike_comment')),
  comment_id TEXT,
  comment_content TEXT,
  success BOOLEAN NOT NULL,
  error TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

-- Downloads: records of downloaded images and videos
CREATE TABLE IF NOT EXISTS downloads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  note_id TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK(file_type IN ('image', 'video')),
  file_path TEXT NOT NULL,
  original_url TEXT,
  file_size INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Note drafts: AI-generated note drafts for multi-account publishing
CREATE TABLE IF NOT EXISTS note_drafts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tags JSON,
  images JSON,
  published_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- My published notes: cached notes from creator center for each account
CREATE TABLE IF NOT EXISTS my_published_notes (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  type TEXT DEFAULT 'normal' CHECK(type IN ('normal', 'video')),
  title TEXT NOT NULL,
  publish_time TEXT,
  images JSON,
  likes INTEGER DEFAULT 0,
  collected_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  shared_count INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  sticky BOOLEAN DEFAULT FALSE,
  level INTEGER DEFAULT 0,
  permission_code INTEGER DEFAULT 0,
  permission_msg TEXT,
  schedule_post_time INTEGER DEFAULT 0,
  xsec_token TEXT,
  fetched_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

-- Config table: key-value store for application configuration
CREATE TABLE IF NOT EXISTS config (
  key TEXT PRIMARY KEY,
  value JSON,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_operation_logs_account_id ON operation_logs(account_id);
CREATE INDEX IF NOT EXISTS idx_operation_logs_created_at ON operation_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_operation_logs_action ON operation_logs(action);
CREATE INDEX IF NOT EXISTS idx_published_notes_account_id ON published_notes(account_id);
CREATE INDEX IF NOT EXISTS idx_interactions_account_id ON interactions(account_id);
CREATE INDEX IF NOT EXISTS idx_interactions_target_note_id ON interactions(target_note_id);
CREATE INDEX IF NOT EXISTS idx_downloads_note_id ON downloads(note_id);
CREATE INDEX IF NOT EXISTS idx_note_drafts_created_at ON note_drafts(created_at);
CREATE INDEX IF NOT EXISTS idx_my_published_notes_account_id ON my_published_notes(account_id);
CREATE INDEX IF NOT EXISTS idx_my_published_notes_publish_time ON my_published_notes(publish_time);
CREATE INDEX IF NOT EXISTS idx_my_published_notes_level ON my_published_notes(level);
CREATE INDEX IF NOT EXISTS idx_my_published_notes_permission_code ON my_published_notes(permission_code);
CREATE INDEX IF NOT EXISTS idx_account_profiles_user_id ON account_profiles(user_id);

-- Explore sessions: tracks automated browsing sessions
CREATE TABLE IF NOT EXISTS explore_sessions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  started_at DATETIME NOT NULL,
  ended_at DATETIME,
  config JSON,
  notes_seen INTEGER DEFAULT 0,
  notes_opened INTEGER DEFAULT 0,
  notes_liked INTEGER DEFAULT 0,
  notes_commented INTEGER DEFAULT 0,
  status TEXT DEFAULT 'running' CHECK(status IN ('running', 'completed', 'stopped')),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

-- Explore logs: detailed action logs for each session
CREATE TABLE IF NOT EXISTS explore_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  note_id TEXT NOT NULL,
  note_title TEXT,
  action TEXT NOT NULL CHECK(action IN ('seen', 'opened', 'liked', 'commented')),
  content TEXT,
  ai_reason TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES explore_sessions(id) ON DELETE CASCADE
);

-- Explored notes: tracks which notes have been seen (for deduplication)
CREATE TABLE IF NOT EXISTS explored_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id TEXT NOT NULL,
  note_id TEXT NOT NULL,
  explored_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  interacted INTEGER DEFAULT 0,
  UNIQUE(account_id, note_id),
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_explore_sessions_account_id ON explore_sessions(account_id);
CREATE INDEX IF NOT EXISTS idx_explore_logs_session_id ON explore_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_explored_notes_account_id ON explored_notes(account_id);

-- Migration: Add new columns to account_profiles if they don't exist
-- SQLite doesn't support IF NOT EXISTS for ALTER TABLE, so we use a workaround
-- These statements will fail silently if columns already exist
`;
