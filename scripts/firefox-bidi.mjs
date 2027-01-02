// Reads a page in the installed headless Firefox over WebDriver BiDi, using
// Node's built-in WebSocket: no extra dependency and no downloaded browser.
// Used by scripts/render-text.mjs when Chromium is blocked or gets an empty page.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterLeaving, readAllSource } from './open-page.mjs';
import { bidiEndpoint } from './render-lib.mjs';

// The Ubuntu Firefox is a snap, which can only write under ~/snap/firefox/.
function profileDir() {
  const snapCommon = join(homedir(), 'snap/firefox/common');
  return mkdtempSync(
    join(existsSync(snapCommon) ? snapCommon : tmpdir(), 'render-'),
  );
}

function startFirefox(profile) {
  const proc = spawn(
    process.env.FIREFOX_BIN ?? 'firefox',
    [
      '--headless',
      '--no-remote',
      '--profile',
      profile,
      '--remote-debugging-port=0',
      '--width=1366',
      '--height=900',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  return new Promise((resolve, reject) => {
    let err = '';
    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      reject(new Error(`Firefox did not start: ${err.slice(-300)}`));
    }, 30000);
    proc.stderr.on('data', (d) => {
      err += d;
      const url = bidiEndpoint(err);
      if (url) {
        clearTimeout(timer);
        resolve({ proc, url });
      }
    });
    proc.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });
}

function bidiSession(url) {
  const ws = new WebSocket(`${url}/session`);
  let next = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.type === 'error')
        reject(new Error(`${msg.error}: ${msg.message}`));
      else resolve(msg.result);
    } else if (msg.type === 'event') {
      for (const l of listeners) l(msg);
    }
  });
  const opened = new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener(
      'error',
      () => reject(new Error('BiDi socket failed')),
      {
        once: true,
      },
    );
  });
  const send = async (method, params, timeoutMs = 60000) => {
    await opened;
    const id = ++next;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`${method} timed out`));
      }, timeoutMs);
      pending.set(id, {
        resolve: (r) => {
          clearTimeout(timer);
          resolve(r);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
  };
  return { send, onEvent: (l) => listeners.push(l), close: () => ws.close() };
}

export async function readWithFirefox(url, { settleMs = 3000 } = {}) {
  const profile = profileDir();
  let proc;
  let session;
  try {
    const started = await startFirefox(profile);
    proc = started.proc;
    session = bidiSession(started.url);
    await session.send('session.new', { capabilities: {} });
    let status = null;
    session.onEvent((msg) => {
      const p = msg.params;
      if (
        msg.method === 'network.responseCompleted' &&
        status === null &&
        p?.navigation &&
        p.response?.status
      )
        status = p.response.status;
    });
    await session.send('session.subscribe', {
      events: ['network.responseCompleted'],
    });
    const tree = await session.send('browsingContext.getTree', {});
    const context = tree.contexts[0].context;
    const nav = await session.send(
      'browsingContext.navigate',
      { context, url, wait: 'complete' },
      60000,
    );
    await new Promise((r) => setTimeout(r, settleMs));
    const read = async (expression) =>
      JSON.parse(
        (
          await session.send(
            'script.evaluate',
            { expression, target: { context }, awaitPromise: true },
            90_000,
          )
        )?.result?.value ?? '{}',
      );
    let got = await read(readAllSource([]));
    // Something here takes the visitor elsewhere: open the page again and leave it alone, as in chromium.mjs.
    const skip = [];
    let suspects = [];
    for (let i = 0; got.left !== undefined && i < 6; i++) {
      const next = afterLeaving(got, skip, suspects);
      if (!next) break;
      suspects = next;
      await session.send(
        'browsingContext.navigate',
        { context, url, wait: 'complete' },
        60000,
      );
      await new Promise((r) => setTimeout(r, settleMs));
      got = await read(readAllSource(skip, suspects));
    }
    const { visible = '', text = '', unopened = [] } = got;
    // Where the visitor ended up, after any redirect made by the page itself.
    const now = await session.send('browsingContext.getTree', {});
    return {
      status,
      finalUrl: now.contexts[0]?.url ?? nav?.url ?? url,
      visible,
      text,
      partial: unopened.length > 0 || got.left !== undefined,
      unopened,
    };
  } finally {
    try {
      await session?.send('session.end', {}, 5000);
    } catch {}
    session?.close();
    if (proc) {
      const exited = new Promise((r) => {
        proc.once('exit', r);
        setTimeout(r, 5000);
      });
      proc.kill('SIGTERM');
      await exited;
    }
    rmSync(profile, { recursive: true, force: true });
  }
}
