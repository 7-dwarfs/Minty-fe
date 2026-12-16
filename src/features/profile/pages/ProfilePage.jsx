import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router';
import Avatar from '@/shared/components/Avatar';
import Button from '@/shared/components/Button';
import Card from '@/shared/components/Card';
import Dropdown from '@/shared/components/Dropdown';
import IconButton from '@/shared/components/IconButton';
import SearchField from '@/shared/components/SearchField';
import Select from '@/shared/components/Select';
import TextField from '@/shared/components/TextField';
import Toggle from '@/shared/components/Toggle';
import styles from './ProfilePage.module.css';

const companies = ['(주)민티', '(주)민티랩스', '(주)민티클라우드'];
const basicFields = [
  { key: 'name', label: '이름', placeholder: '이름을 입력해 주세요' },
  { key: 'nickname', label: '닉네임', placeholder: '닉네임을 입력해 주세요', optional: true },
  { key: 'phone', label: '전화번호', placeholder: '하이픈(-) 없이 숫자만 입력해 주세요', type: 'tel' },
  { key: 'email', label: '이메일', placeholder: '이메일을 입력해 주세요', type: 'email' },
];

function optionalLabel(label) {
  return <>{label} <span className={styles.optional}>(선택)</span></>;
}

function CompanySearch({ value, onChange, error }) {
  const [open, setOpen] = useState(false);
  const query = value.trim();
  const results = companies.filter(name => name.includes(query)).map(name => {
    const start = name.indexOf(query);
    return {
      id: name,
      name: <span>{name.slice(0, start)}<strong className={styles.match}>{query}</strong>{name.slice(start + query.length)}</span>,
    };
  });

  return (
    <div
      className={styles.search}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <SearchField
        label="소속" showLabel required size="lg"
        placeholder="소속을 검색해 주세요"
        value={value}
        error={error}
        onSearch={() => setOpen(true)}
        onChange={event => {
          onChange(event.target.value);
          setOpen(true);
        }}
      />
      {open && query && results.length > 0 && (
        <Dropdown
          type="affiliation"
          items={results}
          note="등록된 회사 기반으로 설정할 수 있습니다."
          onSelect={item => {
            onChange(item.id);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { profile, setProfile, showPhoto, setPhotoPreview } = useOutletContext();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [showErrors, setShowErrors] = useState(false);
  const fieldProps = editing ? {} : { readOnly: true, tabIndex: -1 };

  // 편집 중 다른 메뉴로 이동하면 저장하지 않은 사진 표시 설정을 되돌린다.
  useEffect(() => () => setPhotoPreview(undefined), [setPhotoPreview]);

  function update(key, value) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  function cancel() {
    setDraft(profile);
    setShowErrors(false);
    setPhotoPreview(undefined);
    setEditing(false);
  }

  // 시안의 빈 입력 상태만 미리 보여 준다. 실제 검증과 저장은 연동 단계에서 처리한다.
  function previewSave() {
    if (basicFields.some(field => !field.optional && !draft[field.key].trim()) || !draft.company.trim()) {
      setShowErrors(true);
      return;
    }
    setProfile({ ...draft, showPhoto });
    setPhotoPreview(undefined);
    setShowErrors(false);
    setEditing(false);
  }

  return (
    <div className={styles.page} data-editing={editing}>
      <div className={styles.title}>
        <IconButton icon="arrow_back" label="뒤로" size="md" iconSize={24}
          onClick={editing ? cancel : () => navigate(-1)} />
        <h1>내 프로필 {editing ? '수정' : '정보'}</h1>
      </div>
      <Card>
        <div className={styles.summary}>
          <Avatar size={36} name={profile.name} src={showPhoto ? profile.photoSrc : undefined} />
          <div className={styles.identity}>
            <div className={styles.name}>
              <strong>{profile.name}</strong>
              <span>{[profile.department, profile.position].filter(Boolean).join(' · ')}</span>
            </div>
            {profile.email}
          </div>
          <div className={editing ? styles.settings : styles.actions}>
            계정 상태: 활성화
            {editing
              ? <Toggle label="사진 표시" checked={showPhoto} onChange={setPhotoPreview} />
              : <Button variant="secondary" size="lg">로그아웃</Button>}
          </div>
        </div>
      </Card>
      <Card>
        <div className={styles.fields}>
          <div className={styles.heading}>
            <h2>기본 정보</h2>
            {editing && <span><b>*</b> 필수 입력</span>}
          </div>
          {basicFields.map(({ key, label, placeholder, optional, type }) => (
            <TextField
              key={key}
              type={type}
              label={optional ? optionalLabel(label) : label}
              required={editing && !optional}
              {...fieldProps}
              value={draft[key]}
              placeholder={editing ? placeholder : undefined}
              onChange={event => update(key, event.target.value)}
              error={showErrors && !optional && !draft[key].trim()
                ? (key === 'phone' ? '올바른 휴대전화 번호를 입력해 주세요.' : placeholder + '.')
                : undefined}
            />
          ))}
          <h2 className={styles.organization}>소속 정보</h2>
          {editing ? (
            <CompanySearch
              value={draft.company}
              onChange={value => update('company', value)}
              error={showErrors && !draft.company.trim() ? '소속을 선택해 주세요.' : undefined}
            />
          ) : <TextField label="소속" value={draft.company} {...fieldProps} />}
          <TextField label={optionalLabel('부서')} value={draft.department} {...fieldProps}
            onChange={event => update('department', event.target.value)} />
          <div className={styles.position}>
            <span>{optionalLabel('직책')}</span>
            <Select label="직책" disabled={!editing} value={draft.position}
              options={[{ value: profile.position, label: profile.position }]} />
          </div>
          <div className={styles.submit}>
            <Button size="lg" onClick={editing ? previewSave : () => setEditing(true)}>
              프로필 {editing ? '저장' : '수정'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
