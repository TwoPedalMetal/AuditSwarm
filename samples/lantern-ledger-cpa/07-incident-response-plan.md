# Incident Response Plan

> **FICTIONAL SAMPLE — Lantern Ledger CPA is not a real business**

| | |
|---|---|
| Owner | Operations Director (Delphine) |
| Approved by | Managing Partner (Arthur) |
| Version | 3.0 |
| Effective date | 2026-10-01 |
| Last reviewed | 2026-09-14 |
| Next review | 2027-09-14 |
| Status | Approved |

## 1. Purpose

This plan tells everyone at Lantern Ledger CPA what to do when something goes wrong with our systems or client data: who is in charge, how to report, and how we contain the problem, recover and meet our duties to clients, our insurer and the authorities.

## 2. What counts as an incident

A security incident is any event that could harm the confidentiality, integrity or availability of client or firm information. Examples:

- a phishing email that someone clicked, or credentials entered on a fake sign-in page;
- MFA prompts the staff member did not start;
- ransomware, a ransom note, or files that suddenly cannot be opened;
- a lost or stolen laptop, phone, paper file or USB drive;
- a client file sent to the wrong client, or uploaded to the wrong portal account;
- a request to change a client's refund or bank details that turns out to be fraudulent;
- an alert from Bastion EDR or a warning from Kettlerock;
- anyone in the office who should not be there.

## 3. Roles

The Operations Director is the Incident Lead and manages every security incident, and the Managing Partner acts as Incident Lead whenever the Operations Director is unavailable.

| Role | Responsibilities during an incident |
|---|---|
| Incident Lead | Decides the severity, directs the response, approves containment steps, keeps the incident log, decides who must be notified |
| Deputy Incident Lead (Managing Partner) | Leads when the Operations Director cannot be reached within 30 minutes; approves notifications to clients and authorities |
| Kettlerock IT Services | Technical investigation, containment and recovery under the managed services agreement, including its 24/7 emergency line |
| Engagement partners | Identify affected clients and handle client communication approved by the Incident Lead |
| All staff | Report promptly, follow instructions, keep evidence |

## 4. Reporting an incident

Staff must report any suspected security incident to the Incident Lead within one hour of noticing it, by phone and by email to security@lanternledger.example, even outside business hours.

If the Incident Lead does not answer the phone within 30 minutes, staff call the Deputy Incident Lead, then Kettlerock's emergency line. Phone numbers are in the Incident Contact List, which every staff member can open from the "Emergency" folder in Keyward. Suspected phishing emails are also reported with the Report Phish button in Outlook.

When reporting, staff say what they saw, when, which device or account is involved and what they have already done. Staff must not switch off an affected laptop, delete emails, or contact the attacker. If ransomware is suspected, staff disconnect the laptop from Wi-Fi and unplug its network cable but leave it powered on.

## 5. Severity levels

| Level | Description | Examples | Response |
|---|---|---|---|
| 1 – Low | Contained, no client data exposed | A phishing email reported but not clicked | Kettlerock handles; logged |
| 2 – Medium | One account or device affected; client data possibly exposed | A clicked phishing link; a lost encrypted laptop | Incident Lead directs; Kettlerock investigates the same day |
| 3 – High | Client data exposed, or several systems affected | A compromised mailbox; a misdirected tax return | Incident Lead and Managing Partner; insurer notified |
| 4 – Critical | Firm-wide outage or ransomware | Encrypted files on the application server | All partners; insurer's breach response line; outside counsel |

## 6. Response steps

1. **Report and log.** The Incident Lead opens an incident log entry with the time, reporter and first facts.
2. **Assess.** The Incident Lead and Kettlerock set a severity level within two hours.
3. **Contain.** Kettlerock disables compromised accounts, resets passwords, revokes sessions, isolates affected devices through Bastion EDR and blocks malicious senders.
4. **Investigate.** Kettlerock works out what happened, which accounts, devices and clients are affected, and keeps evidence (logs, emails, device images).
5. **Recover.** Kettlerock restores data under the Backup and Recovery Procedure and confirms systems are clean before they return to use.
6. **Notify.** The Incident Lead and Managing Partner decide who must be told (section 7).
7. **Review.** Within 30 days of closing a level 2 or higher incident, the Incident Lead holds a lessons-learned meeting and records the actions agreed.

## 7. Notification

Notification duties depend on the data involved and where the affected clients live. For any level 3 or 4 incident the Incident Lead:

- notifies Granite Mutual Insurance, our cyber insurer, within 48 hours, using its breach response line;
- involves outside counsel before any notice goes to clients or regulators;
- notifies the relevant tax authority's stakeholder liaison when taxpayer data may have been stolen, so that fraudulent returns can be watched for;
- reports suspected crime to the Alder Falls Police Department;
- notifies affected clients in writing without unreasonable delay once counsel confirms the content.

Contact details for every person and organization above are kept in the Incident Contact List (08-incident-contact-list.md), which this plan relies on. Staff must not speak to the media about an incident; enquiries go to the Managing Partner.

## 8. Specific scenarios

### 8.1 Ransomware

Disconnect, do not power off, report by phone. Kettlerock isolates affected devices, checks the scope on APP01 and in SharePoint, and restores only after the source is removed. The firm does not pay a ransom without the agreement of all partners, counsel and the insurer.

### 8.2 Lost or stolen device

Report within one hour. Kettlerock locks or wipes the device through Intune and confirms in the Device Register whether it was encrypted. A police report is made for theft.

### 8.3 Misdirected client file

Ask the recipient to delete the file and confirm in writing, remove it from the portal, and report it. The engagement partner and Incident Lead decide whether the client must be told.

### 8.4 Payment or refund fraud

If a client's refund or bank details may have been changed fraudulently, the engagement partner calls the client on the number on file the same day, and the Incident Lead contacts the client's bank through the client.

## 9. Testing and review

The Incident Lead runs a tabletop exercise with the partners and Kettlerock every September, before the annual review of this plan. The plan is also reviewed after every level 3 or 4 incident. The Operations Director reviews this plan every year in September and issues the updated version to all staff.

## 10. Incident log fields

Every incident log entry records:

| Field | Example |
|---|---|
| Incident number | 2026-07 |
| Date and time reported | 2026-03-02 14:10 |
| Reported by | Staff accountant |
| Description | Clicked a link in an email posing as a client organizer |
| Severity | 2 – Medium |
| Systems and accounts affected | One Microsoft 365 account |
| Clients possibly affected | None identified |
| Actions taken, with times | Password reset and sessions revoked 14:35; mailbox rules checked 15:00 |
| Notifications made | None required |
| Date closed and lessons learned | 2026-03-04; add the sender pattern to the tax-season reminder |

## 11. Records

The incident log, evidence and lessons-learned notes are kept by the Operations Director for seven years in a restricted SharePoint site.
