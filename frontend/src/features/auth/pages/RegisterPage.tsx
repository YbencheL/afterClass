import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { registerUser, getCurrentUser } from '../api/auth.api'
import { useAuth } from '../hooks/useAuth'
import registerImage from '../../../assets/landing/createEvent.jpg'
import googleIcon from '../../../assets/landing/googleIcon.svg'

export default function RegisterPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { setUser } = useAuth()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const form = event.currentTarget
    const formData = new FormData(form)

    const data = {
      username: String(formData.get('username') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      display_name: String(formData.get('display_name') ?? ''),
    }

    setLoading(true)
    setError('')

    let accountCreated = false

    try {
      await registerUser(data)
      accountCreated = true

      const user = await getCurrentUser()

      if (!user) {
        throw new Error('Could not verify authentication')
      }

      setUser(user)
      navigate('/explore', { replace: true })
    } catch (err) {
      if (accountCreated) {
        setError(
          'Account created, but authentication could not be confirmed. Please try logging in.',
        )
      } else {
        setError(err instanceof Error ? err.message : 'Registration failed')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-2 relative overflow-hidden h-svh ">
      <div className="relative h-full rounded-4xl border border-[#e0d9ee] bg-ac-background p-2 pt-22 md:pt-10 flex items-end md:items-center">
        <div className="hero-rings" aria-hidden="true"/>

        <main className="w-full h-full md:h-162 max-w-6xl bg-[#FBFAFE] flex rounded-3xl justify-center p-2 mx-auto
        md:flex md:flex-row md:justify-center md:gap-4 md:w-fit
        relative before:absolute before:w-[95%] before:h-1 before:bg-[#FBFAFE] before:-top-3 before:rounded before:left-1/2 before:-translate-x-1/2
        after:hidden md:after:block after:absolute after:w-[95%] after:h-1 after:bg-[#FBFAFE] after:-bottom-3 after:rounded after:left-1/2 after:-translate-x-1/2">
          <img src={registerImage} alt="registrationImage" className="img hidden md:block object-cover w-1/2 h-full rounded-2xl " />
          <div className="content w-full max-w-150 p-6 md:px-12 md:w-1/2">
            <h1 className="text-2xl mb-1 tracking-tighter text-center">Create your account</h1>
            <p className="mb-4 text-center text-[15px] text-ac-muted">Please fill the following fields</p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="">

                <p className="pb-0.5 ml-1 text-gray-700">Username</p>
                <input
                  type="text"
                  name="username"
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                  className="w-full rounded-xl border border-gray-300 p-2 pl-3 text-sm focus:border-gray-500 focus:outline-none"
                />
              </div>

              <div className="">

                <p className="pb-0.5 ml-1 text-gray-700">Display name</p>
                <input
                  type="text"
                  name="display_name"
                  placeholder="Enter your display name"
                  autoComplete="nickname"
                  required
                  className="w-full rounded-xl border border-gray-300 p-2 pl-3 text-sm focus:border-gray-500 focus:outline-none"
                />
              </div>
              <div className="">

                <p className="pb-0.5 ml-1 text-gray-700">Email</p>
                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                  className="w-full rounded-xl border border-gray-300 p-2 pl-3 text-sm focus:border-gray-500 focus:outline-none"
                />
              </div>
              <div className="">

                <p className="pb-0.5 ml-1 text-gray-700">Password</p>
                <input
                  type="password"
                  name="password"
                  placeholder="Enter your password"
                  autoComplete="new-password"
                  required
                  className="w-full rounded-xl border border-gray-300 p-2 pl-3 text-sm focus:border-gray-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-4 rounded-xl bg-[#908AE0] p-2 text-white disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Registering...' : 'Register'}
              </button>
            </form>

            <a
              href={`${import.meta.env.VITE_API_BASE_URL}/auth/google`}
              className="mt-4 rounded-xl border border-gray-300 px-4 py-2.5 text-center font-medium hover:bg-purple-50 flex justify-center gap-3"
            >
              <img src={googleIcon} alt="GoogleIcon" className="w-6 h-6" />
              Continue with Google
            </a>

            {error && (
              <p role="alert" className="mt-4 text-red-600">
                {error}
              </p>
            )}

            <Link to="/login" className="mt-2 block text-['#908AE0'] text-sm text-center underline">
              Already have an account? Login
            </Link>
            <div className="links mt-6 flex gap-4 justify-center">
              <Link to="/privacy-policy" className="text-sm underline">Privacy-policy</Link>
              <Link to="/terms-of-service" className="text-sm underline">Terms-of-service</Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  )

}

