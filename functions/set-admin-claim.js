const { applicationDefault, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const uid = process.argv[2];
if (!uid) {
  throw new Error('Usage: node set-admin-claim.js <firebase-auth-uid>');
}

initializeApp({
  credential: applicationDefault(),
  projectId: process.env.FIREBASE_PROJECT_ID
});

getAuth().setCustomUserClaims(uid, { admin: true })
  .then(() => {
    console.log(`Granted admin claim to ${uid}`);
    process.exitCode = 0;
  })
  .catch(error => {
    console.error('Could not grant admin claim:', error);
    process.exitCode = 1;
  });
