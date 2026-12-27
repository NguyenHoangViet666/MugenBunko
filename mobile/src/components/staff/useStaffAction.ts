import { useToast } from '@/context/ToastContext';
import { useTask } from '@/hooks/useTask';

export interface StaffAction { busy: boolean; error: string; act: (action: () => Promise<unknown>, done: string) => Promise<boolean> }

/** Một thao tác quản trị: làm xong thì báo và tải lại danh sách. */
export function useStaffAction(reload: () => Promise<unknown>): StaffAction {
  const { showToast } = useToast();
  const { busy, error, run } = useTask();
  return { busy, error, act: (action, done) => run(async () => { await action(); showToast(done); await reload(); }) };
}
