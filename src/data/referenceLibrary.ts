import {
  BilingualQuoteTemplate,
  DestinationCityGuide,
  QuizQuestion,
  TraineeRecord,
} from '../types/lms';

/**
 * Easy JSON data slot to update GuzoGo's live preferred hotels & ETB ranges anytime.
 */
export const DESTINATION_GUIDES: DestinationCityGuide[] = [
  {
    id: 'dubai',
    imageKey: 'cityDubai',
    city: 'Dubai',
    country: 'UAE',
    airportCode: 'DXB',
    timezoneLabel: 'GST (UTC+4)',
    keyDistricts: ['Deira / Al Rigga', 'Bur Dubai', 'Downtown / Business Bay', 'Dubai Marina'],
    proximityNotes:
      'Deira & Al Rigga sit 10–15 min from DXB Terminals 1 & 3 with direct Metro access; Downtown/Business Bay serves DWTC exhibitions & corporate guests.',
    peakSeasonality: 'Nov–Mar (Dubai Shopping Festival, Gulfood, GITEX); rates jump 40–90% in Feb & Oct.',
    preferredHotels: [
      {
        name: 'Ibis Al Rigga',
        district: 'Deira / Al Rigga',
        stars: 3,
        etbRangePerNight: '12,000 – 18,000 ETB',
        shuttlePolicy: 'Taxi ~12 min from DXB; Al Rigga Metro 3 min walk',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Tourism Dirham (10–15 AED/night) collected at reception.',
        backupHotel: 'Hampton by Hilton Dubai Airport',
      },
      {
        name: 'Al Khoory Inn Bur Dubai',
        district: 'Bur Dubai',
        stars: 3,
        etbRangePerNight: '11,500 – 16,500 ETB',
        shuttlePolicy: 'Paid airport transfer on request; Metro 8 min walk',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Cash security deposit accepted if guest has no FX card.',
        backupHotel: 'Citymax Hotel Bur Dubai',
      },
    ],
  },
  {
    id: 'istanbul',
    imageKey: 'cityIstanbul',
    city: 'Istanbul',
    country: 'Turkey',
    airportCode: 'IST / SAW',
    timezoneLabel: 'TRT (UTC+3)',
    keyDistricts: ['Fatih / Aksaray / Laleli', 'Sultanahmet', 'Taksim / Beyoglu', 'Sisli'],
    proximityNotes:
      'Verify IST (European side, ~45 min to Taksim) vs. SAW (Asian side, ~60–75 min). Aksaray/Laleli is the core hub for Ethiopian textile traders.',
    peakSeasonality: 'Apr–Oct and major textile/medical trade fairs.',
    preferredHotels: [
      {
        name: 'Grand Washington Hotel Laleli',
        district: 'Fatih / Laleli',
        stars: 4,
        etbRangePerNight: '11,000 – 15,500 ETB',
        shuttlePolicy: 'Havaist airport shuttle stops nearby at Aksaray',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Passport copy required for every registered adult at check-in.',
        backupHotel: 'Zurich Hotel Istanbul',
      },
      {
        name: 'Nippon Hotel Taksim',
        district: 'Taksim',
        stars: 4,
        etbRangePerNight: '15,500 – 23,000 ETB',
        shuttlePolicy: 'Havaist Taksim terminal 4 min walk',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Strong corporate Wi-Fi & quiet upper floors on request.',
        backupHotel: 'Point Hotel Taksim',
      },
    ],
  },
  {
    id: 'nairobi',
    imageKey: 'cityNairobi',
    city: 'Nairobi',
    country: 'Kenya',
    airportCode: 'NBO',
    timezoneLabel: 'EAT (UTC+3)',
    keyDistricts: ['JKIA Airport Corridor', 'Westlands', 'Upper Hill', 'Kilimani'],
    proximityNotes:
      'Use Nairobi Expressway from NBO to Westlands/Upper Hill (20–30 min). Airport-corridor hotels prevent missed 07:00 departures.',
    peakSeasonality: 'UN/AU summits (May, Sep, Nov) & safari peak (Jul–Oct).',
    preferredHotels: [
      {
        name: 'Four Points by Sheraton Nairobi Airport',
        district: 'JKIA Airport',
        stars: 4,
        etbRangePerNight: '24,000 – 33,000 ETB',
        shuttlePolicy: 'Complimentary 24/7 NBO terminal shuttle (send flight #)',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Send local arrival time & flight number 24h prior for shuttle.',
        backupHotel: 'Crowne Plaza Nairobi Airport',
      },
      {
        name: 'Ibis Styles Nairobi Westlands',
        district: 'Westlands',
        stars: 3,
        etbRangePerNight: '13,000 – 18,500 ETB',
        shuttlePolicy: 'Paid hotel airport transfer via concierge',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Popular with NGO & corporate travelers.',
        backupHotel: 'Tune Hotel Westlands',
      },
    ],
  },
  {
    id: 'london',
    imageKey: 'cityLondon',
    city: 'London',
    country: 'United Kingdom',
    airportCode: 'LHR / LGW',
    timezoneLabel: 'GMT / BST (UTC+0/+1)',
    keyDistricts: ['Paddington', 'Kensington / Earls Court', 'Heathrow Corridor', 'Canary Wharf'],
    proximityNotes:
      'Paddington links to LHR in 15 min via Heathrow Express. Earls Court connects directly on the Piccadilly Line.',
    peakSeasonality: 'Jun–Sep, Wimbledon, and Dec holidays.',
    preferredHotels: [
      {
        name: 'Holiday Inn Express Earls Court',
        district: 'Kensington / Earls Court',
        stars: 3,
        etbRangePerNight: '20,000 – 29,000 ETB',
        shuttlePolicy: 'Piccadilly Line direct to Heathrow (~38 min)',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Photo ID & card authorization often requested at reception.',
        backupHotel: 'ibis London Earls Court',
      },
    ],
  },
  {
    id: 'jeddah',
    imageKey: 'cityJeddah',
    city: 'Jeddah',
    country: 'Saudi Arabia',
    airportCode: 'JED',
    timezoneLabel: 'AST (UTC+3)',
    keyDistricts: ['Al Hamra / Corniche', 'Al Ruwais', 'Airport North'],
    proximityNotes:
      'Umrah gateway connecting to Makkah via Haramain High-Speed Rail from JED Airport or Sulaymaniyah.',
    peakSeasonality: 'Ramadan (last 10 nights) & Hajj season.',
    preferredHotels: [
      {
        name: 'Centro Shaheen Jeddah by Rotana',
        district: 'Al Ruwais / Central',
        stars: 4,
        etbRangePerNight: '15,000 – 22,000 ETB',
        shuttlePolicy: 'Paid airport car; 20 min from JED',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Strictly verify marriage/family room rules during religious peaks.',
        backupHotel: 'Ibis Jeddah Malik Road',
      },
    ],
  },
  {
    id: 'riyadh',
    imageKey: 'cityRiyadh',
    city: 'Riyadh',
    country: 'Saudi Arabia',
    airportCode: 'RUH',
    timezoneLabel: 'AST (UTC+3)',
    keyDistricts: ['Olaya', 'Diplomatic Quarter', 'Al Malaz'],
    proximityNotes: 'Olaya is the corporate hub; ~35 min south of RUH.',
    peakSeasonality: 'Oct–Mar (Riyadh Season, LEAP, FII conferences).',
    preferredHotels: [
      {
        name: 'Centro Olaya by Rotana',
        district: 'Olaya',
        stars: 4,
        etbRangePerNight: '18,000 – 27,000 ETB',
        shuttlePolicy: 'Paid airport transfer on request',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Corporate VAT included on itemized receipts.',
        backupHotel: 'Holiday Inn Riyadh Al Qasr',
      },
    ],
  },
  {
    id: 'paris',
    imageKey: 'cityParis',
    city: 'Paris',
    country: 'France',
    airportCode: 'CDG / ORY',
    timezoneLabel: 'CET / CEST (UTC+1/+2)',
    keyDistricts: ['Gare de Lyon / Opera', 'Porte Maillot', 'CDG Roissy'],
    proximityNotes: 'Always warn travelers about Paris City Tax (Taxe de Séjour) paid at check-in.',
    peakSeasonality: 'May–Sep, Paris Air Show, Fashion Week.',
    preferredHotels: [
      {
        name: 'Novotel Paris Gare de Lyon',
        district: 'Gare de Lyon',
        stars: 4,
        etbRangePerNight: '28,000 – 42,000 ETB',
        shuttlePolicy: 'RER / Metro direct access; CDG ~45 min',
        breakfastIncluded: false,
        visaLetterFriendly: true,
        checkInQuirk: 'Physical credit card deposit often required; flag ETB-only guests.',
        backupHotel: 'Mercure Paris Gare de Lyon',
      },
    ],
  },
  {
    id: 'cairo',
    imageKey: 'cityCairo',
    city: 'Cairo',
    country: 'Egypt',
    airportCode: 'CAI',
    timezoneLabel: 'EET (UTC+2)',
    keyDistricts: ['Heliopolis', 'Zamalek / Downtown', 'Maadi'],
    proximityNotes: 'Heliopolis is 10–15 min from CAI (ideal for medical & transit).',
    peakSeasonality: 'Oct–Apr and year-round medical travel.',
    preferredHotels: [
      {
        name: 'Concorde El Salam Hotel Cairo',
        district: 'Heliopolis',
        stars: 5,
        etbRangePerNight: '14,000 – 21,000 ETB',
        shuttlePolicy: 'Complimentary scheduled CAI shuttle',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Verify non-Egyptian vs. resident rate codes.',
        backupHotel: 'Hilton Cairo Heliopolis',
      },
    ],
  },
  {
    id: 'bangkok',
    imageKey: 'cityBangkok',
    city: 'Bangkok',
    country: 'Thailand',
    airportCode: 'BKK / DMK',
    timezoneLabel: 'ICT (UTC+7)',
    keyDistricts: ['Sukhumvit (Nana / Asok)', 'Pratunam', 'Silom'],
    proximityNotes:
      'Bumrungrad International Hospital is on Sukhumvit Soi 3 (Nana); Pratunam serves apparel wholesale buyers.',
    peakSeasonality: 'Nov–Feb & Songkran (Apr).',
    preferredHotels: [
      {
        name: 'Holiday Inn Express Bangkok Sukhumvit 11',
        district: 'Sukhumvit / Nana',
        stars: 3,
        etbRangePerNight: '9,500 – 14,500 ETB',
        shuttlePolicy: 'BTS Nana 5 min walk; 8 min walk to Bumrungrad Hospital',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Cash THB/USD deposit accepted at check-in.',
        backupHotel: 'Solitaire Bangkok Sukhumvit 11',
      },
    ],
  },
  {
    id: 'washington-dc',
    imageKey: 'cityWashington',
    city: 'Washington D.C.',
    country: 'United States',
    airportCode: 'IAD / DCA',
    timezoneLabel: 'EST / EDT (UTC-5/-4)',
    keyDistricts: ['Silver Spring (MD)', 'Crystal City (VA)', 'Downtown / Dupont Circle'],
    proximityNotes:
      'Ethiopian Airlines flies direct ADD–IAD. Silver Spring is the diaspora hub on the Red Line Metro.',
    peakSeasonality: 'Mar–Apr (Cherry Blossom) & IMF/World Bank Meetings (Apr & Oct).',
    preferredHotels: [
      {
        name: 'Courtyard by Marriott Silver Spring Downtown',
        district: 'Silver Spring, MD',
        stars: 3,
        etbRangePerNight: '21,000 – 31,000 ETB',
        shuttlePolicy: 'Red Line Metro 4 min walk',
        breakfastIncluded: false,
        visaLetterFriendly: true,
        checkInQuirk: 'Minimum check-in age 21 + physical credit/debit card hold required.',
        backupHotel: 'DoubleTree by Hilton Silver Spring',
      },
    ],
  },
  {
    id: 'accra',
    imageKey: 'cityAccra',
    city: 'Accra',
    country: 'Ghana',
    airportCode: 'ACC',
    timezoneLabel: 'GMT (UTC+0)',
    keyDistricts: ['Airport City', 'Osu', 'Cantonments'],
    proximityNotes: 'Airport City sits 5 min from Kotoka International (ACC).',
    peakSeasonality: 'Nov–Jan & regional ECOWAS/NGO conferences.',
    preferredHotels: [
      {
        name: 'Ibis Styles Accra Airport',
        district: 'Airport City',
        stars: 3,
        etbRangePerNight: '18,000 – 25,000 ETB',
        shuttlePolicy: 'Complimentary 5-min ACC shuttle',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Send flight # for airport pickup counter.',
        backupHotel: 'Holiday Inn Accra Airport',
      },
    ],
  },
  {
    id: 'addis-ababa',
    imageKey: 'cityAddis',
    city: 'Addis Ababa',
    country: 'Ethiopia',
    airportCode: 'ADD',
    timezoneLabel: 'EAT (UTC+3)',
    keyDistricts: ['Bole Airport', 'Kazanchis / ECA', 'Sarbet / AU'],
    proximityNotes: 'Bole serves ADD transit; Kazanchis serves UNECA & diplomatic conferences.',
    peakSeasonality: 'AU Summit (Feb), Meskel (Sep), Ethiopian Christmas/Epiphany (Jan).',
    preferredHotels: [
      {
        name: 'Skylight Hotel (Ethiopian Skylight)',
        district: 'Bole Airport',
        stars: 5,
        etbRangePerNight: '19,000 – 29,000 ETB',
        shuttlePolicy: 'Complimentary 24/7 ADD terminal shuttle',
        breakfastIncluded: true,
        visaLetterFriendly: true,
        checkInQuirk: 'Verify Ethiopian resident vs. foreign national tax rules.',
        backupHotel: 'Best Western Plus Pearl Addis',
      },
    ],
  },
];

