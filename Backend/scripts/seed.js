import dotenv from 'dotenv';
import connectDB, { disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import BloodRequest from '../models/BloodRequest.js';
import Donation from '../models/Donation.js';
import Hospital from '../models/Hospital.js';
import bcrypt from 'bcryptjs';

dotenv.config();

const seed = async () => {
  try {
    await connectDB(process.env.MONGODB_URI);

    console.log('Clearing data...');
    await Promise.all([
      User.deleteMany({}),
      BloodRequest.deleteMany({}),
      Donation.deleteMany({}),
      Hospital.deleteMany({}),
    ]);

    const seedPassword = 'demo123';
    const password = await bcrypt.hash(seedPassword, 12);

    const users = await User.insertMany([
      {
        name: 'Sai Teja Koneru',
        email: 'saiteja.kakinada@redconnect.in',
        phone: '9000010001',
        city: 'Kakinada, East Godavari',
        password,
        bloodGroup: 'O+',
        role: 'donor',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [82.2475, 16.9891] },
      },
      {
        name: 'Lakshmi Priya M',
        email: 'lakshmi.rajamahendravaram@redconnect.in',
        phone: '9000010002',
        city: 'Rajamahendravaram, East Godavari',
        password,
        bloodGroup: 'A+',
        role: 'donor',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [81.7927, 17.0005] },
      },
      {
        name: 'Venkata Ramana P',
        email: 'venkataramana.amalapuram@redconnect.in',
        phone: '9000010003',
        city: 'Amalapuram, East Godavari',
        password,
        bloodGroup: 'B+',
        role: 'donor',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [82.017, 16.578] },
      },
      {
        name: 'Anusha Devi T',
        email: 'anusha.tuni@redconnect.in',
        phone: '9000010004',
        city: 'Tuni, East Godavari',
        password,
        bloodGroup: 'AB+',
        role: 'donor',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [82.5461, 17.3595] },
      },
      {
        name: 'Kiran Kumar B',
        email: 'kiran.bhimavaram@redconnect.in',
        phone: '9000010005',
        city: 'Bhimavaram, West Godavari',
        password,
        bloodGroup: 'O-',
        role: 'donor',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [81.5226, 16.5449] },
      },
      {
        name: 'Sravani Ch',
        email: 'sravani.eluru@redconnect.in',
        phone: '9000010006',
        city: 'Eluru, West Godavari',
        password,
        bloodGroup: 'A-',
        role: 'donor',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [81.0952, 16.7107] },
      },
      {
        name: 'Anil Reddy G',
        email: 'anil.tadepalligudem@redconnect.in',
        phone: '9000010007',
        city: 'Tadepalligudem, West Godavari',
        password,
        bloodGroup: 'B-',
        role: 'donor',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [81.5317, 16.814] },
      },
      {
        name: 'Narayana Rao',
        email: 'receiver.kakinada@redconnect.in',
        phone: '9000010101',
        city: 'Kakinada, East Godavari',
        password,
        role: 'receiver',
        location: { type: 'Point', coordinates: [82.2475, 16.9891] },
      },
      {
        name: 'Padmavathi Devi',
        email: 'receiver.eluru@redconnect.in',
        phone: '9000010102',
        city: 'Eluru, West Godavari',
        password,
        role: 'receiver',
        location: { type: 'Point', coordinates: [81.0952, 16.7107] },
      },
      {
        name: 'GGH Kakinada Coordinator',
        email: 'hospital.kakinada@redconnect.in',
        phone: '9000010201',
        city: 'Kakinada, East Godavari',
        password,
        role: 'hospital',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [82.2475, 16.9891] },
      },
      {
        name: 'District Admin Godavari',
        email: 'admin.godavari@redconnect.in',
        phone: '9000010301',
        city: 'Rajamahendravaram, East Godavari',
        password,
        role: 'admin',
        location: { type: 'Point', coordinates: [81.7927, 17.0005] },
      },
      {
        name: 'Donor Demo User',
        email: 'demo.donor@redconnect.in',
        phone: '9000011001',
        city: 'Kakinada, East Godavari',
        password,
        bloodGroup: 'O+',
        role: 'donor',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [82.2475, 16.9891] },
      },
      {
        name: 'Receiver Demo User',
        email: 'demo.receiver@redconnect.in',
        phone: '9000011002',
        city: 'Rajamahendravaram, East Godavari',
        password,
        role: 'receiver',
        location: { type: 'Point', coordinates: [81.7927, 17.0005] },
      },
      {
        name: 'Patient Demo User',
        email: 'demo.patient@redconnect.in',
        phone: '9000011003',
        city: 'Eluru, West Godavari',
        password,
        role: 'patient',
        location: { type: 'Point', coordinates: [81.0952, 16.7107] },
      },
      {
        name: 'Hospital Demo User',
        email: 'demo.hospital@redconnect.in',
        phone: '9000011004',
        city: 'Kakinada, East Godavari',
        password,
        role: 'hospital',
        availabilityStatus: 'available',
        location: { type: 'Point', coordinates: [82.2475, 16.9891] },
      },
      {
        name: 'Admin Demo User',
        email: 'demo.admin@redconnect.in',
        phone: '9000011005',
        city: 'Rajamahendravaram, East Godavari',
        password,
        role: 'admin',
        location: { type: 'Point', coordinates: [81.7927, 17.0005] },
      },
      {
        name: 'Camp Admin Demo User',
        email: 'demo.campadmin@redconnect.in',
        phone: '9000011006',
        city: 'Eluru, West Godavari',
        password,
        role: 'camp_admin',
        location: { type: 'Point', coordinates: [81.0952, 16.7107] },
      },
      {
        name: 'Super Admin Demo User',
        email: 'demo.superadmin@redconnect.in',
        phone: '9000011007',
        city: 'Kakinada, East Godavari',
        password,
        role: 'super_admin',
        location: { type: 'Point', coordinates: [82.2475, 16.9891] },
      },
    ]);

    const userByEmail = new Map(users.map((user) => [user.email, user]));

    const hospitals = await Hospital.insertMany([
      {
        name: 'Government General Hospital Kakinada',
        address: 'Sarpavaram Junction, Kakinada, East Godavari, Andhra Pradesh 533005',
        phone: '0884-2366111',
        email: 'ggh.kakinada@ap.gov.in',
        verified: true,
        location: { type: 'Point', coordinates: [82.2475, 16.9891] },
      },
      {
        name: 'Government Hospital Rajamahendravaram',
        address: 'Danavaipeta, Rajamahendravaram, East Godavari, Andhra Pradesh 533103',
        phone: '0883-2462600',
        email: 'gh.rajamahendravaram@ap.gov.in',
        verified: true,
        location: { type: 'Point', coordinates: [81.7927, 17.0005] },
      },
      {
        name: 'Government Hospital Eluru',
        address: 'Powerpet, Eluru, West Godavari, Andhra Pradesh 534001',
        phone: '08812-230533',
        email: 'gh.eluru@ap.gov.in',
        verified: true,
        location: { type: 'Point', coordinates: [81.0952, 16.7107] },
      },
      {
        name: 'Government Hospital Bhimavaram',
        address: 'Juvvalapalem Road, Bhimavaram, West Godavari, Andhra Pradesh 534202',
        phone: '08816-223344',
        email: 'gh.bhimavaram@ap.gov.in',
        verified: true,
        location: { type: 'Point', coordinates: [81.5226, 16.5449] },
      },
    ]);

    const requests = await BloodRequest.insertMany([
      {
        patientName: 'Ravi Kumar',
        bloodGroup: 'O-',
        hospital: hospitals[0].name,
        city: 'Kakinada, East Godavari',
        hospitalAddress: hospitals[0].address,
        contactName: 'Narayana Rao',
        contactPhone: '9000010101',
        additionalNotes: 'Emergency requirement for trauma care',
        patientAge: 38,
        patientGender: 'male',
        location: hospitals[0].location,
        unitsRequired: 3,
        urgencyLevel: 'critical',
        requestedBy: userByEmail.get('receiver.kakinada@redconnect.in')._id,
        status: 'matching',
      },
      {
        patientName: 'Sailaja Devi',
        bloodGroup: 'B+',
        hospital: hospitals[2].name,
        city: 'Eluru, West Godavari',
        hospitalAddress: hospitals[2].address,
        contactName: 'Padmavathi Devi',
        contactPhone: '9000010102',
        additionalNotes: 'Required for major surgery',
        patientAge: 44,
        patientGender: 'female',
        location: hospitals[2].location,
        unitsRequired: 2,
        urgencyLevel: 'high',
        requestedBy: userByEmail.get('receiver.eluru@redconnect.in')._id,
        status: 'pending',
      },
      {
        patientName: 'Manoj Kumar',
        bloodGroup: 'A-',
        hospital: hospitals[1].name,
        city: 'Rajamahendravaram, East Godavari',
        hospitalAddress: hospitals[1].address,
        contactName: 'Narayana Rao',
        contactPhone: '9000010101',
        additionalNotes: 'Post-operative transfusion support',
        patientAge: 29,
        patientGender: 'male',
        location: hospitals[1].location,
        unitsRequired: 1,
        urgencyLevel: 'medium',
        requestedBy: userByEmail.get('receiver.kakinada@redconnect.in')._id,
        status: 'fulfilled',
      },
    ]);

    const donations = await Donation.insertMany([
      {
        donorId: userByEmail.get('kiran.bhimavaram@redconnect.in')._id,
        requestId: requests[0]._id,
        donationDate: new Date(),
        status: 'scheduled',
      },
      {
        donorId: userByEmail.get('venkataramana.amalapuram@redconnect.in')._id,
        requestId: requests[1]._id,
        donationDate: new Date(),
        status: 'scheduled',
      },
      {
        donorId: userByEmail.get('sravani.eluru@redconnect.in')._id,
        requestId: requests[2]._id,
        donationDate: new Date(),
        status: 'completed',
      },
    ]);

    console.log(
      `Seed complete: ${users.length} users, ${hospitals.length} hospitals, ${requests.length} requests, ${donations.length} donations.`
    );
  } finally {
    await disconnectDB();
  }
};

seed().catch((error) => {
  console.error('Seed failed', error);
  process.exitCode = 1;
});
