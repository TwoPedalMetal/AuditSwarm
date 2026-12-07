# IT Systems and Devices Standard

> **FICTIONAL SAMPLE — Coquina Bay Dental is not a real business**

| | |
|---|---|
| Owner | Office Manager (Dana), with Harbor Point IT |
| Version | 4.0 |
| Effective date | 2026-04-01 |
| Last reviewed | 2026-03-25 |
| Next review | 2027-03-25 |

## 1. Purpose

This standard describes how Coquina Bay Dental keeps track of its computers and software and how they are configured and kept up to date. Harbor Point IT carries out most of this work under our service agreement; the Office Manager checks that it is done.

## 2. Device inventory

The Office Manager keeps the Device Inventory spreadsheet, which lists every workstation, laptop, server, printer and network device the practice owns.

For each device the spreadsheet records: device name, type, make and model, serial number, assigned user or room, location, operating system, date purchased, and network address. The Office Manager and Harbor Point IT review the Device Inventory every quarter and update it whenever a device is added or replaced.

## 3. Software inventory and supported software

The Office Manager keeps the Approved Software list, recording each application, its version, the devices it is installed on, and its vendor, and reviews the list every quarter with Harbor Point IT.

Only software that is still supported by its vendor may be used, and software that reaches end of life is replaced before its support ends.

If replacement is not possible in time, the Dentist-Owner must approve a written exception with a target replacement date.

## 4. Workstations and laptops

- All workstations and laptops lock the screen automatically after 10 minutes of inactivity.
- Practice phones and tablets lock automatically after 2 minutes of inactivity and need a PIN or fingerprint to unlock.
- Windows Update is set to install operating system updates automatically, and updates must be installed within 14 days of release.
- Browsers, Microsoft 365 apps and ShoreLine Practice Manager are set to update automatically, and Harbor Point IT confirms each month that application updates were installed within 14 days.
- The CoralShield endpoint protection (anti-malware and EDR) agent is installed on all workstations, laptops and the server, and updates its definitions automatically.
- The Windows host firewall is turned on for all workstations and laptops and blocks incoming connections except approved services.
- BitLocker full-disk encryption is enabled on all practice laptops.
- BitLocker full-disk encryption is also enabled on every workstation, including the imaging workstation, and practice phones and tablets use their built-in device encryption.

Harbor Point IT's monitoring dashboard alerts them if CoralShield is disabled, out of date, or missing from a device in the Device Inventory.

## 5. Browsers and email

Only current, vendor-supported versions of Microsoft Edge and Google Chrome may be used as web browsers, and Microsoft Outlook is the only approved email client.

Other browsers and email programs are removed by Harbor Point IT if found.

## 6. Network equipment

The office has one firewall/router and two Wi-Fi access points, all managed by Harbor Point IT.

Harbor Point IT checks the router, firewall and Wi-Fi access points for firmware updates every month and installs available updates within 30 days.

Network equipment that no longer receives firmware updates is replaced. The guest Wi-Fi network is kept separate from the practice network.

## 7. Practice-management server

The ShoreLine Practice Manager database runs on one Windows server in the back office.

The practice-management server has a single built-in administrator login that is used only by Harbor Point IT for maintenance.

This login does not use multi-factor authentication because the vendor's remote support tool does not support it.

Harbor Point IT connects through that remote support tool during scheduled maintenance windows and on request from the Office Manager.

## 8. Review

The Office Manager reviews this standard with Harbor Point IT every year.
