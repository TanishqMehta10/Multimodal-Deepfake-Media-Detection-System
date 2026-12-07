"""
TruthLens AI Orchestrator Engine (v3.0).

Fuses 4 complementary forensic layers:
1. Pre-trained PyTorch Deep Learning Models (DeepFake ViT + SDXL Swin + Wav2Vec2 Audio + ViT Attention Rollout).
2. Deterministic CV / DSP Signal Forensics (ELA Q=90, SRM Noise, ORB Copy-Move, 2D FFT, STFT, YIN).
3. Forensic RAG (TF-IDF + Signal-Tag retrieval over curated knowledge base).
4. Optional Multimodal Gemini Vision/Audio reasoning grounded by DL + Signal + RAG context.
"""

import hashlib
import json
import logging
import os
import time
from typing import Any, Dict, List, Optional

from backend.config import settings
from backend.forensics import (
    analyze_audio_signals,
    analyze_image_signals,
    analyze_link_signals,
    analyze_video_signals,
)
from backend.models import (
    model_registry,
    predict_audio_dl,
    predict_image_dl,
    predict_video_dl,
)
from backend.rag import ForensicRAG

logger = logging.getLogger("truthlens.detector")

try:
    from google import genai
    from google.genai import types
    GENAI_AVAILABLE = True
except ImportError:
    GENAI_AVAILABLE = False
    genai = None
    types = None


def _clamp_box(region: Dict[str, Any], idx: int) -> Dict[str, Any]:
    x = max(0.0, min(92.0, float(region.get("x", 20))))
    y = max(0.0, min(92.0, float(region.get("y", 20))))
    w = max(8.0, min(100.0 - x, float(region.get("width", 25))))
    h = max(8.0, min(100.0 - y, float(region.get("height", 20))))
    severity = str(region.get("severity", "MEDIUM")).upper()
    if severity not in {"HIGH", "MEDIUM", "LOW"}:
        severity = "MEDIUM"

    return {
        "id": str(region.get("id") or f"ai-reg-{idx + 1}"),
        "x": round(x, 1),
        "y": round(y, 1),
        "width": round(w, 1),
        "height": round(h, 1),
        "locationName": str(region.get("locationName") or "Highlighted Area"),
        "label": str(region.get("label") or "Visual Anomaly"),
        "severity": severity,
        "description": str(region.get("description") or region.get("humanReason") or "Localized visual inconsistency detected."),
        "humanReason": str(region.get("humanReason") or region.get("description") or "This area shows unusual visual detail compared to the rest of the image."),
    }


def _recompute_verdict(prob: int) -> str:
    if prob >= 65:
        return "DEEPFAKE"
    if prob >= 40:
        return "SUSPICIOUS"
    return "AUTHENTIC"


