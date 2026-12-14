"""Build the sample datasets the new-import page offers, one per importable task type, into public/samples/.

    python3 -I scripts/samples/build-samples.py <three_butterflies_for_training.zip> public/samples

Standard library only, seeded, so a rerun writes the same files. The layouts follow core-backend's importer (ray-jobs/ray_jobs/sources):
- three_butterflies_for_training.zip: `<class>/<image>`, the folder name is the label.
- three_shapes_for_training.zip: `annotations.json` (COCO: images, annotations with bbox [x, y, width, height], categories) beside `images/`.
- tabular-*.csv: a header row and at least 10 rows; the target is a word for classification and a number for regression.
After replacing files manually, refresh the import previews with
    python3 -I scripts/samples/build-samples.py --listings-only public/samples
"""

import csv
import json
import math
import posixpath
import random
import struct
import sys
import zipfile
import zlib
from pathlib import Path

IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png'}
FIXED_TIME = (2026, 1, 1, 0, 0, 0)  # every member gets one date, so the zip bytes do not change between runs
SEED = 20261211


def member(name: str) -> zipfile.ZipInfo:
    info = zipfile.ZipInfo(name, FIXED_TIME)
    info.external_attr = 0o644 << 16
    return info


def build_classification(source: Path, out: Path) -> None:
    """The instructor's butterfly set without macOS resource forks, shell leftovers and editor swap files."""
    with zipfile.ZipFile(source) as src, zipfile.ZipFile(out, 'w', zipfile.ZIP_STORED) as dst:
        names = sorted(
            n
            for n in src.namelist()
            if not n.startswith('__MACOSX/')
            and not posixpath.basename(n).startswith('.')
            and posixpath.splitext(n)[1].lower() in IMAGE_EXTENSIONS
            and n.count('/') == 1
        )
        for name in names:
            dst.writestr(member(name), src.read(name))  # jpgs are already compressed


def png(width: int, height: int, pixels: bytearray) -> bytes:
    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))

    stride = width * 3
    raw = b''.join(b'\x00' + bytes(pixels[y * stride : (y + 1) * stride]) for y in range(height))
    return (
        b'\x89PNG\r\n\x1a\n'
        + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
        + chunk(b'IDAT', zlib.compress(raw, 9))
        + chunk(b'IEND', b'')
    )


SIZE = 256
CATEGORIES = ['circle', 'square', 'triangle']
PALETTE = [(220, 60, 60), (60, 140, 220), (240, 190, 40), (70, 170, 90), (160, 80, 200)]


def inside(shape: str, x: int, y: int, box: tuple[int, int, int, int]) -> bool:
    bx, by, bw, bh = box
    if shape == 'square':
        return True
    if shape == 'circle':
        r = bw / 2
        return (x + 0.5 - bx - r) ** 2 + (y + 0.5 - by - r) ** 2 <= r * r
    # triangle: apex at the top middle, base along the bottom edge of the box
    t = (y + 0.5 - by) / bh
    half = t * bw / 2
    return abs(x + 0.5 - bx - bw / 2) <= half


def detection_image(rng: random.Random) -> tuple[bytes, list[tuple[str, tuple[int, int, int, int]]]]:
    """A soft two-colour gradient with 1 to 3 shapes that do not overlap; each box is the shape's exact extent."""
    a = [rng.randint(170, 245) for _ in range(3)]
    b = [rng.randint(170, 245) for _ in range(3)]
    angle = rng.random() * math.tau
    dx, dy = math.cos(angle), math.sin(angle)
    pixels = bytearray(SIZE * SIZE * 3)
    for y in range(SIZE):
        for x in range(SIZE):
            t = ((x - SIZE / 2) * dx + (y - SIZE / 2) * dy) / SIZE + 0.5
            t = min(max(t, 0.0), 1.0)
            i = (y * SIZE + x) * 3
            pixels[i : i + 3] = bytes(int(a[c] + (b[c] - a[c]) * t) for c in range(3))
    shapes: list[tuple[str, tuple[int, int, int, int]]] = []
    for _ in range(rng.randint(1, 3)):
        for _attempt in range(50):
            shape = rng.choice(CATEGORIES)
            side = rng.randint(40, 96)
            box = (rng.randint(4, SIZE - side - 4), rng.randint(4, SIZE - side - 4), side, side)
            if all(
                box[0] + box[2] + 6 <= o[0] or o[0] + o[2] + 6 <= box[0] or box[1] + box[3] + 6 <= o[1] or o[1] + o[3] + 6 <= box[1]
                for _, o in shapes
            ):
                break
        else:
            continue
        color = rng.choice(PALETTE)
        bx, by, bw, bh = box
        for y in range(by, by + bh):
            for x in range(bx, bx + bw):
                if inside(shape, x, y, box):
                    i = (y * SIZE + x) * 3
                    pixels[i : i + 3] = bytes(color)
        shapes.append((shape, box))
    return png(SIZE, SIZE, pixels), shapes


