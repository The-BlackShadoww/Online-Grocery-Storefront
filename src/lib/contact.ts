// Delivery contact rules, shared by the checkout form and the orders API.

/** The areas of Dhaka we deliver to. */
export const DHAKA_AREAS = [
  "Badda",
  "Banani",
  "Banasree",
  "Bashundhara R/A",
  "Dhanmondi",
  "Gulshan",
  "Jatrabari",
  "Khilgaon",
  "Lalbagh",
  "Malibagh",
  "Mirpur",
  "Mohakhali",
  "Mohammadpur",
  "Motijheel",
  "Old Dhaka",
  "Rampura",
  "Shyamoli",
  "Tejgaon",
  "Uttara",
  "Wari",
] as const;

/**
 * Tidies a number the way people type it: spaces, dashes and the +88 country
 * code are removed, so "+880 1712-345678" becomes "01712345678".
 */
export function normalizePhone(input: string): string {
  return input.replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, "");
}

/** A Bangladeshi mobile number: 01 and then 9 more digits. */
export function isValidPhone(phone: string): boolean {
  return /^01\d{9}$/.test(phone);
}
