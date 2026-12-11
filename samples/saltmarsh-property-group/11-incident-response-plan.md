# Incident Response Plan

> **FICTIONAL SAMPLE — Saltmarsh Property Group is not a real business**

| | |
|---|---|
| Owner | Operations Director (Malcolm) |
| Approved by | Managing Director |
| Version | 1.3 |
| Effective date | 2024-02-01 |
| Last reviewed | 2024-10-07 |
| Next review | 2025-10-07 |
| Status | Approved |

## 1. Purpose

1.1 This plan sets out how Saltmarsh Property Group recognises, reports, manages and learns from security incidents: events that put the confidentiality, integrity or availability of Group or client information at risk.

1.2 The aim is to limit harm to tenants, landlords and the Group, to restore normal working quickly, and to meet our legal duties, including notifying the data protection regulator and affected people when required.

## 2. Scope

2.1 This plan applies to all staff at the head office, the Eastmere branch and the Fenwick branch, and to Ridgeline Technology Partners when it acts on the Group's behalf.

2.2 Examples of security incidents include:

- tenant, applicant or landlord information sent to the wrong person;
- a lost or stolen laptop, phone, tablet, key or paper file;
- a ransom message, or files that suddenly cannot be opened;
- a staff account that has been taken over or is sending unusual messages;
- a payment made to a fraudster after a fake bank-detail change;
- a key-safe code or property access details given to the wrong person;
- a supplier telling us that our data has been exposed on their systems.

## 3. Roles

3.1 **Incident lead.** The Operations Director is the incident lead and is responsible for managing the Group's response to every reported security incident.

3.2 **Deputy incident lead.** If the Operations Director cannot be reached within one hour, the Office Manager acts as incident lead until the Operations Director is available.

3.3 The incident lead:

- decides whether a report is a security incident and how serious it is;
- calls in Ridgeline and any other help needed;
- decides who needs to be told, including the Managing Director, the insurer, the regulator, the police, clients and affected people;
- keeps the incident log;
- closes the incident and arranges the review.

3.4 **Ridgeline Technology Partners** contains and investigates technical incidents on the incident lead's instructions, including resetting accounts, isolating devices and restoring data.

3.5 **Managing Director** is told about every incident rated High or Critical, and approves any notification to clients, the regulator or the press.

## 4. Reporting a suspected incident

4.1 Any member of staff who suspects a security incident must report it within 30 minutes of noticing it by phoning the Ridgeline helpdesk and telling their line manager.

4.2 Out of office hours, staff phone the Ridgeline out-of-hours number and send a Teams message to the Operations Director.

4.3 When reporting, staff should:

1. say what they saw, when it happened, and which account, device or tenant is affected;
2. stop using an affected computer but leave it switched on;
3. disconnect an affected computer from the network (unplug the cable or turn off Wi-Fi) if it shows a ransom message;
4. not delete suspicious emails, which may be needed for the investigation;
5. not try to investigate or fix the problem themselves;
6. not discuss the incident with tenants, landlords or anyone outside the Group.

4.4 The Ridgeline helpdesk records each report and passes it to the incident lead straight away.

4.5 Staff will never be disciplined for reporting a suspected incident in good faith, including one they caused by mistake.

## 5. Severity

| Severity | Examples | Incident lead must be told |
|---|---|---|
| Low | Single misdirected email of Internal information, recovered unread | Same working day |
| Medium | Lost phone; misdirected Restricted information; one compromised account | Within 1 hour |
| High | Several compromised accounts; fraud payment; loss of tenant identity documents | Immediately |
| Critical | Ransomware; loss of a line-of-business system; large data exposure | Immediately |

## 6. Response steps

6.1 **Assess.** The incident lead confirms what has happened, decides the severity and opens an entry in the incident log.

6.2 **Contain.** The incident lead asks Ridgeline to take the actions needed to stop the harm spreading, for example blocking sign-in to an account, resetting passwords and MFA, isolating a device, or wiping a lost device remotely. For a fraudulent payment, the Finance Manager contacts the bank immediately.

6.3 **Notify.** The incident lead decides, with the Managing Director, who must be told. Where personal information is involved and the incident is likely to result in a risk to people's rights, the regulator must be told within 72 hours of the Group becoming aware of it. The insurer is told of any incident rated High or Critical within 24 hours.

