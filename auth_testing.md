# Auth Testing Guide - SII Berbasis Website

## Step 1: MongoDB Verification
```bash
mongosh
use inventory_db
db.users.find({}, {nama:1, email:1, role:1}).pretty()
db.users.findOne({role: "admin"}, {password_hash: 1})
```
Expected: bcrypt hash starts with `$2b$`

## Step 2: API Testing
```bash
# Login
curl -c cookies.txt -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@inventory.com","password":"admin123"}'

# Check current user
curl -b cookies.txt http://localhost:8001/api/auth/me

# List users (admin only)
curl -b cookies.txt http://localhost:8001/api/users

# List barang (all roles)
curl -b cookies.txt http://localhost:8001/api/barang

# Dashboard stats
curl -b cookies.txt http://localhost:8001/api/dashboard/stats
```

## Step 3: Role-based Access Test
```bash
# Login as petugas
curl -c /tmp/petugas_cookies.txt -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"petugas@inventory.com","password":"petugas123"}'

# Try to access users (should return 403)
curl -b /tmp/petugas_cookies.txt http://localhost:8001/api/users
```

## Expected Results
- Admin can access all endpoints
- Petugas gets 403 on /api/users
- Peminjam gets only their own data from /api/peminjaman
