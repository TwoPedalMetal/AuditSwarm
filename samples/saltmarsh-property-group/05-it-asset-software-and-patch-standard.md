# IT Asset, Software and Patch Management Standard

> **FICTIONAL SAMPLE — Saltmarsh Property Group is not a real business**

| | |
|---|---|
| Owner | Operations Director (Malcolm), with Ridgeline Technology Partners |
| Approved by | Operations Director |
| Version | 3.2 |
| Effective date | 2026-07-01 |
| Last reviewed | 2026-06-22 |
| Next review | 2027-06-22 |
| Status | Approved |

## 1. Purpose

1.1 This standard describes how Saltmarsh Property Group keeps track of its devices and software, which software it allows, and how devices and software are kept up to date. It supports the Information Security Policy.

1.2 Most of the work described here is carried out by Ridgeline Technology Partners ("Ridgeline") under the managed services agreement. The Operations Director and the Office Manager check that it is done.

## 2. Scope

2.1 This standard covers all IT equipment and software owned or leased by the Group at the head office, the Eastmere branch and the Fenwick branch, and the equipment used by Brackwater Maintenance Services, including:

- Windows desktop and laptop computers, including the shared front-desk computers;
- company-issued iPhones and iPads;
- Android tablets issued to Brackwater field technicians;
- multifunction printers;
- network equipment at each office: the broadband router, network switches and Wi-Fi access points;
- software installed on any of the above, and the cloud services the Group subscribes to.

2.2 The Group does not run any servers of its own. Files are held in Microsoft 365 (OneDrive and SharePoint), and line-of-business data is held in LeaseHarbor, Ledgerwise and FixTrack.

## 3. Roles

| Role | Responsibility under this standard |
|---|---|
| Operations Director | Owns this standard; approves software and exceptions |
| Office Manager | Reviews the asset register each quarter; tells Ridgeline about new, moved and returned equipment |
| Brackwater Field Supervisor | Tells the Office Manager about tablets issued to, or returned by, technicians |
| Ridgeline | Maintains the asset register and the Approved Software Register; deploys and updates devices; reports monthly |

## 4. Device inventory

4.1 Ridgeline maintains the IT Asset Register, a single inventory of every computer, phone, tablet, printer and network device the Group owns or leases at all three offices and at Brackwater, recording the fields listed in Appendix A, and the Office Manager reviews it with Ridgeline every quarter.

4.2 The asset register records, for every device: asset tag, device type, make and model, serial number, operating system and version, assigned user or location, office, purchase date, warranty end date, and status (in use, in stock, awaiting disposal, disposed). The full list of fields is in Appendix A.

4.3 Ridgeline adds each new device to the asset register before it is handed to a member of staff, and updates the record within five working days of any change of user, office or status.

4.4 The Office Manager reviews the asset register with Ridgeline every quarter, compares it with the Microsoft 365 device list and the mobile device list, and records the review and any corrections in the register's review log.

4.5 Devices that are not in the asset register must not be used for Group business.

## 5. Software inventory

5.1 Ridgeline maintains the Approved Software Register, which lists every application and cloud service authorised for use on Group devices or with Group data, and the Operations Director and Ridgeline review it every six months. An extract is shown in Appendix B.

5.2 For each entry, the register records the product name, publisher, version or edition in use, business owner, the devices or user groups it is approved for, licence details, and the date the vendor will end support for that version, where the vendor has published one.

5.3 The Operations Director and Ridgeline review the Approved Software Register every six months, in January and July, and record the date of the review in the register.

5.4 New software is added to the register only after the Operations Director approves a request through the Ridgeline helpdesk. Software that is not in the register must not be installed or used.

5.5 Ridgeline compares the software found on Group computers with the register every quarter and removes anything that is not approved.

## 6. Supported software only

6.1 Only software that is still supported by its vendor with security updates may be authorised in the Approved Software Register.

6.2 When Ridgeline's review shows that a product or version will reach the end of vendor support within the next six months, Ridgeline tells the Operations Director and proposes a replacement or upgrade, to be completed before support ends.

6.3 If unsupported software cannot be removed before support ends, the business owner must request an exception from the Operations Director. Each exception is recorded in the exceptions register with the reason, the extra safeguards applied (for example removing the device from the network), and an expiry date of no more than six months.

6.4 The same rule applies to operating systems: computers, phones and tablets that can no longer receive security updates from their manufacturer are replaced or removed from use.

## 7. Operating system updates

7.1 Automatic operating system updates are enabled on every Group computer, iPhone, iPad and Android tablet, and security updates must be installed within 14 days of release.

7.2 Ridgeline manages Windows updates through Windows Update for Business. Quality and security updates install automatically, and devices restart outside office hours. Users may postpone a restart once, for no more than 24 hours.

7.3 iPhones, iPads and Brackwater tablets are set through the Group's mobile device management service to install operating system updates automatically overnight while charging.

