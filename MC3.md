# MC-3 local demo

Open [Find help](http://127.0.0.1:8086/#chat/help) as a guest. Search for Jagtial and check the call and email links. Search for Markapuram to see a referral to Prakasam. Choose **Use my location** to sort by approximate straight-line distance to each office area. A denied location request leaves search available.

The snapshot in `src/aid.json` was compiled on 19 December 2026 from the [AP directory](https://andhrapradesh.nalsa.gov.in/dlsas/) and [Telangana directory](https://telangana.nalsa.gov.in/directory/). The 47 entries include two Hyderabad authorities. The 15 AP districts without their own listing have suggested referral contacts. Confirm jurisdiction by phone. Coordinates approximate towns or neighbourhoods. The directories share a mobile number for Warangal and West Godavari, so both entries use published landlines with the Indian country code.

## Access demo

Run the following in PowerShell from the project folder with the app running. It uses Chrome, the local database and temporary accounts. It deliberately consumes the local sign-in and preview quotas. Allow a minute before signing in again or repeating the test.

```powershell
. .\local-db.ps1
try { .\.venv\Scripts\python.exe evaluation\mc3.py } finally { Remove-Item Env:NYAYA_DB_PASSWORD }
```

For a manual demonstration, register separate accounts and note the account number beside the role in chat. Leave one as citizen. Run the following once per staff account and enter the account number and role when prompted. This local operator command invalidates that account's sessions and records the change.

```powershell
. .\local-db.ps1
try { .\.venv\Scripts\python.exe tools\set_role.py } finally { Remove-Item Env:NYAYA_DB_PASSWORD }
```

- Citizens can save their own chats. Save a test greeting, then delete it in Chat history.
- Volunteers can also see **Activity**, with 24-hour action counts.
- Admins also see **Audit log**. Find the chat deletion by time and account number. No role can open another person's saved chats.
- In the browser network panel, inspect the response to `/#chat/audit` while signed in as a citizen or volunteer. The API returns 403. Guests get 401.
- Per local client address the server allows 15 combined authentication attempts, 60 requests per chat, preview or dictation route and 240 overall each minute. Excess requests return 429 with Retry-After. Counters reset on restart.

API credentials stay in the ignored `backend/.env`. The local launcher imports the Windows-protected Docker password from the existing ignored bootstrap file on first use. No staff passwords are bundled. Guest guidance requires no account. New chats start with saving disabled.
