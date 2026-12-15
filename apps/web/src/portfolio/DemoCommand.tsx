import { demoCommand } from './demo.ts';

/** Prefer a line break before the filename on small screens. */
export function DemoCommand() {
  const split = demoCommand.lastIndexOf('/') + 1;
  return (
    <>
      {demoCommand.slice(0, split)}
      <wbr />
      {demoCommand.slice(split)}
    </>
  );
}
