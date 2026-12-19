import { apiUrl } from './api';

export type StreamProtocol = 'native' | 'evekill' | 'kms-full' | 'kms-fast' | 'redisq' | 'socket';
export type StreamStatus = 'connecting' | 'live' | 'retrying' | 'closed' | 'error';

export interface StreamEvent {
  id: string;
  data: unknown;
}

export interface StreamOptions {
  protocol: StreamProtocol;
  queueId?: string;
  topics?: string;
  since?: string;
  include?: string;
  onEvent: (event: StreamEvent) => void;
  onStatus: (status: StreamStatus, error?: string) => void;
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    if (signal.aborted) onAbort();
    else signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function startStream(options: StreamOptions): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  let eventSource: EventSource | undefined;
  let socketSid: string | undefined;
  let closed = false;

  const emit = (data: unknown, id: string | number) => {
    options.onEvent({ id: String(id), data });
  };
  const close = () => {
    if (closed) return;
    closed = true;
    controller.abort();
    eventSource?.close();
    if (socketSid) {
      const url = new URL(apiUrl('/socket.io/'));
      url.searchParams.set('EIO', '4');
      url.searchParams.set('transport', 'polling');
      url.searchParams.set('sid', socketSid);
      void fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '1' }).catch(() => {});
      socketSid = undefined;
    }
    options.onStatus('closed');
  };
  const json = async (url: URL) => {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  };
  const poll = async () => {
    const queue = options.queueId || 'killboard-demo';
    while (!signal.aborted) {
      const url = options.protocol === 'redisq'
        ? new URL(apiUrl('/listen.php'))
        : new URL(apiUrl(`/poll/${encodeURIComponent(queue)}`));
      if (options.protocol === 'redisq') {
        url.searchParams.set('queueID', queue);
        url.searchParams.set('ttw', '10');
      } else {
        url.searchParams.set('stream', options.protocol === 'kms-fast' ? 'fast' : 'full');
        url.searchParams.set('ttw', '20');
      }
      try {
        const data = await json(url);
        if (options.protocol === 'redisq') {
          if (data.package) emit(data.package.killmail || data.package, data.package.killID || data.package.killmail_id);
        } else if (Array.isArray(data)) {
          data.forEach((record) => emit(record, record.killmail_id || record.killID || record.id));
        }
        options.onStatus('live');
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') break;
        options.onStatus('retrying', error instanceof Error ? error.message : String(error));
        try { await sleep(3000, signal); } catch { break; }
      }
    }
  };
  const socketUrl = (sid?: string) => {
    const url = new URL(apiUrl('/socket.io/'));
    url.searchParams.set('EIO', '4');
    url.searchParams.set('transport', 'polling');
    url.searchParams.set('_', String(Date.now()));
    if (sid) url.searchParams.set('sid', sid);
    return url;
  };
  const socketText = async (url: URL, init: RequestInit = {}) => {
    const response = await fetch(url, { ...init, signal });
    const body = await response.text();
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${body.slice(0, 120)}`);
    return body;
  };
  const socketSession = async () => {
    const handshake = await socketText(socketUrl());
    if (!handshake.startsWith('0')) throw new Error('Unexpected Engine.IO handshake');
    const sid = JSON.parse(handshake.slice(1)).sid;
    socketSid = sid;
    const url = socketUrl(sid);
    const post = { method: 'POST', headers: { 'Content-Type': 'text/plain' } };
    await socketText(url, { ...post, body: '40' });
    options.onStatus('live');
    while (!signal.aborted) {
      const payload = await socketText(url);
      for (const packet of payload.split('\u001e')) {
        if (packet === '2') {
          await socketText(url, { ...post, body: '3' });
        } else if (packet.startsWith('42')) {
          const event = JSON.parse(packet.slice(2));
          if (event[0] === 'raw-kill') emit(event[1], event[1].id || event[1].killID);
        }
      }
    }
  };
  const pollSocket = async () => {
    while (!signal.aborted) {
      try { await socketSession(); } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') break;
        options.onStatus('retrying', error instanceof Error ? error.message : String(error));
        try { await sleep(3000, signal); } catch { break; }
      }
    }
  };
  const connectSse = () => {
    const url = options.protocol === 'native'
      ? new URL(apiUrl('/v1/stream'))
      : new URL(apiUrl('/api/feed/stream'));
    if (options.protocol === 'native') {
      if (options.since !== undefined) url.searchParams.set('since', options.since);
      url.searchParams.set('include', options.include || 'summary');
    } else {
      url.searchParams.set('topics', options.topics || 'all');
    }
    eventSource = new EventSource(url);
    eventSource.onopen = () => options.onStatus('live');
    eventSource.onmessage = (event) => {
      let data: unknown = event.data;
      try { data = JSON.parse(event.data); } catch { /* Plain-text frame. */ }
      emit(data, event.lastEventId);
    };
    eventSource.addEventListener('killmail', (event) => {
      let data: unknown = event.data;
      try { data = JSON.parse(event.data); } catch { /* Plain-text frame. */ }
      emit(data, event.lastEventId);
    });
    eventSource.addEventListener('lagged', (event) => emit(event.data, event.lastEventId));
    eventSource.onerror = () => options.onStatus('retrying');
  };

  options.onStatus('connecting');
  if (options.protocol === 'native' || options.protocol === 'evekill') connectSse();
  else if (options.protocol === 'socket') void pollSocket();
  else void poll();
  return close;
}
