import { schema, withDefaults } from './settings.js'

export default function crankenstein() {
  let settings = withDefaults()
  return {
    id: 'signalk-crankenstein',
    name: 'Crankenstein',
    description: 'Records every engine start and reads the start battery from it',
    schema,
    start(saved) {
      settings = withDefaults(saved)
    },
    stop() {},
    // The live page reads its paths and limits here; signalkApiRoutes is open to anyone who may read data.
    signalKApiRoutes(router) {
      router.get('/crankenstein/settings', (_req, res) => res.json(settings))
      return router
    }
  }
}
