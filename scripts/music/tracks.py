"""
DukaanSathi background music: the twelve tracks. Every melody, rhythm and chord pattern here was written for
DukaanSathi; nothing is copied from an existing song.
"""

from __future__ import annotations

from synth import (Song, bass, chord_stab, chorus, clap, dhol, dholak, duck_env, epiano, fm_bell, ghungroo, glock, hat,
                   hz, impact, kick, lp, hp, m, manjira, mel, ms, pad, peq, piano, rim, riser, shaker, shift, snare,
                   string_pluck, supersaw_pluck, tabla, tanpura, tape_wow, temple_bell, vinyl, voice_line)


def plucks(song, bus, notes, kind, gain=1.0, pan=0.0, ring=1.6):
    for nt in notes:
        y = string_pluck(nt['midi'], max(ring, nt['dur'] * song.spb + 0.4), kind, nt['vel'], song.rng)
        song.put(bus, y, nt['beat'], gain, pan)


def line(song, bus, notes, timbre, gain=1.0, pan=0.0, **kw):
    y = voice_line(notes, song.spb, song.n, timbre, song.rng, **kw)
    song.put(bus, y, 0, gain, pan, human=0, at_sec=0.0)


def strum(song, bus, notes, beat, kind='uke', vel=0.7, down=True, gap=0.012, ring=1.2, gain=1.0, pan=0.0):
    order = notes if down else list(reversed(notes))
    for i, midi in enumerate(order):
        y = string_pluck(midi, ring, kind, vel * (1 - 0.06 * i), song.rng)
        song.put(bus, y, beat, gain, pan, human=0.002, at_sec=song.sec(beat) + i * gap)


# =========================================================================================================
# 1. Utsav (festive bhangra-style dhol, tumbi, bansuri) - D, 102 bpm
# =========================================================================================================
def utsav():
    s = Song(102, 27, seed=101, swing=0.12)
    r = s.rng
    chords_a = ['D', 'D', 'C', 'D']
    chords_b = ['G', 'A', 'D', 'D', 'G', 'A', 'C', 'D']
    root = {'D': m('D2'), 'C': m('C2'), 'G': m('G1'), 'A': m('A1')}
    tri = {'D': ms('D4 F#4 A4'), 'C': ms('C4 E4 G4'), 'G': ms('B3 D4 G4'), 'A': ms('C#4 E4 A4')}

    def chord_at(b):
        if 9 <= b <= 16:
            return chords_b[b - 9]
        return chords_a[b % 4]

    for b in range(27):
        last = b == 26
        # Dhol chaal: bass head 3-3-2, treble stick between.
        bass_pat = 'X..x..x.X..x..x.'
        tilli_pat = '..x..x.o..x..x.o' if (b % 4 != 3) else '..x..x.o..xoxxxx'
        if last:
            s.put('drums', dhol(r, 'bass', 1.0), s.bar(b), 1.0)
            s.put('drums', dhol(r, 'treble', 0.9), s.bar(b), 0.8)
            s.put('drums', impact(r), s.bar(b), 0.5)
            break
        quiet = 0.7 if b == 0 else 1.0
        for beat, v in s.grid(bass_pat, b):
            s.put('drums', dhol(r, 'bass', v * quiet), beat, 0.95, -0.05)
        for beat, v in s.grid(tilli_pat, b):
            s.put('drums', dhol(r, 'treble', v * quiet), beat, 0.55, 0.15)
        if b >= 2:
            for beat in (1, 3):
                s.put('drums', clap(r), s.bar(b) + beat, 0.45, 0.1)
            for i in range(8):
                s.put('perc', shaker(r, vel=0.45 if i % 2 else 0.3), s.bar(b) + i * 0.5, 0.5, -0.4)
        if b == 0:
            s.put('fx', riser(s.spb * 4, r), s.bar(0), 0.35)
            continue
        c = chord_at(b)
        # Bass
        for beat, dur, octave in ((0, 1.2, 0), (1.5, 0.4, 0), (2, 1.2, 12), (3.5, 0.4, 0)):
            s.put('bass', bass(root[c] + octave, dur * s.spb, 'saw', 0.85), s.bar(b) + beat, 1.0)
        # Harmonium off-beat stabs
        for beat in (0.5, 1.5, 2.5, 3.5):
            s.put('keys', pad(tri[c], s.spb * 0.3, attack=0.01, release=0.12, cutoff=3200, voices=3, detune=6, kind='reed', rng=r, vel=0.55), s.bar(b) + beat, 0.55, -0.3)

    # Tumbi riff (A sections)
    riff1 = 'A5/.5 D6/.25 D6/.25 C6/.5 A5/.5 G5/.25 A5/.25 r/.5 E5/.25 F#5/.25 G5/.5'
    riff2 = 'A5/.5 D6/.25 D6/.25 C6/.5 A5/.5 G5/.25 F#5/.25 E5/.5 D5/1'
    for b in list(range(1, 9)) + list(range(17, 25)):
        plucks(s, 'tumbi', mel(riff1 if b % 2 else riff2, s.bar(b), 0.8), 'tumbi', 0.6, 0.35, ring=0.6)
    # Bansuri melody (B section)
    melody = ' '.join([
        'B5/1 A5/.5 B5/.5~ D6/1.5 B5/.5', 'C#6/1 B5/.5 A5/.5~ E5/2', 'F#5/.5 G5/.5 A5/1 A5/.5 B5/.5 A5/1',
        'F#5/1 E5/.5 D5/.5 D5/2', 'B5/1 A5/.5 B5/.5 D6/1~ E6/1', 'E6/.5 D6/.5 C#6/1 B5/.5~ A5/1.5',
        'G5/.5 A5/.5 C6/1 B5/.5 A5/.5 G5/1', 'F#5/.5 E5/.5~ D5/3'])
    counter = ' '.join(['A5/2~ F#5/2', 'G5/2~ A5/2', 'G5/2~ E5/2', 'F#5/4'] * 2)
    line(s, 'lead', mel(melody, s.bar(9), 0.85) + mel(counter, s.bar(17), 0.7), 'bansuri', 0.55, -0.1)
    # Santoor fills every two bars in the last section
    for b in range(17, 25, 2):
        plucks(s, 'santoor', mel('D6/.25 C6/.25 A5/.25 G5/.25', s.bar(b + 1) + 3, 0.7), 'santoor', 0.5, 0.25)
    return s.render({
        'drums': {'gain': 0.75, 'room': 0.25}, 'perc': {'gain': 0.6, 'room': 0.2},
        'bass': {'gain': 0.55, 'fn': lambda x: lp(x, 2200)}, 'keys': {'gain': 0.9, 'room': 0.3},
        'tumbi': {'gain': 1.0, 'room': 0.2, 'delay': 0.12}, 'lead': {'gain': 1.1, 'hall': 0.35},
        'santoor': {'gain': 0.7, 'hall': 0.3}, 'fx': {'gain': 0.5, 'hall': 0.4},
    }, hall_rt=2.0, room_rt=0.6)


