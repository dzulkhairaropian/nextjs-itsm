import type { StatusTone } from "@/modules/itam/mock-assets";

export type KbCategory =
  | "Hardware & Laptops"
  | "Network & VPN"
  | "Software & Licensing"
  | "Security & Access"
  | "Handover & handover";

export type KbAudience = "public_portal" | "internal_it";

export type KbArticleRecord = {
  id: string;
  code: string;
  title: string;
  category: KbCategory;
  audience: KbAudience;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  summary: string;
  steps: string[];
  tags: string[];
  helpfulCount: number;
  views: number;
  updatedAt: string;
  authorName: string;
  isPinned: boolean;
  isPublished: boolean;
};

export const KB_CATEGORY_TONE: Record<KbCategory, StatusTone> = {
  "Hardware & Laptops": "sky",
  "Network & VPN": "purple",
  "Software & Licensing": "emerald",
  "Security & Access": "rose",
  "Handover & handover": "amber",
};

export const KB_AUDIENCE_META: Record<
  KbAudience,
  { label: string; tone: StatusTone; icon: string }
> = {
  public_portal: {
    label: "Portal & Staff",
    tone: "emerald",
    icon: "globe",
  },
  internal_it: {
    label: "Internal IT Only",
    tone: "purple",
    icon: "lock",
  },
};

