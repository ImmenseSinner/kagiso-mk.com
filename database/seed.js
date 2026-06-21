/**
 * Seeds the service catalogue with KG's Computer Services' real price list,
 * and creates a default admin account if one does not exist.
 * Usage:  npm run seed
 */
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const env = require('../config/env');

const services = [
  // ── Typing & Printing ─────────────────────────────────────
  { slug: 'cv-typing', name: 'CV Typing', category: 'Typing & Printing', description: 'Professional typing of your CV / résumé from your details, in a clean editable format.', price: 13, unit: 'per CV', is_course: 0, order: 1 },
  { slug: 'cv-typing-printing', name: 'CV Typing & Printing', category: 'Typing & Printing', description: 'CV typed and printed on quality paper — ready to hand in.', price: 19, unit: 'per CV', is_course: 0, order: 2 },
  { slug: 'cv-revamp', name: 'CV Revamp', category: 'Typing & Printing', description: 'Give your existing CV a modern, professional makeover (optional photo).', price: 50, unit: 'per CV', is_course: 0, order: 3 },
  { slug: 'photocopy-bw', name: 'Photocopying (Black & White)', category: 'Typing & Printing', description: 'High-quality black & white photocopies.', price: 2, unit: 'per side', is_course: 0, order: 4 },
  { slug: 'photocopy-colour', name: 'Photocopying (Colour)', category: 'Typing & Printing', description: 'Vibrant colour photocopies.', price: 6, unit: 'per side', is_course: 0, order: 5 },
  { slug: 'printout-bw', name: 'Printout (Black & White)', category: 'Typing & Printing', description: 'Black & white printing of your documents.', price: 3, unit: 'per page', is_course: 0, order: 6 },
  { slug: 'printout-colour', name: 'Printout (Colour)', category: 'Typing & Printing', description: 'Full-colour printing of your documents.', price: 11, unit: 'per page', is_course: 0, order: 7 },
  { slug: 'essay-typing', name: 'Essay Typing', category: 'Typing & Printing', description: 'Accurate typing of essays and assignments (text only).', price: 15, unit: 'per page', is_course: 0, order: 8 },

  // ── Online Tasks & Registrations ──────────────────────────
  { slug: 'research-assistance', name: 'Research Assistance', category: 'Online Tasks', description: 'Help with online research for assignments and projects.', price: 10, unit: 'per 30 minutes', is_course: 0, order: 10 },
  { slug: 'university-application', name: 'University Applications', category: 'Online Tasks', description: 'Assistance with university / college applications.', price: 100, unit: 'per 3 applications', is_course: 0, order: 11 },
  { slug: 'company-registration', name: 'Company Registration', category: 'Online Tasks', description: 'New company / business registration (CIPC).', price: 500, unit: 'each', is_course: 0, order: 12 },
  { slug: 'bbbee-certificate', name: 'B-BBEE Certificate', category: 'Online Tasks', description: 'Affidavit / B-BBEE certificate assistance.', price: 150, unit: 'each', is_course: 0, order: 13 },
  { slug: 'tax-number', name: 'Tax Number Registration', category: 'Online Tasks', description: 'SARS income tax number registration.', price: 50, unit: 'each', is_course: 0, order: 14 },
  { slug: 'business-profile-typing', name: 'Business Profile Typing', category: 'Online Tasks', description: 'Professional business profile document.', price: 60, unit: 'each', is_course: 0, order: 15 },
  { slug: 'email-creation', name: 'Email Account Creation & Setup', category: 'Online Tasks', description: 'Creation of professional email accounts and document emailing.', price: 50, unit: 'each', is_course: 0, order: 16 },

  // ── Tutoring & Courses (issue certificates) ───────────────
  { slug: 'computer-tutor', name: 'Computer Tutoring', category: 'Tutoring & Courses', description: 'One-on-one computer tutoring tailored to your needs. Certificate of completion issued.', price: 120, unit: 'per hour', is_course: 1, order: 20 },
  { slug: 'maths-grade-10-11', name: 'Mathematics — Grade 10, 11, L2 & L3', category: 'Tutoring & Courses', description: 'Monthly mathematics tutoring for Grade 10–11 and NCV L2/L3. Certificate issued on completion.', price: 320, unit: 'per month', is_course: 1, order: 21 },
  { slug: 'ncv-system-development', name: 'NC(V) Introduction to System Development L2', category: 'Tutoring & Courses', description: 'Tutoring for the NC(V) Intro to System Development L2 curriculum. Certificate issued on completion.', price: 280, unit: 'per month', is_course: 1, order: 22 },
  { slug: 'maths-assignments', name: 'Mathematics Assignments — Grade 10 & 11', category: 'Tutoring & Courses', description: 'Guided assistance with maths assignment papers. Certificate of participation issued.', price: 200, unit: 'per paper', is_course: 1, order: 23 },
  { slug: 'microsoft-office-course', name: 'Microsoft Office Course', category: 'Tutoring & Courses', description: 'Learn Microsoft Office (Word, Excel, PowerPoint). Certificate of completion issued.', price: 300, unit: 'per course', is_course: 1, order: 24 },

  // ── Repairs & Software ────────────────────────────────────
  { slug: 'computer-repairs', name: 'Computer Repairs', category: 'Repairs & Software', description: 'Diagnostic and repair of desktops and laptops. Final price confirmed after inspection.', price: 150, unit: 'assessment', is_course: 0, order: 30 },
  { slug: 'windows-10', name: 'Windows 10 Installation', category: 'Repairs & Software', description: 'Genuine Windows 10 installation and setup.', price: 450, unit: 'each', is_course: 0, order: 31 },
  { slug: 'windows-11', name: 'Windows 11 Installation', category: 'Repairs & Software', description: 'Genuine Windows 11 installation and setup.', price: 650, unit: 'each', is_course: 0, order: 32 },
];

async function seedServices(pool) {
  for (const s of services) {
    await pool.query(
      `INSERT INTO services (slug, name, category, description, price, unit, is_course, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name), category = VALUES(category),
         description = VALUES(description), price = VALUES(price),
         unit = VALUES(unit), is_course = VALUES(is_course),
         display_order = VALUES(display_order), active = 1`,
      [s.slug, s.name, s.category, s.description, s.price, s.unit, s.is_course, s.order]
    );
  }
  console.log(`   ✓ Seeded ${services.length} services.`);
}

async function seedAdmin(pool) {
  const adminEmail = 'admin@kgs.co.za';
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (existing.length) {
    console.log('   ℹ️  Admin account already exists (admin@kgs.co.za).');
    return;
  }
  const hash = await bcrypt.hash('admin12345', 10);
  await pool.query(
    `INSERT INTO users (full_name, email, phone, password_hash, is_verified, role)
     VALUES (?, ?, ?, ?, 1, 'admin')`,
    ['Site Administrator', adminEmail, env.business.phone, hash]
  );
  console.log('   ✓ Created admin account — email: admin@kgs.co.za  password: admin12345');
}

async function run() {
  console.log('▶️  Seeding database…');
  const pool = db.getPool();
  await seedServices(pool);
  await seedAdmin(pool);
  console.log('✅ Seeding complete.\n');
  process.exit(0);
}

run().catch((err) => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
