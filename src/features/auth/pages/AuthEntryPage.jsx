import { useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { apiClient } from '@/shared/api'
import SocialButton from '@/shared/components/SocialButton'
import mintySymbol from '@/shared/assets/logo/minty-symbol.svg'
import mintyName from '@/shared/assets/logo/minty-name.svg'
import meetingIllustration from '@/assets/회의 협업.svg'
import kakaoIcon from '@/assets/kakaIcon.svg'
import githubIcon from '@/assets/githubIcon.svg'
import styles from './AuthEntryPage.module.css'
import { AuthContext } from '../authContext.js'

const OAUTH_PATH = '/oauth2/authorization/github'
const OAUTH_BASE_URL = (import.meta.env.VITE_OAUTH_BASE_URL || 'http://localhost:8080').replace(/\/$/, '')
const OAUTH_ORIGIN = new URL(OAUTH_BASE_URL).origin

export default function AuthEntryPage() {
  const auth = useContext(AuthContext)
  const [notice, setNotice] = useState(auth.notice ?? '')
  const popupRef = useRef(null)
  const closeTimerRef = useRef(null)
  const navigate = useNavigate()
  const { completeLogin } = auth

  useEffect(() => {
    function clearCloseTimer() {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
        closeTimerRef.current = null
      }
    }

    async function receiveOAuthMessage(event) {
      if (event.origin !== OAUTH_ORIGIN || event.source !== popupRef.current) return
      const data = event.data
      if (!data || typeof data !== 'object' || Array.isArray(data)) return

      if (data.type === 'MINTY_OAUTH_FAILURE') {
        clearCloseTimer()
        popupRef.current = null
        setNotice('로그인에 실패했습니다. 다시 시도해 주세요.')
        return
      }
      if (data.type !== 'MINTY_OAUTH_SUCCESS'
        || typeof data.accessToken !== 'string'
        || !data.accessToken.trim()) return

      clearCloseTimer()
      popupRef.current = null
      setNotice('로그인 상태를 확인하는 중입니다.')
      try {
        const response = await apiClient.get('/users/me/profile', {
          headers: { Authorization: `Bearer ${data.accessToken}` },
        })
        const profileData = response.data?.data
        const profileCompleted = profileData?.profileCompleted
        if (typeof profileCompleted !== 'boolean') {
          setNotice('로그인 상태를 확인하지 못했습니다. 다시 시도해 주세요.')
          return
        }
        completeLogin(data.accessToken, profileCompleted)
        navigate('/profile', {
          replace: true,
          state: { openEditing: true, profileData },
        })
      } catch {
        setNotice('로그인 상태를 확인하지 못했습니다. 다시 시도해 주세요.')
      }
    }

    const closeInterval = window.setInterval(() => {
      const popup = popupRef.current
      if (!popup?.closed || closeTimerRef.current !== null) return
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null
        if (popupRef.current !== popup || !popup.closed) return
        popupRef.current = null
        setNotice('로그인이 취소되었습니다. 다시 시도해 주세요.')
      }, 500)
    }, 250)

    window.addEventListener('message', receiveOAuthMessage)
    return () => {
      window.removeEventListener('message', receiveOAuthMessage)
      window.clearInterval(closeInterval)
      clearCloseTimer()
    }
  }, [completeLogin, navigate])

  function openGithubLogin() {
    const width = Math.min(600, window.screen.availWidth)
    const height = Math.min(700, window.screen.availHeight)
    const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2)
    const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2)
    const features = `popup=yes,width=${width},height=${height},left=${Math.round(left)},top=${Math.round(top)}`
    const popup = window.open(`${OAUTH_BASE_URL}${OAUTH_PATH}`, 'minty-github-oauth', features)

    if (!popup) {
      setNotice('팝업이 차단되었습니다. 브라우저에서 팝업을 허용한 뒤 다시 시도해 주세요.')
      return
    }

    popupRef.current = popup
    setNotice('')
    popup.focus()
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.brand} role="img" aria-label="Minty">
          <img src={mintySymbol} alt="" />
          <img src={mintyName} alt="" />
        </div>
        <div className={styles.content}>
          <section className={styles.intro} aria-labelledby="auth-title">
            <span className={styles.badge}>✦ AI 회의 협업 플랫폼</span>
            <h1 id="auth-title" className={styles.title}>
              회의는 집중하고,<br />
              <span>기록은 AI에게</span>
            </h1>
            <p className={styles.description}>
              실시간 음성 기록부터 핵심 논의 사항,<br className={styles.desktopBreak} />
              결정 사항까지 AI가 자동으로 정리합니다.
            </p>
            <div className={styles.actions}>
              <div className={styles.socialOptions}>
                <div className={styles.socialOption}>
                  <SocialButton provider="kakao" logo={<img src={kakaoIcon} alt="" />} iconOnly onClick={() => setNotice('카카오톡 로그인은 준비 중입니다.')}>
                    카카오톡 로그인
                  </SocialButton>
                  <span className={styles.socialLabel}>카카오톡</span>
                </div>
                <div className={styles.socialOption}>
                  <SocialButton provider="github" logo={<img src={githubIcon} alt="" />} iconOnly onClick={openGithubLogin}>
                    깃허브 로그인
                  </SocialButton>
                  <span className={styles.socialLabel}>깃허브</span>
                </div>
              </div>
              <p className={styles.notice} role="status" aria-live="polite">{notice}</p>
            </div>
          </section>
          <img
            className={styles.illustration}
            src={meetingIllustration}
            alt="회의 참여자들이 협업하고 AI가 기록하는 모습"
          />
        </div>
      </div>
    </main>
  )
}
