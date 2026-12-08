// Writes the donors and gifts the UI checks assume (fixture-data.ts) into the local database.
//
//   pnpm ui:fixtures          replace the fixture rows
//   pnpm ui:fixtures --clear  remove them and add nothing
//
// It runs only against a database on this machine and touches only check.test users and their
// CHK gifts, so it can run before or after `pnpm db:seed`.
import { clearFixtures, closeDb, writeFixtures } from './db.ts'
import { CASES, FIXTURES } from './fixture-data.ts'

try {
  if (process.argv.includes('--clear')) {
    await clearFixtures()
    console.log('Removed the check.test users and their gifts.')
  } else {
    await writeFixtures()
    for (const name of CASES) {
      const user = FIXTURES[name]
      console.log(`${name.padEnd(9)} ${user.email} (${user.role}), ${user.gifts.length} gifts`)
    }
  }
} finally {
  await closeDb()
}
