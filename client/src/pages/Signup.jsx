import { useNavigate } from 'react-router-dom'
import AuthForm from '../components/AuthForm'
import { api } from '../api'

export default function Signup() {
  const navigate = useNavigate()
  return (
    <AuthForm
      title="Create account"
      tagline="Create your team account and start finding businesses that need a better website."
      submitLabel="Sign up"
      fields={[
        { name: 'name', label: 'Name', type: 'text', autoComplete: 'name' },
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { name: 'password', label: 'Password (min 8 characters)', type: 'password', autoComplete: 'new-password', minLength: 8 },
        { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password', minLength: 8 },
      ]}
      onSubmit={async ({ name, email, password, confirmPassword }) => {
        if (password !== confirmPassword) throw new Error('Passwords do not match')
        // confirmPassword is only checked here; the server only needs the password itself
        await api('/auth/signup', { method: 'POST', body: { name, email, password } })
        navigate('/login', { state: { notice: 'Account created! Please log in.' } })
      }}
      footer={{ text: 'Already have an account?', link: 'Log in', to: '/login' }}
    />
  )
}
