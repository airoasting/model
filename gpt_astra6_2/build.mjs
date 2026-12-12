import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

const output = new URL("./dist/", import.meta.url);
await mkdir(output, { recursive: true });
for (const name of ["style.css", "app.js", "paper.js", "assets"]) {
  await cp(new URL(name, import.meta.url), new URL(name, output), {
    recursive: true,
  });
}
const film = new URL("../videos/6.2%20Astra/", import.meta.url);
for (const name of ["6.2-Astra.mp4", "cover.jpg"]) {
  await cp(new URL(name, film), new URL("assets/" + name, output));
}
const page = await readFile(new URL("./index.html", import.meta.url), "utf8");
await writeFile(new URL("index.html", output), page.replaceAll("../videos/6.2%20Astra/", "assets/"));
