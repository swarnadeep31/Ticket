import { describe, it, expect, vi } from 'vitest';
import { buildIcs, downloadIcs } from './calendar';

describe('buildIcs', () => {
  const ics = buildIcs({
    uid: 'booking-11@stubs',
    title: 'Rock Night, live; loud',
    location: 'Madison Arena',
    startsAt: '2030-03-01T19:00:00.000Z',
    description: 'Ticket STB-7KQ2-M9XD\n2 tickets',
    now: new Date('2030-01-01T10:00:00.000Z'),
  });

  it('produces a single VEVENT with UTC times and a default two-hour duration', () => {
    expect(ics).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('UID:booking-11@stubs\r\n');
    expect(ics).toContain('DTSTAMP:20300101T100000Z\r\n');
    expect(ics).toContain('DTSTART:20300301T190000Z\r\n');
    expect(ics).toContain('DTEND:20300301T210000Z\r\n');
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
  });

  it('escapes commas, semicolons and newlines as RFC 5545 requires', () => {
    expect(ics).toContain('SUMMARY:Rock Night\\, live\; loud\r\n');
    expect(ics).toContain('DESCRIPTION:Ticket STB-7KQ2-M9XD\\n2 tickets\r\n');
  });
});

describe('downloadIcs', () => {
  it('downloads the calendar file through a temporary link', () => {
    const createObjectURL = vi.fn(() => 'blob:ics');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadIcs('rock.ics', 'BEGIN:VCALENDAR');

    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:ics');
    expect(document.querySelector('a[download]')).toBeNull();
  });
});
