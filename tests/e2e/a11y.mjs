// Accessibility scan (axe-core, WCAG 2.1 A/AA rules) of every tab in light and dark themes,
// run on the writer file opened from disk. `npm run test:a11y` (builds the file first).
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const file = fileURLToPath(new URL('../../release/Pen-to-Ink.html', import.meta.url));
if (!existsSync(file)) {
  console.error('release/Pen-to-Ink.html not found. Run: npm run build:single');
  process.exit(1);
}
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TABS = ['Import', 'Review', 'Graph', 'Ink', 'Playtest', 'Export'];

const browser = await chromium.launch();
let total = 0;
// Both views: the writer's (the default) and the one with the tools for game developers (every tab, the Ink too).
for (const view of ['writer', 'developer'])
for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: theme });
  await page.addInitScript((on) => localStorage.setItem('narrative-bridge.dev-tools', on ? 'on' : 'off'), view === 'developer');
  await page.goto(pathToFileURL(file).href);
  await page.getByText('New here? Four steps.').waitFor();
  for (const tab of TABS.filter((t) => view === 'developer' || t !== 'Ink')) {
    if (tab === 'Review') {
      await page.getByRole('button', { name: /Import/ }).first().click();
      await page.getByText('The Lighthouse Keeper').first().click();
      await page.locator('.passage-item').first().waitFor();
    } else await page.getByRole('button', { name: new RegExp(tab) }).first().click();
    // Scan the Graph with its passage panel open, so the panel is checked too.
    if (tab === 'Graph') {
      await page.locator('g.node').first().focus();
      await page.keyboard.press('Space');
      await page.locator('.map-inspector').waitFor();
    }
    await page.waitForTimeout(400);
    await page.addScriptTag({ content: axeSource });
    const result = await page.evaluate(() =>
      // eslint-disable-next-line no-undef
      axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }),
    );
    for (const v of result.violations) {
      total += v.nodes.length;
      console.log(`✗ ${view} · ${theme} · ${tab} · ${v.id} (${v.impact}) ×${v.nodes.length}: ${v.help}`);
      for (const n of v.nodes.slice(0, 3)) console.log(`    ${n.target.join(' ')} — ${n.failureSummary.split('\n').slice(1, 2).join(' ').trim()}`);
    }
  }
  // The Logbook side panel (a developer tool).
  if (view === 'writer') {
    await page.close();
    continue;
  }
  await page.keyboard.press('ControlOrMeta+l');
  await page.getByRole('tab', { name: 'Logbook' }).waitFor();
  await page.waitForTimeout(300);
  const log = await page.evaluate(() =>
    // eslint-disable-next-line no-undef
    axe.run(document.querySelector('.diagnostics'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }),
  );
  for (const v of log.violations) {
    total += v.nodes.length;
    console.log(`✗ ${theme} · Logbook · ${v.id} (${v.impact}) ×${v.nodes.length}: ${v.help}`);
    for (const n of v.nodes.slice(0, 3)) console.log(`    ${n.target.join(' ')}`);
  }
  await page.close();
}
// The site's static pages, from public/.
for (const theme of ['light', 'dark']) {
  for (const name of ['about.html', 'making-of.html']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: theme });
    await page.goto(new URL(`../../public/${name}`, import.meta.url).href);
    await page.addScriptTag({ content: axeSource });
    const result = await page.evaluate(() =>
      // eslint-disable-next-line no-undef
      axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }),
    );
    for (const v of result.violations) {
      total += v.nodes.length;
      console.log(`✗ ${theme} · ${name} · ${v.id} (${v.impact}) ×${v.nodes.length}: ${v.help}`);
      for (const n of v.nodes.slice(0, 3)) console.log(`    ${n.target.join(' ')}`);
    }
    await page.close();
  }
}
await browser.close();
console.log(total ? `\n${total} accessibility issue(s) found.` : '✓ No WCAG 2.1 A/AA violations found in any tab or site page, light or dark.');
process.exit(total ? 1 : 0);
