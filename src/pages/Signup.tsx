import { useQueryClient } from '@tanstack/react-query';
import { useActionState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { signupSchema } from '../../shared/validation';
import { ErrorSummary } from '../components/ErrorSummary';
import { Field } from '../components/Field';
import { PageTitle } from '../components/PageTitle';
import { safeNext } from '../lib/format';
import { formValues, initialForm, serverErrors, validate, type FormState } from '../lib/forms';
import { gql } from '../lib/graphql';
import { meQueryKey } from '../lib/hooks';
import { SignupDocument } from '../lib/queries';
import { announce } from '../store/announcer';
import './Auth.css';

const FORM_ID = 'signup-form';
const FIELDS = ['firstName', 'lastName', 'email', 'password'];

export default function Signup() {
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [state, action, pending] = useActionState(
    async (prev: FormState, data: FormData): Promise<FormState> => {
      const values = formValues(data, FIELDS);
      const fail = (errors: Record<string, string>) => ({ errors, values, attempt: prev.attempt + 1 });
      const checked = validate(signupSchema, values);
      if (checked.errors) return fail(checked.errors);
      try {
        const { signup } = await gql(SignupDocument, { input: checked.data });
        await queryClient.invalidateQueries({ queryKey: meQueryKey });
        announce(`Account created. Welcome, ${signup.firstName}.`);
        await navigate(next, { replace: true });
        return initialForm;
      } catch (error) {
        return fail(serverErrors(error));
      }
    },
    initialForm,
  );

  return (
    <section className="container page auth">
      <div className="auth-card panel">
        <p className="eyebrow">Takes 20 seconds</p>
        <PageTitle title="Create an account" />
        <p className="auth-alt">
          Already have one?{' '}
          <Link to={`/login${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}>Log in</Link>
        </p>
        <ErrorSummary errors={state.errors} formId={FORM_ID} attempt={state.attempt} />
        <form id={FORM_ID} action={action} noValidate className="stack">
          <div className="field-row">
            <Field
              label="First name"
              name="firstName"
              autoComplete="given-name"
              required
              defaultValue={state.values.firstName}
              error={state.errors.firstName}
            />
            <Field
              label="Last name"
              name="lastName"
              autoComplete="family-name"
              required
              defaultValue={state.values.lastName}
              error={state.errors.lastName}
            />
          </div>
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            required
            defaultValue={state.values.email}
            error={state.errors.email}
          />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            hint="At least 10 characters. A short phrase works well."
            required
            minLength={10}
            defaultValue={state.values.password}
            error={state.errors.password}
          />
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={pending}>
            {pending ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      </div>
    </section>
  );
}
