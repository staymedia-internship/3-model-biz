import { SITE } from "../data/site";

// Splits a booking total into "pay now" and "pay later".
//   option "full"    -> pay everything now
//   option "deposit" -> pay SITE.depositPercent now (rounded to the nearest N100), the rest later
export function splitPayment(total, option) {
  const deposit = Math.round((total * SITE.depositPercent) / 100 / 100) * 100;
  const pay = option === "full" ? total : Math.min(deposit, total);
  return { pay, balance: total - pay, deposit };
}
