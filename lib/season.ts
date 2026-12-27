/** Reloj del estudio. El año entra a medianoche de Ciudad de México. */
const mexico = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Mexico_City",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function studioSeason(instant = new Date()) {
  const { year, month, day, hour, minute } = Object.fromEntries(
    mexico.formatToParts(instant).map(part => [part.type, Number(part.value)]),
  );
  const arrived = month === 1 && day <= 6;
  const countdown = month === 12 && day >= 26;
  return {
    snow: month === 12 || arrived,
    year: arrived ? year : countdown ? year + 1 : null,
    progress: arrived ? 1 : countdown ? (day - 26 + (hour + minute / 60) / 24) / 6 : 0,
  };
}
