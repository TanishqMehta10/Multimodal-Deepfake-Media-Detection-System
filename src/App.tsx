import { useState, useEffect } from 'react';
import {
  MediaCategory,
  Verdict,
  DetectionRecord,
  ImageAnalysis,
  VideoAnalysis,
  AudioAnalysis,
  LinkAnalysis,
  HealthStatus
} from './types';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { Header } from './components/Header';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ImageDetector } from './components/ImageDetector';
import { VideoDetector } from './components/VideoDetector';
import { AudioDetector } from './components/AudioDetector';
import { LinkDetector } from './components/LinkDetector';
import { HistoryLog } from './components/HistoryLog';
import { FastApiDocViewer } from './components/FastApiDocViewer';
import { LiveCameraModal } from './components/LiveCameraModal';
import { LiveMicModal } from './components/LiveMicModal';
import { ForensicReportModal } from './components/ForensicReportModal';
import { ErrorBoundary } from './components/ErrorBoundary';

const STORAGE_KEY = 'truthlens_records_v2';

async function postMediaForAnalysis<T>(
  endpoint: string,
  input: { file?: File; base64?: string; filename?: string },
  jsonField: 'imageBase64' | 'videoBase64' | 'audioBase64'
): Promise<T> {
  let response: Response;
  if (input.file) {
    const form = new FormData();
    form.append('file', input.file);
    form.append('filename', input.filename || input.file.name);
    response = await fetch(endpoint, { method: 'POST', body: form });
  } else {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        [jsonField]: input.base64,
        filename: input.filename
      })
    });
  }

  let json: any = null;
  try {
    json = await response.json();
  } catch {
    throw new Error(`Server returned HTTP ${response.status}`);
  }

  if (!response.ok || !json?.success || !json?.data) {
    throw new Error(json?.detail || json?.error || `Analysis failed (HTTP ${response.status})`);
  }
  return json.data as T;
}

function stripHeavyFields(details: any): any {
  if (!details || typeof details !== 'object') return details;
  const copy = { ...details };
  delete copy.elaHeatmapBase64;
  delete copy.fftSpectrumBase64;
  delete copy.aiSaliencyBase64;
  delete copy.flaggedKeyframeBase64;
  return copy;
}

