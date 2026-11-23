/* Set this to your deployed Digital Twin API URL, without a trailing slash.
   Example: window.TWIN_API_BASE = "https://your-digital-twin-api.onrender.com";
   Keep all API credentials on the backend. Never put NVIDIA_API_KEY here. 
   Use the same host the page was opened from, so it works on
   http://localhost:3000 and http://192.168.1.152:3000 alike.*/
const isDev = ["localhost", "127.0.0.1"].includes(location.hostname) ||
              /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))\./.test(location.hostname);

window.TWIN_API_BASE = isDev
  ? `http://${location.hostname}:8000`
  : "https://digital-twin-zeta-eight.vercel.app";   // production API URL

/* Cloudflare Turnstile SITE key (public, safe to commit). Leave empty until the API has TURNSTILE_SECRET_KEY set. */
window.TWIN_TURNSTILE_SITE_KEY = isDev 
  ? "0x4AAAAAAGO7nzeYt9XbiHnc" 
  : "0x4AAAAAAGL0rW8HJY3_REbj";
