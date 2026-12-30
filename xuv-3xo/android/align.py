#!/usr/bin/env python3
"""Repack an APK with 4-byte aligned entry data and append classes.dex."""
import struct
import sys
import zipfile

def main():
    src, dst, dex = sys.argv[1], sys.argv[2], sys.argv[3]
    with zipfile.ZipFile(src, 'r') as zin:
        entries = [(info, zin.read(info.filename)) for info in zin.infolist()]

    with open(dex, 'rb') as f:
        dex_data = f.read()

    # classes.dex first (common convention), then original entries
    entries.insert(0, (None, dex_data))

    with zipfile.ZipFile(dst, 'w', allowZip64=False) as zout:
        fp = zout.fp
        for info, data in entries:
            name = 'classes.dex' if info is None else info.filename
            ctype = zipfile.ZIP_STORED if info is None else info.compress_type
            if name in ('AndroidManifest.xml', 'resources.arsc'):
                ctype = zipfile.ZIP_STORED
            offset = fp.tell()
            pad = (4 - ((offset + 30 + len(name.encode('utf-8'))) % 4)) % 4
            zi = zipfile.ZipInfo(name, date_time=(2026, 12, 29, 0, 0, 0) if info is None else info.date_time)
            zi.compress_type = ctype
            zi.external_attr = (0o644 << 16)
            zi.create_system = 0
            zi.extra = b'\x00' * pad
            zout.writestr(zi, data)

    # Verify alignment by reading local headers
    with open(dst, 'rb') as f:
        raw = f.read()
    pos = 0
    count = 0
    while raw[pos:pos + 4] == b'PK\x03\x04':
        nlen, elen = struct.unpack_from('<HH', raw, pos + 26)
        data_off = pos + 30 + nlen + elen
        assert data_off % 4 == 0, f'Unaligned entry at {pos}'
        clen = struct.unpack_from('<I', raw, pos + 18)[0]
        pos = data_off + clen
        count += 1
    print(f'Aligned {count} entries -> {dst}')

if __name__ == '__main__':
    main()
