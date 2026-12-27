import { compressImage } from '../utils/imageCompressor';
import { api } from './client';

export type UploadKind = 'avatar' | 'cover' | 'chapter' | 'post';
const largestSide: Record<UploadKind, number> = { avatar: 1000, cover: 1000, chapter: 1600, post: 1200 };

/** Nén ảnh trên máy người dùng rồi tải lên; trả về địa chỉ ảnh. */
export async function uploadImage(file: File, type: UploadKind): Promise<string> {
    let image: string;
    try { image = await compressImage(file, largestSide[type], largestSide[type], 0.8); }
    catch { throw new Error('Không đọc được ảnh này. Hãy chọn ảnh JPG, PNG, WEBP hoặc GIF.'); }
    return (await api<{ url: string }>('/upload', { method: 'POST', body: { image, type }, fallback: 'Chưa tải được ảnh lên. Hãy thử lại.' })).url;
}
