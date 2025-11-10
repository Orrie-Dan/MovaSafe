# Wallet Backend API

Express.js backend for the Fintech Digital Wallet system.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment:**
   - Copy `.env.example` to `.env`
   - Update database credentials

3. **Run migrations:**
   ```bash
   npm run migrate
   ```

4. **Start server:**
   ```bash
   npm start       # Production
   npm run dev     # Development
   ```

## API Documentation

### Authentication Required

Most endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

### Response Format

Success:
```json
{
  "message": "Success message",
  "data": { ... }
}
```

Error:
```json
{
  "error": "Error message",
  "errors": [ ... ] // For validation errors
}
```

## Environment Variables

- `DB_HOST` - PostgreSQL host
- `DB_PORT` - PostgreSQL port
- `DB_NAME` - Database name
- `DB_USER` - Database user
- `DB_PASSWORD` - Database password
- `JWT_SECRET` - Secret for JWT tokens
- `JWT_EXPIRES_IN` - Token expiration (default: 7d)
- `PORT` - Server port (default: 3000)
- `COMMISSION_RATE` - Commission percentage (default: 10)
