# MVP scope: 32 CIS v8.1 IG1 safeguards

_Research pack, November 2026. Citations `[n]` refer to [sources.md](sources.md)._

**Source of truth:** `framework/cis-ig1-scope.json` is the machine-readable scope. This page
is a readable copy. If they ever disagree, the JSON wins; fix this page.

Summaries are AuditSwarm's own paraphrases, not CIS text (license: see
[cis-controls-ig1.md](cis-controls-ig1.md)). Official wording:
https://www.cisecurity.org/controls/v8-1 [1].

All 32 are IG1 safeguards. IG1 has 56 safeguards in total [2]. The 32 are grouped into 8
domains, one assessor agent per domain.

## Safeguards by domain

### Identity & access (`identity-access`, 6 safeguards, assessor: `identity-access-assessor`)

| ID | Domain | Our one-line summary | IG1 |
|---|---|---|---|
| 5.2 | identity-access | Every account has its own unique password; long passwords or MFA are expected, and passwords are never shared or reused. | Yes |
| 5.3 | identity-access | Accounts unused for a set period (CIS suggests 45 days) are found and disabled. | Yes |
| 5.4 | identity-access | Admin rights live only on separate admin accounts; people use a non-admin account for daily work like email and browsing. | Yes |
| 6.2 | identity-access | There is a defined process to remove or disable access promptly when someone leaves or changes role. | Yes |
| 6.3 | identity-access | Internet-facing apps and services (email, cloud apps, vendor portals) require multi-factor authentication. | Yes |
| 6.5 | identity-access | All administrative access requires multi-factor authentication. | Yes |

### Asset inventory (`asset-inventory`, 3 safeguards, assessor: `asset-inventory-assessor`)

| ID | Domain | Our one-line summary | IG1 |
|---|---|---|---|
| 1.1 | asset-inventory | A detailed, regularly reviewed inventory of all devices (computers, servers, network gear) is kept. | Yes |
| 2.1 | asset-inventory | A regularly reviewed inventory of authorized software is kept. | Yes |
| 2.2 | asset-inventory | Only software that is still supported by its vendor is authorized; unsupported software is flagged and replaced or excepted. | Yes |

### Endpoint & patching (`endpoint-patching`, 4 safeguards, assessor: `endpoint-patching-assessor`)

| ID | Domain | Our one-line summary | IG1 |
|---|---|---|---|
| 4.3 | endpoint-patching | Devices lock automatically after a short period of inactivity (CIS suggests 15 minutes or less on workstations). | Yes |
| 7.3 | endpoint-patching | Operating system updates are applied automatically on a regular schedule. | Yes |
| 7.4 | endpoint-patching | Application updates are applied automatically on a regular schedule. | Yes |
| 10.1 | endpoint-patching | Anti-malware software is installed and maintained on all devices. | Yes |

### Data protection (`data-protection`, 4 safeguards, assessor: `data-protection-assessor`)

| ID | Domain | Our one-line summary | IG1 |
|---|---|---|---|
| 3.1 | data-protection | A documented data management process covers sensitivity, ownership, handling, retention and disposal, and is reviewed regularly. | Yes |
| 3.3 | data-protection | Access to data is limited by permissions so people only reach the data their job needs. | Yes |
| 3.5 | data-protection | Data and storage media are disposed of securely, matched to the data's sensitivity. | Yes |
| 3.6 | data-protection | Laptops and other end-user devices holding sensitive data are encrypted. | Yes |

### Backup & recovery (`backup-recovery`, 4 safeguards, assessor: `backup-recovery-assessor`)

| ID | Domain | Our one-line summary | IG1 |
|---|---|---|---|
| 11.1 | backup-recovery | A documented data recovery process defines what is backed up, how restores are done and tested, and is reviewed regularly. | Yes |
| 11.2 | backup-recovery | Backups of in-scope systems run automatically, at least weekly or more often for critical data. | Yes |
| 11.3 | backup-recovery | Backup data is protected with the same care as the original, such as encryption and restricted access. | Yes |
| 11.4 | backup-recovery | At least one copy of backup data is kept isolated (offline, offsite or immutable cloud) from the main network. | Yes |

### Network & email (`network-email`, 4 safeguards, assessor: `network-email-assessor`)

