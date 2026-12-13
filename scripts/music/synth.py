"""
DukaanSathi background music: a small synthesizer (numpy + scipy).

Every sound here is made from code (oscillators, plucked-string models, filtered noise): no recordings,
samples or loops from anyone else. The tracks built with it (tracks.py) are original compositions made for
DukaanSathi, so shops can use them in their posts and ads without a third-party copyright owner.
"""

from __future__ import annotations

import re
from collections import defaultdict

import numpy as np
from scipy.ndimage import maximum_filter1d
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100
TAU = 2 * np.pi

# ---------------------------------------------------------------------------------------------------------
# Pitch helpers
# ---------------------------------------------------------------------------------------------------------
_NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7,
         'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}


def m(name: str) -> int:
    """'F#4' -> MIDI number."""
    found = re.fullmatch(r'([A-G][#b]?)(-?\d)', name)
    if not found:
        raise ValueError(name)
    return 12 * (int(found.group(2)) + 1) + _NOTE[found.group(1)]


def ms(names: str) -> list[int]:
    return [m(x) for x in names.split()]


def hz(midi):
    return 440.0 * 2 ** ((np.asarray(midi, dtype=float) - 69) / 12)


def mel(text: str, start: float = 0.0, vel: float = 0.8):
    """Melody notation: 'A5/1 D6/.5 r/.5 C6/2!' = note/beats; r = rest; ! = accent; ~ = slur into the next note."""
    out = []
    at = start
    for token in text.split():
        name, dur = token.split('/')
        accent = dur.endswith('!') or name.endswith('!')
        slur = dur.endswith('~')
        dur = float(dur.rstrip('!~'))
        name = name.rstrip('!')
        if name != 'r':
            out.append({'beat': at, 'midi': m(name), 'dur': dur, 'vel': min(1.0, vel * (1.2 if accent else 1.0)), 'slur': slur})
        at += dur
    return out


def shift(notes, beats=0.0, semis=0):
    return [{**n, 'beat': n['beat'] + beats, 'midi': n['midi'] + semis} for n in notes]


# ---------------------------------------------------------------------------------------------------------
# Basic tools
# ---------------------------------------------------------------------------------------------------------
def ns(seconds: float) -> int:
    return max(1, int(round(seconds * SR)))


def tvec(n: int):
    return np.arange(n) / SR


def lp(x, fc, order=2):
    return sosfilt(butter(order, min(fc, SR * 0.45), 'low', fs=SR, output='sos'), x, axis=-1)


def hp(x, fc, order=2):
    return sosfilt(butter(order, max(fc, 10), 'high', fs=SR, output='sos'), x, axis=-1)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, min(hi, SR * 0.45)], 'band', fs=SR, output='sos'), x, axis=-1)


def peq(x, fc, gain_db, q=0.9):
    """RBJ peaking EQ."""
    a = 10 ** (gain_db / 40)
    w = TAU * fc / SR
    alpha = np.sin(w) / (2 * q)
    b = [1 + alpha * a, -2 * np.cos(w), 1 - alpha * a]
    den = [1 + alpha / a, -2 * np.cos(w), 1 - alpha / a]
    return lfilter(np.array(b) / den[0], np.array(den) / den[0], x, axis=-1)


def shelf_hi(x, fc, gain_db):
    a = 10 ** (gain_db / 40)
    w = TAU * fc / SR
    alpha = np.sin(w) / 2 * np.sqrt(2)
    cw = np.cos(w)
    b0 = a * ((a + 1) + (a - 1) * cw + 2 * np.sqrt(a) * alpha)
    b1 = -2 * a * ((a - 1) + (a + 1) * cw)
    b2 = a * ((a + 1) + (a - 1) * cw - 2 * np.sqrt(a) * alpha)
    a0 = (a + 1) - (a - 1) * cw + 2 * np.sqrt(a) * alpha
    a1 = 2 * ((a - 1) - (a + 1) * cw)
    a2 = (a + 1) - (a - 1) * cw - 2 * np.sqrt(a) * alpha
    return lfilter(np.array([b0, b1, b2]) / a0, np.array([a0, a1, a2]) / a0, x, axis=-1)


def adsr(n, a, d, s, r, gate):
    """Attack/decay/sustain, held for `gate` seconds, then an exponential release lasting about `r`."""
    t = tvec(n)
    pre = np.interp(t, [0, max(a, 1e-4), max(a, 1e-4) + d], [0, 1, s], right=s)
    held = float(np.interp(gate, [0, max(a, 1e-4), max(a, 1e-4) + d], [0, 1, s], right=s))
    rel = held * np.exp(-np.clip(t - gate, 0, None) / max(r / 4, 1e-3))
    return np.where(t < gate, pre, rel)


def declick(x, attack=0.002, release=0.01):
    n = x.shape[-1]
    env = np.ones(n)
    a = min(n, ns(attack))
    r = min(n, ns(release))
    env[:a] = np.linspace(0, 1, a)
    env[n - r:] *= np.linspace(1, 0, r)
    return x * env


def noise(n, rng):
    return rng.standard_normal(n)


# ---------------------------------------------------------------------------------------------------------
# Oscillators
# ---------------------------------------------------------------------------------------------------------
_TABLES: dict = {}
_TL = 4096


