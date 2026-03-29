import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '../ThemeContext'
import { useAuth } from '../AuthContext'

const initialSignup = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: 'driver',
}

export default function LoginPage() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [signup, setSignup] = useState(initialSignup)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { firebaseEnabled } = useAuth()

  const resetNotice = firebaseEnabled
    ? 'Use your Firebase Authentication email and password. Admin access should be assigned by an existing admin in Firestore.'
    : 'Firebase is not configured yet, so the app opens in demo mode.'

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSignup(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!signup.name.trim()) {
      setError('Please enter a full name.')
      return
    }
    if (signup.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (signup.password !== signup.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const credential = await createUserWithEmailAndPassword(auth, signup.email.trim(), signup.password)
      await updateProfile(credential.user, { displayName: signup.name.trim() })
      await setDoc(doc(db, 'users', credential.user.uid), {
        name: signup.name.trim(),
        email: signup.email.trim(),
        role: signup.role,
        truckNumber: '',
        trailerType: '',
        driverStatus: 'Available',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: credential.user.uid,
      }, { merge: true })
      setMessage('Account created successfully. Redirecting to the dashboard...')
      setSignup(initialSignup)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword() {
    setError('')
    setMessage('')
    if (!email.trim()) {
      setError('Enter your email first, then use reset password.')
      return
    }

    setLoading(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setMessage('Password reset email sent.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-wrap branded-login">
      <div className="login-card">
        <div className="top-actions">
          <button type="button" className="ghost-btn compact" onClick={toggleTheme}>
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>

        <div className="login-brand-block">
          <img src="/logo.png" alt="Zinfinite Logistics LLC logo" className="login-brand-logo" />
          <h1>{mode === 'signup' ? 'Create Dispatch Account' : 'Zinfinite Dispatch Login'}</h1>
          <p>{mode === 'signup' ? 'Set up a live Firebase-authenticated user profile.' : 'Admin, dispatcher, and driver secure access'}</p>
          <div className="login-brand-tagline">Providing business solutions for companies</div>
        </div>

        <div className="business-strip">
          <div>📞 (404) 330-9055</div>
          <div>📠 (404) 407-5927</div>
          <div>✉️ dispatch@zinfinitelogistics.com</div>
          <div>🌐 www.zinfinitelogistics.com</div>
        </div>

        <div className="login-mode-toggle">
          <button type="button" className={`toggle-pill ${mode === 'login' ? 'active' : ''}`} onClick={() => { setMode('login'); setError(''); setMessage('') }}>
            Sign In
          </button>
          <button type="button" className={`toggle-pill ${mode === 'signup' ? 'active' : ''}`} onClick={() => { setMode('signup'); setError(''); setMessage('') }}>
            Create Account
          </button>
        </div>

        <div className="role-preview">
          <span className="role-badge role-admin">admin</span>
          <span className="role-badge role-dispatcher">dispatcher</span>
          <span className="role-badge role-driver">driver</span>
        </div>

        {!firebaseEnabled ? (
          <div className="demo-box">
            <strong>Demo mode is on.</strong>
            <p className="muted">Firebase environment variables are missing, so the app opens in a visual demo mode for previews.</p>
            <button type="button" onClick={() => navigate('/dashboard')}>Open Demo Dashboard</button>
          </div>
        ) : mode === 'signup' ? (
          <form onSubmit={handleSignup}>
            <input type="text" placeholder="Full Name" value={signup.name} onChange={(e) => setSignup((prev) => ({ ...prev, name: e.target.value }))} required />
            <input type="email" placeholder="Email" value={signup.email} onChange={(e) => setSignup((prev) => ({ ...prev, email: e.target.value }))} required />
            <select value={signup.role} onChange={(e) => setSignup((prev) => ({ ...prev, role: e.target.value }))}>
              <option value="driver">Driver</option>
              <option value="dispatcher">Dispatcher</option>
            </select>
            <input type="password" placeholder="Password" value={signup.password} onChange={(e) => setSignup((prev) => ({ ...prev, password: e.target.value }))} required />
            <input type="password" placeholder="Confirm Password" value={signup.confirmPassword} onChange={(e) => setSignup((prev) => ({ ...prev, confirmPassword: e.target.value }))} required />
            {error && <div className="error">{error}</div>}
            {message && <div className="success-msg">{message}</div>}
            <button type="submit" disabled={loading}>{loading ? 'Creating account...' : 'Create Account'}</button>
          </form>
        ) : (
          <form onSubmit={handleLogin}>
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            {error && <div className="error">{error}</div>}
            {message && <div className="success-msg">{message}</div>}
            <button type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign In'}</button>
            <button type="button" className="ghost-btn" onClick={handleResetPassword} disabled={loading}>Reset Password</button>
          </form>
        )}

        <p className="muted auth-footnote">{resetNotice}</p>
      </div>
    </div>
  )
}
