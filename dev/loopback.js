// Loaded into the throwaway Signal K server first: it has no login, so every port it opens stays on this computer.
import net from 'node:net'

const listen = net.Server.prototype.listen
net.Server.prototype.listen = function (first, ...rest) {
  if (first !== null && typeof first === 'object') {
    return listen.call(this, first.port === undefined ? first : { ...first, host: '127.0.0.1' }, ...rest)
  }
  if (typeof first === 'string' && Number.isNaN(Number(first))) return listen.call(this, first, ...rest) // a local socket
  const done = rest.find((r) => typeof r === 'function')
  return listen.call(this, { port: Number(first ?? 0), host: '127.0.0.1' }, ...(done ? [done] : []))
}
