# Backup and Recovery Procedure

> **FICTIONAL SAMPLE — Lantern Ledger CPA is not a real business**

| | |
|---|---|
| Owner | Operations Director (Delphine) |
| Maintained with | Kettlerock IT Services (outsourced IT provider) |
| Version | 2.1 |
| Effective date | 2026-05-15 |
| Last reviewed | 2026-05-04 |
| Next review | 2027-05-04 |
| Status | Approved |
| Replaces | 04-backup-procedure-v1.md |

## 1. Purpose

This procedure defines what Lantern Ledger CPA backs up, how often, how backups are protected, and how files and systems are restored and tested. It replaces Version 1, which was written for the old FS01 file server that was retired when client files moved to SharePoint in 2025.

## 2. Roles

| Role | Responsibility |
|---|---|
| Operations Director | Owns this procedure, approves restore requests for whole folders or systems, receives test results |
| Kettlerock IT Services | Configures and monitors backup jobs, performs restores and restore tests, maintains the Ridgeback appliance |
| Engagement partners | Confirm that restored client files are complete and correct |

## 3. Scope

| System | What is backed up | Backup method |
|---|---|---|
| Application server (APP01) | Full server image, including the TaxForge Pro database and configuration | Ridgeback agent image backup |
| SharePoint Online | All firm sites, including every client folder | Ridgeback Microsoft 365 connector |
| OneDrive for Business | Every staff OneDrive | Ridgeback Microsoft 365 connector |
| Exchange Online | Every mailbox, including shared mailboxes | Ridgeback Microsoft 365 connector |
| LedgerLoop | Monthly export of every client company file, saved to SharePoint | Exported by the bookkeeping lead, then covered by the SharePoint backup |
| ParcelBox Portal | Not backed up separately; uploaded files are copied into SharePoint within one business day | Covered by the SharePoint backup |

Firm laptops are not backed up, because client files must be saved in SharePoint or OneDrive and not only on the laptop.

## 4. Backup schedule

All backups are written to the Ridgeback BX-400 backup appliance in the office server closet.

Backups run automatically: the Ridgeback BX-400 takes an image backup of APP01 every night at 11:00 p.m. and backs up SharePoint, OneDrive and Exchange Online every night at 1:00 a.m.

From January 15 to April 30, the appliance also takes an hourly incremental backup of APP01 between 7:00 a.m. and 9:00 p.m., because the TaxForge Pro database changes constantly during tax season.

| Restore points kept | Period |
|---|---|
| Hourly (tax season only) | 72 hours |
| Nightly | 60 days |
| Month-end | 12 months |
| Tax-season close (May 15) | 7 years |

## 5. Protecting the backups

Backup data on the Ridgeback appliance is encrypted with AES-256 at rest and in transit, and only two named Kettlerock engineers and the Operations Director have access to the backup console, each signing in with MFA.

The appliance is in the locked server closet, which only the Operations Director and Kettlerock hold keys for. The encryption passphrase is stored in Keyward in a vault shared only by the Operations Director and Kettlerock's service lead.

## 6. Monitoring

Kettlerock's RMM monitors every backup job. A failed or missed job raises a ticket automatically, and Kettlerock fixes it the same business day. Kettlerock sends the Operations Director a weekly backup summary and calls the Operations Director if any system has gone more than 48 hours without a good backup.

## 7. Restoring data

### 7.1 Requests

Staff request a restore through a Kettlerock ticket, copying the Operations Director, giving the file or mailbox, location and the last date it was known to be correct. Restores of a whole client folder, mailbox or system need the Operations Director's approval.

### 7.2 Restoring files, folders and mailboxes

1. Kettlerock selects the latest restore point that holds a good copy.
2. Kettlerock restores to a new location (a "Restored" subfolder or a recovered-items folder), never over the current data.
3. The requester or engagement partner checks the restored data and confirms in the ticket.
4. Kettlerock closes the ticket and records the restore in the restore log.

### 7.3 Restoring the application server

If APP01 fails, Kettlerock starts the latest good image as a virtual machine on the Ridgeback appliance, so TaxForge Pro can be used again within four business hours, and then rebuilds APP01 on repaired or replacement hardware.

### 7.4 Ransomware

If ransomware is suspected, the Incident Response Plan is followed first. Kettlerock checks restore points for signs of encryption before restoring, and restores only to clean, rebuilt systems.

## 8. Restore testing

Kettlerock tests restores every quarter by restoring one client folder from SharePoint, one mailbox and one TaxForge Pro client file, and the engagement partner confirms the restored data is complete.

Every December, Kettlerock also performs a full test recovery of APP01 as a virtual machine on the appliance and confirms TaxForge Pro opens and prints a return. Kettlerock reports each test result, how long the restore took, and any problems to the Operations Director, who keeps the reports with this procedure. A failed test is repeated within 30 days after the cause is fixed.

## 9. Escalation and outages

If the Ridgeback appliance itself fails, Kettlerock logs a priority ticket with Ridgeback Systems under the support contract and tells the Operations Director the same day. Ridgeback Systems ships a replacement unit next business day; Kettlerock then reseeds the image backup of APP01 and the Microsoft 365 backups and confirms to the Operations Director when the first good backup of every system in section 3 has completed.

During tax season, a backup failure on APP01 that is not fixed within four business hours is escalated to Kettlerock's service lead and to the Tax Partner, because the TaxForge Pro database is the system the firm can least afford to lose. Any restore request that would roll back the TaxForge Pro database as a whole is approved by the Tax Partner as well as the Operations Director, since returns prepared after the restore point would have to be re-entered.

## 10. Review

The Operations Director reviews this procedure every May after tax season, with Kettlerock, and whenever a system is added to or removed from the scope in section 3.

## 11. Change history

| Version | Date | Change |
|---|---|---|
| 2.0 | 2025-06-02 | Rewritten for SharePoint and the Ridgeback appliance; replaces Version 1 |
| 2.1 | 2026-05-15 | Added hourly tax-season backups and LedgerLoop export |
