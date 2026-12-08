# Database Backup & Restore Procedure

Database: Azure Cosmos DB for MongoDB account `cosmosmongo-hostelmanagement13-68252`
(database `hostel_management`, read by the backend via `MONGODB_URI` / `DATABASE_NAME`).

## Backup configuration (see `infra/cosmos.tf`)

| Control | Setting |
| :--- | :--- |
| Automated backups | Continuous backup mode (always on, no schedule to manage) |
| Retention | 30 days (`Continuous30Days` tier) |
| Point-in-time recovery | Yes – any second within the last 30 days |
| Off-region storage | Account is replicated to `backup_secondary_location`; continuous backups are kept in every account region |
| Accidental deletion | `prevent_destroy` lifecycle guard on the account |

## Restore procedure (point-in-time)

Cosmos DB restores always go into a **new** account; the source account is never overwritten.

1. Pick the restore timestamp (UTC, ISO-8601) just before the incident.
2. Find the restorable account instance ID:
   ```bash
   az cosmosdb restorable-database-account list \
     --account-name cosmosmongo-hostelmanagement13-68252 \
     --query "[].{id:name, location:location, created:creationTime}" -o table
   ```
3. (Optional) Confirm the database/collections existed at that time:
   ```bash
   az cosmosdb mongodb restorable-database list \
     --instance-id <INSTANCE_ID> --location <REGION>
   ```
4. Restore into a new account (use the secondary region if the primary region is unavailable):
   ```bash
   az cosmosdb restore \
     --resource-group <RESOURCE_GROUP> \
     --account-name cosmosmongo-hostelmanagement13-68252 \
     --target-database-account-name cosmosmongo-hostelmanagement13-68252-restore \
     --restore-timestamp <YYYY-MM-DDTHH:MM:SSZ> \
     --location <REGION> \
     --databases-to-restore name=hostel_management
   ```
5. Validate the restored data (see checklist below).
6. Cut over: fetch the restored account's connection string
   (`az cosmosdb keys list --type connection-strings ...`), update the backend's
   `MONGODB_URI` secret, and restart the backend. Check `GET /api/health` returns `status: ok`.
7. Re-apply Terraform / import the restored account so it is managed with the same
   backup settings, then decommission the old account once no longer needed.

### Validation checklist
- [ ] `GET /api/health` returns `{"status": "ok", "database": "hostel_management"}`
- [ ] Document counts for `users`, `rooms`, `students`, `fees`, `complaints`, `visitors`, `notices` match expectations for the restore point
- [ ] Admin login works and the dashboard KPIs load

## Restore test record

A restore test **must** be performed and recorded here before go-live, and repeated at least annually.

| Date (UTC) | Performed by | Restore timestamp | Target account | Duration | Result / notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| _pending – required before go-live_ | | | | | |
