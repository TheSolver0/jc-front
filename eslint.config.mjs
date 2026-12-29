import config from './packages/eslint-config/index.mjs'
// Le registre V1 accepte des paramètres hétérogènes. Garder son contrat pendant la migration.
export default [...config,{files:['apps/game/src/game/crypto/registry.ts'],rules:{'@typescript-eslint/no-explicit-any':'off'}}]
