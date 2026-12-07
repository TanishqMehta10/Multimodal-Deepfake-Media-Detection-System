"""
Forensic Retrieval-Augmented Generation (RAG) Engine.

Indexes curated digital-forensic patterns and generates both:
1. Grounded forensic context for Multimodal LLM prompts.
2. Clear, plain-human-language explanations tied to exact detected regions and metrics.
"""

import json
import os
from typing import Any, Dict, List, Optional
import numpy as np

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False


class ForensicRAG:
    """Hybrid TF-IDF + signal-tag vector retriever over the forensic knowledge base."""

    def __init__(self, kb_path: Optional[str] = None):
        if kb_path is None:
            kb_path = os.path.join(os.path.dirname(__file__), "data", "forensic_kb.json")
        with open(kb_path, "r", encoding="utf-8") as f:
            self.documents: List[Dict[str, Any]] = json.load(f)

        self._corpus = [
            " ".join([
                doc.get("modality", ""),
                " ".join(doc.get("signal_tags", [])),
                doc.get("title", ""),
                doc.get("category", ""),
                doc.get("technical_signature", ""),
                doc.get("plain_explanation", ""),
            ])
            for doc in self.documents
        ]

        if SKLEARN_AVAILABLE and self._corpus:
            self._vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
            self._matrix = self._vectorizer.fit_transform(self._corpus)
        else:
            self._vectorizer = None
            self._matrix = None

    def retrieve(
        self,
        modality: str,
        signal_tags: List[str],
        query_text: str = "",
        top_k: int = 3,
    ) -> List[Dict[str, Any]]:
        """Retrieve top-k forensic knowledge entries ranked by tag overlap + TF-IDF cosine similarity."""
        tag_set = {t.upper() for t in signal_tags}
        query_str = f"{modality} {' '.join(signal_tags)} {query_text}".strip()

        tfidf_scores = np.zeros(len(self.documents), dtype=float)
        if self._vectorizer is not None and self._matrix is not None and query_str:
            q_vec = self._vectorizer.transform([query_str])
            tfidf_scores = cosine_similarity(q_vec, self._matrix).flatten()

        scored: List[tuple[float, Dict[str, Any]]] = []
        for idx, doc in enumerate(self.documents):
            doc_mod = doc.get("modality", "")
            mod_bonus = 0.25 if doc_mod == modality else (-0.5 if doc_mod != "link" else 0.0)
            doc_tags = {t.upper() for t in doc.get("signal_tags", [])}
            tag_overlap = len(tag_set & doc_tags)
            tag_bonus = tag_overlap * 0.45
            score = float(tfidf_scores[idx]) + mod_bonus + tag_bonus
            scored.append((score, doc))

        scored.sort(key=lambda pair: pair[0], reverse=True)
        results: List[Dict[str, Any]] = []
        for score, doc in scored[:top_k]:
            if score <= 0 and results:
                continue
            results.append({
                "id": doc["id"],
                "title": doc["title"],
                "category": doc["category"],
                "severity": doc["severity"],
                "relevanceScore": round(min(99.0, max(15.0, score * 65.0)), 1),
                "plainExplanation": doc["plain_explanation"],
                "whereToLook": doc["where_to_look"],
                "technicalSignature": doc["technical_signature"],
            })
        return results

    @staticmethod
    def format_prompt_context(retrieved_docs: List[Dict[str, Any]]) -> str:
        """Formats retrieved forensic KB articles as grounded context for an LLM."""
        if not retrieved_docs:
            return "No specific forensic anomaly tags triggered."
        lines = ["Retrieved Forensic Knowledge Base Context (ground your explanation in these findings):"]
        for doc in retrieved_docs:
            lines.append(
                f"- [{doc['id']} | {doc['category']} | Severity: {doc['severity']}] "
                f"{doc['title']}: {doc['technicalSignature']} | Plain meaning: {doc['plainExplanation']}"
            )
        return "\n".join(lines)

    @staticmethod
    def build_plain_summary(
        modality: str,
        verdict: str,
        probability: int,
        regions: List[Dict[str, Any]],
        retrieved_docs: List[Dict[str, Any]],
    ) -> str:
        """Creates a single crystal-clear paragraph explaining what was found and where."""
        if verdict == "AUTHENTIC":
            return (
                f"This {modality} appears authentic ({probability}% synthetic risk). "
                "Compression levels, texture grain, and signal patterns stay consistent throughout, "
                "with no signs of tampering, splicing, or AI generation."
            )

        lead_status = (
            f"High likelihood of manipulation or AI synthesis detected ({probability}% risk)."
            if verdict == "DEEPFAKE"
            else f"Suspicious anomalies detected ({probability}% risk) — manual inspection recommended."
        )

        if regions:
            region_descriptions = []
            for r in regions[:3]:
                region_descriptions.append(f"{r.get('locationName', 'highlighted area')} ({r.get('label', 'anomaly')})")
            where_clause = " Problems were localized around: " + ", ".join(region_descriptions) + "."
        else:
            where_clause = ""

        top_reason = (
            f" {retrieved_docs[0]['plainExplanation']}"
            if retrieved_docs
            else ""
        )
        return f"{lead_status}{where_clause}{top_reason}".strip()
