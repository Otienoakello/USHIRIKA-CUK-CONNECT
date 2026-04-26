/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Database Seeder
 * ═══════════════════════════════════════════════════════════════
 *
 * Seeds the super admin account on first startup.
 * ═══════════════════════════════════════════════════════════════
 */

const User = require('../modules/auth/auth.model');
const { hashPassword } = require('../utils/password.utils');
const config = require('./index');
const logger = require('../shared/logger');

const log = logger.child({ module: 'seeder' });

const seedAdmin = async () => {
  try {
    const adminEmail = config.superAdmin.email;
    const existing = await User.findOne({ email: adminEmail });

    if (existing) {
      log.info('Super admin already exists', { email: adminEmail });
      return;
    }

    const hashedPwd = await hashPassword(config.superAdmin.defaultPassword);

    await User.create({
      name: 'System Administrator',
      email: adminEmail,
      hashedPassword: hashedPwd,
      role: 'admin',
      pseudonym: 'System_Admin_01',
      status: 'active',
      emailVerified: true,
      mustResetPassword: true,
    });

    log.info('Super admin account seeded', {
      email: adminEmail,
      note: 'Default password must be changed on first login',
    });

    console.log('\n╔══════════════════════════════════════════════════╗');
    console.log('║  SUPER ADMIN ACCOUNT CREATED                     ║');
    console.log(`║  Email:    ${adminEmail.padEnd(38, ' ')}║`);
    console.log(`║  Password: ${config.superAdmin.defaultPassword.padEnd(38, ' ')}║`);
    console.log('║  ⚠ Change this password on first login!          ║');
    console.log('╚══════════════════════════════════════════════════╝\n');
  } catch (error) {
    log.error('Failed to seed admin', { error: error.message });
  }
};

module.exports = seedAdmin;
