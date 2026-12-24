// Read the viewer's calendar date, then do arithmetic in UTC so DST cannot
// shorten or lengthen a day. The milestone itself counts as day one.
function elapsedSince(iso, now = new Date()) {
    const [year, month, day] = iso.split('-').map(Number);
    const start = Date.UTC(year, month - 1, day);
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    if (today < start) return { years: 0, months: 0, days: 0, total: 0 };

    // Clamp the anniversary to the last day of shorter months.
    function anniversary(offset) {
        const last = new Date(Date.UTC(year, month + offset, 0)).getUTCDate();
        return Date.UTC(year, month - 1 + offset, Math.min(day, last));
    }

    let elapsed = (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month;
    if (anniversary(elapsed) > today) elapsed--;
    const dayMs = 86_400_000;
    return {
        years: Math.floor(elapsed / 12),
        months: elapsed % 12,
        days: (today - anniversary(elapsed)) / dayMs,
        total: (today - start) / dayMs + 1,
    };
}
