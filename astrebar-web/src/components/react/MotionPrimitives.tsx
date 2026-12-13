import type { ReactNode } from 'react';
import { LazyMotion, domAnimation, m, MotionConfig } from 'motion/react';

export function MotionProvider({ children }: { children: ReactNode }) {
	return (
		<MotionConfig reducedMotion="user">
			<LazyMotion features={domAnimation}>{children}</LazyMotion>
		</MotionConfig>
	);
}

export function FadeIn({
	children,
	delay = 0,
	y = 12,
	className,
}: {
	children: ReactNode;
	delay?: number;
	y?: number;
	className?: string;
}) {
	return (
		<MotionProvider>
			<m.div
				className={className}
				initial={{ opacity: 0, y }}
				whileInView={{ opacity: 1, y: 0 }}
				viewport={{ once: true, amount: 0.15 }}
				transition={{ duration: 0.32, delay, ease: [0.22, 1, 0.36, 1] }}
			>
				{children}
			</m.div>
		</MotionProvider>
	);
}

export function StaggerGrid({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<MotionProvider>
			<m.div
				className={className}
				initial="hidden"
				whileInView="show"
				viewport={{ once: true, amount: 0.1 }}
				variants={{
					hidden: {},
					show: { transition: { staggerChildren: 0.05 } },
				}}
			>
				{children}
			</m.div>
		</MotionProvider>
	);
}

export function StaggerItem({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<m.div
			className={className}
			variants={{
				hidden: { opacity: 0, y: 10 },
				show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } },
			}}
		>
			{children}
		</m.div>
	);
}
