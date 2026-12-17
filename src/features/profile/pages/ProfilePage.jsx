import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router';
import { useContext } from 'react';
import Avatar from '@/shared/components/Avatar';
import Button from '@/shared/components/Button';
import Card from '@/shared/components/Card';
import ConfirmDialog from '@/shared/components/ConfirmDialog';
import Dropdown from '@/shared/components/Dropdown';
import IconButton from '@/shared/components/IconButton';
import SearchField from '@/shared/components/SearchField';
import TextField from '@/shared/components/TextField';
import Toggle from '@/shared/components/Toggle';
import { AuthContext } from '@/features/auth/authContext.js';
import { findProfileDepartments, getProfile, requestAccountWithdrawal, toProfile, updateProfile } from '../api/profileApi.js';
import styles from './ProfilePage.module.css';

const basicFields = [
  { key: 'name', label: '이름', placeholder: '이름을 입력해 주세요' },
  { key: 'nickname', label: '닉네임', placeholder: '닉네임을 입력해 주세요', optional: true },
  { key: 'phone', label: '전화번호', placeholder: '하이픈(-) 없이 숫자만 입력해 주세요', type: 'tel' },
  { key: 'email', label: '이메일', placeholder: '이메일을 입력해 주세요', type: 'email' },
];
const WITHDRAWAL_FAILURE_TYPES = new Set([
  'MINTY_WITHDRAWAL_INVALID_STATE',
  'OAUTH_CANCELLED',
  'GITHUB_ACCOUNT_MISMATCH',
  'REVOCATION_FAILED',
  'WITHDRAWAL_FAILED',
  'OAUTH_FAILED',
]);
const WITHDRAWAL_MESSAGE_ORIGIN = new URL(
  import.meta.env.VITE_OAUTH_BASE_URL || 'http://localhost:8080',
).origin;

function optionalLabel(label) {
  return <>{label} <span className={styles.optional}>(선택)</span></>;
}

