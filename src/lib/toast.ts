// A tiny toast event bus that can be called from anywhere (including outside React),
// like the web app's `toast({ title, description, variant })`. <Toaster /> displays them.

export type ToastInput = {
  title: string;
  description?: string;
  variant?: 'default' | 'destructive';
};

export type ActiveToast = ToastInput & { id: number };

let listener: ((t: ActiveToast) => void) | null = null;
let nextId = 1;

export function toast(input: ToastInput) {
  listener?.({ ...input, id: nextId++ });
}

export function subscribeToToasts(fn: (t: ActiveToast) => void) {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}