def _table(kind: str, k: int):
    key = (kind, k)
    if key not in _TABLES:
        ph = np.arange(_TL) / _TL
        h = np.arange(1, k + 1)
        if kind == 'saw':
            amps = 1.0 / h
        elif kind == 'square':
            amps = np.where(h % 2 == 1, 1.0 / h, 0.0)
        elif kind == 'tri':
            amps = np.where(h % 2 == 1, ((-1.0) ** ((h - 1) // 2)) / h ** 2, 0.0)
        elif kind == 'reed':  # harmonium-like: strong odd + some even harmonics, rolled off
            amps = (1.0 / h ** 0.9) * np.where(h % 2 == 1, 1.0, 0.55)
        else:
            raise ValueError(kind)
        table = (amps[:, None] * np.sin(TAU * h[:, None] * ph[None, :])).sum(0)
        table /= np.max(np.abs(table))
        _TABLES[key] = np.append(table, table[0])
    return _TABLES[key]


def osc(freq, n, kind='saw', phase=0.0):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,)) if np.ndim(freq) == 0 else np.asarray(freq, dtype=float)[:n]
    k = int(max(1, min(160, SR * 0.42 / max(float(np.max(f)), 1.0))))
    ph = (phase + np.cumsum(f) / SR) % 1.0
    return np.interp(ph * _TL, np.arange(_TL + 1), _table(kind, k))


def sine(freq, n, phase=0.0):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,)) if np.ndim(freq) == 0 else np.asarray(freq, dtype=float)[:n]
    return np.sin(TAU * (phase + np.cumsum(f) / SR))


