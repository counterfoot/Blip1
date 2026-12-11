// Minimal iCalendar import (Google / Outlook exports) and export for single items.
window.ICS = (function () {
  function unfold(text) { return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, ''); }
  function unesc(v) { return v.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\'); }

  function parseDate(val, params) {
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(val.trim());
    if (!m) return null;
    const [, y, mo, d, h, mi, s, z] = m;
    if (!h) return { t: new Date(+y, mo - 1, +d).getTime(), allDay: true };
    if (z) return { t: Date.UTC(+y, mo - 1, +d, +h, +mi, +(s || 0)), allDay: false };
    // TZID or floating time: treated as the phone's local time.
    return { t: new Date(+y, mo - 1, +d, +h, +mi, +(s || 0)).getTime(), allDay: false };
  }

  function parse(text) {
    const lines = unfold(text).split('\n');
    const out = []; let ev = null;
    for (const line of lines) {
      if (line === 'BEGIN:VEVENT') { ev = { exdates: [] }; continue; }
      if (line === 'END:VEVENT') { if (ev && ev.start) out.push(ev); ev = null; continue; }
      if (!ev) continue;
      const i = line.indexOf(':'); if (i < 0) continue;
      const head = line.slice(0, i), val = line.slice(i + 1);
      const [name, ...ps] = head.split(';');
      const params = Object.fromEntries(ps.map(p => p.split('=')));
      switch (name.toUpperCase()) {
        case 'UID': ev.uid = val; break;
        case 'SUMMARY': ev.title = unesc(val); break;
        case 'LOCATION': ev.loc = unesc(val); break;
        case 'DESCRIPTION': ev.notes = unesc(val).slice(0, 500); break;
        case 'DTSTART': { const d = parseDate(val, params); if (d) { ev.start = d.t; ev.allDay = d.allDay; } break; }
        case 'DTEND': { const d = parseDate(val, params); if (d) ev.end = d.t; break; }
        case 'RRULE': ev.rrule = Object.fromEntries(val.split(';').map(p => p.split('='))); break;
        case 'EXDATE': val.split(',').forEach(v => { const d = parseDate(v, params); if (d) ev.exdates.push(d.t); }); break;
        case 'STATUS': ev.status = val; break;
        case 'RECURRENCE-ID': ev.recId = parseDate(val, params)?.t; break;
      }
    }
    return out.filter(e => e.status !== 'CANCELLED');
  }

  const DAYS = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  // Expand recurring events into occurrences inside [from, to].
  function expand(events, from, to) {
    const res = [];
    const overrides = new Set(events.filter(e => e.recId).map(e => e.uid + '|' + e.recId));
    for (const e of events) {
      const dur = (e.end || e.start) - e.start;
      if (!e.rrule || e.recId) { if (e.start <= to && (e.end || e.start) >= from) res.push({ ...e, occ: e.start }); continue; }
      const r = e.rrule, freq = r.FREQ, iv = +(r.INTERVAL || 1);
      const count = r.COUNT ? +r.COUNT : Infinity;
      const until = r.UNTIL ? parseDate(r.UNTIL, {}).t : Infinity;
      const byday = r.BYDAY ? r.BYDAY.split(',').map(x => DAYS[x.slice(-2)]) : null;
      const base = new Date(e.start); let n = 0, guard = 0;
      const push = (t) => {
        n++;
        if (t > until || n > count) return false;
        if (t + dur >= from && t <= to && !e.exdates.includes(t) && !overrides.has(e.uid + '|' + t)) res.push({ ...e, start: t, end: e.end ? t + dur : null, occ: t });
        return t <= to;
      };
      if (freq === 'WEEKLY' && byday) {
        const wk = new Date(base); wk.setDate(wk.getDate() - wk.getDay());
        outer: while (guard++ < 1500) {
          for (const dd of byday.slice().sort()) {
            const d = new Date(wk); d.setDate(d.getDate() + dd); d.setHours(base.getHours(), base.getMinutes(), base.getSeconds(), 0);
            if (d.getTime() < e.start) continue;
            if (!push(d.getTime())) break outer;
          }
          wk.setDate(wk.getDate() + 7 * iv);
        }
      } else {
        const d = new Date(base);
        while (guard++ < 1500) {
          if (!push(d.getTime())) break;
          if (freq === 'DAILY') d.setDate(d.getDate() + iv);
          else if (freq === 'WEEKLY') d.setDate(d.getDate() + 7 * iv);
          else if (freq === 'MONTHLY') d.setMonth(d.getMonth() + iv);
          else if (freq === 'YEARLY') d.setFullYear(d.getFullYear() + iv);
          else break;
        }
      }
    }
    return res;
  }

  function fmt(t) {
    const d = new Date(t), p = (x) => String(x).padStart(2, '0');
    return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}00Z`;
  }
  const esc = (s) => String(s || '').replace(/[\\,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  function build(item, placeText, remindMin) {
    const start = item.start || item.due, end = item.end || start + 3600e3;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Blip//EN', 'BEGIN:VEVENT',
      'UID:' + item.id + '@blip', 'DTSTAMP:' + fmt(Date.now()), 'DTSTART:' + fmt(start), 'DTEND:' + fmt(end),
      'SUMMARY:' + esc(item.title)];
    if (placeText) lines.push('LOCATION:' + esc(placeText));
    if (item.notes) lines.push('DESCRIPTION:' + esc(item.notes));
    if (remindMin != null) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(item.title), `TRIGGER:-PT${remindMin}M`, 'END:VALARM');
    lines.push('END:VEVENT', 'END:VCALENDAR');
    return lines.join('\r\n');
  }
  return { parse, expand, build };
})();
