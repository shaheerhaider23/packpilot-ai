import { generateId } from './tripHelpers.js';

/**
 * Generates a realistic, structured sample packing list based on trip details.
 *
 * NOTE: Stage 2 uses local sample logic only. In Stage 3, this interface can
 * be swapped with the Gemini API service without changing the UI components.
 */
export function generateSamplePackingList({
  destination,
  duration,
  travellers,
  travelStyle,
  activities = [],
}) {
  const safeDays = Math.max(1, Number(duration) || 1);
  const safeTravellers = Math.max(1, Number(travellers) || 1);
  const place = destination?.trim() || 'your destination';
  const destLower = place.toLowerCase();

  const isCoolDestination =
    destLower.includes('murree') ||
    destLower.includes('hunza') ||
    destLower.includes('skardu') ||
    destLower.includes('naran') ||
    destLower.includes('swat') ||
    destLower.includes('mountain') ||
    destLower.includes('london') ||
    destLower.includes('zurich') ||
    destLower.includes('toronto');

  const isWarmDestination =
    destLower.includes('karachi') ||
    destLower.includes('dubai') ||
    destLower.includes('bali') ||
    destLower.includes('maldives') ||
    destLower.includes('beach') ||
    destLower.includes('bangkok') ||
    destLower.includes('miami');

  const topCount = Math.min(safeDays + 1, 8);
  const underwearCount = Math.min(safeDays + 1, 10);
  const socksCount = Math.min(safeDays, 8);
  const pantsCount = Math.max(2, Math.ceil(safeDays / 2));

  const perTraveller = (count, unit = '') => {
    if (safeTravellers === 1) {
      return unit ? `${count} ${unit}` : `${count}`;
    }
    return unit ? `${count} ${unit} / traveller` : `${count} / traveller`;
  };

  const makeItem = (category, name, quantity, reason, important = false) => ({
    id: generateId('item'),
    category,
    name,
    quantity,
    reason,
    important,
    packed: false,
    isCustom: false,
  });

  const items = [];

  // 1. Clothing
  if (travelStyle === 'Business') {
    items.push(
      makeItem(
        'Clothing',
        'Crisp button-down shirts',
        perTraveller(Math.min(safeDays, 5)),
        `Wrinkle-resistant shirts ideal for meetings in ${place}.`,
        true
      ),
      makeItem(
        'Clothing',
        'Tailored blazer or suit jacket',
        perTraveller(1),
        'Keeps your outfit polished for formal engagements.',
        true
      ),
      makeItem(
        'Clothing',
        'Formal trousers',
        perTraveller(pantsCount),
        'Versatile neutral colours that pair easily with shirts.',
        false
      )
    );
  } else {
    items.push(
      makeItem(
        'Clothing',
        isCoolDestination ? 'Warm breathable tops' : 'Lightweight tops / T-shirts',
        perTraveller(topCount),
        `Enough daily tops for a ${safeDays}-day trip to ${place}.`,
        true
      ),
      makeItem(
        'Clothing',
        isCoolDestination ? 'Fleece or layered jacket' : 'Light travel jacket',
        perTraveller(1),
        isCoolDestination
          ? `Recommended for cool mornings and evenings in ${place}.`
          : 'Useful for air-conditioned spaces and breezy evenings.',
        isCoolDestination
      ),
      makeItem(
        'Clothing',
        'Comfortable trousers or jeans',
        perTraveller(pantsCount),
        'Easy-to-pair bottoms suitable for walking and daily outings.',
        false
      )
    );
  }

  items.push(
    makeItem(
      'Clothing',
      'Undergarments',
      perTraveller(underwearCount, 'pairs'),
      `Covers all ${safeDays} days plus one spare set.`,
      true
    ),
    makeItem(
      'Clothing',
      'Sleepwear',
      perTraveller(1, 'set'),
      'Comfortable clothing for restful nights.',
      false
    )
  );

  if (isCoolDestination || travelStyle === 'Adventure') {
    items.push(
      makeItem(
        'Clothing',
        'Rain or windbreaker shell',
        perTraveller(1),
        `Protects against sudden weather shifts in ${place}.`,
        true
      )
    );
  }

  if (isWarmDestination) {
    items.push(
      makeItem(
        'Clothing',
        'Sun hat or cap',
        perTraveller(1),
        `Helps block direct sun while exploring ${place}.`,
        false
      )
    );
  }

  // 2. Footwear
  items.push(
    makeItem(
      'Footwear',
      travelStyle === 'Business' ? 'Polished dress shoes' : 'Comfortable walking sneakers',
      perTraveller(1, 'pair'),
      travelStyle === 'Business'
        ? 'Appropriate for professional venues and dinners.'
        : `Supports long walks while exploring ${place}.`,
      true
    ),
    makeItem(
      'Footwear',
      'Breathable socks',
      perTraveller(socksCount, 'pairs'),
      `Fresh pair for each day of your ${safeDays}-day stay.`,
      false
    ),
    makeItem(
      'Footwear',
      'Slippers or hotel sandals',
      perTraveller(1, 'pair'),
      'Relaxed footwear for accommodation and short errands.',
      false
    )
  );

  // 3. Toiletries
  items.push(
    makeItem(
      'Toiletries',
      'Toothbrush & toothpaste',
      perTraveller(1, 'set'),
      'Essential daily oral care kit.',
      true
    ),
    makeItem(
      'Toiletries',
      'Shampoo & body wash (travel size)',
      safeTravellers > 1 ? '1 shared kit' : '1 set',
      'Compact leak-proof bottles save luggage space.',
      false
    ),
    makeItem(
      'Toiletries',
      'Sunscreen (SPF 30+)',
      safeTravellers > 1 ? '1–2 bottles' : '1 bottle',
      `Protects skin during outdoor daytime plans in ${place}.`,
      true
    ),
    makeItem(
      'Toiletries',
      'Lip balm & moisturizer',
      perTraveller(1, 'set'),
      isCoolDestination
        ? 'Prevents dryness in crisp mountain air.'
        : 'Keeps skin comfortable during travel.',
      false
    ),
    makeItem(
      'Toiletries',
      'Personal medications & mini first-aid',
      '1 pouch',
      'Band-aids, pain relievers, and any prescription items.',
      true
    )
  );

  // 4. Electronics
  items.push(
    makeItem(
      'Electronics',
      'Smartphone & charging cable',
      perTraveller(1, 'set'),
      'Essential for maps, bookings, and communication.',
      true
    ),
    makeItem(
      'Electronics',
      'Portable power bank',
      safeTravellers > 1 ? `${Math.min(safeTravellers, 2)}` : '1',
      'Keeps devices charged during full days away from outlets.',
      true
    ),
    makeItem(
      'Electronics',
      'Universal travel adapter',
      '1',
      `Ensures your chargers fit wall sockets in ${place}.`,
      true
    ),
    makeItem(
      'Electronics',
      'Earphones or headphones',
      perTraveller(1, 'pair'),
      'Helpful for transit, calls, and downtime.',
      false
    )
  );

  // 5. Travel Essentials
  items.push(
    makeItem(
      'Travel Essentials',
      'National ID / Passport & copies',
      perTraveller(1, 'set'),
      'Required for check-ins, transit, and identification.',
      true
    ),
    makeItem(
      'Travel Essentials',
      'Wallet, cards & local cash',
      perTraveller(1, 'set'),
      'Handy for smaller vendors and places without card terminals.',
      true
    ),
    makeItem(
      'Travel Essentials',
      'Reusable water bottle',
      perTraveller(1),
      `Helps stay hydrated across your ${safeDays}-day itinerary.`,
      false
    ),
    makeItem(
      'Travel Essentials',
      'Compact daypack',
      safeTravellers > 1 ? `${Math.min(safeTravellers, 2)}` : '1',
      'Carries daily essentials comfortably on excursions.',
      false
    ),
    makeItem(
      'Travel Essentials',
      'Booking confirmations & itinerary',
      '1 digital + print copy',
      'Backup access to hotel and transport details offline.',
      false
    )
  );

  // 6. Activity-Specific Items
  if (activities.includes('Sightseeing')) {
    items.push(
      makeItem(
        'Activity-Specific Items',
        'Sunglasses',
        perTraveller(1, 'pair'),
        'Reduces glare while touring outdoor landmarks.',
        false
      )
    );
  }

  if (activities.includes('Hiking')) {
    items.push(
      makeItem(
        'Activity-Specific Items',
        'Grippy hiking boots',
        perTraveller(1, 'pair'),
        'Added ankle support and traction on uneven trails.',
        true
      ),
      makeItem(
        'Activity-Specific Items',
        'Trail snacks & electrolyte packets',
        `${Math.max(2, safeDays)} packs`,
        'Quick energy boost during longer hikes.',
        false
      )
    );
  }

  if (activities.includes('Photography')) {
    items.push(
      makeItem(
        'Activity-Specific Items',
        'Camera, extra battery & SD card',
        '1 kit',
        `Captures scenic moments across ${place} without running out of storage.`,
        true
      ),
      makeItem(
        'Activity-Specific Items',
        'Compact tripod & lens cloth',
        '1 set',
        'Ideal for crisp landscapes, low-light shots, and group photos.',
        false
      )
    );
  }

  if (activities.includes('Swimming') || activities.includes('Beach activities')) {
    items.push(
      makeItem(
        'Activity-Specific Items',
        'Swimwear',
        perTraveller(activities.includes('Beach activities') ? 2 : 1, 'sets'),
        'Quick-dry swimwear for water and beach sessions.',
        true
      ),
      makeItem(
        'Activity-Specific Items',
        'Microfiber quick-dry towel',
        perTraveller(1),
        'Lightweight towel that packs small and dries fast.',
        false
      )
    );
  }

  if (activities.includes('Beach activities')) {
    items.push(
      makeItem(
        'Activity-Specific Items',
        'Flip-flops & waterproof phone pouch',
        perTraveller(1, 'set'),
        'Protects your feet on warm sand and keeps your phone dry.',
        false
      )
    );
  }

  if (activities.includes('Shopping')) {
    items.push(
      makeItem(
        'Activity-Specific Items',
        'Foldable extra tote bag',
        '1–2',
        'Extra space for souvenirs and local purchases.',
        false
      )
    );
  }

  if (activities.includes('Business meetings')) {
    items.push(
      makeItem(
        'Activity-Specific Items',
        'Laptop & charger',
        '1 set',
        'Necessary for presentations, notes, and remote work.',
        true
      ),
      makeItem(
        'Activity-Specific Items',
        'Notebook & pen / business cards',
        '1 set',
        'Stay prepared during client discussions and networking.',
        false
      )
    );
  }

  if (activities.includes('Camping')) {
    items.push(
      makeItem(
        'Activity-Specific Items',
        'Headlamp or compact flashlight',
        perTraveller(1),
        'Hands-free lighting around the campsite after dark.',
        true
      ),
      makeItem(
        'Activity-Specific Items',
        'Insect repellent',
        '1 bottle',
        'Helps stay comfortable outdoors during dusk and night.',
        false
      )
    );
  }

  if (travelStyle === 'Budget') {
    items.push(
      makeItem(
        'Travel Essentials',
        'Compact laundry soap sheets',
        '1 pack',
        'Lets you re-wear clothes easily while travelling light.',
        false
      )
    );
  }

  // Fallback if user selected no optional activities
  if (items.every((item) => item.category !== 'Activity-Specific Items')) {
    items.push(
      makeItem(
        'Activity-Specific Items',
        'Sunglasses & umbrella',
        perTraveller(1, 'set'),
        `Versatile extras for changing weather in ${place}.`,
        false
      )
    );
  }

  return items;
}

