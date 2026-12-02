/** Formats a date as "YYYY-MM" using the local timezone. */
export const toMonthKey = (date: Date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
