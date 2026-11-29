import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { appName, appShortName } from '../src/brand.ts'
import { decodeBackup, encodeBackup } from '../src/backup.ts'
import { initialState, storageKey } from '../src/data.ts'
import { sessionKey } from '../src/session.ts'
import { interfaceSettingsKey } from '../src/interfaceSettings.ts'

test('the visible name is Atlas™ and Home Screen labels stay Atlas', () => {
  assert.equal(appName, 'Atlas™')
  assert.equal(appShortName, 'Atlas')
  assert.ok(!appName.includes('.os') && !appName.includes('.OS'))
})

test('storage keys and the backup format id are unchanged', () => {
  assert.equal(storageKey, 'atlas.os.react.v1')
  assert.equal(sessionKey, 'atlas.os.react.session.v1')
  assert.equal(interfaceSettingsKey, 'atlas.os.interface.v1')
  const backup = JSON.parse(encodeBackup(initialState()))
  assert.equal(backup.format, 'atlas-os-backup')
  assert.equal(backup.version, 1)
  assert.deepEqual(decodeBackup(JSON.stringify(backup)), initialState())
})

test('the document title, manifest and iOS Home Screen title match the brand', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  assert.match(html, /<title>Atlas™<\/title>/)
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="Atlas" \/>/)
  const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'))
  assert.equal(manifest.name, 'Atlas™')
  assert.equal(manifest.short_name, 'Atlas')
})
