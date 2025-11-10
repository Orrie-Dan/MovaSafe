# Database Tables Explained

This document explains all tables in the Fintech Digital Wallet database, their purpose, columns, and relationships.

---

## 📊 Core Tables

### 1. `users` - User Accounts
**Purpose**: Stores all user account information including Wallet Clients and Admins.

**Columns**:
- `id` (UUID) - Primary key, unique identifier
- `name` (VARCHAR) - User's full name
- `email` (VARCHAR) - Unique email address (used for login)
- `phone` (VARCHAR) - Unique phone number
- `password_hash` (VARCHAR) - Bcrypt hashed password
- `role` (VARCHAR) - User role: `'Wallet Client'` or `'Admin'`
- `balance` (DECIMAL) - Current wallet balance in RWF
- `kyc_verified` (BOOLEAN) - KYC verification status
- `transaction_pin` (VARCHAR) - Optional hashed PIN for transactions
- `created_at` (TIMESTAMP) - Account creation date
- `updated_at` (TIMESTAMP) - Last update timestamp

**Use Cases**:
- User authentication and authorization
- Wallet balance tracking
- KYC status management
- Transaction PIN verification

**Relationships**:
- Referenced by: `transactions` (sender_id, receiver_id)
- Referenced by: `wallet_logs` (user_id)
- Referenced by: `kyc_submissions` (user_id, reviewed_by)
- Referenced by: `transaction_limits` (user_id)
- Referenced by: `user_2fa` (user_id)
- Referenced by: `push_tokens` (user_id)

---

### 2. `transactions` - All Financial Transactions
**Purpose**: Records all money movements in the system (deposits, withdrawals, transfers).

**Columns**:
- `id` (UUID) - Primary key
- `type` (VARCHAR) - Transaction type: `'Deposit'`, `'Withdrawal'`, or `'Transfer'`
- `sender_id` (UUID) - User who sent money (NULL for deposits)
- `receiver_id` (UUID) - User who received money (NULL for withdrawals)
- `amount` (DECIMAL) - Transaction amount (must be > 0)
- `commission` (DECIMAL) - Commission fee (if applicable)
- `status` (VARCHAR) - Status: `'Pending'`, `'Completed'`, or `'Failed'`
- `description` (TEXT) - Transaction description/notes
- `timestamp` (TIMESTAMP) - When transaction occurred

**Use Cases**:
- Transaction history for users
- Admin transaction monitoring
- Financial reporting
- Audit trail

**Relationships**:
- References: `users` (sender_id, receiver_id)
- Referenced by: `wallet_logs` (transaction_id)
- Referenced by: `g2_account_transactions` (user_transaction_id)

**Example Records**:
- Deposit: `sender_id = NULL`, `receiver_id = user_id`, `type = 'Deposit'`
- Withdrawal: `sender_id = user_id`, `receiver_id = NULL`, `type = 'Withdrawal'`
- Transfer: `sender_id = user1_id`, `receiver_id = user2_id`, `type = 'Transfer'`

---

### 3. `wallet_logs` - Balance Change Audit Trail
**Purpose**: Complete audit trail of every balance change for compliance and debugging.

**Columns**:
- `id` (UUID) - Primary key
- `user_id` (UUID) - User whose balance changed
- `transaction_id` (UUID) - Related transaction (if applicable)
- `previous_balance` (DECIMAL) - Balance before change
- `new_balance` (DECIMAL) - Balance after change
- `change_amount` (DECIMAL) - Amount of change (positive or negative)
- `change_type` (VARCHAR) - Type of change (e.g., 'Deposit', 'Withdrawal', 'Transfer')
- `timestamp` (TIMESTAMP) - When change occurred

**Use Cases**:
- Financial audit and compliance
- Debugging balance discrepancies
- Transaction reconciliation
- Historical balance tracking

**Relationships**:
- References: `users` (user_id)
- References: `transactions` (transaction_id)

**Example**:
When user deposits 50,000 RWF:
- `previous_balance = 0.00`
- `new_balance = 50000.00`
- `change_amount = 50000.00`
- `change_type = 'Deposit'`

---

## 🔐 Security & Verification Tables

### 4. `kyc_submissions` - KYC Document Submissions
**Purpose**: Tracks KYC (Know Your Customer) document submissions and verification status.

