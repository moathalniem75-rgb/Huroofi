const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');
const { spawnSync } = require('node:child_process');

// Asset preparation only. This file is never imported by the mobile app.
// Recover the user's exact recordings, never substitute sounds or fetch at runtime.
const projectRoot = path.resolve(__dirname, '..');
const repositoryAudio = 'https://raw.githubusercontent.com/moathalniem75-rgb/Huroofi/main/assets/audio/';
const filenamePattern = /^[a-zA-Z0-9_.-]+\.mp4$/;

function hasRecording(root, filename) {
  try {
    const info = fs.statSync(path.join(root, 'assets', 'audio', filename));
    return info.isFile() && info.size > 0;
  } catch { return false; }
}

function ensureBundledAudio(root, filenames) {
  // Existing asset tests use disposable projects; do not download into fixtures.
  if (path.resolve(root) !== projectRoot) return;
  const missing = [...new Set(filenames)].filter(filename => filenamePattern.test(filename) && !hasRecording(root, filename));
  if (!missing.length) return;
  const result = spawnSync(process.execPath, [__filename, '--restore', JSON.stringify(missing)], {
    encoding: 'utf8', timeout: 240000, maxBuffer: 1024 * 1024,
  });
  const stillMissing = missing.filter(filename => !hasRecording(root, filename));
  const restored = missing.length - stillMissing.length;
  if (restored) console.log(`[audio] Restored ${restored} original recording(s) to assets/audio for offline bundling.`);
  if (stillMissing.length) {
    console.warn(`[audio] Could not restore these exact recordings from Huroofi/assets/audio: ${stillMissing.join(', ')}. No substitute sounds were added.`);
    if (result.error) console.warn(`[audio] Asset recovery: ${result.error.message}`);
    else if (result.stderr.trim()) console.warn(result.stderr.trim());
  }
}

function readRecording(filename) {
  return new Promise((resolve, reject) => {
    const request = https.get(`${repositoryAudio}${encodeURIComponent(filename)}`, {
      headers: { 'User-Agent': 'Huroofi-bundled-audio-restoration', Accept: 'application/octet-stream' },
    }, response => {
      if (response.statusCode !== 200) {
        response.resume();
        reject(new Error(`${filename}: GitHub HTTP ${response.statusCode}`));
        return;
      }
      const chunks = [];
      let size = 0;
      response.on('data', chunk => {
        size += chunk.length;
        if (size > 10 * 1024 * 1024) {
          request.destroy(new Error(`${filename}: recording exceeds recovery size limit`));
          return;
        }
        chunks.push(chunk);
      });
      response.on('error', reject);
      response.on('end', () => {
        const bytes = Buffer.concat(chunks);
        // Do not bundle an HTML error page or an incomplete/empty download.
        if (bytes.length < 16 || bytes.toString('ascii', 4, 8) !== 'ftyp') {
          reject(new Error(`${filename}: invalid MP4 response`));
          return;
        }
        resolve(bytes);
      });
    });
    request.setTimeout(15000, () => request.destroy(new Error(`${filename}: download timed out`)));
    request.on('error', reject);
  });
}

async function restoreRecordings(filenames) {
  const directory = path.join(projectRoot, 'assets', 'audio');
  fs.mkdirSync(directory, { recursive: true });
  const queue = [...new Set(filenames)].filter(filename => filenamePattern.test(filename));
  let next = 0;
  const failures = [];
  async function worker() {
    while (next < queue.length) {
      const filename = queue[next++];
      if (hasRecording(projectRoot, filename)) continue;
      try {
        const bytes = await readRecording(filename);
        const file = path.join(directory, filename);
        // Never delete, rename or overwrite a supplied nonempty recording.
        // Write only after the complete original MP4 has been received.
        if (hasRecording(projectRoot, filename)) continue;
        let exists = false;
        try {
          const info = fs.lstatSync(file);
          exists = true;
          if (!info.isFile() || info.size !== 0) throw new Error('existing path is not an empty recording');
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
        fs.writeFileSync(file, bytes, { flag: exists ? 'w' : 'wx' });
      } catch (error) {
        failures.push(`${filename}: ${error.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(8, queue.length) }, () => worker()));
  if (failures.length) process.stderr.write(`${failures.join('\n')}\n`);
}

module.exports = { ensureBundledAudio };
if (require.main === module && process.argv[2] === '--restore') {
  Promise.resolve().then(() => restoreRecordings(JSON.parse(process.argv[3] || '[]'))).catch(error => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
