"""Restore missing public documents and OCR models. Never overwrite a changed source."""
import hashlib,json,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'legal'
(root/'states').mkdir(exist_ok=True)
for key,spec in json.loads((root/'snapshot.json').read_text()).items():
    path=root/(key if key.startswith('states/') else key+'.pdf')
    data=path.read_bytes() if path.exists() else subprocess.check_output(
        ['curl.exe','--proto','=https','-fsSL','--retry','2',spec['url']])
    if hashlib.sha256(data).hexdigest().upper()!=spec['sha256']:
        raise ValueError('Changed source requires review: '+key)
    if not path.exists():path.write_bytes(data)
    print('Verified',key)
