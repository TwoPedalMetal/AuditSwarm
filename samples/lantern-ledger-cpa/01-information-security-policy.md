# Information Security Policy

> **FICTIONAL SAMPLE — Lantern Ledger CPA is not a real business**

| | |
|---|---|
| Owner | Operations Director (Delphine) |
| Approved by | Managing Partner (Arthur) |
| Version | 4.0 |
| Effective date | 2026-03-01 |
| Last reviewed | 2026-02-16 |
| Next review | 2027-02-16 |
| Status | Approved |

## 1. Purpose

Lantern Ledger CPA prepares tax returns, keeps books and provides advisory services for individuals and small businesses in and around Alder Falls. Our clients hand us some of the most sensitive information they have: Social Security numbers, bank and brokerage statements, payroll records and prior-year returns. This policy sets the firm-wide security rules that protect that information and the systems we use to handle it.

This policy is the top of our policy set. Detailed standards and procedures sit underneath it (section 4) and must be read together with it. Where a lower-level document is more specific, the more specific rule applies.

## 2. Scope

This policy applies to:

- all 25 permanent staff, including the four partners, managers, senior and staff accountants, bookkeepers and administrative staff;
- seasonal tax preparers hired for the January to April filing season;
- contractors and interns who are given a firm account;
- every firm-owned laptop, phone, server and network device, and every cloud service the firm subscribes to;
- any other device used to work on client files, as described in the Remote Work and Tax Season Policy.

## 3. Roles and responsibilities

| Role | Responsibilities |
|---|---|
| Managing Partner | Accountable for information security at the firm. Approves this policy and any exception rated high risk. Acts as deputy for the Operations Director. |
| Operations Director | Owns this policy and the standards beneath it. Approves access requests, manages the relationship with our IT provider, and leads incident response. |
| Kettlerock IT Services | Our outsourced IT provider under a managed services agreement. Administers Microsoft 365, the application server, firm laptops and phones, the office network and backups, and runs the service desk. |
| Partners and managers | Make sure their teams follow this policy, especially during tax season when workloads are highest. |
| All staff | Follow this policy, protect client information, complete required security training and report suspected incidents promptly. |

Kettlerock IT Services works from its own office and connects to our systems remotely through its remote monitoring and management (RMM) platform. A Kettlerock engineer is on site at our Alder Falls office every Tuesday morning and by appointment.

## 4. Policy framework

| Document | What it covers |
|---|---|
| Information Security Policy (this document) | Roles, accounts, passwords, MFA, account lifecycle, network |
| Endpoint and Software Standard | Device register, laptop and phone configuration, updates, malware protection, approved software |
| Data Handling and Client Portal Policy | Classification, handling, retention, disposal and the client file-exchange portal |
| Backup and Recovery Procedure | What is backed up, how often, how backups are protected and how restores are tested |
| Security Awareness Program | Staff training and phishing simulations |
| Incident Response Plan | Who leads incidents and how staff report them |
| Incident Contact List | Phone numbers for staff, vendors, insurer and authorities |
| Remote Work and Tax Season Policy | Working from home, peak-season arrangements and seasonal staff |

## 5. Accounts and passwords

Each person who works for the firm receives an individual Microsoft 365 account, and that account is used to sign in to firm laptops, email, Teams, SharePoint and OneDrive.

Every user must have their own individual account and a unique password of at least 15 characters, and passwords must never be shared with anyone or reused across accounts.

Generic or shared logins (for example a "frontdesk" or "scanner" account used by several people) are not permitted for any system that holds client data. Staff store work passwords in Keyward, the firm's password manager, which Kettlerock deploys to every firm laptop and phone. Keyward generates random passwords for every system that supports them. If a password may have been exposed, the account holder changes it immediately and tells the Operations Director.

Kettlerock may not ask a staff member for their password. Password resets are done by Kettlerock through the Microsoft 365 admin center after the staff member confirms their identity by a call-back to the number on file.