class DeepfakeDetectorEngine:
    """Production multimodal deepfake & media tampering detection orchestrator."""

    def __init__(self) -> None:
        self.rag = ForensicRAG()
        self.registry = model_registry
        self.client = None
        if GENAI_AVAILABLE and settings.gemini_configured:
            try:
                self.client = genai.Client(api_key=settings.gemini_api_key)
            except Exception as exc:
                logger.warning("Failed to initialize Gemini client: %s", exc)

    def _get_gemini_client(self) -> Optional[Any]:
        if not GENAI_AVAILABLE:
            return None
        api_key = os.getenv("GEMINI_API_KEY", "").strip() or settings.gemini_api_key
        if not api_key or api_key in {"MY_GEMINI_API_KEY", "YOUR_GEMINI_API_KEY"}:
            return None
        if self.client is None:
            try:
                self.client = genai.Client(api_key=api_key)
            except Exception as exc:
                logger.warning("Gemini client init error: %s", exc)
                return None
        return self.client

    def _call_gemini_json(self, contents: List[Any]) -> Optional[Dict[str, Any]]:
        client = self._get_gemini_client()
        if not client:
            return None

        candidates = []
        for m in [settings.gemini_model, "gemini-2.5-flash", "gemini-2.0-flash"]:
            if m and m not in candidates:
                candidates.append(m)

        config = types.GenerateContentConfig(response_mime_type="application/json", temperature=0.15)
        for model_name in candidates:
            try:
                response = client.models.generate_content(model=model_name, contents=contents, config=config)
                if response and response.text:
                    raw = response.text.strip()
                    if raw.startswith("```"):
                        raw = raw.strip("`").lstrip("json").strip()
                    parsed = json.loads(raw)
                    if isinstance(parsed, dict):
                        return parsed
            except Exception as exc:
                logger.debug("Gemini model %s call failed: %s", model_name, exc)
                continue
        return None

    def _build_offline_simple_points(
        self,
        modality: str,
        verdict: str,
        regions: List[Dict[str, Any]],
        rag_docs: List[Dict[str, Any]],
    ) -> List[str]:
        points: List[str] = []
        for reg in regions[:2]:
            loc = reg.get("locationName", "highlighted area")
            reason = reg.get("humanReason") or reg.get("description")
            points.append(f"{loc}: {reason}")
        for doc in rag_docs[:3]:
            points.append(f"{doc['category']}: {doc['plainExplanation']}")
        if not points:
            if verdict == "AUTHENTIC":
                points.append(f"No tampering or synthetic generation patterns were detected across this {modality}.")
            else:
                points.append(f"Deep learning and signal checks flagged anomalies in this {modality}; review the highlighted details.")
        return points[:4]

    # =========================================================================
    # 1. IMAGE: PYTORCH DL ENSEMBLE + SIGNAL FORENSICS + RAG + VISION LLM
    # =========================================================================
    def analyze_image(self, file_bytes: bytes, filename: str = "image.png") -> Dict[str, Any]:
        signal_res = analyze_image_signals(file_bytes, filename)
        pil_rgb = signal_res.pop("_pilRgb", None)
        tags = signal_res.pop("signalTags", [])
        metrics = signal_res.get("signalMetrics", {})
        meta = signal_res.get("metadataFindings", {})
        signal_prob = int(signal_res["deepfakeProbability"])

        dl_res = predict_image_dl(pil_rgb, self.registry) if pil_rgb is not None else None
        if dl_res:
            dl_score = int(dl_res["dlScore"])
            dima_p = dl_res.get("dimaFakeProb")
            vit_p = dl_res["vitFakeProb"]
            swin_p = dl_res["swinFakeProb"]
            consensus = dl_res["consensus"]

            has_localized_tampering = (
                metrics.get("elaSpikeScore", 0) >= 48.0
                or metrics.get("noiseMismatchScore", 0) >= 48.0
                or metrics.get("cloneKeypoints", 0) >= 5
                or bool(meta.get("aiTags"))
            )

            # Calibrated anti-false-positive 3-model ensemble fusion
            if consensus in ("BOTH_REAL", "MAJORITY_REAL"):
                fused_prob = int(round(0.35 * signal_prob + 0.65 * dl_score))
                if not has_localized_tampering:
                    fused_prob = min(fused_prob, 34) if signal_prob < 48 else fused_prob
            elif consensus in ("BOTH_FAKE", "MAJORITY_FAKE"):
                fused_prob = int(round(max(0.75 * dl_score + 0.25 * signal_prob, dl_score * 0.92)))
            else:
                # Split or single-model: dampen mild single-model noise when signals are clean
                probs_present = [p for p in (dima_p, swin_p, vit_p) if p is not None]
                max_p = max(probs_present) if probs_present else 0.0
                min_p = min(probs_present) if probs_present else 0.0
                if max_p >= 0.88 and signal_prob >= 40:
                    fused_prob = int(round(0.70 * dl_score + 0.30 * signal_prob))
                elif min_p <= 0.15 and max_p < 0.72 and signal_prob < 35 and not has_localized_tampering:
                    fused_prob = int(round(0.40 * signal_prob + 0.60 * (dl_score * 0.65)))
                elif signal_prob < 28 and not has_localized_tampering:
                    fused_prob = int(round(0.45 * signal_prob + 0.55 * (dl_score * 0.72)))
                else:
                    fused_prob = int(round(0.45 * signal_prob + 0.55 * dl_score))

            if has_localized_tampering:
                fused_prob = max(fused_prob, signal_prob)

            signal_res["deepfakeProbability"] = max(2, min(99, fused_prob))
            signal_res["verdict"] = _recompute_verdict(signal_res["deepfakeProbability"])
            signal_res["confidence"] = round(min(98.5, max(signal_res["confidence"], 84.0 if consensus != "SPLIT" else 74.0)), 1)

            if dl_res.get("aiSaliencyBase64"):
                signal_res["aiSaliencyBase64"] = dl_res["aiSaliencyBase64"]

            if signal_res["verdict"] != "AUTHENTIC":
                attn_regions = dl_res.get("aiAttentionRegions") or []
                signal_res["anomalyRegions"] = (signal_res.get("anomalyRegions", []) + attn_regions)[:5]
                if dl_score >= 60:
                    tags.extend(["DL_ENSEMBLE_FAKE", "VIT_ATTENTION_HOTSPOT"])
                    if not signal_res.get("aiGeneratorSignature"):
                        if swin_p is not None and swin_p >= 0.65:
                            signal_res["aiGeneratorSignature"] = "Diffusion / Generative AI (Swin Classifier)"
                        elif dima_p is not None and dima_p >= 0.65:
                            signal_res["aiGeneratorSignature"] = "Deepfake / Synthetic Manipulation (dima806 ViT)"
                        elif vit_p is not None and vit_p >= 0.65:
                            signal_res["aiGeneratorSignature"] = "Deepfake / Synthetic Manipulation (ViT Classifier)"
                    if signal_prob < 40:
                        signal_res["primaryArtifact"] = "Neural Vision Transformer detected synthetic texture or facial generation patterns"
            else:
                if "AUTHENTIC_SENSOR" not in tags:
                    tags.append("AUTHENTIC_SENSOR")
                signal_res["primaryArtifact"] = "Verified authentic by Vision Transformers and physical sensor signal checks"

            signal_res["dlMetrics"] = {
                "dimaFakeProb": dima_p,
                "vitFakeProb": vit_p,
                "swinFakeProb": swin_p,
                "dlScore": dl_score,
                "consensus": consensus,
            }
            signal_res["technicalBreakdown"].append(
                f"PyTorch 3-Model Vision Ensemble — dima806 ViT: {round((dima_p or 0) * 100, 1)}% fake, "
                f"SDXL Swin: {round((swin_p or 0) * 100, 1)}% artificial, DeepFake ViT: {round((vit_p or 0) * 100, 1)}% fake (consensus: {consensus})."
            )

        query_text = f"{signal_res['primaryArtifact']} {' '.join(r.get('label', '') for r in signal_res.get('anomalyRegions', []))}"
        rag_docs = self.rag.retrieve("image", tags, query_text=query_text, top_k=3)
        rag_context = self.rag.format_prompt_context(rag_docs)

        mime_type = "image/png"
        lower = filename.lower()
        if lower.endswith((".jpg", ".jpeg")):
            mime_type = "image/jpeg"
        elif lower.endswith(".webp"):
            mime_type = "image/webp"

        llm_used = False
        prompt = (
            "You are a senior digital forensic analyst explaining findings to an everyday non-technical user.\n"
            "Inspect the attached image carefully for AI generation artifacts, face-swaps, splicing, object removal, or document alteration.\n"
            f"DL & CV Telemetry: {json.dumps({'signal': metrics, 'dl': signal_res.get('dlMetrics'), 'verdict': signal_res['verdict']})}\n"
            f"Flagged Regions: {json.dumps(signal_res.get('anomalyRegions', []))}\n"
            f"Metadata Findings: {json.dumps(meta)}\n\n"
            f"{rag_context}\n\n"
            "Return ONLY valid JSON:\n"
            "{\n"
            '  "visualAssessmentScore": <integer 0-100>,\n'
            '  "primaryArtifact": "<one concise headline>",\n'
            '  "aiGeneratorSignature": "<suspected AI tool/edit type or null>",\n'
            '  "plainSummary": "<2-3 crystal clear sentences in simple human language stating what is in the image, WHICH exact part has a problem (if any), and WHY>",\n'
            '  "simpleExplanation": ["<plain bullet 1>", "<plain bullet 2>", "<plain bullet 3>"],\n'
            '  "regionInsights": [\n'
            '    {"x": <0-100>, "y": <0-100>, "width": <5-80>, "height": <5-80>, "locationName": "<area>", "label": "<short issue tag>", "severity": "<HIGH|MEDIUM|LOW>", "humanReason": "<simple explanation>"}\n'
            "  ]\n"
            "}"
        )

        llm_res = self._call_gemini_json([types.Part.from_bytes(data=file_bytes, mime_type=mime_type), prompt]) if types else None
        if llm_res:
            llm_used = True
            llm_score = max(0, min(100, int(llm_res.get("visualAssessmentScore", signal_res["deepfakeProbability"]))))
            fused_prob = int(round(0.65 * signal_res["deepfakeProbability"] + 0.35 * llm_score))
            signal_res["deepfakeProbability"] = fused_prob
            signal_res["verdict"] = _recompute_verdict(fused_prob)
            signal_res["confidence"] = round(min(98.5, max(signal_res["confidence"], 88.0)), 1)
            if llm_res.get("primaryArtifact"):
                signal_res["primaryArtifact"] = str(llm_res["primaryArtifact"])
            if llm_res.get("aiGeneratorSignature"):
                signal_res["aiGeneratorSignature"] = str(llm_res["aiGeneratorSignature"])
            llm_regions = [_clamp_box(r, i) for i, r in enumerate(llm_res.get("regionInsights") or []) if isinstance(r, dict)]
            if llm_regions:
                signal_res["anomalyRegions"] = (llm_regions + signal_res.get("anomalyRegions", []))[:5]
            signal_res["plainSummary"] = str(llm_res.get("plainSummary") or "").strip()
            if isinstance(llm_res.get("simpleExplanation"), list) and llm_res["simpleExplanation"]:
                signal_res["simpleExplanation"] = [str(p) for p in llm_res["simpleExplanation"][:5]]

        if not signal_res.get("plainSummary"):
            signal_res["plainSummary"] = self.rag.build_plain_summary(
                "image",
                signal_res["verdict"],
                signal_res["deepfakeProbability"],
                signal_res.get("anomalyRegions", []),
                rag_docs,
            )
        if not signal_res.get("simpleExplanation"):
            signal_res["simpleExplanation"] = self._build_offline_simple_points(
                "image", signal_res["verdict"], signal_res.get("anomalyRegions", []), rag_docs
            )

        signal_res["ragInsights"] = rag_docs
        mode_parts = ["PyTorch 3-Model Vision Ensemble" if dl_res else None, "Signal Forensics (ELA/FFT/SRM/ORB)", "Forensic RAG", "Gemini Vision" if llm_used else None]
        signal_res["analysisMode"] = " + ".join(p for p in mode_parts if p)
        return signal_res

    # =========================================================================
    # 2. VIDEO: BATCHED PYTORCH KEYFRAMES + TEMPORAL SIGNALS + RAG + VISION LLM
    # =========================================================================
    def analyze_video(self, file_bytes: bytes, filename: str = "video.mp4") -> Dict[str, Any]:
        signal_res = analyze_video_signals(file_bytes, filename)
        tags = signal_res.pop("signalTags", [])
        keyframes_jpeg: List[bytes] = signal_res.pop("_keyframesJpeg", [])
        sampled_pil_rgb = signal_res.pop("_sampledPilRgb", [])
        signal_prob = int(signal_res["deepfakeProbability"])

        dl_res = predict_video_dl(sampled_pil_rgb, self.registry)
        if dl_res:
            dl_score = int(dl_res["dlScore"])
            interp_scores = dl_res.get("interpolatedFrameScores", [])
            for idx, fp in enumerate(signal_res.get("framePoints", [])):
                if idx < len(interp_scores):
                    fp["anomalyScore"] = int(round(0.45 * fp["anomalyScore"] + 0.55 * interp_scores[idx]))

            score_by_frame = {fp["frame"]: fp["anomalyScore"] for fp in signal_res.get("framePoints", [])}
            for snap in signal_res.get("videoSnapshots", []):
                if snap.get("frame") in score_by_frame:
                    snap["anomalyScore"] = score_by_frame[snap["frame"]]

            mean_p = dl_res["meanFakeProb"]
            p90_p = dl_res["p90FakeProb"]
            majority_fake = int(dl_res.get("majorityFakeFrames", 0))
            if majority_fake == 0 and mean_p < 0.38 and signal_prob < 48:
                fused_prob = min(34, int(round(0.35 * signal_prob + 0.65 * dl_score)))
            else:
                fused_prob = int(round(0.40 * signal_prob + 0.60 * dl_score))

            signal_res["deepfakeProbability"] = max(2, min(99, fused_prob))
            signal_res["verdict"] = _recompute_verdict(signal_res["deepfakeProbability"])
            signal_res["faceSwapDetected"] = bool(signal_res["faceSwapDetected"] or majority_fake >= 2 or p90_p >= 0.80)
            signal_res["confidence"] = round(min(98.0, max(signal_res["confidence"], 84.0)), 1)

            if signal_res["verdict"] != "AUTHENTIC" and dl_score >= 58:
                tags.append("DL_ENSEMBLE_FAKE")
            elif signal_res["verdict"] == "AUTHENTIC" and "VIDEO_AUTHENTIC_FLOW" not in tags:
                tags.append("VIDEO_AUTHENTIC_FLOW")

            signal_res["technicalBreakdown"].append(
                f"PyTorch Batched 3-Model Keyframe DL ({dl_res['framesEvaluated']} frames, majorityFake={majority_fake}): "
                f"mean={round(mean_p * 100, 1)}%, p90={round(p90_p * 100, 1)}%, temporal DL jitter={dl_res['dlTemporalJitter']:.3f}."
            )

        rag_docs = self.rag.retrieve("video", tags, query_text=" ".join(signal_res.get("technicalBreakdown", [])), top_k=3)
        rag_context = self.rag.format_prompt_context(rag_docs)

        llm_used = False
        if keyframes_jpeg and types:
            parts: List[Any] = [types.Part.from_bytes(data=kf, mime_type="image/jpeg") for kf in keyframes_jpeg]
            prompt = (
                "You are a senior video forensics expert explaining findings to an everyday user.\n"
                f"Timeline telemetry: FPS={signal_res['fps']}, Duration={signal_res['durationSeconds']}s, "
                f"TemporalConsistency={signal_res['temporalConsistencyScore']}%, FlaggedTimestamp={signal_res.get('flaggedTimestamp')}, "
                f"RiskScore={signal_res['deepfakeProbability']}%.\n"
                f"CV Flagged Regions on peak frame: {json.dumps(signal_res.get('anomalyRegions', []))}\n\n"
                f"{rag_context}\n\n"
                "Return ONLY valid JSON:\n"
                "{\n"
                '  "visualAssessmentScore": <integer 0-100>,\n'
                '  "faceSwapDetected": <true|false>,\n'
                '  "plainSummary": "<2-3 simple sentences stating whether the video is real, edited, or AI-generated, WHICH part/timestamp has the problem, and WHY>",\n'
                '  "simpleExplanation": ["<plain bullet 1>", "<plain bullet 2>", "<plain bullet 3>"],\n'
                '  "regionInsights": [\n'
                '    {"x": <0-100>, "y": <0-100>, "width": <5-80>, "height": <5-80>, "locationName": "<area>", "label": "<short tag>", "severity": "<HIGH|MEDIUM|LOW>", "humanReason": "<simple explanation>"}\n'
                "  ]\n"
                "}"
            )
            parts.append(prompt)
            llm_res = self._call_gemini_json(parts)
            if llm_res:
                llm_used = True
                llm_score = max(0, min(100, int(llm_res.get("visualAssessmentScore", signal_res["deepfakeProbability"]))))
                fused_prob = int(round(0.60 * signal_res["deepfakeProbability"] + 0.40 * llm_score))
                signal_res["deepfakeProbability"] = fused_prob
                signal_res["verdict"] = _recompute_verdict(fused_prob)
                if "faceSwapDetected" in llm_res:
                    signal_res["faceSwapDetected"] = bool(llm_res["faceSwapDetected"])
                llm_regions = [_clamp_box(r, i) for i, r in enumerate(llm_res.get("regionInsights") or []) if isinstance(r, dict)]
                if llm_regions:
                    signal_res["anomalyRegions"] = (llm_regions + signal_res.get("anomalyRegions", []))[:5]
                signal_res["plainSummary"] = str(llm_res.get("plainSummary") or "").strip()
                if isinstance(llm_res.get("simpleExplanation"), list) and llm_res["simpleExplanation"]:
                    signal_res["simpleExplanation"] = [str(p) for p in llm_res["simpleExplanation"][:5]]

        if not signal_res.get("plainSummary"):
            signal_res["plainSummary"] = self.rag.build_plain_summary(
                "video",
                signal_res["verdict"],
                signal_res["deepfakeProbability"],
                signal_res.get("anomalyRegions", []),
                rag_docs,
            )
        if not signal_res.get("simpleExplanation"):
            signal_res["simpleExplanation"] = self._build_offline_simple_points(
                "video", signal_res["verdict"], signal_res.get("anomalyRegions", []), rag_docs
            )

        signal_res["ragInsights"] = rag_docs
        mode_parts = ["PyTorch Batched 3-Model Vision" if dl_res else None, "Temporal Signals", "Forensic RAG", "Gemini Vision" if llm_used else None]
        signal_res["analysisMode"] = " + ".join(p for p in mode_parts if p)
        return signal_res

    # =========================================================================
    # 3. AUDIO: WAV2VEC2 DEEPFAKE CLASSIFIER + STFT DSP + RAG + AUDIO LLM
    # =========================================================================
    def analyze_audio(self, file_bytes: bytes, filename: str = "audio.wav") -> Dict[str, Any]:
        signal_res = analyze_audio_signals(file_bytes, filename)
        y_16k = signal_res.pop("_y16k", None)
        tags = signal_res.pop("signalTags", [])
        signal_prob = int(signal_res["deepfakeProbability"])

        dl_res = predict_audio_dl(y_16k, self.registry) if y_16k is not None else None
        if dl_res:
            dl_score = int(dl_res["dlScore"])
            mean_p = dl_res["wav2vecFakeProb"]
            fused_prob = int(round(0.65 * dl_score + 0.35 * signal_prob))
            if mean_p >= 0.88:
                fused_prob = max(fused_prob, int(round(dl_score * 0.90)))
            elif mean_p <= 0.15 and signal_prob < 45:
                fused_prob = min(fused_prob, 32)

            signal_res["deepfakeProbability"] = max(2, min(99, fused_prob))
            signal_res["verdict"] = _recompute_verdict(signal_res["deepfakeProbability"])
            signal_res["confidence"] = round(min(98.0, max(signal_res["confidence"], 84.0)), 1)

            if signal_res["verdict"] == "DEEPFAKE":
                tags.append("AUDIO_DL_SPOOF")
                if not signal_res.get("synthesizerType"):
                    signal_res["synthesizerType"] = "Wav2Vec2 Synthetic Speech Profile"
            elif signal_res["verdict"] == "AUTHENTIC":
                signal_res["synthesizerType"] = None
                if "AUDIO_AUTHENTIC_PROSODY" not in tags:
                    tags.append("AUDIO_AUTHENTIC_PROSODY")

            signal_res["dlMetrics"] = dl_res
            signal_res["technicalBreakdown"].append(
                f"PyTorch Wav2Vec2 Audio Classifier ({dl_res['chunksEvaluated']} window(s)): "
                f"mean={round(mean_p * 100, 1)}% fake, max={round(dl_res['wav2vecMaxProb'] * 100, 1)}%."
            )

        rag_docs = self.rag.retrieve("audio", tags, query_text=" ".join(signal_res.get("technicalBreakdown", [])), top_k=3)
        rag_context = self.rag.format_prompt_context(rag_docs)

        llm_used = False
        if types and len(file_bytes) <= 6 * 1024 * 1024:
            mime_type = "audio/wav"
            lower = filename.lower()
            if lower.endswith(".mp3"):
                mime_type = "audio/mp3"
            elif lower.endswith(".ogg"):
                mime_type = "audio/ogg"
            elif lower.endswith(".webm"):
                mime_type = "audio/webm"
            elif lower.endswith(".m4a"):
                mime_type = "audio/mp4"

            prompt = (
                "You are a forensic audio analyst explaining voice analysis to an everyday user.\n"
                f"Telemetry: Cutoff={signal_res['spectralCutoffHz']}Hz, PitchJitter={signal_res['pitchJitter']}, "
                f"NoiseContinuity={signal_res['backgroundNoiseContinuity']}%, DL={signal_res.get('dlMetrics')}.\n\n"
                f"{rag_context}\n\n"
                "Return ONLY valid JSON:\n"
                "{\n"
                '  "audioAssessmentScore": <integer 0-100>,\n'
                '  "synthesizerType": "<suspected tool/style or null>",\n'
                '  "plainSummary": "<2-3 simple sentences explaining whether the voice sounds real or cloned and why>",\n'
                '  "simpleExplanation": ["<plain bullet 1>", "<plain bullet 2>", "<plain bullet 3>"]\n'
                "}"
            )
            llm_res = self._call_gemini_json([types.Part.from_bytes(data=file_bytes, mime_type=mime_type), prompt])
            if llm_res:
                llm_used = True
                llm_score = max(0, min(100, int(llm_res.get("audioAssessmentScore", signal_res["deepfakeProbability"]))))
                fused_prob = int(round(0.65 * signal_res["deepfakeProbability"] + 0.35 * llm_score))
                signal_res["deepfakeProbability"] = fused_prob
                signal_res["verdict"] = _recompute_verdict(fused_prob)
                if llm_res.get("synthesizerType"):
                    signal_res["synthesizerType"] = str(llm_res["synthesizerType"])
                signal_res["plainSummary"] = str(llm_res.get("plainSummary") or "").strip()
                if isinstance(llm_res.get("simpleExplanation"), list) and llm_res["simpleExplanation"]:
                    signal_res["simpleExplanation"] = [str(p) for p in llm_res["simpleExplanation"][:5]]

        if not signal_res.get("plainSummary"):
            signal_res["plainSummary"] = self.rag.build_plain_summary(
                "audio recording", signal_res["verdict"], signal_res["deepfakeProbability"], [], rag_docs
            )
        if not signal_res.get("simpleExplanation"):
            signal_res["simpleExplanation"] = self._build_offline_simple_points(
                "audio", signal_res["verdict"], [], rag_docs
            )

        signal_res["ragInsights"] = rag_docs
        mode_parts = ["PyTorch Wav2Vec2" if dl_res else None, "STFT Acoustics", "Forensic RAG", "Gemini Audio" if llm_used else None]
        signal_res["analysisMode"] = " + ".join(p for p in mode_parts if p)
        return signal_res

    # =========================================================================
    # 4. SOCIAL LINK & REEL FORENSICS (METADATA + DL THUMBNAIL + RAG)
    # =========================================================================
    def analyze_link(self, url: str) -> Dict[str, Any]:
        signal_res = analyze_link_signals(url)
        tags = signal_res.pop("signalTags", [])
        thumb_bytes: bytes = signal_res.pop("_thumbBytes", b"")

        # If thumbnail was fetched, run full DL + Signal evaluation on it!
        dl_thumb_used = False
        if thumb_bytes:
            try:
                full_thumb = self.analyze_image(thumb_bytes, "link_thumbnail.jpg")
                dl_thumb_used = True
                signal_res["overallScore"] = full_thumb["deepfakeProbability"]
                signal_res["imageComponentScore"] = full_thumb["deepfakeProbability"]
                signal_res["verdict"] = full_thumb["verdict"]
                signal_res["anomalyRegions"] = full_thumb.get("anomalyRegions", [])
                signal_res["previewImageBase64"] = full_thumb.get("previewImageBase64")
                signal_res["aiSaliencyBase64"] = full_thumb.get("aiSaliencyBase64")
                signal_res["elaHeatmapBase64"] = full_thumb.get("elaHeatmapBase64")
                signal_res["plainSummary"] = full_thumb.get("plainSummary")
                signal_res["simpleExplanation"] = full_thumb.get("simpleExplanation")
                signal_res["ragInsights"] = full_thumb.get("ragInsights", [])
                score = signal_res["overallScore"]
                v = signal_res["verdict"]
                signal_res["viralRiskLevel"] = (
                    "CRITICAL" if v == "DEEPFAKE" and score >= 80
                    else "HIGH" if v == "DEEPFAKE"
                    else "MODERATE" if v == "SUSPICIOUS"
                    else "LOW"
                )
                signal_res["analysisMode"] = f"Live Metadata + {full_thumb.get('analysisMode', 'Thumbnail Forensics')}"
                return signal_res
            except Exception:
                pass

        rag_docs = self.rag.retrieve("link", tags, query_text=signal_res.get("findingsSummary", ""), top_k=3)
        if not signal_res.get("plainSummary"):
            signal_res["plainSummary"] = signal_res.get("findingsSummary") or self.rag.build_plain_summary(
                "social media link", signal_res["verdict"], signal_res["overallScore"], [], rag_docs
            )
        if not signal_res.get("simpleExplanation"):
            signal_res["simpleExplanation"] = self._build_offline_simple_points(
                "social link", signal_res["verdict"], [], rag_docs
            )
        signal_res["ragInsights"] = rag_docs
        signal_res["analysisMode"] = "Live Metadata + Forensic RAG" if not dl_thumb_used else "Live Metadata + DL Thumbnail Forensics"
        return signal_res

    # =========================================================================
    # 5. DETERMINISTIC FORENSIC REPORT GENERATOR
    # =========================================================================
    def generate_report(self, record: Dict[str, Any]) -> Dict[str, Any]:
        payload_bytes = json.dumps(record, sort_keys=True, default=str).encode("utf-8")
        digest = hashlib.sha256(payload_bytes).hexdigest()[:10].upper()
        cert_id = f"TL-{digest}"
        return {
            "certificateId": cert_id,
            "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "system": f"TruthLens AI Forensic Engine v{settings.version}",
            "record": record,
            "legalDisclaimer": (
                "This forensic report documents deep learning predictions, signal measurements (ELA, noise residuals, FFT/STFT), "
                "and retrieval-grounded explanations. It should be reviewed alongside contextual chain-of-custody evidence."
            ),
        }
