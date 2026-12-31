#!/usr/bin/env python3
"""
Build site/data.json from the "History by Day" .docx source files.

Usage:
  python3 scripts/build_data.py

By default reads .docx files from ./source/ (falls back to a legacy /tmp extract
path if source/ is missing). Writes ./site/data.json.
"""
import json, re, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT / 'source'
FALLBACK_SRC = Path('/tmp/opencode/history_by_day_extract/History by Day')
OUT = ROOT / 'docs' / 'data.json'

MONTHS = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December'
]
MONTH_INDEX = {m: i + 1 for i, m in enumerate(MONTHS)}

# Matches "January 1", "February 29" etc as a standalone day heading
DAY_RE = re.compile(r'^(%s)\s+(\d{1,2})\s*$' % '|'.join(MONTHS))
# Year line like "1972:" or " 1991: ..."
YEAR_RE = re.compile(r'^\s*(\d{4})\s*:\s*(.*)$')


def extract_docx_text(path: Path) -> str:
    with zipfile.ZipFile(path) as z:
        xml = z.read('word/document.xml').decode('utf-8', errors='ignore')
    xml = xml.replace('</w:p>', '\n').replace('</w:tr>', '\n').replace('<w:tab/>', '\t')
    text = re.sub(r'<[^>]+>', '', xml)
    text = (text.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')
                .replace('&quot;', '"').replace('&#39;', "'").replace('&apos;', "'").replace('\xa0', ' '))
    lines = [l.rstrip() for l in text.splitlines()]
    cleaned = []
    blank = 0
    for l in lines:
        if l.strip() == '':
            blank += 1
            if blank <= 1:
                cleaned.append('')
        else:
            blank = 0
            cleaned.append(l)
    return '\n'.join(cleaned).strip()


def parse_text(text: str, source: str):
    lines = text.splitlines()
    # locate day headings
    headings = []  # (line_index, month, day)
    for i, line in enumerate(lines):
        m = DAY_RE.match(line.strip())
        if m:
            headings.append((i, m.group(1), int(m.group(2))))
    days = []
    for idx, (line_i, month, day) in enumerate(headings):
        start = line_i + 1
        end = headings[idx + 1][0] if idx + 1 < len(headings) else len(lines)
        block = lines[start:end]
        # trim leading/trailing blanks
        while block and not block[0].strip():
            block.pop(0)
        while block and not block[-1].strip():
            block.pop()

        # find first year marker
        first_year_idx = None
        for j, l in enumerate(block):
            if YEAR_RE.match(l):
                first_year_idx = j
                break
        if first_year_idx is None:
            # whole block is a note
            note = '\n'.join(block).strip()
            days.append({
                'month': month, 'day': day, 'month_num': MONTH_INDEX[month],
                'key': f"{MONTH_INDEX[month]:02d}-{day:02d}",
                'note': note, 'entries': [], 'source': source
            })
            continue

        day_note_lines = block[:first_year_idx]
        rest = block[first_year_idx:]
        entries = []
        current = None  # {'year': int, 'lines': []}

        def flush():
            nonlocal current
            if current is not None:
                body = '\n'.join(current['lines']).strip()
                entries.append({'year': current['year'], 'text': body})
                current = None

        for l in rest:
            ym = YEAR_RE.match(l)
            if ym:
                flush()
                year = int(ym.group(1))
                inline = ym.group(2).strip()
                current = {'year': year, 'lines': ([inline] if inline else [])}
            else:
                if current is None:
                    # stray line before any year after detection; treat as note
                    day_note_lines.append(l)
                else:
                    current['lines'].append(l)
        flush()

        # clean note
        note = '\n'.join(day_note_lines).strip()
        note_lines = [l for l in note.splitlines() if l.strip() and l.strip() != month]
        note = '\n'.join(note_lines).strip()

        days.append({
            'month': month,
            'day': day,
            'month_num': MONTH_INDEX[month],
            'key': f"{MONTH_INDEX[month]:02d}-{day:02d}",
            'note': note,
            'entries': entries,
            'source': source,
        })
    return days


def main():
    src_dir = SRC_DIR if SRC_DIR.exists() else FALLBACK_SRC
    sources = sorted(src_dir.glob('*.docx'))
    if not sources:
        raise SystemExit(f'No .docx files found in {SRC_DIR} or {FALLBACK_SRC}')

    all_days = []
    for p in sources:
        text = extract_docx_text(p)
        parsed = parse_text(text, p.name)
        print(f'{p.name}: {len(parsed)} day blocks')
        all_days.extend(parsed)

    # merge by key (in case duplicates across files)
    merged = {}
    for d in all_days:
        k = d['key']
        if k not in merged:
            merged[k] = {
                'key': k,
                'month': d['month'],
                'month_num': d['month_num'],
                'day': d['day'],
                'note': d['note'],
                'entries': list(d['entries']),
                'sources': [d['source']],
            }
        else:
            m = merged[k]
            if d['note'] and not m['note']:
                m['note'] = d['note']
            elif d['note'] and d['note'] not in m['note']:
                m['note'] = (m['note'] + '\n\n' + d['note']).strip()
            # avoid duplicate entries (same year+text)
            seen = {(e['year'], e['text']) for e in m['entries']}
            for e in d['entries']:
                if (e['year'], e['text']) not in seen:
                    m['entries'].append(e)
                    seen.add((e['year'], e['text']))
            if d['source'] not in m['sources']:
                m['sources'].append(d['source'])

    # sort entries within each day chronologically
    days_list = []
    for k in sorted(merged.keys()):
        d = merged[k]
        d['entries'].sort(key=lambda e: (e['year'], e['text']))
        days_list.append(d)

    out = {
        'title': 'History by Day',
        'generated_from': [p.name for p in sources],
        'days': days_list,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Wrote {OUT} ({len(days_list)} days, {sum(len(d["entries"]) for d in days_list)} entries)')


if __name__ == '__main__':
    main()
