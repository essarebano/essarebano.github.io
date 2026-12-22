# Terminal in PortfolioOS

Open **Terminal** from the desktop or use `/terminal.html` for the standalone view. Both run [the same React app](../../apps/web/src/terminal/Terminal.tsx). Every fresh session starts with a silent, professional prompt. Ask “What are you capable of?”, “Who is Essa?” or “What is this built with?” You can also use the command list, keyboard or touch shortcuts.

Replies come from local rules and public portfolio content. There is no AI service, host shell, microphone access or network request for an answer. The prompt borrows conventions from zsh. For the planned interpreter and its separate parser, see [SHELL.md](SHELL.md) and [#13](https://github.com/essarebano/essarebano.github.io/issues/13).

## Navigation

- **Try in Terminal** opens the project example without running it. Press **Run** on the prefilled command, or **Read project file** if a draft occupies the prompt. Independent shortcuts preserve the draft. The **cat** shortcut prepares an empty prompt for a path.

- Use `help` for the catalog. Tab completes a unique command prefix. Up and Down recall input and recover an unfinished draft. `clear` clears visible output and invalidates pending reads.
- Start at `/home/guest`. Run `pwd`, `cd Projects`, `ls`, `cat PortfolioOS.txt` and `cd` to return home. Bare `Projects` from home resolves to `/portfolio/Projects` unless a guest entry has that name. Use the absolute path to reach the portfolio in either case.
- Command names ignore case. Paths preserve case and spaces. Each file command takes one literal path. Only `ls` accepts `-a` to include dotfiles. File operations run in submission order. Text stays inert in the transcript.
- The [shared virtual filesystem](FILESYSTEM.md) supplies the read-only project and postcard. The launcher and taskbar hide File explorer and Text editor. Use Terminal to navigate the files.

<details>
<summary>Discovery walkthrough for reviewers (spoilers)</summary>

1. Choose **Browse projects**. **Read PortfolioOS.txt** opens the project file. To find the companion, choose **Show hidden files**, then **Read .postcard**. The keyboard equivalent is `ls -a /portfolio/Projects` followed by `cat /portfolio/Projects/.postcard`. Only reading the trusted postcard in Terminal unlocks the companion. A guest file with the same name has no effect.
2. Choose **Open Dedenne**, or type `dedenne` once the postcard is found. The greeting is voiced unless you muted Dedenne before. Ask “Can you help with my files?” and respond to the offer. Try “Where were we?” to recall a topic. Greetings vary with local time and the interval since the previous visit.
3. Ask distinct questions. Repeated normalized questions count once per window. At three, reread the postcard. At seven, try **Pet Dedenne** for a small ASCII surprise, then **Revisit Projects**. Ask for hints or run `ls -a /portfolio/Projects` and `cat /portfolio/Projects/.reply`. The second letter is generated only in Terminal and never changes the shared files.
4. Use **Sound on** to mute. The choice is remembered. Turning sound back on answers with a chirp. With sound off, replies are typed silently. Small talk such as “Tell me a joke”, “play” or “I am sad today” has its own replies. Timing follows punctuation, mood and reply length. The four synthesized calls are deh, neh, deh-deh and deh-neh. A thinking sound or short breath can lead into a reply. All cues have visible equivalents.
5. **Show full reply**, Escape, typing or pressing Space or Enter at an empty prompt skips playback. Ctrl+C interrupts a partial reply when no text is selected. Reduced motion shows the whole reply immediately. Losing desktop focus, minimizing or hiding the page stops playback. Restoring the window never replays missed sounds.
6. **Standard mode** mutes playback and returns to the professional prompt. **Forget discovery** asks for confirmation and clears progress and the current transcript. Other tabs drop the discovery and stop active playback. A file read already in progress can finish displaying its text without unlocking the companion again. Guest files and existing shell history are separate. Reload to verify the result.

Compare the desktop [before](evidence/terminal/before-desktop.png) and [after](evidence/terminal/desktop.png) and the emulated phone [before](evidence/terminal/before-phone.png) and [after](evidence/terminal/phone.png). See the [phone discovery](evidence/terminal/phone-companion.png) and [silent recording of typewriter motion](evidence/terminal/reply.mp4).

</details>

## Commands

| Command | Description |
| --- | --- |
| `help` | Discover available commands |
| `whoami` | Get to know Essa |
| `projects` | Explore projects (placeholder) |
| `skills` | Explore technical skills (placeholder) |
| `experience` | View professional experience (placeholder) |
| `github` | Display the GitHub profile link |
| `banner` | Replay the welcome banner |
| `clear` | Clear the terminal |
| `pwd` | Show the working directory |
| `cd [path]` | Change folders, or return home without an argument |
| `ls [-a] [path]` | List virtual files, including hidden names with `-a` |
| `cat path` | Read a virtual text file |

Approved content for `projects`, `skills` and `experience` is tracked in [#8](https://github.com/essarebano/essarebano.github.io/issues/8).

## State and boundaries

| Module under `apps/web/src/terminal/` | Responsibility |
| --- | --- |
| `Terminal.tsx` and `main.tsx` | Render the prompt and transcript, dispatch commands, and start the standalone page. |
| `dialogue.ts` | Match phrases to fixed commands, classify topics and choose replies. Future intents should return an explicit known action or plain text. |
| `files.ts` | Resolve guest paths and report discoveries only after successful reads. |
| `useCompanion.ts` and `progress.ts` | Keep activation scoped to the current Terminal and store validated discovery progress. |
| `TerminalActions.tsx` | Offer contextual controls that work with a keyboard or touch. |
| `useSpeech.ts`, `voice.worker.ts` and `voice.ts` | Create Web Audio when the visitor opens the companion or turns sound on, synthesize samples in a same-origin worker and reveal graphemes using the audio clock. Cancel obsolete work and fall back to readable text if playback fails. |

The desktop keeps up to 100 recognized commands, including literal file paths, in `portfolio.terminal.history.v1`. Standalone history, natural questions and the transcript stay in memory. Each view retains up to 100 recent entries. Avoid sensitive input. A count cap still permits large file outputs.

`portfolio.terminal.discovery.v1` contains a friendship count, last visit time, hint and letter state, pending topic and visited topic identifiers. Activation resets on a fresh launch. `portfolio.terminal.voice.v1` stores only an explicit mute, and **Forget discovery** removes it. If storage fails, the app reports temporary progress or a failed deletion. Storage is local to the site origin and user-editable. Discovery has no security privileges. There is no tracking of activity in other apps.

## Verify

From the root after [setup](../../AGENTS.md#commands), run the following checks.

```sh
node --test tests/terminal/discovery.test.mjs
pnpm build:web
pnpm exec playwright test tests/e2e/discovery.spec.ts tests/e2e/terminal.spec.ts tests/e2e/filesystem.spec.ts tests/e2e/file-apps.spec.ts tests/e2e/clock.spec.ts
pnpm verify
```

The browser suite uses Chromium with desktop and touch emulation. It checks real audio node starts and stops, delayed filesystem reads, storage failure, narrow screens and silent defaults. Before a release, listen on physical speakers and headphones, check mobile audio unlock and keyboard behavior, and confirm the live transcript with a screen reader. See [#17](https://github.com/essarebano/essarebano.github.io/issues/17).
