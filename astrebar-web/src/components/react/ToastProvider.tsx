import { useEffect, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { MotionProvider } from './MotionPrimitives';
import type { ToastMessage } from '../../lib/store';

export default function ToastProvider() {
	const [toasts, setToasts] = useState<ToastMessage[]>([]);

	useEffect(() => {
		const onToast = (e: Event) => {
			const detail = (e as CustomEvent<ToastMessage>).detail;
			if (!detail) return;
			setToasts((prev) => [...prev.slice(-3), detail]);
			window.setTimeout(() => {
				setToasts((prev) => prev.filter((item) => item.id !== detail.id));
			}, 3600);
		};
		window.addEventListener('astrebar:toast', onToast);
		return () => window.removeEventListener('astrebar:toast', onToast);
	}, []);

	return (
		<MotionProvider>
			<div className="astrebar-toast-stack" role="status" aria-live="polite">
				<AnimatePresence initial={false}>
					{toasts.map((toast) => (
						<m.div
							key={toast.id}
							className={`astrebar-toast-item toast-${toast.type}`}
							initial={{ opacity: 0, y: 14, scale: 0.96 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, y: 8, scale: 0.96 }}
							transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
						>
							<span>{toast.message}</span>
							<button
								type="button"
								className="btn btn-ghost btn-sm"
								style={{ padding: '2px 6px', minHeight: 'auto' }}
								onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
								aria-label="Dismiss"
							>
								<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
									<line x1="18" y1="6" x2="6" y2="18" />
									<line x1="6" y1="6" x2="18" y2="18" />
								</svg>
							</button>
						</m.div>
					))}
				</AnimatePresence>
			</div>
		</MotionProvider>
	);
}
