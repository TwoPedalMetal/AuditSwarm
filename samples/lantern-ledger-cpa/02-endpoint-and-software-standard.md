# Endpoint and Software Standard

> **FICTIONAL SAMPLE — Lantern Ledger CPA is not a real business**

| | |
|---|---|
| Owner | Operations Director (Delphine) |
| Maintained with | Kettlerock IT Services (outsourced IT provider) |
| Version | 3.2 |
| Effective date | 2026-04-01 |
| Last reviewed | 2026-03-18 |
| Next review | 2027-03-18 |
| Status | Approved |

## 1. Purpose and scope

This standard sets how Lantern Ledger CPA's devices are tracked, configured, updated and protected, and which software may run on them. It supports the Information Security Policy.

It covers every firm-owned device:

| Device type | Approximate count | Notes |
|---|---|---|
| Windows 11 laptops | 26 | Issued to every staff member and seasonal preparer; docking stations in the office |
| MacBook laptops | 4 | Issued to the partners |
| iPhones | 12 | Issued to partners and managers for email, Teams, client calls and MFA approvals |
| Application server | 1 | Windows Server in the office server closet, hosting the TaxForge Pro database |
| Multifunction printers | 3 | Scanning and printing, leased |
| Network devices | 7 | Office gateway, two managed switches, four wireless access points |

The firm has no desktop workstations. Personal devices are covered by the Remote Work and Tax Season Policy, not by this standard.

## 2. Device register

Kettlerock maintains the Device Register in its RMM platform, recording for every laptop, iPhone, server, printer and network device its asset tag, assigned user, serial number, model, operating system, purchase date and location, and the Operations Director reviews it with Kettlerock every quarter.

At each quarterly review the Operations Director confirms that every device on it is accounted for and every device found on the network is on it. Kettlerock adds a device to the register before it is issued and marks it as retired when it is disposed of under the Data Handling and Client Portal Policy. Unknown devices found on the staff network are disconnected and investigated.

## 3. Device setup and encryption

Kettlerock builds every laptop from the firm's standard image and completes the checklist in Appendix A before the device is handed to a staff member.

Every firm laptop must use full-disk encryption, BitLocker on Windows and FileVault on macOS, enforced by Kettlerock before the laptop is issued and checked monthly through the RMM compliance report.

Client files must only be stored on devices that use full-disk encryption. Recovery keys are escrowed in Microsoft Intune (Windows) or in the RMM (macOS) and are never kept on the device or on paper. The application server's data volumes are also encrypted with BitLocker.

Firm iPhones are enrolled in Microsoft Intune, which requires a six-digit passcode and so turns on the iPhone's built-in data encryption. Intune lets Kettlerock wipe a lost or stolen iPhone remotely.

## 4. Screen lock

Firm laptops lock automatically after 10 minutes of inactivity and require the user's password, PIN or fingerprint to unlock; Kettlerock enforces this setting through Intune and the RMM and staff cannot change it.

Staff must also lock their laptop (Windows key + L, or Control + Command + Q on a Mac) whenever they step away from it, including in the office. On firm iPhones the passcode is required, and the auto-lock delay is left to the user's preference.

## 5. Operating system updates

Kettlerock's RMM installs Windows and macOS security updates automatically on all firm laptops and on the application server, applying each update within 14 days of release and critical updates within 72 hours.

Laptops restart outside business hours where possible; a user can postpone a restart once, for up to 24 hours. The application server is patched in the Sunday maintenance window. iOS updates on firm iPhones are enforced through Intune within 14 days of release. Kettlerock sends the Operations Director a monthly patch compliance report listing any device more than 14 days behind, and fixes or explains each one.

## 6. Application updates

Microsoft 365 Apps, Microsoft Edge, Google Chrome, MeetSpring and Keyward update automatically through the RMM, with each update installed within 7 days of release.

