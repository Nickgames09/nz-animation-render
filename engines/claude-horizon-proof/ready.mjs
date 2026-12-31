// The native template registers seek synchronously. Keep a bounded wait
// for deferred initialization and surface script errors during startup.
export async function openScene(page, url, errors) {
  const report = message => {
    errors.push(message);
    console.error('[horizon]', message);
  };
  page.on('pageerror', e => report(e.stack || e.message));
  page.on('crash', () => report('Chromium page crashed'));
  page.on('console', msg => {
    if (msg.type() === 'error') report(msg.text());
  });
  await page.goto(url, {waitUntil: 'load', timeout: 180000});
  if (errors.length) throw Error(errors.join('\n'));
  try {
    await page.waitForFunction(() => typeof window.seek === 'function',
      undefined, {timeout: 180000});
  } catch (cause) {
    throw new Error(['Horizon initialization failed', ...errors, cause.message].join('\n'), {cause});
  }
  if (errors.length) throw Error(errors.join('\n'));
}
