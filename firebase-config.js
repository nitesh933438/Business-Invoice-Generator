// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBYo7J-Zv5jjfqdFQ-H3NV1J125DdIiDak",
  authDomain: "invoicy-10306.firebaseapp.com",
  projectId: "invoicy-10306",
  storageBucket: "invoicy-10306.firebasestorage.app",
  messagingSenderId: "1089463797396",
  appId: "1:1089463797396:web:a7884935a990fa55a35681",
  measurementId: "G-TPFMRSGYG9"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Services
const auth = firebase.auth();
const db = firebase.firestore();

// Provider for Google Auth
const googleProvider = new firebase.auth.GoogleAuthProvider();
