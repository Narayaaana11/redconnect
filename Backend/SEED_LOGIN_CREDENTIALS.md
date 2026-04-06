# RedConnect Seed Login Credentials

Use these credentials after running:

```bash
npm run seed
```

Default password for all demo accounts:

- `demo123`

## Role-Based Demo Accounts

| Role        | Email                         | Password |
| ----------- | ----------------------------- | -------- |
| donor       | demo.donor@redconnect.in      | demo123  |
| receiver    | demo.receiver@redconnect.in   | demo123  |
| patient     | demo.patient@redconnect.in    | demo123  |
| hospital    | demo.hospital@redconnect.in   | demo123  |
| admin       | demo.admin@redconnect.in      | demo123  |
| camp_admin  | demo.campadmin@redconnect.in  | demo123  |
| super_admin | demo.superadmin@redconnect.in | demo123  |

## Existing Seed Accounts (also valid)

| Role     | Email                                   | Password |
| -------- | --------------------------------------- | -------- |
| admin    | admin.godavari@redconnect.in            | demo123  |
| hospital | hospital.kakinada@redconnect.in         | demo123  |
| receiver | receiver.kakinada@redconnect.in         | demo123  |
| receiver | receiver.eluru@redconnect.in            | demo123  |
| donor    | saiteja.kakinada@redconnect.in          | demo123  |
| donor    | lakshmi.rajamahendravaram@redconnect.in | demo123  |
| donor    | venkataramana.amalapuram@redconnect.in  | demo123  |
| donor    | anusha.tuni@redconnect.in               | demo123  |
| donor    | kiran.bhimavaram@redconnect.in          | demo123  |
| donor    | sravani.eluru@redconnect.in             | demo123  |
| donor    | anil.tadepalligudem@redconnect.in       | demo123  |

## Notes

- Frontend role normalization maps `patient` to `receiver` dashboard and maps `camp_admin`/`super_admin` to admin dashboard views.
- If you change password logic in `scripts/seed.js`, update this file accordingly.
