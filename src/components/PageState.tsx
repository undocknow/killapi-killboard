import { AlertCircle, Inbox, LoaderCircle, RotateCcw } from 'lucide-react';

export function Loading({ label = 'Loading killmails…' }: { label?: string }) {
  return <div className="page-state"><LoaderCircle className="spin" size={22} /><span>{label}</span></div>;
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="page-state error-state"><AlertCircle size={22} /><div><strong>Could not load data</strong><p>{message}</p></div>{retry && <button className="button button-small" onClick={retry}><RotateCcw size={14} />Retry</button>}</div>;
}

export function EmptyState({ title = 'No killmails found', body = 'Try a different filter or time range.' }: { title?: string; body?: string }) {
  return <div className="page-state empty-state"><Inbox size={24} /><div><strong>{title}</strong><p>{body}</p></div></div>;
}
