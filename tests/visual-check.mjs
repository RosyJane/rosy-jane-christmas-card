import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const workspaceRoot = dirname(projectRoot);
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const port = 9340 + (process.pid % 300);
const profilePath = join(workspaceRoot, '.tmp', `rosy-card-cdp-${Date.now()}`);
const baseUrl = 'http://127.0.0.1:4173/';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = spawn(edgePath, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-background-networking',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--autoplay-policy=no-user-gesture-required',
  `--remote-debugging-port=${port}`,
  '--remote-allow-origins=*',
  `--user-data-dir=${profilePath}`,
  'about:blank'
], { stdio: 'ignore' });

async function waitForEndpoint() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const pages = await response.json();
      const page = pages.find((entry) => entry.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch (error) {
      // Edge is still starting.
    }
    await sleep(150);
  }
  throw new Error('Timed out waiting for the Edge debugging endpoint.');
}

class CdpClient {
  constructor(url) {
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.socket = new WebSocket(url);
    this.ready = new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(`${pending.method}: ${message.error.message}`));
        else pending.resolve(message.result);
        return;
      }
      const handlers = this.listeners.get(message.method) || [];
      handlers.forEach((handler) => handler(message.params));
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, handler) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(handler);
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }

  async screenshot(fileName) {
    const result = await this.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: false
    });
    const outputPath = isAbsolute(fileName) ? fileName : join(projectRoot, fileName);
    writeFileSync(outputPath, Buffer.from(result.data, 'base64'));
  }

  close() {
    try {
      this.socket.close();
    } catch (error) {
      // Ignore an already closed socket.
    }
  }
}

async function clickSelector(client, selector) {
  const point = await client.evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  })()`);
  await client.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
  await client.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', buttons: 1, clickCount: 1 });
  await client.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', buttons: 0, clickCount: 1 });
}

const stateExpression = `(() => {
  const rect = (selector) => {
    const el = document.querySelector(selector);
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const style = (selector) => getComputedStyle(document.querySelector(selector));
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let litSamples = 0;
  for (let i = 3; i < data.length; i += 64) {
    if (data[i] > 20) litSamples += 1;
  }
  return {
    viewport: [innerWidth, innerHeight],
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    title: document.title,
    introClass: document.getElementById('intro-overlay').className,
    greetingClass: document.getElementById('greeting-overlay').className,
    greetTitle: document.getElementById('greet-title').textContent,
    greetWish: document.getElementById('greet-wish').textContent,
    greetSign: document.getElementById('greet-sign').textContent,
    titleRect: rect('#greet-title'),
    wishRect: rect('#greet-wish'),
    signRect: rect('#greet-sign'),
    cardRect: rect('.intro-card'),
    inputRect: rect('#name-input'),
    buttonRect: rect('#light-btn'),
    introOpacity: style('#intro-overlay').opacity,
    cardOpacity: style('.intro-card').opacity,
    greetingTitleOpacity: style('#greet-title').opacity,
    musicButtonClass: document.getElementById('music-btn').className,
    replayButtonClass: document.getElementById('replay-btn').className,
    hintClass: document.getElementById('drag-hint').className,
    canvas: { w: canvas.width, h: canvas.height, litSamples },
    activeElement: document.activeElement && document.activeElement.id
  };
})()`;

async function openScenario(client, width, height, mobile, tag, name, shots, options = {}) {
  await client.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
    screenWidth: width,
    screenHeight: height
  });
  await client.send('Page.navigate', { url: `${baseUrl}?check=${tag}-${Date.now()}` });
  await sleep(2200);
  const introState = await client.evaluate(stateExpression);
  if (shots.intro) await client.screenshot(shots.intro);

  const behavior = {};
  if (options.checkValidation) {
    await clickSelector(client, '#light-btn');
    await sleep(260);
    behavior.emptyName = await client.evaluate(`(() => ({
      hint: document.getElementById('input-hint').className,
      input: document.getElementById('name-input').className,
      intro: document.getElementById('intro-overlay').className,
      focused: document.activeElement && document.activeElement.id
    }))()`);
  }

  await clickSelector(client, '#name-input');
  await client.send('Input.insertText', { text: name });
  await clickSelector(client, '#light-btn');
  await sleep(1950);
  if (shots.forming) await client.screenshot(shots.forming);
  await sleep(3150);
  const litState = await client.evaluate(stateExpression);
  if (shots.final) await client.screenshot(shots.final);

  if (options.checkControls) {
    await client.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: Math.round(width / 2), y: Math.round(height * 0.48), button: 'left', buttons: 1, clickCount: 1 });
    behavior.draggingClass = await client.evaluate(`document.getElementById('scene').className`);
    await client.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(width / 2) + 70, y: Math.round(height * 0.48) - 24, button: 'left', buttons: 1 });
    await client.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: Math.round(width / 2) + 70, y: Math.round(height * 0.48) - 24, button: 'left', buttons: 0, clickCount: 1 });
    await sleep(120);
    behavior.releasedClass = await client.evaluate(`document.getElementById('scene').className`);
    await client.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: Math.round(width / 2), y: Math.round(height * 0.48), deltaX: 0, deltaY: -120 });

    await clickSelector(client, '#music-btn');
    await sleep(360);
    behavior.mutedClass = await client.evaluate(`document.getElementById('music-btn').className`);
    await clickSelector(client, '#music-btn');
    await sleep(620);
    behavior.unmutedClass = await client.evaluate(`document.getElementById('music-btn').className`);

    await clickSelector(client, '#replay-btn');
    await sleep(1250);
    behavior.afterReplay = await client.evaluate(stateExpression);
  }

  return { introState, litState, behavior };
}

let client;
try {
  const wsUrl = await waitForEndpoint();
  client = new CdpClient(wsUrl);
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Log.enable');
  const consoleMessages = [];
  client.on('Runtime.exceptionThrown', (params) => {
    consoleMessages.push(`EXCEPTION: ${params.exceptionDetails.text}`);
  });
  client.on('Log.entryAdded', (params) => {
    if (params.entry.level === 'error') consoleMessages.push(`${params.entry.source}: ${params.entry.text}`);
  });

  const desktop = await openScenario(client, 1440, 960, false, 'desktop', '小满', {
    intro: 'preview-intro.png',
    forming: 'preview-forming.png',
    final: 'preview-desktop.png'
  }, { checkValidation: true, checkControls: true });
  const mobile = await openScenario(client, 390, 844, true, 'mobile', '小满', {
    intro: 'preview-mobile-intro.png',
    forming: null,
    final: 'preview-mobile.png'
  });
  const compact = await openScenario(client, 375, 667, true, 'compact', '小满', {
    intro: null,
    forming: null,
    final: 'preview-mobile-compact.png'
  });

  const behavior = desktop.behavior;
  delete desktop.behavior;
  console.log(JSON.stringify({ desktop, mobile, compact, behavior, consoleMessages }, null, 2));
} finally {
  if (client) {
    await client.send('Browser.close').catch(() => {});
    client.close();
  }
  await sleep(300);
  if (!browser.killed) browser.kill();
}
