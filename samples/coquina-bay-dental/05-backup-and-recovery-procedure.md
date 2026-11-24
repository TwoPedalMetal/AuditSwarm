# Backup and Recovery Procedure

> **FICTIONAL SAMPLE — Coquina Bay Dental is not a real business**

| | |
|---|---|
| Owner | Office Manager (Dana), with Harbor Point IT |
| Version | 3.2 |
| Effective date | 2026-06-01 |
| Last reviewed | 2026-05-20 |
| Next review | 2027-05-20 |

## 1. Purpose

This procedure describes what Coquina Bay Dental backs up, how often, where copies are kept, and how we restore data after a failure, mistake or attack.

## 2. Scope

Backups cover the practice-management server (the ShoreLine Practice Manager database and the file-server shared folders) and the imaging workstation in Operatory 2, which stores X-ray images before they are uploaded to TideView.

Microsoft 365 email and files are covered by Microsoft's service and are not part of this procedure.

## 3. Backup schedule

The practice-management server is backed up automatically every night at 11:00 p.m. to the TidePool backup appliance in the back office.

Harbor Point IT receives an alert if the nightly backup fails and reports failures to the Office Manager the next business day.

The imaging workstation is backed up manually to the TidePool appliance by the dental assistant when time allows.

## 4. Offsite copy

Every Friday the Office Manager copies the latest server backup to one of two external drives, disconnects it, and takes it offsite; the two drives are rotated weekly so one is always offsite and disconnected from the network.

The drive returned on Friday is reconnected only to receive the next weekly copy.

Backups are kept secure in line with industry best practices.

## 5. Restoring data

1. The Office Manager reports the problem to Harbor Point IT and agrees which data or system must be restored.
2. Harbor Point IT selects the most recent good backup from the TidePool appliance, or from the offsite drive if the appliance is unavailable.
3. Harbor Point IT restores the data to the original system or to a replacement machine.
4. The Office Manager and a dentist check that patient records and schedules open correctly before staff resume work.
5. The Office Manager records the date, what was restored and how long it took in the Restore Log.

## 6. Restore testing

Harbor Point IT performs a test restore of the ShoreLine database and a sample of shared folders every quarter, and the Office Manager records the result in the Restore Log.

A failed test must be fixed and re-tested within two weeks.

## 7. Responsibilities and review

- **Office Manager** — owns this procedure, rotates the offsite drives, keeps the Restore Log.
- **Harbor Point IT** — configures and monitors backups and performs restores and tests.

The Office Manager reviews this procedure with Harbor Point IT every year.
