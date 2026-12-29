// Monta o site e põe no ar: https://cainperezdev.github.io/LP-Advocacia/   Uso: npm run publicar
// O código fica no ramo main; a versão pronta (pasta dist) vai para o ramo gh-pages, que o GitHub mostra.
import { execFileSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

writeFileSync('dist/.nojekyll', '')
const indice = resolve('.git/indice-publicar'), git = (...a) => execFileSync('git', a, { encoding: 'utf8', env: { ...process.env, GIT_INDEX_FILE: indice }, stdio: ['ignore', 'pipe', 'inherit'] }).trim()
try {
  rmSync(indice, { force: true })
  git('--work-tree=dist', 'add', '--all', '--force', '.')
  const antes = git('ls-remote', 'origin', 'refs/heads/gh-pages').split('\t')[0]
  if (antes) git('fetch', '--quiet', 'origin', 'gh-pages')
  const versao = git('commit-tree', git('write-tree'), ...(antes ? ['-p', antes] : []), '-m', `Site montado a partir de ${git('rev-parse', '--short', 'HEAD')}`)
  git('push', 'origin', `${versao}:refs/heads/gh-pages`)
  console.log('Enviado. Em um ou dois minutos aparece em https://cainperezdev.github.io/LP-Advocacia/')
} finally { rmSync(indice, { force: true }) }
