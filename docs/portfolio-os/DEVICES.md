# Device support

Every visitor gets the same site: the same pages, apps, art and controls. What changes is the layout, the kind of input and how often a decorative picture is redrawn. The owner asked for this on 25 December 2026, together with research into how to do it without lowering quality.

## Rules

1. **Size decides the layout.** Phones, foldables, tablets, split screens and small laptop windows all get a layout from their width and height, never from the device’s name. A half-open foldable is a small screen or a square one. The [`device-posture`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/device-posture) query is not available in every major browser, so nothing depends on it.
2. **Input decides the size of targets and the words.** `(pointer: coarse)` means that the main input is a finger, and gives 44px targets. A laptop with a touchscreen keeps its mouse layout and still answers to touch, because every control listens to pointer events. `pointer` describes the main input only. See the [guide to pointer queries](https://smashingmagazine.com/2022/03/guide-hover-pointer-media-queries).
3. **Measured speed decides the effort.** Browsers report too little about a device, and Safari reports less than the others, so neither memory, cores nor the name of the graphics card is read. See [adaptive loading](https://web.dev/articles/adaptive-loading-cds-2019). The scenes time their own frames instead, ignore loading and single pauses, and [step down](https://discourse.threejs.org/t/how-do-you-automatically-scale-your-webgl-applications/3592) only when most frames come late.
4. **Slower devices lose decorative motion first.** The office keeps its full resolution and art. The wallpaper gives up small shadows, then motion, and 3D only as a last step. A drag, a tap and a note are never slowed on purpose.
5. **The work never waits for the art.** Profile and Projects are plain links in the header of the office, and plain pages without scripts.

## What each device gets

| Screen | Office | Desktop |
| --- | --- | --- |
| Phone upright | Closer room that slides sideways, links beside **Start computer** at the bottom. The header shows the sun or moon without the time, and leaves out **Full screen** at 350 pixels or less. | **Start here** above the apps, and full-screen apps |
| Phone sideways | One row above and one below the room | The same launcher in more columns |
| Foldable, open | Two rows below the room | Launcher or windows, by width and input |
| Tablet | Whole room | Windows, with 44px targets |
| Laptop and monitor | Whole room, links in the header | Windows, snapping and tiling |
| 4K without scaling, or a TV | Controls at twice the size | Lettering and new windows at twice the size |

Notches, rounded corners and the home indicator are kept clear with `env(safe-area-inset-*)` in the office, login and desktop.

| Device | Step down |
| --- | --- |
| No WebGL 2, or lost graphics | 2D room and 2D wallpaper |
| Slow at the room | Ambient motion at half or a third of its usual pace |
| Slow at the wallpaper | No shadows of people and vehicles, then 20 pictures a second, then 2D. See [Styles](WALLPAPER.md#styles). |
| Prefers reduced motion | Still scenes, no dissolve into the desktop |
| No JavaScript | The name, the role and links to the pages |

## Tips instead of a tour

The room and the desktop give a first visitor one short tip at a time, in a corner, with a close button. Nothing is dimmed or locked, and doing something early counts. This follows a study in which people who read a tutorial did [no better](https://www.nngroup.com/articles/onboarding-tutorials/) than those who skipped it, and the advice to give help [in context](https://www.nngroup.com/articles/mobile-tutorials/). See [the office’s tips](OFFICE.md#tips-for-a-first-visit) and [the desktop’s](DESIGN.md#first-visit-tips).

## Checks

`tests/e2e/devices.spec.ts` opens the main pages at eleven sizes from a 320px phone to 4K, and fails on sideways scrolling, controls outside the screen or controls that cover each other. Chromium emulates all of them. Emulation shows neither real speed, a real notch nor Safari, so follow the [phone check](TESTING.md#phone-check) on real devices too.
