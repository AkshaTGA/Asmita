// Creates an administrator account (or resets its password with --reset).
//
//   npm run admin:create -- --email you@example.com [--name "Full Name"] [--reset]
//
// The password is read from the ADMIN_PASSWORD environment variable, or typed at a hidden
// prompt. It is never accepted as a command-line argument (it would end up in shell history)
// and is never printed. Passwords are hashed with bcrypt before they are stored.
const readline = require('readline');
const db = require('./db');
const { ensureAdmin, MIN_PASSWORD_LENGTH } = require('./admin_account');

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

function promptHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('No terminal available. Set ADMIN_PASSWORD in the environment instead.'));
      return;
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (text) => {
      if (text.includes(question)) rl.output.write(text);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function main() {
  const email = argValue('--email') || process.env.ADMIN_EMAIL;
  const fullName = argValue('--name') || 'Administrator';
  const resetPassword = process.argv.includes('--reset');

  if (!email) throw new Error('Provide --email <address> (or set ADMIN_EMAIL).');
  if (db.isMemoryMode) throw new Error('Refusing to run against the in-memory adapter. Set DATABASE_URL.');

  const password =
    process.env.ADMIN_PASSWORD || (await promptHidden(`Password for ${email} (min ${MIN_PASSWORD_LENGTH} chars): `));

  const outcome = await ensureAdmin(db, { email, password, fullName, resetPassword });
  const messages = {
    created: `Admin account created for ${email}.`,
    'password-reset': `Password reset for ${email}.`,
    exists: `${email} already exists; nothing changed. Use --reset to replace its password.`
  };
  console.log(messages[outcome]);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
