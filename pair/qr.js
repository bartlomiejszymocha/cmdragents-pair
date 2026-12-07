// Draws a QR code of argv[0] with macOS's own CoreImage (osascript -l JavaScript), so pairing
// needs nothing installed. Error correction M.
//   argv[1] = a path: a PNG, 10 px per module
//   argv[1] = "-":    text for a terminal, two modules per line in half blocks, black on white
//                     whatever the terminal's colours, with the 4-module quiet zone scanners need
ObjC.import("CoreImage");
ObjC.import("AppKit");

function qr(text, scale) {
  const filter = $.CIFilter.filterWithName("CIQRCodeGenerator");
  filter.setValueForKey($(text).dataUsingEncoding($.NSUTF8StringEncoding), "inputMessage");
  filter.setValueForKey($("M"), "inputCorrectionLevel");
  // One pixel per module needs no transform (and through the JXA bridge a scale of 1 did not
  // come out as 1).
  const image = scale === 1 ? filter.outputImage
    : filter.outputImage.imageByApplyingTransform($.CGAffineTransformMakeScale(scale, scale));
  return $.NSBitmapImageRep.alloc.initWithCIImage(image);
}

function asText(bitmap) {
  // Number(): the bridge's pixelsWide adds as text ("27" + 8 = "278").
  const size = Number(bitmap.pixelsWide), quiet = 4, side = size + 2 * quiet;
  const dark = (x, y) => {
    x -= quiet; y -= quiet;
    if (x < 0 || y < 0 || x >= size || y >= size) return false;
    return bitmap.colorAtXY(x, y).brightnessComponent < 0.5;
  };
  const lines = [];
  for (let y = 0; y < side; y += 2) {
    let line = "\u001b[38;5;16m\u001b[48;5;231m"; // black glyphs on white
    for (let x = 0; x < side; x++) {
      const top = dark(x, y), bottom = y + 1 < side && dark(x, y + 1);
      line += top && bottom ? "█" : top ? "▀" : bottom ? "▄" : " ";
    }
    lines.push(line + "\u001b[0m");
  }
  return lines.join("\n");
}

function run(argv) {
  const [text, out] = argv;
  if (out === "-") return asText(qr(text, 1));
  const png = qr(text, 10).representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $());
  if (!png.writeToFileAtomically($(out), true)) throw new Error("could not write " + out);
  return out;
}
