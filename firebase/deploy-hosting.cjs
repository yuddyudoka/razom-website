const { createHash } = require('node:crypto');
const { readFile, readdir } = require('node:fs/promises');
const { join } = require('node:path');
const { gzipSync } = require('node:zlib');
const { hosting } = require('../firebase.json');

async function request(url, method, body, contentType = 'application/json') {
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.RAZOM_HOSTING_ACCESS_TOKEN}`,
      'Content-Type': contentType,
    },
    body: contentType === 'application/json' ? JSON.stringify(body) : body,
    redirect: 'error',
    signal: AbortSignal.timeout(120000),
  });
  const result = await response.text();
  if (!response.ok) {
    throw new Error(`${method} ${new URL(url).pathname} returned HTTP ${response.status}: ${result.slice(0, 1800)}`);
  }
  return contentType === 'application/json' && result ? JSON.parse(result) : undefined;
}

async function collectFiles(directory, prefix = '') {
  const files = {};
  const sources = new Map();
  async function visit(folder, path) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const name = `${path}/${entry.name}`;
      const source = join(folder, entry.name);
      if (entry.isDirectory()) await visit(source, name);
      if (entry.isFile()) {
        const hash = createHash('sha256').update(gzipSync(await readFile(source))).digest('hex');
        files[name] = hash;
        sources.set(hash, source);
      }
    }
  }
  await visit(directory, prefix);
  return { files, sources };
}

async function deploy() {
  const site = process.env.RAZOM_FIREBASE_PROJECT_ID;
  if (!/^[a-z][a-z0-9-]+$/.test(site || '') || !process.env.RAZOM_HOSTING_ACCESS_TOKEN) {
    throw new Error('A Firebase site ID and Hosting access token are required.');
  }
  const { files, sources } = await collectFiles(hosting.public);
  if (!files['/index.html']) throw new Error('The build is missing index.html.');
  const api = 'https://firebasehosting.googleapis.com/v1beta1';
  const siteName = `sites/${site}`;
  const headers = hosting.headers.map(({ source, headers }) => ({
    glob: source,
    headers: Object.fromEntries(headers.map(({ key, value }) => [key, value])),
  }));
  const redirects = (hosting.redirects || []).map(({ source, destination, type }) => ({
    glob: source, location: destination, statusCode: type,
  }));
  const rewrites = (hosting.rewrites || []).map(({ source, destination }) => ({ glob: source, path: destination }));
  const version = await request(`${api}/${siteName}/versions`, 'POST', { config: { headers, redirects, rewrites } });
  const versionUrl = `${api}/${version.name}`;
  const { uploadRequiredHashes = [], uploadUrl } = await request(`${versionUrl}:populateFiles`, 'POST', { files });
  const expectedUploadUrl = `https://upload-firebasehosting.googleapis.com/upload/${version.name}/files`;
  if (uploadRequiredHashes.length && uploadUrl !== expectedUploadUrl) {
    throw new Error('Firebase returned an unexpected upload destination.');
  }
  const queue = [...uploadRequiredHashes];
  await Promise.all(Array.from({ length: Math.min(queue.length, 6) }, async () => {
    while (queue.length) {
      const hash = queue.pop();
      if (!sources.has(hash)) throw new Error('Firebase requested an unknown file hash.');
      const compressed = gzipSync(await readFile(sources.get(hash)));
      await request(`${uploadUrl}/${hash}`, 'POST', compressed, 'application/octet-stream');
    }
  }));
  const finalized = await request(`${versionUrl}?updateMask=status`, 'PATCH', { status: 'FINALIZED' });
  if (finalized.status !== 'FINALIZED') throw new Error('Firebase did not finalize the version.');
  const release = await request(`${api}/${siteName}/releases?${new URLSearchParams({ versionName: version.name })}`, 'POST', {
    message: process.env.GITHUB_SHA,
  });
  console.log(`Released ${release.name} with ${Object.keys(files).length} files.`);
}

deploy().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