export default function ProfilePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { clearSession, completeProfile, logout } = useContext(AuthContext);
  const { profile, setProfile, showPhoto, setPhotoPreview } = useOutletContext();
  const previousProfile = useRef(profile);
  const initialProfileData = useRef(location.state?.profileData ?? null);
  const [editing, setEditing] = useState(location.state?.openEditing === true);
  const [draft, setDraft] = useState(profile);
  const [showErrors, setShowErrors] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawalError, setWithdrawalError] = useState('');
  const withdrawalInFlight = useRef(false);
  const withdrawalPopup = useRef(null);
  const withdrawalCloseTimer = useRef(null);
  const withdrawalPendingUntil = useRef(0);
  const withdrawalStatusChecking = useRef(false);
  const [departmentOptions, setDepartmentOptions] = useState(null);
  const [departmentSearching, setDepartmentSearching] = useState(false);
  const [departmentOpen, setDepartmentOpen] = useState(false);
  const [departmentError, setDepartmentError] = useState('');
  const departmentRequest = useRef(0);
  const departmentTimer = useRef(null);
  const fieldProps = editing ? {} : { readOnly: true, tabIndex: -1 };

  const loadProfile = useCallback(async () => {
    try {
      const profileData = initialProfileData.current ?? await getProfile();
      initialProfileData.current = null;
      const nextProfile = toProfile(profileData, previousProfile.current);
      previousProfile.current = nextProfile;
      setProfile(nextProfile);
      setDraft(nextProfile);
      if (profileData.profileCompleted) completeProfile();
    } catch {
      setLoadError('프로필을 불러오지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  }, [completeProfile, setProfile]);

  useEffect(() => {
    if (!location.state?.profileData) return;
    navigate(location.pathname, {
      replace: true,
      state: { openEditing: location.state.openEditing === true },
    });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  function retryProfile() {
    setLoading(true);
    setLoadError('');
    loadProfile();
  }

  // 편집 중 다른 메뉴로 이동하면 저장하지 않은 사진 표시 설정을 되돌린다.
  useEffect(() => () => setPhotoPreview(undefined), [setPhotoPreview]);

  useEffect(() => {
    function finishWithdrawal(message, success = false, keepChecking = false) {
      withdrawalInFlight.current = false;
      setWithdrawing(false);
      setWithdrawalOpen(false);
      withdrawalPopup.current = null;
      if (!keepChecking) withdrawalPendingUntil.current = 0;
      if (withdrawalCloseTimer.current !== null) {
        window.clearTimeout(withdrawalCloseTimer.current);
        withdrawalCloseTimer.current = null;
      }
      if (success) {
        clearSession();
        navigate('/login', { replace: true });
      } else {
        setWithdrawalError(message);
      }
    }

    function receiveWithdrawalMessage(event) {
      if (event.origin !== WITHDRAWAL_MESSAGE_ORIGIN || event.source !== withdrawalPopup.current) return;
      const data = event.data;
      if (!data || typeof data !== 'object' || Array.isArray(data)) return;
      if (data.type === 'MINTY_WITHDRAWAL_SUCCESS') {
        finishWithdrawal('', true);
      } else if (WITHDRAWAL_FAILURE_TYPES.has(data.type)) {
        finishWithdrawal('회원 탈퇴를 완료하지 못했습니다. 다시 시도해 주세요.');
      }
    }

    const closeInterval = window.setInterval(() => {
      const popup = withdrawalPopup.current;
      if (!popup?.closed || withdrawalCloseTimer.current !== null) return;
      withdrawalCloseTimer.current = window.setTimeout(() => {
        withdrawalCloseTimer.current = null;
        if (withdrawalPopup.current === popup && popup.closed) {
          finishWithdrawal('재인증 창이 닫혀 회원 탈퇴가 완료되지 않았습니다.', false, true);
        }
      }, 500);
    }, 250);

    // 팝업 메시지나 닫힘 감지가 실제 탈퇴 처리보다 먼저 끝나는 경우를 확인한다.
    const statusInterval = window.setInterval(async () => {
      if (withdrawalPendingUntil.current <= Date.now() || withdrawalStatusChecking.current) return;
      withdrawalStatusChecking.current = true;
      try {
        await getProfile();
      } catch (error) {
        if (error.status === 401 && error.response?.data?.data?.code === 'UNAUTHORIZED') {
          finishWithdrawal('', true);
        }
      } finally {
        withdrawalStatusChecking.current = false;
      }
    }, 2000);

    window.addEventListener('message', receiveWithdrawalMessage);
    return () => {
      window.removeEventListener('message', receiveWithdrawalMessage);
      window.clearInterval(closeInterval);
      window.clearInterval(statusInterval);
      if (withdrawalCloseTimer.current !== null) window.clearTimeout(withdrawalCloseTimer.current);
    };
  }, [clearSession, navigate]);

  function update(key, value) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  function cancel() {
    window.clearTimeout(departmentTimer.current);
    departmentRequest.current += 1;
    setDraft(profile);
    setShowErrors(false);
    setSaveError('');
    setDepartmentError('');
    setDepartmentOptions(null);
    setDepartmentOpen(false);
    setPhotoPreview(undefined);
    setEditing(false);
  }

  async function searchDepartments(keyword) {
    window.clearTimeout(departmentTimer.current);
    const request = ++departmentRequest.current;
    const trimmed = keyword.trim();
    setDepartmentError('');
    setDepartmentOpen(true);
    setDepartmentSearching(true);
    try {
      const options = await findProfileDepartments(profile.organizationId, trimmed);
      if (request === departmentRequest.current) setDepartmentOptions(options);
    } catch {
      if (request === departmentRequest.current) {
        setDepartmentOptions(null);
        setDepartmentError('부서를 불러오지 못했습니다. 다시 검색해 주세요.');
      }
    } finally {
      if (request === departmentRequest.current) setDepartmentSearching(false);
    }
  }

  async function previewSave() {
    setShowErrors(true);
    setSaveError('');
    if (basicFields.some(field => !field.optional && !draft[field.key].trim())
      || !/^[0-9]{9,11}$/.test(draft.phone.trim())
      || !/^\S+@\S+\.\S+$/.test(draft.email.trim())) {
      return;
    }
    if (draft.department !== profile.department && draft.department.trim() && draft.departmentId == null) {
      setDepartmentError('검색 결과에서 부서를 선택해 주세요.');
      return;
    }

    const changes = {};
    ['name', 'nickname', 'phone', 'email', 'position'].forEach(key => {
      if (draft[key] !== profile[key]) changes[key] = draft[key].trim();
    });
    if (draft.department !== profile.department || draft.departmentId != null && draft.departmentId !== profile.departmentId) {
      changes.departmentId = draft.departmentId;
    }

    if (Object.keys(changes).length === 0) {
      setProfile({ ...draft, showPhoto });
      setPhotoPreview(undefined);
      setEditing(false);
      setShowErrors(false);
      return;
    }

    setSaving(true);
    try {
      const nextProfile = toProfile(await updateProfile(changes), draft);
      previousProfile.current = nextProfile;
      setProfile({ ...nextProfile, showPhoto });
      setDraft(nextProfile);
      if (nextProfile.profileCompleted) completeProfile();
      setPhotoPreview(undefined);
      setShowErrors(false);
      setEditing(false);
    } catch (error) {
      setSaveError(error.status === 400
        ? '입력한 정보를 확인해 주세요.'
        : '프로필을 저장하지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className={styles.page} role="status">프로필을 불러오는 중입니다.</div>;
  }

  if (loadError) {
    return (
      <div className={styles.page}>
        <p className={styles.formError} role="alert">{loadError}</p>
        <Button variant="secondary" onClick={retryProfile}>다시 시도</Button>
      </div>
    );
  }

  function handleDepartmentChange(value) {
    window.clearTimeout(departmentTimer.current);
    departmentRequest.current += 1;
    update('department', value);
    update('departmentId', null);
    setSaveError('');
    setDepartmentOptions(null);
    setDepartmentError('');
    setDepartmentOpen(true);
    setDepartmentSearching(false);
    departmentTimer.current = window.setTimeout(() => searchDepartments(value), 250);
  }

  function selectDepartment(item) {
    window.clearTimeout(departmentTimer.current);
    departmentRequest.current += 1;
    update('department', item.name);
    update('departmentId', item.id);
    setSaveError('');
    setDepartmentOptions(null);
    setDepartmentError('');
    setDepartmentSearching(false);
    setDepartmentOpen(false);
  }

  function showBasicFieldError(key, optional, placeholder) {
    if (!showErrors || optional) return undefined;
    if (!draft[key].trim()) return key === 'phone' ? '올바른 휴대전화 번호를 입력해 주세요.' : placeholder + '.';
    if (key === 'phone' && !/^[0-9]{9,11}$/.test(draft.phone.trim())) return '올바른 휴대전화 번호를 입력해 주세요.';
    if (key === 'email' && !/^\S+@\S+\.\S+$/.test(draft.email.trim())) return '올바른 이메일 주소를 입력해 주세요.';
    return undefined;
  }

  function startEditing() {
    setDraft(profile);
    setShowErrors(false);
    setSaveError('');
    setEditing(true);
  }

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('로그아웃하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleWithdrawal() {
    if (withdrawalInFlight.current) return;
    const width = Math.min(600, window.screen.availWidth);
    const height = Math.min(700, window.screen.availHeight);
    const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
    const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
    const features = `popup=yes,width=${width},height=${height},left=${Math.round(left)},top=${Math.round(top)}`;
    const popup = window.open('', 'minty-github-withdrawal', features);
    if (!popup) {
      setWithdrawalError('팝업이 차단되었습니다. 팝업을 허용한 뒤 다시 시도해 주세요.');
      setWithdrawalOpen(false);
      return;
    }
    withdrawalPopup.current = popup;
    withdrawalInFlight.current = true;
    setWithdrawing(true);
    setWithdrawalError('');
    try {
      const authorizationUrl = await requestAccountWithdrawal();
      withdrawalPendingUntil.current = Date.now() + 300000;
      if (popup.closed) {
        withdrawalPopup.current = null;
        setWithdrawalError('재인증 창이 닫혀 회원 탈퇴가 완료되지 않았습니다.');
        setWithdrawalOpen(false);
        return;
      }
      popup.location.replace(authorizationUrl);
      popup.focus();
    } catch {
      popup.close();
      withdrawalPopup.current = null;
      setWithdrawalError('회원 탈퇴를 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.');
      setWithdrawalOpen(false);
    } finally {
      if (withdrawalPopup.current !== popup) {
        withdrawalInFlight.current = false;
        setWithdrawing(false);
      }
    }
  }

  return (
    <div className={styles.page} data-editing={editing}>
      <div className={styles.title}>
        <IconButton icon="arrow_back" label="뒤로" size="md" iconSize={24}
          disabled={saving}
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
              : <Button variant="secondary" size="lg" disabled={loggingOut} onClick={handleLogout}>
                {loggingOut ? '로그아웃 중...' : '로그아웃'}
              </Button>}
          </div>
        </div>
        {logoutError && <p className={styles.formError} role="alert">{logoutError}</p>}
        {withdrawalError && <p className={styles.formError} role="alert">{withdrawalError}</p>}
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
              maxLength={editing ? (key === 'email' ? 255 : key === 'phone' ? 11 : 50) : undefined}
              {...fieldProps}
              value={draft[key]}
              placeholder={editing ? placeholder : undefined}
              onChange={event => {
                update(key, event.target.value);
                setSaveError('');
              }}
              error={showBasicFieldError(key, optional, placeholder)}
            />
          ))}
          <h2 className={styles.organization}>소속 정보</h2>
          <TextField label="소속" value={draft.company} readOnly />
          {editing ? (
            <div className={styles.search} onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                window.clearTimeout(departmentTimer.current);
                departmentRequest.current += 1;
                setDepartmentOptions(null);
                setDepartmentSearching(false);
                setDepartmentOpen(false);
              }
            }} onFocus={event => {
              if (event.target.type === 'search' && departmentOptions === null) searchDepartments('');
            }}>
              <SearchField
                label={optionalLabel('부서')}
                showLabel
                size="lg"
                placeholder="예: 개발팀"
                value={draft.department}
                error={departmentError}
                onChange={event => handleDepartmentChange(event.target.value)}
                onSearch={searchDepartments}
              />
              {departmentSearching && <p role="status">부서를 불러오는 중입니다.</p>}
              {departmentOpen && departmentOptions && (
                <Dropdown
                  type="affiliation"
                  items={departmentOptions}
                  note={departmentOptions.length ? undefined : '검색 결과가 없습니다.'}
                  onSelect={selectDepartment}
                />
              )}
            </div>
          ) : <TextField label={optionalLabel('부서')} value={draft.department} {...fieldProps} />}
          <TextField label={optionalLabel('직책')} value={draft.position} maxLength={editing ? 50 : undefined} {...fieldProps}
            onChange={event => {
              update('position', event.target.value);
              setSaveError('');
            }} />
          {saveError && <p className={styles.formError} role="alert">{saveError}</p>}
          <div className={styles.submit}>
            {!editing && <Button variant="danger" size="lg" disabled={saving || withdrawing} onClick={() => {
              setWithdrawalError('');
              setWithdrawalOpen(true);
            }}>회원 탈퇴</Button>}
            <Button size="lg" disabled={saving} onClick={editing ? previewSave : startEditing}>
              {editing && saving ? '저장 중...' : `프로필 ${editing ? '저장' : '수정'}`}
            </Button>
          </div>
        </div>
      </Card>
      <ConfirmDialog
        open={withdrawalOpen}
        onClose={() => { if (!withdrawing) setWithdrawalOpen(false); }}
        onConfirm={handleWithdrawal}
        title="회원 탈퇴"
        description="탈퇴하면 계정에 다시 로그인할 수 없습니다. 정말 탈퇴하시겠습니까?"
        confirmLabel={withdrawing ? '탈퇴 처리 중...' : '탈퇴하기'}
        cancelLabel="취소"
        tone="danger"
      />
    </div>
  );
}
