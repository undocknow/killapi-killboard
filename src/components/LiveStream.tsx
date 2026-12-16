import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Radio, Wifi } from 'lucide-react';
import { formatTime, relativeTime, streamProtocolLabel } from '../format';
import { startStream, type StreamEvent, type StreamProtocol, type StreamStatus } from '../stream';

function eventRecord(event: StreamEvent): Record<string, unknown> {
  if (event.data && typeof event.data === 'object') return event.data as Record<string, unknown>;
  return { data: event.data };
}

function eventId(event: StreamEvent): string {
  const record = eventRecord(event);
  const summary = record.summary as Record<string, unknown> | undefined;
  return String(record.killmail_id || record.killID || record.id || summary?.killmail_id || event.id || '—');
}

function eventTime(event: StreamEvent): string | undefined {
  const record = eventRecord(event);
  const summary = record.summary as Record<string, unknown> | undefined;
  return (record.killmail_time || record.time || summary?.killmail_time) as string | undefined;
}

export function LiveStream() {
  const [protocol, setProtocol] = useState<StreamProtocol>('evekill');
  const [queueId, setQueueId] = useState('killboard-demo');
  const [topics, setTopics] = useState('all');
  const [status, setStatus] = useState<StreamStatus>('connecting');
  const [statusError, setStatusError] = useState('');
  const [events, setEvents] = useState<StreamEvent[]>([]);

  useEffect(() => {
    const close = startStream({
      protocol,
      queueId,
      topics,
      onEvent: (event) => setEvents((current) => [event, ...current].slice(0, 8)),
      onStatus: (next, error) => { setStatus(next); setStatusError(error || ''); },
    });
    return close;
  }, [protocol, queueId, topics]);

  return (
    <section className="panel live-panel" id="live">
      <div className="panel-heading"><div><span className="eyebrow">REALTIME</span><h2><Radio size={18} /> Live stream</h2></div><span className={`status-badge status-${status}`}><i />{status === 'live' ? 'Live' : status === 'retrying' ? 'Retrying' : status === 'connecting' ? 'Connecting' : 'Offline'}</span></div>
      <div className="stream-controls">
        <label className="field-label">Protocol<select value={protocol} onChange={(event) => setProtocol(event.target.value as StreamProtocol)}>{(['evekill', 'native', 'kms-full', 'kms-fast', 'redisq', 'socket'] as StreamProtocol[]).map((value) => <option value={value} key={value}>{streamProtocolLabel(value)}</option>)}</select></label>
        {protocol === 'evekill' && <label className="field-label">Topics<input value={topics} onChange={(event) => setTopics(event.target.value)} /></label>}
        {['kms-full', 'kms-fast', 'redisq'].includes(protocol) && <label className="field-label">Queue ID<input value={queueId} onChange={(event) => setQueueId(event.target.value)} maxLength={128} /></label>}
      </div>
      {statusError && <p className="inline-error">{statusError}</p>}
      <div className="live-events">
        {events.length === 0 ? <div className="empty-state"><Activity size={18} /><span>Waiting for the next event…</span></div> : events.map((event, index) => {
          const id = eventId(event);
          return <Link className="live-event" to={`/killmail/${id}`} key={`${event.id}-${index}`}><span className="live-event-dot" /><span><strong>killmail {id}</strong><small>{formatTime(eventTime(event))}</small></span><span className="live-event-time">{relativeTime(eventTime(event))}</span><Wifi size={13} /></Link>;
        })}
      </div>
      <p className="panel-footnote">SSE resumes by event ID. Queue protocols retain their server-side cursor. No WebSocket required.</p>
    </section>
  );
}
