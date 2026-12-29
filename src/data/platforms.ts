import { RealPlatformConfig } from '../types/lms';

/**
 * Replace these URLs with GuzoGo's live production or staging training portal links.
 */
export const REAL_PLATFORMS: RealPlatformConfig[] = [
  {
    id: 'call-center',
    name: 'GuzoGo Call Center Portal',
    shortName: 'Call Center Portal',
    requiredModule: 5,
    url: 'https://callcenter.guzogo.com',
    description:
      'Internal booking control workspace for managing Direct & Partner hotel reservations, verifying ETB settlements, auditing vouchers, and running 24–72h pre-arrival checks.',
    defaultLoginHint: 'specialist.name@guzogo.com (Assigned by Operations Admin)',
    accountChecklist: [
      'Account credentials received from Operations / IT Admin',
      'Signed in to live Call Center Portal and verified workspace access',
      '2FA / password updated and saved in company password manager',
      'Tested search by Booking ID, Payment Code, and Check-In Window',
    ],
    practicalTasksChecklist: [
      'Verified 1 Pending Payment ETB receipt and confirmed issuance status',
      'Audited 1 live GuzoGo Voucher across all 7 mandatory fields',
      'Located and cross-checked 1 Partner Portal booking inside Call Center view',
      'Logged a timestamped shift-handover remark under supervisor review',
    ],
  },
  {
    id: 'partner-portal',
    name: 'GuzoGo Partner Portal (B2B)',
    shortName: 'Partner Portal',
    requiredModule: 6,
    url: 'https://partner.guzogo.com',
    description:
      'B2B agency & affiliate booking portal with prepaid ETB wallets, credit limits, configurable markup %, agency-branded vouchers, and account statements.',
    defaultLoginHint: 'b2b.support@guzogo.com / Test Agency Training Seat',
    accountChecklist: [
      'Test agency login credentials received from B2B Account Team',
      'Signed in to Partner Portal and verified Agency Admin vs. Agent roles',
      'Inspected wallet balance, credit limit, and account statement ledger',
      'Confirmed test agency booking appears in Call Center Portal view',
    ],
    practicalTasksChecklist: [
      'Checked net rate vs. agency markup % quote calculation on a live search',
      'Reviewed an agency-branded voucher PDF vs. standard GuzoGo voucher',
      'Verified wallet statement debit/top-up entries for a test B2B agency',
      'Completed simulated resolution steps for insufficient balance & voucher re-issue',
    ],
  },
  {
    id: 'amadeus',
    name: 'Amadeus Selling Platform Connect',
    shortName: 'Amadeus Connect',
    requiredModule: 7,
    url: 'https://www.sellingplatformconnect.amadeus.com',
    description:
      'Browser-based GDS workspace for searching Hotel Complete Access Plus (+) inventory, decoding 6-character rate codes, reading HP rules, selling (HS), confirming (ER), and working queues.',
    defaultLoginHint: 'Office ID: ADDET08GZ · Agent Sign-In (Provided by GDS Admin)',
    accountChecklist: [
      'Amadeus Office ID & personal Agent Sign-In credentials received',
      'Signed in successfully to Amadeus Selling Platform Connect',
      'Switched between Graphical Mode and Cryptic Command Page',
      'Confirmed access to Hotel Availability (HA) and Message Queues',
    ],
    practicalTasksChecklist: [
      'Executed GG HTL XX chain lookup and HA availability with /HN- /SR- filters',
      'Decoded a 6-character room/rate code and extracted cancellation cutoff via HP',
      'Practiced HS sell + guest name + ER confirmation retrieval in training mode',
      'Reviewed XE cancellation workflow, RTSCVH retrieval, and Queue monitoring',
    ],
  },
];
