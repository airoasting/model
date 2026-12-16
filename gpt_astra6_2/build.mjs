import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

const output = new URL("./dist/", import.meta.url);
await mkdir(new URL("assets/", output), { recursive: true });
const film = new URL("./", import.meta.url);
for (const name of ["6.2-Astra.mp4", "cover.jpg"]) {
  await cp(new URL(name, film), new URL("assets/" + name, output));
}
const page = await readFile(new URL("./index.html", import.meta.url), "utf8");
await writeFile(
  new URL("index.html", output),
  page
    .replaceAll('poster="cover.jpg"', 'poster="assets/cover.jpg"')
    .replaceAll('src="6.2-Astra.mp4"', 'src="assets/6.2-Astra.mp4"'),
);
