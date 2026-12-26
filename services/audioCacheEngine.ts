// Pure cache/queue logic; no React, permissions, identifiers, analytics or background service.
export interface CacheFileInfo { exists: boolean; isDirectory?: boolean; size?: number; md5?: string }
export interface CacheDownloadResult { status: number; headers: Record<string, string>; md5?: string }
export interface CacheDownload {
  downloadAsync: () => Promise<CacheDownloadResult | undefined>;
  pauseAsync: () => Promise<unknown>;
}
export interface CacheFileSystem {
  documentDirectory: string | null;
  getInfoAsync: (uri: string, options?: { md5: boolean }) => Promise<CacheFileInfo>;
  makeDirectoryAsync: (uri: string, options: { intermediates: boolean }) => Promise<void>;
  readDirectoryAsync: (uri: string) => Promise<string[]>;
  readAsStringAsync: (uri: string, options?: { encoding: 'base64'; position: number; length: number }) => Promise<string>;
  writeAsStringAsync: (uri: string, value: string) => Promise<void>;
  moveAsync: (options: { from: string; to: string }) => Promise<void>;
  deleteAsync: (uri: string, options: { idempotent: boolean }) => Promise<void>;
  createDownloadResumable: (url: string, uri: string, options: { md5: boolean; headers: Record<string, string> }, progress: (data: { totalBytesWritten: number; totalBytesExpectedToWrite: number }) => void) => CacheDownload;
}
interface CacheOptions {
  loadFileSystem: () => Promise<CacheFileSystem | null>;
  files: readonly string[]; baseUrl: string; concurrency: number; attempts: number;
  backoffMs: number; timeoutMs: number; maxFileBytes: number;
}
interface Job { file: string; epoch: number; promise: Promise<string | null>; resolve: (value: string | null) => void }
class PermanentDownloadError extends Error {}
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function decodeHeader(base64: string): number[] {
  let bits = 0, value = 0;
  const bytes: number[] = [];
  for (const character of base64) {
    const digit = alphabet.indexOf(character);
    if (digit < 0) continue;
    value = (value << 6) | digit; bits += 6;
    if (bits >= 8) { bits -= 8; bytes.push((value >> bits) & 255); }
  }
  return bytes;
}
function uint32(bytes: number[], at: number): number {
  return ((bytes[at] || 0) * 0x1000000) + ((bytes[at + 1] || 0) << 16) + ((bytes[at + 2] || 0) << 8) + (bytes[at + 3] || 0);
}
async function completeMp4(fs: CacheFileSystem, uri: string, size: number): Promise<boolean> {
  let offset = 0, hasMedia = false, hasMetadata = false;
  for (let count = 0; offset < size && count < 128; count++) {
    const bytes = decodeHeader(await fs.readAsStringAsync(uri, { encoding: 'base64', position: offset, length: Math.min(16, size - offset) }));
    if (bytes.length < 8) return false;
    const type = String.fromCharCode(...bytes.slice(4, 8));
    if (offset === 0 && type !== 'ftyp') return false;
    let length = uint32(bytes, 0), headerLength = 8;
    if (length === 1) {
      if (bytes.length < 16) return false;
      length = uint32(bytes, 8) * 0x100000000 + uint32(bytes, 12); headerLength = 16;
    } else if (length === 0) length = size - offset;
    if (length < headerLength || offset + length > size) return false;
    if (type === 'mdat') hasMedia = true;
    if (type === 'moov') hasMetadata = true;
    offset += length;
  }
  return offset === size && hasMedia && hasMetadata;
}
export function createAudioCache(options: CacheOptions) {
  const allowed = new Set(options.files);
  const queue: Job[] = [], jobs = new Map<string, Job>();
  const cancellations = new Set<() => void>();
  let enabled = false, epoch = 0, running = 0, sequence = 0;
  let storage: Promise<{ fs: CacheFileSystem; directory: string } | null> | null = null;
  async function remove(fs: CacheFileSystem, uri: string) {
    try { await fs.deleteAsync(uri, { idempotent: true }); } catch { /* Private storage may be full/unavailable. */ }
  }
  async function getStorage() {
    if (!enabled) return null;
    if (!storage) storage = (async () => {
      try {
        const fs = await options.loadFileSystem();
        if (!fs?.documentDirectory?.startsWith('file://')) return null;
        // Durable app-private offline cache, not gallery, shared storage or OS-purgeable temp cache.
        const directory = `${fs.documentDirectory}huroofi-audio-cache-v1/`;
        await fs.makeDirectoryAsync(directory, { intermediates: true });
        // An interrupted process can leave temp files, never playable files.
        const entries = await fs.readDirectoryAsync(directory);
        for (const entry of entries) {
          if (/^[a-zA-Z0-9_.-]+\.(part|tmp)$/.test(entry)) await remove(fs, `${directory}${entry}`);
        }
        return { fs, directory };
      } catch { return null; }
    })();
    return storage;
  }
  async function inspect(fs: CacheFileSystem, uri: string) {
    const info = await fs.getInfoAsync(uri, { md5: true });
    if (!info.exists || info.isDirectory || !info.md5 || !info.size || info.size < 16 || info.size > options.maxFileBytes) return null;
    return await completeMp4(fs, uri, info.size) ? { size: info.size, md5: info.md5 } : null;
  }
  async function get(file: string): Promise<string | null> {
    try {
      if (!allowed.has(file)) return null;
      const local = await getStorage();
      if (!local) return null;
      const uri = `${local.directory}${file}`;
      const record = JSON.parse(await local.fs.readAsStringAsync(`${uri}.json`));
      if (record.version !== 1 || record.file !== file) return null;
      const info = await inspect(local.fs, uri);
      return info && info.size === record.size && info.md5 === record.md5 ? uri : null;
    } catch { return null; }
  }
  function current(job: Job) { return enabled && job.epoch === epoch; }
  async function transfer(fs: CacheFileSystem, uri: string, file: string): Promise<CacheDownloadResult> {
    let handle: CacheDownload | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancel: (() => void) | null = null;
    let cancelled = false;
    let finished = false;
    let task: Promise<CacheDownloadResult | undefined> | null = null;
    try {
      const interrupted = new Promise<never>((_, reject) => {
        cancel = () => { cancelled = true; reject(new Error('Download paused')); };
        cancellations.add(cancel);
        timer = setTimeout(() => { cancelled = true; reject(new Error('Download timeout')); }, options.timeoutMs);
        handle = fs.createDownloadResumable(`${options.baseUrl}${encodeURIComponent(file)}`, uri,
          { md5: true, headers: { Accept: 'application/octet-stream' } }, progress => {
            if (progress.totalBytesWritten > options.maxFileBytes || progress.totalBytesExpectedToWrite > options.maxFileBytes) {
              cancelled = true; reject(new PermanentDownloadError('Recording too large'));
            }
          });
      });
      // A synchronous native constructor failure may reject before race() is reached.
      void interrupted.catch(() => undefined);
      const downloadHandle = handle as CacheDownload | null;
      if (!downloadHandle) throw new Error('Download unavailable');
      task = downloadHandle.downloadAsync();
      const result = await Promise.race([task, interrupted]);
      if (cancelled || !result) throw new Error('Download interrupted');
      finished = true;
      return result;
    } finally {
      if (timer) clearTimeout(timer);
      if (cancel) cancellations.delete(cancel);
      if (!finished) {
        try { await (handle as CacheDownload | null)?.pauseAsync(); } catch { /* Cancellation unsupported or task already ended. */ }
        // Late completion cannot promote the file; clean it even if native pause failed.
        if (task) void task.then(() => remove(fs, uri), () => remove(fs, uri)).catch(() => undefined);
      }
    }
  }
  async function download(job: Job): Promise<string | null> {
    try {
      if (!current(job)) return null;
      const cached = await get(job.file);
      if (cached) return cached;
      const local = await getStorage();
      if (!local || !current(job)) return null;
      const { fs, directory } = local;
      const finalUri = `${directory}${job.file}`;
      for (let attempt = 0; attempt < options.attempts && current(job); attempt++) {
        const suffix = `${job.epoch}-${++sequence}`;
        const temporary = `${finalUri}.${suffix}.part`;
        const metadata = `${finalUri}.${suffix}.tmp`;
        let retry = true;
        try {
          const result = await transfer(fs, temporary, job.file);
          if (!current(job)) return null;
          if (result.status !== 200) {
            if (result.status >= 400 && result.status < 500 && ![408, 429].includes(result.status)) throw new PermanentDownloadError('Recording unavailable');
            throw new Error('Download failed');
          }
          const info = await inspect(fs, temporary);
          if (!info) throw new PermanentDownloadError('Invalid recording');
          const contentLength = Object.entries(result.headers || {}).find(([key]) => key.toLowerCase() === 'content-length')?.[1];
          if (contentLength && Number(contentLength) > 0 && Number(contentLength) !== info.size) throw new Error('Incomplete recording');
          if (result.md5 && result.md5 !== info.md5) throw new Error('Checksum mismatch');
          await fs.writeAsStringAsync(metadata, JSON.stringify({ version: 1, file: job.file, ...info }));
          if (!current(job)) return null;
          // Only fully downloaded, validated bytes enter the playable namespace.
          // Metadata is the commit marker; get() rejects an interrupted two-file commit.
          await remove(fs, `${finalUri}.json`);
          await remove(fs, finalUri);
          if (!current(job)) return null;
          await fs.moveAsync({ from: temporary, to: finalUri });
          await fs.moveAsync({ from: metadata, to: `${finalUri}.json` });
          return await get(job.file);
        } catch (error) { retry = !(error instanceof PermanentDownloadError); }
        finally { await remove(fs, temporary); await remove(fs, metadata); }
        if (!retry || !current(job)) return null;
        if (attempt + 1 < options.attempts) await new Promise<void>(resolve => {
          let settled = false;
          const finish = () => { if (settled) return; settled = true; clearTimeout(timer); cancellations.delete(finish); resolve(); };
          const timer = setTimeout(finish, options.backoffMs * 2 ** attempt);
          cancellations.add(finish);
        });
      }
    } catch { /* Airplane mode, SecurityException bridges and storage errors are silent. */ }
    return null;
  }
  function pump() {
    while (enabled && running < Math.max(1, Math.min(3, options.concurrency)) && queue.length) {
      const job = queue.shift()!;
      running++;
      void download(job).then(job.resolve, () => job.resolve(null)).finally(() => {
        running--;
        if (jobs.get(job.file) === job) jobs.delete(job.file);
        pump();
      }).catch(() => undefined);
    }
  }
  function schedule(file: string, priority: boolean): Promise<string | null> {
    if (!enabled || !allowed.has(file)) return Promise.resolve(null);
    const existing = jobs.get(file);
    if (existing?.epoch === epoch) {
      const index = queue.indexOf(existing);
      if (priority && index >= 0) { queue.splice(index, 1); queue.unshift(existing); }
      return existing.promise;
    }
    let resolve: (value: string | null) => void = () => undefined;
    const promise = new Promise<string | null>(complete => { resolve = complete; });
    const job: Job = { file, epoch, promise, resolve };
    jobs.set(file, job);
    if (priority) queue.unshift(job); else queue.push(job);
    return promise;
  }
  function prefetch(files: readonly string[], priority = false): Promise<void> {
    // Insert priority batch backwards to retain its requested order at the queue head.
    const ordered = priority ? [...files].reverse() : files;
    const promises = ordered.map(file => schedule(file, priority));
    pump();
    return Promise.all(promises).then(() => undefined, () => undefined);
  }
  function resume() { enabled = true; if (!running) storage = null; pump(); }
  function pause() {
    enabled = false; epoch++;
    queue.splice(0).forEach(job => job.resolve(null));
    jobs.clear();
    [...cancellations].forEach(cancel => { try { cancel(); } catch { /* Silent cleanup. */ } });
  }
  return { get, prefetch, resume, pause };
}
