"""
Audio & Voice Digital Forensics Engine (Signal Layer).

Analyzes waveform acoustics using Librosa & NumPy and caches a 16 kHz resampled
array for downstream Wav2Vec2 deep-learning inference.
"""

import os
import tempfile
from typing import Any, Dict, List, Tuple

import cv2
import librosa
import numpy as np

from backend.forensics.image_signals import encode_preview_b64


def _render_waveform_preview(y_norm: np.ndarray) -> str:
    """Renders a compact Midnight Navy + Teal waveform proof image for audio reports and history."""
    width, height = 520, 120
    canvas = np.full((height, width, 3), (60, 26, 16), dtype=np.uint8)  # #101A3C Midnight Navy BGR
    mid_y = height // 2
    cv2.line(canvas, (10, mid_y), (width - 10, mid_y), (105, 58, 36), 1)

    bar_color = (136, 148, 13)  # #0D9488 Teal BGR

    num_bars = 96
    chunks = np.array_split(np.abs(y_norm), num_bars)
    bar_step = (width - 24) / float(num_bars)
    for i, ch in enumerate(chunks):
        amp = float(np.max(ch)) if len(ch) else 0.0
        half_h = max(3, int(round(amp * (height * 0.40))))
        x0 = int(12 + i * bar_step)
        x1 = max(x0 + 2, int(x0 + bar_step * 0.65))
        cv2.rectangle(canvas, (x0, mid_y - half_h), (x1, mid_y + half_h), bar_color, -1)

    return encode_preview_b64(canvas, max_dim=520, quality=76)


def _band_energy_db(power_spec: np.ndarray, freqs: np.ndarray, f_low: float, f_high: float) -> float:
    """Computes normalized band energy scaled to 0-100 for chart readability."""
    mask = (freqs >= f_low) & (freqs < f_high)
    if not np.any(mask):
        return 0.0
    band_power = float(np.mean(power_spec[mask]))
    db = 10.0 * np.log10(max(band_power, 1e-12))
    return round(float(np.clip((db + 60.0) * (100.0 / 70.0), 0.0, 100.0)), 1)


