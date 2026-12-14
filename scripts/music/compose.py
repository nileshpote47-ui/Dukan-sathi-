#!/usr/bin/env python3
"""
Renders DukaanSathi's background music to MP3 (public/music/<id>.v1.mp3) and prints each track's length and level.

    python3 scripts/music/compose.py [track-id ...]

Needs numpy, scipy and ffmpeg (libmp3lame). The output is deterministic for a given numpy/scipy version.
"""

import json
import os
import subprocess
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import SR, loudness_db  # noqa: E402
from tracks import TRACKS  # noqa: E402

VERSION = 'v1'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'music')


def encode(audio: np.ndarray, path: str):
    data = np.ascontiguousarray(audio.T.astype('<f4')).tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', path],
                   input=data, check=True)


def main(ids):
    os.makedirs(OUT, exist_ok=True)
    report = {}
    for track_id in ids:
        started = time.time()
        audio = TRACKS[track_id]()
        path = os.path.join(OUT, f'{track_id}.{VERSION}.mp3')
        encode(audio, path)
        report[track_id] = {
            'seconds': round(audio.shape[1] / SR, 2),
            'peak': round(float(np.abs(audio).max()), 3),
            'loudness_db': round(float(loudness_db(audio)), 1),
            'bytes': os.path.getsize(path),
            'render_s': round(time.time() - started, 1),
        }
        print(track_id, json.dumps(report[track_id]), flush=True)


if __name__ == '__main__':
    main(sys.argv[1:] or list(TRACKS))