## 6. Multi-factor authentication

Multi-factor authentication (MFA) adds a second check, such as an approval in the Microsoft Authenticator app, to every sign-in.

Multi-factor authentication is required for every Microsoft 365 account, including Outlook email, Teams, OneDrive and SharePoint, on every device.

MFA is also required for the Kettlerock-managed VPN used to reach the application server from outside the office, and for Keyward. Text-message codes are not accepted for any of these; staff use the Microsoft Authenticator app on their firm or personal phone.

Multi-factor authentication is required for every administrative sign-in, including Microsoft 365 administrator roles, the Kettlerock RMM console, the office gateway management interface, the backup console and the client portal administration settings.

The rules for MFA on the client file-exchange portal are set in the Data Handling and Client Portal Policy.

## 7. Account lifecycle

### 7.1 New staff

The hiring manager submits a new-starter form to the Operations Director at least three business days before the start date. The Operations Director approves it and raises a ticket with Kettlerock, which creates the Microsoft 365 account, enrolls the laptop and phone, and sets up TaxForge Pro and the client portal. Seasonal preparer accounts are created with an end date of May 15.

### 7.2 Role changes

When someone moves to a different team or role, the Operations Director tells Kettlerock which accounts and shared folders the person no longer uses, and Kettlerock removes that access within five business days.

### 7.3 Leavers

When a staff member leaves, the Operations Director raises an offboarding ticket, and Kettlerock disables the person's Microsoft 365, VPN, TaxForge Pro and client portal access and removes them from Keyward no later than the end of their last working day.

The same day, the Operations Director collects the firm laptop, phone, building key fob and any paper files, and Kettlerock remotely wipes any firm device that is not returned. For an unplanned departure, access is disabled before the person is told, wherever possible. Seasonal preparer accounts are disabled automatically on May 15 unless the Operations Director has extended them in writing. Kettlerock closes the ticket only after the Operations Director confirms every item on the checklist is complete.

### 7.4 Inactive accounts

On the first business day of each quarter, Kettlerock runs a sign-in report and disables any Microsoft 365 account with no sign-in for 45 days, and sends the list to the Operations Director.

TaxForge Pro user accounts and client portal staff accounts are not included in this quarterly review, because they are managed inside those applications.

## 8. Network infrastructure

The Alder Falls office network has a staff network, a separate guest Wi-Fi network for clients and visitors, and a printer segment. Client laptops and visitor phones must use the guest network only. The office internet connection is provided by a local fiber carrier, with a cellular backup line for tax season.

Our network posture is built on a proactive, intelligence-led lifecycle approach: the infrastructure stack is continuously optimized, hardened and kept aligned with industry best practice, with firmware hygiene embedded as a core principle.

## 9. Acceptable use

Firm systems are provided for firm business. Limited personal use of email and the internet is acceptable if it does not interfere with work or expose client data. Staff must not:

- forward client data to personal email accounts or upload it to personal cloud storage;
- install software that is not on the authorized list in the Endpoint and Software Standard;
- connect unknown USB drives to firm laptops;
- let family members or others use a firm device;
- discuss client matters in public places where they could be overheard.

Every new hire signs the Acceptable Use acknowledgment on their first day.

## 10. Exceptions

Any exception to this policy or the standards beneath it must be requested in writing to the Operations Director, with the business reason and the period needed. Exceptions are recorded in the exception register, which Kettlerock keeps in the shared IT folder, and expire after no more than 12 months. High-risk exceptions need the Managing Partner's approval.

## 11. Enforcement

Breaking this policy may lead to disciplinary action, up to and including dismissal, and for contractors to termination of the engagement. Serious or deliberate misuse of client data may also be reported to the relevant professional and regulatory bodies.

## 12. Review

The Operations Director reviews this policy every year in February, and after any significant incident or change in services, and presents changes to the partners for approval.
