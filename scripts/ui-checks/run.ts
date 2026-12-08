// Runs the prototype's browser checks against the React app on a running dev server.
//
//   pnpm ui:checks            every check
//   pnpm ui:checks break/     the checks whose key contains "break/" (G1, extra/G1, ...)
//
// It prints `PASS|FAIL <reviewer>/<id>  <detail>` per check and `SCORE n failing of m`, and writes the
// same lines to .ui-checks/last.txt (UI_CHECKS_OUT). Needs: the dev server at UI_CHECKS_URL
// (default http://localhost:3003), the local database with `pnpm ui:fixtures` run, and the env of
// mise.local.toml (DATABASE_URL, SESSION_SECRET), so run it through mise.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import { checks as apple } from './checks/apple.ts'
import { checks as breakUi } from './checks/break.ts'
import { checks as choreo } from './checks/choreo.ts'
import { checks as emil } from './checks/emil.ts'
import { checks as extra } from './checks/extra.ts'
import { checks as mobile } from './checks/mobile.ts'
import { checks as motion } from './checks/motion.ts'
import { checks as opps } from './checks/opps.ts'
import { checks as ranim } from './checks/ranim.ts'
import { checks as remove } from './checks/remove.ts'
import { clearAuthLimits, closeDb, dropStrayGifts, resetUser, userIdOf } from './db.ts'
import { CASES } from './fixture-data.ts'
import { BASE, closeLeftovers, desk, go, launch, phone, shutdown, tab } from './lib.ts'
import type { Check } from './lib.ts'
import { ROUTE_NAMES } from './routes.ts'
import { endSessions } from './session.ts'

const ALL: Check[] = [
  ...breakUi,
  ...mobile,
  ...motion,
  ...extra,
  ...remove,
  ...apple,
  ...choreo,
  ...opps,
  ...ranim,
  ...emil,
]
const CHECK_TIMEOUT_MS = 120_000
const OUT = process.env.UI_CHECKS_OUT ?? '.ui-checks/last.txt'

const filter = process.argv[2] ?? ''
const keys = ALL.flatMap((check) => check.keys)
const duplicate = keys.find((key, index) => keys.indexOf(key) !== index)
if (duplicate !== undefined) {
  throw new Error(`Two checks report ${duplicate}`)
}
const picked = ALL.filter((check) => check.keys.some((key) => key.includes(filter)))

const lines: string[] = []
function print(line: string) {
  lines.push(line)
  console.log(line)
}

/** Vite compiles a route on its first request; open each once so no check times its compile. */
async function warm() {
  for (const options of [phone(3), desk()]) {
    const t = await tab({ options })
    for (const route of ROUTE_NAMES) {
      await go(t, route, 0).catch(() => {})
    }
    await t.close()
  }
}

/** The first line of an error, plus the element a playwright timeout was waiting for. */
function reason(error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  const waiting = /waiting for (?<what>.+)/u.exec(message)?.groups?.what
  return `${message.split('\n')[0] ?? ''}${waiting === undefined ? '' : ` waiting for ${waiting}`}`
}

async function runOne(check: Check) {
  const got = new Map<string, string>()
  const report = (key: string, ok: boolean, detail: string) => {
    if (!check.keys.includes(key)) {
      throw new Error(`${key} is not one of this check's keys`)
    }
    got.set(key, `${ok ? 'PASS' : 'FAIL'} ${key}  ${detail}`)
  }
  let failure = ''
  let timer: NodeJS.Timeout | undefined
  try {
    await Promise.race([
      check.run(report),
      new Promise((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`timed out after ${CHECK_TIMEOUT_MS / 1000}s`))
        }, CHECK_TIMEOUT_MS)
      }),
    ])
  } catch (error) {
    failure = reason(error)
  } finally {
    clearTimeout(timer)
    await closeLeftovers()
  }
  for (const key of check.keys) {
    if (key.includes(filter)) {
      print(got.get(key) ?? `FAIL ${key}  threw: ${failure || 'reported nothing'}`)
    }
  }
}

try {
  await userIdOf('demo')
  await clearAuthLimits()
  await dropStrayGifts()
  for (const name of CASES) {
    await resetUser(name)
  }
  await launch()
  print(`# ${BASE}${filter ? ` filter "${filter}"` : ''}, ${new Date().toISOString()}`)
  await warm()
  for (const check of picked) {
    await runOne(check)
  }
} finally {
  await shutdown()
  await endSessions()
  await dropStrayGifts()
  await closeDb()
}

const verdicts = lines.filter((line) => /^(?:PASS|FAIL) /u.test(line))
const failing = verdicts.filter((line) => line.startsWith('FAIL')).length
print(`SCORE ${failing} failing of ${verdicts.length}`)
mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, `${lines.join('\n')}\n`)
