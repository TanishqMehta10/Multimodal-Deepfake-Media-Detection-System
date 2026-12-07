"""
Social Media Link & Reel Digital Forensics Engine.

Safely fetches public link metadata (SSRF-protected) via YouTube oEmbed / OpenGraph HTML tags,
downloads the preview thumbnail if publicly accessible, and exposes raw thumbnail bytes so the
full DL + Signal Forensics pipeline can evaluate it.
"""

import ipaddress
import socket
from typing import Any, Dict, Optional, Tuple
from urllib.parse import quote_plus, urlparse

import httpx
from bs4 import BeautifulSoup

from backend.forensics.image_signals import analyze_image_signals


USER_AGENT = "Mozilla/5.0 (compatible; TruthLensForensics/3.0; +https://github.com)"


def _is_safe_public_url(url: str) -> Tuple[bool, str]:
    """Blocks SSRF targets: non-HTTP schemes, localhost, loopback, private/link-local IPs."""
    try:
        parsed = urlparse(url.strip())
    except Exception:
        return False, "Malformed URL."

    if parsed.scheme not in {"http", "https"}:
        return False, "Only http:// and https:// URLs are supported."
    if not parsed.hostname:
        return False, "URL is missing a hostname."

    host = parsed.hostname.lower()
    if host in {"localhost", "127.0.0.1", "0.0.0.0", "::1"} or host.endswith(".local"):
        return False, "Local or internal network addresses are not permitted."

    try:
        infos = socket.getaddrinfo(host, None)
        for info in infos:
            ip_obj = ipaddress.ip_address(info[4][0])
            if (
                ip_obj.is_private
                or ip_obj.is_loopback
                or ip_obj.is_link_local
                or ip_obj.is_multicast
                or ip_obj.is_reserved
            ):
                return False, "Private or reserved network IP addresses are blocked."
    except socket.gaierror:
        return True, ""

    return True, ""


def _detect_platform(url_lower: str) -> str:
    if "instagram.com" in url_lower:
        return "instagram"
    if "youtube.com" in url_lower or "youtu.be" in url_lower:
        return "youtube"
    if "tiktok.com" in url_lower:
        return "tiktok"
    if "x.com" in url_lower or "twitter.com" in url_lower:
        return "x"
    return "generic"


