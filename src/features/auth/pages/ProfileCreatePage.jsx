import { useLayoutEffect, useRef, useState } from 'react'
import Button from '@/shared/components/Button'
import Dropdown from '@/shared/components/Dropdown'
import Footer from '@/shared/components/Footer'
import Modal from '@/shared/components/Modal'
import SearchField from '@/shared/components/SearchField'
import TextField from '@/shared/components/TextField'
import styles from './ProfileCreatePage.module.css'

// 화면 미리보기용으로 모든 소속에 같은 부서 목록을 표시한다.
const exampleNames = ['(주)민티', '(주)민티랩스', '(주)민티클라우드']
const exampleDepartments = ['개발팀', '기획팀', '디자인팀']

function searchItems(names, keyword) {
  return names.filter((name) => name.includes(keyword)).map((name) => {
    if (!keyword) return { id: name, name }
    const start = name.indexOf(keyword)
    return {
      id: name,
      name: (
        <span>
          {name.slice(0, start)}
          <strong className={styles.match}>{keyword}</strong>
          {name.slice(start + keyword.length)}
        </span>
      ),
    }
  })
}

export default function ProfileCreatePage() {
  const page = useRef(null)
  const [open, setOpen] = useState(true)
  const [phone, setPhone] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(false)
  const [department, setDepartment] = useState('')
  const [departmentQuery, setDepartmentQuery] = useState(null)
  const [position, setPosition] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [phoneTouched, setPhoneTouched] = useState(false)
  const keyword = query.trim()
  const results = keyword && !selected ? searchItems(exampleNames, keyword) : null
  const departments = departmentQuery === null ? null : searchItems(exampleDepartments, departmentQuery.trim())
  const phoneError = (submitted || phoneTouched) && !/^\d+$/.test(phone)
  const affiliationError = submitted && !selected

  function editOrganization(value) {
    setQuery(value)
    setSelected(false)
    setDepartment('')
    setDepartmentQuery(null)
  }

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
      {!open && <Button onClick={() => setOpen(true)}>프로필 입력 계속하기</Button>}
      <Modal
        open={open}
        title="프로필 정보 입력"
        onClose={() => setOpen(false)}
        footer={<Button size="lg" onClick={() => setSubmitted(true)}>프로필 저장</Button>}
      >
        <div className={styles.section}>
          <div className={styles.heading}>
            <h3>기본 정보</h3>
            <span><span className={styles.error}>*</span> 필수 입력</span>
          </div>
          <p>회의 참여자 확인을 위해 연락처를 입력해 주세요.</p>
        </div>
        <TextField
          label="전화번호"
          required
          type="tel"
          inputMode="numeric"
          placeholder={phoneError ? '하이픈(-) 없이 숫자만 입력해 주세요.' : '01000000000'}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          onBlur={() => setPhoneTouched(true)}
          error={phoneError ? '올바른 휴대전화 번호를 입력해 주세요.' : ''}
        />
        <div className={styles.affiliation}>
          <h3>소속 정보</h3>
          {!affiliationError && <p>소속을 입력하지 않을 시 회의 참석이 어렵습니다.</p>}
        </div>
        <div>
          <SearchField
            label="소속"
            showLabel
            required
            size="lg"
            placeholder="소속을 검색해 주세요."
            value={query}
            onChange={(event) => editOrganization(event.target.value)}
            onSearch={() => editOrganization(query)}
          />
          {results && (
            <div className={styles.results}>
              <Dropdown
                type="affiliation"
                label="소속 검색 결과"
                items={results}
                note={results.length
                  ? '등록된 회사 기반으로 설정할 수 있습니다.'
                  : '검색 결과가 없습니다.'}
                onSelect={({ id }) => {
                  setQuery(id)
                  setSelected(true)
                }}
              />
            </div>
          )}
        </div>
        <div>
          <div className={styles.row}>
            {selected ? (
              <div
                onFocus={(event) => {
                  if (event.target.type === 'search') setDepartmentQuery((value) => value ?? department)
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setDepartmentQuery(null)
                }}
              >
                <SearchField
                  label={<>부서 <small>(선택)</small></>}
                  showLabel
                  size="lg"
                  placeholder="예: 개발팀"
                  value={departmentQuery ?? department}
                  onChange={(event) => {
                    setDepartment('')
                    setDepartmentQuery(event.target.value)
                  }}
                  onSearch={() => setDepartmentQuery((value) => value ?? '')}
                />
                {departments && (
                  <div className={styles.results}>
                    <Dropdown
                      type="affiliation"
                      label="부서 검색 결과"
                      items={departments}
                      note={departments.length ? undefined : '검색 결과가 없습니다.'}
                      onSelect={({ id }) => {
                        setDepartment(id)
                        setDepartmentQuery(null)
                      }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <TextField label={<>부서 <small>(선택)</small></>} placeholder="소속을 먼저 선택해 주세요." disabled />
            )}
            <TextField
              label={<>직책 <small>(선택)</small></>}
              placeholder="예: 팀원"
              value={position}
              onChange={(event) => setPosition(event.target.value)}
            />
          </div>
          {affiliationError && (
            <p className={styles.error} role="alert">원활한 회의 참여를 위해 소속 정보를 입력해 주세요.</p>
          )}
          {submitted && selected && !phoneError && (
            <p role="status">화면 미리보기에서는 프로필이 저장되지 않습니다.</p>
          )}
        </div>
      </Modal>
      <Footer links={[]} />
    </div>
  )
}