During tax season (January 15 through April 30), Kettlerock does not apply application updates to TaxForge Pro or Inkpoint PDF Editor. These two applications are not set to update automatically; Kettlerock updates them manually at a convenient time during the off-season, after the partners confirm no filings are in progress. Vendor-mandated TaxForge Pro form updates needed to e-file are installed when the vendor releases them.

## 7. Malware protection

Bastion EDR must be installed and running on every firm laptop and on the application server, and Bastion Mobile on every firm iPhone, with detection updates installed automatically.

Kettlerock manages both from the Bastion console, deploys Bastion Mobile through Intune, and investigates any device that has not checked in to the console for 72 hours. Staff must not disable, pause or uninstall Bastion. Alerts rated high are sent to Kettlerock's service desk around the clock and to the Operations Director by email.

## 8. Browsers and email

Microsoft Edge and Google Chrome are the only approved browsers and Outlook is the only approved email client, and all three must run the current release with automatic updates turned on.

Kettlerock removes other browsers it finds on firm laptops. Browser extensions are limited to the Keyward extension and the TaxForge Pro e-signature plug-in; Kettlerock blocks other extensions through policy.

## 9. Software

Staff may install only software listed in the Authorized Software Register in Appendix B. Requests for new software go to the Operations Director through a Kettlerock ticket, with the business reason. Software that is not on the register is removed by Kettlerock when found.

Our software estate is governed through a forward-looking lifecycle approach that keeps it modern, resilient and well-supported, in line with industry best practice.

## 10. Lost or stolen devices

A lost or stolen laptop or phone must be reported to the Operations Director at once, following the Incident Response Plan. Kettlerock locks or wipes the device remotely and records the outcome in the Device Register.

## 11. Issuing and returning devices

Staff sign a device receipt when a laptop or iPhone is issued and when it is returned. Devices returned by leavers are checked by Kettlerock, wiped and re-imaged before reissue, or retired and disposed of if they are more than five years old. Staff must not hand a firm device to a colleague directly; all transfers go through Kettlerock so that the Device Register stays accurate.

## 12. Exceptions

Exceptions follow section 10 of the Information Security Policy.

## Appendix A — Laptop build checklist

| Step | Done by |
|---|---|
| Laptop added to the Device Register with asset tag | Kettlerock |
| Joined to Microsoft Entra ID and enrolled in Intune | Kettlerock |
| BitLocker or FileVault turned on and recovery key escrowed | Kettlerock |
| RMM agent installed | Kettlerock |
| Bastion EDR installed and checking in | Kettlerock |
| Screen lock policy applied | Kettlerock |
| Keyward, Microsoft 365 Apps and approved software installed | Kettlerock |
| User signs the device receipt | Staff member |

## Appendix B — Authorized Software Register

Kettlerock IT Services maintains this register and reviews it with the Operations Director every quarter, and no entry is added or removed without the Operations Director's approval.

| Software | Edition | Purpose | Installed on |
|---|---|---|---|
| Microsoft 365 Apps | Business Premium | Email, documents, Teams | All laptops |
| Microsoft Edge | Stable channel | Web browsing | All laptops |
| Google Chrome | Stable channel | Web browsing | All laptops |
| Keyward | Business | Password manager | All laptops and iPhones |
| TaxForge Pro | Network edition | Tax preparation and e-filing | Tax staff laptops, application server |
| LedgerLoop | Cloud | Client bookkeeping and payroll | Bookkeeping team (browser) |
| Inkpoint PDF Editor | Professional | Editing and signing PDF workpapers | All laptops |
| ParcelBox Portal | Firm plan | Client file exchange | Browser |
| MeetSpring | Business | Client video meetings | All laptops |
| Bastion EDR / Bastion Mobile | Managed | Malware protection | All laptops, server, iPhones |
| Kettlerock RMM agent | Managed | Remote management and updates | All laptops, server |
| Ridgeback backup agent | Managed | Server backup | Application server |
