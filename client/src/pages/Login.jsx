import { useLocation, useNavigate } from 'react-router-dom'
import AuthForm from '../components/AuthForm'
import { api } from '../api'

export default function Login({ setUser }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  return (
    <AuthForm
      title="Team login"
      tagline="Log in to manage your leads, prospects and client projects."
      notice={state?.notice}
      submitLabel="Log in"
      fields={[
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
      ]}
      onSubmit={async (values) => {
        setUser(await api('/auth/login', { method: 'POST', body: values }))
        navigate('/admin')
      }}
      footer={{ text: 'Not on the team?', link: '← Back to website', to: '/' }}
    />
  )
}
