export function isTerminalBooking(status = '') {
  return /\b(complete|completed|delivered|cancelled|canceled|rejected|declined)\b/i.test(status);
}