function MainAppContent() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<'overview' | MediaCategory | 'history'>('overview');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [records, setRecords] = useState<DetectionRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as DetectionRecord[]) : [];
    } catch {
      return [];
    }
  });

  // External live capture state passed cleanly into detectors
  const [externalImageScan, setExternalImageScan] = useState<{
    imageUrl: string;
    title: string;
    analysis?: ImageAnalysis;
    isPending?: boolean;
    error?: string | null;
  } | null>(null);
  const [externalVideoScan, setExternalVideoScan] = useState<{
    videoUrl: string;
    file?: File;
    title: string;
    analysis?: VideoAnalysis;
    isPending?: boolean;
    error?: string | null;
  } | null>(null);
  const [externalAudioScan, setExternalAudioScan] = useState<{
    audioUrl: string;
    title: string;
    analysis: AudioAnalysis;
  } | null>(null);

  // Modals
  const [isFastApiModalOpen, setIsFastApiModalOpen] = useState<boolean>(false);
  const [isLiveCameraModalOpen, setIsLiveCameraModalOpen] = useState<boolean>(false);
  const [liveCameraMode, setLiveCameraMode] = useState<'photo' | 'video'>('photo');
  const [isLiveMicModalOpen, setIsLiveMicModalOpen] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [currentReportData, setCurrentReportData] = useState<{
    title: string;
    type: MediaCategory;
    verdict: Verdict;
    probability: number;
    details: any;
  } | null>(null);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await fetch('/api/health');
        if (res.ok) {
          const data = (await res.json()) as HealthStatus;
          setHealth(data);
        } else {
          setHealth(null);
        }
      } catch {
        setHealth(null);
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 25000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, 30)));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [records]);

  const handleAnalyzeImage = (input: { file?: File; base64?: string; filename?: string }) =>
    postMediaForAnalysis<ImageAnalysis>('/api/detect/image', input, 'imageBase64');

  const handleAnalyzeVideo = (input: { file?: File; base64?: string; filename?: string }) =>
    postMediaForAnalysis<VideoAnalysis>('/api/detect/video', input, 'videoBase64');

  const handleAnalyzeAudio = (input: { file?: File; base64?: string; filename?: string }) =>
    postMediaForAnalysis<AudioAnalysis>('/api/detect/audio', input, 'audioBase64');

  const handleAnalyzeLink = async (url: string): Promise<LinkAnalysis> => {
    const response = await fetch('/api/detect/link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    const json = await response.json();
    if (!response.ok || !json?.success || !json?.data) {
      throw new Error(json?.detail || json?.error || `Link inspection failed (HTTP ${response.status})`);
    }
    return json.data as LinkAnalysis;
  };

  const handleSaveToHistory = (
    type: MediaCategory,
    title: string,
    verdict: Verdict,
    probability: number,
    details: any
  ) => {
    const newRecord: DetectionRecord = {
      id: `rec-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      title,
      type,
      verdict,
      probability,
      summary: `${verdict} (${probability}%)`,
      details: stripHeavyFields(details)
    };
    setRecords((prev) => [newRecord, ...prev]);
  };

  const handleOpenReport = (
    title: string,
    type: MediaCategory,
    verdict: Verdict,
    probability: number,
    details: any
  ) => {
    setCurrentReportData({ title, type, verdict, probability, details });
    setIsReportModalOpen(true);
  };

  return (
    <div
      className={`min-h-screen font-sans transition-colors duration-200 ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="flex flex-col min-h-screen">
        <Header
          activeTab={activeTab}
          setActiveTab={(tab) => setActiveTab(tab)}
          onOpenFastApiModal={() => setIsFastApiModalOpen(true)}
          historyCount={records.length}
          health={health}
        />

        <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ErrorBoundary>
            {activeTab === 'overview' && (
              <OverviewDashboard
                onNavigate={(tab) => setActiveTab(tab)}
                onOpenFastApiModal={() => setIsFastApiModalOpen(true)}
                onOpenLiveCamera={() => {
                  setLiveCameraMode('photo');
                  setIsLiveCameraModalOpen(true);
                }}
                onOpenLiveMic={() => setIsLiveMicModalOpen(true)}
                health={health}
              />
            )}

            {activeTab === 'image' && (
              <ImageDetector
                onAnalyze={handleAnalyzeImage}
                onOpenLiveCamera={() => {
                  setLiveCameraMode('photo');
                  setIsLiveCameraModalOpen(true);
                }}
                onSaveToHistory={handleSaveToHistory}
                onOpenReport={handleOpenReport}
                externalScan={externalImageScan}
              />
            )}

            {activeTab === 'video' && (
              <VideoDetector
                onAnalyze={handleAnalyzeVideo}
                onOpenLiveVideoCamera={() => {
                  setLiveCameraMode('video');
                  setIsLiveCameraModalOpen(true);
                }}
                onSaveToHistory={handleSaveToHistory}
                onOpenReport={handleOpenReport}
                externalScan={externalVideoScan}
              />
            )}

            {activeTab === 'audio' && (
              <AudioDetector
                onAnalyze={handleAnalyzeAudio}
                onOpenLiveMic={() => setIsLiveMicModalOpen(true)}
                onSaveToHistory={handleSaveToHistory}
                onOpenReport={handleOpenReport}
                externalScan={externalAudioScan}
              />
            )}

            {activeTab === 'link' && (
              <LinkDetector
                onAnalyze={handleAnalyzeLink}
                onSaveToHistory={handleSaveToHistory}
                onOpenReport={handleOpenReport}
              />
            )}

            {activeTab === 'history' && (
              <HistoryLog
                records={records}
                onOpenReport={handleOpenReport}
                onClearHistory={() => {
                  setRecords([]);
                  localStorage.removeItem(STORAGE_KEY);
                }}
              />
            )}
          </ErrorBoundary>
        </main>

        <footer className={`border-t py-5 text-center text-xs ${isDark ? 'border-slate-800 text-slate-500 bg-slate-950' : 'border-slate-200 text-slate-500 bg-white'}`}>
          <div className="max-w-7xl mx-auto px-4">
            TruthLens AI v2.1 — Digital Media Forensics & Retrieval-Augmented Explainability
          </div>
        </footer>
      </div>

      <FastApiDocViewer isOpen={isFastApiModalOpen} onClose={() => setIsFastApiModalOpen(false)} />

      <LiveCameraModal
        isOpen={isLiveCameraModalOpen}
        initialMode={liveCameraMode}
        onClose={() => setIsLiveCameraModalOpen(false)}
        onCapturePhoto={async (base64Jpeg) => {
          const title = `Camera Photo (${new Date().toLocaleTimeString()})`;
          setActiveTab('image');
          setExternalImageScan({ imageUrl: base64Jpeg, title, isPending: true });
          try {
            const res = await handleAnalyzeImage({ base64: base64Jpeg, filename: `${title}.jpg` });
            setExternalImageScan({ imageUrl: base64Jpeg, title, analysis: res, isPending: false });
            handleSaveToHistory('image', title, res.verdict, res.deepfakeProbability, res);
          } catch (err: any) {
            setExternalImageScan({
              imageUrl: base64Jpeg,
              title,
              isPending: false,
              error: err?.message || 'Camera photo scan failed.'
            });
          }
        }}
        onCaptureVideo={async (videoFile) => {
          const videoUrl = URL.createObjectURL(videoFile);
          const title = videoFile.name;
          setActiveTab('video');
          setExternalVideoScan({ videoUrl, file: videoFile, title, isPending: true });
          try {
            const res = await handleAnalyzeVideo({ file: videoFile, filename: title });
            setExternalVideoScan({ videoUrl, file: videoFile, title, analysis: res, isPending: false });
            handleSaveToHistory('video', title, res.verdict, res.deepfakeProbability, res);
          } catch (err: any) {
            setExternalVideoScan({
              videoUrl,
              file: videoFile,
              title,
              isPending: false,
              error: err?.message || 'Camera video scan failed.'
            });
          }
        }}
      />

      <LiveMicModal
        isOpen={isLiveMicModalOpen}
        onClose={() => setIsLiveMicModalOpen(false)}
        onCaptureAudio={async (base64Wav) => {
          const title = `Voice Recording (${new Date().toLocaleTimeString()})`;
          setActiveTab('audio');
          try {
            const res = await handleAnalyzeAudio({ base64: base64Wav, filename: 'live_mic.wav' });
            setExternalAudioScan({ audioUrl: base64Wav, title, analysis: res });
            handleSaveToHistory('audio', title, res.verdict, res.deepfakeProbability, res);
          } catch (err) {
            console.error('Live mic scan failed:', err);
          }
        }}
      />

      <ForensicReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        reportData={currentReportData}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MainAppContent />
    </ThemeProvider>
  );
}
