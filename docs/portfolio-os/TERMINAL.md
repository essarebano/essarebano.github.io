# Terminal in Portfolio OS

Open **Terminal** from the desktop or use `/terminal.html` for the standalone view. Both run [the same React app](../../apps/web/src/terminal/Terminal.tsx). Every fresh session starts with a silent, professional prompt. Type a command, ask a question or just talk. You can also use the shortcut strip under the transcript.

Replies come from local rules and public portfolio content. There is no AI service, host shell, microphone access or network request for an answer. The prompt borrows conventions from a customized zsh. For the planned interpreter and its separate parser, see [SHELL.md](SHELL.md) and [#13](https://github.com/essarebano/essarebano.github.io/issues/13).

## The welcome banner

The banner is the Earth drawn in text, with ESSA around its equator. It turns west to east once every 24 seconds. [Watch it](evidence/terminal/banner.gif).

- Land is green, the name is red, and gold marks city lights and the cursor after the name. The name appears twice around the equator, so part of it always faces the visitor. A clear edge keeps red letters off green land.
- The sun follows the visitor’s local clock. The night side dims and its cities light up. Each letter typed lights a few more.
- `banner` prints another globe and the earlier one stops. `exit` switches everything off except the gold cursor, the light the [postcard](#navigation) mentions.
- The greeting stands beside the globe at every width. In a narrow window the globe takes two fifths of the width, **Pause** sits below the greeting and the rest follows underneath, so a phone shows the greeting and the prompt together.
- Motion that lasts needs a pause control under [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), so the globe has **Pause** and **Spin**. It also rests when it is scrolled away, the page is hidden or its window is not active. Reduced motion shows a still globe with the name in front. Screen readers skip it and read the welcome text.

`globe.ts` returns each frame as rows of text with a role such as `land` or `name`, and the theme supplies the colors. `world.ts` holds the coastlines on a 3° grid, made from [Natural Earth](https://www.naturalearthdata.com), which is in the public domain.

## Hammy

Hammy, the [office hamster](OFFICE.md#hammy-and-the-chair), is drawn the same way from ears to feet and sits above the prompt while open. [Watch him](evidence/terminal/hammy.gif). His six moods are grumpy, energetic, sleepy, cozy, curious and delighted. Each has its own eyes, brows, ears, paws and a hamster habit: he washes his face, stuffs a seed in his cheek, stands up to sniff, stretches, hops, or flattens his ears and stamps. One mood melts into the next. He blinks, taps a foot, looks down at what you type and shapes his mouth to each letter of a reply. **Pause** holds him still. Reduced motion shows one telling moment of each mood. The mood is also written beside every reply, so the drawing is never the only cue.

His drawing stays small beside his buttons, so the last reply and the prompt keep the pane. It shrinks further on a phone, and again when the pane is short. On a narrow screen his buttons share one row that scrolls. Only a [match](#games) shows him at full size.

He is short with everyone, but never about a visitor’s feelings or a question about Essa.

## Games

`play` lists the games. `play rps`, `play riddle`, `play number` and `play knock` start one, and so does asking in plain words. **Stop playing**, “stop” or Ctrl+C leaves. After the postcard is found, the list also offers **Play with Hammy**. `play race`, “Skyway HEX” and “what games can I play” link to [the race](OFFICE.md#the-racing-game), which has its own page.

Rock paper scissors is best of five. The first to three wins takes the match, and ties are replayed. Typing a hand such as “rock” starts a match with that throw.

| Mode | What moves |
| --- | --- |
| Standard prompt | Two hands shake three times, then throw. The winner moves in and the loser drops back. [Watch it](evidence/terminal/rps-hands.gif). |
| With Hammy open | He plays against your hand in his own drawing. He bounces and counts aloud, throws a paw, then cheers, sulks, or stamps with full cheeks on a tie. [Watch it](evidence/terminal/rps-hammy.gif). |

The words wait for the reveal, but a screen reader gets the result at once. The two hands stop within four seconds. Hammy keeps his **Pause** button. Reduced motion shows the result straight away.

## Shell habits that work

| Input | Result |
| --- | --- |
| Tab | Completes commands, paths, themes, drawings and manual pages. Several matches are listed, and Tab or Shift+Tab moves through them. Escape, then Tab, leaves the prompt. Tab also moves on when nothing matches. |
| → or End | Accepts the gray suggestion from history or a command name. Suggestions are announced, and are off in forced colors and once a line wraps. |
| ↑ and ↓ | Recall input and recover an unfinished draft |
| Ctrl+C | Abandons the draft, a game or a reply. Selected text still copies. |
| Ctrl+L and Ctrl+U | Clear the screen, or the text before the cursor |
| `!!` | Repeats the last line |
| `ll`, `la`, `..`, `cd..`, `cls`, `cv`, `about`, `quit` | Aliases |

A long line wraps and the prompt grows with it, so its start stays in view. The prompt follows the end of the transcript, also when you scroll back down and type before the scroll settles. Scroll up to read, and editing the line leaves your place alone. Enter runs the line, with Shift too, and a pasted line break becomes a space. Known commands turn green as you type. A failed command shows its status beside the time. A typo such as `hlep` offers the closest command. Familiar tools such as `git`, `vim` and `sudo` get a short, honest reply and never claim to change anything. On touch screens the strip starts with **Tab**, **↑** and **↓** keys. A full-screen app on a phone shows those keys only while the on-screen keyboard is open, in place of the commands. When the keyboard leaves little height, Hammy shows only his buttons, and then the choices and the prompt’s name step aside too, so the end of the last reply stays above the prompt. They return when the keyboard closes. Tapping a button doesn’t open the on-screen keyboard over the answer, except **cat**, which needs a path typed. When the button you tapped goes away, focus moves to the line that ran, so a screen reader keeps its place just before the reply.

The transcript is a live log. A reply that is typed letter by letter, or waits for a throw, is in the log once from the start, so a screen reader reads it once.

`theme` lists Dracula, Nord, Gruvbox, Phosphor and Paper. A unit test keeps their text at a contrast of 4.5:1 or better.

## Conversation

Questions about availability invite visitors to email the role and timeline, or to send a message on LinkedIn. The answer makes no claim about availability. Questions about remote work and time zones invite an email with the visitor’s location and preferred hours. GitHub Actions is a tool on the list, and “GitHub” alone still opens the profile. Three.js, ThreeJS and three js all refer to the 3D office renderer.

| Say | Standard prompt | With Hammy open |
| --- | --- | --- |
| “Can I see your CV?”, “are you open to work”, “who do you work for”, “projects please”, “phone” | Runs the matching command with a link. If something isn’t published, it says so. A few common misspellings in a question still match. | Same answer |
| “Does Essa know React?”, “how does Essa test”, “what are your skills”, “where are you based” | A short answer and two next steps. A tool that isn’t in `content/portfolio.md` gets an honest no. `skills` alone prints the list. | The same facts in his own words |
| “react”, “are you full stack”, “how do you use AI at work”, “what is Essa best at”, “why should I hire you” | The same kind of answer. The name of a tool is enough, unless it is also a command. | The same facts in his own words |
| “tell me about a hard problem”, “the banking app”, “the online store”, “what have you built at work” | What Essa did there, from the published text, and two next steps. The words on a suggestion, such as “ask about the online store”, work when typed too. | The same facts in his own words |
| “expected salary”, “notice period”, “education”, “do you have references” | Says it isn’t published and links to the profile page | Same answer. “How old are you” and “where do you live” ask about Hammy. |
| “Can you work remotely?”, “what timezone are you in” | Links to an email about the schedule | Same answer |
| “How do I exit?” | Explains `exit` in the words of its manual page, and how to close the window or tab. Only the command itself leaves. | The same, with a nap for Hammy |
| “What is this built with?” then “Tell me more” | Goes a level deeper each time, then suggests where to go next | His own explanation. “Tell me more” asks for a clue. |
| “hello”, “I’m tired”, “tell me a joke” | Short, neutral replies that vary | Replies in character with a mood, a moving face and a voice |
| “rock paper scissors”, “knock knock”, “give me a riddle”, “guess the number” | Plays over several turns. Say “stop” or ask about something else to leave. “Yes” or “another” plays again. | Same games, with voice and [its own drawing](#games) |
| “Call me Sam” | Uses the name on the prompt until the page closes | Same |
| Something unknown | At least two choices to continue | A puzzled reply with the same choices |

Commands always win over conversation, so `clear` works in the middle of a riddle. A one-word answer that is also a command, such as “art”, runs the command. Many sentences start with a command’s name, so `man`, `theme` and `art` accept a single word and “theme is too dark for me” is a remark. One or two unknown words that name no tool read as a mistyped command and get “Command not found”, with Hammy open too. Beside Hammy, a short remark about “you” or “me” is still conversation. A longer line gets a conversational answer. Everything that fails offers at least two buttons to carry on, such as the command that was meant, `help` or the files. A line about self-harm gets one plain reply that points to emergency help, in either mode, during a game and whatever else it mentions.

Answers about skills live in `apps/web/src/terminal/skills.ts`. They are the only written replies with career facts, so a change needs Essa’s approval. They name no employer. A question without “Essa” about testing or AI is about this site. Asking Hammy on the profile page itself waits in [#103](https://github.com/essarebano/essarebano.github.io/issues/103).

Work, contact and CV questions run a command in both modes. `contact` links to an email to the address from `content/portfolio.md`, to GitHub and to the profile page. Without an address it says that none is published. A line that starts like another shell’s command, such as `rm` or `npm`, gets that shell reply even if it mentions a CV.

## Navigation

- **Try in Terminal** opens the project example without running it. Press **Run** on the prefilled command, or **Read project file** if a draft occupies the prompt. Independent shortcuts preserve the draft. The **cat** shortcut prepares an empty prompt for a path.

- Use `help` for the catalog. `clear` clears visible output and invalidates pending reads.
- Start at `/home/guest`. Run `pwd`, `cd Projects`, `ls`, `cat PortfolioOS.txt` and `cd` to return home. Bare `Projects` from home resolves to `/portfolio/Projects` unless a guest entry has that name. Use the absolute path to reach the portfolio in either case.
- Command names ignore case. Paths preserve case and spaces. A space at the end is dropped when nothing has that exact name, because phone keyboards add one. Each file command takes one literal path. `ls` accepts `-a` for dotfiles and `-l` for type, access and size. File operations run in submission order. Text stays inert in the transcript.
- The [shared virtual filesystem](FILESYSTEM.md) supplies the read-only project and postcard. File explorer and Text editor use the same files, so `cat` reads what the editor saved.

<details>
<summary>Discovery walkthrough for reviewers (spoilers)</summary>

1. Choose **Browse projects**. **Read PortfolioOS.txt** opens the project file. To find the companion, choose **Show hidden files**, then **Read .postcard**. The keyboard equivalent is `ls -a /portfolio/Projects` followed by `cat /portfolio/Projects/.postcard`. Only reading the trusted postcard in Terminal unlocks the companion. A guest file with the same name has no effect.
2. Choose **Open Hammy**, or type `hammy` once the postcard is found. The greeting is voiced unless you muted him before. Ask “Can you help with my files?” and respond to the offer. Try “Where were we?” to recall a topic. Greetings vary with local time and the interval since the previous visit.
3. Ask distinct questions. Repeated normalized questions count once per window. At three, reread the postcard. At seven, try **Pet Hammy** and watch his face, then **Revisit Projects**. Ask for hints or run `ls -a /portfolio/Projects` and `cat /portfolio/Projects/.reply`. The second letter is generated only in Terminal and never changes the shared files.
4. Use **Mute Hammy** to mute. The choice is remembered. Turning sound back on answers with a squeak. With sound off, replies are typed silently. Small talk such as “Tell me a joke”, “play” or “I am sad today” has its own replies. Timing follows punctuation, mood and reply length. The four synthesized calls are a short squeak, a low purr, a double squeak and a rising one. Chattering teeth or a sniff can lead into a reply. All cues have visible equivalents.
5. **Show full reply**, Escape, typing or pressing Space or Enter at an empty prompt skips playback. Ctrl+C interrupts a partial reply when no text is selected. Reduced motion shows the whole reply immediately. Losing desktop focus, minimizing or hiding the page stops playback. Restoring the window never replays missed sounds.
6. **Close Hammy** or `exit` mutes playback and returns to the professional prompt. **Forget discovery** asks for confirmation and clears progress and the current transcript. Other tabs drop the discovery and stop active playback. A file read already in progress can finish displaying its text without unlocking the companion again. Guest files and existing shell history are separate. Reload to verify the result.

See the current [desktop](evidence/readme/terminal.webp), [emulated phone](evidence/terminal/phone.png), [companion](evidence/terminal/companion.png) and [other themes](evidence/terminal/themes.png). Earlier captures show the first version on [desktop](evidence/terminal/before-desktop.png) and [phone](evidence/terminal/before-phone.png).

</details>

## Commands

| Command | Description |
| --- | --- |
| `whoami`, `projects`, `skills`, `experience`, `resume`, `contact`, `github` | Portfolio answers from [public content](CONTENT.md), each with a link |
| `ls [-al] [path]`, `cat path`, `cd [path]`, `tree [path]`, `pwd` | Read the virtual files |
| `help`, `man [command]`, `history`, `date`, `clear`, `exit` | Shell basics. Try `man essa`. |
| `echo [text]` | Print quoted text and `$HOME`, `$PWD`, `$USER`, `$SHELL` or `$THEME` |
| `neofetch`, `theme [name]`, `art [name]`, `say [text]`, `banner` | Summary, colors and ASCII art |
| `play [game]` | List the [games](#games) or start one |

`echo` uses the [parser](SHELL.md#s01-parser) for quotes and variables. Pipes, redirects and chained commands are refused with an explanation until [#13](https://github.com/essarebano/essarebano.github.io/issues/13) adds an interpreter.

Approved content for `projects` and `experience` is tracked in [#8](https://github.com/essarebano/essarebano.github.io/issues/8). A contact method is tracked in [#68](https://github.com/essarebano/essarebano.github.io/issues/68).

## State and boundaries

| Module under `apps/web/src/terminal/` | Responsibility |
| --- | --- |
| `Terminal.tsx` and `main.tsx` | Run each line, keep the transcript, and start the standalone page. |
| `usePrompt.ts` and `CommandLine.tsx` | Hold the text, suggestion, completions and history of the prompt, and show them. |
| `useScroll.ts` | Keep the prompt and the visitor’s place in view. |
| `conversation.ts` | Decide who answers a line that isn’t a command: a game, Hammy, or the standard prompt. |
| `print.ts` | Print each command that needs no file. |
| `Transcript.tsx` and `TerminalBars.tsx` | Show the lines that ran, the command buttons, the status bar and the page header. |
| `Output.tsx` | Render the prompt, banner and the output of each command. |
| `globe.ts`, `world.ts` and `Scene.tsx` | Compute a frame of the globe from the coastlines, and show it. |
| `hamster-art.ts` and `Hamster.tsx` | Compute a pose for a mood or a throw, and show it. |
| `hands-art.ts` and `Hands.tsx` | Compute the hands for rock paper scissors, and show them. |
| `canvas.ts` and `Motion.tsx` | Hold the character grid, clock and pause button that the drawings share. |
| `chat.ts` | Hold the standard prompt’s conversation, follow-ups and the shared games. |
| `dialogue.ts` | Match phrases to fixed commands for both modes and choose Hammy’s replies. Future intents should return an explicit known action or plain text. |
| `request.ts` | Tell commands from sentences, correct typos and decide which lines may be remembered. |
| `system.ts` | Print `echo` and `man`, and answer habits from other shells. |
| `completion.ts` | Find completions and suggestions. Path lookups use the virtual files. |
| `art.ts` and `themes.ts` | Hold the original drawings and the remembered theme. |
| `files.ts` | Resolve guest paths and report discoveries only after successful reads. |
| `useCompanion.ts` | Keeps activation scoped to the current Terminal. |
| `saved.ts` | Stores validated discovery progress, the muted voice and the theme, or holds them until the page closes. |
| `TerminalActions.tsx` | Offer contextual controls that work with a keyboard or touch. |
| `typing.ts` | Time each letter of a reply by mood and punctuation. |
| `useSpeech.ts`, `voice.worker.ts` and `voice.ts` | Create Web Audio when the visitor opens the companion or turns sound on, synthesize samples in a same-origin worker and reveal graphemes using the audio clock. Cancel obsolete work and fall back to readable text if playback fails. |

The desktop keeps up to 100 recognized commands in `portfolio.terminal.history.v1`. File commands and their paths join it once they succeed. Text given to `echo` and `say`, and any value `man`, `theme`, `art` or `play` doesn’t know, is left out. The visitor’s name, the current topic and games stay in memory. `portfolio.terminal.theme.v1` holds a theme other than Dracula. Standalone history, natural questions and the transcript stay in memory. Each view retains up to 100 recent entries. Avoid sensitive input. A count cap still permits large file outputs.

`portfolio.terminal.discovery.v1` contains a friendship count, last visit time, hint and letter state, pending topic and visited topic identifiers. Activation resets on a fresh launch. `portfolio.terminal.voice.v1` stores only an explicit mute, and **Forget discovery** removes it. If storage fails, the app reports temporary progress or a failed deletion. Storage is local to the site origin and user-editable. Discovery has no security privileges. There is no tracking of activity in other apps.

## Verify

From the root after [setup](../../AGENTS.md#commands), run the following checks.

```sh
node --test tests/terminal/*.test.mjs tests/shell/*.test.mjs
pnpm build:web
pnpm exec playwright test tests/e2e/discovery.spec.ts tests/e2e/terminal.spec.ts tests/e2e/filesystem.spec.ts tests/e2e/file-apps.spec.ts tests/e2e/clock.spec.ts
pnpm verify
```

The browser suite uses Chromium with desktop and touch emulation. It checks real audio node starts and stops, delayed filesystem reads, storage failure, narrow screens and silent defaults. Before a release, listen on physical speakers and headphones, check mobile audio unlock and keyboard behavior, and confirm the live transcript with a screen reader. See [#17](https://github.com/essarebano/essarebano.github.io/issues/17).