def analyze_audio_signals(file_bytes: bytes, filename: str = "audio.wav") -> Dict[str, Any]:
    """Runs acoustic STFT, pitch jitter, spectral flatness, and silence-floor analysis."""
    if not file_bytes or len(file_bytes) < 256:
        raise ValueError("Audio file is empty or too small to analyze.")

    ext = os.path.splitext(filename)[1].lower() or ".wav"
    if ext not in {".wav", ".mp3", ".ogg", ".flac", ".m4a", ".webm"}:
        ext = ".wav"

    tmp_path = None
    try:
        tmp_fd, tmp_path = tempfile.mkstemp(suffix=ext)
        with os.fdopen(tmp_fd, "wb") as tmp:
            tmp.write(file_bytes)

        y, sr = librosa.load(tmp_path, sr=None, mono=True, duration=20.0)
    except Exception as exc:
        raise ValueError(f"Unable to decode audio file '{filename}': {exc}") from exc
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass

    if y is None or len(y) < 512:
        raise ValueError("Decoded audio stream is too short for forensic inspection.")

    peak = float(np.max(np.abs(y)))
    if peak < 1e-6:
        raise ValueError("Audio recording is completely silent.")
    y_norm = y / peak

    # Prepare 16kHz float32 waveform for Wav2Vec2 inference
    y_16k = y_norm if sr == 16000 else librosa.resample(y_norm, orig_sr=sr, target_sr=16000)
    y_16k = y_16k.astype(np.float32)

    # 1. STFT Power Spectrum & Real Frequency Bins
    n_fft = 2048
    stft_mag = np.abs(librosa.stft(y_norm, n_fft=n_fft))
    power_spec = np.mean(stft_mag ** 2, axis=1)
    freqs = librosa.fft_frequencies(sr=sr, n_fft=n_fft)

    bands: List[Tuple[str, float, float, float]] = [
        ("250Hz", 150.0, 450.0, 62.0),
        ("1kHz", 600.0, 1600.0, 68.0),
        ("4kHz", 2500.0, 5500.0, 52.0),
        ("8kHz", 6000.0, 10000.0, 36.0),
        ("16kHz", 12000.0, min(18000.0, sr * 0.49), 22.0),
    ]
    frequency_bins: List[Dict[str, Any]] = []
    for label, f_lo, f_hi, expected_ref in bands:
        detected = 0.0 if f_lo >= sr * 0.49 else _band_energy_db(power_spec, freqs, f_lo, f_hi)
        frequency_bins.append({
            "frequencyHz": label,
            "originalLevel": expected_ref,
            "detectedLevel": detected,
            "anomalyDelta": round(abs(detected - expected_ref), 1),
        })

    # 2. Spectral Roll-off (85%)
    rolloff_arr = librosa.feature.spectral_rolloff(y=y_norm, sr=sr, roll_percent=0.85)[0]
    spectral_cutoff_hz = int(np.median(rolloff_arr)) if len(rolloff_arr) > 0 else int(sr * 0.4)

    # 3. Pitch (F0) Jitter via YIN
    pitch_jitter = 0.12
    try:
        f0 = librosa.yin(y_norm, fmin=65.0, fmax=550.0, sr=sr)
        voiced = f0[(f0 > 70.0) & (f0 < 520.0)]
        if len(voiced) > 6:
            diffs = np.abs(np.diff(voiced))
            pitch_jitter = float(np.median(diffs) / (np.median(voiced) + 1e-6))
    except Exception:
        pass

    # 4. Silence-Floor / Noise-Gate Ratio
    rms = librosa.feature.rms(y=y_norm)[0]
    quiet_frames = float(np.mean(rms < 0.002))
    background_noise_continuity = round(float(np.clip((1.0 - quiet_frames) * 100.0, 5.0, 98.0)), 1)

    # 5. Spectral Flatness & Flux
    flatness = float(np.mean(librosa.feature.spectral_flatness(y=y_norm)))
    onset_env = librosa.onset.onset_strength(y=y_norm, sr=sr)
    phase_flux_var = float(np.std(onset_env) / (np.mean(onset_env) + 1e-6)) if len(onset_env) > 0 else 0.5
    phase_discontinuity_score = round(float(np.clip(flatness * 350.0 + max(0.0, 0.7 - phase_flux_var) * 35.0, 5.0, 95.0)), 1)

    rolloff_risk = 0.0
    if sr >= 32000 and spectral_cutoff_hz < 13500:
        rolloff_risk = float(np.clip((13500 - spectral_cutoff_hz) / 140.0, 0.0, 50.0))
    elif sr >= 22050 and spectral_cutoff_hz < 9500:
        rolloff_risk = float(np.clip((9500 - spectral_cutoff_hz) / 100.0, 0.0, 45.0))

    jitter_risk = float(np.clip((0.025 - pitch_jitter) * 1400.0, 0.0, 35.0)) if pitch_jitter < 0.025 else 0.0
    silence_risk = float(np.clip((quiet_frames - 0.25) * 80.0, 0.0, 35.0)) if quiet_frames > 0.25 else 0.0

    risk = 0.40 * rolloff_risk + 0.30 * jitter_risk + 0.30 * silence_risk + 0.20 * max(0.0, phase_discontinuity_score - 35.0)
    prob = int(round(float(np.clip(risk + 8.0, 4.0, 96.0))))

    verdict = "DEEPFAKE" if prob >= 65 else ("SUSPICIOUS" if prob >= 40 else "AUTHENTIC")

    signal_tags: List[str] = []
    if rolloff_risk >= 18.0:
        signal_tags.append("AUDIO_VOCODER_ROLLOFF")
    if jitter_risk >= 15.0:
        signal_tags.append("AUDIO_PITCH_MONOTONY")
    if silence_risk >= 15.0:
        signal_tags.append("AUDIO_SILENCE_DROPOUT")
    if not signal_tags and verdict == "AUTHENTIC":
        signal_tags = ["AUDIO_AUTHENTIC_PROSODY"]

    synthesizer_type = None
    if verdict == "DEEPFAKE":
        synthesizer_type = "Neural Vocoder / Voice Synthesis Profile"
    elif verdict == "SUSPICIOUS":
        synthesizer_type = "Compressed or Partially Synthesized Speech Profile"

    confidence = round(float(np.clip(70.0 + abs(prob - 50.0) * 0.55, 65.0, 96.5)), 1)
    duration_sec = round(len(y) / float(sr), 2)
    waveform_b64 = _render_waveform_preview(y_norm)

    technical_breakdown = [
        f"Sample rate: {sr} Hz; Analyzed duration: {duration_sec}s.",
        f"85th-percentile STFT spectral roll-off measured at {spectral_cutoff_hz} Hz.",
        f"Normalized F0 pitch jitter (YIN): {pitch_jitter:.4f} (natural human speech typically >= 0.025).",
        f"Background noise-floor continuity: {background_noise_continuity}% (near-zero silence ratio: {quiet_frames:.2f}).",
        f"Spectral flatness index: {flatness:.4f}; Phase/onset variability score: {phase_discontinuity_score}/100.",
    ]

    return {
        "deepfakeProbability": prob,
        "verdict": verdict,
        "confidence": confidence,
        "synthesizerType": synthesizer_type,
        "durationSeconds": duration_sec,
        "sampleRateHz": int(sr),
        "waveformPreviewBase64": waveform_b64,
        "pitchJitter": round(pitch_jitter, 4),
        "spectralCutoffHz": spectral_cutoff_hz,
        "phaseDiscontinuityScore": phase_discontinuity_score,
        "backgroundNoiseContinuity": background_noise_continuity,
        "frequencyBins": frequency_bins,
        "technicalBreakdown": technical_breakdown,
        "signalTags": signal_tags,
        "_y16k": y_16k,
    }