**Columns**:
- `id` (UUID) - Primary key
- `user_id` (UUID) - User who submitted documents (UNIQUE - one submission per user)
- `id_document_path` (VARCHAR) - File path to ID document
- `selfie_path` (VARCHAR) - File path to selfie photo
- `status` (VARCHAR) - Status: `'Pending'`, `'Approved'`, or `'Rejected'`
- `rejection_reason` (TEXT) - Reason if rejected
- `reviewed_by` (UUID) - Admin who reviewed (NULL if pending)
- `reviewed_at` (TIMESTAMP) - When reviewed (NULL if pending)
- `submitted_at` (TIMESTAMP) - When documents were submitted
- `created_at` (TIMESTAMP) - Record creation
- `updated_at` (TIMESTAMP) - Last update

**Use Cases**:
- KYC verification workflow
- Admin review queue
- Compliance tracking
- Document storage reference

**Relationships**:
- References: `users` (user_id, reviewed_by)

**Workflow**:
1. User submits documents → `status = 'Pending'`
2. Admin reviews → `status = 'Approved'` or `'Rejected'`
3. If approved → `users.kyc_verified = TRUE`

---

### 5. `user_2fa` - Two-Factor Authentication
**Purpose**: Stores 2FA settings and secrets for enhanced security.

**Columns**:
- `id` (UUID) - Primary key
- `user_id` (UUID) - User (UNIQUE - one 2FA per user)
- `secret` (VARCHAR) - TOTP secret key
- `enabled` (BOOLEAN) - Whether 2FA is active
- `backup_codes` (TEXT[]) - Array of backup recovery codes
- `created_at` (TIMESTAMP) - When 2FA was set up
- `updated_at` (TIMESTAMP) - Last update

**Use Cases**:
- Two-factor authentication
- Account security enhancement
- Backup code management

**Relationships**:
- References: `users` (user_id)

---

## 💰 Central Bank Account Tables

### 6. `g2_central_account` - Fintech Central Bank Account
**Purpose**: The primary funding source for all user deposits. All deposits are debited from this account.

**Columns**:
- `id` (UUID) - Primary key
- `account_number` (VARCHAR) - Unique account number (e.g., 'Fintech-CB-001')
- `account_name` (VARCHAR) - Account name (default: 'Fintech Digital Wallet Central Account')
- `balance` (DECIMAL) - Current account balance
- `currency` (VARCHAR) - Currency code (default: 'RWF')
- `bank_name` (VARCHAR) - Bank name (default: 'Central Bank')
- `is_active` (BOOLEAN) - Whether account is active
- `created_at` (TIMESTAMP) - Account creation
- `updated_at` (TIMESTAMP) - Last update

**Use Cases**:
- Primary funding source for deposits
- Admin account management
- Financial monitoring
- Deposit availability control

**Relationships**:
- Referenced by: `g2_account_transactions` (g2_account_id)

**How It Works**:
- When user deposits → Balance decreases
- Admin can fund account → Balance increases
- All deposits must have sufficient balance in this account

---

### 7. `g2_account_transactions` - Central Account Ledger
**Purpose**: Complete transaction ledger for the Fintech Central Bank Account.

**Columns**:
- `id` (UUID) - Primary key
- `g2_account_id` (UUID) - Central account ID
- `transaction_type` (VARCHAR) - Type: `'Deposit'`, `'Withdrawal'`, `'Transfer'`, or `'InitialFunding'`
- `amount` (DECIMAL) - Transaction amount
- `user_transaction_id` (UUID) - Related user transaction (if applicable)
- `description` (TEXT) - Transaction description
- `balance_before` (DECIMAL) - Account balance before transaction
- `balance_after` (DECIMAL) - Account balance after transaction
- `created_at` (TIMESTAMP) - Transaction timestamp

**Use Cases**:
- Central account audit trail
- Financial reconciliation
- Deposit tracking
- Admin reporting

**Relationships**:
- References: `g2_central_account` (g2_account_id)
- References: `transactions` (user_transaction_id)

**Example**:
User deposits 50,000 RWF:
- `transaction_type = 'Deposit'`
- `amount = 50000.00`
- `balance_before = 10000000.00`
- `balance_after = 9950000.00`

---

## ⚙️ Configuration & Limits Tables

### 8. `system_settings` - System Configuration
**Purpose**: Stores system-wide configuration settings.

**Columns**:
- `id` (UUID) - Primary key
- `setting_key` (VARCHAR) - Unique setting identifier
- `setting_value` (TEXT) - Setting value
- `description` (TEXT) - What this setting does
- `category` (VARCHAR) - Setting category (default: 'general')
- `updated_at` (TIMESTAMP) - Last update
- `updated_by` (UUID) - Admin who updated it

