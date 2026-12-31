# signalk-crankenstein

The Signal K server plugin. See the [repo README](../README.md).

It serves one page so far, `/signalk-crankenstein/`, which draws a start while it
happens. It reads the start battery's voltage and, where there is one, its
current; both paths and the limits are settings. The alert and warn limits are
guesses to adjust.

- `?panels` adds previews at four e-ink sizes.
- `?delay` reports the time from a delta's timestamp to the screen. It is true
  only when the sender and the browser share a clock.
