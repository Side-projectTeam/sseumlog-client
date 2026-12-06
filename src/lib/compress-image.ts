/** 서버 업로드 한도(파일 5MB, 요청 전체 6MB)보다 여유 있게 맞춘다. */
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_SIDE = 1600;

/**
 * 사진을 업로드하기 전에 긴 변 1600px 이하의 JPEG로 줄인다.
 * 이미 작은 사진은 그대로 두고, 브라우저가 열지 못하는 형식(일부 HEIC 등)이면 원본을 돌려준다.
 */
export async function compressImage(blob: Blob): Promise<Blob> {
  if (!blob.type.startsWith("image/") || blob.type === "image/gif") return blob;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    return blob;
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && blob.size <= MAX_BYTES) {
    bitmap.close();
    return blob;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return blob;
  }
  // 투명한 PNG가 JPEG에서 검게 나오지 않도록 흰 바탕을 깐다.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // 한도 안에 들어올 때까지 화질을 조금씩 낮춘다.
  let result: Blob | null = null;
  for (const quality of [0.85, 0.75, 0.65, 0.5]) {
    result = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (result && result.size <= MAX_BYTES) break;
  }
  return result && result.size < blob.size ? result : blob;
}
