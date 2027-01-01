# Security Policy

Only the latest `main` is supported, and the latest release once there is one.

## Reporting a vulnerability

Please do not open a public issue for a security problem. Report it privately:

1. Go to [Security → Report a vulnerability](https://github.com/mark-brannan/crankenstein/security/advisories/new).
2. Say what you found and how to reproduce it.

You should get an acknowledgement within a week. This is a spare-time project maintained by one person, so a fix may take longer; you will be told where it stands. If you get no response within two weeks, open a public issue saying only that you are waiting on a private report.

## What is in scope

- The Signal K plugin in `signalk/`: its settings route, which serves the configured paths and limits to anyone who may read data, and its live page, which draws data from the server and from the page's own address in a browser.
- The tools in `dev/`, which start a throwaway Signal K server with no login on your own computer.
- The published live page and the workflows in `.github/`.

Problems in Signal K server itself are out of scope; report them to [that project](https://github.com/SignalK/signalk-server).
