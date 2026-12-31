# crankenstein

> **Placeholder.** No code here yet. This README describes intent.

Every engine start is a load test of the start battery. Crankenstein records
each one and reads the battery from it: how hard the start worked it, and how
that compares with the same battery's earlier starts.

It is being designed for a Signal K server on a sailboat with a diesel engine.

## Layout

| Folder | Holds | Published as |
|---|---|---|
| [`core/`](core/) | the calculation, with no Signal K in it | not published |
| [`signalk/`](signalk/) | the Signal K server plugin | `signalk-crankenstein` on npm, once there is code |

## Status

Design only. Nothing is published, and no licence has been chosen yet.
