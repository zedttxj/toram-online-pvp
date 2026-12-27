// Re-renders shots/ from index.html: node render.cjs  (needs Playwright + Chromium)
const { chromium } = require('playwright');
const path = require('path');
const SIZES = { desktop: [1280, 720], classic: [1024, 768], 'phone-landscape': [844, 390], 'phone-portrait': [390, 844] };
(async () => {
  const browser = await chromium.launch();
  for (const view of ['a', 'b', 'character', 'equipment', 'skills', 'battle', 'settings', 'kit']) {
    for (const [size, [width, height]] of Object.entries(SIZES)) {
      if (view === 'kit' && size !== 'classic') continue;
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      await page.goto('file://' + path.join(__dirname, 'index.html') + '?view=' + view);
      await page.waitForLoadState('networkidle');
      // Report anything clipped or pushed off screen.
      const bad = await page.evaluate(() => [...document.querySelectorAll('.btn,.card,.panel,.plate,.l,.m,.r,nav,aside')].filter((e) => {
        const r = e.getBoundingClientRect(); if (!r.width) return false;
        const inner = e.querySelector(':scope > .in');
        return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1 || (inner && inner.scrollHeight > inner.clientHeight + 1) || e.scrollWidth > e.clientWidth + 1;
      }).map((e) => e.textContent.trim().slice(0, 40)));
      if (bad.length) console.log(view, size, 'OVERFLOW', bad);
      await page.screenshot({ path: path.join(__dirname, 'shots', `${view}-${size}.png`) });
      await page.close();
    }
  }
  await browser.close();
})();
