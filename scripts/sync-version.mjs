import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const packageJsonPath = path.join(rootDir, "package.json");
const manifestJsonPath = path.join(rootDir, "manifest.json");
const versionsJsonPath = path.join(rootDir, "versions.json");

const packageJson = readJson(packageJsonPath);
const manifestJson = readJson(manifestJsonPath);
const version = packageJson.version;

if (!version || typeof version !== "string") {
  throw new Error("package.json version is missing or invalid.");
}

manifestJson.version = version;

const versionsJson = fs.existsSync(versionsJsonPath)
  ? readJson(versionsJsonPath)
  : {};

versionsJson[version] = manifestJson.minAppVersion;

writeJson(manifestJsonPath, manifestJson);
writeJson(versionsJsonPath, versionsJson);

execSync("git add manifest.json versions.json", { cwd: rootDir, stdio: "inherit" });

console.log(`Synchronized manifest.json and versions.json to version ${version}`);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}
