import { auth } from './firebase-config.js';
import {
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

window.login = function () {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  window.setLoginLoading(true);
  window.hideLoginError();

  signInWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
      console.log("Login success:", userCredential.user.email);
      window.location.href = "dashboard.html";
    })
    .catch((error) => {
      window.setLoginLoading(false);
      window.showLoginError("Email atau password salah");
    });
};