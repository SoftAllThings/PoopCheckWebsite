import { useState, useRef, useCallback, useEffect, useId } from 'react';
import {
  checkArm,
  checkCampaignFor,
  markCheckDone,
  previewArm,
  registerArm,
  tagStoreLinks,
  trackCheck,
  type CheckArm,
} from '../../utils/checkTest';
import { appStoreUrl, playStoreUrl } from '../../utils/storeLinks';

interface PredictionResult {
  label: string;
  confidence: number;
}

interface AnalysisResult {
  bristolType: PredictionResult[];
  primaryPrediction: { type: string; confidence: number };
  aiScreening?: {
    general: Record<string, string>;
    conditions: Record<string, string> | null;
  };
  analysis?: string | null;
  screenings?: Record<string, { status: string; recap: string; description: string }> | null;
  actionHeroText?: string | null;
  actionToConsider?: string | null;
  actionDescription?: string | null;
}

interface ProgressEvent {
  stage: string;
  progress: number;
  label: string;
}

const ANALYZE_ENDPOINT = '/api/analyze/';

type Platform = 'ios' | 'android' | 'other';

/** The checks the app runs on a scan, for a result that came without them. */
const CHECKS = ['shape', 'mucus', 'consistency', 'color', 'blood', 'quantity'];

/** One line per Bristol type, in the words of the /bristol/ pages. */
const BRISTOL_LINES: Record<number, string> = {
  1: 'Separate hard lumps. On the Bristol scale this points to constipation.',
  2: 'Lumpy and sausage-shaped. On the Bristol scale this points to constipation.',
  3: 'Sausage-shaped with cracks on the surface. A healthy type.',
  4: 'Smooth, soft and sausage-shaped. The ideal type.',
  5: 'Soft blobs with clear edges. Slightly loose, usually normal.',
  6: 'Mushy with ragged edges. On the Bristol scale this is mild diarrhea.',
  7: 'Entirely liquid. On the Bristol scale this is diarrhea.',
};

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  // An iPad asks for the desktop site and calls itself a Mac.
  const iPad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || iPad) return 'ios';
  return 'other';
}

function bristolNumber(type: string): number {
  return parseInt(type.replace(/\D/g, ''), 10);
}

