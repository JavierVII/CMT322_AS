"""Copy only public runtime files to the already opened Sites checkout, then verify bytes."""
from pathlib import Path
import hashlib
import json
import shutil

root = Path(__file__).resolve().parents[2]
destination = Path('E:/web/sites/mutialine-hub/dist')
files = [root / name for name in ('index.html', 'announcements.html', 'map.html', 'directory.html', 'feedback.html', 'track.html', 'project.html')]
files += [p for p in (root / 'assets').rglob('*') if p.is_file() and p.suffix.lower() != '.md']
records = []
for source in files:
    relative = source.relative_to(root)
    target = destination / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)
    source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
    assert hashlib.sha256(target.read_bytes()).hexdigest() == source_hash, relative
    records.append({'path': relative.as_posix(), 'sha256': source_hash, 'bytes': source.stat().st_size})
(Path(__file__).parent / 'published-files.json').write_text(json.dumps(records, indent=2), encoding='utf-8')
print(f'Copied and verified {len(records)} public runtime files.')
