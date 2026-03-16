import { Routes, Route } from 'react-router-dom'
import Layout from './shared/layout/Layout'
import Home from './shared/pages/Home'
import Login from './features/auth/pages/Login'
import Register from './features/auth/pages/Register'
import SearchRides from './features/rides/pages/SearchRides'
import CreateRide from './features/rides/pages/CreateRide'
import RideDetails from './features/rides/pages/RideDetails'
import Dashboard from './features/users/pages/Dashboard'
import Profile from './features/users/pages/Profile'
import { AuthProvider } from './features/auth'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="search" element={<SearchRides />} />
          <Route path="rides/:id" element={<RideDetails />} />
          <Route path="create-ride" element={<CreateRide />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App
