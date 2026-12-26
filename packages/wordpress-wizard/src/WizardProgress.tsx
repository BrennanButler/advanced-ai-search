import type { WizardProgressProps } from './types';
import { getProgress } from './utils';

/**
 * Accessible progress bar for the current step.
 *
 * @param props The progress bar props.
 */
export function WizardProgress(props: WizardProgressProps) {
	const { currentStepIndex, totalSteps, label, className } = props;
	const progress = getProgress(currentStepIndex, totalSteps);
	const classNames = ['wordpress-wizard__progress', className]
		.filter(Boolean)
		.join(' ');

	return (
		<div
			className={classNames}
			role="progressbar"
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={progress}
			aria-label={label}
		>
			<div
				className="wordpress-wizard__progress-bar"
				style={{ width: `${progress}%` }}
			/>
		</div>
	);
}
