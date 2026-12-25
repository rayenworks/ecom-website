const path = require('path');
const readline = require('readline');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDatabase = require('../config/database');
const Owner = require('../models/Owner');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

function askQuestion(rl, questionText) {
  return new Promise(function (resolve) {
    rl.question(questionText, function (answer) {
      resolve(answer);
    });
  });
}

async function createOwner() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  try {
    await connectDatabase();

    const existingOwner = await Owner.findOne();
    if (existingOwner) {
      console.log('Owner account already exists. Only one owner is allowed.');
      return;
    }

    const rawEmail = await askQuestion(rl, 'Enter owner email: ');
    const email = rawEmail.trim().toLowerCase();

    if (!email || email.indexOf('@') === -1 || email.indexOf('.') === -1) {
      console.log('Invalid email address.');
      return;
    }

    const password = await askQuestion(rl, 'Enter owner password (minimum 8 characters): ');

    if (!password || password.length < 8) {
      console.log('Password must be at least 8 characters long.');
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await Owner.create({
      email: email,
      passwordHash: passwordHash
    });

    console.log('Owner account created successfully for ' + email);
  } catch (error) {
    console.error('Failed to create owner:', error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

createOwner();