**Use Cases**:
- System configuration management
- Feature flags
- Rate limits
- Business rules

**Relationships**:
- References: `users` (updated_by)

**Example Settings**:
- `commission_rate` = "10"
- `max_deposit_amount` = "1000000"
- `maintenance_mode` = "false"

---

### 9. `transaction_limits` - User Transaction Limits
**Purpose**: Enforces daily and per-transaction limits for users.

**Columns**:
- `id` (UUID) - Primary key
- `user_id` (UUID) - User
- `limit_type` (VARCHAR) - Type: `'daily_deposit'`, `'daily_withdrawal'`, `'daily_transfer'`, or `'transaction_amount'`
- `limit_amount` (DECIMAL) - Maximum amount allowed
- `current_usage` (DECIMAL) - Amount used today
- `reset_date` (DATE) - Date when limit resets
- `created_at` (TIMESTAMP) - When limit was set
- `updated_at` (TIMESTAMP) - Last update
- UNIQUE(user_id, limit_type, reset_date)

**Use Cases**:
- Fraud prevention
- Risk management
- Regulatory compliance
- Daily spending limits

**Relationships**:
- References: `users` (user_id)

**Example**:
- `limit_type = 'daily_deposit'`
- `limit_amount = 1000000.00`
- `current_usage = 500000.00`
- User can deposit up to 500,000 more today

---

## 📱 Notification Tables

### 10. `push_tokens` - Push Notification Tokens
**Purpose**: Stores device push notification tokens for sending notifications.

**Columns**:
- `id` (UUID) - Primary key
- `user_id` (UUID) - User
- `token` (VARCHAR) - Device push token
- `platform` (VARCHAR) - Platform: `'ios'`, `'android'`, or `'web'`
- `device_id` (VARCHAR) - Device identifier
- `created_at` (TIMESTAMP) - When token was registered
- `updated_at` (TIMESTAMP) - Last update
- UNIQUE(user_id, token)

**Use Cases**:
- Push notifications
- Transaction alerts
- KYC status updates
- Security alerts

**Relationships**:
- References: `users` (user_id)

---

## 🔗 Table Relationships Summary

```
users (1) ──┬──> (many) transactions (sender_id)
            ├──> (many) transactions (receiver_id)
            ├──> (many) wallet_logs
            ├──> (1) kyc_submissions
            ├──> (1) user_2fa
            ├──> (many) transaction_limits
            └──> (many) push_tokens

transactions (1) ──┬──> (many) wallet_logs
                   └──> (many) g2_account_transactions

g2_central_account (1) ──> (many) g2_account_transactions
```

---

## 📈 Indexes for Performance

All tables have indexes on frequently queried columns:
- `users`: email, phone
- `transactions`: sender_id, receiver_id
- `wallet_logs`: user_id
- `kyc_submissions`: user_id, status, submitted_at
- `g2_account_transactions`: g2_account_id, user_transaction_id
- `transaction_limits`: user_id
- `push_tokens`: user_id

---

## 🗑️ Removed Tables (No Longer Used)

The following tables were removed during cleanup:
- ❌ `jobs` - Job creation functionality removed
- ❌ `escrow_wallet` - Escrow system removed

---

## 💡 Key Design Decisions

1. **UUID Primary Keys**: All tables use UUIDs for better distributed system support
2. **Audit Trail**: `wallet_logs` provides complete balance change history
3. **Central Account**: All deposits come from single source (`g2_central_account`)
4. **KYC Tracking**: Separate `kyc_submissions` table tracks actual document submissions
5. **Transaction Types**: Simplified to only Deposit, Withdrawal, Transfer
6. **Role-Based**: Only two roles: Wallet Client and Admin

---

## 🔍 Common Queries

### Get user balance history
```sql
SELECT * FROM wallet_logs 
WHERE user_id = $1 
ORDER BY timestamp DESC;
```

### Get pending KYC requests
```sql
SELECT u.*, k.* 
FROM kyc_submissions k
JOIN users u ON k.user_id = u.id
WHERE k.status = 'Pending';
```

### Get central account balance
```sql
SELECT balance FROM g2_central_account 
WHERE is_active = true;
```

### Get user transaction history
```sql
SELECT * FROM transactions 
WHERE sender_id = $1 OR receiver_id = $1 
ORDER BY timestamp DESC;
```

---

**Last Updated**: After cleanup migration (removed jobs/escrow functionality)

