export type MediaCategory = 'image' | 'video' | 'audio' | 'link';

export type Verdict = 'DEEPFAKE' | 'AUTHENTIC' | 'SUSPICIOUS' | 'UNCERTAIN';

export interface AnomalyRegion {
  id: string;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  width: number;
  height: number;
  locationName?: string;
  label: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  humanReason?: string;
}

export interface RagInsight {
  id: string;
  title: string;
  category: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  relevanceScore: number;
  plainExplanation: string;
  whereToLook: string;
  technicalSignature?: string;
}

export interface ImageAnalysis {
  deepfakeProbability: number;
  verdict: Verdict;
  confidence: number;
  primaryArtifact: string;
  facialSymmetryScore: number;
  lightingConsistencyScore: number;
  edgeBlendingScore: number;
  noisePatternCorrelation: number;
  aiGeneratorSignature?: string | null;
  anomalyRegions: AnomalyRegion[];
  technicalBreakdown: string[];
  simpleExplanation?: string[];
  plainSummary?: string;
  ragInsights?: RagInsight[];
  analysisMode?: string;
  previewImageBase64?: string;
  elaHeatmapBase64?: string;
  fftSpectrumBase64?: string;
  aiSaliencyBase64?: string;
  dlMetrics?: {
    dimaFakeProb?: number | null;
    vitFakeProb?: number | null;
    swinFakeProb?: number | null;
    dlScore?: number;
    consensus?: string;
  };
  metadataFindings?: {
    hasCameraExif?: boolean;
    cameraModel?: string | null;
    software?: string | null;
    aiTags?: string[];
    editingTags?: string[];
  };
}

export interface VideoSnapshot {
  frame: number;
  timestamp: string;
  anomalyScore: number;
  imageBase64: string;
}

export interface VideoFramePoint {
  frame: number;
  timestamp: string;
  anomalyScore: number;
  flickerIndex: number;
  lipSyncOffsetMs: number;
  isKeyframe: boolean;
  notes?: string | null;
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
  anomalyRegions?: AnomalyRegion[];
  flaggedKeyframeBase64?: string;
  videoSnapshots?: VideoSnapshot[];
  flaggedTimestamp?: string;
  elaHeatmapBase64?: string;
  technicalBreakdown: string[];
  simpleExplanation?: string[];
  plainSummary?: string;
  ragInsights?: RagInsight[];
  analysisMode?: string;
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
  synthesizerType?: string | null;
  durationSeconds?: number;
  sampleRateHz?: number;
  waveformPreviewBase64?: string;
  pitchJitter: number;
  spectralCutoffHz: number;
  phaseDiscontinuityScore: number;
  backgroundNoiseContinuity: number;
  frequencyBins: SpectralFrequencyBin[];
  technicalBreakdown: string[];
  simpleExplanation?: string[];
  plainSummary?: string;
  ragInsights?: RagInsight[];
  analysisMode?: string;
}

export interface LinkAnalysis {
  url: string;
  platform: 'instagram' | 'youtube' | 'tiktok' | 'x' | 'generic';
  title: string;
  author: string;
  description?: string | null;
  thumbnailUrl?: string | null;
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
  anomalyRegions?: AnomalyRegion[];
  previewImageBase64?: string | null;
  aiSaliencyBase64?: string | null;
  elaHeatmapBase64?: string | null;
  simpleExplanation?: string[];
  plainSummary?: string;
  ragInsights?: RagInsight[];
  analysisMode?: string;
}

export interface HealthStatus {
  status: string;
  version: string;
  geminiConfigured: boolean;
  ragKbCount: number;
  maxUploadMb: number;
  dlStatus?: {
    dlEnabled: boolean;
    device: string;
    modelsLoaded: {
      imageDima?: boolean;
      imageVit: boolean;
      imageSwin: boolean;
      audioWav2vec: boolean;
    };
    customWeightsDetected?: string[];
  };
}

export interface DetectionRecord {
  id: string;
  timestamp: string;
  title: string;
  type: MediaCategory;
  verdict: Verdict;
  probability: number;
  summary: string;
  details: ImageAnalysis | VideoAnalysis | AudioAnalysis | LinkAnalysis;
}
