// What the website's free photo check may show, and so what /api/analyze/ may
// send: the Bristol type, and any check that came back red (never held back,
// the app's own rule). The written analysis, the other checks and what to do
// next belong to the app. softai sends the whole analysis; it is cut down here,
// on the server, so the rest never reaches the browser.

export interface PhotoCheckResult {
  primaryPrediction: { type: string; confidence: number };
  /** Red checks only. */
  screenings: Record<string, { status: string; recap: string }>;
}

interface Screening {
  status?: string;
  recap?: string;
}

interface FullAnalysis {
  primaryPrediction: { type: string; confidence: number };
  screenings?: Record<string, Screening> | null;
}

export function publicResult(full: FullAnalysis): PhotoCheckResult {
  const { type, confidence } = full.primaryPrediction;
  const screenings: PhotoCheckResult['screenings'] = {};
  for (const [key, check] of Object.entries(full.screenings ?? {})) {
    if (check?.status === 'red') {
      screenings[key] = { status: 'red', recap: check.recap ?? '' };
    }
  }
  return { primaryPrediction: { type, confidence }, screenings };
}

const FAILED_EVENT = `event: error\ndata: ${JSON.stringify({
  error: 'INTERNAL_ERROR',
  message: 'Analysis failed. Please try again.',
})}`;

/** One server-sent event, with a `result` cut down to its public part. */
function publicEvent(event: string): string {
  const lines = event.split(/\r?\n/);
  const name = lines.find(line => line.startsWith('event:'))?.slice(6).trim();
  if (name === 'progress' || name === 'error') return event;
  // Anything else unknown is dropped: only what is listed here goes out.
  if (name !== 'result') return '';
  try {
    const data = lines
      .filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).trimStart())
      .join('\n');
    return `event: result\ndata: ${JSON.stringify(publicResult(JSON.parse(data)))}`;
  } catch {
    return FAILED_EVENT;
  }
}

/** Runs softai's event stream through `publicEvent`, one whole event at a time. */
export function publicEventStream(): TransformStream<Uint8Array, Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';

  const send = (event: string, controller: TransformStreamDefaultController<Uint8Array>) => {
    const out = event.trim() ? publicEvent(event) : '';
    if (out) controller.enqueue(encoder.encode(`${out}\n\n`));
  };

  return new TransformStream({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true });
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() ?? '';
      for (const event of events) send(event, controller);
    },
    flush(controller) {
      send(buffer + decoder.decode(), controller);
    },
  });
}
