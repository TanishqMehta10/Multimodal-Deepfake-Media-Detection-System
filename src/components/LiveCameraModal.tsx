import React, { useRef, useState, useEffect } from 'react';
import { Camera, Video, X, Zap, Square, CircleDot } from 'lucide-react';

interface LiveCameraModalProps {
  isOpen: boolean;
  initialMode?: 'photo' | 'video';
  onClose: () => void;
  onCapturePhoto: (base64Jpeg: string) => void;
  onCaptureVideo: (videoFile: File) => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LiveCameraModal: React.FC<LiveCameraModalProps> = ({
  isOpen,
  initialMode = 'photo',
  onClose,
  onCapturePhoto,
  onCaptureVideo
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [mode, setMode] = useState<'photo' | 'video'>(initialMode);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore stop errors during teardown
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsReady(false);
    setIsRecording(false);
    setRecordSeconds(0);
  };

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, initialMode]);

  const startCamera = async () => {
    try {
      setError(null);
      setIsReady(false);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: false
      });
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch {
      setError('Unable to access camera. Please allow camera permissions in your browser.');
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !isReady) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 1280;
    canvas.height = videoRef.current.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      // High-quality JPEG matches real camera single-compression baseline for ELA
      const base64 = canvas.toDataURL('image/jpeg', 0.95);
      stopCamera();
      onCapturePhoto(base64);
      onClose();
    }
  };

  const startVideoRecording = () => {
    if (!streamRef.current || isRecording) return;
    chunksRef.current = [];
    const preferredTypes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
    const recorder = mimeType
      ? new MediaRecorder(streamRef.current, { mimeType })
      : new MediaRecorder(streamRef.current);

    recorderRef.current = recorder;
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };
    recorder.onstop = () => {
      const recordedChunks = chunksRef.current;
      if (recordedChunks.length > 0) {
        const blob = new Blob(recordedChunks, { type: mimeType || 'video/webm' });
        const file = new File([blob], `live_camera_${Date.now()}.webm`, { type: blob.type });
        stopCamera();
        onCaptureVideo(file);
        onClose();
      }
    };

    recorder.start(250);
    setIsRecording(true);
    setRecordSeconds(0);
    timerRef.current = setInterval(() => {
      setRecordSeconds((prev) => {
        if (prev + 1 >= 15) {
          stopVideoRecording();
          return 15;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const stopVideoRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      setIsRecording(false);
      recorderRef.current.stop();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
          <div className="flex items-center space-x-2">
            {mode === 'photo' ? (
              <Camera className="w-5 h-5 text-sky-400" />
            ) : (
              <Video className="w-5 h-5 text-indigo-400" />
            )}
            <h3 className="text-base font-bold text-white">
              {mode === 'photo' ? 'Live Camera Photo Check' : 'Live Camera Video Check'}
            </h3>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 mb-4 text-xs">
          <button
            disabled={isRecording}
            onClick={() => setMode('photo')}
            className={`py-2 rounded-lg font-semibold flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50 ${
              mode === 'photo' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Photo Snapshot</span>
          </button>
          <button
            disabled={isRecording}
            onClick={() => setMode('video')}
            className={`py-2 rounded-lg font-semibold flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50 ${
              mode === 'video' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Record Live Video</span>
          </button>
        </div>

        <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-video border border-slate-800 flex items-center justify-center mb-4">
          {error ? (
            <div className="p-6 text-center text-rose-400 text-xs">
              <p>{error}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onLoadedData={() => setIsReady(true)}
                className="w-full h-full object-cover"
              />
              {isRecording && (
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-600/90 text-white text-xs font-bold flex items-center space-x-1.5">
                  <CircleDot className="w-3.5 h-3.5" />
                  <span className="font-mono">{formatTimer(recordSeconds)} / 00:15</span>
                </div>
              )}
            </>
          )}
        </div>

        <p className="text-[11px] text-slate-400 mb-4">
          {mode === 'photo'
            ? 'Let camera brightness settle for ~1 second, then capture an HD snapshot.'
            : 'Record 2–15 seconds of live camera video for frame-by-frame PyTorch + temporal inspection.'}
        </p>

        <div className="flex items-center justify-end space-x-3">
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            Cancel
          </button>

          {mode === 'photo' ? (
            <button
              id="btn-capture-camera"
              disabled={!!error || !isReady}
              onClick={capturePhoto}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white flex items-center space-x-2 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>{isReady ? 'Capture & Inspect Photo' : 'Starting Camera...'}</span>
            </button>
          ) : !isRecording ? (
            <button
              id="btn-start-video-camera"
              disabled={!!error || !isReady}
              onClick={startVideoRecording}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white flex items-center space-x-2 cursor-pointer"
            >
              <Video className="w-4 h-4" />
              <span>{isReady ? 'Start Video Recording' : 'Starting Camera...'}</span>
            </button>
          ) : (
            <button
              id="btn-stop-video-camera"
              onClick={stopVideoRecording}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center space-x-2 cursor-pointer"
            >
              <Square className="w-4 h-4" />
              <span>Stop & Inspect Video</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
