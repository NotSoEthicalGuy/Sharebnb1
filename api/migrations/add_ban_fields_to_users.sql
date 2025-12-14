-- Migration: Add ban fields to users table
-- Description: Adds isBanned, banReason, and bannedAt fields for user moderation

ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS ban_reason TEXT,
ADD COLUMN IF NOT EXISTS banned_at TIMESTAMP WITH TIME ZONE;

-- Add index for performance when filtering banned users
CREATE INDEX IF NOT EXISTS idx_users_is_banned ON users(is_banned);

-- Add constraint to prevent banning admins
ALTER TABLE users
ADD CONSTRAINT prevent_admin_ban
CHECK (NOT (role = 'admin' AND is_banned = TRUE));

-- Update existing admin users to ensure they're not banned
UPDATE users SET is_banned = FALSE WHERE role = 'admin' AND is_banned IS NULL;

-- Comment on the migration
COMMENT ON COLUMN users.is_banned IS 'Flag indicating if user is banned from the platform';
COMMENT ON COLUMN users.ban_reason IS 'Reason for the ban (provided by admin)';
COMMENT ON COLUMN users.banned_at IS 'Timestamp when user was banned';
