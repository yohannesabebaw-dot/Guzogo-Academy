import { CourseModule } from '../types/lms';

export const MODULES_M1_M2: CourseModule[] = [
  // =========================================================================
  // MODULE 1 — HOSPITALITY & HOTEL FUNDAMENTALS (6 Pages · 60 MCQs)
  // =========================================================================
  {
    id: 'm1',
    number: 1,
    week: 1,
    daysLabel: 'Days 1–2',
    title: 'Hospitality & Hotel Fundamentals',
    subtitle:
      'Property types, classification dimensions, star ratings across markets, room hierarchies, bed dimensions, occupancy traps & meal plans',
    unlocksLabel: 'Module 2 & Week 1 Cheat Sheet',
    pages: [
      {
        id: 'm1-p1',
        moduleId: 'm1',
        pageNumber: 1,
        title: 'What Is a Hotel & Property Types',
        type: 'Concept',
        estimatedMinutes: 30,
        summary:
          'Understand the origin and commercial definition of a hotel, how departments coordinate behind the scenes, the 6 core classification dimensions, and all 14 global property types.',
        heroImageKey: 'heroLobby',
        heroCaption: 'Welcoming modern hotel lobby & 24-hour front-office guest reception',
        showHotelDepartmentsDiagram: true,
        sections: [
          {
            heading: '1. What Is a Hotel? (Core Definition & Origin)',
            paragraphs: [
              'The word hospitality traces back to the Proto-Indo-European root ghos-ti—meaning stranger, guest, or host—and the Latin word hospitalitas, describing the generous reception and care of travelers away from home.',
              'In practical commercial terms, a hotel is a building or commercial establishment providing short-term paid lodging (typically one night, several nights, or a few weeks), meals and beverages, and essential guest services to the traveling public. Unlike long-term residential apartment leases, hotel stays are transient and include daily operational support.',
              'Modern hotels generally provide private en-suite bathrooms, in-room climate control, television, telephone/Wi-Fi, daily housekeeping, 24-hour reception, laundry, and safe deposit facilities. Larger properties also operate concierges, restaurants, executive lounges, conference halls, fitness centers, and swimming pools.',
              'Behind the scenes, every guest stay depends on two operational groups: Core guest-facing departments (Front Office handling reservations, check-in, keys, and billing; Housekeeping ensuring rooms are clean and ready; and Food & Beverage) and Support departments (Finance/Accounting, Sales & Marketing, Security, IT, and Engineering).',
              'Under the UNWTO (United Nations World Tourism Organization) definition, a traveler is generally classified as a tourist only when staying away from home for at least one night—which makes the hotel and accommodation sector the foundational pillar of global travel.',
            ],
          },
          {
            heading: '2. Why Property Type Matters for a Booking Specialist',
            paragraphs: [
              'Selecting the wrong property category—even in the right city and budget—creates immediate customer dissatisfaction at arrival. Review the five operational impacts below before recommending any hotel:',
            ],
            bullets: [
              'Guest Expectations & Space: Placing a family staying 10 nights into a compact standard room instead of an Aparthotel with a kitchen and separate living area creates daily stress.',
              'Location & Transit Convenience: Booking a city-center hotel for a 6-hour overnight layover instead of an Airport Transit hotel risks missed morning flights and costly round-trip taxis.',
              'Amenities, Rules & Access: Expecting 24-hour room service or luggage porters at a small B&B / Guest House leads to complaints; expecting private bathrooms in a shared Hostel dorm creates check-in crises.',
              'Pricing, Stay Rules & Distribution: Resorts emphasize packages and minimum-stay rules; aparthotels use weekly tiers and stricter deposits; city business hotels drive weekday corporate GDS rates; hostels and small independents rely heavily on online discovery and transparent room/bed descriptions.',
              'Rate Control & Service Consistency (Ownership Effect): Product type (e.g., boutique) and ownership model (independent, soft-brand/franchise, owned chain) are distinct—two boutique properties can look identical to a guest yet differ completely in who controls rates, cancellation flexibility, guest data, and booking channels.',
            ],
          },
        ],
        tables: [
          {
            title: '3. How Hotels Are Classified — The 6 Core Dimensions',
            headers: ['Classification Dimension', 'Core Categories', 'Booking Specialist Takeaway'],
            rows: [
              [
                'Location',
                'City-center/downtown, suburban, airport/transit, highway/motel, coastal/mountain/island resort (plus niche floatels on water or rotels on wheels)',
                'Always match district & transit link to the traveler’s daily appointments or flight time.',
              ],
              [
                'Size (Room Count)',
                'Small (<= 100 rooms), Medium (100–300 rooms), Large (over 300 rooms), Mega (over 1,000 rooms)',
                'Larger properties offer more conference/dining capacity; small properties sell out quickly during expos.',
              ],
              [
                'Length of Stay',
                'Transient (1 night to a few nights), Semi-residential, Residential / Extended-Stay (weeks to months)',
                'Medical or project travelers staying 10+ nights benefit from Extended-Stay / Aparthotel rates.',
              ],
              [
                'Level of Service',
                'Economy / Budget (clean essentials), Mid-Range / Select-Service (balanced comfort), Full-Service / Luxury (high-touch staff, concierge, wellness)',
                'Verify whether bell service, 24h dining, or room service is required by VIP/corporate guests.',
              ],
              [
                'Target Market',
                'Business/corporate, leisure/resort, extended-stay, B&B, medical, Umrah/religious, casino/conference',
                'Qualify WHY the guest is traveling before opening search filters.',
              ],
              [
                'Ownership & Brand Model',
                'Independent, Soft Brand / Franchise, Multinational Chain (note economic leakage back to foreign HQ)',
                'Chains provide predictable global SOPs; independents offer local character and retain revenue locally.',
              ],
            ],
          },
        ],
        iconCardsTitle: '4. Complete Property-Type Field Guide (14 Property Types)',
        iconCards: [
          {
            iconName: 'Briefcase',
            imageKey: 'cityBusinessHotel',
            title: 'City-Center / Business Hotel',
            subtitle: 'Weekday Corporate Hubs',
            details: [
              'Located near commercial districts, embassies, and convention venues with meeting rooms, desks, and fast Wi-Fi.',
              'Example: Nippon Hotel Taksim (Istanbul) · Caution: weekend leisure rates may differ from weekday corporate peaks.',
            ],
          },
          {
            iconName: 'Sparkles',
            imageKey: 'luxuryHotel',
            title: 'Full-Service & Luxury Hotel',
            subtitle: 'High-Touch Amenities',
            details: [
              'Concierge, fine dining, spas, valet parking, and 24-hour room service.',
              'Example: Radisson Blu Deira Creek (Dubai) · Caution: often enforces higher physical credit-card incidental holds.',
            ],
          },
          {
            iconName: 'Globe',
            imageKey: 'chainHotel',
            title: 'Chain Hotel',
            subtitle: 'Multinational Brand Standards',
            details: [
              'Operated under global groups like Hilton, Marriott, Accor (Ibis), or Travelodge with predictable standards.',
              'Video note: "Economic leakage" occurs when profits flow out of the local host country to foreign headquarters.',
            ],
          },
          {
            iconName: 'Building2',
            imageKey: 'independentHotel',
            title: 'Independent Hotel',
            subtitle: 'Locally & Privately Owned',
            details: [
              'Single or small local ownership with flexible direct contract terms and unique local character.',
              'Revenue stays inside the local economy; verify check-in hours and security standards individually.',
            ],
          },
          {
            iconName: 'Palette',
            imageKey: 'boutiqueHotel',
            title: 'Boutique Hotel',
            subtitle: 'Design-Led (< 100 Rooms)',
            details: [
              'Themed, intimate architecture and curated guest experiences—often under 100 rooms.',
              'Verify whether the property is truly independent or a soft-brand chain before quoting cancellation terms.',
            ],
          },
          {
            iconName: 'Home',
            imageKey: 'aparthotel',
            title: 'Aparthotel / Extended-Stay',
            subtitle: 'Apartment + Hotel Services',
            details: [
              'Separate living/sleeping areas, kitchen/kitchenette, and laundry paired with housekeeping/reception.',
              'Ideal for families, 10+ night medical stays, and corporate relocations; check weekly deposit terms.',
            ],
          },
          {
            iconName: 'Coffee',
            imageKey: 'bedAndBreakfast',
            title: 'Guest House / Bed & Breakfast (B&B)',
            subtitle: 'Intimate & Owner-Run',
            details: [
              'Often converted private homes serving cooked or continental breakfast in a personal setting.',
              'Caution: confirm night reception hours and verify private en-suite vs. shared bathroom before booking.',
            ],
          },
          {
            iconName: 'Plane',
            imageKey: 'airportHotel',
            title: 'Airport / Transit Hotel',
            subtitle: 'Terminal-Connected or Shuttle',
            details: [
              'Inside or beside major terminals—sometimes linked directly by air bridge or 24/7 shuttle.',
              'Example: Four Points Nairobi Airport · Ideal for early departures, late arrivals, crew, and layovers.',
            ],
          },
          {
            iconName: 'Palmtree',
            imageKey: 'resortHotel',
            title: 'Resort Hotel (Beach & Ski Resorts)',
            subtitle: 'Self-Contained Destinations',
            details: [
              'Restaurants, pools, shops, and recreation on-site (popular in Egypt, the Caribbean, and China); ski resorts offer direct slope access.',
              'Watch mandatory local resort fees and stricter seasonal cancellation cutoffs.',
            ],
          },
          {
            iconName: 'Car',
            imageKey: 'motel',
            title: 'Motel (Roadside / Motor Hotel)',
            subtitle: 'Highway Motorist Lodging',
            details: [
              'Common across North American highways for road trips; room doors typically open directly outdoors to adjacent parking.',
              'Rarely suitable for corporate or visa-letter travelers seeking urban transit.',
            ],
          },
          {
            iconName: 'Users',
            imageKey: 'hostel',
            title: 'Hostel',
            subtitle: 'Budget Social Lodging',
            details: [
              'Shared dormitory bunk beds, communal kitchens, and optional private rooms; open to travelers of ANY age.',
              'Never book a shared dorm bed when the guest expects a private en-suite hotel room.',
            ],
          },
          {
            iconName: 'Leaf',
            imageKey: 'ecoHotel',
            title: 'Eco Hotel',
            subtitle: 'Sustainability-Driven',
            details: [
              'Solar power, greywater recycling, reduced linen turnover, and local sourcing (common in The Gambia & Costa Rica).',
              'Brief guests that eco properties may limit single-use plastics or 24/7 heavy AC.',
            ],
          },
          {
            iconName: 'UtensilsCrossed',
            imageKey: 'gastroHotel',
            title: 'Gastro Hotel',
            subtitle: 'Culinary-Focused Stay',
            details: [
              'Built around acclaimed or Michelin-starred restaurants, on-site gardens, and tasting menus.',
              'Verify whether dining reservations must be booked weeks ahead separately from the room.',
            ],
          },
          {
            iconName: 'Clock',
            imageKey: 'microstayPopup',
            title: 'Microstay & Pop-Up Hotels',
            subtitle: 'Hourly Turnovers & Event Tents',
            details: [
              'Microstay: short daytime/hourly blocks turning over a room multiple times in 24h for transit rest.',
              'Pop-Up: temporary tent/fabric structures erected near festivals or major sporting events.',
            ],
          },
        ],
        callouts: [
          {
            type: 'policy',
            title: 'Star-Rating Reality Check',
            body: 'There is NO single global star-rating authority. A 4-star hotel in Accra, Istanbul, or Dubai can represent very different room sizes and service levels. Some countries count facility checklists rather than service quality, and select ultra-luxury brands such as Aman opt out of official star rankings altogether.',
          },
        ],
        videoIds: ['er_aoy4zeTg'],
        quiz: {
          passingScore: 80,
          questions: [
            {
              id: 'm1p1q1',
              category: 'general',
              source: 'Reading Material',
              prompt: 'What is the standard commercial definition of a hotel?',
              options: [
                'A private residence leased exclusively by the year with no reception staff',
                'A commercial building providing short-term lodging, meals, and guest services to the traveling public',
                'A roadside parking lot offering vehicle storage without private rooms',
                'A shared dormitory restricted strictly to university students under 25',
              ],
              correctIndex: 1,
              explanation:
                'A hotel is a commercial establishment supplying short-term paid accommodation, dining, and guest services (housekeeping, reception, and often dining/concierge) to travelers.',
            },
            {
              id: 'm1p1q2',
              category: 'general',
              source: 'Video',
              videoTimestamp: '01:56',
              prompt:
                "Under the UNWTO tourism definition cited in Dr. Hayley Stainton's video, what makes someone a \"tourist\" who relies on accommodation?",
              options: [
                'Crossing an international border even for a 2-hour meeting',
                'Traveling by commercial airplane instead of by train or bus',
                'Staying away from home for at least one night',
                'Booking a room inside a multinational chain hotel',
              ],
              correctIndex: 2,
              explanation:
                'The video notes that under the widely cited UNWTO definition, being a tourist requires staying away from home for at least one night, making overnight accommodation essential.',
            },
            {
              id: 'm1p1q3',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Under typical room-count size classifications, how is a 220-room property categorized?',
              options: ['Small hotel', 'Medium hotel', 'Large hotel', 'Mega hotel'],
              correctIndex: 1,
              explanation:
                'Standard hospitality tiers usually classify properties with 100 rooms or fewer as small, 100–300 rooms as medium, over 300 as large, and over 1,000 as mega hotels.',
            },
            {
              id: 'm1p1q4',
              category: 'general',
              source: 'Reading Material',
              prompt:
                "Why does a property's ownership model (independent vs. franchise/soft brand vs. chain) matter even when two boutique hotels look similar to a guest?",
              options: [
                'It determines the exact width and length of every mattress inside the building',
                'It determines who controls rates, guest data, distribution, and how consistent brand standards tend to be',
                'Independent hotels cannot accept international passport holders',
                'Soft-brand hotels are prohibited from serving breakfast',
              ],
              correctIndex: 1,
              explanation:
                'Product type and ownership are separate concepts; ownership shapes rate control, cancellation terms, guest data ownership, and booking channel management.',
            },
            {
              id: 'm1p1q5',
              category: 'general',
              source: 'Video',
              videoTimestamp: '05:00',
              prompt: 'What drawback of multinational chain hotels does Dr. Stainton highlight in the video?',
              options: [
                'They offer completely unpredictable room standards in every city',
                'They do not allow late arrival notices or early check-in requests',
                '"Economic leakage" — much of the guest revenue leaves the local destination back to foreign corporate headquarters',
                'They refuse card payments and accept cash only',
              ],
              correctIndex: 2,
              explanation:
                'While chain hotels give consistent global standards, Dr. Stainton explains that revenue often leaks out of the local economy to multinational parent companies abroad.',
            },
            {
              id: 'm1p1q6',
              category: 'general',
              source: 'Video',
              videoTimestamp: '03:07',
              prompt:
                'A family with two young children wants a separate living/sleeping space and cooking facilities to make breakfast in-room during a 10-night trip. Which property type fits best?',
              options: ['Motel', 'Aparthotel', 'Microstay hotel', 'Gastro hotel'],
              correctIndex: 1,
              explanation:
                'Aparthotels combine apartment conveniences (separate living and sleeping spaces plus kitchen facilities) with hotel services, ideal for families and longer stays.',
            },
            {
              id: 'm1p1q7',
              category: 'general',
              source: 'Video',
              videoTimestamp: '09:10',
              prompt: 'What distinguishes a microstay hotel from a traditional overnight hotel?',
              options: [
                'Guests may only stay on annual residential contracts',
                'Rooms are sold for short blocks of a few hours, letting the hotel turn over the same room multiple times within 24 hours',
                'Every microstay property is a temporary tent built for music festivals',
                'Rooms do not include private space to sleep or rest',
              ],
              correctIndex: 1,
              explanation:
                'Microstay hotels serve day-rest and transit travelers who need a few hours rather than a full night, allowing more than one paid stay per room in a 24-hour cycle.',
            },
            {
              id: 'm1p1q8',
              category: 'general',
              source: 'Video',
              videoTimestamp: '10:00',
              prompt: 'How does a classic roadside motel layout differ from a typical city-center hotel?',
              options: [
                'Room doors usually open directly outdoors to a parking space rather than onto an interior corridor',
                'Motels are always located inside airport terminals connected by an air bridge',
                'Motels require guests to purchase all-inclusive meal plans',
                'Motels never allow travelers arriving by car',
              ],
              correctIndex: 0,
              explanation:
                'Motels are built around road-trip motorists, commonly offering exterior room access straight to adjacent parking.',
            },
            {
              id: 'm1p1q9',
              category: 'general',
              source: 'Video',
              videoTimestamp: '07:49',
              prompt:
                'A budget solo traveler asks if they can stay at a hostel at age 38. Based on the video, what is the accurate answer?',
              options: [
                'No — hostels restrict bookings strictly to guests under age 25',
                'Yes — although hostels are especially popular with young backpackers and students, travelers of any age can stay (in shared dorms or private rooms)',
                'No — hostels only admit organized university tour groups',
                'Yes, but only if booked as part of a golf resort package',
              ],
              correctIndex: 1,
              explanation:
                'Hostels offer budget shared dormitories, shared kitchens, and optional private rooms; anyone of any age can stay there.',
            },
            {
              id: 'm1p1q10',
              category: 'general',
              source: 'Reading Material',
              prompt:
                'A client expects a "4-star" hotel in Accra to match the exact facilities and service quality of a "4-star" hotel in Dubai. What should the specialist clarify?',
              options: [
                'A single UN board enforces identical 4-star inspection rules worldwide',
                'There is no global star-rating authority; ratings vary by country and can reflect local facility checklists or self-assignment rather than consistent experience',
                'Only independent hotels are permitted to use star ratings',
                'Fewer stars automatically mean a newer, renovated building',
              ],
              correctIndex: 1,
              explanation:
                'Star criteria differ significantly by country and region, and some renowned luxury properties choose not to participate in official star-rating programs.',
            },
          ],
        },
      },
      // ---------- M1 PAGE 2: STAR RATINGS ACROSS MARKETS ----------
      {
        id: 'm1-p2',
        moduleId: 'm1',
        pageNumber: 2,
        title: 'Hotel Star Ratings Across Global Markets',
        type: 'Concept',
        estimatedMinutes: 25,
        summary:
          'Learn how 1-star through 5-star classifications work across Europe, the Middle East, Africa, Asia, and North America—including AAA Diamonds, Forbes Travel Guide, and unrated luxury icons.',
        sections: [
          {
            heading: '1. Why Star Ratings Are Not Universal',
            paragraphs: [
              'Many travelers assume a "4-star hotel" guarantees the exact same room dimensions, lobby finishes, breakfast spread, and service responsiveness everywhere on Earth. In reality, hotel star ratings are governed by a fragmented patchwork of national tourism ministries, municipal licensing boards, online travel agency (OTA) self-classifications, and independent hospitality inspection bodies.',
              'Some national boards grade hotels using purely mechanical facility checklists—awarding points simply for whether a building installs a hairdryer, an elevator, a luggage scale, or a swimming pool. A hotel can pass a checklist while still having thin walls, aging mattresses, or slow front-desk staffing. Conversely, respected private North American and global luxury inspection systems—most notably AAA Diamond Ratings and Forbes Travel Guide Five-Star inspections—weigh human service etiquette, cleanliness under black-light audits, and arrival/departure consistency far more heavily than mechanical checkboxes.',
              'Because there is no single United Nations or ISO hotel rating regulator, a GuzoGo specialist must translate "stars" into local reality before the traveler transfers ETB.',
            ],
          },
          {
            heading: '2. Regional Market Realities for GuzoGo Travelers',
            paragraphs: [
              'Dubai & Saudi Arabia (GCC Corridors): Government tourism boards such as Dubai’s Department of Economy and Tourism (DET/DTCM) enforce strict, modern architectural benchmarks. As a result, a contemporary 4-star hotel in Al Barsha or Business Bay frequently rivals European 5-star properties in lobby scale, soundproofing, rooftop pools, and 24-hour dining.',
              'London, Paris & Historic Europe: Centuries-old protected buildings impose tight structural footprints. Even pricey, well-reviewed 3-star and 4-star boutique properties in Central London (Zones 1–2) or Paris often feature compact guest rooms (13–18 square meters), narrow elevators, fewer twin beds, and breakfast sold separately unless booked explicitly as Bed & Breakfast (BB).',
              'Istanbul & Cairo: Classification varies heavily by neighborhood and renovation year. Newer 4-star business hotels along Taksim or Levent offer crisp modern amenities, whereas certain legacy 4-star tourist buildings in Old City / Sultanahmet may have steep stairs, smaller bathrooms, or variable heating/cooling.',
              'Accra, Nairobi & Addis Ababa (African Business Corridors): Top 4-star and 5-star hotels focus heavily on perimeter security, backup power generators, reliable high-speed internet, conference halls, and scheduled airport shuttles. Older 3-star properties outside core business zones can carry outdated government ratings, making recent verified guest feedback critical.',
            ],
            bullets: [
              'Never quote a hotel purely on its star badge—verify renovation date, square meterage, elevator availability, and distance to the traveler’s real destination.',
              'When recommending an economy or 2-star European hotel to a first-time international traveler from Addis Ababa, explicitly clarify compact room size and whether Reception closes overnight.',
              'Remind 5-star travelers paying ETB upfront at GuzoGo that upscale hotels still authorize substantial physical credit-card incidental holds (often 100–250 USD equivalent per night) at check-in.',
            ],
          },
          {
            heading: '3. Worked Specialist Scenarios: Managing Star Expectations',
            paragraphs: [
              'Scenario A — Corporate Trade Buyer (Addis Ababa to Dubai): Client Dawit Bekele asks for a "clean 3-star near Metro under 15,000 ETB/night." In Dubai, 3-star select-service hotels such as Ibis or Rove properties deliver modern showers, reliable Wi-Fi, 24-hour desks, and walking access to the Red Line Metro—exceeding what many clients expect from a "3-star" label.',
              'Scenario B — Medical Follow-Up Family (London): Client Selamawit Tadesse assumes a "4-star Central London" hotel equals a sprawling Dubai suite. By explaining London’s historic room sizes (15–17 sqm) ahead of payment and offering a slightly larger room tier or serviced aparthotel in Kensington, you eliminate a check-in complaint.',
            ],
          },
        ],
        iconCardsTitle: 'Independent & Alternate Rating Systems to Know',
        iconCards: [
          {
            iconName: 'Award',
            code: 'AAA',
            title: 'AAA Diamond Ratings',
            subtitle: 'North America, Caribbean & Mexico',
            details: [
              'Ranks properties from 1 to 5 Diamonds using unannounced annual on-site inspectors.',
              'Weighs housekeeping, maintenance, security, and guest-facing hospitality equally.',
            ],
          },
          {
            iconName: 'Sparkles',
            code: 'FORBES',
            title: 'Forbes Travel Guide',
            subtitle: 'Global Ultra-Luxury Standard',
            details: [
              'Strict anonymous evaluations scoring up to 900 objective service and facility standards.',
              'Grants Recommended, Four-Star, and rare Five-Star designations worldwide.',
            ],
          },
          {
            iconName: 'Building2',
            code: 'OTA',
            title: 'OTA Self-Assigned Stars',
            subtitle: 'Requires Specialist Verification',
            details: [
              'Some online marketplaces display stars submitted directly by the property owner.',
              'Always cross-check verified traveler scores and room photos before confirming.',
            ],
            warning: 'Do not mistake high OTA review score (e.g., 9.2/10 B&B) for a 5-star facility tier.',
          },
          {
            iconName: 'Crown',
            code: 'UNRATED',
            title: 'Opt-Out Luxury Properties',
            subtitle: 'Beyond Official Star Badges',
            details: [
              'Ultra-luxury brands such as Aman or private heritage palaces sometimes decline national star plaques.',
              'Evaluate them by service ratio, suite dimensions, and brand reputation instead.',
            ],
          },
        ],
        tables: [
          {
            title: '1-Star to 5-Star Practical Specialist Guide',
            headers: ['Star Tier', 'Typical Physical & Service Standards', 'What to Clarify Before Booking'],
            rows: [
              ['1★ (Tourist / Basic)', 'Clean private sleeping space, minimal furnishings, limited reception hours, no porters', 'Verify en-suite vs. shared bathroom, stairs vs. lift, and late-night entry access.'],
              ['2★ (Budget / Economy)', 'En-suite shower, basic TV/Wi-Fi, vending or simple continental breakfast, compact space', 'Often lacks elevators or luggage help; confirm AC/heating in hot/cold months.'],
              ['3★ (Mid-Scale / Select-Service)', 'Comfortable bedding, work desk, Wi-Fi, 24h reception, optional café/restaurant', 'Strong value tier for Dubai/Bangkok/Istanbul; check exact room sqm in London/Paris.'],
              ['4★ (Upscale / Full-Service)', 'Spacious lobby, full restaurant/bar, gym, concierge, 24h front desk & room service', 'Confirm whether breakfast is included (BB vs. RO) and card incidental deposit rules.'],
              ['5★ (Luxury / Flagship)', 'Valet, bell service, spa, multiple dining venues, high staff-to-guest ratio, turndown service', 'Alert ETB-only guests about substantial credit-card incidental holds at arrival.'],
            ],
          },
        ],
        callouts: [
          {
            type: 'tip',
            title: 'Unrated & Self-Rated Luxury Properties',
            body: 'Ultra-luxury brands such as Aman, or boutique palaces in Europe, sometimes opt out of government star badges altogether. Conversely, an OTA listing may show "4 stars" based on owner self-declaration. Always check recent verified traveler reviews, square meterage, and physical amenities.',
          },
        ],
        videoIds: ['MIUnI2mAt5E'],
        quiz: {
          passingScore: 80,
          questions: [
            {
              id: 'm1p2q1',
              category: 'general',
              source: 'Video',
              videoTimestamp: '00:20',
              prompt: 'What is the primary goal of hotel star ratings as explained in the WebstaurantStore video?',
              options: [
                'To lock every hotel in the world to the exact same nightly USD price',
                'To give travelers a quick benchmark of expected amenities, service level, and property quality',
                'To indicate how far a hotel sits from the nearest international airport',
                'To certify which hotels accept Telebirr payments',
              ],
              correctIndex: 1,
              explanation:
                'Star ratings summarize expected amenities, staffing, and comfort levels so travelers can compare options quickly.',
            },
            {
              id: 'm1p2q2',
              category: 'general',
              source: 'Video',
              videoTimestamp: '00:40',
              prompt: 'Which feature is most characteristic of a 1-star hotel in the video?',
              options: [
                'On-site Michelin-starred tasting restaurants and personal butlers',
                'Basic sleeping accommodations with minimal amenities and limited or no room service',
                'Private rooftop infinity pools and 24-hour valet parking',
                'Mandatory all-inclusive meals and spa access',
              ],
              correctIndex: 1,
              explanation:
                '1-star hotels focus strictly on basic overnight shelter with minimal extra services.',
            },
            {
              id: 'm1p2q3',
              category: 'general',
              source: 'Video',
              videoTimestamp: '01:05',
              prompt: 'How do 3-star hotels typically position themselves compared with 1-star and 2-star properties?',
              options: [
                'They offer a balanced step-up with reliable comfort, upgraded furnishings, Wi-Fi, and often breakfast or fitness space',
                'They only accept guests staying for more than 30 nights',
                'They eliminate private bathrooms to save space',
                'They operate exclusively at roadside highway exits',
              ],
              correctIndex: 0,
              explanation:
                '3-star properties bridge budget and upscale tiers with solid comfort, desks, Wi-Fi, and standard guest services.',
            },
            {
              id: 'm1p2q4',
              category: 'general',
              source: 'Video',
              videoTimestamp: '01:25',
              prompt: 'What separates a 5-star hotel from a 3-star hotel?',
              options: [
                'Higher staff-to-guest ratio, luxury finishes, concierge/valet service, fine dining, and wellness facilities',
                'Only the presence of a television in the room',
                'Free international airfare included with every night',
                'Absence of a reception desk',
              ],
              correctIndex: 0,
              explanation:
                '5-star hotels combine upscale architecture with personalized concierge, fine dining, spa/wellness, and high-touch service.',
            },
            {
              id: 'm1p2q5',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Which two prominent North American / global independent inspection systems rate hospitality quality alongside or instead of national star boards?',
              options: [
                'IATA and ICAO',
                'AAA Diamond Ratings and Forbes Travel Guide',
                'Telebirr and CBE Birr',
                'UNWTO and UNESCO',
              ],
              correctIndex: 1,
              explanation:
                'AAA (Diamonds) and Forbes Travel Guide (Five-Star inspections) evaluate service and physical quality rigorously.',
            },
            {
              id: 'm1p2q6',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Why might a historic 4-star hotel in central London feel smaller than a 4-star hotel in Dubai?',
              options: [
                'London forbids hotels from having lobbies',
                'Historic European buildings have tighter room footprints and smaller lifts, whereas Dubai builds large modern towers under strict DTCM tiers',
                'Dubai 4-star hotels never include bathrooms',
                'London 4-star hotels do not allow international guests',
              ],
              correctIndex: 1,
              explanation:
                'Building age, urban density, and local tourism board rules create big differences between regions.',
            },
            {
              id: 'm1p2q7',
              category: 'general',
              source: 'Reading Material',
              prompt: 'What is a key risk when relying solely on an OTA "star" icon without reading property details?',
              options: [
                'Some OTA stars reflect owner self-rating or mechanical checklists (e.g., counting a hairdryer) rather than verified service quality',
                'OTA websites convert stars into Ethiopian Birr automatically',
                '5-star hotels never allow breakfast',
                '3-star hotels are always non-refundable',
              ],
              correctIndex: 0,
              explanation:
                'Self-declared or checklist-only ratings can overstate real room quality, so specialists verify reviews and amenities.',
            },
            {
              id: 'm1p2q8',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A corporate traveler without a physical Visa/Mastercard selects a 5-star European hotel. What should you proactively check?',
              options: [
                'Whether the 5-star property requires a high physical credit-card incidental deposit at check-in',
                'Whether 5-star hotels accept Ethiopian Birr banknotes',
                'Whether the hotel has at least 1,000 rooms',
                'Nothing—ETB prepayment covers all personal minibar and spa deposits',
              ],
              correctIndex: 0,
              explanation:
                'Prepaid room vouchers do not waive incidental security holds required by upscale properties.',
            },
            {
              id: 'm1p2q9',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Why do select ultra-luxury brands (such as Aman) sometimes appear without an official national star badge?',
              options: [
                'They failed basic cleanliness inspections',
                'They intentionally opt out of government star-rating systems, relying on brand reputation and independent luxury guides',
                'They only operate as highway motels',
                'They are restricted to 1-night transit stays',
              ],
              correctIndex: 1,
              explanation:
                'Some premier luxury brands decline official government classification programs.',
            },
            {
              id: 'm1p2q10',
              category: 'general',
              source: 'Reading Material',
              prompt: 'For a solo trader looking for clean Wi-Fi, Metro access, and breakfast in Dubai at 14,000 ETB/night, which star tier is usually the strongest match?',
              options: [
                '1-star hostel dorm',
                '3-star select-service business hotel (e.g., Ibis Al Rigga)',
                '5-star beachfront resort on Palm Jumeirah',
                'Highway motel without Metro access',
              ],
              correctIndex: 1,
              explanation:
                'Well-located 3-star select-service hotels fit trader budgets while offering clean rooms, Metro links, and breakfast.',
            },
          ],
        },
      },
      // ---------- M1 PAGE 3: ROOM CATEGORIES & LAYOUTS ----------
      {
        id: 'm1-p3',
        moduleId: 'm1',
        pageNumber: 3,
        title: 'Hotel Room Categories & Layouts',
        type: 'Concept',
        estimatedMinutes: 25,
        summary:
          'Decode room hierarchies from Standard and Superior up to Executive/Club, Junior Suites, Suites, Studios, 1–2BR Apartments, and Connecting vs. Adjoining configurations.',
        sections: [
          {
            heading: '1. Understanding the Room Grade Ladder',
            paragraphs: [
              'Within a single hotel property, dozens of room names can appear in live search results. Each room category dictates usable floor area (square meters), natural light/view, floor elevation, bathroom layout (walk-in shower vs. soaking tub), and lounge or breakfast privileges.',
              'Specialists must distinguish three separate dimensions hidden inside supplier room descriptions: (a) Structural Layout (Studio, 1-Bedroom Apartment, Full Suite vs. open-plan Junior Suite), (b) Grade & Elevation Upgrades (Standard vs. Superior vs. Deluxe, courtyard view vs. sea/skyline view), and (c) Privilege Tiers (Executive or Club Floor rooms granting Executive Lounge entry, evening canapés, and late check-out requests).',
              'Promising a family "a separate private living room" while mistakenly issuing a Junior Suite—which is simply one larger undivided room containing both bed and sofa—creates immediate disappointment at check-in and forces expensive on-site upgrades.',
            ],
          },
          {
            heading: '2. Connecting vs. Adjoining vs. Adjacent Rooms',
            paragraphs: [
              'Families traveling with young children or medical caregivers frequently ask for "two rooms together." Front offices enforce strict architectural definitions that every GuzoGo agent must respect and communicate clearly:',
              'Connecting Rooms share an INTERNAL lockable doorway connecting both bedrooms directly inside the suite perimeter, letting parents supervise children safely without entering the public corridor. Adjoining Rooms sit immediately side-by-side sharing a structural wall, but have NO interior doorway—guests must step into the corridor to pass between rooms. Adjacent Rooms are simply near each other along the same wing, across the hallway, or around the corner.',
              'Unless a supplier sells an explicitly named, guaranteed "Family Connecting Two-Room Unit," connecting doors remain "Request Only — Subject to Availability at Check-In." Put that exact expectation in writing on Telegram and email quotes so parents are never blindsided.',
            ],
            bullets: [
              'Verify balcony/window rules (some airport and high-rise business hotels have sealed windows that do not open).',
              'Confirm "Run of House" (ROH) bookings honestly: ROH lets the hotel assign whichever standard/available category remains empty at check-in, often low floors or twin/double mix.',
              'Check Accessibility / Accessible Rooms only when requested, as roll-in wet-room showers differ from standard bathrooms.',
            ],
          },
          {
            heading: '3. Worked Specialist Scenarios: Room Category Matching',
            paragraphs: [
              'Scenario A — Senior Diplomat in Riyadh: Guest Hana Mekonnen needs quiet workspace and private meeting hours in her hotel. Booking an Executive/Club Room instead of a Standard Room unlocks Executive Lounge seating, quieter top-floor rooms, and complimentary pressing—worth far more than the small nightly difference.',
              'Scenario B — Medical Patient + Two Caregivers (Bangkok, 14 Nights): Instead of booking two disconnected Standard hotel rooms without cooking tools, recommending a 2-Bedroom Serviced Apartment gives two closed bedrooms, a shared dining area, laundry machine, and full kitchen at a lower total ETB cost.',
            ],
          },
        ],
        tables: [
          {
            title: 'Quick Comparison: Structural Room Formats',
            headers: ['Category', 'Separate Living Room?', 'Kitchen / Kitchenette?', 'Best GuzoGo Traveler Profile'],
            rows: [
              ['Standard / Superior / Deluxe', 'No (Single bedroom + desk/chair)', 'No (Kettle / minibar only)', '1–5 night corporate, transit, or solo trips'],
              ['Executive / Club Room', 'No (Larger desk + Club Lounge access)', 'No (Lounge refreshments included)', 'Senior executives, diplomats, NGO directors'],
              ['Junior Suite', 'No dividing door (Open sitting zone)', 'Rarely (Coffee machine / bar)', 'Couples or VIP travelers wanting extra floor space'],
              ['Full Suite (1BR Suite)', 'Yes (Closed door to living/dining room)', 'Sometimes (Pantry / wet bar)', 'VIP delegations, honeymooners, private family stays'],
              ['Studio Apartment', 'Open-plan bed + sofa area', 'Yes (Hob, fridge, cookware)', 'Longer solo/couple medical or project trips'],
              ['1–2BR Apartment', 'Yes (Dedicated private lounge)', 'Yes (Full kitchen + washer)', 'Families with children or multi-week medical stays'],
            ],
          },
        ],
        iconCardsTitle: 'Core Room Categories Reference',
        iconCards: [
          {
            iconName: 'BedDouble',
            imageKey: 'roomClassic',
            code: 'STD / SUP',
            title: 'Standard & Superior Rooms',
            subtitle: 'Base Tier vs. Mild Upgrade',
            details: [
              'Standard: Entry-level room size, typically lower floors or courtyard/street views.',
              'Superior: Slightly larger floor plan, renovated decor, or improved city/garden view.',
            ],
          },
          {
            iconName: 'Sparkles',
            imageKey: 'roomDeluxe',
            code: 'DLX / EXEC',
            title: 'Deluxe & Executive / Club Rooms',
            subtitle: 'Space & Business Perks',
            details: [
              'Deluxe: Generous square footage, upgraded bath/King bed, premium amenities.',
              'Executive / Club: Higher floors + Executive Lounge access (evening snacks, meeting hours, priority check-in).',
            ],
          },
          {
            iconName: 'Crown',
            imageKey: 'roomSuite',
            code: 'J.SUITE / STE',
            title: 'Junior Suite vs. Full Suite',
            subtitle: 'Open Sitting Area vs. Separate Bedroom',
            details: [
              'Junior Suite: One large open-plan room combining bed and sofa/lounge area (no dividing door).',
              'Full Suite (Presidential / Executive Suite): Separate bedroom closed off from a dedicated living/dining room.',
            ],
          },
          {
            iconName: 'Home',
            imageKey: 'aparthotel',
            code: 'STU / 1–2BR',
            title: 'Studio & 1–2BR Apartments',
            subtitle: 'Kitchenette & Multi-Bedroom',
            details: [
              'Studio: Open sleeping + kitchenette in one space (great for 1–2 guests on longer stays).',
              '1–2BR Apartment: Separate private bedrooms + kitchen + lounge—best for families & medical stays.',
            ],
          },
          {
            iconName: 'DoorOpen',
            imageKey: 'roomTwin',
            code: 'CONN vs ADJ',
            title: 'Connecting vs. Adjoining Rooms',
            subtitle: 'Internal Door vs. Shared Wall',
            details: [
              'Connecting: Internal door linking two rooms directly.',
              'Adjoining: Next door along the corridor with no interior doorway.',
            ],
            warning: 'Never promise guaranteed Connecting rooms on standard supplier bookings unless explicitly confirmed in writing by the hotel.',
          },
        ],
        videoIds: ['clUhdBdofVA', 'QJXyNED6NAY'],
        quiz: {
          passingScore: 80,
          questions: [
            {
              id: 'm1p3q1',
              category: 'general',
              source: 'Reading Material',
              prompt: 'What is the defining structural difference between a Junior Suite and a Full Suite?',
              options: [
                'A Junior Suite is one large open room with a sitting area, whereas a Full Suite has a separate enclosed bedroom and living room',
                'A Junior Suite never includes a bathroom',
                'A Full Suite only allows children under 12',
                'There is no difference—they are identical terms',
              ],
              correctIndex: 0,
              explanation:
                'Junior Suites combine sleeping and sitting zones in one open plan, while Full Suites separate bedroom and living spaces with a door.',
            },
            {
              id: 'm1p3q2',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Parents with ages 5 and 8 ask for two rooms joined by an internal doorway. Which exact room request must you enter?',
              options: ['Adjoining Rooms', 'Connecting Rooms', 'Adjacent Rooms', 'Run of House'],
              correctIndex: 1,
              explanation:
                'Connecting rooms have an internal lockable door between them; Adjoining only means next door.',
            },
            {
              id: 'm1p3q3',
              category: 'general',
              source: 'Video',
              videoTimestamp: '03:15',
              prompt: 'Which extra value is most commonly bundled with an Executive or Club Room?',
              options: [
                'Free domestic flights',
                'Executive Lounge access (quiet workspace, breakfast/evening refreshments, express check-in)',
                'Shared corridor bathrooms',
                'Bunk-bed dormitory access',
              ],
              correctIndex: 1,
              explanation:
                'Executive/Club tiers pair upgraded upper-floor rooms with Executive Lounge privileges.',
            },
            {
              id: 'm1p3q4',
              category: 'general',
              source: 'Video',
              videoTimestamp: '01:55',
              prompt: 'How does a Studio room differ from a Standard hotel room in both videos?',
              options: [
                'A Studio adds a compact kitchenette/living corner within the open room layout',
                'A Studio has 4 separate bedrooms',
                'A Studio prohibits stays longer than 1 night',
                'A Studio has no door locks',
              ],
              correctIndex: 0,
              explanation:
                'Studios integrate sleeping space with a kitchenette/living corner in a single open plan.',
            },
            {
              id: 'm1p3q5',
              category: 'general',
              source: 'Video',
              videoTimestamp: '01:30',
              prompt: 'Which room tier is typically the entry-level, lowest-priced category inside a hotel?',
              options: ['Presidential Suite', 'Standard Room', 'Penthouse', 'Executive Club'],
              correctIndex: 1,
              explanation:
                'Standard rooms represent the baseline size and price tier in a property.',
            },
            {
              id: 'm1p3q6',
              category: 'general',
              source: 'Video',
              videoTimestamp: '11:25',
              prompt: 'When a hotel lists a "Connecting Room" in TYPE Explainer’s guide, who is it primarily designed for?',
              options: [
                'Solo business travelers on a 6-hour layover',
                'Families or small groups who want private internal-door access between two rooms',
                'Long-haul airline cargo crew only',
                'Walk-in hourly microstays',
              ],
              correctIndex: 1,
              explanation:
                'Connecting rooms link two adjacent rooms with an interior doorway for families and groups.',
            },
            {
              id: 'm1p3q7',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Why should a specialist never promise "Connecting rooms are 100% guaranteed" on a standard GDS or bedbank booking?',
              options: [
                'Most suppliers treat Connecting requests as "Subject to Availability at Check-In" unless a specific Family Connecting package was sold and confirmed',
                'Hotels never build doors between rooms',
                'GuzoGo does not allow families to book 2 rooms',
                'Connecting rooms are illegal in Europe',
              ],
              correctIndex: 0,
              explanation:
                'Room requests are non-guaranteed unless explicitly confirmed in writing or booked as a dedicated connecting room code.',
            },
            {
              id: 'm1p3q8',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Four medical travelers (2 patients + 2 caregivers) are staying 14 nights in Bangkok and want privacy plus a full kitchen. What is the best room category?',
              options: ['1x Standard Single', '2-Bedroom Serviced Apartment', '1x Junior Suite', '2x Microstay Pods'],
              correctIndex: 1,
              explanation:
                'A 2-Bedroom Apartment gives two separate enclosed bedrooms plus a kitchen and living area.',
            },
            {
              id: 'm1p3q9',
              category: 'general',
              source: 'Reading Material',
              prompt: 'What does "Adjoining Rooms" mean if confirmed by a hotel desk?',
              options: [
                'Two rooms side-by-side sharing a wall, where guests must exit into the public hallway to go between rooms',
                'Two rooms connected by a private indoor staircase',
                'One room with two King beds',
                'Two rooms on different floors',
              ],
              correctIndex: 0,
              explanation:
                'Adjoining rooms sit next to each other without an interior connecting door.',
            },
            {
              id: 'm1p3q10',
              category: 'general',
              source: 'Video',
              videoTimestamp: '02:40',
              prompt: 'What typically distinguishes a Deluxe Room from a Superior Room?',
              options: [
                'Larger floor space, upgraded furnishings/bathroom fixtures, and often a better view or higher floor',
                'Deluxe rooms omit air conditioning',
                'Superior rooms always include a private swimming pool',
                'Deluxe rooms can only accommodate 1 child',
              ],
              correctIndex: 0,
              explanation:
                'Deluxe sits above Superior on the hotel’s room ladder with more space and higher-grade finishes.',
            },
          ],
        },
      },
      // ---------- M1 PAGE 4: BED SIZES & OCCUPANCY TRAPS ----------
      {
        id: 'm1-p4',
        moduleId: 'm1',
        pageNumber: 4,
        title: 'Bed Sizes, Dimensions & Occupancy Traps',
        type: 'Concept',
        estimatedMinutes: 30,
        summary:
          'Compare all 9 bed size categories visually (Single to Emperor King), master specialty hotel bed configs (Hollywood Twin, Zip-and-Link, Rollaway, Baby Cot), and eliminate occupancy traps.',
        heroImageKey: 'roomTwin',
        heroCaption: 'Twin Room setup: two separate mattresses sized accurately for two adults',
        showBedSizeComparisonDiagram: true,
        sections: [
          {
            heading: '1. Bed Types vs. Guest Occupancy (Never Confuse Them)',
            paragraphs: [
              'One of the highest-risk errors in international hotel reservations is confusing bed count with guest occupancy. A "Double Room" does NOT mean two beds—it means ONE shared bed (typically Full/Double, Queen, or King size) meant for 1 or 2 people sleeping together. A "Twin Room" guarantees TWO separate individual mattresses in the same room, making it mandatory for business colleagues, same-sex friends, siblings, or medical patient + companion pairs.',
              'Even more damaging financially is the "1-Adult Double Occupancy Trap." Many bedbanks and GDS feeds display a cheaper promotional rate for a Standard Double Room priced strictly for 1 Adult. If you confirm and issue that 1-Adult rate when two adults actually walk up to reception, the hotel can legally refuse the second keycard, charge full extra-person walk-in surcharges on the spot, and deny the second breakfast.',
            ],
          },
          {
            heading: '2. Extra Beds, Rollaway Fees & Child Age Cutoffs',
            paragraphs: [
              'Never assume a "Triple" or "Quad" room gives three or four adult travelers three or four identical permanent mattresses. In Europe and the Middle East, many "Triple" rooms consist of 1 Queen bed plus 1 folding rollaway cot or sofa bed suitable mainly for a small child or shorter stay. Always check supplier bed-type notes before confirming 3 full-grown adults into a single room.',
              'Rollaway / extra-bed charges vary dramatically: some resorts charge 25 to 75 USD per night locally at check-in if an extra bed was added as a request rather than priced into the adult occupancy search. Furthermore, child age thresholds are strictly enforced by birth date on passport:',
            ],
            bullets: [
              'Infants (typically Ages 0–2): Usually stay free in a crib/baby cot (request at booking time; verify availability).',
              'Children Sharing Existing Beds (often Ages 3–11, or 3–6 at strict European/Asian hotels): May stay free room-only if sharing parents’ King/Queen bed, yet still pay 50%–100% for breakfast!',
              'Teens (Ages 12+ at nearly all global hotels, sometimes Ages 7+ in Japan/Thailand): Priced strictly as full Adults—entering a 13-year-old as a "Child" causes immediate rejection or extra-adult penalties.',
              'Twin Request vs. Guaranteed Twin: If the room code says "Double or Twin on Request," do NOT guarantee two separate beds to two male or female colleagues—pick a rate explicitly coded Twin (2 Beds).',
            ],
          },
          {
            heading: '3. Worked Specialist Audit Examples',
            paragraphs: [
              'Case 1 (Audit Trap): Booking BKG-1042 shows two male engineers flying to Nairobi for 4 nights, booked in "Superior Double Room — 1 Adult". That booking fails two audits simultaneously: (a) wrong occupancy (1 Adult instead of 2 Adults) and (b) wrong bedding (1 shared bed instead of Twin 2 beds).',
              'Case 2 (Metric Awareness): A tall basketball delegate (198 cm) flying to Washington D.C. asks about bed length. Explaining that a California King (84 inches / 213 cm long) adds 4 inches of legroom compared to a standard Eastern King (80 inches / 203 cm long) showcases specialist product mastery.',
            ],
          },
        ],
        tables: [
          {
            title: 'Global Bed Dimension Comparison Chart (Approx. Regional Ranges)',
            headers: ['Bed Size', 'Approx. Width × Length (cm)', 'Approx. Inches (US / Int’l Ref)', 'Typical Guest Fit & Specialist Watchout'],
            rows: [
              ['Single / EU Single', '~90 × 190–200 cm', '~35" × 75–79"', '1 adult or child; very common in European & budget single rooms.'],
              ['Twin (US Twin)', '~96 × 191 cm', '~38" × 75"', '1 solo sleeper; two placed apart = Twin Room for colleagues/companions.'],
              ['Twin XL', '~96 × 203 cm', '~38" × 80"', 'Taller solo guests; two Twin XLs joined ≈ King width.'],
              ['Small Double / Three-Quarter', '~120 × 190–200 cm', '~48" × 75"', 'Spacious for 1 guest, snug for 2 adults (common in older UK/EU properties).'],
              ['Double / Full', '~135–140 × 190–200 cm', '~54" × 75" (US Full)', '1 comfortable or 2 cozy adults; verify legroom for tall couples.'],
              ['Queen', '~150–160 × 200–203 cm', '~60" × 80"', 'Most popular international hotel bed for 2 adults.'],
              ['King (US King / UK Super King)', '~180–193 × 200–203 cm', '~76" × 80" (US) / ~180×200 (EU)', 'Generous for 2 adults; popular across 4–5★ & Middle East hotels.'],
              ['California King', '~183 × 213 cm', '~72" × 84"', 'Slightly narrower than US King, ~4 in longer for tall sleepers.'],
              ['Emperor / Grand King', '~200 × 200–215 cm', '~79" × 79–85"', 'Select luxury suites & family flagship villas.'],
            ],
          },
        ],
        callouts: [
          {
            type: 'warning',
            title: 'Regional Sizing Watchout: Bed Count vs. Room Label',
            body: 'Always confirm exact bed count rather than trusting room titles alone! In parts of Europe, "Double Room" simply describes 2-guest occupancy (which might contain a 140 cm Double OR two pushed-together Zip-and-Link beds), whereas "Twin" specifically indicates two separate sleeping setups.',
          },
        ],
        iconCardsTitle: 'Occupancy Traps to Catch Every Time',
        iconCards: [
          {
            iconName: 'BedSingle',
            code: 'TWN',
            title: 'Twin Room (2 Separate Beds)',
            subtitle: 'Mandatory for Non-Couples',
            details: ['2 separate Single/Twin mattresses', 'Price strictly for 2 Adults'],
          },
          {
            iconName: 'AlertTriangle',
            code: 'TRAP',
            title: '1-Adult Double Trap',
            subtitle: 'Zero-Tolerance Audit Item',
            details: [
              'Never book a 1-Adult rate for 2 traveling adults to save money.',
              'Hotels bill extra-guest penalties + extra breakfast locally.',
            ],
            warning: 'Always match Search Adult Count to actual traveling adults!',
          },
        ],
        videoIds: ['dLt0GnT_vHw', 'd7QhCrRcA5k'],
        quiz: {
          passingScore: 80,
          questions: [
            {
              id: 'm1p4q1',
              category: 'general',
              source: 'Video',
              videoTimestamp: '00:45',
              prompt: 'In AhmedQualityOps’ video, what is the key difference between a Double Room and a Twin Room?',
              options: [
                'A Double Room has 1 large bed for 1–2 guests; a Twin Room has 2 separate single beds',
                'A Twin Room is only for identical twins',
                'A Double Room always has 2 Queen beds',
                'A Twin Room only fits 1 adult',
              ],
              correctIndex: 0,
              explanation:
                'Double = 1 shared bed; Twin = 2 separate individual beds.',
            },
            {
              id: 'm1p4q2',
              category: 'general',
              source: 'Video',
              videoTimestamp: '02:20',
              prompt: 'According to Sleepopolis, what are the standard dimensions of a Queen mattress?',
              options: [
                '38" × 75" (97 × 190 cm)',
                '54" × 75" (137 × 190 cm)',
                '60" × 80" (152 × 203 cm)',
                '76" × 80" (193 × 203 cm)',
              ],
              correctIndex: 2,
              explanation:
                'A standard Queen mattress measures 60 inches wide by 80 inches long.',
            },
            {
              id: 'm1p4q3',
              category: 'general',
              source: 'Video',
              videoTimestamp: '03:45',
              prompt: 'How does a California King compare in width and length to a standard (Eastern) King?',
              options: [
                'California King is 4 inches wider and shorter',
                'California King is 4 inches narrower (72") but 4 inches longer (84")',
                'California King is identical in size to a Full/Double bed',
                'California King is round',
              ],
              correctIndex: 1,
              explanation:
                'California King trades 4 inches of width for 4 extra inches of length (72" × 84" vs. 76" × 80").',
            },
            {
              id: 'm1p4q4',
              category: 'general',
              source: 'Video',
              videoTimestamp: '01:20',
              prompt: 'Why is a Twin XL bed (38" × 80") notable when comparing mattresses?',
              options: [
                'It adds 5 extra inches of length over a standard Twin (38" × 75")',
                'It is wider than a Queen bed',
                'It cannot be used by adults',
                'Two Twin XLs equal one Full bed',
              ],
              correctIndex: 0,
              explanation:
                'Twin XL keeps the 38" width while extending length to 80 inches—and two Twin XLs equal a King.',
            },
            {
              id: 'm1p4q5',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Two male business travelers ask to share a room in Istanbul. A trainee finds a cheaper "Standard Double — 1 Adult" rate. Why is booking this rate a serious error?',
              options: [
                'It gives only 1 large bed AND prices for 1 Adult—risking walk-in surcharges, denied 2nd breakfast, and refused check-in',
                'Double rooms in Istanbul have no bathrooms',
                '1-Adult rates include free airport limousines',
                'Hotels automatically upgrade 1-Adult Doubles into 2-Bedroom Suites for free',
              ],
              correctIndex: 0,
              explanation:
                'Colleagues require a Twin Room (2 beds) priced accurately for 2 Adults.',
            },
            {
              id: 'm1p4q6',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A family of 2 Adults + a 13-year-old teenager wants one room in Paris. Why must you verify the hotel’s child age cutoff?',
              options: [
                'Many European hotels classify ages 12+ as full adults—booking 2 Adults only will trigger extra-person fees or check-in refusal',
                'Teenagers under 18 stay free everywhere in Europe',
                'Paris hotels ban guests under 16',
                'Child age cutoffs only apply to resorts',
              ],
              correctIndex: 0,
              explanation:
                'Always enter exact child ages in search; ages 12+ often require Triple / 3-Adult pricing.',
            },
            {
              id: 'm1p4q7',
              category: 'general',
              source: 'Reading Material',
              prompt: 'When quoting a Triple room for 3 adults, what must you verify about the 3rd bed?',
              options: [
                'Whether it is a permanent bed or a folding rollaway cot, and whether an extra-bed nightly charge applies at check-in',
                'Only the color of the bedsheets',
                'Whether the mattress is California King',
                'Rollaway beds are always free worldwide',
              ],
              correctIndex: 0,
              explanation:
                'Rollaway cots may carry nightly fees at the property or fit poorly in small rooms.',
            },
            {
              id: 'm1p4q8',
              category: 'general',
              source: 'Video',
              videoTimestamp: '00:25',
              prompt: 'What is the maximum standard occupancy of a "Single Room" as covered in the video?',
              options: ['1 adult in 1 single bed', '2 adults + 2 children', '3 adults', '4 adults'],
              correctIndex: 0,
              explanation: 'A Single Room is strictly configured for 1 guest.',
            },
            {
              id: 'm1p4q9',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A honeymoon couple prefers plenty of sleeping space. Between Full/Double (54"×75") and King (76"×80"), which is more spacious?',
              options: [
                'King (76"×80")',
                'Full/Double (54"×75")',
                'They have identical width',
                'Single (38"×75")',
              ],
              correctIndex: 0,
              explanation: 'A King mattress is 22 inches wider and 5 inches longer than a Full/Double.',
            },
            {
              id: 'm1p4q10',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A patient and caregiver traveling to Bangkok want separate beds and breakfast. Which room configuration fits cleanly?',
              options: [
                'Standard Twin Room (2 Adults) — BB',
                'Standard Double Room (1 Adult) — RO',
                'Single Room (1 Adult) — BB',
                'Quad Dormitory — RO',
              ],
              correctIndex: 0,
              explanation: 'Twin (2 Adults) guarantees 2 separate beds and breakfast for both guests.',
            },
          ],
        },
      },
      // ---------- M1 PAGE 5: MEAL PLANS & LOCAL TAXES ----------
      {
        id: 'm1-p5',
        moduleId: 'm1',
        pageNumber: 5,
        title: 'Meal Plans (Board Basis) & Local Taxes',
        type: 'Reference',
        estimatedMinutes: 25,
        summary:
          'Master global meal codes (RO/EP, BB/CP/BP, HB/MAP, FB/AP, AI), beverage exclusions, and mandatory local city/tourism taxes payable at property.',
        heroImageKey: 'mealBreakfast',
        heroCaption: 'Confirm exact meal inclusions & municipal city taxes before collecting ETB',
        sections: [
          {
            heading: '1. Decoding Both Global Meal Plan Code Families',
            paragraphs: [
              'International hotel suppliers across the Middle East, Europe, Africa, Asia, and North America publish board basis using two parallel naming systems: European/International acronyms (RO, BB, HB, FB, AI) and Traditional Hospitality Plan names (EP, CP, BP, MAP, AP). Because GuzoGo connects Amadeus GDS, bedbanks, and direct extranets on the same day, specialists must recognize both systems instantaneously.',
              'Equally critical is explaining beverage and dining-hour boundaries. Even on Half Board (HB / MAP) and Full Board (FB / AP), hotels across Dubai, Istanbul, Egypt, and Thailand routinely bill bottled mineral water, espresso/cappuccino drinks, fresh-pressed juices, and all room-service deliveries as chargeable extras at check-out unless stated otherwise.',
              'Never assume "Breakfast Included" works for a 05:00 AM airport departure either: normal buffet service opens around 06:30–07:00 AM, so advise early travelers to ask reception the evening prior for a complimentary packed breakfast box.',
            ],
          },
          {
            heading: '2. Included National Taxes vs. Local City / Tourism Fees',
            paragraphs: [
              'When GuzoGo displays "Taxes & Service Charges Included" inside an ETB quote, that covers standard national VAT (Value Added Tax), municipality sales tax, and hotel service fees remitted through the supplier invoice.',
              'However, municipal governments in major tourism cities legally require hotels to collect separate per-room or per-person Tourism Taxes directly from the guest at reception—often barred from wholesale prepayment. Failing to warn a traveler before Telebirr payment triggers angry complaints at check-in or check-out.',
            ],
            bullets: [
              'Dubai (Tourism Dirham): 10 to 20 AED per bedroom per night (scales by star tier, collected directly at front desk; a 2-Bedroom Suite pays double!).',
              'Paris (Taxe de Séjour) & Rome / Milan: Per-person, per-night municipal tax paid locally at check-in or check-out.',
              'Resort Fees (USA / Caribbean / Beaches): Daily facility fees (Wi-Fi, pool towels, fitness) frequently charged locally in USD.',
              'Card Incidental Deposits: Separate from city taxes, hotels hold refundable card deposits against minibar or damage.',
            ],
          },
        ],
        tables: [
          {
            title: 'Master Board Basis Comparison (International vs. Traditional Codes)',
            headers: ['International Code', 'Traditional Code', 'Meals Included', 'Typical Exclusions & Specialist Advice'],
            rows: [
              ['RO', 'EP (European Plan)', 'Room only — zero meals', 'Warn guest breakfast is extra; ideal for business travelers dining out.'],
              ['BB', 'CP (Continental) / BP (Full)', 'Room + daily breakfast', 'CP = pastries/juice/coffee; BP = full hot buffet/eggs. Check child breakfast fees.'],
              ['HB', 'MAP (Modified American Plan)', 'Room + Breakfast + Dinner (or Lunch)', 'Drinks/bottled water at dinner usually extra; ask if lunch swap is allowed.'],
              ['FB', 'AP (American Plan)', 'Room + Breakfast + Lunch + Dinner', 'Excludes minibar, room service, alcohol; strong for Umrah or medical stays.'],
              ['AI', 'AI / UAI (All-Inclusive)', 'All meals + snacks + house drinks', 'Imported spirits, motor water sports, and spa remain chargeable.'],
            ],
          },
        ],
        flashcards: [
          {
            id: 'fc-ro',
            code: 'RO / EP',
            front: 'Room Only (European Plan)',
            back: 'Accommodation only—zero meals included. Breakfast and dining are billed separately.',
            guzogoTip: 'Explicitly write "Meals: Room Only (Breakfast Not Included)" on Telegram quotes.',
          },
          {
            id: 'fc-bb',
            code: 'BB / CP / BP',
            front: 'Bed & Breakfast (Continental / Bermuda / Full)',
            back: 'Room + daily breakfast for registered guests. CP = light continental; BP = hot full breakfast.',
            guzogoTip: 'For flights leaving before 06:30, advise guest to request a takeaway breakfast box the night before.',
          },
          {
            id: 'fc-hb',
            code: 'HB / MAP',
            front: 'Half Board (Modified American Plan)',
            back: 'Room + Breakfast + ONE main meal (usually Dinner; some properties allow Lunch swap).',
            guzogoTip: 'Confirm whether soft drinks/water at dinner cost extra.',
          },
          {
            id: 'fc-fb',
            code: 'FB / AP',
            front: 'Full Board (American Plan)',
            back: 'Room + Breakfast + Lunch + Dinner daily (typically excludes alcohol & minibar).',
            guzogoTip: 'Popular for Umrah groups, remote resorts, and medical recovery stays.',
          },
          {
            id: 'fc-ai',
            code: 'AI',
            front: 'All-Inclusive',
            back: 'All meals, daytime snacks, and selected house beverages/activities included.',
            guzogoTip: 'Imported spirits, motorized water sports, and spa treatments remain extra.',
          },
        ],
        videoIds: ['fuWx9ODMx6I', 'ry0f_dgLfpM'],
        quiz: {
          passingScore: 80,
          questions: [
            {
              id: 'm1p5q1',
              category: 'general',
              source: 'Video',
              videoTimestamp: '00:45',
              prompt: 'In Hospitality Broadcast’s meal-plan guide, what does EP (European Plan) mean?',
              options: [
                'Room Only — no meals included in the room rate',
                'Breakfast, Lunch, and Dinner all included',
                'Unlimited spa and minibar included',
                'Only dinner included',
              ],
              correctIndex: 0,
              explanation: 'EP (European Plan) equals RO (Room Only) with zero meals included.',
            },
            {
              id: 'm1p5q2',
              category: 'general',
              source: 'Video',
              videoTimestamp: '01:30',
              prompt: 'How do CP (Continental Plan) and BP (Bermuda / Full Breakfast Plan) differ?',
              options: [
                'CP provides light continental items (bread, pastry, coffee/juice), while BP/Full includes hot cooked breakfast items',
                'CP includes 3 daily meals',
                'BP means Room Only',
                'They exclude beverages completely',
              ],
              correctIndex: 0,
              explanation:
                'Continental breakfast is cold/light items, whereas Bermuda/Full Breakfast includes hot dishes.',
            },
            {
              id: 'm1p5q3',
              category: 'general',
              source: 'Video',
              videoTimestamp: '02:20',
              prompt: 'Which traditional hotel code corresponds to Half Board (HB)?',
              options: ['EP (European Plan)', 'MAP (Modified American Plan)', 'AP (American Plan)', 'AI (All-Inclusive)'],
              correctIndex: 1,
              explanation: 'MAP (Modified American Plan) = Half Board (Breakfast + Dinner or Lunch).',
            },
            {
              id: 'm1p5q4',
              category: 'general',
              source: 'Video',
              videoTimestamp: '00:35',
              prompt: 'According to AhmedQualityOps, what is a frequent surprise guests face on Half Board or Full Board stays?',
              options: [
                'Drinks (water, soft drinks, specialty coffee) and room-service orders are often NOT included and billed separately',
                'Breakfast is served only at midnight',
                'Guests must cook their own lunch',
                'Full Board removes housekeeping',
              ],
              correctIndex: 0,
              explanation:
                'Beverages during lunch/dinner and in-room dining are commonly excluded on HB and FB.',
            },
            {
              id: 'm1p5q5',
              category: 'general',
              source: 'Video',
              videoTimestamp: '01:15',
              prompt: 'How does All-Inclusive (AI) differ from Full Board (FB)?',
              options: [
                'AI bundles selected house drinks, snacks, and resort activities on top of all three daily meals',
                'AI includes Room Only',
                'FB includes unlimited imported champagne',
                'AI covers airline tickets',
              ],
              correctIndex: 0,
              explanation:
                'All-Inclusive adds snacks, house beverages, and selected on-site activities to 3 daily meals.',
            },
            {
              id: 'm1p5q6',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A guest booked a prepaid BB room in Dubai via Telebirr. At check-in, reception requests 15 AED/night. Why?',
              options: [
                'Dubai Tourism Dirham is a mandatory municipal tax legally collected by the hotel at check-in',
                'GuzoGo forgot to pay the hotel room rate',
                'BB includes dinner tax',
                'It is a refundable passport stamp fee',
              ],
              correctIndex: 0,
              explanation:
                'Municipal tourism fees in Dubai, Paris, and Rome are collected locally at reception.',
            },
            {
              id: 'm1p5q7',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A traveler on a BB rate has an early 05:45 AM departure before the breakfast buffet opens at 06:30. What should you advise?',
              options: [
                'Ask reception the evening before for a packed takeaway breakfast box (subject to hotel policy)',
                'Demand a 50% room refund',
                'Arrive at check-out and delay the flight',
                'Skip check-in',
              ],
              correctIndex: 0,
              explanation:
                'Many business hotels prepare a grab-and-go breakfast box when requested the prior evening.',
            },
            {
              id: 'm1p5q8',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Which code stands for Full Board (Breakfast + Lunch + Dinner)?',
              options: ['FB / AP', 'RO / EP', 'HB / MAP', 'BB / CP'],
              correctIndex: 0,
              explanation: 'FB (Full Board) / AP (American Plan) covers all three daily meals.',
            },
            {
              id: 'm1p5q9',
              category: 'general',
              source: 'Reading Material',
              prompt: 'When should a specialist disclose Paris Taxe de Séjour or Dubai Tourism Dirham to a client?',
              options: [
                'Before payment—right inside the initial quote and pre-payment readback',
                'Only after the guest calls from the hotel front desk',
                'Never—it is optional',
                'Only for group bookings over 20 rooms',
              ],
              correctIndex: 0,
              explanation:
                'Proactive pre-payment disclosure prevents check-in surprise disputes.',
            },
            {
              id: 'm1p5q10',
              category: 'general',
              source: 'Video',
              videoTimestamp: '03:10',
              prompt: 'Which meal plan gives corporate travelers maximum flexibility to dine with clients across the city while keeping morning convenience?',
              options: ['Bed & Breakfast (BB)', 'Full Board (FB)', 'All-Inclusive (AI)', 'Zero-Bed Day Use'],
              correctIndex: 0,
              explanation:
                'BB provides daily morning breakfast while leaving lunch and dinner free for client meetings.',
            },
          ],
        },
      },
      // ---------- M1 PAGE 6: APPLIED SCENARIOS & GATE ASSESSMENT ----------
      {
        id: 'm1-p6',
        moduleId: 'm1',
        pageNumber: 6,
        title: 'Module 1 Applied Scenarios & Gate Assessment',
        type: 'Gate Quiz',
        estimatedMinutes: 20,
        summary:
          'Apply everything from Module 1 across 10 realistic guest booking scenarios. Score >= 85% (9/10) to unlock Module 2.',
        courseBridgeText: {
          nextTitle: 'Up Next: Module 2 — Hotel Policies, Cancellations & Refunds',
          nextSubtitle: 'Master time-zone cutoffs (EAT UTC+3), safe buffers, and refund rules.',
        },
        sections: [
          {
            heading: 'Final Product-Matching Readiness Review',
            paragraphs: [
              'Module 1 builds the vocabulary and judgment that protect every downstream quote, Call Center Portal issuance, and Amadeus booking. Before taking your 10-question Module 1 Gate Assessment below, review the five non-negotiable specialist checks used on every Addis Ababa shift:',
              'First, match Property Type carefully to travel purpose and stay duration—never squeeze a 10-night medical family into a cramped room when an Aparthotel solves space and kitchen needs, and never place a 5-hour overnight layover downtown instead of an Airport/Transit property.',
              'Second, translate regional star ratings honestly (Dubai vs. Historic London/Paris vs. African business corridors), verify Connecting vs. Adjoining room language, match exact Adult + Child counts and Twin vs. Double beds, and disclose meal exclusions, card-only deposits, and local Tourism Taxes before collecting ETB.',
            ],
            bullets: [
              'Pre-Dawn Arrival Rule (01:00–05:59 AM flights): Always book from the PRIOR night and log a Late Arrival Alert so reception holds the room ready upon landing.',
              'Bed vs. Occupancy Rule: Never sell a 1-Adult Double promo rate when 2 Adults will occupy the room.',
              'Connecting Door Rule: Mark Connecting requests clearly as "Subject to Availability at Check-In" unless confirmed in writing.',
            ],
          },
        ],
        tables: [
          {
            title: 'Pre-Quote 5-Point Product Verification Checklist',
            headers: ['Check Dimension', 'What to Verify', 'Common Mistake Prevented'],
            rows: [
              ['1. Property & Dates', 'Check-in time vs. flight arrival hour; transit vs. city hub', 'Pre-dawn guests stranded in lobby until 14:00 check-in'],
              ['2. Stars & Deposit', 'City footprint, lift access, card-only incidental hold rules', 'ETB-only travelers shocked by credit-card deposit hold'],
              ['3. Category & Doors', 'Junior Suite vs. 1BR Suite; Connecting vs. Adjoining phrasing', 'Families expecting internal doors or separate lounges'],
              ['4. Beds & Occupancy', 'Exact Adult count + child ages + Twin (2 beds) vs. Double', 'Extra-guest surcharges at front desk or 1 shared bed for colleagues'],
              ['5. Meals & Local Tax', 'RO/BB/HB/FB/AI inclusions + Dubai Tourism Dirham / city tax', 'Unexpected breakfast bills or municipal fee disputes'],
            ],
          },
        ],
        quiz: {
          passingScore: 85,
          questions: [
            {
              id: 'm1p6q1',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Scenario: Two female colleagues from an NGO in Addis Ababa are attending a 4-night workshop in Nairobi and request breakfast included. Which booking matches?',
              options: [
                'Standard Double Room (1 Adult) — RO',
                'Standard Twin Room (2 Adults) — BB',
                'Single Room (1 Adult) — BB',
                'Shared 8-Bed Hostel Dorm — RO',
              ],
              correctIndex: 1,
              explanation: 'Twin Room (2 separate beds) priced for 2 Adults on BB.',
            },
            {
              id: 'm1p6q2',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Scenario: A guest lands in Istanbul at 03:15 AM on 12 Jan and wants to sleep immediately on arrival, staying until 15 Jan morning. Which check-in date must you book?',
              options: [
                'Check-in 12 Jan (standard 14:00) and ask them to wait 11 hours in the lobby',
                'Check-in 11 Jan (the night prior) with a Late Arrival Alert so the room is held for 03:15 AM entry',
                'Check-in 13 Jan',
                'Microstay 2 hours only',
              ],
              correctIndex: 1,
              explanation: 'Pre-dawn arrivals require booking from the prior night + Late Arrival Alert.',
            },
            {
              id: 'm1p6q3',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Scenario: A family (2 Adults + ages 6 and 9) requests two rooms in London with an interior doorway so parents can check on the kids without entering the hallway. What must you clarify?',
              options: [
                'Book 2x Connecting Rooms and note that connecting doors are Request Only unless sold as a guaranteed Family Connecting rate',
                'Book 2x Adjoining Rooms and promise an interior door',
                'Book 1x Single Room',
                'Book 1x Motel room',
              ],
              correctIndex: 0,
              explanation: 'Connecting = interior door; always clarify non-guaranteed request status unless guaranteed.',
            },
            {
              id: 'm1p6q4',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Scenario: A diabetic patient traveling to Bangkok for 18 days with a relative needs a kitchen to prepare special meals. Which property type fits best?',
              options: [
                '1-Bedroom Aparthotel / Serviced Apartment (2 Adults)',
                'Airport Transit Microstay Pod',
                'Roadside Motel',
                '1x Standard Single Room RO',
              ],
              correctIndex: 0,
              explanation: 'Aparthotels offer full kitchens and separate living space for extended medical stays.',
            },
            {
              id: 'm1p6q5',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Scenario: A traveler paying via Telebirr has NO international credit or debit card and wants a Paris 4-star hotel whose policy says "Physical Credit Card Hold Mandatory at Check-In". What should you do?',
              options: [
                'Hide the notice until arrival',
                'Warn the traveler before payment and offer an alternative property accepting cash deposits or zero incidental hold',
                'Tell the guest Telebirr is accepted in Paris',
                'Book a 1-Adult Double rate',
              ],
              correctIndex: 1,
              explanation: 'ETB-only travelers without FX cards must be steered away from strict card-only deposit hotels.',
            },
            {
              id: 'm1p6q6',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Scenario: A honeymoon couple wants one oversized bed, sunset dining at the hotel, and breakfast daily. Which room & board basis fits best?',
              options: [
                'Deluxe King Room (2 Adults) — Half Board (HB)',
                'Standard Twin Room (1 Adult) — Room Only (RO)',
                'Hostel Private Bunk — EP',
                'Single Room — BB',
              ],
              correctIndex: 0,
              explanation: 'Deluxe King for 2 Adults + HB covers breakfast and dinner.',
            },
            {
              id: 'm1p6q7',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Scenario: A family of 2 Adults + a 14-year-old son wants one room in Dubai. Why should you search for 3 Adults (or 2 Adults + Age 14) rather than 2 Adults?',
              options: [
                'Most properties classify ages 12+ as adults; omitting the 14-year-old leads to extra-bed charges or refused check-in',
                '14-year-olds always sleep free without beds',
                'Dubai hotels forbid 3 people in any room',
                'It lowers the Telebirr fee',
              ],
              correctIndex: 0,
              explanation: 'Entering accurate ages avoids surprise extra-person charges at reception.',
            },
            {
              id: 'm1p6q8',
              category: 'general',
              source: 'Video',
              videoTimestamp: '05:00',
              prompt: 'Scenario: A sustainable tourism NGO asks why an independently owned eco-lodge keeps more money in the destination than a global chain. Which concept explains this?',
              options: [
                'Avoiding economic leakage—profits stay with local owners and staff rather than flowing to foreign corporate headquarters',
                'Independent lodges charge higher Tourism Dirhams',
                'Chains never hire local workers',
                'Eco lodges operate only as pop-up tents',
              ],
              correctIndex: 0,
              explanation: 'Independent local ownership minimizes economic leakage compared to multinational chains.',
            },
            {
              id: 'm1p6q9',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Scenario: A traveler books Full Board (FB) and orders espresso and bottled soda with lunch, then asks why the hotel billed them at checkout. What explains this?',
              options: [
                'Full Board covers Breakfast, Lunch, and Dinner meals, while specialty drinks/alcohol/minibar are usually excluded unless booked All-Inclusive',
                'The hotel made an illegal charge',
                'Full Board only includes Breakfast',
                'Check-out always doubles meal prices',
              ],
              correctIndex: 0,
              explanation: 'Beverages are commonly excluded from HB and FB packages.',
            },
            {
              id: 'm1p6q10',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Scenario: An executive wants guaranteed separate bedroom and meeting/living area separated by a door to host colleagues in Riyadh. Which category is required?',
              options: ['Full Suite (1-Bedroom Suite)', 'Junior Suite', 'Standard Single', 'Studio'],
              correctIndex: 0,
              explanation: 'Only a Full Suite provides a closed door separating the bedroom from the living/meeting room.',
            },
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MODULE 2 — HOTEL POLICIES, CANCELLATIONS & REFUNDS (5 Pages · 50 MCQs)
  // =========================================================================
  {
    id: 'm2',
    number: 2,
    week: 1,
    daysLabel: 'Day 3',
    title: 'Hotel Policies, Cancellations & Refunds',
    subtitle:
      'Refundable vs. NRF vs. partial penalties, UTC-to-EAT time-zone math, 24h safety buffer, amendments, refunds & third-party non-liability',
    unlocksLabel: 'Module 3 & Time-Zone Reference',
    pages: [
      {
        id: 'm2-p1',
        moduleId: 'm2',
        pageNumber: 1,
        title: 'Rate Types & Cancellation Regimes',
        type: 'Concept',
        estimatedMinutes: 25,
        summary:
          'Compare Free Cancellation, Non-Refundable (NRF), and Partial / First-Night Penalty regimes—and learn when each is safe for GuzoGo travelers.',
        sections: [
          {
            heading: '1. The Three Financial Regimes of Hotel Rates',
            paragraphs: [
              'Every international hotel rate offered through GuzoGo’s bedbanks, Amadeus GDS, or direct hotel extranets carries strict cancellation terms set by the property—not by GuzoGo. Selling the wrong flexibility tier to a traveler awaiting an embassy visa stamp, surgical schedule, or NGO travel authorization is one of the fastest ways to cause an unrecoverable ETB financial dispute.',
              '1. Free Cancellation (Refundable): Permits 100% penalty-free cancellation (and full ETB refund back to Telebirr, CBE Birr, or bank account) up until an exact date, hour, and time zone. Nightly cost is typically 8%–18% higher than restricted deals, functioning as low-cost trip insurance whenever departure plans could shift.',
              '2. Non-Refundable (NRF / Advance Purchase): Delivers the sharpest nightly discount in exchange for 100% forfeiture from the very second the Hotel Confirmation Number is generated. Dates cannot be shortened, guests cannot be swapped, and cancellations return 0 ETB unless the hotel general manager exceptionally issues a written goodwill waiver.',
              '3. Partial / First-Night Penalty (Tiered Rules): Offers a free cancellation window first; once that window closes, cancelling forfeits the first night (or a stated percentage such as 50%) while refunding remaining nights—though many hotels escalate to a 100% penalty inside 24 hours of check-in.',
            ],
          },
          {
            heading: '2. Reading Supplier Rule Trap Phrases Before Payment',
            paragraphs: [
              'Even experienced booking agents get burned by skimmed policy summaries. A rate labeled "Refundable" on a search list might turn Non-Refundable in 48 hours—or might have check-in just three days away, making it effectively Non-Refundable today!',
              'Always click into the full Rate Rules modal (or Amadeus `HP` page) and verify three critical checks before creating an ETB Payment Code: (a) Has the free cancellation window ALREADY passed? (b) Is the penalty calculated as 1 night, percentage of stay, or 100% full stay? (c) Is full prepayment locked immediately at issuance?',
            ],
            bullets: [
              'Visa-Pending Rule: Recommend Free Cancellation strictly for Schengen, UK, US, or Gulf visa applicants—never recommend NRF without explicit written acknowledgement of 100% risk.',
              'Same-Day & Next-Day Check-In Rule: Almost all last-minute bookings are immediately inside the penalty window—confirm guest commitment before Telebirr payment.',
              'Peak Fair / Ramadan / Conference Rule: Hotels often tighten normal 48-hour policies into 14-day or 30-day NRF rules during GITEX Dubai, Hajj/Umrah, or medical congresses.',
            ],
          },
        ],
        tables: [
          {
            title: 'Specialist Guide: Matching Cancellation Regimes to Traveler Scenarios',
            headers: ['Traveler Scenario', 'Recommended Regime', 'Mandatory Readback Before Payment'],
            rows: [
              ['Schengen / UK visa interview pending', 'Free Cancellation (Refundable)', '"Cancel by [EAT Date -24h Buffer] for full refund; Non-Refundable afterwards."'],
              ['Confirmed corporate executive flying tomorrow morning', 'NRF (if lowest) or Flexible', '"This promotional rate is 100% Non-Refundable immediately upon issuance."'],
              ['5-night family medical trip with uncertain surgery date', 'Free Cancellation + Flexible Extension', '"Refundable up to [Cutoff EAT]; avoid locking NRF nights you cannot shorten."'],
              ['Peak trade exhibition delegation (10 rooms)', 'Tiered Partial Penalty (strictly tracked)', '"First penalty starts 21 days pre-arrival; calendar alert set at 22 days prior."'],
            ],
          },
        ],
        iconCardsTitle: 'Cancellation Tiers at a Glance',
        iconCards: [
          {
            iconName: 'ShieldCheck',
            title: 'Free Cancellation (Refundable)',
            subtitle: 'Zero Penalty Before Cutoff',
            details: [
              'Best for visa applications, NGO missions, and medical travelers.',
              'Always convert supplier deadline to EAT and subtract 24 hours.',
            ],
          },
          {
            iconName: 'Ban',
            title: 'Non-Refundable (NRF)',
            subtitle: '100% Penalty Immediately',
            details: [
              'Lower rate; zero date changes, name swaps, or refunds.',
              'Read NRF warning aloud BEFORE generating the ETB Payment Code.',
            ],
            warning: 'Never sell NRF to visa-pending travelers without explicit client confirmation.',
          },
          {
            iconName: 'Percent',
            title: 'Partial / First-Night Penalty',
            subtitle: 'Tiered Cutoff Rules',
            details: [
              'Cancelling past cutoff forfeits 1 night (or 50%), not always 100%.',
              'Read full HP / supplier rule to check secondary penalty windows.',
            ],
          },
          {
            iconName: 'Clock',
            title: 'Cutoff Time Discipline',
            subtitle: '18:00 Hotel Time vs. Midnight UTC',
            details: [
              'Even a 1-hour time-zone mistake can trigger an irreversible penalty.',
            ],
          },
        ],
        videoIds: ['csS3IAQ7nt4', '9aOVQjNd8D0'],
        quiz: {
          passingScore: 80,
          questions: [
            {
              id: 'm2p1q1',
              category: 'general',
              source: 'Video',
              videoTimestamp: '00:23',
              prompt: 'According to Tech·WHYS’s non-refundable guide, why do Non-Refundable (NRF) hotel rates cost less than Free Cancellation rates?',
              options: [
                'Because NRF rooms have no beds',
                'Because the traveler takes on the full risk of locked dates with zero refund if plans change, giving the hotel guaranteed revenue',
                'Because NRF rates exclude city bathrooms',
                'Because Free Cancellation rates include international flights',
              ],
              correctIndex: 1,
              explanation:
                'Hotels discount NRF inventory because revenue is locked immediately regardless of cancellation.',
            },
            {
              id: 'm2p1q2',
              category: 'general',
              source: 'Video',
              videoTimestamp: '00:48',
              prompt: 'When is paying extra for a Free Cancellation booking safer than locking an NRF rate?',
              options: [
                'When travel dates, flights, visas, or weather plans carry any uncertainty',
                'Only when staying 1 night at a motel',
                'Never—NRF is always better',
                'Only after check-out',
              ],
              correctIndex: 0,
              explanation:
                'Whenever visas, medical schedules, or flight approvals are uncertain, Free Cancellation protects the traveler’s money.',
            },
            {
              id: 'm2p1q3',
              category: 'general',
              source: 'Video',
              videoTimestamp: '00:45',
              prompt: 'In the Booking.com cancellation walkthrough, what determines whether a partial or full penalty applies?',
              options: [
                'The exact rate’s cancellation policy and cutoff timestamp shown before booking',
                'The traveler’s passport color',
                'Whether the guest booked by phone',
                'Hotel lobby size',
              ],
              correctIndex: 0,
              explanation:
                'Every rate carries its own binding cutoff date, time, and penalty tier.',
            },
            {
              id: 'm2p1q4',
              category: 'general',
              source: 'Video',
              videoTimestamp: '01:25',
              prompt: 'If a traveler cancels an eligible refundable stay inside the free window on an OTA, what happens next?',
              options: [
                'A refund is triggered back to the original payment method according to bank/channel processing timelines',
                'The hotel keeps 100% forever',
                'The guest must fly to the hotel to collect cash',
                'The reservation turns into an annual lease',
              ],
              correctIndex: 0,
              explanation:
                'Valid pre-cutoff cancellations trigger a refund back through the original settlement channel.',
            },
            {
              id: 'm2p1q5',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A traveler is still waiting on a Schengen embassy visa appointment for Paris. Which rate type should you strongly recommend?',
              options: [
                'Free Cancellation (Refundable) rate with a clear EAT + 24h cutoff',
                'Non-Refundable Advance Purchase promo',
                'Pay-nothing draft quote only',
                'Microstay 4-hour block',
              ],
              correctIndex: 0,
              explanation:
                'Visa-pending travelers should never be locked into NRF penalties without explicit risk consent.',
            },
            {
              id: 'm2p1q6',
              category: 'general',
              source: 'Reading Material',
              prompt: 'What does a "First-Night Penalty" cutoff mean on a 5-night booking?',
              options: [
                'Cancelling past the cutoff forfeits the cost of the 1st night while refunding the remaining 4 nights (unless secondary rules state otherwise)',
                'The guest stays the 1st night free',
                '100% of all 5 nights are always lost',
                'Only local tourism tax is refunded',
              ],
              correctIndex: 0,
              explanation:
                'Partial penalty rates specify exact forfeitures (commonly 1 night) after the free deadline.',
            },
            {
              id: 'm2p1q7',
              category: 'general',
              source: 'Reading Material',
              prompt: 'When must the Non-Refundable (NRF) penalty rule be explained to a GuzoGo customer?',
              options: [
                'Before generating the ETB Payment Code—during quote presentation and pre-payment readback',
                'Only after Telebirr payment settles',
                'Only if the guest requests cancellation later',
                'Never—it is written in small print',
              ],
              correctIndex: 0,
              explanation:
                'Informed consent must happen BEFORE the guest sends ETB funds.',
            },
            {
              id: 'm2p1q8',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A guest on an NRF booking asks to shorten their 5-night stay to 3 nights after issuance. What is the typical supplier rule?',
              options: [
                'NRF bookings normally forbid reductions or refunds; unused nights cannot be refunded without exceptional supplier goodwill waiver',
                'All hotels refund unused NRF nights automatically',
                'The agent can simply edit the voucher PDF locally',
                'Amadeus refunds 50% automatically',
              ],
              correctIndex: 0,
              explanation:
                'NRF restrictions apply to date reductions as well as full cancellations.',
            },
            {
              id: 'm2p1q9',
              category: 'general',
              source: 'Video',
              videoTimestamp: '04:10',
              prompt: 'What happens if a hotel allows "Free Cancellation until 48 hours prior" and a guest forgets to cancel until 6 hours before check-in?',
              options: [
                'The late-cancellation or no-show penalty applies automatically according to the rate rules',
                'The booking remains 100% free until check-out',
                'The airline pays the hotel',
                'Telebirr blocks the penalty',
              ],
              correctIndex: 0,
              explanation:
                'Once the cutoff passes, automated supplier penalties take effect.',
            },
            {
              id: 'm2p1q10',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Before advising a client on whether a booking can be cancelled for free, what three pieces of data must you inspect?',
              options: [
                'Rate regime (Refundable/Partial/NRF), exact cutoff date & hour, and the supplier’s time zone',
                'Only the hotel’s street address',
                'Only the guest’s middle name',
                'Only the star rating',
              ],
              correctIndex: 0,
              explanation:
                'Regime + exact timestamp + timezone determine real refund eligibility.',
            },
          ],
        },
      },
      // ---------- M2 PAGE 2: TIME-ZONE CUTOFF MATH & 24H BUFFER (100% GATE) ----------
      {
        id: 'm2-p2',
        moduleId: 'm2',
        pageNumber: 2,
        title: 'Time-Zone Cutoff Math & 24-Hour Safety Buffers',
        type: 'Concept',
        estimatedMinutes: 25,
        summary:
          'Convert supplier cancellation deadlines from UTC, Dubai, Istanbul, Accra, London, and Washington D.C. into Ethiopian Time (EAT, UTC+3) with a mandatory 24-hour safety buffer. Requires 100% accuracy.',
        sections: [
          {
            heading: '1. Why Time-Zone Math Is Zero-Tolerance at GuzoGo',
            paragraphs: [
              'Ethiopia operates strictly on East Africa Time (EAT = UTC+3) year-round and never shifts clocks forward or backward for Daylight Saving Time (DST). Meanwhile, GuzoGo’s global suppliers publish cancellation cutoffs in either Coordinated Universal Time (UTC) or the hotel’s local time zone.',
              'Getting even a single hour backward costs real money. Dubai (GST, UTC+4) sits 1 hour AHEAD of Addis Ababa: when a Dubai supplier closes cancellation at 14:00 GST, the clock in Addis Ababa reads 13:00 EAT—one hour EARLIER! Conversely, London in winter (GMT, UTC+0) is 3 hours BEHIND Addis Ababa, so 16:00 GMT becomes 19:00 EAT.',
              'During European and North American summer months (typically late March through late October/early November), Daylight Saving Time shifts London from GMT (UTC+0) to BST (UTC+1), Paris from CET (UTC+1) to CEST (UTC+2), and Washington D.C. from EST (UTC-5) to EDT (UTC-4). Always verify whether a booking falls in winter or summer time before stating a deadline.',
            ],
          },
          {
            heading: '2. The Mandatory 24-Hour Internal Safety Buffer',
            paragraphs: [
              'Never give a traveler the exact raw supplier cutoff minute! Even if a guest messages "Please cancel" 20 minutes before 13:00 EAT, shift handovers, supplier portal latency, bank verification, or slow internet can easily push execution past the supplier’s server clock.',
              'GuzoGo mandates subtracting a full 24-hour internal safety buffer AFTER converting the supplier deadline into EAT (UTC+3). Follow this three-step calculation identically on every booking:',
            ],
            bullets: [
              'Step 1 — Extract Raw Supplier Rule: Note exact date, 24-hour clock time, and whether timezone is UTC or Hotel Local Time.',
              'Step 2 — Convert to EAT (UTC+3): Adjust by offset difference. Watch midnight rollovers carefully! For example, 18:00 EST (UTC-5) in Washington D.C. adds +8 hours to reach EAT—meaning 18:00 EST on Dec 25 becomes 02:00 EAT the NEXT MORNING (Dec 26)!',
              'Step 3 — Subtract 24 Hours for Customer Cutoff: Quote the customer deadline exactly 24 hours before the EAT supplier deadline, and record both timestamps in Call Center Portal remarks.',
            ],
          },
          {
            heading: '3. Worked Step-by-Step Time-Zone Drills',
            paragraphs: [
              'Worked Example 1 (Dubai Winter/Summer — No DST): Supplier rule states "Free cancellation until 14:00 GST (UTC+4) on 25 Dec." Difference from GST (+4) to EAT (+3) is -1 hour. So supplier deadline = 13:00 EAT on 25 Dec. Subtracting GuzoGo’s 24h buffer yields Customer Cutoff = 13:00 EAT on 24 Dec.',
              'Worked Example 2 (Washington D.C. Winter Midnight Cross): Supplier rule states "Free cancellation until 18:00 EST (UTC-5) on 25 Dec." Difference from UTC-5 to UTC+3 is +8 hours. 18:00 + 8h = 26:00 → 02:00 EAT on 26 Dec! Subtracting 24h buffer yields Customer Cutoff = 02:00 EAT on 25 Dec.',
              'Worked Example 3 (Accra Year-Round GMT): Supplier cutoff is 12:00 GMT (UTC+0) on 15 Nov. Difference is +3 hours → 15:00 EAT on 15 Nov. Customer Cutoff = 15:00 EAT on 14 Nov.',
            ],
          },
        ],
        callouts: [
          {
            type: 'warning',
            title: 'Watch "23:59" vs. "00:01" Midnight Cutoffs',
            body: 'If a supplier rule says "Free cancellation until 00:00 (midnight) UTC on 10 May," that means the VERY START of 10 May (essentially 23:59 UTC on 09 May = 02:59 EAT on 10 May). Never assume midnight means the end of that day—verify the exact hour in portal details.',
          },
        ],
        tables: [
          {
            title: 'GuzoGo Time-Zone Conversion Reference (Target: EAT UTC+3)',
            headers: ['City / Zone', 'UTC Offset', 'Difference to EAT', 'Worked Example (Supplier → EAT → 24h Customer Cutoff)'],
            rows: [
              ['UTC / Accra (GMT)', 'UTC+0', '+3 hours', '14:00 UTC Dec 20 → 17:00 EAT Dec 20 → Customer: 17:00 EAT Dec 19'],
              ['London Summer (BST)', 'UTC+1', '+2 hours', '16:00 BST Jul 10 → 18:00 EAT Jul 10 → Customer: 18:00 EAT Jul 09'],
              ['Cairo (EET) / Paris Summer (CEST)', 'UTC+2', '+1 hour', '18:00 CEST Jun 05 → 19:00 EAT Jun 05 → Customer: 19:00 EAT Jun 04'],
              ['Istanbul (TRT) / Jeddah (AST) / Nairobi (EAT)', 'UTC+3', '0 hours (Same)', '18:00 TRT May 14 → 18:00 EAT May 14 → Customer: 18:00 EAT May 13'],
              ['Dubai (GST)', 'UTC+4', '-1 hour', '14:00 GST Dec 25 → 13:00 EAT Dec 25 → Customer: 13:00 EAT Dec 24'],
              ['Bangkok (ICT)', 'UTC+7', '-4 hours', '18:00 ICT Nov 12 → 14:00 EAT Nov 12 → Customer: 14:00 EAT Nov 11'],
              ['Washington D.C. Winter (EST)', 'UTC-5', '+8 hours', '18:00 EST Dec 25 → 02:00 EAT Dec 26 → Customer: 02:00 EAT Dec 25'],
            ],
          },
        ],
        quiz: {
          passingScore: 100,
          questions: [
            {
              id: 'm2p2q1',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'What is Ethiopian Time (EAT) relative to Coordinated Universal Time (UTC)?',
              options: [
                'UTC+0 year-round',
                'UTC+3 year-round (no Daylight Saving Time)',
                'UTC+4 in winter and UTC+3 in summer',
                'UTC-5 year-round',
              ],
              correctIndex: 1,
              explanation: 'Addis Ababa / EAT is fixed at UTC+3 throughout the year.',
            },
            {
              id: 'm2p2q2',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A Dubai hotel cutoff is 14:00 GST (UTC+4) on 25 Dec. What is the exact supplier deadline in EAT, and what is the GuzoGo customer cutoff?',
              options: [
                'Supplier: 13:00 EAT on 25 Dec; Customer: 13:00 EAT on 24 Dec',
                'Supplier: 15:00 EAT on 25 Dec; Customer: 15:00 EAT on 25 Dec',
                'Supplier: 17:00 EAT on 25 Dec; Customer: 17:00 EAT on 24 Dec',
                'Supplier: 14:00 EAT on 25 Dec; Customer: 14:00 EAT on 26 Dec',
              ],
              correctIndex: 0,
              explanation: 'GST (UTC+4) is 1h ahead of EAT (UTC+3), so 14:00 GST = 13:00 EAT on 25 Dec; minus 24h buffer = 13:00 EAT on 24 Dec.',
            },
            {
              id: 'm2p2q3',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A supplier cutoff in Washington D.C. is 18:00 EST (UTC-5) on 25 Dec. What is the supplier cutoff in EAT, and the 24h customer cutoff?',
              options: [
                'Supplier: 10:00 EAT on 25 Dec; Customer: 10:00 EAT on 24 Dec',
                'Supplier: 02:00 EAT on 26 Dec; Customer: 02:00 EAT on 25 Dec',
                'Supplier: 21:00 EAT on 25 Dec; Customer: 21:00 EAT on 24 Dec',
                'Supplier: 18:00 EAT on 25 Dec; Customer: 18:00 EAT on 24 Dec',
              ],
              correctIndex: 1,
              explanation: 'EST (-5) to EAT (+3) adds 8 hours: 18:00 Dec 25 + 8h = 02:00 EAT Dec 26. Subtracting 24h gives 02:00 EAT Dec 25.',
            },
            {
              id: 'm2p2q4',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'An Accra hotel cutoff is 16:00 GMT (UTC+0) on 15 Mar. Convert to EAT + 24h customer safety buffer:',
              options: [
                'Supplier: 19:00 EAT on 15 Mar; Customer: 19:00 EAT on 14 Mar',
                'Supplier: 13:00 EAT on 15 Mar; Customer: 13:00 EAT on 14 Mar',
                'Supplier: 16:00 EAT on 15 Mar; Customer: 16:00 EAT on 14 Mar',
                'Supplier: 20:00 EAT on 15 Mar; Customer: 20:00 EAT on 14 Mar',
              ],
              correctIndex: 0,
              explanation: 'GMT (UTC+0) + 3h = 19:00 EAT on 15 Mar; minus 24h = 19:00 EAT on 14 Mar.',
            },
            {
              id: 'm2p2q5',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A Bangkok hotel cutoff is 18:00 ICT (UTC+7) on 10 Apr. What is that in EAT (UTC+3)?',
              options: [
                '22:00 EAT on 10 Apr',
                '14:00 EAT on 10 Apr',
                '18:00 EAT on 10 Apr',
                '10:00 EAT on 10 Apr',
              ],
              correctIndex: 1,
              explanation: 'ICT (UTC+7) is 4 hours ahead of EAT (UTC+3), so 18:00 ICT - 4h = 14:00 EAT.',
            },
            {
              id: 'm2p2q6',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'Why does GuzoGo enforce a 24-hour internal safety buffer before the converted EAT supplier cutoff?',
              options: [
                'To allow time for bank/wallet checks, customer verification, and supplier desk processing before penalties trigger',
                'To secretly charge extra penalty fees',
                'Because Amadeus closes every weekend',
                'To convert USD into Euros',
              ],
              correctIndex: 0,
              explanation: 'The 24h buffer shields travelers from last-minute processing delays.',
            },
            {
              id: 'm2p2q7',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'An Istanbul hotel cutoff is 18:00 TRT (UTC+3) on 08 May. What is the EAT supplier time and customer cutoff?',
              options: [
                'Supplier: 18:00 EAT on 08 May; Customer: 18:00 EAT on 07 May',
                'Supplier: 21:00 EAT on 08 May; Customer: 21:00 EAT on 07 May',
                'Supplier: 15:00 EAT on 08 May; Customer: 15:00 EAT on 07 May',
                'Supplier: 18:00 EAT on 09 May; Customer: 18:00 EAT on 08 May',
              ],
              correctIndex: 0,
              explanation: 'TRT is UTC+3, matching EAT clock time; subtract 24h for customer cutoff.',
            },
            {
              id: 'm2p2q8',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A London summer cutoff is 16:00 BST (UTC+1) on 12 Jul. Convert to EAT + 24h buffer:',
              options: [
                'Supplier: 18:00 EAT on 12 Jul; Customer: 18:00 EAT on 11 Jul',
                'Supplier: 19:00 EAT on 12 Jul; Customer: 19:00 EAT on 11 Jul',
                'Supplier: 14:00 EAT on 12 Jul; Customer: 14:00 EAT on 11 Jul',
                'Supplier: 16:00 EAT on 12 Jul; Customer: 16:00 EAT on 11 Jul',
              ],
              correctIndex: 0,
              explanation: 'BST (UTC+1) + 2h = 18:00 EAT on 12 Jul; minus 24h = 18:00 EAT on 11 Jul.',
            },
            {
              id: 'm2p2q9',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A client asks to cancel at 14:00 EAT on 25 Dec for a Dubai stay whose supplier cutoff was 14:00 GST (13:00 EAT) on 25 Dec. What is the status?',
              options: [
                'Safe inside free window',
                'Past supplier deadline by 1 hour—cancellation penalty applies; verify with supplier desk before promising refund',
                '24 hours remain',
                'Automatic free refund',
              ],
              correctIndex: 1,
              explanation: '14:00 EAT is 15:00 GST—already past the 14:00 GST cutoff.',
            },
            {
              id: 'm2p2q10',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'Why should a specialist NEVER paste a raw "16:00 Hotel Local Time" cutoff to a traveler in Addis Ababa without converting it?',
              options: [
                'Travelers naturally read times in Addis Ababa EAT and may miss a deadline in Dubai (+4), Bangkok (+7), or D.C. (-5)',
                'Hotels forbid mentioning local time',
                'Telebirr only works at 16:00',
                'EAT changes every Sunday',
              ],
              correctIndex: 0,
              explanation: 'Always translate deadlines into EAT with the 24h safety buffer.',
            },
          ],
        },
      },
      // ---------- M2 PAGE 3: AMENDMENTS, NAME FIXES, NO-SHOWS & LATE ARRIVALS ----------
      {
        id: 'm2-p3',
        moduleId: 'm2',
        pageNumber: 3,
        title: 'Amendments, Name Fixes, No-Shows & Late Arrivals',
        type: 'Concept',
        estimatedMinutes: 20,
        summary:
          'Distinguish minor spelling fixes from restricted name swaps/date edits, prevent no-show auto-cancellations on delayed flights, and resolve front-desk check-in disputes.',
        sections: [
          {
            heading: '1. Minor Spelling Fixes vs. Full Name Swaps & Date Edits',
            paragraphs: [
              'Guest name accuracy is strictly enforced at international hotel receptions—especially in Dubai, Istanbul, Riyadh, and London, or whenever a GuzoGo voucher is submitted to an embassy for a visa application. Even a tiny mistake (misspelled surname, swapped First/Last name order, or abbreviated middle name) can delay check-in.',
              '1. Minor Spelling Fixes (1–3 Characters): Fixing "ABABE" to "ABEBE" or removing a typo in an already-confirmed guest name is normally supported without penalty—provided you contact the supplier desk or hotel reservations team in writing ahead of arrival and re-issue a clean GuzoGo voucher.',
              '2. Full Passenger Replacements & Date Changes: Swapping Traveler A completely for Traveler B (e.g., colleague A fell ill so colleague B flies instead) or shortening a stay from 6 nights to 4 nights is treated by most bedbanks and wholesalers as a cancellation + brand-new booking at LIVE market prices—or flatly banned on Non-Refundable rates. Never promise an amendment is free until confirmed by the supplier.',
            ],
          },
          {
            heading: '2. Preventing No-Shows & Handling Late Arrivals',
            paragraphs: [
              'Unless a booking is explicitly flagged as Late Arrival Guaranteed, many hotels hold rooms only until 18:00–22:00 hotel local time on Check-In Day. Because Ethiopian Airlines flights into Cairo, Jeddah, Bangkok, Dubai, or Europe frequently land late at night or experience operational delays, unalerted late arrivals risk being marked "No-Show" in the hotel’s night audit—releasing the room to walk-in guests while still charging 100% penalty!',
              'Whenever a guest lands after 18:00 local time—or reaches out from Bole Airport reporting a 3-hour flight delay—immediately trigger GuzoGo’s Late Arrival Alert SOP:',
            ],
            bullets: [
              'Call or email the hotel front desk directly (and log a note with the bedbank/GDS SSR) quoting the Hotel Confirmation Number, Airline Flight #, and revised local arrival hour.',
              'Record the FULL NAME and shift title of the hotel receptionist who confirmed the room hold inside Call Center Portal internal remarks.',
              'Pre-Dawn Arrival Rule (01:00–05:30 AM landings): Always book check-in from the NIGHT BEFORE (e.g., landing 03:15 AM Jan 12 → book check-in Jan 11) + Late Arrival Alert, otherwise standard 14:00 check-in leaves guests waiting 11 hours in the lobby.',
            ],
          },
          {
            heading: '3. Checking-Out Early & Resolving Front-Desk Disputes',
            paragraphs: [
              'If a guest leaves the hotel 2 nights early without obtaining a written Early Check-Out Penalty Waiver from the hotel Front Office Manager before departure, suppliers almost always refuse partial refunds. Instruct travelers to request written confirmation from reception at check-out if an emergency cuts a stay short.',
            ],
          },
        ],
        tables: [
          {
            title: 'Amendment & Arrival Risk Matrix',
            headers: ['Change Requested', 'Refundable vs. NRF Rule', 'Specialist Action'],
            rows: [
              ['1–2 letter passport spelling fix', 'Usually free before arrival on both rate types', 'Contact supplier / hotel desk, verify update, re-issue voucher.'],
              ['Full guest swap (Person A → Person B)', 'Often rejected on wholesalers/NRF (cancel & rebook)', 'Check supplier policy; quote rebooking difference before editing.'],
              ['Shorten stay or shift check-in dates', 'Reprices entire stay on live market rates; banned on NRF', 'Never shorten dates casually without checking total repricing first.'],
              ['Flight delayed → 00:30 AM arrival', 'Risk of auto-No-Show during night audit', 'Send Late Arrival Alert + Flight #, log receptionist name in remarks.'],
            ],
          },
        ],
        quiz: {
          passingScore: 80,
          questions: [
            {
              id: 'm2p3q1',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A guest’s passport reads "KEBEDE" while the voucher reads "KEBADE". How should you handle this?',
              options: [
                'Amend the minor 1-letter spelling typo immediately via supplier/hotel desk and re-issue the corrected voucher',
                'Ignore it—hotels never check passport spelling',
                'Tell the guest to change their passport',
                'Wait until check-out',
              ],
              correctIndex: 0,
              explanation: 'Correcting minor spelling errors early avoids check-in or embassy visa rejections.',
            },
            {
              id: 'm2p3q2',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Why is replacing Traveler A completely with Traveler B often rejected on wholesale bedbank rates?',
              options: [
                'Suppliers treat full name replacements as speculative reselling and often require cancelling and rebooking at live rates',
                'Hotels only accept one name per city',
                'Amadeus forbids surnames longer than 5 letters',
                'Passports are optional',
              ],
              correctIndex: 0,
              explanation: 'Full passenger swaps frequently trigger repricing or cancellation rules.',
            },
            {
              id: 'm2p3q3',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A traveler’s flight to Cairo is delayed and they will arrive at 23:30 instead of 15:00. What must you do?',
              options: [
                'Send an immediate Late Arrival Alert to the hotel with flight # and log the reception contact’s name in remarks',
                'Wait until the traveler reaches Cairo reception',
                'Cancel the stay silently',
                'Nothing—hotels hold rooms for 72 hours automatically',
              ],
              correctIndex: 0,
              explanation: 'Logging a Late Arrival Alert prevents automatic No-Show release.',
            },
            {
              id: 'm2p3q4',
              category: 'general',
              source: 'Reading Material',
              prompt: 'What typically happens when a hotel marks a booking as "No-Show"?',
              options: [
                'The room is released and 100% penalty (first night or full stay) is charged according to rate rules',
                'The hotel refunds 100% automatically to Telebirr',
                'Check-in moves to the next week free of charge',
                'The guest earns a free suite upgrade',
              ],
              correctIndex: 0,
              explanation: 'No-Show triggers automatic inventory release plus penalty billing.',
            },
            {
              id: 'm2p3q5',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A guest wants to shorten a refundable booking by 2 nights AFTER the free cancellation cutoff has passed. What must you check first?',
              options: [
                'Contact the supplier/hotel to ask if a penalty-free modification is allowed before promising any refund',
                'Promise an instant refund immediately',
                'Delete 2 nights manually from the PDF without telling the supplier',
                'Ask the guest to pay twice',
              ],
              correctIndex: 0,
              explanation: 'Post-cutoff edits require explicit supplier approval.',
            },
            {
              id: 'm2p3q6',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Why is "Yonas Yonas" (duplicated first name) flagged during GuzoGo voucher audits?',
              options: [
                'Front desks and visa officers require matching passport given name and surname—duplicates risk check-in refusal',
                'Hotels charge double for duplicate names',
                'Amadeus bans the name Yonas',
                'It changes the meal plan to RO',
              ],
              correctIndex: 0,
              explanation: 'Every voucher must match the guest’s legal passport name.',
            },
            {
              id: 'm2p3q7',
              category: 'general',
              source: 'Reading Material',
              prompt: 'When speaking to hotel reception for a Late Arrival Alert, what detail MUST be recorded in GuzoGo internal remarks?',
              options: [
                'Date/time EAT, flight ETA, and the full name/title of the hotel staff member who acknowledged the hold',
                'Only "called hotel"',
                'The hotel lobby wallpaper color',
                'The guest’s Telebirr password',
              ],
              correctIndex: 0,
              explanation: 'Recording the hotel contact’s name protects GuzoGo in any No-Show dispute.',
            },
            {
              id: 'm2p3q8',
              category: 'general',
              source: 'Reading Material',
              prompt: 'A guest at reception in London says the clerk sees no prepayment on file. What is your first step?',
              options: [
                'Keep the guest calm on the line, pull the Hotel Confirmation Number & supplier ref in Call Center Portal, and call the supplier emergency desk immediately',
                'Tell the guest to pay again without checking',
                'Hang up and email next Monday',
                'Blame the airline',
              ],
              correctIndex: 0,
              explanation: 'Immediate supplier escalation resolves virtual-card or voucher billing mismatches live.',
            },
            {
              id: 'm2p3q9',
              category: 'general',
              source: 'Reading Material',
              prompt: 'Can a date change on a dynamic bedbank booking increase the total ETB price even inside the free cancellation window?',
              options: [
                'Yes—new dates price at live availability, which may be higher than the original booking rate',
                'No—all future dates are price-locked forever',
                'Only if the traveler switches airlines',
                'Only in Addis Ababa',
              ],
              correctIndex: 0,
              explanation: 'Date changes re-query live inventory for the new stay window.',
            },
            {
              id: 'm2p3q10',
              category: 'general',
              source: 'Reading Material',
              prompt: 'If a traveler misses night 1 of a 4-night stay without calling ahead, what risk occurs on night 2?',
              options: [
                'The hotel may have cancelled the entire 4-night reservation as a No-Show—always notify the property immediately to hold remaining nights',
                'Night 1 is automatically moved to night 5',
                'The hotel automatically upgrades the guest',
                'Zero risk exists',
              ],
              correctIndex: 0,
              explanation: 'No-showing on night 1 often cancels all subsequent nights unless the property is alerted.',
            },
          ],
        },
      },
      // ---------- M2 PAGE 4: REFUNDS & NON-LIABILITY RULES ----------
      {
        id: 'm2-p4',
        moduleId: 'm2',
        pageNumber: 4,
        title: 'Refund Timelines & Third-Party Non-Liability',
        type: 'Concept',
        estimatedMinutes: 20,
        summary:
          'Understand how supplier refunds return to Ethiopian banks and mobile wallets, exact SLAs, and non-liability boundaries for independent third-party reservations.',
        sections: [
          {
            heading: '1. End-to-End ETB Refund Flow (Zero Verbal Refunds)',
            paragraphs: [
              'Because GuzoGo collects customer payments locally in Ethiopian Birr (ETB) while settling international inventory upstream via corporate credit facilities, bedbank balances, or IATA/BSP rails, refunds follow a strict two-sided reconciliation sequence. A specialist must NEVER promise instant cash back before supplier cancellation is locked.',
              'Step 1 (Supplier Cancellation & Number): Execute the cancellation inside the supplier portal or Amadeus (`XE` + `ER`) strictly inside the safe window and capture the official Hotel / Supplier Cancellation Number in Call Center Portal remarks. Without that number, GuzoGo risks paying the hotel invoice even while refunding the guest.',
              'Step 2 (Finance Reconciliation & ETB Payout): Submit the original booking ID, official Cancellation Number, and guest payment proof (Telebirr transaction ID, CBE Birr ref, or bank slip) to Finance. Finance verifies supplier credit and refunds ETB back to the original paying channel within the channel SLA—never to an unrelated third-party personal account.',
            ],
          },
          {
            heading: '2. Independent Third-Party Bookings (Strict Non-Liability)',
            paragraphs: [
              'Many Ethiopian travelers combine a GuzoGo hotel booking with separate flights, airport taxis, excursions, or secondary hotels purchased independently on Booking.com, Expedia, Airbnb, or airline apps. Because GuzoGo (Solget Travel PLC) did not sell, collect funds for, or receive a PNR/control key for those external bookings, we have ZERO operational access or financial liability when an external service fails or gets missed.',
              'Deliver this boundary with professionalism and warmth: never dismiss the guest abruptly ("Not our problem"), nor illegally offer unauthorized ETB compensation out of Partner/GuzoGo funds. Acknowledge the inconvenience empathetically, resolve every detail on the GuzoGo-controlled hotel reservation, and clearly state why external Booking.com or third-party claims must be handled directly with that provider.',
            ],
            bullets: [
              'Approved Non-Liability Phrasing: "We have immediately secured your GuzoGo hotel check-in hold with Reception. Because the airport transfer was booked separately on Booking.com outside GuzoGo, we do not have system access or financial liability for that external reservation—please contact Booking.com support directly with your flight delay notice."',
              'Chargeback & Duplicate Payment Rule: Never issue double refunds if Finance spots an unconfirmed Telebirr screenshot—always verify settled credit in the Call Center ledger first.',
            ],
          },
        ],
        callouts: [
          {
            type: 'policy',
            title: 'Zero-Exception Payment & Cancellation Rule',
            body: 'No refund request may proceed to Finance without an official Supplier Cancellation Number, and no voucher may ever be released from a Payment Code alone without a verified Hotel Confirmation Number.',
          },
        ],
        tables: [
          {
            title: 'ETB Refund Processing SLAs',
            headers: ['Original Payment Method', 'Refund SLA (After Cancellation #)', 'Required Documentation'],
            rows: [
              ['Telebirr', '1–3 Business Days', 'Hotel Cancellation # + Original Telebirr TXN Ref'],
              ['CBE Birr', '2–5 Business Days', 'Hotel Cancellation # + CBE Account/Phone'],
              ['Local Bank Transfer', '3–7 Business Days', 'Finance Refund Request + Transfer Receipt'],
              ['Partner Agency Wallet', 'Instant – 24 Hours', 'Credit note posted in agency statement ledger'],
            ],
          },
        ],
        quiz: {
          passingScore: 100,
          questions: [
            {
              id: 'm2p4q1',
              category: 'payment-verification',
              source: 'Reading Material',
              prompt: 'What mandatory reference MUST be recorded before Finance releases a Telebirr or bank refund for a cancelled hotel?',
              options: [
                'The official Hotel / Supplier Cancellation Number',
                'Only the guest’s email address',
                'A screenshot of the search page',
                'The hotel’s Wi-Fi password',
              ],
              correctIndex: 0,
              explanation: 'A confirmed supplier Cancellation Number prevents double billing before ETB funds return.',
            },
            {
              id: 'm2p4q2',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A customer booked a hotel on GuzoGo AND separately booked an airport shuttle on Booking.com. Their flight delayed and they missed the shuttle. What is GuzoGo’s responsibility?',
              options: [
                'GuzoGo has zero liability for independent third-party bookings (like Booking.com transfers); politely explain non-liability while supporting the GuzoGo hotel stay',
                'Refund the Booking.com shuttle from GuzoGo petty cash',
                'Log into the customer’s personal Booking.com account',
                'Cancel the GuzoGo hotel without asking',
              ],
              correctIndex: 0,
              explanation: 'GuzoGo manages and guarantees only bookings issued directly on GuzoGo.',
            },
            {
              id: 'm2p4q3',
              category: 'payment-verification',
              source: 'Reading Material',
              prompt: 'What is the standard refund SLA for a verified local bank transfer refund?',
              options: ['3–7 business days', '10 minutes', '6 months', 'Never refunded'],
              correctIndex: 0,
              explanation: 'Ethiopian local bank transfer reconciliations settle within 3–7 business days.',
            },
            {
              id: 'm2p4q4',
              category: 'payment-verification',
              source: 'Reading Material',
              prompt: 'Where should a customer’s ETB refund be sent?',
              options: [
                'Back to the original Telebirr, CBE Birr, or bank account used for payment',
                'To an unrelated friend’s mobile wallet on verbal request',
                'In physical Euros',
                'Held in cash at reception',
              ],
              correctIndex: 0,
              explanation: 'Financial compliance requires returning funds to the original paying account.',
            },
            {
              id: 'm2p4q5',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'How quickly are approved Partner Agency Wallet refunds typically credited?',
              options: ['Instant to 24 hours inside the agency wallet ledger', '45 days', '90 days', 'Only once a year'],
              correctIndex: 0,
              explanation: 'B2B agency wallet credits post directly to the Partner Portal statement within 24 hours.',
            },
            {
              id: 'm2p4q6',
              category: 'payment-verification',
              source: 'Reading Material',
              prompt: 'A traveler says "I paid Telebirr yesterday and want a refund," but the booking was Non-Refundable and already issued with an HCN. What is the rule?',
              options: [
                'Advise the customer honestly that NRF supplier penalties apply (100% penalty) unless the supplier grants a written waiver',
                'Promise an immediate 100% Telebirr refund anyway',
                'Delete the booking from the portal',
                'Tell Finance to pay out of pocket',
              ],
              correctIndex: 0,
              explanation: 'Issued NRF stays carry binding supplier penalties unless formally waived.',
            },
            {
              id: 'm2p4q7',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'Why should a specialist remind a guest of the 1–3 business day Telebirr / 3–7 day bank timeline at the moment of cancellation?',
              options: [
                'Clear expectation-setting eliminates repeated follow-up calls asking why money did not arrive in 5 minutes',
                'To discourage legal cancellations',
                'Because Telebirr charges 50% fee',
                'Only for Dubai hotels',
              ],
              correctIndex: 0,
              explanation: 'Transparent SLAs build trust and reduce call volume.',
            },
            {
              id: 'm2p4q8',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A customer asks you to cancel a separate Istanbul hotel they booked on Expedia so they can rebook on GuzoGo. What must you tell them?',
              options: [
                'They must cancel their external Expedia booking directly in their Expedia account; GuzoGo cannot access or cancel third-party reservations',
                'Give me your Expedia password and I will do it',
                'GuzoGo automatically cancels Expedia bookings',
                'Book both and ignore the first one',
              ],
              correctIndex: 0,
              explanation: 'Never handle external credentials or claim control over third-party OTAs.',
            },
            {
              id: 'm2p4q9',
              category: 'payment-verification',
              source: 'Reading Material',
              prompt: 'If a customer paid ETB via Telebirr but the supplier API failed (`ERR_504`) and the traveler declines re-booking, are they owed a refund?',
              options: [
                'Yes—100% ETB refund because no room was ever confirmed by the supplier',
                'No—treat failed API timeouts as NRF penalties',
                'Only 10% refund',
                'Only if they visit Addis Ababa HQ in person',
              ],
              correctIndex: 0,
              explanation: 'If GuzoGo never confirmed the room with a supplier, the traveler receives a full refund.',
            },
            {
              id: 'm2p4q10',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'What is the typical CBE Birr refund window after supplier cancellation confirmation?',
              options: ['2–5 business days', '60–90 days', '1 year', 'Instant cash at Bole Airport'],
              correctIndex: 0,
              explanation: 'CBE Birr refunds settle within 2–5 business days.',
            },
          ],
        },
      },
      // ---------- M2 PAGE 5: MODULE 2 POLICY GATE AUDIT (100% REQUIRED) ----------
      {
        id: 'm2-p5',
        moduleId: 'm2',
        pageNumber: 5,
        title: 'Module 2 Policy Gate Audit (100% Required)',
        type: 'Gate Quiz',
        estimatedMinutes: 20,
        summary:
          'Final Module 2 decision audit combining cancellation deadlines, voucher discrepancies, and payment rules. Score 10/10 (100%) to unlock Module 3.',
        sections: [
          {
            heading: 'Module 2 Policy Gate Audit — Zero-Error Standard',
            paragraphs: [
              'Cancellation deadlines, voucher auditing, and payment verification carry zero margin for guesswork at GuzoGo. A single miscalculated time zone or prematurely released Payment Code can cost tens of thousands of ETB or leave an Ethiopian traveler stranded overseas at midnight.',
              'Unlike standard concept pages (80% pass threshold), this Policy Gate Audit enforces a strict 100% pass rule (10 out of 10 correct) before Module 3 unlocks. Read every timestamp, city offset, guest count, and confirmation field carefully before selecting your final answers.',
            ],
            bullets: [
              'Double-check UTC/Local → EAT (UTC+3) direction: East of Addis Ababa (Dubai +4, Bangkok +7) is EARLIER on the EAT clock; West of Addis Ababa (London +0/+1, DC -5/-4) is LATER on the EAT clock.',
              'Remember GuzoGo’s mandatory 24-hour safety buffer for every customer cancellation cutoff.',
              'Verify every voucher field: Hotel Confirmation # present (never Payment Code only), exact night count, adult count matching room occupants, and card-only deposit disclosures.',
            ],
          },
        ],
        tables: [
          {
            title: 'Quick Audit Red Flags Before Approving Any Voucher',
            headers: ['Red Flag on Voucher', 'Operational Risk', 'Required Action'],
            rows: [
              ['Confirmation # reads "PENDING" or shows PAY-ETB-* only', 'Room is NOT confirmed with supplier yet', 'Hold release; verify API sync / escalate immediately'],
              ['2 Adults traveling, voucher says "1 Adult Double"', 'Walk-in surcharges or denied second breakfast', 'Requote & reissue for 2 Adults before arrival'],
              ['Checkout date gives 2 nights when itinerary paid 6 nights', 'Hotel evicts traveler on Day 3', 'Reconcile stay dates with invoice & supplier immediately'],
              ['Hotel requires Physical Credit Card at Check-In', 'ETB-only guest rejected at desk for security hold', 'Advise guest in advance or pivot to cash-deposit property'],
            ],
          },
        ],
        quiz: {
          passingScore: 100,
          questions: [
            {
              id: 'm2p5q1',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'Voucher Audit: A voucher displays Payment Code `PAY-ETB-40918` and Hotel Confirmation No: `PENDING`. Can you send it to the traveler as confirmed?',
              options: [
                'No—a Payment Code is NOT a Hotel Confirmation Number; wait for supplier confirmation before releasing',
                'Yes—Telebirr SMS counts as confirmation',
                'Yes—if the guest is VIP',
                'Yes—just write "OK" by hand',
              ],
              correctIndex: 0,
              explanation: 'Never release a voucher without a valid Hotel Confirmation Number.',
            },
            {
              id: 'm2p5q2',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'Deadline Audit: Hotel cutoff is 16:00 GST (Dubai UTC+4) on 30 Dec. What is the customer cutoff in EAT (with 24h buffer)?',
              options: [
                '15:00 EAT on 29 Dec',
                '17:00 EAT on 30 Dec',
                '16:00 EAT on 30 Dec',
                '15:00 EAT on 31 Dec',
              ],
              correctIndex: 0,
              explanation: '16:00 GST = 15:00 EAT on 30 Dec; minus 24h = 15:00 EAT on 29 Dec.',
            },
            {
              id: 'm2p5q3',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'Voucher Audit: Check-in is 24 Dec and check-out is 26 Dec, yet the invoice line claims "6 Nights". What is the error?',
              options: [
                'Date/night-count mismatch—24 Dec to 26 Dec is 2 nights, not 6 nights',
                'No error—Christmas adds 4 free nights',
                'Meal plan error',
                'Timezone error',
              ],
              correctIndex: 0,
              explanation: 'Always verify (Check-Out − Check-In) equals the billed night count.',
            },
            {
              id: 'm2p5q4',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'Voucher Audit: Guest list shows "Dawit & Sara (2 Adults)", but room line reads "Standard Double — 1 Adult". What is wrong?',
              options: [
                '1-Adult Double occupancy trap—must be re-priced and booked for 2 Adults',
                'No issue—Double always includes 2 adults free',
                'Missing airport code',
                'Wrong star rating',
              ],
              correctIndex: 0,
              explanation: '2 traveling adults must be booked on a 2-Adult rate.',
            },
            {
              id: 'm2p5q5',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A guest’s flight into Addis Ababa is delayed 5 hours, causing them to miss a separate Booking.com transfer in Nairobi. Does GuzoGo reimburse that transfer?',
              options: [
                'No—GuzoGo has non-liability for independent third-party bookings',
                'Yes—100% reimbursement',
                'Yes—50% credit',
                'Only on Fridays',
              ],
              correctIndex: 0,
              explanation: 'GuzoGo carries zero liability for external third-party reservations.',
            },
            {
              id: 'm2p5q6',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A London supplier deadline is 18:00 UTC on 02 Feb. What is the supplier EAT deadline and GuzoGo customer deadline?',
              options: [
                'Supplier: 21:00 EAT on 02 Feb; Customer: 21:00 EAT on 01 Feb',
                'Supplier: 15:00 EAT on 02 Feb; Customer: 15:00 EAT on 01 Feb',
                'Supplier: 18:00 EAT on 02 Feb; Customer: 18:00 EAT on 02 Feb',
                'Supplier: 23:00 EAT on 02 Feb; Customer: 23:00 EAT on 03 Feb',
              ],
              correctIndex: 0,
              explanation: 'UTC+0 to EAT (UTC+3) adds 3 hours (21:00 EAT on 02 Feb), minus 24h buffer = 21:00 EAT on 01 Feb.',
            },
            {
              id: 'm2p5q7',
              category: 'payment-verification',
              source: 'Reading Material',
              prompt: 'A voucher states "Physical Credit Card Deposit Mandatory, No Cash Accepted" for an ETB-only traveler. What should have happened before issuance?',
              options: [
                'Specialist should have warned the traveler upfront and offered a cash-deposit-friendly alternative',
                'Nothing—cash always works',
                'Remove the notice from the PDF',
                'Tell reception to call Telebirr',
              ],
              correctIndex: 0,
              explanation: 'Never send an ETB-only guest unknowingly to a card-only deposit property.',
            },
            {
              id: 'm2p5q8',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A guest asks to cancel an issued Non-Refundable (NRF) stay 10 days before check-in. What is the policy rule?',
              options: [
                'NRF carries 100% penalty from issuance; no refund unless the supplier grants a written waiver',
                'Free refund if more than 7 days remain',
                'Only 10% penalty applies',
                'NRF becomes refundable after 24 hours',
              ],
              correctIndex: 0,
              explanation: 'NRF bookings remain non-refundable regardless of how far ahead check-in is.',
            },
            {
              id: 'm2p5q9',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'What must you log immediately after cancelling a refundable booking with the supplier?',
              options: [
                'The official Hotel Cancellation Number + timestamp + expected ETB refund SLA',
                'Only "cancelled"',
                'Nothing—delete the record',
                'A new Payment Code',
              ],
              correctIndex: 0,
              explanation: 'The Cancellation Number proves penalty-free cancellation to Finance and the hotel.',
            },
            {
              id: 'm2p5q10',
              category: 'cancellation-policy',
              source: 'Reading Material',
              prompt: 'A guest arrives at 23:45 without a Late Arrival Alert and reception releases the room. Which step prevents this?',
              options: [
                'Proactive Late Arrival Alert with flight # and recording the hotel contact’s name prior to 18:00 local time',
                'Booking Room Only instead of BB',
                'Paying in cash',
                'Using a 1-star hotel',
              ],
              correctIndex: 0,
              explanation: 'Early Late Arrival Alerts protect guaranteed and non-guaranteed arrivals alike.',
            },
          ],
        },
      },
    ],
  },
];
