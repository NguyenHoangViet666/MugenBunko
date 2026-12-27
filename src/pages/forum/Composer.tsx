import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../../api/client';
import { uploadImage } from '../../api/upload';
import { authPath, paths } from '../../app/paths';
import { Avatar } from '../../components/Avatar';
import { Icons } from '../../components/Icons';
import { useFeedback } from '../../state/feedback';
import { useSession } from '../../state/session';
import { channels } from '../../../shared/forum';
import { PostEditor } from './PostEditor';

const MAX_IMAGES = 5;
interface Picked { file: File; url: string }

export function Composer({ onPosted }: { onPosted: (id: number) => void }) {
    const { user } = useSession();
    const [open, setOpen] = useState(false);
    if (!user) return <p className="forum-guest">Đọc thoải mái không cần tài khoản. <Link to={authPath('login', paths.forum)}>Đăng nhập</Link> để viết bài và bình luận.</p>;
    if (open) return <ComposerForm onClose={() => setOpen(false)} onPosted={onPosted} />;
    return <button type="button" className="forum-composer-open" onClick={() => setOpen(true)}>
        <Avatar seed={user.avatarSeed} name={user.displayname} size={36} /><span>Viết gì đó về truyện bạn đang đọc…</span>
    </button>;
}

function ComposerForm({ onClose, onPosted }: { onClose: () => void; onPosted: (id: number) => void }) {
    const { hasRole, refreshUser } = useSession();
    const { showToast, confirm } = useFeedback();
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [category, setCategory] = useState('general');
    const [images, setImages] = useState<Picked[]>([]);
    const [busy, setBusy] = useState(false);
    const picked = useRef(images);
    useEffect(() => { picked.current = images; });
    useEffect(() => () => picked.current.forEach(image => URL.revokeObjectURL(image.url)), []);

    const pick = (files: FileList | null) => {
        const room = MAX_IMAGES - images.length;
        const chosen = [...(files || [])];
        if (chosen.length > room) showToast(`Mỗi bài đính kèm tối đa ${MAX_IMAGES} ảnh.`);
        setImages([...images, ...chosen.slice(0, room).map(file => ({ file, url: URL.createObjectURL(file) }))]);
    };
    const drop = (image: Picked) => { URL.revokeObjectURL(image.url); setImages(images.filter(item => item !== image)); };
    const cancel = async () => { if (!(title.trim() || content.trim() || images.length) || await confirm('Bỏ bài đang viết?')) onClose(); };
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        try {
            const [imageUrl = null, ...others] = await Promise.all(images.map(image => uploadImage(image.file, 'post')));
            const body = [content.trim(), ...others.map(url => `[img]${url}[/img]`)].join('\n');
            const { postId } = await api<{ postId: number }>('/forum/posts', { method: 'POST', body: { title: title.trim(), content: body, category, imageUrl }, fallback: 'Chưa đăng được bài viết.' });
            showToast('Đã đăng bài viết.');
            void refreshUser();
            onPosted(postId);
        } catch (error) { showToast(errorMessage(error)); setBusy(false); }
    };

    return <form className="forum-composer" onSubmit={event => void submit(event)}>
        <h2>Bài viết mới</h2>
        <fieldset disabled={busy}>
            <label className="field">Tiêu đề<input type="text" required autoFocus maxLength={255} value={title} onChange={event => setTitle(event.target.value)} /></label>
            <label className="field">Chuyên mục<select value={category} onChange={event => setCategory(event.target.value)}>
                {channels.filter(channel => channel.id !== 'announcement' || hasRole('admin', 'moderator')).map(channel => <option key={channel.id} value={channel.id}>{channel.name}</option>)}
            </select></label>
            <PostEditor label="Nội dung bài viết" placeholder="Nội dung. Thêm #hashtag để người khác dễ tìm." maxLength={50000} rows={8} value={content} onChange={setContent} />
            {images.length > 0 && <ul className="forum-composer-images">{images.map(image => <li key={image.url}>
                <img src={image.url} alt={image.file.name} />
                <button type="button" aria-label={`Bỏ ảnh ${image.file.name}`} onClick={() => drop(image)}><Icons.X size={14} /></button>
            </li>)}</ul>}
            <div className="forum-composer-actions">
                <label className={`outline-btn small file-button ${images.length >= MAX_IMAGES ? 'is-disabled' : ''}`}><Icons.Image size={15} /> Thêm ảnh
                    <input type="file" accept="image/*" multiple disabled={images.length >= MAX_IMAGES} onChange={event => { pick(event.target.files); event.target.value = ''; }} />
                </label>
                <button type="button" className="outline-btn" onClick={() => void cancel()}>Hủy</button>
                <button type="submit" className="primary-btn" disabled={!title.trim() || !content.trim()}>{busy ? 'Đang đăng…' : 'Đăng bài'}</button>
            </div>
        </fieldset>
    </form>;
}
