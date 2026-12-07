# Backup Procedure (Version 1)

> **FICTIONAL SAMPLE — Lantern Ledger CPA is not a real business**

| | |
|---|---|
| Owner | Office Manager (role since merged into Operations Director) |
| Version | 1.2 |
| Effective date | 2023-01-09 |
| Last reviewed | 2024-01-15 |
| Next review | 2025-01-15 |
| Status | Superseded by 05-backup-and-recovery-procedure-v2.md |

> This version is kept for reference only. It describes the backup arrangements in place before the firm moved its files to SharePoint and replaced the old file server. Use 05-backup-and-recovery-procedure-v2.md for all current backup and restore work.

## 1. Purpose

This procedure describes how Lantern Ledger CPA backs up its office file server and the TaxForge Pro database so that client files can be recovered after a hardware failure, accidental deletion or ransomware attack.

## 2. Scope

The following systems are backed up under this procedure:

| System | Contents | Location |
|---|---|---|
| FS01 file server | Shared drives (S:, T:, P:) holding client folders, scanned source documents and firm administration files | Office server closet |
| TaxForge Pro database | Current and prior-year returns | FS01 file server |
| Office Manager's PC | Firm accounting file and payroll exports | Front office |

Email is held by our email host and is not backed up by the firm.

## 3. Backup schedule

| Backup | When | Destination |
|---|---|---|
| Incremental backup of FS01 | Every night at 10:00 p.m. | Office NAS (NAS-02) |
| Full backup of FS01 | Every Saturday at 6:00 p.m. | Office NAS (NAS-02) |
| TaxForge Pro database export | Every night at 9:30 p.m. | FS01, then included in the nightly backup |
| Office Manager's PC | Every Friday at noon | Office NAS (NAS-02) |

The backup software emails a success or failure report to the Office Manager and to Kettlerock IT Services each morning.

## 4. Weekly offline copy

Every Friday afternoon, the Office Manager copies the latest full backup from the NAS to one of two encrypted USB hard drives, disconnects the drive, and takes it home, so that one complete copy is always offline and away from the office network.

The two drives (labeled WEEK-A and WEEK-B) are rotated so that the drive brought back on Friday is the one overwritten that day. Each drive is protected with a password held in the firm password manager. If the Office Manager is away, the Managing Partner takes the drive home instead.

## 5. Retention

- Nightly incremental backups are kept for 14 days on the NAS.
- Weekly full backups are kept for eight weeks on the NAS.
- The two rotating USB drives hold the two most recent weekly full backups.
- At the end of each tax season (May), one full backup is kept on a separate drive for seven years, stored in the fireproof safe.

## 6. Monitoring

The Office Manager checks the morning backup email every business day. Two failures in a row are reported to Kettlerock IT Services by phone. Kettlerock checks the NAS disk health monthly during its site visit.

## 7. Restores

### 7.1 Requesting a restore

Staff who need a deleted or damaged file restored email the Office Manager with the file name, folder and the approximate date it was last correct. The Office Manager asks Kettlerock to restore it.

### 7.2 Restore steps

1. Kettlerock locates the most recent backup that contains a good copy of the file.
2. Kettlerock restores the file to a "Restored" folder next to the original location, so that the current version is not overwritten.
3. The staff member checks the restored file and moves it into place.
4. The Office Manager records the restore in the restore log.

### 7.3 Full server recovery

If FS01 fails completely, Kettlerock restores the latest full backup and the following incrementals to replacement hardware. If the NAS is also unavailable, the most recent USB drive is used.

## 8. Testing

Kettlerock restores a sample folder from the NAS twice a year, in June and December, and the Office Manager records the result. The USB drives are test-read once a year.

## 9. Known limitations

The following limitations were accepted by the Managing Partner when this procedure was approved:

- Email is not backed up by the firm; recovery of deleted email depends on the email host's own retention, which is 30 days.
- Staff laptops are not backed up. Staff are told to save all client work to the S: drive and not to the laptop.
- The NAS sits in the same closet as FS01, so a fire or flood in the closet could affect both. The rotating USB drives are the protection against this.
- Restores of the full server have never been tested end to end; the twice-yearly test covers single folders only.

These limitations are to be revisited when the file server is replaced.

## 10. Responsibilities

| Role | Responsibility |
|---|---|
| Office Manager | Checks backup reports, rotates the USB drives, keeps the restore log |
| Kettlerock IT Services | Configures backup jobs, fixes failures, performs restores and tests |
| Managing Partner | Deputy for drive rotation; approves this procedure |

## 11. Review

This procedure is reviewed every year in January by the Office Manager.

## 12. Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2021-02-01 | First version |
| 1.1 | 2022-01-10 | Added TaxForge Pro database export |
| 1.2 | 2023-01-09 | Added second rotating USB drive |
