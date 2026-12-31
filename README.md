# crankenstein

> **Early.** Only the live page works so far. The rest of this README describes
> intent.

Every engine start is a load test of the start battery. Crankenstein records
each one and reads the battery from it: how hard the start worked it, and how
that compares with the same battery's earlier starts.

It is being designed for a Signal K server on a sailboat with a diesel engine.

## Layout

| Folder | Holds | Published as |
|---|---|---|
| [`core/`](core/) | the calculation, with no Signal K in it | not published |
| [`signalk/`](signalk/) | the Signal K server plugin | `signalk-crankenstein` on npm, not yet published |
| [`dev/`](dev/) | a made-up starter motor and a page to try it with | not published |

## Status

The live page draws a start as it happens: voltage above current, the last
unsuccessful try dashed behind it, and bars for this instant. Nothing is recorded
yet, and nothing is published.

## Try it

In a browser, with nothing to install:
<https://mark-brannan.github.io/crankenstein/>. Its numbers are made up.

Through a real Signal K server, with Node 22 and no boat:

```sh
npm run play
```

It starts a throwaway Signal K server and prints the address of a page with a
"Hold to crank" button.

## Licence

[AGPL-3.0](LICENSE).
