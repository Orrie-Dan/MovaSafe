# Database Migrations

This directory contains SQL migration scripts that can be run directly in PostgreSQL.

## Available Migrations

### 1. `complete_cleanup.sql`
**Comprehensive migration that does everything in one transaction:**
- Updates user roles (Partner → Wallet Client, removes Guardian)
- Removes unused tables (jobs, escrow_wallet)
- Updates transaction types
- Creates KYC submissions table
- Updates all constraints

**To run:**
```bash
psql -U postgres -d wallet -f backend/database/migrations/complete_cleanup.sql
```

Or in PostgreSQL client:
```sql
\i backend/database/migrations/complete_cleanup.sql
```

### 2. `update_user_roles.sql`
Updates user roles only:
- Renames Partner to Wallet Client
- Deletes Guardian users
- Updates role constraint

### 3. `add_kyc_submissions_table.sql`
Creates the KYC submissions table for tracking document submissions.

### 4. `remove_unused_tables.sql`
Removes job-related tables:
- Drops jobs table
- Drops escrow_wallet table
- Removes job_id from transactions
- Updates transaction type constraints

## Running Migrations

### Option 1: Using psql command line
```bash
psql -U postgres -d wallet -f backend/database/migrations/complete_cleanup.sql
```

### Option 2: Using Node.js script
```bash
cd backend
node database/run_role_migration.js
node database/run_remove_tables_migration.js
```

### Option 3: Copy and paste in PostgreSQL client
Open the SQL file and execute it directly in pgAdmin, DBeaver, or any PostgreSQL client.

## Verification Queries

After running migrations, verify with:

```sql
-- Check tables
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check user roles
SELECT role, COUNT(*) FROM users GROUP BY role;

-- Check transaction types
SELECT DISTINCT type FROM transactions;

-- Check KYC submissions table exists
SELECT COUNT(*) FROM kyc_submissions;
```

## Current Database Schema

After migrations, the database contains:
- ✅ `users` - User accounts (Wallet Client, Admin)
- ✅ `transactions` - All transactions (Deposit, Withdrawal, Transfer)
- ✅ `wallet_logs` - Audit trail for balance changes
- ✅ `kyc_submissions` - KYC document submissions
- ✅ `g2_central_account` - Central bank account
- ✅ `g2_account_transactions` - G2 account ledger
- ✅ `system_settings` - System configuration
- ✅ `transaction_limits` - User transaction limits
- ✅ `user_2fa` - Two-factor authentication
- ✅ `push_tokens` - Push notification tokens

**Removed tables:**
- ❌ `jobs` - Removed (job functionality no longer used)
- ❌ `escrow_wallet` - Removed (job functionality no longer used)

