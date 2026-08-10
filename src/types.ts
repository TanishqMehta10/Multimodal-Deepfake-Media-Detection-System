export type MediaCategory = 'image' | 'video' | 'audio' | 'link';

export type Verdict = 'DEEPFAKE' | 'AUTHENTIC' | 'SUSPICIOUS' | 'UNCERTAIN';

export interface AnomalyRegion {
  id: string;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  width: number;
  height: number;
  label: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
}

export interface ForensicMetric {
  name: string;
  score: number; // 0-100 (higher means more suspicious or authentic depending on label)
  benchmark: number;
  description: string;
  category: 'visual' | 'temporal' | 'spectral' | 'metadata';
}

export interface ImageAnalysis {
  deepfakeProbability: number; // 0 - 100
  verdict: Verdict;
  confidence: number;
  primaryArtifact: string;
  facialSymmetryScore: number;
  lightingConsistencyScore: number;
  edgeBlendingScore: number;
  noisePatternCorrelation: number;
  aiGeneratorSignature?: string; // e.g., "Midjourney v6 artifact pattern" or "Flux.1 / SDXL latent noise"
  anomalyRegions: AnomalyRegion[];
  technicalBreakdown: string[];
  simpleExplanation?: string[];
}

export interface VideoFramePoint {
  frame: number;
  timestamp: string;
  anomalyScore: number;
  flickerIndex: number;
  lipSyncOffsetMs: number;
  isKeyframe: boolean;
  notes?: string;
}

export interface VideoAnalysis {
  deepfakeProbability: number;
  verdict: Verdict;
  confidence: number;
  fps: number;
  totalFrames: number;
  durationSeconds: number;
  faceSwapDetected: boolean;
  lipSyncMismatch: boolean;
  blinkingRateAnomaly: boolean;
  temporalConsistencyScore: number;
  framePoints: VideoFramePoint[];
  technicalBreakdown: string[];
  simpleExplanation?: string[];
}

export interface SpectralFrequencyBin {
  frequencyHz: string;
  originalLevel: number;
  detectedLevel: number;
  anomalyDelta: number;
}

export interface AudioAnalysis {
  deepfakeProbability: number;
  verdict: Verdict;
  confidence: number;
  synthesizerType?: string; // e.g., "ElevenLabs Neural v2", "RVC v2 Model", "Bark TTS"
  pitchJitter: number;
  spectralCutoffHz: number;
  phaseDiscontinuityScore: number;
  backgroundNoiseContinuity: number;
  frequencyBins: SpectralFrequencyBin[];
  technicalBreakdown: string[];
  simpleExplanation?: string[];
}

export interface LinkAnalysis {
  url: string;
  platform: 'instagram' | 'youtube' | 'tiktok' | 'x' | 'generic';
  title: string;
  author: string;
  thumbnailUrl?: string;
  verdict: Verdict;
  overallScore: number;
  imageComponentScore: number;
  videoComponentScore: number;
  audioComponentScore: number;
  viralRiskLevel: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  syntheticOriginLikelihood: string;
  findingsSummary: string;
  extractedMetadata: {
    duration?: string;
    views?: string;
    publishDate?: string;
    compressionArtifacts: string;
  };
  simpleExplanation?: string[];
}

export interface DetectionRecord {
  id: string;
  timestamp: string;
  title: string;
  type: MediaCategory;
  mediaUrl?: string;
  verdict: Verdict;
  probability: number;
  summary: string;
  details: ImageAnalysis | VideoAnalysis | AudioAnalysis | LinkAnalysis;
}

export interface MediaSample {
  id: string;
  title: string;
  category: MediaCategory;
  thumbnail: string;
  mediaUrl: string;
  isDeepfake: boolean;
  description: string;
  sourceLabel: string;
}
