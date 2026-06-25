import { Routes, Route } from 'react-router-dom'
import Layout from './shared/layout/Layout'
import Home from './shared/pages/Home'
import Login from './features/auth/pages/Login'
import Register from './features/auth/pages/Register'
import ForgotPassword from './features/auth/pages/ForgotPassword'
import ResetPassword from './features/auth/pages/ResetPassword'
import { VerifyEmailPage } from './features/auth/pages/VerifyEmailPage'
import SearchRides from './features/rides/pages/SearchRides'
import CreateRide from './features/rides/pages/CreateRide'
import RideDetails from './features/rides/pages/RideDetails'
import ReservationDetails from './features/rides/pages/ReservationDetails'
import PaymentSuccess from './features/rides/pages/payment/PaymentSuccess'
import PaymentCancel from './features/rides/pages/payment/PaymentCancel'
import Profile from './features/users/pages/Profile'
import Dashboard from './features/users/pages/Dashboard'
import Suggestions from './features/matches/pages/Suggestions'
import { MessagesPage } from './features/messages'
import { PeerProvider } from './features/messages/context/PeerContext'
import { AuthProvider, ProtectedRoute } from './features/auth'

function App() {
  return (
    <AuthProvider>
      <PeerProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Routes publiques */}
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="auth/verify-email" element={<VerifyEmailPage />} />
          <Route path="search" element={<SearchRides />} />
          <Route path="rides/:id" element={<RideDetails />} />

          {/* Routes paiement */}
          <Route path="payment/success" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
          <Route path="payment/cancel" element={<ProtectedRoute><PaymentCancel /></ProtectedRoute>} />
          <Route path="reservations/:bookingId" element={<ProtectedRoute><ReservationDetails /></ProtectedRoute>} />

          {/* Routes protégées */}
          <Route path="create-ride" element={<ProtectedRoute><CreateRide /></ProtectedRoute>} />
          <Route path="suggestions" element={<ProtectedRoute><Suggestions /></ProtectedRoute>} />
          <Route path="dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="messages" element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />
        </Route>
      </Routes>
      </PeerProvider>
    </AuthProvider>
  )
}

export default App
