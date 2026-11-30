const crypto = require('crypto');

function getMasterAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) return null;
  const fullName = (process.env.ADMIN_NAME || 'Master Admin').trim() || 'Master Admin';
  const fingerprint = crypto.createHash('sha256').update(`${email}:${password}`).digest('hex').slice(0, 16);
  return { email, password, fullName, fingerprint };
}

function safeSecretEqual(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function buildMasterUser(master) {
  return {
    id: null,
    email: master.email,
    fullName: master.fullName,
    phone: null,
    roleId: 1,
    role: 'admin',
    isMaster: true
  };
}

module.exports = { getMasterAdmin, safeSecretEqual, buildMasterUser };
