import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import App from './App.jsx'
import { MEETING_MINUTES_ROUTE } from './routes.js'
import MeetingMinutesPage from './pages/MeetingMinutesPage/MeetingMinutesPage.jsx'
import './styles/tokens.css'
import './index.css'

const router = createBrowserRouter([
  { path: '/', element: <App /> },
  { path: MEETING_MINUTES_ROUTE, element: <MeetingMinutesPage /> },
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
