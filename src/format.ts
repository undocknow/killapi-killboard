export function formatIsk(value: number | null | undefined): string {
  const amount = Number(value || 0);
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(2)}b ISK`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(2)}m ISK`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}k ISK`;
  return `${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} ISK`;
}

export function formatNumber(value: number | null | undefined): string {
  return Number(value || 0).toLocaleString();
}

export function formatTime(value: string | undefined): string {
  if (!value) return 'Unknown time';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}, ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC', hour12: false })} EVE`;
}

export function relativeTime(value: string | undefined): string {
  if (!value) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function eveImageSize(size: number): number {
  return [32, 64, 128, 256, 512, 1024].find((candidate) => candidate >= size) || 1024;
}

export function shipImage(typeId: number | null | undefined, size = 64): string | undefined {
  return typeId ? `https://images.evetech.net/types/${typeId}/icon?size=${eveImageSize(size)}` : undefined;
}

export function shipRender(typeId: number | null | undefined, size = 256): string | undefined {
  return typeId ? `https://images.evetech.net/types/${typeId}/render?size=${eveImageSize(size)}` : undefined;
}

export function characterImage(id: number | null | undefined, size = 64): string | undefined {
  return id ? `https://images.evetech.net/characters/${id}/portrait?size=${eveImageSize(size)}` : undefined;
}

export function entityImage(kind: string, id: number | null | undefined, size = 64): string | undefined {
  if (!id) return undefined;
  const imageSize = eveImageSize(size);
  if (kind === 'corporation') return `https://images.evetech.net/corporations/${id}/logo?size=${imageSize}`;
  if (kind === 'alliance') return `https://images.evetech.net/alliances/${id}/logo?size=${imageSize}`;
  return characterImage(id, size);
}

export function securityClass(security: number | null | undefined): string {
  if (security === null || security === undefined) return 'unknown';
  if (security >= 0.5) return 'high';
  if (security > 0) return 'low';
  return 'null';
}

export function streamProtocolLabel(protocol: string): string {
  return ({
    native: 'Native SSE',
    evekill: 'EVE-KILL SSE',
    'kms-full': 'killmail.stream full',
    'kms-fast': 'killmail.stream fast',
    redisq: 'RedisQ',
    socket: 'SocketKill HTTP',
  } as Record<string, string>)[protocol] || protocol;
}
