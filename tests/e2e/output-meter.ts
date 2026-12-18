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
          analyser.fftSize = samples.length;
          node.connect(analyser);
        }
        return Reflect.apply(connect, node, args);
      },
    });
    return () => {
      if (!analyser) return 0;
      analyser.getFloatTimeDomainData(samples);
      return samples.reduce(
        (peak, value) => Math.max(peak, Math.abs(value)),
        0,
      );
    };
  });
  return () => meter.evaluate((read) => read());
}
