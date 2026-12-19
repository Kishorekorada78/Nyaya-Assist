"""Install the pinned, Telugu-only ONNX weights. No remote code execution."""
import hashlib
import shutil
from pathlib import Path
from urllib.request import urlopen

REVISION = "2ac405dd8149db2f0fe3ee5354163e85a15f09af"
BASE = f"https://huggingface.co/trysem/indicconformer-120m-onnx/resolve/{REVISION}/te/"
DEST = Path(__file__).resolve().parents[1] / ".venv" / "indic-te"
FILES = {
    "vocab.json": "69fb197067f139f7961e70fed986274f366c7d1c26f777aada635f6237b75d43",
    "model.onnx": "5111ab6228bc42abbf62d92c37574bbf5f3c3a39f15426131792e4f61f7171e5",
}


def checksum(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


if __name__ == "__main__":
    DEST.mkdir(parents=True, exist_ok=True)
    for name, expected in FILES.items():
        target = DEST / name
        if not target.exists() or checksum(target) != expected:
            part = target.with_suffix(".part")
            with urlopen(BASE + name, timeout=120) as response, part.open("wb") as output:
                shutil.copyfileobj(response, output, 1024 * 1024)
            if checksum(part) != expected:
                raise RuntimeError(f"Unexpected checksum for {name}")
            part.replace(target)
        print("Verified", name)