# =========================================================================================================
# 2. Diwali Roshni (santoor, bells, tabla, bansuri) - C, 90 bpm
# =========================================================================================================
def diwali():
    s = Song(90, 24, seed=202)
    r = s.rng
    sa = float(hz(m('C4')))
    prog_a = ['C', 'Am', 'F', 'G']
    prog_b = ['F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'C']
    roots = {'C': m('C4'), 'Am': m('A3'), 'F': m('F3'), 'G': m('G3'), 'Em': m('E3'), 'Dm': m('D3')}
    minor = {'Am', 'Em', 'Dm'}

    def chord(b):
        return prog_b[b - 10] if 10 <= b <= 17 else prog_a[b % 4]

    keherwa = ['dha', 'ge', 'na', 'ti', 'na', 'ka', 'dhin', 'na']
    for b in range(24):
        c = chord(b)
        rt = roots[c]
        third = 3 if c in minor else 4
        steps = [0, 7, 12, 12 + third, 19, 24, 19, 12 + third, 12, 12 + third, 19, 24, 19, 12 + third, 12, 7]
        for i, st in enumerate(steps):
            v = 0.75 if i % 4 == 0 else 0.5 if i % 2 == 0 else 0.38
            y = string_pluck(rt + st, 1.6, 'santoor', v, r)
            s.put('santoor', y, s.bar(b) + i * 0.25, 0.55, 0.25 if i % 2 else -0.15)
        if b >= 2:
            fill = b % 4 == 3
            bols = keherwa[:6] + (['ti', 'te', 'ka', 'na'] if fill else keherwa[6:])
            pos = [i * 0.5 for i in range(6)] + ([3.0, 3.25, 3.5, 3.75] if fill else [3.0, 3.5])
            for bol, p in zip(bols, pos):
                v = 0.9 if p in (0, 3.0) and bol != 'ka' else 0.6
                s.put('tabla', tabla(r, bol, sa, v), s.bar(b) + p, 0.8, 0.05)
            # Bass and strings
            brt = rt - 12 if rt >= m('C4') else rt
            s.put('bass', bass(brt - 12, s.spb * 1.4, 'sub', 0.8), s.bar(b), 1.0)
            s.put('bass', bass(brt - 12 + 7, s.spb * 0.45, 'sub', 0.6), s.bar(b) + 2, 1.0)
            s.put('bass', bass(brt - 12, s.spb * 1.4, 'sub', 0.7), s.bar(b) + 2.5, 1.0)
            s.put('pad', pad([rt, rt + third, rt + 7, rt + 12], s.spb * 4, attack=0.5, release=1.0, cutoff=1500, rng=r, vel=0.5), s.bar(b), 1.0)
        if b in (0, 2, 10, 18):
            for k, note in enumerate(('C5', 'E5', 'G5')):
                s.put('bells', fm_bell(m(note), 3.5, vel=0.5), s.bar(b) + k * 0.5, 0.45, -0.4 + 0.4 * k)
    lead = ' '.join([
        'A5/1 C6/.5 A5/.5~ G5/1 F5/1', 'G5/1.5 A5/.5 B5/1 D6/1', 'E6/1 D6/.5 C6/.5 B5/1~ G5/1',
        'A5/2 C6/1 E6/1', 'F6/1 E6/.5 D6/.5 C6/1~ A5/1', 'B5/.5 C6/.5 D6/1 Bb5/.5 A5/.5 G5/1',
        'C6/1 G5/.5 E5/.5 G5/2~', 'C6/4'])
    reprise = ' '.join(['E6/1.5 D6/.5 C6/2', 'C6/1 B5/.5 A5/.5~ E5/2', 'F5/1 A5/1 C6/1 A5/1', 'B5/2~ G5/2', 'C6/2 E6/2', 'E6/4'])
    line(s, 'lead', mel(lead, s.bar(10), 0.85) + mel(reprise, s.bar(18), 0.8), 'bansuri', 0.6, -0.1)
    for b in range(18, 24):
        for k in range(3):
            if r.random() < 0.7:
                note = r.choice(ms('C6 D6 E6 G6 A6 C7'))
                s.put('bells', glock(int(note), 0.4), s.bar(b) + r.integers(0, 8) * 0.5, 0.3, r.uniform(-0.6, 0.6))
    return s.render({
        'santoor': {'gain': 0.75, 'hall': 0.3}, 'tabla': {'gain': 0.85, 'room': 0.3}, 'bass': {'gain': 0.7},
        'pad': {'gain': 0.55, 'hall': 0.4}, 'bells': {'gain': 0.7, 'hall': 0.5}, 'lead': {'gain': 0.85, 'hall': 0.4, 'delay': 0.08},
    }, hall_rt=2.6)


# =========================================================================================================
# 3. Shubh Mangal (6/8 dadra: dholak, manjira, harmonium, bansuri) - G
# =========================================================================================================
def mangal():
    s = Song(222, 40, beats_per_bar=6, seed=303)  # a beat is an eighth note
    r = s.rng
    prog = ['G', 'G', 'C', 'D', 'G', 'Em', 'CD', 'G']
    roots = {'G': m('G2'), 'C': m('C3'), 'D': m('D3'), 'Em': m('E2')}
    tri = {'G': ms('G3 B3 D4'), 'C': ms('G3 C4 E4'), 'D': ms('F#3 A3 D4'), 'Em': ms('G3 B3 E4')}
    for b in range(40):
        c = prog[(b - 2) % 8] if b >= 2 else 'G'
        halves = [('C', 0, 3), ('D', 3, 3)] if c == 'CD' else [(c, 0, 6)]
        # Dholak dadra: dha dhi na | dha tin na
        s.put('drums', dholak(r, 'bass', 1.0), s.bar(b), 0.9)
        s.put('drums', dholak(r, 'bass', 0.6), s.bar(b) + 3, 0.9)
        for p, v in ((1, 0.7), (2, 0.55), (4, 0.75), (5, 0.6)):
            s.put('drums', dholak(r, 'treble', v), s.bar(b) + p, 0.6, 0.2)
        if b % 4 == 3:
            s.put('drums', dholak(r, 'slap', 0.6), s.bar(b) + 5.5, 0.5, 0.2)
            s.put('drums', dholak(r, 'bass', 0.5), s.bar(b) + 5, 0.7)
        s.put('perc', manjira(r, True, 0.7), s.bar(b), 0.6, -0.35)
        s.put('perc', manjira(r, False, 0.6), s.bar(b) + 3, 0.6, -0.35)
        for i in range(6):
            s.put('perc', ghungroo(r, 0.6 if i % 3 == 0 else 0.35), s.bar(b) + i, 0.8, 0.45)
        if b < 2:
            continue
        for name, start, length in halves:
            s.put('bass', bass(roots[name], s.spb * length * 0.6, 'upright', 0.85), s.bar(b) + start, 1.0)
            s.put('bass', bass(roots[name] + 7, s.spb * 1.5, 'upright', 0.6), s.bar(b) + start + (3 if length == 6 else 2), 1.0)
            s.put('pad', pad(tri[name], s.spb * length, attack=0.15, release=0.4, cutoff=2600, voices=3, detune=5, kind='reed', rng=r, vel=0.45), s.bar(b) + start, 1.0)
    mel_a = ' '.join(['D5/2 G5/1 B5/2 A5/1', 'G5/3 D5/3', 'E5/2 G5/1 C6/2 B5/1', 'A5/3 F#5/2 E5/1',
                      'D5/2 G5/1 B5/2 D6/1', 'E6/2 D6/1 B5/3', 'C6/2 B5/1 A5/2 F#5/1', 'G5/6'])
    mel_b = ' '.join(['B5/1 C6/1 D6/1 D6/2 B5/1', 'D6/1 E6/1 D6/1 B5/3', 'C6/1 D6/1 E6/1 E6/2 C6/1', 'D6/1 C6/1 B5/1 A5/3',
                      'B5/1 C6/1 D6/1 G6/2 D6/1', 'E6/1 D6/1 B5/1~ G5/3', 'A5/1 B5/1 C6/1 D6/1 C6/1 A5/1', 'G5/6'])
    ending = ' '.join(['D5/2 G5/1 B5/2 A5/1', 'G5/3 D5/3', 'E5/2 G5/1 C6/2 B5/1', 'A5/3 F#5/2 E5/1', 'D5/2 G5/1 B5/2 A5/1', 'G5/6'])
    harm = mel(mel_a, s.bar(2), 0.8) + mel(mel_a, s.bar(18), 0.8) + mel(ending, s.bar(34), 0.8)
    flute = mel(mel_b, s.bar(10), 0.85) + mel(mel_b, s.bar(26), 0.85) + mel(mel_a, s.bar(18), 0.55)
    line(s, 'lead', harm, 'harmonium', 0.55, -0.15)
    line(s, 'lead2', flute, 'bansuri', 0.5, 0.15)
    return s.render({
        'drums': {'gain': 0.9, 'room': 0.3}, 'perc': {'gain': 0.7, 'room': 0.3}, 'bass': {'gain': 0.65},
        'pad': {'gain': 0.45, 'room': 0.3}, 'lead': {'gain': 0.8, 'room': 0.35, 'hall': 0.15}, 'lead2': {'gain': 0.8, 'hall': 0.4},
    }, hall_rt=2.2, room_rt=0.8)


# =========================================================================================================
# 4. Bhakti Shanti (calm devotional: tanpura, bansuri in raga Yaman, soft tabla, bells) - Sa = D, 66 bpm
# =========================================================================================================
def bhakti():
    s = Song(66, 17, seed=404)
    r = s.rng
    sa = float(hz(m('D4')))
    # Tanpura drone all through: Pa Sa Sa Sa(low), two instruments offset.
    cycle = [m('A2'), m('D3'), m('D3'), m('D2')]
    step = 0.95
    t = 0.0
    k = 0
    while t < s.length + 1:
        s.put('drone', tanpura(cycle[k % 4], 4.5, r, 0.55), 0, 1.0, -0.35, human=0.01, at_sec=t)
        s.put('drone', tanpura(cycle[(k + 2) % 4], 4.5, r, 0.4), 0, 1.0, 0.35, human=0.01, at_sec=t + step / 2)
        t += step
        k += 1
    # Swarmandal glissando (Yaman scale) at the start and the middle.
    yaman = ms('D4 E4 F#4 G#4 A4 B4 C#5 D5 E5 F#5 G#5 A5 B5 C#6 D6')
    for start in (0.0, s.sec(s.bar(9))):
        for i, note in enumerate(yaman):
            s.put('harp', string_pluck(note, 2.5, 'santoor', 0.45, r), 0, 0.5, -0.6 + i * 0.08, human=0.002, at_sec=start + 0.05 + i * 0.045)
    for bar in (0, 9):
        s.put('bells', temple_bell(m('D4'), 0.6), s.bar(bar), 0.6, 0.0)
    alaap = 'r/1 C#5/1~ D5/2 E5/1~ F#5/2~ E5/1~ D5/2 B4/.5~ C#5/.5~ D5/1 E5/1~ G#5/1~ F#5/1 A5/1~ G#5/.5~ F#5/.5~ E5/1~ D5/2'
    gat = ' '.join(['F#5/1 G#5/.5 A5/.5 B5/1 A5/1', 'G#5/.5 F#5/.5~ E5/1 F#5/2', 'A5/1 B5/.5 C#6/.5 D6/1.5 C#6/.5', 'B5/1 A5/1 G#5/.5 F#5/.5~ E5/1',
                    'D5/1 E5/.5 F#5/.5 A5/2', 'B5/1 C#6/1 D6/1 E6/1', 'D6/.5 C#6/.5 B5/1~ A5/2', 'G#5/.5 A5/.5 F#5/1 E5/.5 F#5/.5 D5/1',
                    'F#5/1 G#5/.5 A5/.5 B5/1 A5/1', 'G#5/.5 F#5/.5~ E5/1 F#5/2', 'A5/1 B5/.5 C#6/.5 D6/1.5 C#6/.5', 'B5/1~ A5/1 F#5/1~ D5/1'])
    line(s, 'lead', mel(alaap, 0, 0.75) + mel(gat, s.bar(5), 0.8), 'bansuri', 0.65, 0.0, vib_depth=0.13, glide=0.11)
    keherwa = [('dha', 0, 0.55), ('ge', 0.5, 0.35), ('na', 1, 0.45), ('ti', 1.5, 0.3), ('na', 2, 0.45), ('ka', 2.5, 0.3), ('dhin', 3, 0.5), ('na', 3.5, 0.4)]
    for b in range(5, 17):
        if b == 16:
            s.put('tabla', tabla(r, 'dha', sa, 0.6), s.bar(b), 0.8)
            break
        for bol, p, v in keherwa:
            s.put('tabla', tabla(r, bol, sa, v), s.bar(b) + p, 0.8, 0.1)
        for i, note in enumerate(ms('D4 A4 D5 A4 D4 A4 E5 A4')):
            s.put('santoor', string_pluck(note, 1.8, 'santoor', 0.4 if i % 2 else 0.5, r), s.bar(b) + i * 0.5, 0.4, 0.3)
    for b in range(5, 17, 2):
        s.put('pad', pad(ms('D2 A2 D3 A3 D4'), s.spb * 8, attack=1.5, release=2.0, cutoff=1100, rng=r, vel=0.55), s.bar(b), 1.0)
    return s.render({
        'drone': {'gain': 0.75, 'hall': 0.25}, 'harp': {'gain': 0.6, 'hall': 0.6}, 'bells': {'gain': 0.6, 'hall': 0.6},
        'lead': {'gain': 0.9, 'hall': 0.55}, 'tabla': {'gain': 0.75, 'room': 0.3, 'hall': 0.15},
        'santoor': {'gain': 0.6, 'hall': 0.45}, 'pad': {'gain': 0.45, 'hall': 0.5},
    }, hall_rt=3.2, master_db=-17.0)


# =========================================================================================================
# 5. Hirva Shivar (village folk: tuntune, dholki, bansuri in Bhupali) - G, 116 bpm
# =========================================================================================================
def shivar():
    s = Song(116, 31, seed=505, swing=0.08)
    r = s.rng
    for b in range(31):
        last = b == 30
        if last:
            s.put('drums', dholak(r, 'bass', 1.0), s.bar(b), 1.0)
            s.put('perc', manjira(r, True, 0.8), s.bar(b), 0.7)
            s.put('tun', string_pluck(m('G4'), 2.0, 'tuntune', 0.9, r), s.bar(b), 0.7)
            break
        # Tuntune: the drone-rhythm string.
        for beat, v in s.grid('X.x.X.xxX.x.X.xo', b):
            note = m('G4') if v > 0.5 else m('D4')
            s.put('tun', string_pluck(note, 0.8, 'tuntune', v, r), beat, 0.55, 0.3)
        if b < 1:
            continue
        for beat, v in s.grid('X..x....X..x..x.', b):
            s.put('drums', dholak(r, 'bass', v), beat, 0.95)
        for beat, v in s.grid('..x.xo.x..x.xo.x' if b % 4 != 3 else '..x.xo.x..xxxxxx', b):
            s.put('drums', dholak(r, 'treble', v * 0.9), beat, 0.55, 0.2)
        for beat in range(4):
            s.put('perc', manjira(r, beat % 2 == 0, 0.6), s.bar(b) + beat, 0.55, -0.35)
        if b >= 9:
            for beat in (1, 3):
                s.put('perc', clap(r), s.bar(b) + beat, 0.4, 0.1)
        if b >= 2:
            for beat, note, dur in ((0, 'G2', 1.2), (1.5, 'D2', 0.4), (2, 'G2', 1.2), (3.5, 'D2', 0.4)):
                s.put('bass', string_pluck(m(note), dur * s.spb + 0.3, 'bass', 0.85, r), s.bar(b) + beat, 1.0)
        if b >= 3 and b % 2 == 1:
            notes = ms('G3 B3 D4') if (b // 2) % 2 == 0 else ms('E3 G3 B3')
            s.put('pad', pad(notes, s.spb * 8, attack=0.3, release=0.8, cutoff=2400, voices=3, detune=5, kind='reed', rng=r, vel=0.35), s.bar(b), 1.0)
    a = ' '.join(['D5/.5 E5/.5 G5/1 A5/.5 G5/.5 E5/1', 'D5/.5 E5/.5 D5/.5 B4/.5 A4/1 G4/1', 'B4/.5 D5/.5 E5/.5 G5/.5 A5/1 B5/1', 'A5/.5 G5/.5 E5/.5 D5/.5~ E5/2'])
    a_end = ' '.join(['D5/.5 E5/.5 G5/1 A5/.5 G5/.5 E5/1', 'D5/.5 E5/.5 D5/.5 B4/.5 A4/1 G4/1', 'B4/.5 D5/.5 E5/.5 G5/.5 A5/.5 B5/.5 D6/1', 'B5/.5 A5/.5 G5/1 G5/2'])
    bb = ' '.join(['D6/1 E6/.5 D6/.5 B5/1 A5/1', 'B5/.5 D6/.5 B5/.5 A5/.5 G5/2', 'E5/.5 G5/.5 A5/.5 B5/.5 D6/1 E6/1', 'D6/.5 B5/.5 A5/.5 G5/.5~ A5/2',
                   'D6/1 E6/.5 D6/.5 B5/1 A5/1', 'B5/.5 D6/.5 B5/.5 A5/.5 G5/2', 'E5/.5 G5/.5 A5/1 B5/.5 A5/.5 G5/1', 'G5/4'])
    notes = mel(a + ' ' + a_end, s.bar(3), 0.85) + mel(bb, s.bar(11), 0.9) + mel(a + ' ' + a_end, s.bar(19), 0.85) \
        + mel(' '.join(bb.split(' ')[:11]) + ' E5/.5 G5/.5 A5/1 B5/.5 A5/.5 G5/1 G5/2', s.bar(27), 0.9)
    line(s, 'lead', notes, 'bansuri', 0.6, -0.1)
    # The tuntune doubles the tune softly in the third section.
    plucks(s, 'tun', shift(mel(a + ' ' + a_end, s.bar(19), 0.55), 0, -12), 'tuntune', 0.35, 0.4, ring=0.7)
    return s.render({
        'drums': {'gain': 0.9, 'room': 0.25}, 'perc': {'gain': 0.65, 'room': 0.25}, 'tun': {'gain': 0.75, 'room': 0.2},
        'bass': {'gain': 0.8}, 'pad': {'gain': 0.45, 'room': 0.3}, 'lead': {'gain': 0.85, 'hall': 0.35, 'delay': 0.06},
    }, hall_rt=2.0)


# =========================================================================================================
# 6. Bazaar Beat (upbeat pop) - A, 118 bpm
# =========================================================================================================
def bazaar():
    s = Song(118, 31, seed=606)
    r = s.rng
    prog = ['A', 'E', 'F#m', 'D']
    roots = {'A': m('A1'), 'E': m('E2'), 'F#m': m('F#1'), 'D': m('D2')}
    voic = {'A': ms('E4 A4 C#5'), 'E': ms('E4 G#4 B4'), 'F#m': ms('F#4 A4 C#5'), 'D': ms('D4 F#4 A4')}
    kicks = []
    for b in range(31):
        c = prog[b % 4]
        breakdown = 17 <= b <= 20
        outro = b == 30
        for beat, v in s.grid('X..X..X.X..X..X.', b):
            cutoff = 2600 if b == 0 else 7000
            y = supersaw_pluck(voic[c], s.spb * 0.4, v * 0.8, 0.22, r, bright_hz=cutoff, dark_hz=700)
            s.put('pluck', y, beat, 0.7)
        if outro:
            s.put('drums', kick(r, 50, 0.4), s.bar(b), 1.0)
            s.put('drums', impact(r), s.bar(b), 0.4)
            s.put('pad', pad(voic['A'] + [m('A3')], s.spb * 4, attack=0.05, release=1.5, cutoff=3000, rng=r, vel=0.5), s.bar(b), 1.0)
            break
        if b == 0:
            s.put('fx', riser(s.spb * 4, r), s.bar(0), 0.4)
            continue
        if not breakdown:
            for beat, v in s.grid('X......xX.x.....', b):
                s.put('drums', kick(r, 52, 0.24), beat, v)
                kicks.append(s.sec(beat))
            for beat in (1, 3):
                s.put('drums', clap(r), s.bar(b) + beat, 0.55, 0.05)
                s.put('drums', snare(r, 200, 0.12, 0.6), s.bar(b) + beat, 0.35)
            for i in range(8):
                open_ = b >= 21 and i % 2 == 1
                s.put('hats', hat(r, open_), s.bar(b) + i * 0.5, 0.45 if i % 2 else 0.3, 0.2)
            for i in range(16):
                s.put('hats', shaker(r, vel=0.4 if i % 2 else 0.25), s.bar(b) + i * 0.25, 0.5, -0.3)
            for i in range(8):
                note = roots[c] + (12 if i % 2 else 0)
                s.put('bass', bass(note, s.spb * 0.42, 'saw', 0.8 if i % 2 == 0 else 0.6), s.bar(b) + i * 0.5, 1.0)
        else:
            for beat in (1, 3):
                s.put('drums', clap(r), s.bar(b) + beat, 0.4)
            if b == 20:
                s.put('fx', riser(s.spb * 4, r), s.bar(b), 0.4)
                for i in range(8):
                    s.put('drums', snare(r, 210, 0.1, 0.7), s.bar(b) + 2 + i * 0.25, 0.25 + i * 0.05)
        if b >= 9:
            s.put('pad', pad([roots[c] + 24] + voic[c], s.spb * 4, attack=0.3, release=0.6, cutoff=2200, rng=r, vel=0.45), s.bar(b), 1.0)
        if b == 21:
            s.put('fx', impact(r), s.bar(b), 0.35)
    hook = ['C#6/.75 B5/.75 A5/.5 B5/1 E5/1', 'G#5/.5 A5/.5 B5/.75 C#6/.75 B5/1.5', 'C#6/.75 B5/.75 A5/.5 C#6/1 E6/1', 'D6/.75 C#6/.75 B5/.5 A5/2']
    hook2 = hook[:3] + ['D6/.75 C#6/.75 B5/.5 B5/1 C#6/1']
    for start in (9, 21):
        notes = mel(' '.join(hook2 + hook), s.bar(start), 0.85)
        for nt in notes:
            y = supersaw_pluck([nt['midi']], nt['dur'] * s.spb, nt['vel'], 0.4, r, bright_hz=8000, dark_hz=1500)
            s.put('lead', y, nt['beat'], 0.9)
    pump = duck_env(s.n, kicks, 0.45, 0.16)
    return s.render({
        'drums': {'gain': 0.7, 'room': 0.12, 'fn': lambda x: hp(x, 35)}, 'hats': {'gain': 0.6}, 'bass': {'gain': 0.42, 'fn': lambda x: hp(x, 38) * pump},
        'pluck': {'gain': 1.0, 'room': 0.2, 'fn': lambda x: x * (0.6 + 0.4 * pump)}, 'pad': {'gain': 0.75, 'hall': 0.3, 'fn': lambda x: x * pump},
        'lead': {'gain': 1.05, 'hall': 0.25, 'delay': 0.2}, 'fx': {'gain': 0.6, 'hall': 0.4},
    }, hall_rt=1.8)


# =========================================================================================================
# 7. Sale Dhamaka (big energy for offers) - F# minor, 126 bpm
# =========================================================================================================
def dhamaka():
    s = Song(126, 33, seed=707)
    r = s.rng
    prog = ['F#m', 'D', 'A', 'E']
    roots = {'F#m': m('F#1'), 'D': m('D2'), 'A': m('A1'), 'E': m('E2')}
    voic = {'F#m': ms('F#4 A4 C#5 F#5'), 'D': ms('F#4 A4 D5 F#5'), 'A': ms('E4 A4 C#5 E5'), 'E': ms('E4 G#4 B4 E5')}
    arp = {'F#m': ms('F#5 A5 C#6 A5'), 'D': ms('F#5 A5 D6 A5'), 'A': ms('E5 A5 C#6 A5'), 'E': ms('E5 G#5 B5 G#5')}
    kicks = []
    for b in range(33):
        c = prog[b % 4]
        build = b in (0, 1, 20, 21)
        brk = 18 <= b <= 21
        if b == 32:
            s.put('drums', impact(r), s.bar(b), 0.7)
            s.put('pad', pad(voic['F#m'], s.spb * 3, attack=0.01, release=2.0, cutoff=5000, rng=r, vel=0.6), s.bar(b), 1.0)
            kicks.append(s.sec(s.bar(b)))
            break
        if build:
            first = b in (0, 20)
            hits = [i * (0.5 if first else 0.25) for i in range(8 if first else 16)]
            for i, h in enumerate(hits):
                s.put('roll', snare(r, 220, 0.1, 0.8), s.bar(b) + h, 0.12 + 0.35 * (i / len(hits)) * (0.6 if first else 1.0) + (0 if first else 0.08))
            if first:
                s.put('fx', riser(s.spb * 8, r), s.bar(b), 0.5)
        if b in (2, 22):
            s.put('fx', impact(r), s.bar(b), 0.55)
        if brk or b < 2:
            s.put('pad', pad(voic[c], s.spb * 4, attack=0.4, release=0.8, cutoff=1800 if b < 2 else 2600, rng=r, vel=0.5), s.bar(b), 1.0)
            if 18 <= b <= 19:
                for i in range(16):
                    s.put('arp', supersaw_pluck([arp[c][i % 4]], s.spb * 0.2, 0.5, 0.15, r, bright_hz=4000, dark_hz=900), s.bar(b) + i * 0.25, 0.5)
            continue
        for beat in range(4):
            s.put('drums', kick(r, 50, 0.3, 1.1), s.bar(b) + beat, 1.0)
            kicks.append(s.sec(s.bar(b) + beat))
            s.put('hats', hat(r, True, 0.12), s.bar(b) + beat + 0.5, 0.5, 0.15)
            s.put('bass', bass(roots[c] + 12, s.spb * 0.4, 'reese', 0.9), s.bar(b) + beat + 0.5, 1.0)
        for beat in (1, 3):
            s.put('drums', clap(r, 0.2), s.bar(b) + beat, 0.65)
        for i in range(16):
            s.put('hats', hat(r, False), s.bar(b) + i * 0.25, 0.25 if i % 2 else 0.15, -0.25)
            s.put('arp', supersaw_pluck([arp[c][i % 4]], s.spb * 0.2, 0.55 if i % 4 == 0 else 0.4, 0.13, r, bright_hz=6000, dark_hz=1000), s.bar(b) + i * 0.25, 0.5)
        s.put('pad', pad(voic[c] + [roots[c] + 24], s.spb * 4, attack=0.02, release=0.3, cutoff=4500, voices=7, detune=18, rng=r, vel=0.6), s.bar(b), 1.0)
    hook = ' '.join(['C#6/.5 C#6/.5 B5/.5 C#6/.5 E6/1 C#6/1', 'B5/.5 A5/.5 B5/.5 A5/.5 F#5/2', 'C#6/.5 C#6/.5 B5/.5 C#6/.5 E6/1 F#6/1', 'G#6/.5 F#6/.5 E6/.5 B5/.5 C#6/2'])
    notes = mel(hook + ' ' + hook, s.bar(10), 0.9) + mel(hook, s.bar(18), 0.6) + mel(hook + ' ' + hook + ' ' + hook[: hook.rfind('G#6')] + 'C#6/4', s.bar(22), 0.9)
    for nt in notes:
        s.put('lead', supersaw_pluck([nt['midi']], nt['dur'] * s.spb, nt['vel'], 0.32, r, bright_hz=9000, dark_hz=1800), nt['beat'], 0.85)
    pump = duck_env(s.n, kicks, 0.7, 0.2)
    return s.render({
        'drums': {'gain': 0.78, 'room': 0.08, 'fn': lambda x: hp(x, 35)}, 'roll': {'gain': 0.8, 'room': 0.2, 'fn': lambda x: lp(x, 7000)},
        'hats': {'gain': 0.55}, 'bass': {'gain': 0.5, 'fn': lambda x: hp(x, 40) * pump},
        'pad': {'gain': 0.9, 'hall': 0.25, 'fn': lambda x: x * pump}, 'arp': {'gain': 0.7, 'delay': 0.15, 'fn': lambda x: x * (0.5 + 0.5 * pump)},
        'lead': {'gain': 1.0, 'hall': 0.3, 'delay': 0.18}, 'fx': {'gain': 0.6, 'hall': 0.5},
    }, hall_rt=2.2, master_db=-14.5)


# =========================================================================================================
# 8. Chai Lo-fi (relaxed lo-fi) - F, 80 bpm
# =========================================================================================================
def lofi():
    s = Song(80, 21, seed=808, swing=0.32)
    r = s.rng
    chords = [(m('G2'), ms('Bb3 D4 F4 A4')), (m('C3'), ms('Bb3 D4 E4 A4')), (m('F2'), ms('A3 C4 E4 G4')), (m('D3'), ms('F3 A3 C4 E4'))]
    s.put('vinyl', vinyl(s.length + 2, r), 0, 1.0, human=0, at_sec=0.0)
    for b in range(21):
        root, voicing = chords[b % 4] if b < 20 else chords[2]
        hits = ((0, 1.6), (2.5, 1.4)) if b < 20 else ((0, 4),)
        for start, dur in hits:
            for i, note in enumerate(voicing):
                s.put('keys', epiano(note, s.spb * dur, 0.55 + 0.1 * (i == len(voicing) - 1)), 0, 0.8, human=0.003, at_sec=s.sec(s.bar(b) + start) + i * 0.012)
        if b == 0:
            continue
        if b < 20:
            for beat, v in s.grid('X......x..X.....', b):
                s.put('drums', kick(r, 52, 0.28, 0.8, 0.1), beat, v * 0.9)
            for beat in (1, 3):
                s.put('drums', snare(r, 180, 0.12, 0.55), s.bar(b) + beat, 0.55)
                s.put('drums', rim(r), s.bar(b) + beat, 0.2)
            for i in range(8):
                s.put('hats', hat(r, False, 0.025), s.bar(b) + i * 0.5, 0.35 if i % 2 else 0.22, 0.25)
            for beat, off in ((0, 0), (2.5, 0), (3.5, 7)):
                s.put('bass', bass(root + off, s.spb * 0.9, 'upright', 0.8), s.bar(b) + beat, 1.0)
        else:
            s.put('bass', bass(m('F2'), s.spb * 3, 'upright', 0.8), s.bar(b), 1.0)
    phrase1 = ' '.join(['D5/.5 F5/.5 A5/1 G5/1 r/1', 'r/.5 E5/.5 G5/.5 A5/.5 C6/1.5 r/.5', 'A5/1 G5/.5 F5/.5 E5/1 C5/1', 'D5/2 r/2'])
    phrase2 = ' '.join(['F5/.5 G5/.5 A5/.5 C6/.5 D6/1 C6/1', 'A5/1 G5/1 E5/2', 'F5/.5 A5/.5 C6/1 E6/1 C6/1', 'D6/3 r/1'])
    for start, text in ((5, phrase1), (9, phrase2), (13, phrase1), (17, phrase2)):
        for nt in mel(text, s.bar(start), 0.7):
            s.put('mel', string_pluck(nt['midi'], 1.5, 'kalimba', nt['vel'], r), nt['beat'], 0.55, 0.15)
    return s.render({
        'keys': {'gain': 0.8, 'room': 0.35, 'fn': lambda x: tape_wow(chorus(lp(x, 5500).mean(0) if x.ndim == 2 else x, 0.4, 0.4, 2.0), 1.0, 0.4)},
        'drums': {'gain': 0.85, 'room': 0.2, 'fn': lambda x: lp(x, 5200)}, 'hats': {'gain': 0.5, 'fn': lambda x: lp(x, 9000)},
        'bass': {'gain': 0.75, 'fn': lambda x: lp(x, 1200)}, 'mel': {'gain': 0.6, 'hall': 0.35, 'delay': 0.15}, 'vinyl': {'gain': 0.9},
    }, hall_rt=2.0, room_rt=0.5, master_db=-16.5)


# =========================================================================================================
# 9. Smart Shop (clean, modern, bright) - C, 112 bpm
# =========================================================================================================
def smart():
    s = Song(112, 30, seed=909)
    r = s.rng
    prog = [('Am', m('A1'), ms('A4 C5 E5')), ('F', m('F1'), ms('A4 C5 F5')), ('C', m('C2'), ms('G4 C5 E5')), ('G', m('G1'), ms('G4 B4 D5'))]
    kicks = []
    for b in range(30):
        name, root, tri = prog[b % 4]
        last = b == 29
        if last:
            for note in tri + [tri[0] - 12]:
                s.put('piano', piano(note, s.spb * 4, 0.7, r), s.bar(b), 0.8)
            s.put('pad', pad(ms('A3 C4 E4'), s.spb * 4, attack=0.1, release=2.0, cutoff=2500, rng=r, vel=0.5), s.bar(b), 1.0)
            s.put('drums', kick(r, 48, 0.4), s.bar(b), 0.9)
            break
        pat = [tri[2], tri[0], tri[1], tri[0]] * 2
        for i, note in enumerate(pat):
            s.put('piano', piano(note, s.spb * 0.6, 0.62 if i % 2 == 0 else 0.48, r), s.bar(b) + i * 0.5, 0.8, 0.1)
        s.put('piano', piano(root + 24, s.spb * 2, 0.55, r), s.bar(b), 0.7, -0.1)
        brk = 20 <= b <= 23
        s.put('pad', pad([root + 24, root + 31] + [n - 12 for n in tri], s.spb * 4, attack=0.6 if b < 12 or brk else 0.2, release=1.0,
                          cutoff=1600 if b < 12 else 3000, rng=r, vel=0.4 if b < 12 else 0.55), s.bar(b), 1.0)
        if b < 4 or brk:
            if b == 23:
                s.put('fx', riser(s.spb * 4, r), s.bar(b), 0.35)
            continue
        four = b >= 12
        for beat in (range(4) if four else (0, 2)):
            s.put('drums', kick(r, 50, 0.3), s.bar(b) + beat, 0.85)
            kicks.append(s.sec(s.bar(b) + beat))
        for beat in (1, 3):
            s.put('drums', clap(r), s.bar(b) + beat, 0.5)
        for i in range(8):
            s.put('hats', hat(r, four and i % 2 == 1, 0.1 if four else None), s.bar(b) + i * 0.5, 0.35 if i % 2 else 0.22, 0.2)
        for i in range(8):
            s.put('bass', bass(root + 12, s.spb * 0.4, 'saw', 0.75 if i % 2 == 0 else 0.55), s.bar(b) + i * 0.5, 1.0)
        if b == 24:
            s.put('fx', impact(r), s.bar(b), 0.35)
    tune = ' '.join(['E6/1 C6/.5 E6/.5 A6/1 G6/1', 'F6/1 A6/1 G6/1 E6/1', 'E6/1 C6/.5 E6/.5 G6/1 C7/1', 'B6/1.5 A6/.5 G6/2'])
    for start in (12, 16, 20, 24):
        for nt in mel(tune, s.bar(start), 0.65 if start == 20 else 0.75):
            s.put('glock', glock(nt['midi'] - 12, nt['vel']), nt['beat'], 0.7, -0.2)
    pump = duck_env(s.n, kicks, 0.35, 0.15)
    return s.render({
        'piano': {'gain': 0.8, 'room': 0.25, 'hall': 0.15}, 'pad': {'gain': 0.45, 'hall': 0.35, 'fn': lambda x: x * pump},
        'drums': {'gain': 0.85, 'room': 0.12}, 'hats': {'gain': 0.45}, 'bass': {'gain': 0.65, 'fn': lambda x: lp(x, 1800) * pump},
        'glock': {'gain': 0.6, 'hall': 0.35, 'delay': 0.15}, 'fx': {'gain': 0.5, 'hall': 0.4},
    }, hall_rt=2.0)


# =========================================================================================================
# 10. Boutique Groove (deep house for fashion, salons, jewellery) - A minor, 122 bpm
# =========================================================================================================
def boutique():
    s = Song(122, 32, seed=1010)
    r = s.rng
    prog = [(m('A1'), ms('G4 B4 C5 E5')), (m('F1'), ms('G4 A4 C5 E5')), (m('D2'), ms('F4 A4 C5 E5')), (m('E2'), ms('D4 G4 B4 E5'))]
    kicks = []
    for b in range(32):
        root, voicing = prog[b % 4]
        brk = 16 <= b <= 19
        s.put('pad', pad(voicing, s.spb * 4, attack=0.8, release=1.2, cutoff=1400, voices=5, detune=10, rng=r, vel=0.5), s.bar(b), 1.0)
        for i in range(16):
            s.put('perc', shaker(r, 0.04, 0.45 if i % 2 else 0.28), s.bar(b) + i * 0.25, 0.55, -0.35)
        if b >= 4:
            for beat, v in s.grid('..x..x....x..x..', b):
                s.put('stab', chord_stab(voicing, s.spb * 0.3, v * 0.8, r), beat, 0.7, 0.1)
        if brk:
            if b == 19:
                s.put('fx', riser(s.spb * 4, r), s.bar(b), 0.35)
            continue
        for beat in range(4):
            s.put('drums', kick(r, 48, 0.3, 0.9), s.bar(b) + beat, 0.95)
            kicks.append(s.sec(s.bar(b) + beat))
            if b >= 2:
                s.put('perc', hat(r, True, 0.15), s.bar(b) + beat + 0.5, 0.42, 0.2)
        if b >= 2:
            for beat in (1, 3):
                s.put('drums', clap(r, 0.18), s.bar(b) + beat, 0.5, 0.05)
            for beat in (1.75, 3.75):
                s.put('perc', rim(r), s.bar(b) + beat, 0.3, 0.3)
        if b >= 4:
            for beat, v in s.grid('X..x..x...x..x..', b):
                note = root + (12 if v < 0.9 and (beat * 4) % 3 == 0 else 0) + 12
                s.put('bass', bass(note, s.spb * 0.45, 'sub', v), beat, 1.0)
    motif = ' '.join(['E5/.75 G5/.75 A5/.5 r/2', 'C6/.75 B5/.75 G5/.5 r/2', 'A5/.75 C6/.75 D6/.5 r/2', 'B5/.75 G5/.75 E5/.5 r/2'])
    for start in (8, 12, 20, 24, 28):
        for nt in mel(motif, s.bar(start), 0.65):
            s.put('lead', epiano(nt['midi'], nt['dur'] * s.spb, nt['vel']), nt['beat'], 0.7)
    pump = duck_env(s.n, kicks, 0.5, 0.18)
    return s.render({
        'pad': {'gain': 0.75, 'hall': 0.35, 'fn': lambda x: peq(peq(x, 800, 5, 1.5), 1150, 4, 1.5) * pump},
        'perc': {'gain': 0.55, 'room': 0.15}, 'stab': {'gain': 0.75, 'room': 0.3, 'delay': 0.12, 'fn': lambda x: x * (0.5 + 0.5 * pump)},
        'drums': {'gain': 0.75, 'room': 0.1, 'fn': lambda x: hp(x, 35)}, 'bass': {'gain': 0.5, 'fn': lambda x: hp(x, 38) * pump},
        'lead': {'gain': 0.9, 'hall': 0.3, 'delay': 0.25}, 'fx': {'gain': 0.5, 'hall': 0.4},
    }, hall_rt=2.2)


# =========================================================================================================
# 11. Sakal (calm acoustic morning) - G, 96 bpm
# =========================================================================================================
def sakal():
    s = Song(96, 25, seed=1111)
    r = s.rng
    chords = [ms('G2 B3 D4 G4'), ms('F#2 A3 D4 F#4'), ms('E2 B3 E4 G4'), ms('C3 G3 C4 E4')]
    for b in range(25):
        v = chords[b % 4] if b < 24 else chords[0]
        if b == 24:
            strum(s, 'gtr', v, s.bar(b), 'guitar', 0.75, True, 0.03, 4.0, 0.7)
            s.put('piano', piano(m('G4'), s.spb * 4, 0.6, r), s.bar(b) + 0.1, 0.7)
            break
        order = [v[0], v[1], v[2], v[3], v[0] + 7 if b % 4 != 1 else v[0] + 12, v[2], v[3], v[1]]
        for i, note in enumerate(order):
            s.put('gtr', string_pluck(note, 2.0, 'guitar', 0.7 if i in (0, 4) else 0.5, r), s.bar(b) + i * 0.5, 0.65, -0.2 if i % 2 else 0.1)
        if b >= 9:
            for i in range(8):
                s.put('perc', shaker(r, 0.05, 0.4 if i % 2 else 0.25), s.bar(b) + i * 0.5, 0.45, 0.35)
            s.put('drums', kick(r, 52, 0.25, 0.6, 0.05), s.bar(b), 0.55)
            s.put('drums', kick(r, 52, 0.25, 0.6, 0.05), s.bar(b) + 2.5, 0.4)
            for beat in (1, 3):
                s.put('drums', rim(r), s.bar(b) + beat, 0.35, -0.1)
        if b >= 5:
            s.put('bass', bass(v[0] - (12 if v[0] > m('E2') else 0), s.spb * 1.8, 'upright', 0.75), s.bar(b), 1.0)
            s.put('bass', bass(v[0] - (12 if v[0] > m('E2') else 0) + 7, s.spb * 1.5, 'upright', 0.55), s.bar(b) + 2, 1.0)
        if b >= 13:
            s.put('pad', pad([v[0] + 12, v[1]], s.spb * 4, attack=0.8, release=1.2, cutoff=1000, voices=3, detune=6, rng=r, vel=0.4), s.bar(b), 1.0)
    tune = ' '.join(['B4/1 D5/1 G5/1.5 F#5/.5', 'E5/1 D5/1 A4/2', 'G4/1 B4/1 E5/1.5 D5/.5', 'C5/1 E5/1 G5/2',
                     'B5/1 A5/.5 G5/.5 D5/2', 'F#5/1 E5/.5 D5/.5 A5/2', 'G5/1 F#5/.5 E5/.5 B4/2', 'C5/.5 D5/.5 E5/1 D5/2'])
    for start in (5, 13):
        for nt in mel(tune, s.bar(start), 0.62):
            s.put('piano', piano(nt['midi'], nt['dur'] * s.spb, nt['vel'], r), nt['beat'], 0.8, 0.05)
    for nt in mel(' '.join(tune.split(' ')[:11]) + ' G4/4', s.bar(21), 0.6):
        s.put('piano', piano(nt['midi'], nt['dur'] * s.spb, nt['vel'], r), nt['beat'], 0.8, 0.05)
    return s.render({
        'gtr': {'gain': 0.85, 'room': 0.3, 'hall': 0.1}, 'piano': {'gain': 0.8, 'hall': 0.35}, 'perc': {'gain': 0.5, 'room': 0.2},
        'drums': {'gain': 0.7, 'room': 0.2}, 'bass': {'gain': 0.65, 'fn': lambda x: lp(x, 1500)}, 'pad': {'gain': 0.4, 'hall': 0.4},
    }, hall_rt=2.4, master_db=-16.5)


# =========================================================================================================
# 12. Mast Dhamal (playful: ukulele, whistle, glockenspiel) - F, 124 bpm
# =========================================================================================================
def dhamal():
    s = Song(124, 32, seed=1212)
    r = s.rng
    prog = [('F', m('F2'), ms('C4 F4 A4 C5')), ('Bb', m('Bb1'), ms('D4 F4 Bb4 D5')), ('C', m('C2'), ms('C4 E4 G4 C5')), ('F', m('F2'), ms('C4 F4 A4 C5')),
            ('Dm', m('D2'), ms('D4 F4 A4 D5')), ('Bb', m('Bb1'), ms('D4 F4 Bb4 D5')), ('C', m('C2'), ms('C4 E4 G4 Bb4')), ('F', m('F2'), ms('C4 F4 A4 C5'))]
    for b in range(32):
        _, root, v = prog[b % 8]
        if b == 31:
            strum(s, 'uke', v, s.bar(b), 'uke', 0.85, True, 0.02, 2.5, 0.8)
            s.put('perc', glock(m('F6'), 0.7), s.bar(b), 0.6)
            s.put('bass', string_pluck(m('F2'), 1.5, 'pizz', 0.9, r), s.bar(b), 1.0)
            break
        for beat, down, vel in ((0, True, 0.8), (1, True, 0.65), (1.5, False, 0.5), (2.5, False, 0.5), (3, True, 0.65), (3.5, False, 0.5)):
            strum(s, 'uke', v, s.bar(b) + beat, 'uke', vel, down, 0.011, 0.9, 0.7, 0.15)
        if b >= 2:
            for beat, off in ((0, 0), (1, 7), (2, 12), (3, 7)):
                s.put('bass', string_pluck(root + off, 0.6, 'pizz', 0.8, r), s.bar(b) + beat, 1.0)
            s.put('drums', kick(r, 54, 0.22, 0.8, 0.1), s.bar(b), 0.7)
            s.put('drums', kick(r, 54, 0.22, 0.8, 0.1), s.bar(b) + 2, 0.6)
            for beat in (1, 3):
                s.put('drums', snare(r, 230, 0.1, 0.6), s.bar(b) + beat, 0.4)
                s.put('drums', clap(r), s.bar(b) + beat, 0.35)
            for i in range(8):
                s.put('perc', shaker(r, 0.045, 0.45 if i % 2 else 0.3), s.bar(b) + i * 0.5, 0.55, -0.35)
    tune = ' '.join(['C5/.5 F5/.5 A5/.5 F5/.5 C6/1 A5/1', 'Bb5/.5 A5/.5 G5/.5 F5/.5 D5/2', 'E5/.5 F5/.5 G5/.5 A5/.5 Bb5/1 G5/1', 'A5/1 F5/1 F5/2',
                     'D6/.5 C6/.5 A5/.5 F5/.5 D5/1 F5/1', 'Bb5/.5 A5/.5 Bb5/.5 C6/.5 D6/2', 'C6/.5 Bb5/.5 A5/.5 G5/.5 E5/1 G5/1', 'F5/3 r/1'])
    line(s, 'whistle', mel(tune, s.bar(4), 0.8) + mel(tune, s.bar(12), 0.8) + mel(tune, s.bar(23), 0.8), 'whistle', 0.4, -0.1)
    for nt in mel(tune, s.bar(12), 0.6) + mel(tune, s.bar(23), 0.6):
        s.put('glock', glock(nt['midi'] + 12, nt['vel']), nt['beat'], 0.45, 0.25)
    return s.render({
        'uke': {'gain': 0.8, 'room': 0.25}, 'bass': {'gain': 0.75}, 'drums': {'gain': 0.8, 'room': 0.15}, 'perc': {'gain': 0.55, 'room': 0.15},
        'whistle': {'gain': 0.7, 'hall': 0.3}, 'glock': {'gain': 0.6, 'hall': 0.3, 'delay': 0.1},
    }, hall_rt=1.8)


TRACKS = {
    'utsav-dhol': utsav, 'diwali-roshni': diwali, 'shubh-mangal': mangal, 'bhakti-shanti': bhakti, 'hirva-shivar': shivar,
    'bazaar-beat': bazaar, 'sale-dhamaka': dhamaka, 'chai-lofi': lofi, 'smart-shop': smart, 'boutique-groove': boutique,
    'sakal-acoustic': sakal, 'mast-dhamal': dhamal,
}
