# Restricted shell

The grammar and most commands on this page are the target for [#13](https://github.com/essarebano/essarebano.github.io/issues/13). [What exists today](#s01-parser) is a tested parser and a command catalog. For the commands visitors can run now, see [Terminal](TERMINAL.md#commands).

Preserve help, whoami, projects, skills, experience, github, banner, clear; characterize current history, Tab completion, arrow navigation, IME handling, unknown command and clear behavior before rebuild. Legacy command names remain case-insensitive; arguments and file paths preserve case.

## Grammar (proposed subset)
```
script   := pipeline (NEWLINE pipeline)*
pipeline := command ('|' command)* ['&']
command  := WORD (WORD | redirect)*
redirect := ('<' | '>' | '>>') WORD
```
Tokenizer handles whitespace, single/double quotes, backslash escaping and operators outside quotes. Single quotes literal; double/unquoted expand $NAME and ${NAME}; no globbing, command substitution, eval, loops, conditionals or functions. Blank lines ignored. Syntax errors before execution. Aliases expand command position with bounded recursion; scripts are sequential, stop on first nonzero exit (documented subset, not POSIX compatibility). Background marker only at pipeline end; disallow in scripts initially if cleanup cannot be guaranteed. Flags parsed by command handlers; unsupported flags error. Pipeline connects stdout to stdin; stderr separate; exit status last command, cancellation propagates. Redirection resolves paths through VFS; > truncates, >> appends, < reads. Reject conflicting redirects on same stream.

## Commands
The target set is: navigation ls, cd, pwd, tree; files cat, touch, mkdir, rm, cp, mv; text echo, grep (literal matching initially), head, tail, wc; utilities help, clear, history, alias, unalias; env, export, unset; apps, open, close; ps, jobs, kill, sleep; sh; version, uptime, neofetch. Document supported flags per command. Scheduler and IPC accessible via monitor/runtime; shell command names TBD.

```ts
interface CommandContext { args: readonly string[]; stdin: AsyncIterable<string>; cwd:string; env:Readonly<Record<string,string>>; signal:AbortSignal; stdout:(s:string)=>void; stderr:(s:string)=>void }
interface Command { name:string; description:string; execute(ctx:CommandContext):Promise<number> }
```
Inject filesystem/runtime capabilities and controlled session mutation API for cd/export/alias; no globals. Exit 0 success, 1 operation failure, 2 usage/syntax, 127 unknown command, 130 cancelled. Session starts /home/guest; HOME set; history persisted, env/aliases reset unless loaded from a guest script explicitly. No host shell/network access. Proposed limits: 64 KiB script, 1 MiB output per job, 16 concurrent jobs, alias/script depth 8, 30s default execution timeout (explicit bounded sleep/scheduler exceptions). Enforce bounded work and cancellation; no untrusted JS. Test quotes, whitespace, case, pipes, redirects, read-only errors, recursion, cancellation and legacy parity.

### S01 parser

The shell package parses a complete script into commands, pipelines and redirects with a 64 KiB UTF-8 source limit. Syntax errors include a zero-based UTF-16 offset. The parser preserves word boundaries, argument case and variable references. When an interpreter expands a word against its current environment, a missing variable contributes an empty string and an expanded value remains part of that word. Command handlers interpret flags. Each command may specify one input redirect and one output redirect.

Terminal uses the package's command catalog for help and completion. Its [interactive session](TERMINAL.md) recognizes a small set of phrases and literal paths, including `ls -al` flags. `echo` parses one command for its quotes and variables and refuses pipes and redirects. Execution of the new grammar is the S02 slice. The interpreter needs a separate budget for expanded words because variable values can grow beyond the source limit.

### Milestone boundaries

D04 preserves all eight legacy commands. V01 adds simple list/read commands without requiring the 0.6 parser. At S02 a minimal process handle supplies a job ID, bounded output and cooperative cancellation for interactive background pipelines. S02 exposes cancellation by the returned job ID through a minimal `kill` handler. R01 adds `ps` and `jobs` over the full job table, plus the scheduler and IPC. Scripts initially reject the background marker before executing any command. Persist history locally under the session policy. Analytics receives no command text.