6.4 **Recover.** Ridgeline restores systems and data under the Backup and Recovery Procedure. The incident lead confirms with the information owner that normal working can resume.

6.5 **Review.** Within 10 working days of closing a High or Critical incident, the incident lead holds a review with the people involved, records the lessons learned, and agrees actions with owners and dates.

## 7. Incident log

7.1 The incident lead records each incident in the incident log on the Operations Director's SharePoint site, including: the date and time reported; who reported it; what happened; the severity; the actions taken and by whom; who was notified and when; the date closed; and the lessons learned.

7.2 Incident log entries are kept for six years.

## 8. Contacts

8.1 The incident lead uses the Incident and Emergency Contact List to reach staff, suppliers, the insurer and the authorities. Contacts are not repeated in this plan.

## 9. Testing

9.1 The Operations Director runs a tabletop exercise of this plan once a year with the Office Manager, a Branch Operations Manager and Ridgeline.

## 10. Review

10.1 The Operations Director reviews this plan every year, after each High or Critical incident, and after each tabletop exercise.

## Appendix A — Quick reporting card

Display this card at each reception desk and in each staff kitchen.

| If you notice... | Do this |
|---|---|
| A ransom message or locked files | Unplug the network cable or turn off Wi-Fi; leave the computer on; phone the Ridgeline helpdesk |
| A lost or stolen device | Phone the Ridgeline helpdesk so the device can be locked and wiped |
| An email sent to the wrong person | Tell your line manager and phone the Ridgeline helpdesk |
| A request to change bank details that seems odd | Do not act on it; tell your line manager |
| An MFA prompt you did not start | Deny it; phone the Ridgeline helpdesk |

Report within 30 minutes. If in doubt, report it.

## Appendix B — Scenario checklists for the incident lead

### B.1 Misdirected email

1. Ask the sender to recall the message in Outlook and to email the recipient asking them to delete it and confirm by reply.
2. Record what information was sent and to whom.
3. Decide whether the regulator and the tenant or landlord must be told.

### B.2 Lost or stolen device

1. Ask Ridgeline to lock the device and, if it is not recovered within 24 hours, wipe it remotely.
2. Ask Ridgeline to sign the user out of all Microsoft 365 sessions and reset their password.
3. If the device was stolen, obtain a crime reference number from the police.
4. Update the IT Asset Register.

### B.3 Compromised account

1. Ask Ridgeline to block sign-in, reset the password and remove MFA methods.
2. Ask Ridgeline to check the mailbox for forwarding rules and sent items, and the sign-in logs for other affected accounts.
3. Warn recipients of any fraudulent emails sent from the account.

### B.4 Payment fraud

1. The Finance Manager phones the bank fraud line immediately to try to stop or recall the payment.
2. Report the fraud to the national fraud and cybercrime reporting service and obtain a reference.
3. Tell the cyber insurer within 24 hours.
4. Check LeaseHarbor for any other bank-detail changes made in the same period.

### B.5 Ransomware

1. Ask Ridgeline to isolate affected devices and to suspend synchronisation of OneDrive and SharePoint.
2. Do not pay or contact the attackers. Tell the cyber insurer immediately and follow its instructions.
3. Agree a restore point with Ridgeline under the Backup and Recovery Procedure.

## Appendix C — Incident log fields

| Field | Notes |
|---|---|
| Incident number | SPG-INC-year-number |
| Date and time reported | From the Ridgeline helpdesk ticket |
| Reported by | Name and office |
| Description | What happened, which systems, accounts, devices or people are affected |
| Severity | Low, Medium, High or Critical (section 5) |
| Actions taken | Each action, who took it and when |
| Notifications | Who was told, when, and by whom |
| Personal data involved? | Yes or no, with categories and approximate number of people |
| Date closed | When normal working resumed and no further action was needed |
| Lessons learned | From the review in section 6.5 |

## Version history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2022-11-01 | First issue |
| 1.1 | 2023-06-05 | Severity table added |
| 1.2 | 2023-11-13 | Annual review; insurer notification timescale added |
| 1.3 | 2024-02-01 | Out-of-hours reporting route; quick reporting card |
