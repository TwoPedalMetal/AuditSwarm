# Backup and Recovery Procedure

> **FICTIONAL SAMPLE — Saltmarsh Property Group is not a real business**

| | |
|---|---|
| Owner | Operations Director (Malcolm), with Ridgeline Technology Partners |
| Approved by | Operations Director |
| Version | 3.0 |
| Effective date | 2026-08-03 |
| Last reviewed | 2026-07-27 |
| Next review | 2027-07-27 |
| Status | Approved |

## 1. Purpose

1.1 This procedure sets out which Group data is backed up, how often, where the backups are kept and how they are protected, how data is restored, and how restores are tested. It makes sure the Group can recover its information after accidental deletion, a failed system, a supplier failure or a ransomware attack.

1.2 The Operations Director owns this procedure, which defines the backup scope in section 3, the restore steps in section 7 and the quarterly restore tests in section 8, and reviews it every year.

## 2. Roles

| Role | Responsibility |
|---|---|
| Operations Director | Owns this procedure; approves restore requests for whole systems; receives the backup reports and test results |
| Ridgeline Technology Partners | Configures and monitors backups; carries out restores and restore tests; reports monthly |
| Information owners | Request restores of their information and confirm restored data is complete |
| Office Manager | Passes restore requests from staff to Ridgeline |

## 3. What is backed up

3.1 The Group does not run its own servers. Its data is held in cloud services, and the backup scope is therefore defined by service:

| Data | Where it is held | Backup method | Frequency |
|---|---|---|---|
| Email, calendars and Teams chats | Microsoft 365 | Harborline Cloud Backup, connected to the Microsoft 365 tenant | Three times a day |
| OneDrive and SharePoint files | Microsoft 365 | Harborline Cloud Backup | Three times a day |
| Tenancy, landlord and maintenance records | LeaseHarbor | Full export through the LeaseHarbor data export service into Harborline | Nightly |
| Accounting and client money ledgers | Ledgerwise | Full export through the Ledgerwise backup connector into Harborline | Nightly |
| Job sheets, photographs and timesheets | FixTrack | Full export through the FixTrack data export service into Harborline | Nightly |
| VaultKey password vault | VaultKey | Encrypted vault export into Harborline | Weekly |

3.2 Microsoft 365 data is backed up automatically three times a day, and LeaseHarbor, Ledgerwise and FixTrack data is backed up automatically every night, without any member of staff needing to start the backup.

3.3 Devices are not backed up separately. Staff must save Group files to OneDrive or SharePoint, not to the local disk, so that they are included in the backups above. OneDrive known-folder redirection is applied to all computers so that Desktop and Documents are saved to OneDrive.

3.4 Ridgeline must add any new system that holds Group data to the table in section 3.1 before it goes into use, and the Operations Director approves the change to this procedure.

## 4. Retention of backups

4.1 Backups are kept as follows:

- three-times-daily Microsoft 365 backups: 30 days;
- nightly backups: 90 days;
- the last nightly backup of each month: 7 years, to match the longest retention period in the Data Classification and Handling Policy.

## 5. Protection of backups

5.1 All backup data is encrypted with AES-256 while it is stored in Harborline and is sent to Harborline over encrypted connections. Harborline holds the encryption keys in its key management service, and Ridgeline cannot read backup data outside the Harborline console.

5.2 Access to the Harborline console is limited to two named Ridgeline engineers and the Operations Director, each with their own named account and multi-factor authentication.

5.3 The Harborline console accounts are separate from the Group's Microsoft 365 accounts. A Microsoft 365 administrator account cannot sign in to Harborline or change backup settings.

5.4 The Operations Director's Harborline account is read-only: it can view reports and backup status but cannot delete backups or change retention.

5.5 Harborline stores backup data in data centres in the United Kingdom.

5.6 Changes to backup retention or deletion of any backup require approval by the Operations Director, recorded on a Ridgeline change ticket.

