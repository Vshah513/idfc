/** The nine cities on the clock wall outside Outlet 1, west to east. */
export const cities = [
  { id: "sao-paulo", name: "São Paulo", tz: "America/Sao_Paulo", lat: -23.55, lon: -46.63, side: "l" },
  { id: "london", name: "London", tz: "Europe/London", lat: 51.51, lon: -0.13, side: "l" },
  { id: "frankfurt", name: "Frankfurt", tz: "Europe/Berlin", lat: 50.11, lon: 8.68, side: "r" },
  { id: "johannesburg", name: "Johannesburg", tz: "Africa/Johannesburg", lat: -26.2, lon: 28.05, side: "l" },
  { id: "mombasa", name: "Mombasa", tz: "Africa/Nairobi", lat: -4.04, lon: 39.67, side: "r" },
  { id: "mumbai", name: "Mumbai", tz: "Asia/Kolkata", lat: 19.08, lon: 72.88, side: "l" },
  { id: "singapore", name: "Singapore", tz: "Asia/Singapore", lat: 1.35, lon: 103.82, side: "l" },
  { id: "tokyo", name: "Tokyo", tz: "Asia/Tokyo", lat: 35.68, lon: 139.69, side: "r" },
  { id: "sydney", name: "Sydney", tz: "Australia/Sydney", lat: -33.87, lon: 151.21, side: "l" },
] as const;

export type City = (typeof cities)[number];
