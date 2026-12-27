import admin from "firebase-admin";
import env from "../config_env";

const getFirebaseApp = () => {
    if (admin.apps.length > 0) {
        return admin.apps[0]!;
    }
    if (!env.FIREBASE_PROJECT_ID) {
        throw new Error("FIREBASE_PROJECT_ID is not configured");
    }
    return admin.initializeApp({
        projectId: env.FIREBASE_PROJECT_ID
    });
};

export interface VerifiedFirebaseUser {
    email?: string;
    email_verified?: boolean;
    uid: string;
}

export const verifyFirebaseIdToken = async (idToken: string): Promise<VerifiedFirebaseUser> => {
    const app = getFirebaseApp();
    const decoded = await app.auth().verifyIdToken(idToken);
    return {
        uid: decoded.uid,
        email: decoded.email,
        email_verified: decoded.email_verified
    };
};
