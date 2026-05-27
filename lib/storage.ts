import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const BUCKET = "grade-images";

function getClient() {
  return createClient(supabaseUrl, supabaseServiceKey);
}

export async function uploadGradeImages(
  gradeId: string,
  buffers: Buffer[],
  mimeTypes: string[]
): Promise<string[]> {
  const supabase = getClient();
  const urls: string[] = [];

  for (let i = 0; i < buffers.length; i++) {
    const ext = mimeTypes[i]?.includes("png") ? "png" : "jpg";
    const path = `${gradeId}/photo${i + 1}.${ext}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, buffers[i], {
        contentType: mimeTypes[i] || "image/jpeg",
        upsert: false,
      });

    if (error) throw new Error(`Upload failed for photo ${i + 1}: ${error.message}`);

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    urls.push(data.publicUrl);
  }

  return urls;
}