# ---------------------------------------------------------------------------------------------------------
# Plucked strings (Karplus-Strong with fractional tuning)
# ---------------------------------------------------------------------------------------------------------
def ks(freq, seconds, t60=1.5, bright=0.6, pos=0.18, rng=None, excite='noise', stretch=0.5):
    rng = rng or np.random.default_rng(0)
    p = SR / freq
    n_del = int(np.floor(p - 0.5 - 0.15))
    d = p - n_del - 0.5
    c = (1 - d) / (1 + d)
    g = 0.001 ** (1.0 / (t60 * freq))
    n = ns(seconds)
    exc = rng.uniform(-1, 1, n_del) if excite == 'noise' else np.hanning(max(3, n_del // 3))
    if excite != 'noise':
        exc = np.pad(exc, (0, max(0, n_del - exc.size)))[:n_del] + rng.uniform(-0.25, 0.25, n_del)
    # Brightness: low-pass the excitation (soft finger = dark, pick or hammer = bright).
    exc = lp(np.pad(exc, (0, 64)), 700 + bright ** 1.5 * 8500, 2)[:n_del] if n_del > 8 else exc
    k = max(1, int(n_del * pos))
    exc = exc - np.roll(exc, k) * 0.9
    exc -= exc.mean()
    x = np.zeros(n)
    x[:n_del] = exc[:min(n_del, n)]
    s = stretch
    # loop: g * z^-N * ((1-s) + s z^-1) * allpass(c)
    a = np.zeros(n_del + 3)
    a[0] = 1
    a[1] = c
    a[n_del] -= g * (1 - s) * c
    a[n_del + 1] -= g * ((1 - s) + s * c)
    a[n_del + 2] -= g * s
    y = lfilter([1, c], a, x)
    peak = np.max(np.abs(y[: ns(0.05)])) or 1.0
    return declick(y / peak, 0.0005, 0.02)


def string_pluck(midi, seconds, kind='guitar', vel=0.8, rng=None):
    rng = rng or np.random.default_rng(int(midi * 7))
    f = float(hz(midi))
    if kind == 'guitar':
        y = ks(f, seconds, t60=3.6 if f < 300 else 2.6, bright=0.3 + 0.25 * vel, pos=0.16, rng=rng)
        y = peq(y, 110, 3, 1.2)
        y = lp(peq(y, 2500, -3, 0.8), 5000, 4)
    elif kind == 'nylon':
        y = ks(f, seconds, t60=1.8, bright=0.22 + 0.2 * vel, pos=0.2, rng=rng)
        y = lp(y, 4500)
    elif kind == 'uke':
        y = ks(f, seconds, t60=1.3, bright=0.4 + 0.25 * vel, pos=0.22, rng=rng)
        y = lp(peq(y, 400, 3, 1.0), 5500, 4)
    elif kind == 'santoor':
        a = ks(f * 2 ** (2.5 / 1200), seconds, t60=1.9, bright=0.92, pos=0.12, rng=rng, excite='hammer')
        b = ks(f * 2 ** (-2.5 / 1200), seconds, t60=1.7, bright=0.88, pos=0.12, rng=rng, excite='hammer')
        y = 0.5 * (a + b)
        y = peq(y, 3000, 2, 0.8)
    elif kind == 'tumbi':
        y = ks(f, seconds, t60=0.45, bright=1.0, pos=0.08, rng=rng)
        y = np.tanh(2.2 * y) / np.tanh(2.2)
        y = lp(hp(peq(y, 1800, 4, 1.2), 250), 6000, 4)
    elif kind == 'tuntune':
        y = ks(f, seconds, t60=0.7, bright=0.85, pos=0.1, rng=rng)
        y = np.tanh(1.5 * y) / np.tanh(1.5)
        y = lp(bp(y, 180, 6000), 5000, 4)
    elif kind == 'sitar':
        y = ks(f, seconds, t60=2.4, bright=0.95, pos=0.07, rng=rng)
        buzz = hp(np.tanh(4 * y), 2500) * 0.25
        y = y + buzz
    elif kind == 'kalimba':
        t = tvec(ns(seconds))
        y = np.sin(TAU * f * t) * np.exp(-t / 0.9) + 0.35 * np.sin(TAU * f * 5.95 * t) * np.exp(-t / 0.05) \
            + 0.15 * np.sin(TAU * f * 3.01 * t) * np.exp(-t / 0.2)
        y = declick(y, 0.001)
    elif kind == 'bass':
        y = ks(f, seconds, t60=1.4, bright=0.25, pos=0.25, rng=rng)
        y = lp(y, 900)
    elif kind == 'pizz':
        y = ks(f, seconds, t60=0.5, bright=0.35, pos=0.3, rng=rng)
        y = lp(y, 2500)
    else:
        raise ValueError(kind)
    return y * (0.35 + 0.65 * vel)


# ---------------------------------------------------------------------------------------------------------
# Keys, bells, pads, bass
# ---------------------------------------------------------------------------------------------------------
def epiano(midi, dur, vel=0.75):
    f = float(hz(midi))
    n = ns(dur + 1.0)
    t = tvec(n)
    index = (0.5 + 1.6 * vel) * np.exp(-t / 0.5) + 0.25
    car = np.sin(TAU * f * t + index * np.sin(TAU * f * t))
    y = car
    if f * 7 < 14000:
        y = y + np.sin(TAU * f * 7.0 * t) * np.exp(-t / 0.05) * 0.10 * vel
    env = np.exp(-t / (2.4 if f < 300 else 1.6)) * np.where(t > dur, np.exp(-(t - dur) / 0.1), 1.0)
    return declick(y * env * (0.3 + 0.7 * vel), 0.002)


def piano(midi, dur, vel=0.7, rng=None):
    rng = rng or np.random.default_rng(int(midi))
    f = float(hz(midi))
    length = min(dur + 0.6, 6.0)
    n = ns(length)
    t = tvec(n)
    b = 0.00035
    y = np.zeros(n)
    base_tau = 4.0 * (220 / f) ** 0.45
    for k in range(1, 14):
        fk = f * k * np.sqrt(1 + b * k * k)
        if fk > 15000:
            break
        amp = (1.0 / k ** 1.2) * (0.5 + vel) ** (k * 0.12) * (1.0 if k < 4 else 0.8)
        tau = base_tau / (1 + 0.35 * (k - 1))
        beat = 0.25 * fk / 440
        ph = rng.random() * TAU
        part = np.sin(TAU * fk * t + ph) + np.sin(TAU * (fk + beat) * t + ph * 1.3)
        y += 0.5 * amp * part * (0.7 * np.exp(-t / (tau * 0.25)) + 0.3 * np.exp(-t / tau))
    hammer = lp(noise(n, rng), 3000) * np.exp(-t / 0.006) * 0.15 * vel
    y += hammer
    y *= np.where(t > dur, np.exp(-(t - dur) / 0.09), 1.0)
    return declick(y * (0.25 + 0.75 * vel) * 0.55, 0.001)


def fm_bell(midi, seconds=3.0, ratio=3.5, index=2.0, decay=1.4, vel=0.7):
    f = float(hz(midi))
    n = ns(seconds)
    t = tvec(n)
    i_env = index * np.exp(-t / (decay * 0.35))
    y = np.sin(TAU * f * t + i_env * np.sin(TAU * f * ratio * t)) * np.exp(-t / decay)
    return declick(y * vel, 0.001)


def glock(midi, vel=0.7):
    f = float(hz(midi))
    n = ns(2.0)
    t = tvec(n)
    y = np.sin(TAU * f * t) * np.exp(-t / 0.9) + 0.3 * np.sin(TAU * f * 2.76 * t) * np.exp(-t / 0.3) \
        + 0.12 * np.sin(TAU * f * 5.40 * t) * np.exp(-t / 0.12)
    return declick(y * vel * 0.6, 0.0007)


def temple_bell(midi, vel=0.6):
    f = float(hz(midi))
    n = ns(5.0)
    t = tvec(n)
    parts = [(0.5, 0.9, 4.0), (1.0, 1.0, 3.2), (1.19, 0.6, 2.5), (1.56, 0.5, 2.0), (2.0, 0.35, 1.5), (2.51, 0.25, 1.0), (3.01, 0.15, 0.7)]
    y = np.zeros(n)
    for r, a, d in parts:
        y += a * np.sin(TAU * f * r * t + r) * np.exp(-t / d) * (1 + 0.15 * np.sin(TAU * 0.9 * r * t))
    return declick(y * vel * 0.35, 0.001)


def pad(notes, dur, attack=0.6, release=1.2, cutoff=1800, voices=5, detune=14, kind='saw', rng=None, vel=0.6):
    """Detuned-oscillator chord pad, stereo."""
    rng = rng or np.random.default_rng(len(notes))
    n = ns(dur + release)
    out = np.zeros((2, n))
    for midi in notes:
        f = float(hz(midi))
        for v in range(voices):
            spread = (v - (voices - 1) / 2) / max(1, (voices - 1) / 2)
            fv = f * 2 ** (detune * spread / 1200)
            x = osc(fv, n, kind, phase=rng.random())
            pan = spread * 0.75
            out[0] += x * np.cos((pan + 1) * np.pi / 4)
            out[1] += x * np.sin((pan + 1) * np.pi / 4)
    out = lp(out, cutoff, 2)
    out = hp(out, 90)
    env = adsr(n, attack, 0.3, 0.85, release, dur)
    return out * env * vel / (len(notes) * voices) * 2.2


def supersaw_pluck(notes, dur, vel=0.8, decay=0.28, rng=None, bright_hz=7000, dark_hz=800):
    rng = rng or np.random.default_rng(len(notes) + 3)
    n = ns(dur + 0.4)
    t = tvec(n)
    out = np.zeros((2, n))
    for midi in notes:
        f = float(hz(midi))
        for v in range(5):
            spread = (v - 2) / 2
            x = osc(f * 2 ** (12 * spread / 1200), n, 'saw', phase=rng.random())
            pan = spread * 0.8
            out[0] += x * np.cos((pan + 1) * np.pi / 4)
            out[1] += x * np.sin((pan + 1) * np.pi / 4)
    bright = lp(out, bright_hz)
    dark = lp(out, dark_hz)
    y = dark + (bright - dark) * np.exp(-t / (decay * 0.5))
    env = np.exp(-t / decay) * np.where(t > dur, np.exp(-(t - dur) / 0.05), 1.0)
    return declick(y * env * vel / (len(notes) * 5) * 2.4, 0.001)


def chord_stab(notes, dur, vel=0.8, rng=None):
    rng = rng or np.random.default_rng(len(notes) + 9)
    n = ns(dur + 0.25)
    out = np.zeros((2, n))
    for midi in notes:
        f = float(hz(midi))
        for v, cents in enumerate((-8, 0, 8)):
            x = osc(f * 2 ** (cents / 1200), n, 'saw', phase=rng.random()) * 0.6 + osc(f * 2 ** (cents / 1200), n, 'square', phase=rng.random()) * 0.4
            pan = (v - 1) * 0.6
            out[0] += x * np.cos((pan + 1) * np.pi / 4)
            out[1] += x * np.sin((pan + 1) * np.pi / 4)
    out = lp(out, 2600)
    env = adsr(n, 0.004, 0.12, 0.6, 0.12, dur)
    return out * env * vel / (len(notes) * 3) * 2.0


def bass(midi, dur, kind='sub', vel=0.8):
    f = float(hz(midi))
    n = ns(dur + 0.15)
    t = tvec(n)
    if kind == 'sub':
        y = np.sin(TAU * f * t) + 0.18 * np.sin(TAU * 2 * f * t) + 0.06 * np.sin(TAU * 3 * f * t)
        y = np.tanh(1.2 * y)
        env = adsr(n, 0.006, 0.2, 0.85, 0.08, dur)
    elif kind == 'saw':
        x = osc(f, n, 'saw') * 0.5 + np.sin(TAU * f * t)
        bright = lp(x, 1400)
        dark = lp(x, 260)
        y = dark + (bright - dark) * np.exp(-t / 0.08)
        env = adsr(n, 0.004, 0.25, 0.75, 0.06, dur)
    elif kind == 'reese':
        x = osc(f * 1.003, n, 'saw') + osc(f * 0.997, n, 'saw') + 1.2 * np.sin(TAU * f * t)
        y = lp(x, 700)
        env = adsr(n, 0.005, 0.2, 0.8, 0.05, dur)
    elif kind == 'upright':
        y = np.sin(TAU * f * t) + 0.35 * np.sin(TAU * 2 * f * t) * np.exp(-t / 0.25) + 0.1 * np.sin(TAU * 3 * f * t) * np.exp(-t / 0.12)
        thump = lp(np.random.default_rng(midi).standard_normal(n), 300) * np.exp(-t / 0.015) * 0.3
        y = y + thump
        env = np.exp(-t / 0.9) * np.where(t > dur, np.exp(-(t - dur) / 0.05), 1.0)
    else:
        raise ValueError(kind)
    return declick(y * env * vel * 0.6, 0.002)


# ---------------------------------------------------------------------------------------------------------
# Continuous melodic voices (bansuri, whistle, harmonium lead): glides (meend) and vibrato
# ---------------------------------------------------------------------------------------------------------
def voice_line(notes, spb, total_n, timbre='bansuri', rng=None, vib_depth=None, vib_rate=None, glide=0.07):
    """Renders a whole melodic line as one continuous voice. notes: dicts with beat, midi, dur, vel, slur."""
    rng = rng or np.random.default_rng(11)
    if not notes:
        return np.zeros(total_n)
    notes = sorted(notes, key=lambda x: x['beat'])
    pitch = np.full(total_n, float(notes[0]['midi']))
    amp = np.zeros(total_n)
    vib = np.zeros(total_n)
    t_all = tvec(total_n)
    vd = vib_depth if vib_depth is not None else {'bansuri': 0.16, 'whistle': 0.22, 'harmonium': 0.0, 'shehnai': 0.3}[timbre]
    vr = vib_rate if vib_rate is not None else {'bansuri': 5.2, 'whistle': 6.0, 'harmonium': 0.0, 'shehnai': 5.6}[timbre]
    attack = {'bansuri': 0.045, 'whistle': 0.03, 'harmonium': 0.035, 'shehnai': 0.03}[timbre]
    prev_end = -1
    for i, note in enumerate(notes):
        s = ns(note['beat'] * spb)
        e = min(total_n, ns((note['beat'] + note['dur']) * spb))
        if s >= total_n:
            break
        nxt = notes[i + 1] if i + 1 < len(notes) else None
        legato_in = abs(s - prev_end) < ns(0.03) and i > 0 and notes[i - 1].get('slur', False)
        # Pitch: hold this note; glide into it from the previous note when slurred.
        pitch[s:] = note['midi']
        if legato_in:
            g = min(ns(glide), max(1, (e - s) // 2))
            prev = notes[i - 1]['midi']
            w = np.linspace(0, 1, g)
            w = w * w * (3 - 2 * w)
            pitch[s:s + g] = prev + (note['midi'] - prev) * w
        seg = e - s
        a = np.full(seg, note['vel'])
        if not legato_in:
            k = min(seg, ns(attack))
            a[:k] *= np.linspace(0, 1, k) ** 1.5
        slur_out = note.get('slur', False) and nxt is not None and abs(ns(nxt['beat'] * spb) - e) < ns(0.03)
        if not slur_out:
            k = min(seg, ns(0.09))
            a[seg - k:] *= np.linspace(1, 0, k) ** 1.2
        amp[s:e] = a
        # Vibrato grows after the first quarter second of a long note.
        if vd > 0 and seg > ns(0.3):
            tt = tvec(seg)
            ramp = np.clip((tt - 0.22) / 0.35, 0, 1)
            vib[s:e] = vd * ramp * np.sin(TAU * vr * tt + rng.random() * TAU)
        prev_end = e
    amp = lp(amp, 40, 1)
    amp = np.clip(amp, 0, None)
    f = hz(pitch + vib + 0.04 * np.sin(TAU * 0.3 * t_all))
    active = np.nonzero(amp > 1e-4)[0]
    out = np.zeros(total_n)
    if active.size == 0:
        return out
    lo, hi = max(0, active[0] - 10), min(total_n, active[-1] + ns(0.5))
    fs = f[lo:hi]
    a = amp[lo:hi]
    n = hi - lo
    ph = TAU * np.cumsum(fs) / SR
    if timbre == 'bansuri':
        tone = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.07 * np.sin(3 * ph) + 0.03 * np.sin(4 * ph)
        breath = bp(noise(n, rng), 1500, 7000) * 0.05 + bp(noise(n, rng), 300, 1200) * 0.03
        y = (tone + breath * (1 + 2 * np.abs(np.gradient(a)) * SR * 0.02)) * a
        y = lp(y, 6500)
    elif timbre == 'whistle':
        tone = np.sin(ph) + 0.03 * np.sin(2 * ph)
        y = (tone + bp(noise(n, rng), 2000, 6000) * 0.02) * a
    elif timbre == 'harmonium':
        x = osc(fs, n, 'reed') + 0.8 * osc(fs * 2 ** (4 / 1200), n, 'reed', 0.3) + 0.4 * osc(fs * 2, n, 'reed', 0.6)
        x = lp(x, 3800)
        x = peq(x, 1200, 4, 1.0)
        y = x * a * (1 + 0.04 * np.sin(TAU * 0.4 * tvec(n))) * 0.45
    elif timbre == 'shehnai':
        x = osc(fs, n, 'saw') * 0.7 + osc(fs, n, 'square') * 0.3
        x = peq(peq(x, 1150, 9, 2.0), 2600, 6, 2.0)
        x = bp(x, 400, 5500)
        y = x * a * 0.35
    else:
        raise ValueError(timbre)
    out[lo:hi] = y
    return out


# ---------------------------------------------------------------------------------------------------------
# Drums and Indian percussion
# ---------------------------------------------------------------------------------------------------------
def kick(rng, tone=48, decay=0.32, punch=1.0, click=0.25):
    n = ns(decay * 3)
    t = tvec(n)
    f = tone + 115 * punch * np.exp(-t / 0.028) + 40 * np.exp(-t / 0.005)
    body = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / decay)
    cl = hp(noise(n, rng) * np.exp(-t / 0.002), 1800) * click
    return np.tanh(1.5 * (body + cl)) / np.tanh(1.5)


def snare(rng, tone=190, decay=0.15, snappy=0.75):
    n = ns(0.55)
    t = tvec(n)
    body = (np.sin(TAU * tone * t) + 0.45 * np.sin(TAU * tone * 1.84 * t)) * np.exp(-t / 0.06) * 0.6
    nz = bp(noise(n, rng), 1600, 9500) * np.exp(-t / decay) * snappy
    return declick(0.8 * (body + nz), 0.0005)


def clap(rng, decay=0.16):
    n = ns(0.5)
    t = tvec(n)
    nz = bp(noise(n, rng), 900, 5000)
    env = np.zeros(n)
    for off in (0.0, 0.010, 0.021):
        env += np.where(t >= off, np.exp(-np.clip(t - off, 0, None) / 0.0055), 0)
    env += np.where(t >= 0.03, 0.75 * np.exp(-np.clip(t - 0.03, 0, None) / decay), 0)
    return nz * env * 0.9


def hat(rng, open_=False, decay=None):
    n = ns(0.7 if open_ else 0.15)
    t = tvec(n)
    metal = np.zeros(n)
    for fr in (263, 400, 421, 474, 587, 845):
        metal += np.sign(np.sin(TAU * fr * 2.6 * t + rng.random() * TAU))
    x = 0.5 * metal / 6 + 0.6 * noise(n, rng)
    x = hp(x, 7200, 2)
    return x * np.exp(-t / (decay or (0.2 if open_ else 0.03))) * 0.55


def shaker(rng, decay=0.05, vel=0.6):
    n = ns(0.18)
    t = tvec(n)
    env = (1 - np.exp(-t / 0.007)) * np.exp(-t / decay)
    return bp(noise(n, rng), 4500, 12000) * env * vel * 1.1


def rim(rng):
    n = ns(0.12)
    t = tvec(n)
    y = np.sin(TAU * 1700 * t) * np.exp(-t / 0.012) + bp(noise(n, rng), 2000, 6000) * np.exp(-t / 0.006) * 0.6
    return y * 0.5


def tabla_dayan(rng, f0, bol='na', vel=0.8):
    n = ns(1.2)
    t = tvec(n)
    glide = f0 * (1 + 0.015 * np.exp(-t / 0.015))
    ph = TAU * np.cumsum(glide) / SR
    if bol == 'na':
        amps, decs = [0.45, 1.0, 0.55, 0.35, 0.2, 0.1], [0.22, 0.55, 0.35, 0.25, 0.16, 0.1]
    elif bol == 'tin':
        amps, decs = [1.0, 0.45, 0.25, 0.12, 0.06, 0.03], [0.5, 0.32, 0.2, 0.14, 0.1, 0.07]
    elif bol in ('ti', 'te', 'ta'):
        amps, decs = [0.6, 0.5, 0.35, 0.2, 0.1, 0.05], [0.05, 0.045, 0.035, 0.03, 0.02, 0.015]
    else:
        raise ValueError(bol)
    y = np.zeros(n)
    for k, (a, d) in enumerate(zip(amps, decs), start=1):
        y += a * np.sin(k * ph + rng.random()) * np.exp(-t / d)
    slap = bp(noise(n, rng), 2200, 8000) * np.exp(-t / 0.004) * 0.35
    return declick((y * 0.45 + slap) * vel, 0.0003)


def tabla_bayan(rng, bol='ge', vel=0.8, f=78):
    n = ns(1.0)
    t = tvec(n)
    if bol == 'ge':
        fr = f * (1 + 0.22 * (1 - np.exp(-t / 0.12)))
        y = np.sin(TAU * np.cumsum(fr) / SR) * np.exp(-t / 0.45) + 0.25 * np.sin(2 * TAU * np.cumsum(fr) / SR) * np.exp(-t / 0.2)
        y = y + lp(noise(n, rng), 500) * np.exp(-t / 0.01) * 0.4
    else:  # ke / ka: a flat, damped slap
        y = lp(noise(n, rng), 380) * np.exp(-t / 0.025) * 1.6 + np.sin(TAU * 72 * t) * np.exp(-t / 0.035)
    return declick(np.tanh(y * 1.2) * vel * 0.8, 0.0003)


def tabla(rng, bol, sa_hz, vel=0.8):
    """Common tabla bols as dayan/bayan combinations."""
    parts = {
        'dha': [('d', 'na'), ('b', 'ge')], 'dhin': [('d', 'tin'), ('b', 'ge')], 'dhi': [('d', 'tin'), ('b', 'ge')],
        'na': [('d', 'na')], 'ta': [('d', 'na')], 'tin': [('d', 'tin')], 'tun': [('d', 'tin')],
        'ti': [('d', 'ti')], 'te': [('d', 'te')], 'ge': [('b', 'ge')], 'ke': [('b', 'ke')], 'ka': [('b', 'ke')],
    }[bol]
    out = np.zeros(ns(1.2))
    for side, b in parts:
        x = tabla_dayan(rng, sa_hz, b, vel) if side == 'd' else tabla_bayan(rng, b, vel * 0.9)
        out[: x.size] += x
    return out


def dhol(rng, side='bass', vel=0.9):
    n = ns(0.9)
    t = tvec(n)
    if side == 'bass':
        f = 60 + 95 * np.exp(-t / 0.022)
        body = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.36)
        skin = lp(noise(n, rng), 700) * np.exp(-t / 0.04) * 0.45
        y = np.tanh(1.4 * (body + skin))
    else:  # tilli: the thin stick on the treble head
        crack = bp(noise(n, rng), 1300, 7000) * np.exp(-t / 0.03)
        tone = np.sin(TAU * 430 * t) * np.exp(-t / 0.045) * 0.55 + np.sin(TAU * 710 * t) * np.exp(-t / 0.03) * 0.3
        y = crack * 0.9 + tone
    return declick(y * vel, 0.0003)


def dholak(rng, side='bass', vel=0.8):
    n = ns(0.7)
    t = tvec(n)
    if side == 'bass':
        f = 92 + 45 * np.exp(-t / 0.02)
        y = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.26) + lp(noise(n, rng), 600) * np.exp(-t / 0.02) * 0.3
        y = np.tanh(1.3 * y)
    elif side == 'treble':
        y = np.sin(TAU * 540 * t) * np.exp(-t / 0.05) * 0.6 + np.sin(TAU * 880 * t) * np.exp(-t / 0.03) * 0.3 \
            + bp(noise(n, rng), 1500, 7000) * np.exp(-t / 0.012) * 0.7
    else:  # muted slap
        y = bp(noise(n, rng), 800, 5000) * np.exp(-t / 0.01) + np.sin(TAU * 400 * t) * np.exp(-t / 0.012) * 0.4
    return declick(y * vel * 0.85, 0.0003)


def manjira(rng, open_=True, vel=0.6):
    n = ns(2.0 if open_ else 0.15)
    t = tvec(n)
    y = np.zeros(n)
    for r, a, d in ((1.0, 1.0, 1.1), (2.76, 0.6, 0.8), (5.40, 0.4, 0.5), (8.93, 0.25, 0.35), (13.3, 0.15, 0.25)):
        dd = d if open_ else 0.03
        y += a * np.sin(TAU * 1750 * r * t + rng.random() * TAU) * np.exp(-t / dd)
    y += hp(noise(n, rng), 6000) * np.exp(-t / 0.01) * 0.5
    y = np.where(np.isfinite(y), y, 0)
    return declick(hp(y, 1200) * vel * 0.18, 0.0003)


def ghungroo(rng, vel=0.5):
    n = ns(0.25)
    t = tvec(n)
    y = np.zeros(n)
    for _ in range(14):
        off = rng.uniform(0, 0.025)
        fr = rng.uniform(5000, 9500)
        y += np.where(t >= off, np.sin(TAU * fr * (t - off)) * np.exp(-np.clip(t - off, 0, None) / 0.03), 0)
    return hp(y, 3000) * vel * 0.06


def tanpura(midi, seconds, rng=None, vel=0.5):
    """One tanpura pluck: harmonics with a slowly moving bright band (the jawari 'bloom')."""
    rng = rng or np.random.default_rng(midi)
    f = float(hz(midi))
    n = ns(seconds)
    t = tvec(n)
    y = np.zeros(n)
    centre = 3 + 13 * (1 - np.exp(-t / 1.2))
    for k in range(1, 26):
        if f * k > 9000:
            break
        bloom = np.exp(-((k - centre) / 3.0) ** 2)
        amp = (1.0 / k ** 0.8) * (0.35 + 1.3 * bloom)
        y += amp * np.sin(TAU * f * k * t * (1 + 0.0004 * rng.standard_normal()) + rng.random() * TAU)
    env = (1 - np.exp(-t / 0.01)) * np.exp(-t / 3.5)
    return declick(y * env * vel * 0.08, 0.002, 0.3)


def riser(seconds, rng, up=True):
    n = ns(seconds)
    t = tvec(n)
    x = noise(n, rng)
    lo_ = hp(x, 300)
    hi_ = hp(x, 5000)
    w = (t / seconds) if up else 1 - t / seconds
    y = lo_ * (1 - w) + hi_ * w
    sweep = np.sin(TAU * np.cumsum(200 + 1800 * w ** 2) / SR) * 0.15
    return (y * 0.3 + sweep) * (w ** 2 if up else (1 - t / seconds) ** 2)


def impact(rng):
    k = kick(rng, tone=40, decay=0.6, punch=1.3)
    n = ns(2.0)
    t = tvec(n)
    nz = lp(noise(n, rng), 3000) * np.exp(-t / 0.35) * 0.4
    out = np.zeros(n)
    out[: k.size] += k
    return out + nz


def vinyl(seconds, rng):
    n = ns(seconds)
    y = lp(noise(n, rng), 3500) * 0.004
    pops = np.zeros(n)
    idx = rng.integers(0, n, int(seconds * 7))
    pops[idx] = rng.uniform(-1, 1, idx.size) * rng.uniform(0.05, 0.4, idx.size)
    y += bp(pops, 800, 6000) * 0.5
    return y


# ---------------------------------------------------------------------------------------------------------
# Effects
# ---------------------------------------------------------------------------------------------------------
def make_ir(rng, rt60=2.0, pre=0.02, damp=5000):
    n = ns(rt60 * 1.2)
    t = tvec(n)
    out = np.zeros((2, n + ns(pre)))
    for ch in range(2):
        nz = rng.standard_normal(n)
        bright, dark = lp(nz, damp), lp(nz, damp * 0.25)
        w = np.exp(-t / (rt60 * 0.22))
        x = (bright * w + dark * (1 - w)) * np.exp(-6.9 * t / rt60)
        x *= 1 - np.exp(-t / 0.004)
        for d, a in ((0.007, 0.5), (0.013, 0.35), (0.021, 0.3), (0.029, 0.22), (0.037, 0.15)):
            i = ns(d + 0.002 * ch)
            if i < n:
                x[i] += a * (1 if (ch + int(d * 1000)) % 2 else -1)
        out[ch, ns(pre):] = x
    out /= np.sqrt((out ** 2).sum() / 2)
    return out


def convolve(x, ir):
    n = x.shape[-1]
    return np.stack([fftconvolve(x[c], ir[c])[:n] for c in range(2)])


def pingpong(x, delay_s, feedback=0.4, repeats=6, tone=3500):
    n = x.shape[-1]
    mono = x.mean(0)
    out = np.zeros((2, n))
    d = ns(delay_s)
    src = lp(mono, tone)
    for k in range(1, repeats + 1):
        off = d * k
        if off >= n:
            break
        ch = k % 2
        out[ch, off:] += src[: n - off] * feedback ** k
        src = lp(src, tone * 0.9) if k % 2 == 0 else src
    return out


def mod_delay(x, base_ms=8.0, depth_ms=2.0, rate=0.6, phase=0.0):
    n = x.shape[-1]
    t = tvec(n)
    d = (base_ms + depth_ms * np.sin(TAU * rate * t + phase)) / 1000 * SR
    idx = np.arange(n) - d
    return np.interp(idx, np.arange(n), x, left=0.0)


def chorus(x, mix=0.5, rate=0.5, depth=2.5):
    mono = x if x.ndim == 1 else x.mean(0)
    left = mod_delay(mono, 9, depth, rate, 0)
    right = mod_delay(mono, 11, depth, rate * 1.1, 1.7)
    dry = np.stack([mono, mono]) if x.ndim == 1 else x
    return dry * (1 - mix * 0.5) + np.stack([left, right]) * mix


def tape_wow(x, depth_ms=1.2, rate=0.45):
    return np.stack([mod_delay(x[c], 12, depth_ms, rate, 0.2 * c) for c in range(x.shape[0])])


def duck_env(n, hits_s, depth=0.6, release=0.18, attack=0.004):
    g = np.ones(n)
    t = tvec(n)
    for h in hits_s:
        s = ns(h)
        if s >= n:
            continue
        seg = t[: n - s]
        dip = depth * np.exp(-seg / release) * (1 - np.exp(-seg / attack) * 0.0)
        a = min(n - s, ns(attack))
        dip[:a] *= np.linspace(0, 1, a)
        g[s:] = np.minimum(g[s:], 1 - dip)
    return g


def to_stereo(x, pan=0.0):
    if x.ndim == 2:
        return x
    th = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)]) * np.sqrt(2)


