import asyncio
import json
import os
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
import edge_tts
import imageio_ffmpeg

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
AUDIO_DIR = os.path.join(OUT_DIR, "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
VOICE = "en-US-AndrewMultilingualNeural"

# Concise, high-impact SaaS voiceover aligned to exact dashboard features & 30s storyboard
SEGMENTS = [
    ("seg1", 0.35, "Meet your Jewellery Business Command Center."),
    ("seg2", 3.10, "Get a complete overview of daily sales, customer dues, and live vault valuation across gold, diamonds, and silver."),
    ("seg3", 9.80, "Understand business performance through visual reports, tracking daily billing trends and revenue by metal category."),
    ("seg4", 16.60, "Keep everything important in one place: fast-moving jewellery, sales leaders, karigar repairs, and custom orders."),
    ("seg5", 23.40, "IntellieX Jewellery CRM. Manage smarter. Grow faster."),
]

async def synth_segments():
    durations = {}
    prev_end = 0.0
    for name, target_start, text in SEGMENTS:
        mp3_path = os.path.join(AUDIO_DIR, f"{name}.mp3")
        wav_path = os.path.join(AUDIO_DIR, f"{name}.wav")
        communicate = edge_tts.Communicate(text, VOICE, rate="+9%", pitch="-2Hz")
        await communicate.save(mp3_path)

        subprocess.run(
            [FFMPEG, "-y", "-i", mp3_path, "-ar", "48000", "-ac", "2", wav_path],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
        )
        sr, data = wavfile.read(wav_path)
        dur = len(data) / sr
        actual_start = max(target_start, prev_end + 0.45)
        prev_end = actual_start + dur
        durations[name] = {
            "start": round(actual_start, 3),
            "duration": round(dur, 3),
            "end": round(prev_end, 3),
            "text": text,
        }
        print(f"[{name}] start={actual_start:.2f}s dur={dur:.2f}s end={prev_end:.2f}s | {text}")

    with open(os.path.join(AUDIO_DIR, "audio_timings.json"), "w", encoding="utf-8") as f:
        json.dump(durations, f, indent=2)
    return durations

def generate_ambient_music(total_sec=30.0, sr=48000):
    """Synthesizes a warm, minimal, modern B2B SaaS ambient corporate-tech track."""
    n = int(total_sec * sr)
    t = np.linspace(0, total_sec, n, endpoint=False)

    chords = [
        [146.83, 220.00, 277.18, 329.63, 440.00],  # Dmaj9
        [110.00, 164.81, 220.00, 277.18, 329.63],  # Aadd9
        [123.47, 185.00, 220.00, 293.66, 369.99],  # Bm7
        [98.00,  146.83, 220.00, 246.94, 329.63],  # Gmaj9
    ]

    pad_l = np.zeros(n, dtype=np.float64)
    pad_r = np.zeros(n, dtype=np.float64)

    chord_len = total_sec / len(chords)
    for idx, freqs in enumerate(chords):
        c_start = idx * chord_len
        c_end = (idx + 1) * chord_len
        mask = np.clip((t - c_start) / 1.2, 0, 1) * np.clip((c_end + 0.8 - t) / 1.2, 0, 1)
        for fi, f in enumerate(freqs):
            detune = 1.0 + (fi - 2) * 0.0018
            osc_l = np.sin(2 * np.pi * f * detune * t + fi * 0.4) * 0.65 + np.sin(2 * np.pi * f * 2 * t) * 0.08
            osc_r = np.sin(2 * np.pi * f * (2.0 - detune) * t + fi * 1.1) * 0.65 + np.sin(2 * np.pi * f * 2 * t + 0.3) * 0.08
            weight = 0.28 if fi == 0 else 0.14
            pad_l += osc_l * mask * weight
            pad_r += osc_r * mask * weight

    arp_l = np.zeros(n, dtype=np.float64)
    arp_r = np.zeros(n, dtype=np.float64)
    step = 0.375
    num_steps = int(total_sec / step)
    for s in range(num_steps):
        st = s * step
        c_idx = min(len(chords) - 1, int(st / chord_len))
        note_freq = chords[c_idx][(s % 4) + 1] * (2.0 if s % 8 == 3 else 1.0)
        rel_t = t - st
        active = (rel_t >= 0) & (rel_t < 0.6)
        env = np.zeros(n, dtype=np.float64)
        env[active] = np.exp(-rel_t[active] * 8.5) * (1.0 - np.exp(-rel_t[active] * 140.0))
        tone = np.sin(2 * np.pi * note_freq * t) + 0.2 * np.sin(2 * np.pi * note_freq * 2 * t)
        pan_l = 0.65 if s % 2 == 0 else 0.35
        pan_r = 1.0 - pan_l
        arp_l += tone * env * pan_l * 0.12
        arp_r += tone * env * pan_r * 0.12

    kick = np.zeros(n, dtype=np.float64)
    for b in np.arange(0, total_sec, 0.75):
        rel = t - b
        active = (rel >= 0) & (rel < 0.25)
        f_sweep = 48.0 + 55.0 * np.exp(-rel[active] * 28.0)
        kick[active] += np.sin(2 * np.pi * f_sweep * rel[active]) * np.exp(-rel[active] * 14.0) * 0.13

    mix_l = pad_l + arp_l + kick
    mix_r = pad_r + arp_r + kick

    b_lp, a_lp = butter(2, 3200 / (0.5 * sr), btype="low")
    mix_l = lfilter(b_lp, a_lp, mix_l)
    mix_r = lfilter(b_lp, a_lp, mix_r)

    fade_in = np.clip(t / 0.6, 0, 1)
    fade_out = np.clip((total_sec - t) / 2.2, 0, 1)
    env_global = fade_in * fade_out

    stereo = np.stack([mix_l * env_global, mix_r * env_global], axis=1)
    peak = np.max(np.abs(stereo)) + 1e-9
    stereo = (stereo / peak) * 0.30
    pcm = np.int16(np.clip(stereo, -1, 1) * 32767)
    music_path = os.path.join(AUDIO_DIR, "music_bed.wav")
    wavfile.write(music_path, sr, pcm)
    print("Generated ambient tech soundtrack:", music_path)
    return music_path

def mix_master(durations, music_path, total_sec=30.0, sr=48000):
    sr_m, music_pcm = wavfile.read(music_path)
    music = music_pcm.astype(np.float64) / 32767.0
    n = len(music)

    voice_track = np.zeros((n, 2), dtype=np.float64)
    duck_mask = np.ones(n, dtype=np.float64)

    for name, info in durations.items():
        wav_path = os.path.join(AUDIO_DIR, f"{name}.wav")
        sr_v, v_pcm = wavfile.read(wav_path)
        v = v_pcm.astype(np.float64) / 32767.0
        start_idx = int(info["start"] * sr)
        end_idx = min(n, start_idx + len(v))
        copy_len = end_idx - start_idx
        if copy_len > 0:
            voice_track[start_idx:end_idx] += v[:copy_len]
            pad = int(0.18 * sr)
            d_start = max(0, start_idx - pad)
            d_end = min(n, end_idx + pad)
            duck_mask[d_start:d_end] = 0.30

    b_sm, a_sm = butter(1, 4.0 / (0.5 * sr), btype="low")
    smooth_duck = lfilter(b_sm, a_sm, duck_mask)
    smooth_duck = np.clip(smooth_duck, 0.28, 1.0)

    v_peak = np.max(np.abs(voice_track)) + 1e-9
    voice_norm = (voice_track / v_peak) * 0.88

    final_mix = voice_norm + music * smooth_duck[:, None] * 0.68
    max_val = np.max(np.abs(final_mix))
    if max_val > 0.96:
        final_mix = final_mix * (0.96 / max_val)

    master_wav = os.path.join(AUDIO_DIR, "master_audio.wav")
    master_aac = os.path.join(AUDIO_DIR, "master_audio.m4a")
    wavfile.write(master_wav, sr, np.int16(np.clip(final_mix, -1, 1) * 32767))
    subprocess.run(
        [FFMPEG, "-y", "-i", master_wav, "-c:a", "aac", "-b:a", "192k", master_aac],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )
    print("Mastered audio saved:", master_aac)

async def main():
    durations = await synth_segments()
    music_path = generate_ambient_music(31.0)
    mix_master(durations, music_path, 31.0)

if __name__ == "__main__":
    asyncio.run(main())
