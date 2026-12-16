// Genera versiones de las capturas del celular a su tamaño de pantalla (1x, 2x, 3x) con remuestreo lanczos y sin pérdida.
// El navegador elige la adecuada vía srcset, así no tiene que achicar 4x la captura (eso la deja borrosa al animar).
// Uso: node scripts/resize-phone-screens.cjs   (después de scripts/capture-landing.cjs)
const path = require("path");
const sharp = require("sharp");

const DIR = path.join(__dirname, "..", "public", "landing");
const SCREENS = ["app-recinto-hd", "app-reservas-hd", "app-ticket-hd"];
const WIDTHS = [300, 600, 900];

(async () => {
  for (const name of SCREENS) {
    for (const w of WIDTHS) {
      const out = path.join(DIR, `${name}-${w}.webp`);
      const info = await sharp(path.join(DIR, `${name}.webp`))
        .resize({ width: w, kernel: "lanczos3" })
        .webp({ lossless: true })
        .toFile(out);
      console.log(path.basename(out), `${info.width}x${info.height}`, `${Math.round(info.size / 1024)}KB`);
    }
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