export const BILINGUAL_QUOTE_TEMPLATES: BilingualQuoteTemplate[] = [
  {
    id: 'qt-1',
    title: 'Standard International Hotel Quote (Pre-Payment)',
    context: 'Sending a structured quote on Telegram / WhatsApp / Email before generating a Payment Code.',
    english: `Hello [Guest Name], thank you for choosing GuzoGo!
Here is your hotel quote for [City] ([Check-in] – [Check-out], [Nights] nights):

• Hotel: [Hotel Name] ([Stars]★, [District])
• Room & Bed: [Room Type] — [Bed Type] ([Occupancy])
• Meal Plan: [BB / RO / HB]
• Total in ETB: [Amount ETB] (Payable via Telebirr, CBE Birr, or Bank Transfer)
• Cancellation Policy: [Free cancel until DD MMM HH:MM EAT / Non-Refundable]
• Note: Local city/tourism taxes (if applicable) are payable at check-in.

Please confirm your exact passport spelling so we can generate your GuzoGo Payment Code.`,
    amharic: `ሰላም [የእንግዳ ስም]፣ ጉዞጎን (GuzoGo) ስለመረጡ እናመሰግናለን!
ለ[ከተማ] የሆቴል ቆይታዎ ([መግቢያ ቀን] – [መውጫ ቀን]፣ [የሌሊት ብዛት] ሌሊት) የዋጋ ዝርዝር ይህ ነው፦

• ሆቴል፦ [የሆቴል ስም] ([ደረጃ]★፣ [አካባቢ])
• ክፍል እና አልጋ፦ [የክፍል አይነት] — [የአልጋ አይነት] ([የእንግዳ ብዛት])
• የምግብ አገልግሎት፦ [ቁርስ ያካተተ (BB) / ክፍል ብቻ (RO)]
• ጠቅላላ ዋጋ በብር፦ [መጠን ETB] (በቴሌብር፣ በሲቢኢ ብር ወይም በባንክ ማስተላለፍ ይከፈላል)
• የመሰረዣ ፖሊሲ፦ [እስከ DD MMM HH:MM EAT በነፃ መሰረዝ ይቻላል / ተመላሽ የማይደረግ (NRF)]
• ማሳሰቢያ፦ የአካባቢ የቱሪዝም/ከተማ ግብር (ካለ) በሆቴሉ መግቢያ ላይ ይከፈላል።

የጉዞጎ የክፍያ ኮድ እንድንልክልዎ በፓስፖርትዎ ላይ ያለውን ትክክለኛ የስም አጻጻፍ ያረጋግጡልን።`,
  },
  {
    id: 'qt-2',
    title: 'Payment Code vs. Confirmed Voucher Clarification',
    context: 'Clarifying that an ETB Payment Code is not a confirmed hotel voucher.',
    english: `Thank you! We received your ETB transfer for Payment Code [PAY-ETB-XXXXX].
Please note: a Payment Code only holds your payment request. Our team is finalizing supplier confirmation now. Your room is officially confirmed ONLY when you receive your GuzoGo Hotel Voucher showing the Hotel Confirmation Number.`,
    amharic: `እናመሰግናለን! ለክፍያ ኮድ [PAY-ETB-XXXXX] የላኩት የብር ክፍያ ደርሶናል።
ማሳሰቢያ፦ የክፍያ ኮድ (Payment Code) የክፍያ ጥያቄን ብቻ የሚያሳይ ነው። ቡድናችን ከሆቴሉ ጋር ማረጋገጫውን በማጠናቀቅ ላይ ነው። ቦታዎ ሙሉ በሙሉ የተረጋገጠ የሚሆነው የሆቴል ማረጋገጫ ቁጥር (Hotel Confirmation Number) ያለበት የጉዞጎ ቫውቸር (Voucher) ሲደርስዎ ብቻ ነው።`,
  },
  {
    id: 'qt-3',
    title: 'Independent Third-Party Booking Non-Liability Notice',
    context: 'When a traveler holds a separate self-booked Booking.com reservation or transfer.',
    english: `For clarity, GuzoGo (Solget Travel PLC) manages and guarantees only reservations booked and issued directly on GuzoGo. We cannot modify, cancel, refund, or verify separate reservations made independently on external sites (such as Booking.com) or uncontracted airport transfers.`,
    amharic: `ለግልጽነት ያህል፣ ጉዞጎ (ሶልጌት ትራቭል ኃ/የተ/የግ/ማ) ኃላፊነት የሚወስደው እና የሚያስተዳድረው በቀጥታ በጉዞጎ በኩል ተይዘው የተሰጡ ቦታዎችን ብቻ ነው። በውጭ ድረ-ገጾች (ለምሳሌ Booking.com) በግል የተያዙ የተለዩ ቦታዎችን ወይም ያልተዋዋሉ የአየር ማረፊያ ትራንስፈሮችን ማሻሻል፣ መሰረዝ ወይም ገንዘብ መመለስ አንችልም።`,
  },
];

