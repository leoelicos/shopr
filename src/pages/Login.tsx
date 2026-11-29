import { useQueryClient } from '@tanstack/react-query';
import { useActionState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { loginSchema } from '../../shared/validation';
import { ErrorSummary } from '../components/ErrorSummary';
import { Field } from '../components/Field';
import { PageTitle } from '../components/PageTitle';
import { safeNext } from '../lib/format';
import { formValues, initialForm, serverErrors, validate, type FormState } from '../lib/forms';
import { gql } from '../lib/graphql';
import { meQueryKey } from '../lib/hooks';
import { LoginDocument } from '../lib/queries';
import { announce } from '../store/announcer';
import './Auth.css';

const FORM_ID = 'login-form';

export default function Login() {
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [state, action, pending] = useActionState(
    async (prev: FormState, data: FormData): Promise<FormState> => {
      const values = formValues(data, ['email', 'password']);
      const fail = (errors: Record<string, string>) => ({ errors, values, attempt: prev.attempt + 1 });
      const checked = validate(loginSchema, values);
      if (checked.errors) return fail(checked.errors);
      try {
        const { login } = await gql(LoginDocument, checked.data);
        await queryClient.invalidateQueries({ queryKey: meQueryKey });
        announce(`Welcome back, ${login.firstName}.`);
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
        <p className="eyebrow">Welcome back</p>
        <PageTitle title="Log in" />
        <p className="auth-alt">
          New here?{' '}
          <Link to={`/signup${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}>
            Create an account
          </Link>
        </p>
        <ErrorSummary errors={state.errors} formId={FORM_ID} attempt={state.attempt} />
        <form id={FORM_ID} action={action} noValidate className="stack">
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
            autoComplete="current-password"
            required
            defaultValue={state.values.password}
            error={state.errors.password}
          />
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={pending}>
            {pending ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="auth-demo">
          Just looking? Use the demo account <span className="mono">pamela@testmail.com</span> with password{' '}
          <span className="mono">password12345</span>.
        </p>
      </div>
    </section>
  );
}
