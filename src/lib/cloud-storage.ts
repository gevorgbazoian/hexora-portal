import crypto from "crypto";

export function isCloudinaryConfigured(): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const hasSigned = Boolean(
    process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
  const hasUnsigned = Boolean(process.env.CLOUDINARY_UPLOAD_PRESET?.trim());
  return Boolean(cloudName && (hasSigned || hasUnsigned));
}

/**
 * Վճարման անդորրագրի վերբեռնում Cloudinary ամպային պահոց (JPG/PNG/WEBP/PDF)։
 * Վերադարձնում է secure_url կամ null, եթե Cloudinary-ն կարգավորված չէ։
 */
export async function uploadReceiptToCloudinary(
  fileName: string,
  buffer: Buffer,
  contentType: string
): Promise<string | null> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) return null;

  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();
  if (!uploadPreset && (!apiKey || !apiSecret)) return null;

  const resourceType = contentType === "application/pdf" ? "raw" : "image";
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloudName
  )}/${resourceType}/upload`;

  const dataUri = `data:${contentType || "image/jpeg"};base64,${buffer.toString(
    "base64"
  )}`;
  const folder = "hexora-portal/receipts";
  const publicId = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 80);

  const form = new FormData();
  form.append("file", dataUri);
  form.append("folder", folder);

  if (apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto
      .createHash("sha1")
      .update(paramsToSign)
      .digest("hex");

    form.append("api_key", apiKey);
    form.append("timestamp", timestamp);
    form.append("public_id", publicId);
    form.append("signature", signature);
  } else if (uploadPreset) {
    form.append("upload_preset", uploadPreset);
  }

  const res = await fetch(endpoint, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("Cloudinary receipt upload failed:", res.status, errText);
    return null;
  }

  const json = (await res.json()) as { secure_url?: string };
  return json.secure_url || null;
}
