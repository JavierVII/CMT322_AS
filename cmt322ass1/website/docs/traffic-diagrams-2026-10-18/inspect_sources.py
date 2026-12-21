"""Inspect legitimately obtained local traffic PDFs; no network or inferred geometry.

Place TAxxxxx.pdf files in sources/ and run this script. It preserves the original
bytes, renders bilingual map pages, and records PDF metadata for manual review.
Rendered map pixels do not establish georeferencing or real-time validity.
"""
from pathlib import Path
import hashlib
import json
import pymupdf

ROOT = Path(__file__).resolve().parent
records = json.loads((ROOT / 'control-points.json').read_text(encoding='utf-8'))['records']
results = []
for record in records:
    notice_id = record['noticeId']
    source = ROOT / 'sources' / (notice_id + '.pdf')
    if not source.is_file():
        results.append({'noticeId': notice_id, 'status': 'missing-local-original', 'renderedPages': []})
        continue
    raw = source.read_bytes()
    if not raw.startswith(b'%PDF'):
        results.append({'noticeId': notice_id, 'status': 'invalid-pdf', 'renderedPages': []})
        continue
    doc = pymupdf.open(source)
    result = {'noticeId': notice_id, 'status': 'rendered-awaiting-visual-review',
              'sha256': hashlib.sha256(raw).hexdigest(), 'pageCount': len(doc), 'renderedPages': []}
    for page_number in record['knownMapPages']:
        if page_number > len(doc):
            continue
        page = doc[page_number - 1]
        png_name = f'{notice_id}-page-{page_number:02d}.png'
        text_name = f'{notice_id}-page-{page_number:02d}.txt'
        page.get_pixmap(matrix=pymupdf.Matrix(2, 2)).save(ROOT / 'sources' / png_name)
        (ROOT / 'sources' / text_name).write_text(page.get_text(), encoding='utf-8')
        result['renderedPages'].append({'page': page_number, 'png': png_name, 'text': text_name,
                                       'pdfRect': list(page.rect), 'rotation': page.rotation})
    results.append(result)
(ROOT / 'local-inspection.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
print(json.dumps([{'noticeId': r['noticeId'], 'status': r['status']} for r in results], indent=2))