export const AMADEUS_COMMANDS_REFERENCE = [
  { cmd: 'H HOTEL / GG HTL XX', desc: 'Open Amadeus hotel help or view chain policies (e.g., GG HTL IB)' },
  { cmd: 'DNH / HL / HF', desc: 'Display hotel list, filter options, and property features' },
  { cmd: 'HA DXB 26DEC-30DEC/1', desc: 'Multi-property hotel availability search by city, dates, and adults' },
  { cmd: 'HA from PNR', desc: 'Pull hotel availability directly from an existing flight PNR segment' },
  { cmd: 'HA .../HN-IBIS/SR-BB', desc: 'Filter availability by Hotel Name (/HN-) or Special Rate/Meal (/SR-)' },
  { cmd: 'HP <line/code>', desc: 'Display complete rate rules, taxes, guarantee, and cancellation cutoff' },
  { cmd: 'HS <line/code>', desc: 'Sell selected 6-character room & rate code into the PNR' },
  { cmd: 'ER / RTSCVH', desc: 'End & Retrieve PNR to get Hotel Confirmation #; RTSCVH retrieves hotel history' },
  { cmd: 'XE <seg> / QT', desc: 'Cancel hotel segment (record CXL #) and work Message Queues' },
];

export const TIMEZONE_CONVERSION_TABLE = [
  { zone: 'UTC / GMT (London Winter, Accra)', offset: 'UTC+0', diffToEat: '+3 hours to EAT', example: '14:00 UTC → 17:00 EAT (Same Day)' },
  { zone: 'BST (London Summer) / CET (Paris Winter)', offset: 'UTC+1', diffToEat: '+2 hours to EAT', example: '16:00 BST → 18:00 EAT (Same Day)' },
  { zone: 'CEST (Paris Summer) / EET (Cairo)', offset: 'UTC+2', diffToEat: '+1 hour to EAT', example: '18:00 CEST → 19:00 EAT (Same Day)' },
  { zone: 'TRT / AST / EAT (Istanbul, Jeddah, Riyadh, Nairobi, Addis)', offset: 'UTC+3', diffToEat: 'Same clock time', example: '18:00 TRT → 18:00 EAT (Same Day)' },
  { zone: 'GST (Dubai / Abu Dhabi)', offset: 'UTC+4', diffToEat: '-1 hour to EAT', example: '14:00 GST → 13:00 EAT (Same Day)' },
  { zone: 'ICT (Bangkok)', offset: 'UTC+7', diffToEat: '-4 hours to EAT', example: '18:00 ICT → 14:00 EAT (Same Day)' },
  { zone: 'EST (Washington D.C. / New York Winter)', offset: 'UTC-5', diffToEat: '+8 hours to EAT', example: '18:00 EST Dec 25 → 02:00 EAT Dec 26' },
];

