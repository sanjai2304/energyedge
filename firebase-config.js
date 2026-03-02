import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// Your exact Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyACN7cCNTT5QXFRib8u0JwK5syLVCz65Wk",
    authDomain: "customer-e5efb.firebaseapp.com",
    projectId: "customer-e5efb",
    storageBucket: "customer-e5efb.firebasestorage.app",
    messagingSenderId: "122042393962",
    appId: "1:122042393962:web:7190de95618d3b0b107113",
    measurementId: "G-G0VZ38RRDG",

    // 👇 YOUR REALTIME DATABASE URL GOES HERE:
    // It should look something like "https://customer-e5efb-default-rtdb.asia-southeast1.firebasedatabase.app"
    databaseURL: "https://customer-e5efb-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