def build_detection(out: Path, count: int = 60) -> None:
    rng = random.Random(SEED)
    categories = [{'id': i + 1, 'name': name} for i, name in enumerate(CATEGORIES)]
    category_id = {c['name']: c['id'] for c in categories}
    images, annotations = [], []
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
        for n in range(1, count + 1):
            data, shapes = detection_image(rng)
            file_name = f'images/shapes_{n:03d}.png'
            zf.writestr(member(file_name), data)
            images.append({'id': n, 'file_name': file_name, 'width': SIZE, 'height': SIZE})
            for shape, (x, y, w, h) in shapes:
                annotations.append(
                    {
                        'id': len(annotations) + 1,
                        'image_id': n,
                        'category_id': category_id[shape],
                        'bbox': [x, y, w, h],
                        'area': w * h,
                        'iscrowd': 0,
                    }
                )
        doc = {'images': images, 'annotations': annotations, 'categories': categories}
        zf.writestr(member('annotations.json'), json.dumps(doc, indent=1))


def write_csv(out: Path, header: list[str], rows: list[list[object]]) -> None:
    lines = [','.join(header)] + [','.join(str(v) for v in row) for row in rows]
    out.write_text('\n'.join(lines) + '\n', encoding='utf-8')


def build_tabular_classification(out: Path, per_class: int = 50) -> None:
    """Fruit from its measurements: three classes that overlap a little, so the model has something to learn."""
    rng = random.Random(SEED + 1)
    fruit = {  # weight g, diameter cm, sweetness brix, (mean, spread)
        'apple': ((180, 25), (7.5, 0.6), (13, 1.5)),
        'orange': ((200, 30), (8.0, 0.7), (11, 1.5)),
        'lemon': ((110, 20), (6.0, 0.5), (3, 1.0)),
    }
    rows = []
    for name, ((wm, ws), (dm, ds), (sm, ss)) in fruit.items():
        for _ in range(per_class):
            rows.append([round(rng.gauss(wm, ws)), round(rng.gauss(dm, ds), 1), round(max(rng.gauss(sm, ss), 0.5), 1), name])
    rng.shuffle(rows)
    write_csv(out, ['weight_g', 'diameter_cm', 'sweetness_brix', 'fruit'], rows)


def build_tabular_regression(out: Path, count: int = 200) -> None:
    """House prices from size, rooms, age and distance to the city centre, with noise."""
    rng = random.Random(SEED + 2)
    rows = []
    for _ in range(count):
        area = rng.randint(35, 260)
        bedrooms = max(1, min(6, round(area / 45 + rng.gauss(0, 0.6))))
        age = rng.randint(0, 45)
        distance = round(rng.uniform(0.5, 30), 1)
        price = 900_000 + area * 38_000 + bedrooms * 150_000 - age * 22_000 - distance * 45_000 + rng.gauss(0, 350_000)
        rows.append([area, bedrooms, age, distance, int(max(round(price, -3), 300_000))])
    write_csv(out, ['area_sqm', 'bedrooms', 'age_years', 'distance_km', 'price'], rows)


def directory_listing(name: str, paths: list[str]) -> dict:
    files = []
    folders = {}
    for path in paths:
        first, slash, rest = path.partition('/')
        if slash:
            folders.setdefault(first, []).append(rest)
        else:
            files.append(first)
    return {
        'name': name,
        'files': sorted(files)[:2],
        'fileCount': len(files),
        'folders': [directory_listing(key, folders[key]) for key in sorted(folders)],
    }


def write_listings(out: Path) -> None:
    listings = {}
    for path in sorted(out.iterdir()):
        if path.suffix == '.zip':
            with zipfile.ZipFile(path) as archive:
                names = [name for name in archive.namelist()
                         if not name.endswith('/') and not name.startswith('__MACOSX/')
                         and not any(part.startswith('.') for part in name.split('/'))]
            listings[path.name] = {'kind': 'zip', 'root': directory_listing(path.name, names)}
        elif path.suffix == '.csv':
            with path.open(encoding='utf-8-sig', newline='') as source:
                columns, *rows = csv.reader(source)
            listings[path.name] = {'kind': 'csv', 'columns': columns, 'rows': rows[:3]}
    dest = Path(__file__).resolve().parents[2] / 'src/modules/datasets/sample-listings.json'
    dest.write_text(json.dumps(listings, indent=2) + '\n', encoding='utf-8')


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    source, out = Path(sys.argv[1]), Path(sys.argv[2])
    if sys.argv[1] == "--listings-only":
        write_listings(out)
        return
    out.mkdir(parents=True, exist_ok=True)
    build_classification(source, out / 'three_butterflies_for_training.zip')
    build_detection(out / 'three_shapes_for_training.zip')
    build_tabular_classification(out / 'tabular-classification.csv')
    build_tabular_regression(out / 'tabular-regression.csv')
    write_listings(out)


if __name__ == '__main__':
    main()