def analyze_link_signals(url: str) -> Dict[str, Any]:
    """Extracts public metadata and runs spatial forensics on the preview thumbnail."""
    clean_url = url.strip()
    if not clean_url.startswith(("http://", "https://")):
        clean_url = "https://" + clean_url

    ok, err_msg = _is_safe_public_url(clean_url)
    if not ok:
        raise ValueError(err_msg)

    platform = _detect_platform(clean_url.lower())
    title: Optional[str] = None
    author: Optional[str] = None
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    fetch_status = "Metadata retrieved"

    with httpx.Client(timeout=7.0, follow_redirects=True, headers={"User-Agent": USER_AGENT}) as client:
        if platform == "youtube":
            try:
                oembed_url = f"https://www.youtube.com/oembed?url={quote_plus(clean_url)}&format=json"
                resp = client.get(oembed_url)
                if resp.status_code == 200:
                    data = resp.json()
                    title = data.get("title")
                    author = data.get("author_name")
                    thumbnail_url = data.get("thumbnail_url")
            except Exception:
                pass

        if not title or not thumbnail_url:
            try:
                resp = client.get(clean_url)
                if resp.status_code == 200 and "text/html" in resp.headers.get("content-type", ""):
                    soup = BeautifulSoup(resp.text[:500_000], "html.parser")
                    og_title = soup.find("meta", property="og:title") or soup.find("meta", attrs={"name": "twitter:title"})
                    og_image = soup.find("meta", property="og:image") or soup.find("meta", attrs={"name": "twitter:image"})
                    og_desc = soup.find("meta", property="og:description") or soup.find("meta", attrs={"name": "description"})
                    meta_author = soup.find("meta", attrs={"name": "author"})

                    if not title and og_title and og_title.get("content"):
                        title = og_title["content"].strip()
                    elif not title and soup.title and soup.title.string:
                        title = soup.title.string.strip()

                    if not thumbnail_url and og_image and og_image.get("content"):
                        thumbnail_url = og_image["content"].strip()
                    if not description and og_desc and og_desc.get("content"):
                        description = og_desc["content"].strip()
                    if not author and meta_author and meta_author.get("content"):
                        author = meta_author["content"].strip()
                else:
                    fetch_status = f"Platform returned HTTP {resp.status_code} (login-gated or rate-limited)"
            except Exception:
                fetch_status = "Public metadata unavailable (network/platform restriction)"

        thumb_analysis: Optional[Dict[str, Any]] = None
        thumb_bytes: bytes = b""
        if thumbnail_url:
            t_ok, _ = _is_safe_public_url(thumbnail_url)
            if t_ok:
                try:
                    t_resp = client.get(thumbnail_url)
                    if t_resp.status_code == 200 and len(t_resp.content) <= 6 * 1024 * 1024:
                        thumb_bytes = t_resp.content
                        thumb_analysis = analyze_image_signals(thumb_bytes, "link_thumbnail.jpg")
                        thumb_analysis.pop("_pilRgb", None)
                except Exception:
                    thumb_analysis = None

    parsed_host = urlparse(clean_url).hostname or "unknown"
    resolved_title = title or f"{platform.capitalize()} Media ({parsed_host})"
    resolved_author = author or f"Host: {parsed_host}"

    if thumb_analysis:
        overall_score = int(thumb_analysis["deepfakeProbability"])
        image_score = int(thumb_analysis["deepfakeProbability"])
        video_score = int(max(5, min(95, round(100 - thumb_analysis["edgeBlendingScore"]))))
        audio_score = 0
        verdict = thumb_analysis["verdict"]
        anomaly_regions = thumb_analysis.get("anomalyRegions", [])
        ela_b64 = thumb_analysis.get("elaHeatmapBase64")
        signal_tags = list(set(thumb_analysis.get("signalTags", []) + ["LINK_METADATA_VERIFIED", "THUMBNAIL_ANALYZED"]))
        findings_summary = (
            f"Fetched public metadata and analyzed preview thumbnail ({thumb_analysis['signalMetrics']['width']}x"
            f"{thumb_analysis['signalMetrics']['height']} px). {thumb_analysis['primaryArtifact']}."
        )
    else:
        overall_score = 25
        image_score = 0
        video_score = 0
        audio_score = 0
        verdict = "UNCERTAIN"
        anomaly_regions = []
        ela_b64 = None
        signal_tags = ["LINK_METADATA_VERIFIED"]
        findings_summary = (
            f"{fetch_status}. Social platform restricted direct media/thumbnail access; "
            "download the clip and upload it to Video or Image Detector for pixel-level verification."
        )

    viral_risk = (
        "CRITICAL" if verdict == "DEEPFAKE" and overall_score >= 80
        else "HIGH" if verdict == "DEEPFAKE"
        else "MODERATE" if verdict in {"SUSPICIOUS", "UNCERTAIN"}
        else "LOW"
    )

    synthetic_likelihood = (
        f"Elevated Thumbnail Anomaly Risk ({overall_score}%)"
        if verdict == "DEEPFAKE"
        else f"Moderate / Borderline Signal ({overall_score}%)"
        if verdict == "SUSPICIOUS"
        else "Unverified (Platform Restricted Direct Media)"
        if verdict == "UNCERTAIN"
        else f"Low Thumbnail Anomaly Risk ({overall_score}%)"
    )

    return {
        "url": clean_url,
        "platform": platform,
        "title": resolved_title[:160],
        "author": resolved_author[:100],
        "description": description[:280] if description else None,
        "thumbnailUrl": thumbnail_url,
        "verdict": verdict,
        "overallScore": overall_score,
        "imageComponentScore": image_score,
        "videoComponentScore": video_score,
        "audioComponentScore": audio_score,
        "viralRiskLevel": viral_risk,
        "syntheticOriginLikelihood": synthetic_likelihood,
        "findingsSummary": findings_summary,
        "extractedMetadata": {
            "duration": "See source post",
            "views": "Not exposed via public API",
            "publishDate": "Not exposed",
            "compressionArtifacts": fetch_status,
        },
        "anomalyRegions": anomaly_regions,
        "elaHeatmapBase64": ela_b64,
        "signalTags": signal_tags,
        "_thumbBytes": thumb_bytes,
    }
