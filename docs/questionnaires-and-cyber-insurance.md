# Vendor questionnaires and cyber-insurance applications

_Research pack, November 2026. Citations `[n]` refer to [sources.md](sources.md)._
_Primary reader: the `gap-planner` agent._

Small businesses meet security requirements in two places: **vendor security
questionnaires** from customers and partners, and **cyber-insurance applications** at
purchase or renewal. Both ask much the same questions, and both increasingly expect
evidence behind the answers [32][33].

## Common questionnaires

| Questionnaire | Owner | Typical use |
|---|---|---|
| SIG / SIG Lite | Shared Assessments | Third-party risk. SIG Lite is for basic due diligence or a first pass before the full SIG [29] |
| CAIQ / CAIQ-Lite | Cloud Security Alliance | Documents security controls in cloud (IaaS/PaaS/SaaS) offerings; v4 is aligned to the Cloud Controls Matrix [30] |
| HECVAT | EDUCAUSE with Internet2 and REN-ISAC | Higher-education buyers assess vendors on security, privacy, accessibility and compliance [31] |

Question counts and exact wording vary by version. We did not reproduce them (these are
licensed or controlled documents; not verified in full).

## What cyber-insurance applications ask

The sources below are IT providers and security vendors describing applications. They are
secondary and could be biased, but they agree with each other [32][33][34]:

- **MFA** on email, remote access/VPN, cloud admin consoles, privileged accounts, and
  sometimes the backup system. This is the item underwriters press hardest, and gaps here
  are a common reason for a decline [32][33].
- **EDR** (not plain antivirus) on nearly all endpoints, often with 24/7 monitoring [32][34].
- **Backups:** how often, encrypted or not, whether one copy is offline, immutable or
  separate, and when a restore was last tested [32][34].
- **Patching:** a defined timeline for critical patches (examples run from 14 to 15 days)
  [33][34].
- **Training:** security awareness training and phishing simulations [32][34].
- **Privileged access:** separate admin accounts, least privilege, stale-account reviews,
  vendor access [32].
- **Incident response:** a written plan, ideally exercised in a tabletop [32][33].
- **Other:** email filtering and SPF/DKIM/DMARC; no exposed RDP; call-back verification
  for payment changes; past incidents; types of data held [32][33][34].

Inaccurate answers can put a future claim at risk [34]. This is why AuditSwarm separates
"written policy says so" (`met`) from "proven to operate" (not tested).

## Mapping common questions to our in-scope safeguards

| Common question | In-scope safeguard IDs | Coverage note |
|---|---|---|
| MFA on email and cloud apps? | 6.3 | Direct |
| MFA on remote access (VPN, RDP, remote tools)? | 6.3 (partly) | 6.4 (remote network access MFA) is IG1 but out of scope for v1 |
| MFA on admin and privileged accounts? | 6.5 | Direct |
| Separate admin accounts and least privilege? | 5.4, 3.3 | Direct |
| Unique passwords, no shared logins? | 5.2 | Direct |
| Access removed promptly when staff or vendors leave? | 6.2, 5.3 | Direct |
| EDR or anti-malware on all endpoints? | 10.1 | IG1 asks for anti-malware. EDR and 24/7 monitoring go beyond IG1 |
| Backups: how often? | 11.2 | Direct |
| Backups: offline, immutable or separate copy? | 11.4 | Direct |
| Backups: encrypted and access-restricted? | 11.3 | Direct |
| Restore last tested when? | 11.1 | Policy can state a test cadence; proof of a test is operating evidence (out of scope) |
| Critical patches within N days? | 7.3, 7.4, 12.1 | Direct (OS, apps, network firmware) |
| Any end-of-life software? | 2.2, 9.1 | Direct |
| Asset or device inventory? | 1.1, 2.1 | Direct |
| Laptops encrypted? | 3.6 | Direct |
| Data retention and secure disposal? | 3.1, 3.5 | Direct |
| Host firewall and screen lock? | 4.5, 4.3 | Direct |
| Web or DNS filtering? | 9.2 | Direct |
| Email filtering, SPF/DKIM/DMARC? | none | Out of scope (DMARC is not IG1) |
| Security awareness training? | 14.1, 14.3 | Direct |
| Phishing training or simulations? | 14.2 | Simulations themselves are operating evidence |
| Call-back verification for payment changes? | 14.2 (partly) | Training only; a finance process control is out of scope |
| Written incident response plan? | 17.1, 17.2, 17.3, 14.6 | Direct. Tabletop exercises are IG2+ / operating evidence |
| Vendor / third-party management? | none | 15.1 (service provider inventory) is IG1 but out of scope for v1 |
| Exposed RDP / external scan? | none | Technical testing, out of scope |

**How the gap-planner should use this:** when ranking fixes, put first the gaps that map to
the most-asked insurer questions: MFA (6.3, 6.5), isolated and tested backups (11.4, 11.1),
patching (7.3, 7.4) and the IR plan (17.x). These are both the highest-risk gaps for SMBs
[8] and the most likely to affect insurability [32][33].