# ---------------------------------------------------------------------------------------------------------
# Song: buses, placement, mixing, mastering
# ---------------------------------------------------------------------------------------------------------
class Song:
    def __init__(self, bpm, bars, beats_per_bar=4, seed=1, swing=0.0, tail=2.5):
        self.bpm = bpm
        self.spb = 60.0 / bpm
        self.bpb = beats_per_bar
        self.bars = bars
        self.length = bars * beats_per_bar * self.spb
        self.n = ns(self.length + tail)
        self.rng = np.random.default_rng(seed)
        self.swing = swing
        self.buses = defaultdict(lambda: np.zeros((2, self.n)))

    def sec(self, beat):
        # Swing pushes every second 16th later by `swing` of a 16th.
        if self.swing:
            q = beat * 4
            if abs(q - round(q)) < 1e-6 and int(round(q)) % 2 == 1:
                beat = beat + self.swing * 0.25
        return beat * self.spb

    def put(self, bus, x, beat, gain=1.0, pan=0.0, human=0.004, at_sec=None):
        start_s = at_sec if at_sec is not None else self.sec(beat)
        start_s += self.rng.normal(0, human) if human else 0
        start = max(0, ns(start_s))
        if start >= self.n:
            return
        st = to_stereo(np.asarray(x, dtype=float), pan) * gain
        end = min(self.n, start + st.shape[-1])
        self.buses[bus][:, start:end] += st[:, : end - start]

    def bar(self, b):
        return b * self.bpb

    def grid(self, pattern, bar, steps_per_beat=4):
        """'X..x..o.' -> [(beat, vel)] for one bar; X=1.0 x=0.75 o=0.45."""
        out = []
        for i, ch in enumerate(pattern.replace(' ', '')):
            if ch in 'Xxo':
                out.append((self.bar(bar) + i / steps_per_beat, {'X': 1.0, 'x': 0.75, 'o': 0.45}[ch]))
        return out

    def render(self, fx: dict, hall_rt=2.4, room_rt=0.7, hall_level=1.0, room_level=1.0, master_db=-15.5):
        out = np.zeros((2, self.n))
        hall = np.zeros((2, self.n))
        room = np.zeros((2, self.n))
        delay_in = np.zeros((2, self.n))
        for name, buf in self.buses.items():
            cfg = fx.get(name, {})
            x = buf
            if 'fn' in cfg:
                x = cfg['fn'](x)
            g = cfg.get('gain', 1.0)
            out += x * g
            hall += x * g * cfg.get('hall', 0.0)
            room += x * g * cfg.get('room', 0.0)
            delay_in += x * g * cfg.get('delay', 0.0)
        if np.any(delay_in):
            d = pingpong(delay_in, self.spb * 0.75, 0.38)
            out += d
            hall += d * 0.3
        rng = np.random.default_rng(99)
        if np.any(hall):
            out += convolve(hp(hall, 180), make_ir(rng, hall_rt, 0.025, 5500)) * 0.35 * hall_level
        if np.any(room):
            out += convolve(hp(room, 150), make_ir(rng, room_rt, 0.008, 7000)) * 0.35 * room_level
        return master(out, self.length, target_db=master_db)


