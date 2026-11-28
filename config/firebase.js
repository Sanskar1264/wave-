const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

const serviceAccountPath = path.join(__dirname, "../firebase-admin.json");

if (fs.existsSync(serviceAccountPath)) {
  try {
    const serviceAccount = require(serviceAccountPath);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: process.env.FIREBASE_DATABASE_URL || "https://wave-755af.firebaseio.com"
    });
    console.log("Firebase Admin initialized successfully.");
  } catch (error) {
    console.warn("Firebase Admin initialization error:", error.message);
  }
} else {
  console.warn("⚠️ Warning: firebase-admin.json not found in root. Firebase push notifications / auth will be disabled until configured.");
}

module.exports = admin;
