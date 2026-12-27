import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Dialog } from '../components/Dialog';
import { Icons } from '../components/Icons';

interface Feedback {
    showToast: (message: string) => void;
    /** Hỏi lại trước khi làm việc khó hoàn tác. Trả về true nếu người dùng đồng ý. */
    confirm: (message: string) => Promise<boolean>;
}
const FeedbackContext = createContext<Feedback | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
    const [toast, setToast] = useState({ text: '', visible: false });
    const [question, setQuestion] = useState<{ message: string; answer: (agreed: boolean) => void } | null>(null);
    const timer = useRef(0);

    const showToast = useCallback((text: string) => {
        window.clearTimeout(timer.current);
        setToast({ text, visible: true });
        timer.current = window.setTimeout(() => setToast(current => ({ ...current, visible: false })), 3000);
    }, []);
    const confirm = useCallback((message: string) => new Promise<boolean>(resolve => {
        setQuestion(previous => {
            previous?.answer(false);
            return { message, answer: resolve };
        });
    }), []);
    const reply = (agreed: boolean) => {
        question?.answer(agreed);
        setQuestion(null);
    };
    const value = useMemo(() => ({ showToast, confirm }), [showToast, confirm]);

    return <FeedbackContext.Provider value={value}>
        {children}
        <div id="toast-notification" className={`toast ${toast.visible ? 'show' : 'hidden'}`} role="status">
            <span className="toast-message">{toast.text}</span>
        </div>
        {question && <Dialog title={<><Icons.AlertCircle size={18} /> Xác nhận thao tác</>} label="Xác nhận thao tác"
            describedBy="confirmation-message" size="small" onClose={() => reply(false)}>
            <p id="confirmation-message">{question.message}</p>
            <div className="dialog-actions">
                <button type="button" className="outline-btn" onClick={() => reply(false)}>Hủy bỏ</button>
                <button type="button" className="primary-btn" onClick={() => reply(true)}>Đồng ý</button>
            </div>
        </Dialog>}
    </FeedbackContext.Provider>;
}

export function useFeedback() {
    const value = useContext(FeedbackContext);
    if (!value) throw new Error('useFeedback phải nằm trong FeedbackProvider');
    return value;
}
