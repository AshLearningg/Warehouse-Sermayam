<script type="module">
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
  import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  const firebaseConfig = {
    apiKey: "AIzaSyAyAHTtyJySeOD0_IPGGZfrN3jAa3MVU4I",
    authDomain: "warehouse-sermayam.firebaseapp.com",
    projectId: "warehouse-sermayam",
    storageBucket: "warehouse-sermayam.firebasestorage.app",
    messagingSenderId: "63949914584",
    appId: "1:63949914584:web:93ead85004cd6afbf032ad",
    measurementId: "G-RJYHHKYH4S"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const analytics = getAnalytics(app);
</script>
