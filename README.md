# Environment probe — volunteer kit

Thanks for helping! This is a small, open research tool for a final-year
Computer Science project at the University of Moratuwa on **software
supply-chain security**. The project measures how well automated
malware-analysis sandboxes can be told apart from real developer machines.
To do that, it needs a sample of traces from **real developer environments**
like yours.

Running it takes about a minute. **Everything stays on your machine** — the
tool writes a few local JSON files and sends nothing anywhere. You can read
all of the code and all of the output before you decide to share anything.

---

## What it actually does

It installs one small package (`npm-probing-package`, included here as a
`.tgz` file) into a **throwaway temporary folder**, lets the package look
around the environment three times (the way a real dependency gets a chance
to — once during install, once when imported, once when run), and saves what
it saw as JSON into a local `trace/` folder. Then it deletes the temporary
folder.

That's it. No servers, no uploads, no background process left behind.

## What it records — and what it does **not**

The package records roughly 200 **structural facts** about the environment:
version numbers, counts, lengths, yes/no flags, and pattern categories. It is
written to be privacy-preserving, so it deliberately avoids identifying data.

It records things like:

- OS family and version, CPU model, total/free memory, system uptime
- Node and npm versions, how many entries are on your `PATH` (and their
  *categories*, e.g. "system" vs "user" — not the actual paths)
- **Lengths and patterns instead of names** — e.g. your username's *length*
  and whether it looks like a generic account name; your hostname's *length*
  and character type — **never the username or hostname itself**
- Your numeric user id (e.g. `501` on a Mac, `1000` on Linux)
- Whether certain common folders **exist**, checked **without opening or
  reading them** — for example a `.ssh` folder, a cloud-credentials folder,
  a Git config file, or an editor's config folder. It records only *yes/no*,
  never their contents.
- File paths only as **anonymized templates**: your real username is replaced
  with `<user>` and folder names with `<dir>`, so a home directory becomes
  something like `<root>/Users/<user>` — the real path is never stored.

It does **not** record, read, or transmit:

- your actual username, hostname, or real file paths
- the contents of any file (no SSH keys, tokens, `.env` values, source code)
- the *values* of environment variables (only whether a few specific ones are
  present)
- anything over the network — it makes no outbound connections

Don't take my word for it: the package source is inside the `.tgz`, and the
output is plain JSON you can open and read.

## How to run it

You need **Node.js** installed (version 18 or newer — most dev machines have
it; check with `node -v`).

1. Download this folder (green **Code → Download ZIP** button on GitHub) and
   unzip it, **or** clone it:
   ```
   git clone https://github.com/lihini-2002/package.git
   cd package
   ```
2. Run:
   ```
   npm run collect
   ```
   (or just `node collect.js`)

It prints what it's doing and finishes in under a minute. Works on macOS,
Linux, and Windows.

## How to send the result back

When it finishes it creates:

- a `trace/` folder with the JSON files, and
- a single `env-probe-trace.tgz` file (if your system has `tar` — most do)

Please **open a file in `trace/` and look it over** first. Then email me
either the `env-probe-trace.tgz` file, or — if that wasn't created — a zip of
the `trace/` folder (right-click → Compress / Send to → ZIP).

If you'd like, you can also tell me one line of context in the email, e.g.
"personal laptop" or "work machine" — totally optional.

## A note on consent

Taking part is **completely voluntary**. The traces may be included
(anonymized, as described above) in a research dataset that could later be
published to help other security researchers. If you're not comfortable with
that, that's completely fine — just don't send the file, or send it and tell
me not to include it. You can also ask me to remove your trace at any time.

Questions about any of this? Just ask me — happy to walk through the code with
you.
