-- Complete Database Cleanup Migration
-- This script can be run directly in PostgreSQL
-- It removes unused tables, updates roles, and cleans up transaction types

BEGIN;

-- ============================================
-- PART 1: Update User Roles
-- ============================================

-- Drop existing role constraint
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

-- Update all Partner users to Wallet Client
UPDATE users SET role = 'Wallet Client' WHERE role = 'Partner';

-- Delete all Guardian users
DELETE FROM users WHERE role = 'Guardian';

-- Recreate constraint with new roles
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('Wallet Client', 'Admin'));

-- ============================================
-- PART 2: Remove Job-Related Tables
-- ============================================

-- Drop indexes related to jobs
DROP INDEX IF EXISTS idx_jobs_partner;
DROP INDEX IF EXISTS idx_jobs_guardian;
DROP INDEX IF EXISTS idx_jobs_status;
DROP INDEX IF EXISTS idx_transactions_job;
DROP INDEX IF EXISTS idx_escrow_wallet_job;

-- Drop triggers related to jobs
DROP TRIGGER IF EXISTS update_jobs_updated_at ON jobs;

-- Drop foreign key constraints
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_job_id_fkey;
ALTER TABLE escrow_wallet DROP CONSTRAINT IF EXISTS escrow_wallet_job_id_fkey;

-- Drop tables (CASCADE will remove all dependencies)
DROP TABLE IF EXISTS escrow_wallet CASCADE;
DROP TABLE IF EXISTS jobs CASCADE;

-- Remove job_id column from transactions
ALTER TABLE transactions DROP COLUMN IF EXISTS job_id;

-- ============================================
-- PART 3: Update Transaction Types
-- ============================================

-- Update existing transactions with job-related types to 'Transfer'
UPDATE transactions 
SET type = 'Transfer', 
    description = COALESCE(description, 'Migrated from job system')
WHERE type IN ('EscrowHold', 'Release', 'Refund', 'Commission');

-- Update transaction type constraint
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_type_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_type_check 
  CHECK (type IN ('Deposit', 'Withdrawal', 'Transfer'));

-- ============================================
-- PART 4: Update G2 Account Transaction Types
-- ============================================

-- Update existing G2 account transactions
UPDATE g2_account_transactions 
SET transaction_type = 'Transfer'
WHERE transaction_type IN ('Commission', 'Refund');

-- Update G2 account transaction type constraint
ALTER TABLE g2_account_transactions DROP CONSTRAINT IF EXISTS g2_account_transactions_transaction_type_check;
ALTER TABLE g2_account_transactions ADD CONSTRAINT g2_account_transactions_transaction_type_check 
  CHECK (transaction_type IN ('Deposit', 'Withdrawal', 'Transfer', 'InitialFunding'));

-- ============================================
-- PART 5: Add KYC Submissions Table (if not exists)
-- ============================================

CREATE TABLE IF NOT EXISTS kyc_submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id_document_path VARCHAR(500) NOT NULL,
    selfie_path VARCHAR(500) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
    rejection_reason TEXT,
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Create indexes for KYC submissions
CREATE INDEX IF NOT EXISTS idx_kyc_submissions_user ON kyc_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_kyc_submissions_status ON kyc_submissions(status);
CREATE INDEX IF NOT EXISTS idx_kyc_submissions_submitted_at ON kyc_submissions(submitted_at);

-- Create trigger for KYC submissions updated_at
DROP TRIGGER IF EXISTS update_kyc_submissions_updated_at ON kyc_submissions;
CREATE TRIGGER update_kyc_submissions_updated_at BEFORE UPDATE ON kyc_submissions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMIT;

-- Verification queries (run these separately to verify)
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('jobs', 'escrow_wallet');
-- SELECT COUNT(*) FROM users WHERE role = 'Partner';
-- SELECT COUNT(*) FROM users WHERE role = 'Guardian';
-- SELECT COUNT(*) FROM users WHERE role = 'Wallet Client';
-- SELECT DISTINCT type FROM transactions;
-- SELECT DISTINCT transaction_type FROM g2_account_transactions;

