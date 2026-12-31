// The plugin's settings, their defaults, and the form the server's admin page draws from them.
import { INRUSH } from './public/attempt.js'

const number = (title, value, description) => ({ type: 'number', title, default: value, description })

export const schema = {
  type: 'object',
  properties: {
    voltagePath: {
      type: 'string',
      title: 'Start battery voltage path',
      default: 'electrical.batteries.starter.voltage'
    },
    currentPath: {
      type: 'string',
      title: 'Start battery current path (optional)',
      description: 'Discharge is negative, as Signal K defines it. Without a current, voltage alone finds the start.',
      default: 'electrical.batteries.starter.current'
    },
    goalVoltage: number('Goal voltage, V', 12),
    alertVoltage: number('Alert below, V', 10, `A guess. Counts from ${INRUSH} s into a start, after the inrush.`),
    warnVoltage: number('Warn below, V', 9, `A guess. Counts from ${INRUSH} s into a start, after the inrush.`),
    fullScaleCurrent: number('Top of the current graph, A', 1200)
  }
}

export function withDefaults(settings = {}) {
  const out = {}
  for (const [key, { default: value }] of Object.entries(schema.properties)) out[key] = settings[key] ?? value
  return out
}
