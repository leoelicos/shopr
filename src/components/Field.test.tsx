import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ErrorSummary } from './ErrorSummary';
import { Field } from './Field';
import { QuantityStepper } from './QuantityStepper';

describe('Field', () => {
  it('links label, hint and error to the input', () => {
    render(<Field label="Password" name="password" hint="At least 10 characters." error="Too short." />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('At least 10 characters. Too short.');
  });

  it('is not marked invalid without an error', () => {
    render(<Field label="Email" name="email" />);
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
  });
});

describe('ErrorSummary', () => {
  it('takes focus after a failed submit and jumps to the field', async () => {
    render(
      <>
        <ErrorSummary formId="f" attempt={1} errors={{ email: 'Enter a valid email.' }} />
        <form id="f">
          <Field label="Email" name="email" />
        </form>
      </>,
    );
    const alert = screen.getByRole('alert');
    expect(alert).toHaveFocus();
    await userEvent.click(screen.getByRole('link', { name: 'Enter a valid email.' }));
    expect(screen.getByLabelText('Email')).toHaveFocus();
  });
});

describe('QuantityStepper', () => {
  it('has named buttons and respects bounds', async () => {
    const changes: number[] = [];
    render(<QuantityStepper value={1} max={2} label="Camera" onChange={(n) => changes.push(n)} />);
    expect(screen.getByRole('group', { name: 'Quantity for Camera' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Decrease quantity of Camera' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity of Camera' }));
    expect(changes).toEqual([2]);
  });
});