7.4 Ridgeline sends the Operations Director a monthly patch compliance report listing every device more than 14 days behind on operating system security updates. Ridgeline follows up each device on the report with its user, and any device more than 30 days behind is blocked from Microsoft 365 until it is updated.

7.5 Critical operating system security updates that Ridgeline or the vendor marks as being actively exploited are installed within 72 hours.

## 8. Application updates

8.1 Third-party and line-of-business applications are maintained in a healthy state through Ridgeline's evergreen application lifecycle approach, which gives holistic assurance across the Group's software estate.

## 9. Web browsers and email clients

9.1 Microsoft Edge and Google Chrome are the only approved web browsers, and Microsoft Outlook is the only approved email client; each may be used only on a version that its vendor still supports.

9.2 Other browsers and email clients are removed by Ridgeline during the quarterly software check in section 5.5.

9.3 On iPhones and iPads, the Outlook app is used for Group email. The built-in mail app is not configured for Group accounts.

## 10. Network equipment

10.1 Each office has a broadband router supplied by the Group's internet provider, one or two network switches, and between two and five Wi-Fi access points. Each office has a staff Wi-Fi network and a separate guest Wi-Fi network for visitors and contractors, which has no access to the staff network.

10.2 Ridgeline maintains the network estate at all three offices under its lifecycle assurance framework, so that edge and wireless infrastructure remains optimally hardened and aligned with vendor best practice.

10.3 The staff Wi-Fi password is held in VaultKey by Ridgeline and is changed whenever a member of staff with knowledge of it leaves. The guest Wi-Fi password is changed every month and displayed in each reception area.

10.4 Only Ridgeline may change network equipment settings, using the named administrator accounts described in the Information Security Policy.

## 11. New, moved and returned equipment

11.1 All new equipment is bought through Ridgeline so that it can be set up to this standard and added to the asset register.

11.2 Equipment returned by a leaver, or no longer needed, is returned to the Office Manager, marked "awaiting disposal" in the asset register, and disposed of under the Data Classification and Handling Policy.

## 12. Review

12.1 The Operations Director reviews this standard every year with Ridgeline.

## Appendix A — IT Asset Register fields

| Field | Example |
|---|---|
| Asset tag | SPG-0217 |
| Device type | Laptop / desktop / iPhone / iPad / Android tablet / printer / router / switch / access point |
| Make and model | Example: 14-inch business laptop |
| Serial number | As printed on the device |
| Operating system and version | Windows 11 25H2; iOS 26 |
| Assigned user or location | Named user, or "Eastmere reception" for shared devices |
| Office | Head office / Eastmere / Fenwick / Brackwater |
| Purchase date | 2025-11-04 |
| Warranty end date | 2028-11-03 |
| Status | In use / in stock / awaiting disposal / disposed |
| Last review | Date of the quarterly review that confirmed the record |

## Appendix B — Approved Software Register (extract, July 2026)

| Product | Publisher | Approved for | Business owner | Vendor support ends |
|---|---|---|---|---|
| Windows 11 Pro 25H2 | Microsoft | All computers | Operations Director | 2027-10 |
| Microsoft 365 Apps | Microsoft | All staff | Operations Director | Rolling |
| Microsoft Edge | Microsoft | All computers | Operations Director | Rolling |
| Google Chrome | Google | All computers | Operations Director | Rolling |
| VaultKey | VaultKey Ltd | All staff | Operations Director | Rolling |
| LeaseHarbor (cloud) | LeaseHarbor Systems | Property and lettings staff | Office Manager | Cloud service |
| Ledgerwise (cloud) | Ledgerwise Software | Finance team | Finance Manager | Cloud service |
| FixTrack mobile app | FixTrack Field Apps | Brackwater, maintenance coordinators | Brackwater Field Supervisor | Rolling |
| TetherDesk agent | TetherDesk Remote | All computers | Ridgeline | Rolling |
| PDF Signer Pro 9 | Quillstone Software | Lettings team | Office Manager | 2027-03 |

## Appendix C — Device replacement cycle

| Device type | Normal replacement | Notes |
|---|---|---|
| Desktop computers | Every 5 years | Shared front-desk computers are replaced with the head office desktops |
| Laptops | Every 4 years | Earlier if the battery no longer lasts a working day |
| iPhones | Every 3 years | Earlier if the manufacturer stops providing security updates |
| iPads | Every 4 years | Earlier if the manufacturer stops providing security updates |
| Brackwater Android tablets | Every 3 years | Rugged models only; replacement arranged by the Brackwater Field Supervisor |
| Multifunction printers | At the end of each lease | Leased from the printer supplier |

C.1 The Office Manager and Ridgeline use the purchase date and warranty end date in the IT Asset Register to plan replacements in the annual budget, which is agreed each February.

C.2 Devices replaced early because of damage are recorded in the register with the reason.

## Version history

| Version | Date | Change |
|---|---|---|
| 3.0 | 2025-07-01 | Annual review |
| 3.1 | 2026-01-12 | Six-monthly software register review added |
| 3.2 | 2026-07-01 | Brackwater tablets and FixTrack added; mobile OS update rule |
