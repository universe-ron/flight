// MET_PASSWORD via environment. Optional argument: JSON array of new questions outside the repo.
import {readFileSync, writeFileSync} from 'node:fs';
import {randomBytes, pbkdf2Sync, createCipheriv, createDecipheriv} from 'node:crypto';
const path = new URL('../assets/met.json',import.meta.url);
const password = process.env.MET_PASSWORD;
if (!password) throw Error('Set MET_PASSWORD');
const derive = salt => pbkdf2Sync(password,salt,600000,32,'sha256');
const decode = s => Buffer.from(s,'base64');
const data = JSON.parse(readFileSync(path));
let bank = data;
if (!Array.isArray(data)) {
  const decipher = createDecipheriv('aes-256-gcm',derive(decode(data.salt)),decode(data.iv));
  const bytes = decode(data.ciphertext);
  decipher.setAuthTag(bytes.subarray(-16));
  bank = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(0,-16)),decipher.final()]));
}
if (process.argv[2]) {
  for (const q of JSON.parse(readFileSync(process.argv[2]))) {
    if (!q.prompt || !q.answers?.length || bank.some(x=>x.prompt===q.prompt || (q.id && x.id===q.id))) throw Error('Invalid or duplicate question');
    bank.push(q);
  }
} else if (!Array.isArray(data)) {
  console.log(bank.length);
  process.exit(0);
}
const salt=randomBytes(16), iv=randomBytes(12);
const cipher=createCipheriv('aes-256-gcm',derive(salt),iv);
const ciphertext=Buffer.concat([cipher.update(JSON.stringify(bank)),cipher.final(),cipher.getAuthTag()]);
writeFileSync(path,JSON.stringify({salt:salt.toString('base64'),iv:iv.toString('base64'),ciphertext:ciphertext.toString('base64')})+'\n');
console.log(bank.length);