export default function PlaygroundApp() {
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dailyLimitHit, setDailyLimitHit] = useState(false);
  // The photo-check test (utils/checkTest.ts). Everyone starts on 'full' so
  // the server's HTML and the browser's first paint agree; the side only
  // shows once there is a result.
  const [arm, setArm] = useState<CheckArm>('full');
  const [isPreview, setIsPreview] = useState(false);
  const [platform, setPlatform] = useState<Platform>('other');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLLabelElement>(null);
  const inputId = useId();

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPEG or PNG).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be under 10MB.');
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
    setError(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dropRef.current?.classList.remove('border-[var(--color-primary)]');
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dropRef.current?.classList.add('border-[var(--color-primary)]');
  }, []);

  const handleDragLeave = useCallback(() => {
    dropRef.current?.classList.remove('border-[var(--color-primary)]');
  }, []);

  useEffect(() => {
    const forced = previewArm();
    const side = forced ?? checkArm();
    setArm(side);
    setIsPreview(forced !== null);
    setPlatform(detectPlatform());
    if (!forced) registerArm(side);
  }, []);

  // A result is on screen: count it, and from here on this visitor's store
  // links say which side of the test they saw.
  useEffect(() => {
    if (!result) return;
    const screenings = Object.values(result.screenings ?? {});
    trackCheck('check_result', {
      arm,
      preview: isPreview,
      bristol: bristolNumber(result.primaryPrediction.type),
      red: screenings.some(s => s.status === 'red'),
    });
    if (isPreview) return;
    markCheckDone(arm);
    tagStoreLinks();
  }, [result, arm, isPreview]);

  const analyze = useCallback(async () => {
    if (!image) return;

    trackCheck('check_started', { arm, preview: isPreview });
    setAnalyzing(true);
    setError(null);
    setProgress({ stage: 'uploading', progress: 5, label: 'Uploading image...' });

    try {
      const formData = new FormData();
      formData.append('image', image);

      const response = await fetch(ANALYZE_ENDPOINT, {
        method: 'POST',
        body: formData,
      });

      // Daily-limit: upsell to the app instead of a raw error
      if (response.status === 429) {
        trackCheck('check_limit', { arm, preview: isPreview });
        setDailyLimitHit(true);
        setAnalyzing(false);
        setProgress(null);
        return;
      }

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || `Analysis failed (${response.status})`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error('Streaming not supported');

      let buffer = '';
      let currentEventType = '';
      let currentDataLines: string[] = [];

      const processEvent = (type: string, dataStr: string) => {
        try {
          const data = JSON.parse(dataStr);
          if (type === 'progress') {
            setProgress(data as ProgressEvent);
          } else if (type === 'result') {
            setResult(data as AnalysisResult);
            setAnalyzing(false);
            setProgress(null);
          } else if (type === 'error') {
            throw new Error(data.message || 'Analysis failed');
          }
        } catch (parseErr) {
          if (!(parseErr instanceof SyntaxError)) throw parseErr;
        }
      };

      const processLine = (line: string) => {
        if (line.startsWith('event: ')) {
          // Flush any pending event before starting new one
          if (currentEventType && currentDataLines.length > 0) {
            processEvent(currentEventType, currentDataLines.join(''));
          }
          currentEventType = line.slice(7).trim();
          currentDataLines = [];
        } else if (line.startsWith('data: ')) {
          currentDataLines.push(line.slice(6));
        } else if (line === '' && currentEventType && currentDataLines.length > 0) {
          // Empty line = end of SSE event
          processEvent(currentEventType, currentDataLines.join(''));
          currentEventType = '';
          currentDataLines = [];
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          processLine(line);
        }
      }

      // Process any remaining buffer content
      if (buffer.trim()) {
        processLine(buffer);
      }
      // Flush any pending event after stream ends
      if (currentEventType && currentDataLines.length > 0) {
        processEvent(currentEventType, currentDataLines.join(''));
      }
    } catch (err) {
      trackCheck('check_error', { arm, preview: isPreview });
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setAnalyzing(false);
      setProgress(null);
    }
  }, [image, arm, isPreview]);

  const reset = useCallback(() => {
    setImage(null);
    setPreview(null);
    setResult(null);
    setError(null);
    setProgress(null);
    setAnalyzing(false);
    setDailyLimitHit(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  // Bristol type color coding
  const getBristolColor = (type: string): string => {
    const num = bristolNumber(type);
    if (num <= 2) return '#DC2626';
    if (num <= 4) return '#A3FFBF';
    return '#D97706';
  };

  const getStatusColor = (status: string): string => {
    if (status === 'green') return '#A3FFBF';
    if (status === 'yellow') return '#D97706';
    return '#DC2626';
  };

  return (
    <div>
      {dailyLimitHit ? (
        /* Daily-limit upsell — the whole point of the 1/day cap */
        <div data-track-location="check_limit" style={{
          background: 'linear-gradient(135deg, rgba(155,240,255,0.08), rgba(163,255,191,0.08))',
          borderRadius: '16px',
          border: '1px solid var(--color-border)',
          padding: '40px 24px',
          textAlign: 'center',
        }}>
          <div style={{
            width: '72px', height: '72px', margin: '0 auto 20px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, var(--color-accent), var(--color-primary))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-dark)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 6v6l4 2M12 2a10 10 0 100 20 10 10 0 000-20z" />
            </svg>
          </div>
          <h3 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '8px' }}>
            That's your free scan for today
          </h3>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '15px', maxWidth: '420px', margin: '0 auto 24px', lineHeight: 1.5 }}>
            Get unlimited AI stool analysis, daily gut scores, and pattern tracking in the PoopCheck app — free to download.
          </p>
          <a
            href="/download/"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              padding: '14px 28px', borderRadius: '9999px',
              background: 'var(--color-primary)', color: 'var(--color-text-dark)',
              fontWeight: '600', fontSize: '15px', textDecoration: 'none',
            }}
          >
            Get the app — free
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      ) : !result ? (
        /* Upload + analyze state */
        <div>
          {/* Drop zone — label so the native file picker opens without JS */}
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            style={{
              position: 'absolute',
              width: '1px',
              height: '1px',
              padding: 0,
              margin: '-1px',
              overflow: 'hidden',
              clip: 'rect(0,0,0,0)',
              whiteSpace: 'nowrap',
              border: 0,
            }}
          />
          <label
            ref={dropRef}
            htmlFor={inputId}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            style={{
              display: 'block',
              border: '2px dashed var(--color-border)',
              borderRadius: '16px',
              padding: preview ? '0' : '48px 24px',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'border-color 0.2s',
              overflow: 'hidden',
              background: 'var(--color-surface)',
            }}
          >

            {preview ? (
              <div style={{ position: 'relative' }}>
                <img
                  src={preview}
                  alt="Upload preview"
                  style={{ width: '100%', maxHeight: '400px', objectFit: 'contain', display: 'block' }}
                />
                {!analyzing && (
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); reset(); }}
                    style={{
                      position: 'absolute', top: '12px', right: '12px',
                      width: '32px', height: '32px', borderRadius: '8px',
                      background: 'rgba(0,0,0,0.7)', border: 'none',
                      color: 'white', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ) : (
              <>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5" style={{ margin: '0 auto 16px', display: 'block', opacity: 0.5 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p style={{ fontWeight: '600', marginBottom: '4px' }}>
                  Drop a photo here or click to upload
                </p>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>
                  JPEG, PNG, or WebP — max 10MB
                </p>
              </>
            )}
          </label>

          {/* Progress bar */}
          {analyzing && progress && (
            <div style={{ marginTop: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: '500' }}>{progress.label}</span>
                <span style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>{progress.progress}%</span>
              </div>
              <div style={{ height: '6px', borderRadius: '3px', background: 'var(--color-elevated)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: '3px',
                  background: 'linear-gradient(90deg, var(--color-accent), var(--color-primary))',
                  width: `${progress.progress}%`,
                  transition: 'width 0.3s ease',
                }} />
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={{
              marginTop: '16px', padding: '12px 16px', borderRadius: '12px',
              background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)',
              color: '#DC2626', fontSize: '14px',
            }}>
              {error}
            </div>
          )}

          {/* Analyze button */}
          {image && !analyzing && (
            <button
              onClick={analyze}
              style={{
                marginTop: '24px', width: '100%',
                padding: '14px 24px', borderRadius: '9999px',
                background: 'var(--color-primary)', color: 'var(--color-text-dark)',
                fontWeight: '600', fontSize: '16px', border: 'none', cursor: 'pointer',
              }}
            >
              Analyze with AI
            </button>
          )}
        </div>
      ) : arm === 'teaser' ? (
        <TeaserResult
          result={result}
          platform={platform}
          color={getBristolColor(result.primaryPrediction.type)}
          statusColor={getStatusColor}
          onReset={reset}
        />
      ) : (
        /* Results state */
        <div data-track-location="check_result">
          {/* Primary result */}
          <div style={{
            background: 'var(--color-surface)', borderRadius: '16px',
            border: '1px solid var(--color-border)', padding: '24px',
            textAlign: 'center', marginBottom: '16px',
          }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '16px',
              background: `${getBristolColor(result.primaryPrediction.type)}20`,
              color: getBristolColor(result.primaryPrediction.type),
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', fontSize: '24px', fontWeight: '700',
            }}>
              {result.primaryPrediction.type.replace('Type ', '')}
            </div>
            <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '4px' }}>
              Bristol {result.primaryPrediction.type}
            </h3>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', marginBottom: '8px' }}>
              {result.primaryPrediction.confidence.toFixed(1)}% confidence
            </p>
            {result.actionHeroText && (
              <p style={{
                display: 'inline-block', padding: '6px 16px', borderRadius: '9999px',
                background: 'var(--color-primary)', color: 'var(--color-text-dark)',
                fontSize: '13px', fontWeight: '600',
              }}>
                {result.actionHeroText}
              </p>
            )}
          </div>

          {/* Screening results */}
          {result.screenings && (
            <div style={{
              background: 'var(--color-surface)', borderRadius: '16px',
              border: '1px solid var(--color-border)', overflow: 'hidden',
              marginBottom: '16px',
            }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--color-border)' }}>
                <h4 style={{ fontWeight: '600', fontSize: '14px' }}>Health Screening</h4>
              </div>
              {Object.entries(result.screenings).map(([key, screening]) => (
                <div key={key} style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '12px 20px',
                  borderBottom: '1px solid rgba(51,51,51,0.3)',
                }}>
                  <div style={{
                    width: '10px', height: '10px', borderRadius: '50%',
                    background: getStatusColor(screening.status), flexShrink: 0,
                  }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: '500', fontSize: '14px', textTransform: 'capitalize' }}>
                      {key}
                    </div>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>
                      {screening.recap}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* AI Analysis text */}
          {result.analysis && (
            <div style={{
              background: 'var(--color-surface)', borderRadius: '16px',
              border: '1px solid var(--color-border)', padding: '20px',
              marginBottom: '16px',
            }}>
              <h4 style={{ fontWeight: '600', fontSize: '14px', marginBottom: '8px' }}>AI Analysis</h4>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', lineHeight: '1.6' }}>
                {result.analysis}
              </p>
            </div>
          )}

          {/* Action to consider */}
          {result.actionToConsider && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(155,240,255,0.1), rgba(163,255,191,0.1))',
              borderRadius: '16px', border: '1px solid var(--color-border)',
              padding: '20px', marginBottom: '16px',
            }}>
              <h4 style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px' }}>
                Action to Consider
              </h4>
              <p style={{ fontSize: '14px', fontWeight: '500', marginBottom: '8px' }}>
                {result.actionToConsider}
              </p>
              {result.actionDescription && (
                <p style={{ color: 'var(--color-text-muted)', fontSize: '13px', lineHeight: '1.5' }}>
                  {result.actionDescription}
                </p>
              )}
            </div>
          )}

          {/* CTA */}
          <div style={{
            textAlign: 'center', padding: '24px',
            background: 'var(--color-surface)', borderRadius: '16px',
            border: '1px solid var(--color-border)',
          }}>
            <p style={{ fontWeight: '600', marginBottom: '4px' }}>
              Want daily tracking & trends?
            </p>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', marginBottom: '16px' }}>
              Download PoopCheck for full gut health scoring, pattern detection, and health reports.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a
                href="/download/"
                style={{
                  padding: '10px 24px', borderRadius: '9999px',
                  background: 'var(--color-primary)', color: 'var(--color-text-dark)',
                  fontWeight: '600', fontSize: '14px', textDecoration: 'none',
                }}
              >
                Download App
              </a>
              <button
                onClick={reset}
                style={{
                  padding: '10px 24px', borderRadius: '9999px',
                  background: 'transparent', color: 'var(--color-text)',
                  fontWeight: '600', fontSize: '14px', border: '1px solid var(--color-border)',
                  cursor: 'pointer',
                }}
              >
                Analyze Another
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface TeaserResultProps {
  result: AnalysisResult;
  platform: Platform;
  color: string;
  statusColor: (status: string) => string;
  onReset: () => void;
}

