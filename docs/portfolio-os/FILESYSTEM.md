# Virtual filesystem

This contract is implemented. [V01](#v01-implementation) and [V02](#v02-integration) describe how. Visitors reach files through File explorer, Text editor and Terminal.

Mount /portfolio and /system read-only from trusted build content; /home/guest writable persistent; /tmp writable ephemeral. No real filesystem access. POSIX-like case-sensitive paths; normalize ., .., ~, repeated separators; root traversal stays at root. No symlinks or executable binaries. Reject NUL and invalid names. The implementation limits file text to 1 MiB per file and 10 MiB across writable mounts, with at most 1,000 writable nodes and 255 Unicode code points per path segment. Validate before mutation.

Public async API: stat, list, readText, writeText (replace/append), mkdir, remove, copy, move. Typed errors: NOT_FOUND, EXISTS, NOT_DIRECTORY, IS_DIRECTORY, READ_ONLY, INVALID_PATH, QUOTA, CONFLICT. Recursive deletion explicit; root/mount deletion forbidden. Move/copy reject directory into own descendant; no overwrite without explicit option. Atomic mutations where storage supports transactions; emit change event only after commit. File explorer and editor use same API as shell. Editor detects stale revision before saving; confirm overwrite or save copy. Unsaved changes prompt on close; recovery draft optional. Reset guest data requires confirmation. Tests: path normalization, permissions, quota, atomic failure, persistence migration, editor conflict and cross-app visibility.

At V01, deliver a minimal terminal list/read interface on the same VFS port as the explorer and editor. V02 proves the end-to-end path by saving a guest file in the editor, listing it in the explorer, reading it from Terminal, then repeating after reload. S01/S02 later add the full command grammar. Expand a leading `~` path segment to `/home/guest` before resolving relative components and checking the resolved mount. On corruption or quota failure, preserve the last known durable data and distinguish unsaved in-memory edits in the UI.

## V01 implementation

The web app supplies an IndexedDB adapter to `@portfolio/filesystem`. Each transaction checks the snapshot revision before replacing the guest tree. A file has its own revision that callers can supply for conflict detection. Independent tabs read the latest durable snapshot on access. Concurrent writes that collide return `CONFLICT`. System and portfolio files come from trusted build inputs. Temporary files live in the current page only.

Copy and move can overwrite a file or an empty directory of the same kind when explicitly requested. Removing a populated directory requires an explicit recursive remove.

Storage errors leave the last known guest tree available in memory. The filesystem reports session-only changes and Terminal displays the warning. The adapter leaves the saved data intact and retries loading it after a page reload. The versioned snapshot can read the prototype fixture and stamps revisions when it next commits. The contract tests cover corrupt data, commit failure, revisions, UTF-8 byte quotas, path rules and persistence. The browser tests exercise the public Terminal entry, including the warning.

Terminal extends the V01 read interface with `pwd`, `cd [path]`, `tree [path]` and `ls [-al] [path]`. See [Terminal navigation](TERMINAL.md#navigation) for the Projects shortcut, dotfiles and the session-specific view. Paths preserve case. Quoting, expansion and multiple arguments remain part of S01/S02.

## V02 integration

File explorer and Text editor use the browser's shared VFS instance, so saving updates the explorer and Terminal immediately. The editor checks the opened file's revision before saving. A stale edit offers overwrite or save copy. Save copy requires an unused path. A new file is saved at the path shown, `/home/guest/Untitled.txt` by default, and never replaces a file without asking. Closing a dirty editor, or opening another file over it, requires confirmation. **Reset this desktop…** in Settings is the one control that clears guest files. It also requires confirmation and does not run during a save.

Both apps say when browser storage is unavailable or full and writes last only for the session, and the editor names the limit a refused write hit. Trusted files are read-only there, and the explorer hides their dotfiles as `ls` does.
