/**
 * Curated offline list of 50+ popular Indian and global cities/airports
 * for instant selection with zero network delay.
 */
export const POPULAR_CITIES = [
  // India — Major hubs & beloved travel spots
  { id: 'raipur', name: 'Raipur', shortName: 'Raipur', region: 'Chhattisgarh, India', country: 'India', code: 'RPR', lat: 21.2514, lng: 81.6296, tag: 'india' },
  { id: 'new-delhi', name: 'New Delhi', shortName: 'Delhi', region: 'Delhi, India', country: 'India', code: 'DEL', lat: 28.6139, lng: 77.209, tag: 'india' },
  { id: 'mumbai', name: 'Mumbai', shortName: 'Mumbai', region: 'Maharashtra, India', country: 'India', code: 'BOM', lat: 19.076, lng: 72.8777, tag: 'india' },
  { id: 'jaipur', name: 'Jaipur', shortName: 'Jaipur', region: 'Rajasthan, India', country: 'India', code: 'JAI', lat: 26.9124, lng: 75.7873, tag: 'india' },
  { id: 'udaipur', name: 'Udaipur', shortName: 'Udaipur', region: 'Rajasthan, India', country: 'India', code: 'UDR', lat: 24.5854, lng: 73.7125, tag: 'india' },
  { id: 'goa', name: 'Goa', shortName: 'Goa', region: 'Goa, India', country: 'India', code: 'GOI', lat: 15.2993, lng: 74.124, tag: 'india' },
  { id: 'panaji', name: 'Panaji', shortName: 'Panaji', region: 'North Goa, India', country: 'India', code: 'GOX', lat: 15.4909, lng: 73.8278, tag: 'india' },
  { id: 'palolem', name: 'Palolem Beach', shortName: 'Palolem', region: 'South Goa, India', country: 'India', code: '', lat: 15.01, lng: 74.0232, tag: 'india' },
  { id: 'bengaluru', name: 'Bengaluru', shortName: 'Bengaluru', region: 'Karnataka, India', country: 'India', code: 'BLR', lat: 12.9716, lng: 77.5946, tag: 'india' },
  { id: 'hyderabad', name: 'Hyderabad', shortName: 'Hyderabad', region: 'Telangana, India', country: 'India', code: 'HYD', lat: 17.385, lng: 78.4867, tag: 'india' },
  { id: 'kolkata', name: 'Kolkata', shortName: 'Kolkata', region: 'West Bengal, India', country: 'India', code: 'CCU', lat: 22.5726, lng: 88.3639, tag: 'india' },
  { id: 'chennai', name: 'Chennai', shortName: 'Chennai', region: 'Tamil Nadu, India', country: 'India', code: 'MAA', lat: 13.0827, lng: 80.2707, tag: 'india' },
  { id: 'kochi', name: 'Kochi', shortName: 'Kochi', region: 'Kerala, India', country: 'India', code: 'COK', lat: 9.9312, lng: 76.2673, tag: 'india' },
  { id: 'munnar', name: 'Munnar', shortName: 'Munnar', region: 'Kerala, India', country: 'India', code: '', lat: 10.0889, lng: 77.0595, tag: 'india' },
  { id: 'pune', name: 'Pune', shortName: 'Pune', region: 'Maharashtra, India', country: 'India', code: 'PNQ', lat: 18.5204, lng: 73.8567, tag: 'india' },
  { id: 'ahmedabad', name: 'Ahmedabad', shortName: 'Ahmedabad', region: 'Gujarat, India', country: 'India', code: 'AMD', lat: 23.0225, lng: 72.5714, tag: 'india' },
  { id: 'agra', name: 'Agra', shortName: 'Agra', region: 'Uttar Pradesh, India', country: 'India', code: 'AGR', lat: 27.1767, lng: 78.0081, tag: 'india' },
  { id: 'varanasi', name: 'Varanasi', shortName: 'Varanasi', region: 'Uttar Pradesh, India', country: 'India', code: 'VNS', lat: 25.3176, lng: 82.9739, tag: 'india' },
  { id: 'jodhpur', name: 'Jodhpur', shortName: 'Jodhpur', region: 'Rajasthan, India', country: 'India', code: 'JDH', lat: 26.2389, lng: 73.0243, tag: 'india' },
  { id: 'jaisalmer', name: 'Jaisalmer', shortName: 'Jaisalmer', region: 'Rajasthan, India', country: 'India', code: 'JSA', lat: 26.9157, lng: 70.9083, tag: 'india' },
  { id: 'amritsar', name: 'Amritsar', shortName: 'Amritsar', region: 'Punjab, India', country: 'India', code: 'ATQ', lat: 31.634, lng: 74.8723, tag: 'india' },
  { id: 'shimla', name: 'Shimla', shortName: 'Shimla', region: 'Himachal Pradesh, India', country: 'India', code: 'SLV', lat: 31.1048, lng: 77.1734, tag: 'india' },
  { id: 'manali', name: 'Manali', shortName: 'Manali', region: 'Himachal Pradesh, India', country: 'India', code: '', lat: 32.2396, lng: 77.1887, tag: 'india' },
  { id: 'leh', name: 'Leh', shortName: 'Leh', region: 'Ladakh, India', country: 'India', code: 'IXL', lat: 34.1526, lng: 77.5771, tag: 'india' },
  { id: 'srinagar', name: 'Srinagar', shortName: 'Srinagar', region: 'Jammu & Kashmir, India', country: 'India', code: 'SXR', lat: 34.0837, lng: 74.7973, tag: 'india' },
  { id: 'rishikesh', name: 'Rishikesh', shortName: 'Rishikesh', region: 'Uttarakhand, India', country: 'India', code: 'DED', lat: 30.0869, lng: 78.2676, tag: 'india' },
  { id: 'darjeeling', name: 'Darjeeling', shortName: 'Darjeeling', region: 'West Bengal, India', country: 'India', code: '', lat: 27.041, lng: 88.2663, tag: 'india' },
  { id: 'mysuru', name: 'Mysuru', shortName: 'Mysuru', region: 'Karnataka, India', country: 'India', code: 'MYQ', lat: 12.2958, lng: 76.6394, tag: 'india' },
  { id: 'puducherry', name: 'Puducherry', shortName: 'Pondicherry', region: 'Tamil Nadu, India', country: 'India', code: 'PNY', lat: 11.9416, lng: 79.8083, tag: 'india' },
  { id: 'port-blair', name: 'Port Blair', shortName: 'Andaman', region: 'Andaman Islands, India', country: 'India', code: 'IXZ', lat: 11.6234, lng: 92.7265, tag: 'india' },
  { id: 'havelock', name: 'Havelock Island', shortName: 'Havelock', region: 'Andaman Islands, India', country: 'India', code: '', lat: 11.9761, lng: 92.9876, tag: 'india' },

  // Europe
  { id: 'london', name: 'London', shortName: 'London', region: 'United Kingdom', country: 'United Kingdom', code: 'LHR', lat: 51.5072, lng: -0.1276, tag: 'global' },
  { id: 'paris', name: 'Paris', shortName: 'Paris', region: 'France', country: 'France', code: 'CDG', lat: 48.8566, lng: 2.3522, tag: 'global' },
  { id: 'amsterdam', name: 'Amsterdam', shortName: 'Amsterdam', region: 'Netherlands', country: 'Netherlands', code: 'AMS', lat: 52.3676, lng: 4.9041, tag: 'global' },
  { id: 'zurich', name: 'Zurich', shortName: 'Zurich', region: 'Switzerland', country: 'Switzerland', code: 'ZRH', lat: 47.3769, lng: 8.5417, tag: 'global' },
  { id: 'rome', name: 'Rome', shortName: 'Rome', region: 'Italy', country: 'Italy', code: 'FCO', lat: 41.9028, lng: 12.4964, tag: 'global' },
  { id: 'venice', name: 'Venice', shortName: 'Venice', region: 'Italy', country: 'Italy', code: 'VCE', lat: 45.4408, lng: 12.3155, tag: 'global' },
  { id: 'barcelona', name: 'Barcelona', shortName: 'Barcelona', region: 'Spain', country: 'Spain', code: 'BCN', lat: 41.3874, lng: 2.1686, tag: 'global' },
  { id: 'lisbon', name: 'Lisbon', shortName: 'Lisbon', region: 'Portugal', country: 'Portugal', code: 'LIS', lat: 38.7223, lng: -9.1393, tag: 'global' },
  { id: 'prague', name: 'Prague', shortName: 'Prague', region: 'Czech Republic', country: 'Czech Republic', code: 'PRG', lat: 50.0755, lng: 14.4378, tag: 'global' },
  { id: 'vienna', name: 'Vienna', shortName: 'Vienna', region: 'Austria', country: 'Austria', code: 'VIE', lat: 48.2082, lng: 16.3738, tag: 'global' },
  { id: 'athens', name: 'Athens', shortName: 'Athens', region: 'Greece', country: 'Greece', code: 'ATH', lat: 37.9838, lng: 23.7275, tag: 'global' },
  { id: 'santorini', name: 'Santorini', shortName: 'Santorini', region: 'Greece', country: 'Greece', code: 'JTR', lat: 36.3932, lng: 25.4615, tag: 'global' },
  { id: 'istanbul', name: 'Istanbul', shortName: 'Istanbul', region: 'Türkiye', country: 'Türkiye', code: 'IST', lat: 41.0082, lng: 28.9784, tag: 'global' },

  // Asia, Middle East, Americas & Oceania
  { id: 'dubai', name: 'Dubai', shortName: 'Dubai', region: 'UAE', country: 'UAE', code: 'DXB', lat: 25.2048, lng: 55.2708, tag: 'global' },
  { id: 'male', name: 'Malé', shortName: 'Maldives', region: 'Maldives', country: 'Maldives', code: 'MLE', lat: 4.1755, lng: 73.5093, tag: 'global' },
  { id: 'singapore', name: 'Singapore', shortName: 'Singapore', region: 'Singapore', country: 'Singapore', code: 'SIN', lat: 1.3521, lng: 103.8198, tag: 'global' },
  { id: 'bangkok', name: 'Bangkok', shortName: 'Bangkok', region: 'Thailand', country: 'Thailand', code: 'BKK', lat: 13.7563, lng: 100.5018, tag: 'global' },
  { id: 'bali', name: 'Bali', shortName: 'Bali', region: 'Indonesia', country: 'Indonesia', code: 'DPS', lat: -8.4095, lng: 115.1889, tag: 'global' },
  { id: 'tokyo', name: 'Tokyo', shortName: 'Tokyo', region: 'Japan', country: 'Japan', code: 'HND', lat: 35.6762, lng: 139.6503, tag: 'global' },
  { id: 'kyoto', name: 'Kyoto', shortName: 'Kyoto', region: 'Japan', country: 'Japan', code: 'UKY', lat: 35.0116, lng: 135.7681, tag: 'global' },
  { id: 'seoul', name: 'Seoul', shortName: 'Seoul', region: 'South Korea', country: 'South Korea', code: 'ICN', lat: 37.5665, lng: 126.978, tag: 'global' },
  { id: 'new-york', name: 'New York', shortName: 'New York', region: 'United States', country: 'United States', code: 'JFK', lat: 40.7128, lng: -74.006, tag: 'global' },
  { id: 'san-francisco', name: 'San Francisco', shortName: 'San Francisco', region: 'United States', country: 'United States', code: 'SFO', lat: 37.7749, lng: -122.4194, tag: 'global' },
  { id: 'sydney', name: 'Sydney', shortName: 'Sydney', region: 'Australia', country: 'Australia', code: 'SYD', lat: -33.8688, lng: 151.2093, tag: 'global' },
  { id: 'cairo', name: 'Cairo', shortName: 'Cairo', region: 'Egypt', country: 'Egypt', code: 'CAI', lat: 30.0444, lng: 31.2357, tag: 'global' },
];

export function filterPopularCities(query = '', limit = 8) {
  const q = query.trim().toLowerCase();
  if (!q) {
    return POPULAR_CITIES.slice(0, limit);
  }
  return POPULAR_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.shortName.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q) ||
      (c.code && c.code.toLowerCase() === q)
  ).slice(0, limit);
}

export function findCityById(id) {
  return POPULAR_CITIES.find((c) => c.id === id) || null;
}
