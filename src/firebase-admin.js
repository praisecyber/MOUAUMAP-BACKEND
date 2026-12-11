import { applicationDefault, cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getMessaging } from 'firebase-admin/messaging';

export class FirebaseAdminConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'FirebaseAdminConfigurationError';
  }
}

function getFirebaseAdminApp() {
  if (getApps().length) return getApp();

  let credential;
  let projectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (serviceAccountJson) {
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(serviceAccountJson);
    } catch {
      throw new FirebaseAdminConfigurationError('FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.');
    }
    if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
      throw new FirebaseAdminConfigurationError('FIREBASE_SERVICE_ACCOUNT_JSON is missing required service account fields.');
    }
    projectId = projectId || serviceAccount.project_id;
    try {
      credential = cert(serviceAccount);
    } catch {
      throw new FirebaseAdminConfigurationError('Firebase service-account credentials could not be initialized.');
    }
  } else {
    if (!projectId && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      throw new FirebaseAdminConfigurationError(
        'Set FIREBASE_PROJECT_ID or configure Google Application Default Credentials.'
      );
    }
    try {
      credential = applicationDefault();
    } catch {
      throw new FirebaseAdminConfigurationError(
        'Configure FIREBASE_SERVICE_ACCOUNT_JSON or valid Google Application Default Credentials.'
      );
    }
  }

  try {
    const options = { credential };
    if (projectId) options.projectId = projectId;
    return initializeApp(options);
  } catch {
    throw new FirebaseAdminConfigurationError('Firebase Admin could not initialize. Check the project and credential configuration.');
  }
}

export async function verifyFirebaseIdToken(token) {
  return getAuth(getFirebaseAdminApp()).verifyIdToken(token);
}

export async function sendFirebaseNotification(message) {
  return getMessaging(getFirebaseAdminApp()).send(message);
}
