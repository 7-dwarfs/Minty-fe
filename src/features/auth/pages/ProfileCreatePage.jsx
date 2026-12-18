import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import Button from '@/shared/components/Button'
import Dropdown from '@/shared/components/Dropdown'
import Footer from '@/shared/components/Footer'
import Modal from '@/shared/components/Modal'
import SearchField from '@/shared/components/SearchField'
import TextField from '@/shared/components/TextField'
import { createProfile, findDepartments, findOrganizations, getCurrentName } from '../api/profileApi.js'
import { AuthContext } from '../authContext.js'
import styles from './ProfileCreatePage.module.css'

function highlightMatches(items, keyword) {
  if (!keyword) return items
  return items.map((item) => {
    const start = item.name.toLowerCase().indexOf(keyword.toLowerCase())
    if (start < 0) return item
    return { ...item, name: (
      <span>
        {item.name.slice(0, start)}
        <strong className={styles.match}>{item.name.slice(start, start + keyword.length)}</strong>
        {item.name.slice(start + keyword.length)}
      </span>
    ) }
  })
}

function exactMatch(items, value) {
  const name = value.trim().toLocaleLowerCase()
  return items.find((item) => item.name.trim().toLocaleLowerCase() === name)
}

export default function ProfileCreatePage() {
  const page = useRef(null)
  const organizationRequest = useRef(0)
  const departmentRequest = useRef(0)
  const organizationTimer = useRef(null)
  const departmentTimer = useRef(null)
  const savingRef = useRef(false)
  const nameEdited = useRef(false)
  const navigate = useNavigate()
  const { completeProfile, logout } = useContext(AuthContext)
  const [open, setOpen] = useState(true)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [name, setName] = useState('')
  const [nameTouched, setNameTouched] = useState(false)
  const [nameServerError, setNameServerError] = useState('')
  const [phone, setPhone] = useState('')
  const [query, setQuery] = useState('')
  const [organizationTouched, setOrganizationTouched] = useState(false)
  const [selectedOrganization, setSelectedOrganization] = useState(null)
  const [organizationResults, setOrganizationResults] = useState(null)
  const [organizationSearch, setOrganizationSearch] = useState('')
  const [organizationSearching, setOrganizationSearching] = useState(false)
  const [organizationError, setOrganizationError] = useState('')
  const [departmentQuery, setDepartmentQuery] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState(null)
  const [departmentResults, setDepartmentResults] = useState(null)
  const [departmentSearch, setDepartmentSearch] = useState('')
  const [departmentSearching, setDepartmentSearching] = useState(false)
  const [departmentError, setDepartmentError] = useState('')
  const [position, setPosition] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [phoneInputError, setPhoneInputError] = useState(false)
  const [phoneServerError, setPhoneServerError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const nameError = nameServerError || (name.length > 50
    ? '이름은 50자 이내로 입력해 주세요.'
    : nameTouched && !name.trim() ? '이름을 입력해 주세요.' : '')
  const phoneError = phone.length > 11 ? '최대 11자까지 입력할 수 있습니다.'
    : (phoneInputError ? '숫자만 입력할 수 있습니다.' : '') || phoneServerError || (phoneTouched && !/^[0-9]{9,11}$/.test(phone)
      ? '올바른 휴대전화 번호를 입력해 주세요.' : '')
  const positionError = position.length > 50 ? '50자 이내로 입력해 주세요.' : ''
  const hasOverLimitInput = name.length > 50 || phone.length > 11 || position.length > 50
  const affiliationError = organizationTouched && !selectedOrganization
  const departmentSelectionError = departmentQuery.trim() && !selectedDepartment
    ? '목록에서 부서를 선택하거나 입력 내용을 지워 주세요.' : ''
  const hasVisibleInputError = Boolean(nameError || (phoneError !== '숫자만 입력할 수 있습니다.' && phoneError)
    || positionError || organizationError || departmentError || (submitted && departmentSelectionError) || affiliationError)
  const hasMissingRequiredInput = !name.trim() || !phone.trim() || !selectedOrganization

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setLogoutError('로그아웃하지 못했습니다. 잠시 후 다시 시도해 주세요.')
    } finally {
      setLoggingOut(false)
    }
  }

  function editOrganization(value) {
    window.clearTimeout(organizationTimer.current)
    window.clearTimeout(departmentTimer.current)
    organizationRequest.current += 1
    departmentRequest.current += 1
    setQuery(value)
    setSelectedOrganization(null)
    setOrganizationResults(null)
    setOrganizationSearching(false)
    setOrganizationError('')
    setDepartmentQuery('')
    setSelectedDepartment(null)
    setDepartmentResults(null)
    setDepartmentSearching(false)
    setDepartmentError('')
    setSaveError('')
    if (value.trim()) {
      organizationTimer.current = window.setTimeout(() => searchOrganizations(value), 250)
    }
  }

  async function searchOrganizations(keyword) {
    window.clearTimeout(organizationTimer.current)
    const trimmed = keyword.trim()
    if (!trimmed) {
      setOrganizationResults(null)
      setOrganizationError('검색어를 입력해 주세요.')
      return
    }
    const request = ++organizationRequest.current
    setOrganizationSearching(true)
    setOrganizationResults(null)
    setOrganizationError('')
    try {
      const options = await findOrganizations(trimmed)
      if (request !== organizationRequest.current) return
      setOrganizationSearch(trimmed)
      setOrganizationResults(options)
    } catch {
      if (request !== organizationRequest.current) return
      setOrganizationError('소속을 불러오지 못했습니다. 다시 검색해 주세요.')
    } finally {
      if (request === organizationRequest.current) setOrganizationSearching(false)
    }
  }

  async function searchDepartments(keyword, organizationId = selectedOrganization?.id) {
    window.clearTimeout(departmentTimer.current)
    if (organizationId == null) return
    const trimmed = keyword.trim()
    const request = ++departmentRequest.current
    setDepartmentSearching(true)
    setDepartmentResults(null)
    setDepartmentError('')
    try {
      const options = await findDepartments(organizationId, trimmed)
      if (request !== departmentRequest.current) return
      setDepartmentSearch(trimmed)
      setDepartmentResults(options)
    } catch {
      if (request !== departmentRequest.current) return
      setDepartmentError('부서를 불러오지 못했습니다. 다시 검색해 주세요.')
    } finally {
      if (request === departmentRequest.current) setDepartmentSearching(false)
    }
  }

  function selectOrganization(item) {
    window.clearTimeout(organizationTimer.current)
    window.clearTimeout(departmentTimer.current)
    organizationRequest.current += 1
    departmentRequest.current += 1
    setQuery(item.name)
    setSelectedOrganization(item)
    setOrganizationResults(null)
    setOrganizationError('')
    setDepartmentQuery('')
    setSelectedDepartment(null)
    setDepartmentResults(null)
    setDepartmentError('')
    setSaveError('')
  }

  async function saveProfile() {
    setSubmitted(true)
    setSaveError('')
    if (savingRef.current) return
    if (!name.trim() || name.length > 50 || phone.length > 11 || position.length > 50) return
    if (!/^[0-9]{9,11}$/.test(phone)) {
      setSaveError('전화번호를 확인해 주세요.')
      return
    }
    savingRef.current = true
    setSaving(true)
    window.clearTimeout(organizationTimer.current)
    window.clearTimeout(departmentTimer.current)
    organizationRequest.current += 1
    departmentRequest.current += 1
    try {
      let organization = selectedOrganization
      if (!organization) {
        if (!query.trim()) {
          setOrganizationError('소속을 입력해 주세요.')
          setSaveError('소속을 확인해 주세요.')
          return
        }
        try {
          organization = exactMatch(await findOrganizations(query.trim()), query)
        } catch {
          setOrganizationError('소속을 확인하지 못했습니다. 다시 시도해 주세요.')
          setSaveError('소속을 확인하지 못했습니다. 다시 시도해 주세요.')
          return
        }
        if (!organization) {
          setOrganizationError('등록된 소속 이름과 일치하지 않습니다. 검색 결과에서 선택해 주세요.')
          setSaveError('소속을 확인해 주세요.')
          return
        }
        setSelectedOrganization(organization)
        setQuery(organization.name)
        setOrganizationResults(null)
      }

      let department = selectedDepartment
      if (departmentQuery.trim() && !department) {
        try {
          department = exactMatch(await findDepartments(organization.id, departmentQuery.trim()), departmentQuery)
        } catch {
          setDepartmentError('부서를 확인하지 못했습니다. 다시 시도해 주세요.')
          setSaveError('부서를 확인하지 못했습니다. 다시 시도해 주세요.')
          return
        }
        if (!department) {
          setDepartmentError('등록된 부서 이름과 일치하지 않습니다. 검색 결과에서 선택하거나 입력을 지워 주세요.')
          setSaveError('부서를 확인해 주세요.')
          return
        }
        setSelectedDepartment(department)
        setDepartmentQuery(department.name)
        setDepartmentResults(null)
      }

      const result = await createProfile({
        name: name.trim(),
        phone,
        organizationId: organization.id,
        department: department?.id,
        position: position.trim(),
      })
      if (result?.profileCompleted !== true) {
        setSaveError('프로필 저장 상태를 확인할 수 없습니다. 다시 시도해 주세요.')
        return
      }
      completeProfile()
      navigate('/', { replace: true })
    } catch (error) {
      const code = error.response?.data?.data?.code
      const details = error.response?.data?.data?.detail
      if (error.status === 400 && code === 'INVALID_INPUT' && details?.includes('name')) {
        setNameServerError('이름을 확인해 주세요.')
      } else if (error.status === 409 && code === 'ORGANIZATION_CHANGE_NOT_ALLOWED') {
        setOrganizationError('이전에 가입한 회사와 동일한 회사로 프로필을 생성해야 합니다.')
      } else if (error.status === 400 && code === 'INVALID_INPUT' && details?.includes('phone')) {
        setPhoneServerError('올바른 휴대전화 번호를 입력해 주세요.')
      } else if (error.status === 404 && code === 'ORGANIZATION_NOT_FOUND') {
        setOrganizationError('선택한 소속을 찾을 수 없습니다. 다시 검색해 주세요.')
      } else if (error.status === 400 && code === 'INVALID_DEPARTMENT') {
        setDepartmentError('선택한 부서가 소속과 맞지 않습니다. 다시 선택해 주세요.')
      } else {
        setSaveError('프로필을 저장하지 못했습니다. 다시 시도해 주세요.')
      }
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  useEffect(() => {
    let active = true
    getCurrentName().then((savedName) => {
      if (active && !nameEdited.current) setName(savedName)
    }).catch(() => {
      if (active && !nameEdited.current) {
        setNameServerError('저장된 이름을 불러오지 못했습니다. 직접 입력해 주세요.')
      }
    })
    return () => { active = false }
  }, [])

  useEffect(() => () => {
    window.clearTimeout(organizationTimer.current)
    window.clearTimeout(departmentTimer.current)
    organizationRequest.current += 1
    departmentRequest.current += 1
  }, [])

  // 검색 결과와 오류 문구로 모달 높이가 달라져도 로고는 모달 바로 위에 둔다.
  useLayoutEffect(() => {
    const container = page.current
    const dialog = container.querySelector('dialog')
    const observer = new ResizeObserver(() => {
      container.style.setProperty('--profile-height', dialog.offsetHeight + 'px')
    })
    observer.observe(dialog)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={styles.page} ref={page}>
      <h1 className={styles.brand}>Minty</h1>
      {!open && (
        <div className={styles.actions}>
          <Button disabled={loggingOut || saving} onClick={() => {
            setLogoutError('')
            setOpen(true)
          }}>프로필 입력 계속하기</Button>
          <Button variant="secondary" disabled={loggingOut || saving} onClick={handleLogout}>
            {loggingOut ? '로그아웃 중...' : '로그아웃'}
          </Button>
          {logoutError && <p className={styles.error} role="alert">{logoutError}</p>}
        </div>
      )}
      <Modal
        open={open}
        title="프로필 정보 입력"
        onClose={() => setOpen(false)}
        footer={<Button size="lg" disabled={saving || hasOverLimitInput || hasVisibleInputError || hasMissingRequiredInput} onClick={saveProfile}>{saving ? '저장 중...' : '프로필 저장'}</Button>}
      >
        <div className={styles.section}>
          <div className={styles.heading}>
            <h3>기본 정보</h3>
            <span><span className={styles.error}>*</span> 필수 입력</span>
          </div>
        </div>
        <div className={styles.countedField}>
          <TextField
            label="이름"
            required
            placeholder="이름을 입력해 주세요."
            value={name}
            onChange={(event) => {
              nameEdited.current = true
              setName(event.target.value)
              setNameServerError('')
              setSaveError('')
            }}
            onBlur={() => setNameTouched(true)}
            error={nameError}
          />
          <span className={[styles.count, name.length > 50 && styles.countError].filter(Boolean).join(' ')}>{name.length}/50</span>
        </div>
        <div className={styles.countedField}>
          <TextField
            label="전화번호"
            required
            type="tel"
            inputMode="numeric"
            placeholder={phoneError ? '하이픈(-) 없이 숫자만 입력해 주세요.' : '01000000000'}
            value={phone}
            onBeforeInput={(event) => {
              if (event.data && /[^0-9]/.test(event.data)) {
                event.preventDefault()
                setPhoneInputError(true)
                setPhoneServerError('')
                setSaveError('')
              }
            }}
            onChange={(event) => {
              const input = event.currentTarget.value
              const digits = input.replace(/[^0-9]/g, '')
              if (input !== digits) event.currentTarget.value = digits
              setPhone(digits)
              setPhoneInputError(input !== digits)
              setPhoneServerError('')
              setSaveError('')
            }}
            onBlur={() => {
              setPhoneTouched(true)
              setPhoneInputError(false)
            }}
            error={phoneError}
          />
          <span className={[styles.count, phone.length > 11 && styles.countError].filter(Boolean).join(' ')}>{phone.length}/11</span>
        </div>
        <div className={styles.affiliation}>
          <h3>소속 정보</h3>
          {!affiliationError && <p>소속을 입력하지 않을 시 회의 참석이 어렵습니다.</p>}
        </div>
        <div onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOrganizationTouched(true)
        }}>
          <SearchField
            label="소속"
            showLabel
            required
            size="lg"
            placeholder="소속을 검색해 주세요."
            value={query}
            onChange={(event) => editOrganization(event.target.value)}
            onSearch={(value) => {
              if (selectedOrganization) editOrganization(value)
              searchOrganizations(value)
            }}
            error={organizationError}
          />
          {organizationSearching && <p role="status">소속을 검색하는 중입니다.</p>}
          {organizationResults && !selectedOrganization && (
            <div className={styles.results}>
              <Dropdown
                type="affiliation"
                label="소속 검색 결과"
                items={highlightMatches(organizationResults, organizationSearch)}
                note={organizationResults.length
                  ? '등록된 회사 기반으로 설정할 수 있습니다.'
                  : '검색 결과가 없습니다.'}
                onSelect={(item) => selectOrganization(organizationResults.find((option) => option.id === item.id))}
              />
            </div>
          )}
        </div>
        <div>
          <div className={styles.row}>
            {selectedOrganization ? (
              <div
                onFocus={(event) => {
                  if (event.target.type === 'search' && departmentResults === null) {
                    searchDepartments(departmentQuery)
                  }
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    window.clearTimeout(departmentTimer.current)
                    departmentRequest.current += 1
                    setDepartmentResults(null)
                    setDepartmentSearching(false)
                  }
                }}
              >
                <SearchField
                  label={<>부서 <small>(선택)</small></>}
                  showLabel
                  size="lg"
                  placeholder="예: 개발팀"
                  value={departmentQuery}
                  onChange={(event) => {
                    const value = event.target.value
                    window.clearTimeout(departmentTimer.current)
                    departmentRequest.current += 1
                    setSelectedDepartment(null)
                    setDepartmentQuery(value)
                    setDepartmentResults(null)
                    setDepartmentSearching(false)
                    setDepartmentError('')
                    setSaveError('')
                    departmentTimer.current = window.setTimeout(() => searchDepartments(value), 250)
                  }}
                  onSearch={searchDepartments}
                  error={departmentError || (submitted && departmentSelectionError)}
                />
                {departmentSearching && <p role="status">부서를 검색하는 중입니다.</p>}
                {departmentResults && (
                  <div className={styles.results}>
                    <Dropdown
                      type="affiliation"
                      label="부서 검색 결과"
                      items={highlightMatches(departmentResults, departmentSearch)}
                      note={departmentResults.length ? undefined : '검색 결과가 없습니다.'}
                      onSelect={(item) => {
                        window.clearTimeout(departmentTimer.current)
                        const selected = departmentResults.find((option) => option.id === item.id)
                        setSelectedDepartment(selected)
                        setDepartmentQuery(selected.name)
                        setDepartmentResults(null)
                        setDepartmentError('')
                      }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <TextField label={<>부서 <small>(선택)</small></>} placeholder="소속을 먼저 선택해 주세요." disabled />
            )}
            <div className={styles.countedField}>
              <TextField
                label={<>직책 <small>(선택)</small></>}
                placeholder="예: 팀원"
                value={position}
                onChange={(event) => {
                  setPosition(event.target.value)
                  setSaveError('')
                }}
                error={positionError}
              />
              <span className={[styles.count, position.length > 50 && styles.countError].filter(Boolean).join(' ')}>{position.length}/50</span>
            </div>
          </div>
          {affiliationError && (
            <p className={styles.error} role="alert">원활한 회의 참여를 위해 소속 정보를 입력해 주세요.</p>
          )}
          {saveError && <p className={styles.error} role="alert">{saveError}</p>}
        </div>
      </Modal>
      <Footer links={[]} />
    </div>
  )
}
