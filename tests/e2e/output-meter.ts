import type { Page } from '@playwright/test';

// Tap the final mix in parallel, leaving the real speaker connection intact.
export async function outputMeter(page: Page) {
  const meter = await page.evaluateHandle(() => {
    let analyser: AnalyserNode | undefined;
    const samples = new Float32Array(8192);
    AudioNode.prototype.connect = new Proxy(AudioNode.prototype.connect, {
      apply(connect, node: AudioNode, args) {
        if (args[0] === node.context.destination) {
          analyser = node.context.createAnalyser();
          contexts++;
          analyser.fftSize = samples.length;
          node.connect(analyser);
        }
        return Reflect.apply(connect, node, args);
      },
    });
    // A short reply may finish between two round trips to the browser.
    let peak = 0;
    let latest: string | undefined;
    let contexts = 0;
    function sample() {
      if (!analyser) return;
      // A suspended context keeps its last samples, but nobody hears them.
      const moment = `${contexts} ${analyser.context.currentTime}`;
      if (moment === latest) return;
      latest = moment;
      analyser.getFloatTimeDomainData(samples);
      for (const value of samples) peak = Math.max(peak, Math.abs(value));
    }
    window.setInterval(sample, 40);
    return () => {
      sample();
      const result = peak;
      peak = 0;
      return result;
    };
  });
  return () => meter.evaluate((read) => read());
}
