// Enlarge a still so both sides clear the 3D model's 640 px floor. Browser only.

import { SPA3D_MIN_SIDE, targetMinSide } from "./nov15.ts";

export async function scaleStillMinSide(file: Blob, min = SPA3D_MIN_SIDE): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const picture = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("image"));
      image.src = url;
    });
    const target = targetMinSide(picture.naturalWidth || picture.width, picture.naturalHeight || picture.height, min);
    if (!target) throw new Error("image");
    if (target.width === picture.naturalWidth && target.height === picture.naturalHeight) return file;
    const canvas = document.createElement("canvas");
    canvas.width = target.width;
    canvas.height = target.height;
    const pen = canvas.getContext("2d");
    if (!pen) throw new Error("image");
    pen.drawImage(picture, 0, 0, target.width, target.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(value => resolve(value), "image/jpeg", 0.92));
    if (!blob) throw new Error("image");
    return new File([blob], "model.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
}
