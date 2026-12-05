import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD6UCqcDd7G6UiosFD19kc-JsW8Aw3BD6w",
  authDomain: "biblioflow-dbb5f.firebaseapp.com",
  projectId: "biblioflow-dbb5f",
  storageBucket: "biblioflow-dbb5f.firebasestorage.app",
  messagingSenderId: "946137946472",
  appId: "1:946137946472:web:04a0020e34ed23782c9edd",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
