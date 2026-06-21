import sequelize from '../config/database';
import { Service } from '../models';

const services = [
  {
    name: 'Typing & Printing',
    slug: 'typing-printing',
    category: 'Typing & Printing',
    description: 'Professional typing, printing, photocopying, and binding services.',
    price: 50,
    unit: 'per page',
    isCourse: false,
    active: true,
    displayOrder: 1,
  },
  {
    name: 'CV & Resume Writing',
    slug: 'cv-resume-writing',
    category: 'Document Services',
    description: 'Professional CV and resume writing to help you stand out.',
    price: 250,
    unit: 'per document',
    isCourse: false,
    active: true,
    displayOrder: 2,
  },
  {
    name: 'Computer Repairs',
    slug: 'computer-repairs',
    category: 'Repairs & Software',
    description: 'Hardware diagnostics, repairs, upgrades, and virus removal.',
    price: 350,
    unit: 'per visit',
    isCourse: false,
    active: true,
    displayOrder: 3,
  },
  {
    name: 'Office Skills Course',
    slug: 'office-skills-course',
    category: 'Courses & Tutoring',
    description: 'Learn Microsoft Office, typing skills, and office productivity.',
    price: 1500,
    unit: 'per course',
    isCourse: true,
    active: true,
    displayOrder: 4,
  },
  {
    name: 'System Development Course',
    slug: 'system-development-course',
    category: 'Courses & Tutoring',
    description: 'Full stack development – HTML, CSS, JavaScript, React, Node.js.',
    price: 2500,
    unit: 'per course',
    isCourse: true,
    active: true,
    displayOrder: 5,
  },
  {
    name: 'Online Applications & Registrations',
    slug: 'online-applications',
    category: 'Online Services',
    description: 'Help with online applications, company registrations, and forms.',
    price: 150,
    unit: 'per application',
    isCourse: false,
    active: true,
    displayOrder: 6,
  },
];

async function seed() {
  try {
    await sequelize.authenticate();
    console.log('Connected to database.');

    // Clear existing services
    await Service.destroy({ where: {} });
    console.log('Cleared existing services.');

    // Insert new services
    await Service.bulkCreate(services);
    console.log(`✅ Seeded ${services.length} services.`);

    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();