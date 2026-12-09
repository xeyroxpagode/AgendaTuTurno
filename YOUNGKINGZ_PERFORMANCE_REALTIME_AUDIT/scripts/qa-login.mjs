// Obtiene un token de sesión QA desde GoTrue sin imprimir credenciales ni token.
// Uso: node qa-login.mjs <keys.json> <password-file> <out-token-file>
import fs from 'node:fs';
const [keysFile, passFile, outFile] = process.argv.slice(2);
if (!keysFile || !passFile || !outFile) { console.error('args: keys password out'); process.exit(2); }
function readText(path) {
  const b = fs.readFileSync(path);
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return b.toString('utf16le', 2);
  if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return b.toString('utf8', 3);
  return b.toString('utf8');
}
const keys = JSON.parse(readText(keysFile));
const apiKey = (keys.find((k) => k.name === 'anon' && k.type === 'legacy') || keys.find((k) => k.type === 'publishable')).api_key;
const password = readText(passFile).trim();
const res = await fetch('https://ftgjwyfnpnpkhonienwk.supabase.co/auth/v1/token?grant_type=password', {
  method: 'POST',
  headers: { 'content-type': 'application/json', apikey: apiKey },
  body: JSON.stringify({ email: 'qa-owner-cloud@example.test', password })
});
const text = await res.text();
if (!res.ok) { console.error('LOGIN_HTTP=' + res.status + ' body_len=' + text.length); process.exit(1); }
const json = JSON.parse(text);
if (!json.access_token) { console.error('NO_ACCESS_TOKEN'); process.exit(1); }
fs.writeFileSync(outFile, json.access_token, 'utf8');
console.log(`LOGIN_OK status=${res.status} token_len=${json.access_token.length} expires_in=${json.expires_in}`);
