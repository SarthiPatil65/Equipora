# Equipora — Maharashtra Multi-District & Request Access Setup

All SMS / OTP code (`convex/sms.ts`, `otpVerifications`, `trustedDevices`) has been completely removed and replaced with a **zero-cost, zero-chat, zero-SMS Request Access** architecture:

```text
          Maharashtra (Admin)
          /        |        \
   Kolhapur     Satara     Sangli     ← District Managers (1 regionId each)
      ↓           ↓          ↓
   Customer    Customer   Customer    ← Scoped by regionId + O(1) counters
```

## 1. Security & Performance Summary
- **Manager Request Access**: Managers choose their own username (e.g., `MGR-KOL-001`), select their district, and create their own **Secret Access Key** (min. 8 chars). Stored only as a **salted `SHA-256` hash** — nobody ever transmits or sees raw keys.
- **Admin Approval**: Accounts start as `accessStatus: "pending"`, `isActive: false` until Maharashtra Admin approves them at `/admin/managers`.
- **Brute-Force Lockout**: 5 failed attempts locks the account for **15 minutes** and logs `auth.account_locked`.
- **`O(1)` Dashboard Counters**: Each `regions` document maintains `customerCount`, `newEnquiryCount`, `contactedEnquiryCount`, and `closedEnquiryCount` atomically inside write mutations — dashboards never scan full tables.
- **Strict Backend Isolation**: Every Convex query/mutation calls `requireSession`, `resolveAuthorizedRegionId`, and `assertRegionOwnership`.

## 2. Bootstrap / Migration Command (Windows PowerShell)

1. Push the updated schema & functions:
   ```powershell
   npx convex dev
   ```
2. Seed **Kolhapur**, **Satara**, **Sangli**, **HQ / Unassigned** and set your Super Admin Secret Access Key (replace `ADMIN-HQ-001` / key with your own):
   ```powershell
   npx convex run migrations:bootstrapMaharashtra '{\"superAdminUsername\":\"ADMIN-HQ-001\",\"superAdminAccessKey\":\"ChangeMe@2026\",\"superAdminName\":\"Maharashtra Admin\"}'
   ```
   *(If you already have an `ADMIN-HQ-001` user from before, this command safely adds `accessKeyHash` + `accessKeySalt` without deleting anything.)*

## 3. Daily Flow
1. **Manager** opens `/admin/login` → **Request Access** → submits username, district, and own key.
2. **Maharashtra Admin** signs in at `/admin/login` → opens **`/admin/managers`** → clicks **Approve** (or **Reject**).
3. **Manager** signs in at `/admin/login` → lands directly on **`/regional`** showing only their district.
