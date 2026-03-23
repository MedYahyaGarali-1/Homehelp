require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const Category = require('../models/Category');
const logger = require('../utils/logger');

const categories = [
  { name: 'Plumbing', slug: 'plumbing', icon: 'water', description: 'Pipe repairs, installations, leak fixes', sortOrder: 1 },
  { name: 'Electrician', slug: 'electrician', icon: 'flash', description: 'Electrical repairs, wiring, installations', sortOrder: 2 },
  { name: 'AC Repair', slug: 'ac-repair', icon: 'thermometer', description: 'Air conditioning service and repair', sortOrder: 3 },
  { name: 'Carpentry', slug: 'carpentry', icon: 'hammer', description: 'Furniture repair, woodwork, installations', sortOrder: 4 },
  { name: 'Cleaning', slug: 'cleaning', icon: 'sparkles', description: 'Home cleaning, deep cleaning, office cleaning', sortOrder: 5 },
  { name: 'Handyman', slug: 'handyman', icon: 'construct', description: 'General repairs and maintenance', sortOrder: 6 },
  { name: 'Painting', slug: 'painting', icon: 'color-palette', description: 'Interior and exterior painting', sortOrder: 7 },
  { name: 'Moving', slug: 'moving', icon: 'car', description: 'Home and office moving services', sortOrder: 8 },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB for seeding...');

    // Clear existing data
    await Promise.all([
      Category.deleteMany({}),
      User.deleteMany({}),
      WorkerProfile.deleteMany({}),
    ]);

    // Create categories
    const createdCategories = await Category.insertMany(categories);
    logger.info(`✅ Created ${createdCategories.length} categories`);

    // Create admin user
    const admin = await User.create({
      email: 'admin@progo.com',
      phone: '+21600000000',
      password: 'admin123',
      firstName: 'Admin',
      lastName: 'ProGo',
      role: 'admin',
      isEmailVerified: true,
      isPhoneVerified: true,
    });
    logger.info('✅ Created admin user (admin@progo.com / admin123)');

    // Create sample customer
    const customer = await User.create({
      email: 'customer@test.com',
      phone: '+21611111111',
      password: 'test123',
      firstName: 'Ahmed',
      lastName: 'Ben Ali',
      role: 'customer',
      location: {
        type: 'Point',
        coordinates: [10.1815, 36.8065], // Tunis
        address: '10 Avenue Habib Bourguiba',
        city: 'Tunis',
        country: 'Tunisia',
      },
    });
    logger.info('✅ Created sample customer (customer@test.com / test123)');

    // Create sample workers
    const worker1 = await User.create({
      email: 'plumber@test.com',
      phone: '+21622222222',
      password: 'test123',
      firstName: 'Mohamed',
      lastName: 'Trabelsi',
      role: 'worker',
      location: {
        type: 'Point',
        coordinates: [10.1700, 36.8000],
        address: '25 Rue de la Liberté',
        city: 'Tunis',
        country: 'Tunisia',
      },
    });

    await WorkerProfile.create({
      user: worker1._id,
      bio: 'Professional plumber with 10 years of experience. Quality work guaranteed!',
      categories: [createdCategories[0]._id], // Plumbing
      skills: ['Pipe repair', 'Water heater installation', 'Drain cleaning', 'Leak detection'],
      services: [
        {
          name: 'Basic Plumbing Repair',
          description: 'Fix leaks, unclog drains, repair faucets',
          category: createdCategories[0]._id,
          price: 50,
          priceType: 'fixed',
          duration: 60,
        },
        {
          name: 'Water Heater Service',
          description: 'Installation, repair, and maintenance of water heaters',
          category: createdCategories[0]._id,
          price: 120,
          priceType: 'fixed',
          duration: 120,
        },
      ],
      isVerified: true,
      isApproved: true,
      averageRating: 4.7,
      totalReviews: 23,
      totalCompletedJobs: 45,
      serviceRadius: 30,
    });

    const worker2 = await User.create({
      email: 'electrician@test.com',
      phone: '+21633333333',
      password: 'test123',
      firstName: 'Youssef',
      lastName: 'Gharbi',
      role: 'worker',
      location: {
        type: 'Point',
        coordinates: [10.1900, 36.8100],
        address: '5 Rue de Marseille',
        city: 'Tunis',
        country: 'Tunisia',
      },
    });

    await WorkerProfile.create({
      user: worker2._id,
      bio: 'Certified electrician. Safe and reliable electrical services.',
      categories: [createdCategories[1]._id], // Electrician
      skills: ['Wiring', 'Panel upgrades', 'Lighting', 'Safety inspections'],
      services: [
        {
          name: 'Electrical Repair',
          description: 'Fix outlets, switches, wiring issues',
          category: createdCategories[1]._id,
          price: 60,
          priceType: 'fixed',
          duration: 90,
        },
        {
          name: 'Full Home Inspection',
          description: 'Complete electrical safety inspection',
          category: createdCategories[1]._id,
          price: 200,
          priceType: 'fixed',
          duration: 180,
        },
      ],
      isVerified: true,
      isApproved: true,
      averageRating: 4.9,
      totalReviews: 31,
      totalCompletedJobs: 62,
      serviceRadius: 25,
    });

    logger.info('✅ Created sample workers with profiles');
    logger.info('\n🎉 Seeding complete! Sample credentials:');
    logger.info('   Admin:    admin@progo.com / admin123');
    logger.info('   Customer: customer@test.com / test123');
    logger.info('   Worker 1: plumber@test.com / test123');
    logger.info('   Worker 2: electrician@test.com / test123');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error('Seeding error:', error);
    process.exit(1);
  }
};

seed();
