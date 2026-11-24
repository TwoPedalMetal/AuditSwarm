# CIS Controls v8.1 and Implementation Group 1

_Research pack, November 2026. Citations `[n]` refer to [sources.md](sources.md)._

## What the CIS Controls are

The CIS Critical Security Controls are a prioritized set of safeguards against the most
common attacks on systems and networks, published by the Center for Internet Security and
mapped to many legal, regulatory and policy frameworks [1].

- **Structure:** 18 Controls containing 153 Safeguards [3][6][7]. A Control is a topic
  (for example, account management or data recovery). A Safeguard is one specific action
  under it, identified as `Control.Safeguard` (for example `11.4`).
- **Implementation Groups (IGs):** every safeguard is assigned to IG1, IG2 or IG3. IG1 has
  56 safeguards; IG2 adds 74 (130 total); IG3 adds the last 23 (all 153) [2][6].
- **Attributes on each safeguard:** an asset class (Devices, Software, Data, Users,
  Network, and Documentation) and a security function (Govern, Identify, Protect, Detect,
  Respond, Recover) [6]. Our `framework/cis-ig1-scope.json` does not store these
  attributes; it stores domain groupings of our own.

## Who IG1 is for

CIS defines IG1 as "essential cyber hygiene", an emerging minimum standard for all
enterprises and the on-ramp to the Controls [2]. CIS describes the typical IG1 enterprise
as small to medium-sized, with limited IT and security expertise, a priority of staying
operational, and low tolerance for downtime. IG1 safeguards should be implementable with
limited expertise, aim to stop general, non-targeted attacks, and work with small-office
commercial off-the-shelf hardware and software [2].

That profile fits our target user (a small professional office such as a dental practice)
and the threat data in [small-business-security-gaps.md](small-business-security-gaps.md).

## What changed in v8.1

v8.1 was published in June 2024 (June 24, 2024 per [7]) as an iterative update to v8 [1].
Per CIS [1]:

- Added the **Govern** security function from NIST CSF 2.0 and realigned function mappings
  to CSF 2.0.
- Revised asset classes and their mappings to safeguards (Documentation was added as an
  asset class [6]).
- Expanded glossary definitions for reserved words such as "plan", "process" and
  "sensitive data". This matters for a policy audit: CIS's own definitions of "process"
  and "plan" set the bar for what a documented process looks like. We have not reproduced
  those definitions (license, below); assessors should read them at the source.
- Fixed typos and clarified some thin safeguard descriptions.
- Design principles: context, coexistence (alignment with other frameworks) and
  consistency (little or no change for existing users) [1].

Totals stayed at 18 Controls and 153 Safeguards, and IG assignments did not change [7]
(secondary source; consistent with [3]).

## License check and what it means for this repo

**Result (verified):** CIS Controls content is licensed under Creative Commons
Attribution-NonCommercial-NoDerivatives 4.0 International [4][5]. CIS's clarification [4]
says you may copy and redistribute the content for non-commercial purposes if you (i) give
credit to CIS and (ii) link the license; if you remix, transform or build upon the Controls
you may not distribute the modified material; users must refer to
cisecurity.org/controls to get current guidance; commercial use needs prior CIS approval.

**What this means for AuditSwarm:**

1. We never paste CIS safeguard text into the repo, prompts, the browser bundle or
   reports. Embedding safeguard text inside our prompts, rubrics and generated reports
   would plausibly count as "building upon" and then distributing the material.
2. We store only safeguard **IDs** plus **our own one-line summaries** and a link to the
   source (`https://www.cisecurity.org/controls/v8-1`). See
   `framework/cis-ig1-scope.json` and decision D-002 in
   [decision-log.md](decision-log.md).
3. Every surface that names the framework credits CIS and links the source and license.
4. The project is a non-commercial class project. Any commercial use would need CIS
   approval [4].
5. Our summaries are paraphrases written to help an agent recognise evidence. They are not
   a substitute for the official wording, and a human reviewer should check the official
   text when a finding matters.

_Not legal advice. This is our reading of the published terms._
