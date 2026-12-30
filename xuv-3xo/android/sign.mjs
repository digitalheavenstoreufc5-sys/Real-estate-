import fs from 'node:fs';
import { createRequire } from 'node:module';

const [inApk, outApk, keyPath, certPath, nodeModules] = process.argv.slice(2);
const require = createRequire(nodeModules + '/apk_sign_ts/package.json');
const { ApkSigner, SigningKey } = require('apk_sign_ts');

const apk = new Uint8Array(fs.readFileSync(inApk));
const signingKey = SigningKey.fromPEM(
  fs.readFileSync(keyPath, 'utf8'),
  fs.readFileSync(certPath, 'utf8')
);
const signer = new ApkSigner({ signingKey });
const { signedApk } = await signer.sign(apk);
fs.writeFileSync(outApk, Buffer.from(signedApk));
console.log(`Signed APK (v1+v2+v3) -> ${outApk} (${(signedApk.length / 1e6).toFixed(2)} MB)`);
