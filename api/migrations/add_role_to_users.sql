-- Migration: Add role field to users table
-- Run this migration to add admin role support

-- Add role column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'role'
    ) THEN
        ALTER TABLE users ADD COLUMN role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin'));
        -- Create index for role lookups
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
        -- Update existing users to have 'user' role explicitly
        UPDATE users SET role = 'user' WHERE role IS NULL;
    END IF;
END $$;