def loudness_db(x):
    """Rough loudness: RMS of a K-weighting-like filtered mid channel, in dB."""
    mid = x.mean(0)
    k = shelf_hi(hp(mid, 100, 2), 1500, 4)
    blocks = k[: k.size // 4410 * 4410].reshape(-1, 4410)
    rms = np.sqrt((blocks ** 2).mean(1))
    rms = rms[rms > 10 ** (-50 / 20)]  # gate silence
    return 20 * np.log10(np.sqrt((rms ** 2).mean()) + 1e-12)


def master(x, length_s, target_db=-15.5, ceiling=0.84):
    x = hp(x, 28, 2)
    x = x - x.mean(axis=1, keepdims=True)
    # Glue compression on the mid level (slow, 2:1 above -18 dB).
    mid = np.abs(x).max(0)
    env = lfilter([1 - np.exp(-1 / (0.08 * SR))], [1, -np.exp(-1 / (0.08 * SR))], mid)
    env_db = 20 * np.log10(env + 1e-9)
    thr = -18 + (20 * np.log10(np.max(env) + 1e-9))
    over = np.clip(env_db - thr, 0, None)
    gain = 10 ** (-(over * 0.5) / 20)
    x = x * gain
    x *= 10 ** ((target_db - loudness_db(x)) / 20)
    # Look-ahead peak limiter.
    peak = maximum_filter1d(np.abs(x).max(0), size=ns(0.006))
    g = np.minimum(1.0, ceiling / np.maximum(peak, 1e-9))
    g = -maximum_filter1d(-g, size=ns(0.006))
    g = lfilter([1 - np.exp(-1 / (0.002 * SR))], [1, -np.exp(-1 / (0.002 * SR))], g)
    g = np.minimum(g, ceiling / np.maximum(np.abs(x).max(0), 1e-9))
    x = x * g
    # Length: the song plus a short natural tail, faded.
    end = min(x.shape[-1], ns(length_s + 1.8))
    x = x[:, :end]
    fade = ns(1.8)
    x[:, -fade:] *= np.linspace(1, 0, fade) ** 2
    x[:, : ns(0.004)] *= np.linspace(0, 1, ns(0.004))
    return np.clip(x, -ceiling, ceiling)