| ID | Domain | Our one-line summary | IG1 |
|---|---|---|---|
| 4.5 | network-email | A firewall is enabled and managed on end-user devices, blocking by default except allowed services. | Yes |
| 9.1 | network-email | Only fully supported, current browsers and email clients are allowed. | Yes |
| 9.2 | network-email | DNS filtering is used to block access to known malicious domains. | Yes |
| 12.1 | network-email | Network equipment (router, firewall, Wi-Fi) runs current, supported firmware, reviewed regularly. | Yes |

### Security awareness (`security-awareness`, 4 safeguards, assessor: `security-awareness-assessor`)

| ID | Domain | Our one-line summary | IG1 |
|---|---|---|---|
| 14.1 | security-awareness | A security awareness program trains all staff at hire and at least once a year, and the content is reviewed regularly. | Yes |
| 14.2 | security-awareness | Staff are trained to recognize social engineering such as phishing, pretexting and tailgating. | Yes |
| 14.3 | security-awareness | Staff are trained on authentication best practices such as MFA, password managers and keeping credentials private. | Yes |
| 14.6 | security-awareness | Staff are trained to recognize a possible security incident and how to report it. | Yes |

### Incident response (`incident-response`, 3 safeguards, assessor: `incident-response-assessor`)

| ID | Domain | Our one-line summary | IG1 |
|---|---|---|---|
| 17.1 | incident-response | One named person (plus a backup) is responsible for managing incident handling. | Yes |
| 17.2 | incident-response | Contact details for everyone who must be told about an incident (staff, vendors, insurer, authorities) are kept current. | Yes |
| 17.3 | incident-response | A documented process tells staff how, when and to whom to report a suspected incident, and it is reviewed regularly. | Yes |


**Total: 32 safeguards** (6 + 3 + 4 + 4 + 4 + 4 + 4 + 3).

## Why these 32

1. **They match what insurers and questionnaires ask.** MFA, admin separation, offboarding,
   backups with an isolated copy, patching, anti-malware, training and an IR plan come up
   again and again on cyber-insurance applications [32][33][34]. See the mapping in
   [questionnaires-and-cyber-insurance.md](questionnaires-and-cyber-insurance.md).
2. **They cover the main SMB attack paths:** ransomware, stolen credentials and exploited
   vulnerabilities [8].
3. **They can be audited from policy text.** Each one has a clear "evidence looks like" in
   the JSON (what, who, how often) that a written policy can state. We left out safeguards
   that only make sense as technical configuration or log checks.
4. **They fit the architecture.** Eight domains of 3–6 safeguards keep each assessor call
   small enough for the function time limit (documented as 60 s [35], ~30 s in practice; D-017) and the concurrency cap of 4 (D-008).

## Out of scope for v1

- **IG2 and IG3 safeguards** (the other 97 of 153) [6], e.g. DMARC, centralised log
  collection, penetration testing, IR exercises.
- **Operating-effectiveness testing:** no logs, screenshots, configuration exports,
  sampling or interviews. Statuses describe written policy only.
- **IG1 safeguards we left out (24).** From our reading of the CIS IG1 list (IDs only;
  check against the official CIS spreadsheet, not verified there):
  1.2, 2.3, 3.2, 3.4, 4.1, 4.2, 4.4, 4.6, 4.7, 5.1, **6.1**, **6.4**, 7.1, 7.2, 8.1, 8.2,
  8.3, 10.2, 10.3, 14.4, 14.5, 14.7, 14.8, 15.1. Examples of why:
  - **6.1** (access granting process): overlaps heavily with 6.2 and 3.3 for a small
    office; left out to keep the identity domain at 6.
  - **6.4** (MFA for remote network access): many small offices have no VPN, and remote
    tools are partly covered by 6.3. A strong v2 candidate because insurers ask about it
    [32][33].
  - **8.x** (audit logs) and **10.2/10.3** (anti-malware signature updates, autorun):
    mainly technical settings with little to quote in a policy.
  - **15.1** (service provider inventory): a v2 candidate, since third parties appear in
    55% of SMB breaches [8].
- **Non-CIS requirements**, e.g. a HIPAA risk analysis [19]. The report may mention these
  but does not score them.