export const MOCK_KB_ARTICLES: KbArticleRecord[] = [
  {
    id: "kb-vpn-001",
    code: "KB-NET-001",
    title: "Corporate FortiClient VPN Setup & Split-Tunnel Troubleshooting",
    category: "Network & VPN",
    audience: "public_portal",
    entityCode: "GRPA",
    summary:
      "Step-by-step guide to install FortiClient VPN, connect with corporate SSO credentials, and resolve DNS routing conflicts on remote networks.",
    steps: [
      "Open FortiClient VPN from your corporate workstation Start Menu or macOS Applications folder.",
      "Select the 'Group-A Corporate SSL-VPN' profile (gateway: vpn.dayabuana.co.id:10443).",
      "Click SAML Login and authenticate with your corporate Microsoft 365 account and Authenticator MFA prompt.",
      "If internal ERP/ITSM hostnames fail to resolve after connecting, run 'ipconfig /flushdns' in Command Prompt and reconnect.",
      "If Error -455 persists, open a Service Ticket under Network & VPN with your public IP and ISP screenshot.",
    ],
    tags: ["vpn", "forticlient", "remote", "sso", "dns"],
    helpfulCount: 42,
    views: 318,
    updatedAt: "2026-12-05",
    authorName: "Rafi Pratama",
    isPinned: true,
    isPublished: true,
  },
  {
    id: "kb-bitlocker-002",
    code: "KB-SEC-002",
    title: "BitLocker Recovery Key Retrieval & TPM Reseat Procedure",
    category: "Security & Access",
    audience: "public_portal",
    entityCode: "GRPA",
    summary:
      "What to do when a Windows laptop prompts for the 48-digit BitLocker recovery key after a BIOS or firmware update.",
    steps: [
      "Note the first 8 characters of the Recovery Key ID displayed on the blue BitLocker prompt screen.",
      "Do not force power-off repeatedly during BIOS flashing; keep the AC power adapter connected.",
      "Submit an urgent Service Ticket or call the L1 IT Helpdesk quoting your Asset Tag (e.g. DB/NB/261207/007) and the 8-char Key ID.",
      "IT Support verifies identity and provides the 48-digit recovery key stored in Microsoft Intune / Entra ID.",
      "After booting into Windows, run Windows Update and reboot cleanly once to re-seal TPM PCR measurements.",
    ],
    tags: ["bitlocker", "tpm", "bios", "security", "laptop"],
    helpfulCount: 29,
    views: 214,
    updatedAt: "2026-12-03",
    authorName: "Alex Pratama",
    isPinned: true,
    isPublished: true,
  },
  {
    id: "kb-handover-003",
    code: "KB-BAS-003",
    title: "How to Review and Digitally Sign Pending handover Handovers",
    category: "Handover & handover",
    audience: "public_portal",
    entityCode: "DB",
    summary:
      "Instructions for employees receiving new laptops or peripherals to verify serial numbers and sign handover documents in the Self-Service Portal.",
    steps: [
      "Log into the Employee Self-Service Portal (/portal) using your corporate account.",
      "Locate the 'Pending Digital Signature' banner or card showing your handover number (e.g. HANDOVER/DB/HO/2612/0001).",
      "Cross-check the Asset Tag, Serial Number, and bundled consumables (mouse, backpack) physically against the handover line items.",
      "Draw your signature in the signature pad and click Confirm & Sign to finalize custody.",
      "If any item is missing or damaged, click Reject Handover and state the discrepancy so IT can issue a corrected handover.",
    ],
    tags: ["handover", "handover", "signature", "portal", "onboarding"],
    helpfulCount: 35,
    views: 267,
    updatedAt: "2026-12-06",
    authorName: "Alex Pratama",
    isPinned: false,
    isPublished: true,
  },
  {
    id: "kb-m365-004",
    code: "KB-LIC-004",
    title: "Microsoft 365 MFA Reset & New Device Authenticator Enrollment",
    category: "Software & Licensing",
    audience: "public_portal",
    entityCode: "GRPA",
    summary:
      "Procedure when switching to a new smartphone and transferring Microsoft Authenticator two-factor codes.",
    steps: [
      "Keep your old phone powered on if still accessible, or request a Temporary Access Pass (TAP) via IT Service Desk.",
      "Sign in at https://mysignins.microsoft.com/security-info and remove the obsolete phone entry.",
      "Click Add sign-in method → Authenticator app → scan the QR code on your new device.",
      "Verify push notification approval works before wiping or returning the old handset.",
    ],
    tags: ["m365", "mfa", "authenticator", "login", "office"],
    helpfulCount: 19,
    views: 156,
    updatedAt: "2026-11-28",
    authorName: "Rafi Pratama",
    isPinned: false,
    isPublished: true,
  },
  {
    id: "kb-prn-005",
    code: "KB-HW-005",
    title: "Epson EcoTank Print Spooler Stuck & Ink Pad Reset Guide",
    category: "Hardware & Laptops",
    audience: "public_portal",
    entityCode: "DB",
    summary:
      "Quick steps to clear stuck print queues on shared floor printers and check toner/ink alerts before logging a ticket.",
    steps: [
      "Open Services (services.msc) or ask IT Helpdesk to restart the Windows Print Spooler service.",
      "Clear pending jobs in C:\\Windows\\System32\\spool\\PRINTERS if documents remain frozen.",
      "Check physical ink tank levels on the EcoTank unit; request replacement ink bottles via Consumables.",
      "Perform a single Nozzle Check from Maintenance Preferences if color banding occurs.",
    ],
    tags: ["printer", "epson", "spooler", "consumables"],
    helpfulCount: 11,
    views: 89,
    updatedAt: "2026-11-21",
    authorName: "Rafi Pratama",
    isPinned: false,
    isPublished: true,
  },
  {
    id: "kb-reimage-006",
    code: "KB-IT-006",
    title: "Internal SOP: Returned Laptop Wipe, Check-in & Re-Imaging Checklist",
    category: "Hardware & Laptops",
    audience: "internal_it",
    entityCode: "GRPA",
    summary:
      "Mandatory internal IT technician checklist when processing asset check-ins before marking status back to Ready to Deploy (RTD).",
    steps: [
      "Process physical Return Check-in in IT Assets and generate Return handover (HANDOVER/{ENTITY}/RET/...).",
      "Inspect chassis, hinges, battery wear (<80% requires battery replacement), and keyboard backlight.",
      "Run NIST SP 800-88 NVMe cryptographic wipe via PXE / Intune Autopilot reset image.",
      "Revoke previous user-assigned M365/IDE license seats in Licenses & Seats if reassignable.",
      "Update asset location to IT Storage Room A and transition status to Ready to Deploy (RTD).",
    ],
    tags: ["sop", "checkin", "reimage", "wipe", "internal"],
    helpfulCount: 16,
    views: 74,
    updatedAt: "2026-12-01",
    authorName: "Alex Pratama",
    isPinned: true,
    isPublished: true,
  },
];
