# signalk-crankenstein

The Signal K server plugin. See the [repo README](https://github.com/mark-brannan/crankenstein#readme).

It serves one page so far, `/signalk-crankenstein/`, which draws a start while it
happens. It reads the start battery's voltage and, where there is one, its
current; both paths and the limits are settings. The alert and warn limits are
guesses to adjust.
