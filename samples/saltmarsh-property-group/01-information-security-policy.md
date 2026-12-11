# Information Security Policy

> **FICTIONAL SAMPLE — Saltmarsh Property Group is not a real business**

| | |
|---|---|
| Owner | Operations Director (Malcolm) |
| Approved by | Managing Director |
| Version | 5.0 |
| Effective date | 2026-03-02 |
| Last reviewed | 2026-02-16 |
| Next review | 2027-02-16 |
| Status | Approved |

## 1. Purpose

1.1 This policy sets the information security rules for Saltmarsh Property Group ("Saltmarsh", "the Group"). It describes who is responsible for security, how people are given and lose access to Group systems, and the minimum rules for accounts, passwords and multi-factor authentication.

1.2 Saltmarsh manages residential and small commercial properties on behalf of landlords and owners' associations. We hold personal information about tenants, applicants, landlords and contractors, including identity documents, bank details, rent histories and maintenance records. Protecting that information is a condition of our management agreements and of our professional indemnity insurance.

1.3 More detailed standards and procedures sit beneath this policy. Where a standard is more specific than this policy, the standard applies, provided it has been approved by the Operations Director and is not marked as a draft.

## 2. Scope

2.1 This policy applies to all Saltmarsh employees, temporary staff and contractors, to the staff of Brackwater Maintenance Services, and to any third party who uses a Saltmarsh account or connects to a Saltmarsh system.

2.2 Saltmarsh operates from three offices:

| Office | Location | Approximate headcount |
|---|---|---|
| Head office | Quayside, Port Alder | 19 |
| Eastmere branch | Eastmere High Street | 7 |
| Fenwick branch | Fenwick Retail Park | 5 |

2.3 In April 2026 Saltmarsh acquired Brackwater Maintenance Services ("Brackwater"), a planned-maintenance and repairs contractor. Brackwater employs a field supervisor and eight field technicians, who work from vans and from a small yard unit attached to the Fenwick branch. Brackwater staff use Saltmarsh accounts for email and the Group's property management platform. Brackwater has kept a small number of its own operational policies while the two businesses are being brought together; those policies apply only to the people and equipment they name.

2.4 The policy covers every device and service used for Group business, including:

- Windows desktop computers and laptops at the three offices, including the shared front-desk computers in each reception area;
- company-issued iPhones, used by property managers, leasing agents and maintenance coordinators for email, calls, photographs and the tenant messaging app;
- company-issued iPads, used by area managers for property inspections and inventories;
- Android tablets issued to Brackwater field technicians for job sheets and photographs;
- the Group's cloud services listed in Appendix A.

## 3. Roles and responsibilities

3.1 **Managing Director** — approves this policy and accepts residual risk on behalf of the Group.

3.2 **Operations Director** — owns this policy, approves standards and exceptions, and is the Group's point of contact with our outsourced IT provider.

3.3 **Office Manager (head office)** — raises joiner, mover and leaver requests on behalf of all three offices and Brackwater, keeps the HR record of who works where, and maintains the incident and emergency contact list.

3.4 **Branch Operations Managers (Eastmere and Fenwick)** — make sure the staff at their branch follow this policy and the branch procedures that support it.

3.5 **Ridgeline Technology Partners ("Ridgeline")** — our outsourced IT provider under a managed services agreement. Ridgeline runs the Group's Microsoft 365 tenant, administers user accounts on our instructions, supports the computers and mobile devices, manages the office networks, runs backups and provides a helpdesk. Ridgeline staff act only on requests from the Office Manager or the Operations Director, except in an emergency.

3.6 **Line managers** — confirm the access their staff need and tell the Office Manager when someone joins, changes role or leaves.

3.7 **Everyone** — follows this policy and the Acceptable Use Policy, completes the security awareness training, and protects the accounts and devices they are given.

## 4. Supporting documents

4.1 The following approved documents support this policy:

- Acceptable Use Policy (current version);
- IT Asset, Software and Patch Management Standard;
- Data Classification and Handling Policy;
- Backup and Recovery Procedure;
- Security Awareness Program;
- Branch Front-Desk Operating Procedure;
- Incident Response Plan and the Incident and Emergency Contact List;
- Brackwater Field Devices Policy (Brackwater technicians only).

## 5. Accounts and passwords

5.1 Every person who uses a Group system must have their own named account, and accounts must not be shared between people.

5.2 Every account must use a unique password of at least 14 characters, and passwords must never be shared with, told to or written down for another person.

5.3 Staff must not reuse a Saltmarsh password on any other account, at work or at home. Each member of staff is given a VaultKey password manager account, which generates and stores their passwords.

5.4 Passwords are changed straight away if there is any sign that they may have been seen or exposed. Routine forced changes on a fixed schedule are not required, because they tend to push people towards weaker passwords.

5.5 Generic or role-based mailboxes (for example lettings@, repairs@ and accounts@) are set up as shared mailboxes that named users open from their own accounts; they do not have a sign-in of their own.

5.6 Ridgeline configures the Microsoft 365 tenant to reject passwords that appear on its list of commonly used and breached passwords.

## 6. Administrative accounts

6.1 Administrative access to any Group system is carried out only through a separate, named administrator account that belongs to one person and is used for nothing else.

6.2 Administrator accounts follow the naming pattern adm-firstname.surname and are not given a mailbox or a licence for Office applications. They must never be used to read email, browse the web or do everyday work.

6.3 Day-to-day user accounts, including those of the Operations Director and of Ridgeline staff, do not hold administrative rights on computers, Microsoft 365 or any other Group system.