export const DAY15_EXAM_QUESTIONS: QuizQuestion[] = [
  {
    id: 'ex-1',
    category: 'cancellation-policy',
    source: 'Reading Material',
    prompt:
      'A Dubai hotel supplier rule states: "Free cancellation until 14:00 GST (UTC+4) on 25 Dec." What is the supplier deadline in EAT (UTC+3), and what is GuzoGo’s recommended customer cutoff?',
    options: [
      'Supplier deadline: 13:00 EAT on 25 Dec; Customer cutoff: 13:00 EAT on 24 Dec (24h safety buffer).',
      'Supplier deadline: 15:00 EAT on 25 Dec; Customer cutoff: 15:00 EAT on 25 Dec.',
      'Supplier deadline: 17:00 EAT on 25 Dec; Customer cutoff: 17:00 EAT on 26 Dec.',
      'Supplier deadline: 10:00 EAT on 25 Dec; Customer cutoff: 10:00 EAT on 25 Dec.',
    ],
    correctIndex: 0,
    explanation:
      'GST (UTC+4) is 1 hour ahead of EAT (UTC+3), so 14:00 GST = 13:00 EAT on 25 Dec. Subtracting GuzoGo’s 24-hour safety buffer sets the customer cutoff at 13:00 EAT on 24 Dec.',
  },
  {
    id: 'ex-2',
    category: 'cancellation-policy',
    source: 'Reading Material',
    prompt:
      'A traveler booked an International Hotel on GuzoGo AND separately booked an airport transfer on Booking.com. Their flight is delayed and the transfer leaves. What is GuzoGo’s policy?',
    options: [
      'GuzoGo has zero liability for independent third-party bookings (such as separate Booking.com transfers); politely explain non-liability while supporting GuzoGo-issued segments.',
      'Refund the external Booking.com transfer out of the Partner Wallet.',
      'Edit the external Booking.com reservation inside GuzoGo Call Center Portal.',
      'Cancel the entire GuzoGo hotel stay automatically with zero penalty.',
    ],
    correctIndex: 0,
    explanation:
      'GuzoGo only administers and guarantees reservations booked and issued directly through GuzoGo.',
  },
  {
    id: 'ex-3',
    category: 'payment-verification',
    source: 'Reading Material',
    prompt:
      'A guest sends a Telebirr receipt for Payment Code PAY-ETB-40918, but the real Call Center Portal shows "Failed / Sync Error" with no Hotel Confirmation Number. What must you tell the guest?',
    options: [
      'Acknowledge ETB receipt, DO NOT confirm the room yet, escalate/resolve the supplier sync or re-book, and send a voucher ONLY once a real Hotel Confirmation Number exists.',
      'Send PAY-ETB-40918 as their hotel voucher for front-desk check-in.',
      'Type "TELEBIRR-OK" into the confirmation field and issue the PDF.',
      'Tell the traveler the hotel will collect cash again at check-in without checking the portal.',
    ],
    correctIndex: 0,
    explanation:
      'A Payment Code only represents local ETB settlement—never an issued hotel room.',
  },
  {
    id: 'ex-4',
    category: 'payment-verification',
    source: 'Reading Material',
    prompt:
      'A Partner agency has 85,000 ETB in its Partner Portal wallet (0 ETB credit limit) and asks you to issue a 112,000 ETB Non-Refundable booking on "promise to pay tomorrow". What do you do?',
    options: [
      'Decline issuance until at least 27,000 ETB is topped up and verified in the wallet (or Finance approves a credit limit).',
      'Issue the NRF booking immediately and leave the wallet negative.',
      'Suppress the net rate and tell the hotel to bill the agency.',
      'Issue only 75% of the stay nights without telling the agency.',
    ],
    correctIndex: 0,
    explanation:
      'Zero-credit agencies cannot issue bookings exceeding wallet funds.',
  },
  {
    id: 'ex-5',
    category: 'general',
    source: 'Reading Material',
    prompt:
      'Two adult colleagues are traveling together to Istanbul. Why is booking a cheaper "Standard Double Room — 1 Adult" rate an operational error?',
    options: [
      'Booking 1 Adult when 2 Adults stay triggers walk-in surcharges, denied second breakfast, or check-in refusal; colleagues need Twin (2 beds) priced for 2 Adults.',
      'Istanbul hotels do not allow 2 guests in any room.',
      'Amadeus converts 1-Adult Double rooms into Dormitories.',
      'Standard Double rooms automatically include a separate living room and kitchen.',
    ],
    correctIndex: 0,
    explanation:
      'Always match adult occupancy (2 Adults) and separate-bed preference (Twin) before quoting.',
  },
  {
    id: 'ex-6',
    category: 'gds',
    source: 'Reading Material',
    prompt:
      'In Amadeus Selling Platform Connect, what do the two halves of the 6-character code `S2TBBF` indicate, and which command inspects cancellation deadlines before `HS`?',
    options: [
      'First 3 chars (`S2T`) = Standard 2-Twin beds; Last 3 chars (`BBF`) = Bed & Breakfast; inspect rules with `HP`.',
      'First 3 chars = Suite King; inspect rules with `XE`.',
      'First 3 chars = Single Non-Refundable; inspect rules with `ER`.',
      'First 3 chars = Studio Apartment; inspect rules with `DNH`.',
    ],
    correctIndex: 0,
    explanation:
      'Always inspect `HP` rate rules before selling (`HS`) and committing (`ER`).',
  },
  {
    id: 'ex-7',
    category: 'cx',
    source: 'Reading Material',
    prompt:
      'When emailing a hotel to arrange an airport shuttle for a GuzoGo guest, which two details are mandatory?',
    options: [
      'Airline flight number and arrival/departure time in the destination hotel’s LOCAL time.',
      'Addis Ababa departure time only and guest’s Telebirr number.',
      'GuzoGo markup % and net wholesale cost.',
      'Guest’s passport PIN and previous stay invoice.',
    ],
    correctIndex: 0,
    explanation:
      'Hotels schedule airport drivers by exact flight number and local destination airport time.',
  },
  {
    id: 'ex-8',
    category: 'general',
    source: 'Reading Material',
    prompt:
      'A medical traveler needs 7 nights near Bumrungrad International Hospital in Bangkok on an 11,500 ETB/night budget. Which district is best?',
    options: [
      'Sukhumvit (Nana / Soi 11), within walking distance of Bumrungrad Hospital.',
      'BKK Suvarnabhumi Airport outer zone.',
      'Palm Jumeirah.',
      'Taksim Square central district.',
    ],
    correctIndex: 0,
    explanation:
      'Bumrungrad International Hospital sits off Sukhumvit Soi 3 (Nana).',
  },
];

export const INITIAL_COHORT_RECORDS: TraineeRecord[] = [
  {
    id: 'tr-1',
    name: 'Kaleb Tsegaye',
    cohort: 'Batch 2026-Q4 (Addis HQ)',
    currentModule: 9,
    completedModules: 9,
    avgQuizScore: 94,
    accountsReady: 3,
    shadowingApproved: true,
    day15Status: 'Certified',
    day15Score: 95,
  },
  {
    id: 'tr-2',
    name: 'Mekdes Assefa',
    cohort: 'Batch 2026-Q4 (Addis HQ)',
    currentModule: 6,
    completedModules: 5,
    avgQuizScore: 89,
    accountsReady: 2,
    shadowingApproved: false,
    day15Status: 'In Progress',
  },
  {
    id: 'tr-3',
    name: 'Yared Lemma',
    cohort: 'Batch 2026-Q4 (Addis HQ)',
    currentModule: 9,
    completedModules: 8,
    avgQuizScore: 84,
    accountsReady: 3,
    shadowingApproved: true,
    day15Status: 'Remediation',
    day15Score: 84,
  },
];
