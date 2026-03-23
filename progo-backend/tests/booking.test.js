const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const User = require('../src/models/User');
const WorkerProfile = require('../src/models/WorkerProfile');
const Category = require('../src/models/Category');
const Booking = require('../src/models/Booking');

let mongoServer;
let customerToken, workerToken, workerUser, customerUser, category, workerProfile;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-secret';
  process.env.JWT_EXPIRES_IN = '7d';
  process.env.PLATFORM_COMMISSION_RATE = '0.20';
  process.env.NODE_ENV = 'test';
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  // Clear collections
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }

  // Create category
  category = await Category.create({
    name: 'Plumbing',
    slug: 'plumbing',
    icon: 'water',
    description: 'Plumbing services',
  });

  // Register customer
  const custRes = await request(app)
    .post('/api/auth/register')
    .send({
      email: 'customer@test.com',
      phone: '+21611111111',
      password: 'password123',
      firstName: 'Customer',
      lastName: 'Test',
      role: 'customer',
    });
  customerToken = custRes.body.data.token;
  customerUser = await User.findById(custRes.body.data.user.id);

  // Register worker
  const workerRes = await request(app)
    .post('/api/auth/register')
    .send({
      email: 'worker@test.com',
      phone: '+21622222222',
      password: 'password123',
      firstName: 'Worker',
      lastName: 'Test',
      role: 'worker',
    });
  workerToken = workerRes.body.data.token;
  workerUser = await User.findById(workerRes.body.data.user.id);

  // Set up worker profile with service
  workerProfile = await WorkerProfile.findOne({ user: workerUser._id });
  workerProfile.isApproved = true;
  workerProfile.isVerified = true;
  workerProfile.categories = [category._id];
  workerProfile.services = [
    {
      name: 'Pipe Repair',
      description: 'Fix leaky pipes',
      category: category._id,
      price: 50,
      priceType: 'fixed',
      duration: 60,
      isActive: true,
    },
  ];
  await workerProfile.save();
});

describe('Booking Flow', () => {
  describe('POST /api/bookings', () => {
    it('should create a booking successfully', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          workerId: workerUser._id.toString(),
          serviceIndex: 0,
          scheduledDate: tomorrow.toISOString(),
          scheduledTime: '14:00',
          address: '123 Test Street',
          city: 'Tunis',
          paymentMethodId: 'pm_test_123',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.booking.status).toBe('pending');
      expect(res.body.data.booking.paymentStatus).toBe('escrow');
      expect(res.body.data.booking.service.name).toBe('Pipe Repair');
      expect(res.body.data.booking.subtotal).toBe(50);
    });

    it('should calculate commission correctly', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          workerId: workerUser._id.toString(),
          serviceIndex: 0,
          scheduledDate: tomorrow.toISOString(),
          scheduledTime: '14:00',
          address: '123 Test Street',
          paymentMethodId: 'pm_test_123',
        });

      const booking = await Booking.findById(res.body.data.booking._id);
      expect(booking.commissionRate).toBe(0.20);
      expect(booking.commissionAmount).toBe(10); // 50 * 0.20
      expect(booking.workerPayout).toBe(40); // 50 - 10
    });

    it('should reject booking for unapproved worker', async () => {
      workerProfile.isApproved = false;
      await workerProfile.save();

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          workerId: workerUser._id.toString(),
          serviceIndex: 0,
          scheduledDate: tomorrow.toISOString(),
          scheduledTime: '14:00',
          address: '123 Test Street',
          paymentMethodId: 'pm_test_123',
        });

      expect(res.status).toBe(400);
    });
  });

  describe('Booking Status Flow', () => {
    let booking;

    beforeEach(async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          workerId: workerUser._id.toString(),
          serviceIndex: 0,
          scheduledDate: tomorrow.toISOString(),
          scheduledTime: '14:00',
          address: '123 Test Street',
          paymentMethodId: 'pm_test_123',
        });

      booking = res.body.data.booking;
    });

    it('worker should accept a booking', async () => {
      const res = await request(app)
        .put(`/api/workers/bookings/${booking._id}/accept`)
        .set('Authorization', `Bearer ${workerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.booking.status).toBe('accepted');
    });

    it('worker should reject a booking', async () => {
      const res = await request(app)
        .put(`/api/workers/bookings/${booking._id}/reject`)
        .set('Authorization', `Bearer ${workerToken}`)
        .send({ reason: 'Schedule conflict' });

      expect(res.status).toBe(200);
      expect(res.body.data.booking.status).toBe('rejected');
    });

    it('should follow full booking lifecycle: accept -> start -> complete', async () => {
      // Accept
      await request(app)
        .put(`/api/workers/bookings/${booking._id}/accept`)
        .set('Authorization', `Bearer ${workerToken}`);

      // Start
      const startRes = await request(app)
        .put(`/api/workers/bookings/${booking._id}/start`)
        .set('Authorization', `Bearer ${workerToken}`);

      expect(startRes.body.data.booking.status).toBe('in_progress');

      // Complete
      const completeRes = await request(app)
        .put(`/api/workers/bookings/${booking._id}/complete`)
        .set('Authorization', `Bearer ${workerToken}`);

      expect(completeRes.body.data.booking.status).toBe('completed');
    });

    it('customer should cancel a pending booking', async () => {
      const res = await request(app)
        .put(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ reason: 'Changed my mind' });

      expect(res.status).toBe(200);
      expect(res.body.data.booking.status).toBe('cancelled');
      expect(res.body.data.booking.cancelledBy).toBe('customer');
      expect(res.body.data.booking.paymentStatus).toBe('refunded');
    });

    it('should not cancel an in-progress booking', async () => {
      // Accept and start
      await request(app)
        .put(`/api/workers/bookings/${booking._id}/accept`)
        .set('Authorization', `Bearer ${workerToken}`);
      await request(app)
        .put(`/api/workers/bookings/${booking._id}/start`)
        .set('Authorization', `Bearer ${workerToken}`);

      const res = await request(app)
        .put(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(400);
    });
  });
});

describe('Payment Flow', () => {
  it('should release payment after job completion', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Create booking
    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        workerId: workerUser._id.toString(),
        serviceIndex: 0,
        scheduledDate: tomorrow.toISOString(),
        scheduledTime: '14:00',
        address: '123 Test Street',
        paymentMethodId: 'pm_test_123',
      });

    const bookingId = bookingRes.body.data.booking._id;

    // Accept -> Start -> Complete
    await request(app)
      .put(`/api/workers/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${workerToken}`);
    await request(app)
      .put(`/api/workers/bookings/${bookingId}/start`)
      .set('Authorization', `Bearer ${workerToken}`);
    await request(app)
      .put(`/api/workers/bookings/${bookingId}/complete`)
      .set('Authorization', `Bearer ${workerToken}`);

    // Release payment (normally admin/system triggered)
    const releaseRes = await request(app)
      .post(`/api/payments/release/${bookingId}`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(releaseRes.status).toBe(200);
    expect(releaseRes.body.data.booking.paymentStatus).toBe('released');
    expect(releaseRes.body.data.payout).toBe(40); // 50 - 20% commission
    expect(releaseRes.body.data.commission).toBe(10);

    // Check worker balance updated
    const updatedProfile = await WorkerProfile.findOne({ user: workerUser._id });
    expect(updatedProfile.availableBalance).toBe(40);
    expect(updatedProfile.totalEarnings).toBe(40);
  });
});
