// Publish a Catgo-only feed using the same Ed25519 format as the Winc updater.
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { publicKey, signBytes, signFeed, signingKey } from "../common/update-signing.mjs";

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const releaseVersion = /^\d+\.\d+\.\d+-catgo\.\d+$/;

function readKey(path) {
    return signingKey({ WINC_UPDATE_PRIVATE_KEY: readFileSync(path, "utf8") });
}

function updateBase(directory, externalBase) {
    if (!externalBase) return pathToFileURL(resolve(directory)).href;
    const url = new URL(externalBase);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
        throw new Error("External channel must be a plain HTTPS directory URL");
    }
    return url.href.replace(/\/$/, "");
}

function publish(keyPath, directory, version, zip, externalBase) {
    if (!releaseVersion.test(version)) throw new Error("Use a version like 0.2.719-catgo.1");
    const key = readKey(keyPath);
    const bytes = readFileSync(zip);
    const name = `Winc-Catgo-${version}-windows-x64.zip`;
    const base = updateBase(directory, externalBase);
    const link = `${base}/${name}`;
    mkdirSync(directory, { recursive: true });
    const file = join(directory, name);
    try {
        writeFileSync(file, bytes, { flag: "wx" });
    } catch (error) {
        if (error.code !== "EEXIST" || !readFileSync(file).equals(bytes)) throw error;
    }

    const xml = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:sparkle="http://www.andymatuschak.org/xml-namespaces/sparkle">
  <channel>
    <title>Winc-Catgo</title>
    <item>
      <title>${version}</title>
      <sparkle:version>${version}</sparkle:version>
      <sparkle:shortVersionString>${version}</sparkle:shortVersionString>
      <enclosure url="${escape(link)}" length="${bytes.length}" type="application/zip" sparkle:os="windows" arch="x86_64" installer="catgo-portable" sparkle:edSignature="${signBytes(bytes, key)}"/>
    </item>
  </channel>
</rss>
`;
    const feed = join(directory, "appcast-windows.xml");
    const temporary = `${feed}.${process.pid}.tmp`;
    writeFileSync(temporary, signFeed(xml, key), { flag: "wx" });
    renameSync(temporary, feed);
    console.log(feed);
}

const [command, keyFile, ...args] = process.argv.slice(2);
try {
    if (command === "init" && keyFile && args.length === 0) {
        mkdirSync(dirname(resolve(keyFile)), { recursive: true, mode: 0o700 });
        try { writeFileSync(keyFile, randomBytes(32).toString("base64"), { flag: "wx", mode: 0o600 }); }
        catch (error) { if (error.code !== "EEXIST") throw error; }
        console.log(publicKey(readKey(keyFile)));
    } else if (command === "publish" && keyFile && (args.length === 3 || args.length === 4)) {
        publish(keyFile, ...args);
    } else {
        throw new Error("Usage: catgo-channel.mjs init KEY or publish KEY DIRECTORY VERSION ZIP [HTTPS_BASE]");
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
