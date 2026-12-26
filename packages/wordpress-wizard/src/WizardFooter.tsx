import { Button } from '@wordpress/components';
import type { WizardRenderContext } from './types';

interface WizardFooterProps<TValues extends object> {
	context: WizardRenderContext<TValues>;
}

/**
 * Default footer: Back on the left, Continue or Submit on the right.
 *
 * @param props The footer props.
 */
export function WizardFooter<TValues extends object>(
	props: WizardFooterProps<TValues>
) {
	const { context } = props;
	const {
		step,
		labels,
		isFirstStep,
		isLastStep,
		isBusy,
		isValidating,
		isSubmitting,
		goBack,
		goNext,
		submit,
	} = context;

	const nextLabel = step.nextLabel ?? labels.continue;
	const submitLabel = step.submitLabel ?? labels.submit;

	return (
		<div className="wordpress-wizard__footer">
			<div className="wordpress-wizard__footer-actions">
				{!isFirstStep && !step.hideBack && (
					<Button
						variant="secondary"
						onClick={goBack}
						disabled={isBusy}
					>
						{labels.back}
					</Button>
				)}
			</div>

			<div className="wordpress-wizard__footer-actions">
				{isLastStep ? (
					<Button
						variant="primary"
						onClick={() => {
							void submit();
						}}
						isBusy={isBusy}
						disabled={isBusy}
					>
						{isSubmitting ? labels.submitting : submitLabel}
					</Button>
				) : (
					<Button
						variant="primary"
						onClick={() => {
							void goNext();
						}}
						isBusy={isValidating}
						disabled={isBusy}
					>
						{nextLabel}
					</Button>
				)}
			</div>
		</div>
	);
}
