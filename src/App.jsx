import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './Pages/Login'
import PaPendingUserRequests from './Pages/PaPendingUserRequests'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Redirect root to login */}
        <Route path="/" element={<Navigate to="/emp/login" replace />} />
        
        {/* Login route */}
        <Route path="/emp/login" element={<Login />} />
        
        {/* Pending requests route */}
        <Route path="/pa/pending/emp/requests" element={<PaPendingUserRequests />} />
        
        {/* 404 Not Found route (optional) */}
        <Route path="*" element={<div>404 - Page Not Found</div>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App