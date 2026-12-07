import React, { useState } from 'react';
import { Terminal, Copy, Check, X, Server } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface FastApiDocViewerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FastApiDocViewer: React.FC<FastApiDocViewerProps> = ({ isOpen, onClose }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<'endpoints' | 'curl' | 'requirements.txt'>('endpoints');
  const [copied, setCopied] = useState<boolean>(false);

  const curlExamples = `# Health check & RAG readiness
curl http://127.0.0.1:8000/api/health

# Image Forensics (multipart upload)
curl -X POST http://127.0.0.1:8000/api/detect/image -F "file=@sample.jpg"

# Video Forensics (multipart upload)
curl -X POST http://127.0.0.1:8000/api/detect/video -F "file=@clip.mp4"

# Voice & Audio Forensics (multipart upload)
curl -X POST http://127.0.0.1:8000/api/detect/audio -F "file=@voice.wav"

# Social Link Inspection
curl -X POST http://127.0.0.1:8000/api/detect/link ^
  -H "Content-Type: application/json" ^
  -d "{\\"url\\": \\"https://www.youtube.com/watch?v=...\\"}"`;

  const requirementsCode = `fastapi>=0.110.0
uvicorn>=0.28.0
pydantic>=2.6.0
python-multipart>=0.0.9
python-dotenv>=1.0.1
google-genai>=0.1.1
pillow>=10.2.0
numpy>=1.26.0
scipy>=1.12.0
scikit-learn>=1.4.0
opencv-python-headless>=4.9.0
librosa>=0.10.1
soundfile>=0.12.1
httpx>=0.27.0
beautifulsoup4>=4.12.3`;

  const codeContent = activeTab === 'curl' ? curlExamples : activeTab === 'requirements.txt' ? requirementsCode : '';

  const copyCode = () => {
    navigator.clipboard.writeText(codeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div
        className={`relative w-full max-w-3xl border rounded-2xl p-6 shadow-2xl max-h-[88vh] flex flex-col ${
          isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        <div className={`flex items-center justify-between pb-4 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-xl border ${isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'}`}>
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                FastAPI REST & RAG Forensics API
              </h3>
              <p className="text-xs text-slate-500">
                Interactive Swagger UI available at <code>http://127.0.0.1:8000/docs</code>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`flex items-center justify-between py-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="flex space-x-2">
            {(['endpoints', 'curl', 'requirements.txt'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeTab === tab
                    ? 'bg-sky-600 text-white'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200 bg-slate-800'
                    : 'text-slate-600 hover:text-slate-900 bg-slate-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab !== 'endpoints' && (
            <button
              onClick={copyCode}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 cursor-pointer ${
                isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>

        <div className={`flex-grow overflow-y-auto py-4 font-mono text-xs p-4 rounded-xl border mt-3 ${isDark ? 'bg-slate-950 text-slate-300 border-slate-800' : 'bg-slate-900 text-slate-100 border-slate-300'}`}>
          {activeTab === 'endpoints' ? (
            <div className="space-y-3 font-sans text-xs">
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                <h4 className="font-bold text-emerald-400 mb-1 flex items-center space-x-2">
                  <Server className="w-4 h-4" />
                  <span>PowerShell Backend Start Command</span>
                </h4>
                <code className="block bg-slate-950 p-2 rounded text-emerald-300 font-mono">
                  python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
                </code>
              </div>

              <EndpointRow method="GET" path="/api/health" desc="System status, Gemini readiness & RAG KB count" />
              <EndpointRow method="POST" path="/api/detect/image" desc="Multipart or JSON base64 -> ELA, SRM noise, ORB copy-move, FFT + RAG" />
              <EndpointRow method="POST" path="/api/detect/video" desc="Multipart or JSON base64 -> Keyframe sampling, flicker timeline & keyframe ELA" />
              <EndpointRow method="POST" path="/api/detect/audio" desc="Multipart or JSON base64 -> STFT bands, 85% roll-off, YIN jitter + RAG" />
              <EndpointRow method="POST" path="/api/detect/link" desc="SSRF-safe oEmbed/OpenGraph fetch + thumbnail forensics + RAG" />
              <EndpointRow method="POST" path="/api/export-report" desc="Deterministic SHA-256 certificate JSON generation" />
            </div>
          ) : (
            <pre className="whitespace-pre-wrap">{codeContent}</pre>
          )}
        </div>
      </div>
    </div>
  );
};

const EndpointRow: React.FC<{ method: string; path: string; desc: string }> = ({ method, path, desc }) => (
  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
    <div className="flex items-center space-x-2.5">
      <span className="px-2 py-0.5 rounded font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px]">
        {method}
      </span>
      <code className="text-white font-bold">{path}</code>
    </div>
    <span className="text-slate-400 text-xs">{desc}</span>
  </div>
);
