import { useNavigate } from 'react-router-dom'
import AuthForm from '../components/AuthForm'
import { api } from '../api'

export default function Login({ setUser }) {
  const navigate = useNavigate()
  return (
    <AuthForm
      title="Log in"
      submitLabel="Log in"
      fields={[
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
      ]}
      onSubmit={async (values) => {
        setUser(await api('/auth/login', { method: 'POST', body: values }))
        navigate('/dashboard')
      }}
      footer={{ text: "Don't have an account?", link: 'Sign up', to: '/signup' }}
    />
  )
}