6.4 The Group's administrator accounts are held by:

| System | Administrator accounts held by |
|---|---|
| Microsoft 365 tenant | Two named Ridgeline engineers; Operations Director (emergency use) |
| Windows computers | Named Ridgeline engineers |
| LeaseHarbor property management platform | Operations Director; Office Manager |
| Ledgerwise accounting | Finance Manager |
| FixTrack work-order app | Brackwater Field Supervisor |
| Office network equipment | Named Ridgeline engineers |

6.5 Any change to who holds an administrator account must be approved by the Operations Director in writing.

## 7. Multi-factor authentication

7.1 Multi-factor authentication (MFA) is required for every sign-in to an internet-facing service the Group uses, including Microsoft 365, LeaseHarbor, Ledgerwise, FixTrack, the TetherDesk remote support portal and the online banking portal.

7.2 All administrative access to any Group system, including every administrator account listed in section 6.4 and every Ridgeline engineer account, requires multi-factor authentication with no exceptions.

7.3 The approved second factors are the Microsoft Authenticator app with number matching, or a hardware security key issued by Ridgeline. Text-message codes are accepted only for the online banking portal, where the bank offers no other option.

7.4 Ridgeline enforces MFA through Microsoft 365 conditional access for every Microsoft 365 account and for the other services that sign in through Microsoft 365. LeaseHarbor and Ledgerwise enforce their own MFA, which the system administrator in section 6.4 keeps switched on.

7.5 New starters register their second factor on their first day, with the Office Manager or a Ridgeline engineer present to confirm their identity.

## 8. Joiners, movers and leavers

8.1 **Joiners.** The line manager completes a New Starter Access form and sends it to the Office Manager, listing the new starter's role, office and start date. The Office Manager passes the request to Ridgeline, who create the named Microsoft 365 account. The Office Manager then creates access to LeaseHarbor using the role profile that matches the job.

8.2 **Movers.** When someone changes role or office, their line manager tells the Office Manager, who asks Ridgeline and the relevant system administrators to change the person's access to match the new role and remove anything the new role does not need.

8.3 **Leavers.** When a member of staff leaves, the following steps are carried out:

1. The line manager confirms the leaving date to the Office Manager on the Leaver form.
2. The Office Manager raises a leaver ticket with Ridgeline.
3. Ridgeline blocks sign-in to the person's Microsoft 365 account, resets the password, signs the person out of all sessions and removes their registered MFA methods.
4. The Office Manager removes the person's LeaseHarbor access and, where relevant, asks the Finance Manager to remove Ledgerwise access and the Brackwater Field Supervisor to remove FixTrack access.
5. Ridgeline converts the mailbox to a shared mailbox for the line manager, if the line manager asks for it.
6. The line manager collects the person's laptop, phone, tablet, keys and building fobs and hands them to the Office Manager.
7. The Office Manager records each completed step on the Leaver form and files it in the HR record.

8.4 The Office Manager owns the leaver process for all three offices and for Brackwater.

## 9. Third parties and remote access

9.1 Some suppliers need remote access to Group systems, for example the supplier of the door-entry system at the head office and LeaseHarbor support staff. Remote access is given only through the TetherDesk remote support portal, which Ridgeline administers.

9.2 Each supplier engineer has their own named TetherDesk account protected by MFA, and every session must be approved by a Ridgeline engineer before it starts. Supplier engineers are not given Group user accounts.

9.3 Suppliers that handle Group or tenant data must sign a data processing agreement before access is given. The Operations Director keeps the register of these agreements.

## 10. Exceptions

10.1 Any exception to this policy must be requested in writing, approved by the Operations Director, recorded in the exceptions register with an expiry date of no more than 12 months, and reviewed before it expires. There are no approved exceptions to sections 5, 6 and 7 at the date of this version.

## 11. Compliance

11.1 Breaches of this policy may lead to disciplinary action. Ridgeline reports to the Operations Director each month on account changes and on any sign-in that was blocked by the MFA rules.

11.2 This policy is reviewed at least once a year by the Operations Director and after any significant incident or change to the business.

## Appendix A — Cloud services in use

| Service | Used for | Who uses it |
|---|---|---|
| Microsoft 365 | Email, calendars, Teams, OneDrive and SharePoint files | All staff, including Brackwater |
| LeaseHarbor | Property management: tenancies, rent ledgers, tenant portal, maintenance requests | Property and lettings staff, maintenance coordinators |
| Ledgerwise | Group accounts, client money ledgers, payroll | Finance team |
| FixTrack | Brackwater job sheets, photographs and timesheets | Brackwater staff, maintenance coordinators |
| TetherDesk | Remote support sessions for Ridgeline and approved suppliers | Ridgeline, approved supplier engineers |
| VaultKey | Password manager | All staff |
| Online banking portal | Client money and operating accounts | Finance team, Operations Director |

## Appendix B — Definitions

- **Account** — any sign-in to a Group system, device or cloud service.
- **Administrative access** — any sign-in that can change system settings, create or change accounts, install software or read other people's data.
- **Internet-facing service** — any system that can be reached from the internet, including all of the cloud services in Appendix A.
- **Ridgeline** — Ridgeline Technology Partners, the Group's outsourced IT provider.

## Version history

| Version | Date | Change |
|---|---|---|
| 4.0 | 2025-03-03 | Annual review; added VaultKey password manager |
| 4.1 | 2025-09-01 | Added TetherDesk remote support portal |
| 5.0 | 2026-03-02 | Annual review; added Brackwater Maintenance Services and FixTrack to scope; administrator account table |
