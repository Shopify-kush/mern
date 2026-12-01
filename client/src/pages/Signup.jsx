import { useNavigate } from 'react-router-dom'
import AuthForm from '../components/AuthForm'
import { api } from '../api'

export default function Signup() {
  const navigate = useNavigate()
  return (
    <AuthForm
      title="Create account"
      submitLabel="Sign up"
      fields={[
        { name: 'name', label: 'Name', type: 'text', autoComplete: 'name' },
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { name: 'password', label: 'Password (min 8 characters)', type: 'password', autoComplete: 'new-password', minLength: 8 },
      ]}
      onSubmit={async (values) => {
        await api('/auth/signup', { method: 'POST', body: values })
        // Send the user to log in, with a success message shown on the login page
        navigate('/login', { state: { notice: 'Account created! Please log in.' } })
      }}
      footer={{ text: 'Already have an account?', link: 'Log in', to: '/login' }}
    />
  )
}
