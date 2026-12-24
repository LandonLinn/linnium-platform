// Stands in for the payment processor's card fields in mock mode. The number
// stays in the browser: only the brand, last 4 digits and expiry are kept.

export type CardInput = { number: string; expiry: string };

const digits = (text: string) => text.replace(/\D/g, "");

const brands: [RegExp, string][] = [
  [/^4/, "Visa"],
  [/^(5|2)/, "Mastercard"],
  [/^3[47]/, "Amex"],
  [/^6/, "Discover"],
];

/** The check digit every real card number has. */
function hasValidCheckDigit(number: string) {
  const sum = [...number].reverse().reduce((total, digit, index) => {
    const value = Number(digit) * (index % 2 ? 2 : 1);
    return total + (value > 9 ? value - 9 : value);
  }, 0);
  return sum % 10 === 0;
}

export function isCardNumber(text: string) {
  const number = digits(text);
  return (
    number.length >= 13 && number.length <= 19 && hasValidCheckDigit(number)
  );
}

export const formatCardNumber = (text: string) =>
  digits(text)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");

export function formatExpiry(text: string) {
  const value = digits(text).slice(0, 4);
  return value.length > 2 ? `${value.slice(0, 2)} / ${value.slice(2)}` : value;
}

/** "01 / 29" to month and year, or null when it is wrong or in the past. */
export function readExpiry(text: string, now: string) {
  const value = digits(text);
  const month = Number(value.slice(0, 2));
  const year = 2000 + Number(value.slice(2));
  if (value.length !== 4 || month < 1 || month > 12) return null;
  return Date.UTC(year, month, 1) > Date.parse(now) ? { month, year } : null;
}

export function mockCardToken({ number, expiry }: CardInput, now: string) {
  const value = digits(number);
  const brand = brands.find(([start]) => start.test(value))?.[1] ?? "Card";
  const date = readExpiry(expiry, now);
  if (!date) throw new Error("The expiry was not checked first.");
  return {
    brand,
    last4: value.slice(-4),
    token: `pm_mock_${brand}_${value.slice(-4)}_${date.month}_${date.year}`,
  };
}
