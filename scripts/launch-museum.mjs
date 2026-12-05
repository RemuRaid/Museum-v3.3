import { spawn } from "node:child_process";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const vite = fileURLToPath(new URL("../node_modules/vite/bin/vite.js", import.meta.url));
const url = "http://127.0.0.1:5174/";

async function isMuseumRunning() {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return response.ok && (await response.text()).includes("<title>The Museum of Worlds</title>");
  } catch {
    return false;
  }
}

function openMuseum() {
  console.log(`The Museum of Worlds is ready at ${url}`);
  const browser = spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
    detached: true, stdio: "ignore", windowsHide: true,
  });
  browser.on("error", () => console.log("Open the address above in your browser."));
  browser.unref();
}

if (await isMuseumRunning()) {
  openMuseum();
} else {
  const server = spawn(process.execPath, [vite, "--host", "127.0.0.1", "--port", "5174", "--strictPort"], {
    cwd: root, stdio: "inherit",
  });
  server.on("error", (error) => console.error(error.message));
  const deadline = Date.now() + 30000;
  while (server.exitCode === null && server.signalCode === null && Date.now() < deadline) {
    if (await isMuseumRunning()) {
      openMuseum();
      console.log("Keep this window open while you play. Press Ctrl+C to stop the server.");
      break;
    }
    await setTimeout(350);
  }
  if (Date.now() >= deadline || server.exitCode !== null || server.signalCode !== null) {
    console.error("The local museum could not start. Check the server output above.");
    server.kill();
    process.exitCode = 1;
  }
}
