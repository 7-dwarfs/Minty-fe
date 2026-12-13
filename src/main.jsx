import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import App from './App.jsx'
import MeetingRecordPage from './pages/MeetingRecordPage/MeetingRecordPage.jsx'
import './styles/tokens.css'
import './index.css'

const router = createBrowserRouter([
  { path: '/', element: <App /> },
  { path: '/meetings/:meetingId/minutes', element: <MeetingRecordPage /> },
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
