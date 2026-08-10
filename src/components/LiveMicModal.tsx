import React, { useRef, useState, useEffect } from 'react';
import { Mic, X, Radio, Square, RefreshCw, Zap } from 'lucide-react';

interface LiveMicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCaptureAudio: (base64Audio: string) => void;
}

export const LiveMicModal: React.FC<LiveMicModalProps> = ({
  isOpen,
  onClose,
  onCaptureAudio
}) => {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordTime, setRecordTime] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) {
      stopRecording();
      setRecordTime(0);
    }
  }, [isOpen]);

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/mp3' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result as string;
          onCaptureAudio(base64);
          onClose();
        };
        reader.readAsDataURL(blob);

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);

      setRecordTime(0);
      timerRef.current = setInterval(() => {
        setRecordTime((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      setError('Microphone access denied or unavailable.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-emerald-500/30 rounded-2xl p-6 shadow-[0_0_50px_rgba(16,185,129,0.3)] text-center">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
          <div className="flex items-center space-x-2">
            <Radio className="w-5 h-5 text-emerald-400 animate-pulse" />
            <h3 className="text-lg font-bold text-white">Live Microphone Voice Scan</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visualizer & Timer */}
        <div className="p-8 rounded-xl bg-slate-950 border border-white/10 mb-6 flex flex-col items-center justify-center space-y-4">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
            isRecording ? 'bg-rose-500/20 border-2 border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.5)]' : 'bg-emerald-500/10 border border-emerald-400/30'
          }`}>
            <Mic className={`w-8 h-8 ${isRecording ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`} />
          </div>

          <div>
            <div className="text-2xl font-black text-white font-mono">00:0{recordTime}</div>
            <p className="text-xs text-slate-400 mt-1">
              {isRecording ? 'Recording voice sample...' : 'Press Start to record 5-10 seconds of speech'}
            </p>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center space-x-3">
          {!isRecording ? (
            <button
              id="btn-start-recording"
              onClick={startRecording}
              className="px-6 py-3 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.4)] flex items-center space-x-2 cursor-pointer"
            >
              <Radio className="w-4 h-4" />
              <span>Start Voice Recording</span>
            </button>
          ) : (
            <button
              id="btn-stop-recording"
              onClick={stopRecording}
              className="px-6 py-3 rounded-xl font-bold text-xs bg-rose-500 hover:bg-rose-400 text-white shadow-[0_0_20px_rgba(244,63,94,0.4)] flex items-center space-x-2 cursor-pointer"
            >
              <Square className="w-4 h-4" />
              <span>Stop & Run Detection</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