/**
 * The 'teaser' side of the photo-check test: the Bristol type, any check that
 * came back red, and the way into the app. The written analysis and the other
 * checks are left off the screen; a free account sees them in the app (a
 * traffic light per check, the red ones explained). The response still holds
 * them: if this side wins, /api/analyze should stop sending them.
 */
function TeaserResult({ result, platform, color, statusColor, onReset }: TeaserResultProps) {
  const type = result.primaryPrediction.type;
  const line = BRISTOL_LINES[bristolNumber(type)];
  const screenings = Object.entries(result.screenings ?? {});
  // Never held back: a result that stands out is always explained.
  const red = screenings.filter(([, s]) => s.status === 'red');
  const held = screenings.length
    ? screenings.filter(([, s]) => s.status !== 'red').map(([key]) => key)
    : CHECKS;
  const campaign = checkCampaignFor('teaser');
  const path = typeof location === 'undefined' ? '/' : location.pathname;

  return (
    <div data-track-location="check_result">
      <div style={{
        background: 'var(--color-surface)', borderRadius: '16px',
        border: '1px solid var(--color-border)', padding: '20px 24px',
        textAlign: 'center', marginBottom: '16px',
      }}>
        <div style={{
          width: '48px', height: '48px', borderRadius: '12px',
          background: `${color}20`, color,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 12px', fontSize: '20px', fontWeight: '700',
        }}>
          {type.replace('Type ', '')}
        </div>
        <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '4px' }}>
          Bristol {type}
        </h3>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', marginBottom: line ? '8px' : 0 }}>
          {result.primaryPrediction.confidence.toFixed(1)}% confidence
        </p>
        {line && (
          <p style={{ fontSize: '15px', lineHeight: 1.5, maxWidth: '360px', margin: '0 auto' }}>
            {line}
          </p>
        )}
      </div>

      {red.length > 0 && (
        <div style={{
          background: 'var(--color-surface)', borderRadius: '16px',
          border: '1px solid var(--color-border)', overflow: 'hidden',
          marginBottom: '16px',
        }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--color-border)' }}>
            <h4 style={{ fontWeight: '600', fontSize: '14px' }}>Worth a closer look</h4>
          </div>
          {red.map(([key, screening]) => (
            <div key={key} style={{
              display: 'flex', alignItems: 'center', gap: '12px',
              padding: '12px 20px',
              borderBottom: '1px solid rgba(51,51,51,0.3)',
            }}>
              <div style={{
                width: '10px', height: '10px', borderRadius: '50%',
                background: statusColor(screening.status), flexShrink: 0,
              }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: '500', fontSize: '14px', textTransform: 'capitalize' }}>
                  {key}
                </div>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>
                  {screening.recap}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{
        background: 'linear-gradient(135deg, rgba(155,240,255,0.1), rgba(163,255,191,0.1))',
        borderRadius: '16px', border: '1px solid var(--color-border)',
        padding: '24px 20px', textAlign: 'center', marginBottom: '16px',
      }}>
        <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '16px' }}>
          See the rest in the app
        </h3>
        {/* The buttons come before the list so a phone shows them without scrolling. */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '20px' }}>
          {platform !== 'android' && (
            <StoreButton store="ios" href={appStoreUrl(path, campaign)} />
          )}
          {platform !== 'ios' && (
            <StoreButton store="android" href={playStoreUrl(path, campaign)} />
          )}
        </div>
        <div style={{
          display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
          gap: '8px', marginBottom: '16px',
        }}>
          {['written analysis', ...held].map((name) => (
            <span key={name} style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '6px 12px', borderRadius: '9999px',
              background: 'var(--color-surface)', border: '1px solid var(--color-border)',
              color: 'var(--color-text-muted)', fontSize: '13px', textTransform: 'capitalize',
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              {name}
            </span>
          ))}
        </div>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', lineHeight: 1.5, maxWidth: '400px', margin: '0 auto' }}>
          The written analysis, a traffic light for every check and your scan history. Unlimited scans, free to download.
        </p>
      </div>

      <div style={{ textAlign: 'center' }}>
        <button
          onClick={onReset}
          style={{
            padding: '10px 24px', borderRadius: '9999px',
            background: 'transparent', color: 'var(--color-text-muted)',
            fontWeight: '600', fontSize: '14px', border: 'none', cursor: 'pointer',
          }}
        >
          Analyze Another
        </button>
      </div>
    </div>
  );
}

const STORE_ICONS = {
  ios: 'M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z',
  android: 'M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 01-.61-.92V2.734a1 1 0 01.609-.92zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.199l2.302 2.302a1 1 0 010 1.38l-2.302 2.302L15.396 12l2.302-2.492zM5.864 2.658L16.8 8.99l-2.302 2.302L5.864 2.658z',
};

/** The store badges of the /download/ page, sized for the result card. */
function StoreButton({ store, href }: { store: 'ios' | 'android'; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '12px',
        minWidth: '200px', padding: '12px 24px', borderRadius: '16px',
        background: 'var(--color-text)', color: 'var(--color-bg)',
        textDecoration: 'none',
      }}
    >
      <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={STORE_ICONS[store]} />
      </svg>
      <span style={{ textAlign: 'left', lineHeight: 1.2 }}>
        <span style={{ display: 'block', fontSize: '11px', opacity: 0.75 }}>
          {store === 'ios' ? 'Download on the' : 'Get it on'}
        </span>
        <span style={{ display: 'block', fontSize: '17px', fontWeight: '700' }}>
          {store === 'ios' ? 'App Store' : 'Google Play'}
        </span>
      </span>
    </a>
  );
}
