// Chromium's window protocol rejects setWindowBounds in native fullscreen.
export async function resize(page, size) {
  await page.evaluate(async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
  });
  await page.setViewportSize(size);
}
