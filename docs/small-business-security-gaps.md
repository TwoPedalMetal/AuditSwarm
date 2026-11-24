# Common small-business security gaps

_Research pack, November 2026. Citations `[n]` refer to [sources.md](sources.md)._
_Primary reader: the `gap-planner` agent (with [questionnaires-and-cyber-insurance.md](questionnaires-and-cyber-insurance.md))._

## The threat picture in numbers

- **Ransomware dominates SMB breaches.** The 2026 Verizon DBIR (SMB = fewer than 1,000
  employees) found ransomware in 83% of SMB breaches, use of stolen credentials in 39% and
  exploited vulnerabilities in 30% (n = 7,152 SMB breaches) [8]. The 2025 DBIR reported 88%
  [9].
- **About 96%** of ransomware victims whose size was known were SMBs [8].
- **How attackers got in:** ransomware victims had compromised credentials (38%) or
  unpatched vulnerabilities in edge devices (29%) [8]. Initial access for SMB breaches was
  exploitation of vulnerabilities 26%, credential abuse 13%, phishing 9% [8].
- **Third parties** were involved in 55% of SMB breaches and the human element in 45% [8].
- **Phishing** is the most common attack businesses notice (85% of UK businesses that
  identified an attack) [16].
- **Planning is thin:** only 25% of UK businesses had a formal incident response plan, and
  34% had written guidance on who to notify [15].

Caveat: the DBIR's "SMB" goes up to 999 staff, and the UK survey covers all business sizes.
Figures for 5–20 person offices specifically: not verified.

## The gaps, and the safeguards that address them

| Gap | Why it matters | Guidance | Our safeguards |
|---|---|---|---|
| **MFA gaps** (email only, or no MFA on remote access, admin or vendor logins) | Stolen credentials are a top action in SMB breaches [8] | CISA: require MFA, phishing-resistant where possible [10][11]; MFA for remote and admin access [12] | 6.3, 6.5 (6.4 remote network access is out of scope for v1) |
| **Shared or everyday admin accounts** | One phished admin login compromises everything; shared logins break accountability | CISA: strong passwords and MFA for admin access [12] | 5.2, 5.4, 6.5 |
| **No offboarding** (departed staff and old vendors keep access) | Live, unmonitored credentials | Specific statistic not verified; a common insurer question [32] | 6.2, 5.3 |
| **Untested backups** | Backups that fail to restore are found only during an incident | CISA: test restores [12] | 11.1, 11.2 |
| **No offline or isolated copy** | Ransomware encrypts or deletes reachable backups | FTC: keep backups not connected to the network [13]; CISA: isolate backups [12] | 11.4, 11.3 |
| **Unpatched devices, EOL software, old router firmware** | Exploited vulnerabilities and unpatched edge devices [8] | NCSC: turn on automatic updates [14]; CISA: track patch percentage [10] | 7.3, 7.4, 2.2, 12.1, 9.1 |
| **Phishing and social engineering** | Most common attack noticed [16]; leads to credential theft | CISA: train staff to avoid phishing [11] | 14.1, 14.2, 14.3, 9.2 |
| **No incident response plan** | Slow, improvised response; missed notifications | Only 25% have a formal plan [15] | 17.1, 17.2, 17.3, 14.6 |
| **Stale policies** (past review date, outdated systems or names) | Written controls no longer match reality | HIPAA requires periodic review [17]; OCR found risk analysis often missing or out of date [19][37] | All. Stale support caps a finding at `partial` |
| **Unencrypted laptops and phones** | Loss or theft exposes data | HHS 405(d) lists loss or theft of equipment as a top threat [20]; an encrypted lost device is presumed not a breach [37] | 3.6, 4.3 |
| **No inventory** | You cannot patch or protect what you do not know you have | HHS 405(d) asset management practice [20] | 1.1, 2.1 |

## Note on dental and healthcare practices (HIPAA Security Rule)

Our sample company is a **fictional** dental office. Real US dental practices that bill
electronically are usually HIPAA covered entities (general HIPAA background; not verified
from a fetched source). Points relevant to a policy audit:

- **Documentation is itself a requirement.** Security Rule policies and procedures must be
  documented, kept for 6 years, and reviewed periodically and updated when things change
  [17]. A practice whose policies are past their review date has a HIPAA problem as well as
  a weak CIS finding.
- **Backups are required.** The contingency plan standard includes a required data backup
  plan for retrievable exact copies of ePHI [18].
- **Risk analysis is the most common failure.** OCR's audits found most entities failed to
  meet risk analysis and risk management requirements [19][37]. Risk analysis is not one of
  our 32 safeguards. The report should mention it as a HIPAA item outside CIS IG1 scope.
- **Small-practice threats:** HHS 405(d) guidance for small healthcare organizations focuses
  on ransomware, email phishing, loss or theft of equipment or data, and insider or
  accidental data loss [20].
- **Regulation in flux:** HHS proposed a Security Rule update in January 2025 that would make
  MFA and encryption explicit requirements [22]. As of November 2026 it is still a
  proposal, with a final rule targeted for July 2027 [21]. Do not describe these as
  current legal requirements.
- **Recognized security practices:** OCR considers whether recognized security practices
  were in place for the prior 12 months in some enforcement and audit activity [23]. CIS
  Controls are often cited as one such practice (not verified from a primary source).

AuditSwarm is not a HIPAA compliance assessment. These notes help the gap-planner explain
why a gap matters to a healthcare client.
