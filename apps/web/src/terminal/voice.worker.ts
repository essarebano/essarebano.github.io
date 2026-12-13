import { rate, render, scoreReply } from './voice';
export interface Playback {
  pcm: Float32Array;
  letters: { g: string; when: number }[];
  delivery: string;
  rate: number;
}
self.onmessage = ({ data }: MessageEvent<Parameters<typeof scoreReply>>) => {
  const score = scoreReply(...data);
  const pcm = render(score);
  self.postMessage(
    {
      pcm,
      letters: score.letters,
      delivery: score.delivery,
      rate,
    } satisfies Playback,
    { transfer: [pcm.buffer] },
  );
};