## 6. Monitoring

6.1 Harborline sends an alert to the Ridgeline helpdesk whenever a backup fails or does not run. Ridgeline investigates each failed backup on the same working day and re-runs it.

6.2 Ridgeline sends the Operations Director a monthly backup report showing the success rate for each item in section 3.1, any failures and how they were resolved, and the storage used.

## 7. Restoring data

7.1 **Single items.** A member of staff who needs a deleted email, file or record restored asks the Office Manager, who raises a ticket with Ridgeline. Ridgeline restores the item to its original location, or to a "Restored" folder if the original has been changed since, and confirms with the member of staff.

7.2 **Whole mailboxes, sites or systems.** A restore of a whole mailbox, SharePoint site or line-of-business system must be approved by the Operations Director. Ridgeline agrees the restore point with the information owner, restores the data, and the information owner checks that it is complete before staff use it.

7.3 **Line-of-business systems.** LeaseHarbor, Ledgerwise and FixTrack restores are carried out with the supplier's support team: Ridgeline provides the export from Harborline, and the supplier imports it into a new or cleared environment.

7.4 **Ransomware or account compromise.** Where data may have been altered by an attacker, Ridgeline restores from a point before the earliest sign of compromise, chosen with the Operations Director.

7.5 Ridgeline records each restore on the helpdesk ticket, including what was restored, the restore point and the time taken.

## 8. Restore testing

8.1 Ridgeline carries out a test restore every quarter of a sample of data from each item in section 3.1, and a full test restore of one line-of-business system each year in rotation (LeaseHarbor, then Ledgerwise, then FixTrack).

8.2 Each test records the data restored, the restore point, the time taken, whether the data was complete and readable, and any problems found. The information owner confirms the restored data is correct.

8.3 Test results are sent to the Operations Director within 10 working days of the test. Problems found are logged and fixed, and the test is repeated.

8.4 The annual full test checks that the Group could recover each system within the recovery targets in Appendix A.

## 9. Review

9.1 The Operations Director reviews this procedure every year with Ridgeline, after each annual full restore test, and when a system is added or removed.

## Appendix A — Recovery targets

| System | Maximum data loss | Target time to restore |
|---|---|---|
| Microsoft 365 email and files | 8 hours | 1 working day |
| LeaseHarbor | 24 hours | 2 working days |
| Ledgerwise | 24 hours | 2 working days |
| FixTrack | 24 hours | 3 working days |
| VaultKey | 7 days | 1 working day |

## Appendix B — Backup storage design

B.1 Harborline Cloud Backup is run under a Harborline account held in the Group's name, separate from the Microsoft 365 tenant and from Ridgeline's own systems.

B.2 A second copy of every nightly backup is written to an immutable storage vault in a separate Harborline region and locked for 90 days, so that it cannot be changed or deleted by anyone, including Ridgeline and Group administrators.

B.3 The monthly backups kept for 7 years are stored in the same immutable vault with a 7-year lock.

B.4 If Ridgeline stops providing services to the Group, the Harborline account and the immutable vault remain under the Group's control and continue to run.

## Appendix C — Restore test record

| Field | Example |
|---|---|
| Test date | 2026-10-14 |
| System and data tested | SharePoint, Lettings site, 50 sample files |
| Restore point used | 2026-10-13 23:00 |
| Restored to | Test site in the Microsoft 365 tenant |
| Time taken | 22 minutes |
| Complete and readable? | Yes, 50 of 50 files opened |
| Checked by (information owner) | Head of Lettings |
| Problems found and actions | None |
| Sent to Operations Director | 2026-10-16 |

## Version history

| Version | Date | Change |
|---|---|---|
| 2.0 | 2025-07-07 | Annual review; VaultKey added |
| 2.1 | 2026-05-05 | FixTrack added after Brackwater acquisition |
| 3.0 | 2026-08-03 | Annual review; immutable vault and 7-year monthly copies; recovery targets |