/**
 * Builds initial sample trips shown on first visit so the dashboard looks realistic.
 */
export function createSampleTrips() {
  const murreeItems = generateSamplePackingList({
    destination: 'Murree, Pakistan',
    duration: 5,
    travellers: 2,
    travelStyle: 'Adventure',
    activities: ['Sightseeing', 'Hiking', 'Photography'],
  }).map((item, index) => ({
    ...item,
    packed: index < 9,
  }));

  const dubaiItems = generateSamplePackingList({
    destination: 'Dubai, UAE',
    duration: 4,
    travellers: 1,
    travelStyle: 'Comfortable',
    activities: ['Sightseeing', 'Shopping', 'Beach activities'],
  }).map((item, index) => ({
    ...item,
    packed: index < 5,
  }));

  return [
    {
      id: 'sample-murree-trip',
      destination: 'Murree, Pakistan',
      departureDate: '2027-01-12',
      returnDate: '2027-01-17',
      duration: 5,
      travellers: 2,
      travelStyle: 'Adventure',
      activities: ['Sightseeing', 'Hiking', 'Photography'],
      createdAt: '2026-12-27T10:00:00.000Z',
      items: murreeItems,
    },
    {
      id: 'sample-dubai-trip',
      destination: 'Dubai, UAE',
      departureDate: '2027-02-04',
      returnDate: '2027-02-08',
      duration: 4,
      travellers: 1,
      travelStyle: 'Comfortable',
      activities: ['Sightseeing', 'Shopping', 'Beach activities'],
      createdAt: '2026-12-26T14:30:00.000Z',
      items: dubaiItems,
    },
  ];
}
